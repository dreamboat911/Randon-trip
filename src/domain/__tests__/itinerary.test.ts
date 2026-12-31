import { KR_REGIONS } from '@/data/kr/regions';
import { SampleSource } from '@/data/sources/SampleSource';
import { generateTrip, radiusFor, rerollSlot, type TripRequest } from '@/domain/itinerary';
import type { Trip } from '@/domain/types';
import { addDays, daysInMonth, parseISO } from '@/utils/date';
import { distanceKm } from '@/utils/geo';

/** 재현 가능한 난수 (mulberry32) */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const source = new SampleSource();
const request: TripRequest = {
  startDate: '2027-10-08',
  nights: 2,
  region: null,
  filters: { transport: 'car', radius: 'medium', foodRestrictions: [] },
};
const make = (overrides: Partial<TripRequest> = {}, seed = 1) =>
  generateTrip({ ...request, ...overrides }, source, { id: 't', rng: seeded(seed) });
const placesOf = (trip: Trip) =>
  trip.days.flatMap((d) => d.slots.flatMap((s) => (s.place ? [s.place] : [])));

describe('generateTrip', () => {
  it('creates one day per date with four slots', async () => {
    const trip = await make();
    expect(trip.days.map((d) => d.date)).toEqual(['2027-10-08', '2027-10-09', '2027-10-10']);
    expect(trip.days.every((d) => d.slots.length === 4)).toBe(true);
    expect(trip.regionWasRandom).toBe(true);
  });

  it('never repeats a place, respects food limits and matches slot kinds in every region', async () => {
    for (const region of KR_REGIONS) {
      for (let seed = 0; seed < 20; seed++) {
        const trip = await make(
          {
            region,
            nights: 3,
            filters: { transport: 'transit', radius: 'near', foodRestrictions: ['seafood', 'spicy'] },
          },
          seed,
        );
        const places = placesOf(trip);
        expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
        for (const { slots } of trip.days) {
          for (const { kind, place } of slots) {
            if (!place) continue;
            const meal = kind === 'lunch' || kind === 'dinner';
            expect(place.category === 'restaurant').toBe(meal);
            expect(place.foodTags ?? []).not.toEqual(expect.arrayContaining(['seafood']));
            expect(place.foodTags ?? []).not.toEqual(expect.arrayContaining(['spicy']));
          }
        }
      }
    }
  });

  it('varies between draws', async () => {
    const names = new Set<string>();
    for (let seed = 0; seed < 30; seed++) names.add((await make({}, seed)).region.name);
    expect(names.size).toBeGreaterThan(5);
  });

  it('stays within the radius when places are available', async () => {
    const region = KR_REGIONS.find((r) => r.name === '서울')!;
    for (let seed = 0; seed < 20; seed++) {
      const trip = await make({ region, nights: 0 }, seed);
      const places = placesOf(trip);
      for (let i = 1; i < places.length; i++) {
        expect(distanceKm(places[i - 1]!.location, places[i]!.location)).toBeLessThanOrEqual(30);
      }
    }
  });

  it('still builds a trip when the festival lookup fails, and fails when there are no places', async () => {
    const flaky = new SampleSource();
    const original = flaky.findPlaces.bind(flaky);
    flaky.findPlaces = async (q) => {
      if (q.category === 'event') throw new Error('down');
      return original(q);
    };
    await expect(generateTrip(request, flaky, { id: 'x', rng: seeded(2) })).resolves.toBeTruthy();
    flaky.findPlaces = async () => [];
    await expect(generateTrip(request, flaky, { id: 'x' })).rejects.toThrow('No places');
  });
});

describe('rerollSlot', () => {
  it('changes only the chosen slot and uses one reroll', async () => {
    const trip = await make({ region: KR_REGIONS[0]! });
    const next = (await rerollSlot(trip, 1, 1, source, seeded(9)))!;
    expect(next.rerollsLeft).toBe(trip.rerollsLeft - 1);
    expect(next.days[1]!.slots[1]!.place!.id).not.toBe(trip.days[1]!.slots[1]!.place!.id);
    expect(next.days[0]).toEqual(trip.days[0]);
    expect(next.days[1]!.slots[0]).toEqual(trip.days[1]!.slots[0]);
  });

  it('reuses places from other days, but not the same day, once new ones run out', async () => {
    const trip = await make({ region: KR_REGIONS.find((r) => r.name === '세종')!, nights: 3 });
    const next = (await rerollSlot(trip, 0, 1, source, seeded(3)))!;
    const ids = next.days[0]!.slots.flatMap((s) => (s.place ? [s.place.id] : []));
    expect(new Set(ids).size).toBe(ids.length);
    expect(next.days[0]!.slots[1]!.place!.id).not.toBe(trip.days[0]!.slots[1]!.place!.id);
  });

  it('returns null when no rerolls are left', async () => {
    const trip = { ...(await make()), rerollsLeft: 0 };
    expect(await rerollSlot(trip, 0, 0, source)).toBeNull();
  });
});

describe('helpers', () => {
  it('handles month and year boundaries', () => {
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(parseISO('2027-10-08').weekday).toBe(5);
  });

  it('limits radius by transport', () => {
    expect(radiusFor({ transport: 'transit', radius: 'near', foodRestrictions: [] })).toBe(4);
    expect(radiusFor({ transport: 'car', radius: 'any', foodRestrictions: [] })).toBeUndefined();
  });
});
