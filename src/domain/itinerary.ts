import type { PlaceSource } from '@/data/sources/PlaceSource';
import { addDays } from '@/utils/date';
import { distanceKm } from '@/utils/geo';
import { pickOne, type Rng } from '@/utils/random';

import type {
  GeoPoint, ISODate, ItinerarySlot, Place, PlaceCategory, RegionRef, SlotKind, Trip, TripDay, TripFilters,
} from './types';

export const SLOT_KINDS: SlotKind[] = ['morning', 'lunch', 'afternoon', 'dinner'];
export const MAX_NIGHTS = 3;
export const REROLLS_PER_TRIP = 5;

/** 그날 열리는 축제가 있을 때 오후 일정으로 넣을 확률 */
const EVENT_CHANCE = 0.7;
/** 반경 안에 갈 곳이 없을 때 고려할 가장 가까운 후보 수 */
const NEAREST_FALLBACK = 3;

const RADIUS_KM = {
  car: { near: 10, medium: 30 },
  transit: { near: 4, medium: 12 },
} as const;

export interface TripRequest {
  startDate: ISODate;
  nights: number;
  /** null이면 지역도 랜덤 */
  region: RegionRef | null;
  filters: TripFilters;
}

/** 다음 장소까지 허용할 직선거리. undefined면 제한 없음 */
export function radiusFor({ transport, radius }: TripFilters): number | undefined {
  return radius === 'any' ? undefined : RADIUS_KM[transport][radius];
}

const keyOf = (place: Place) => `${place.sourceId}:${place.id}`;

const isMeal = (kind: SlotKind) => kind === 'lunch' || kind === 'dinner';

function isAllowed(place: Place, filters: TripFilters): boolean {
  return !place.foodTags?.some((tag) => filters.foodRestrictions.includes(tag));
}

interface PickContext {
  source: PlaceSource;
  region: RegionRef;
  filters: TripFilters;
  used: Set<string>;
  rng: Rng;
}

/** 조건에 맞는 장소를 하나 뽑는다. 반경 안에 없으면 가장 가까운 몇 곳 중에서 고른다. */
async function pickPlace(
  ctx: PickContext,
  category: PlaceCategory,
  near: GeoPoint | undefined,
): Promise<Place | null> {
  const { source, region, filters, used, rng } = ctx;
  const usable = (places: Place[]) =>
    places.filter((p) => !used.has(keyOf(p)) && isAllowed(p, filters));

  const radiusKm = radiusFor(filters);
  if (near && radiusKm !== undefined) {
    const nearby = usable(await source.findPlaces({ region, category, near, radiusKm }));
    const picked = pickOne(nearby, rng);
    if (picked) return picked;
  }

  const all = usable(await source.findPlaces({ region, category }));
  if (!near || radiusKm === undefined) return pickOne(all, rng) ?? null;
  const nearest = all
    .map((place) => ({ place, km: distanceKm(near, place.location) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, NEAREST_FALLBACK);
  return pickOne(nearest, rng)?.place ?? null;
}

async function pickEvent(
  ctx: PickContext,
  date: ISODate,
  near: GeoPoint | undefined,
): Promise<Place | null> {
  const events = await ctx.source.findPlaces({
    region: ctx.region,
    category: 'event',
    date,
    near,
    radiusKm: radiusFor(ctx.filters),
  });
  return pickOne(events.filter((e) => !ctx.used.has(keyOf(e))), ctx.rng) ?? null;
}

async function pickForSlot(
  ctx: PickContext,
  kind: SlotKind,
  date: ISODate,
  near: GeoPoint | undefined,
): Promise<Place | null> {
  if (isMeal(kind)) return pickPlace(ctx, 'restaurant', near);
  if (kind === 'afternoon' && ctx.rng() < EVENT_CHANCE) {
    // 축제 조회가 실패해도 나머지 일정은 만들 수 있어야 한다.
    const event = await pickEvent(ctx, date, near).catch(() => null);
    if (event) return event;
  }
  return pickPlace(ctx, 'attraction', near);
}

export async function generateTrip(
  request: TripRequest,
  source: PlaceSource,
  options: { id: string; now?: Date; rng?: Rng },
): Promise<Trip> {
  const { startDate, nights, filters } = request;
  const { id, now = new Date(), rng = Math.random } = options;

  const region = request.region ?? pickOne(await source.listRegions(), rng);
  if (!region) throw new Error('No regions available');

  const ctx: PickContext = { source, region, filters, used: new Set(), rng };
  const days: TripDay[] = [];

  for (let i = 0; i <= nights; i++) {
    const date = addDays(startDate, i);
    const slots: ItinerarySlot[] = [];
    // 하루 안에서만 거리를 맞추고, 다음 날은 지역 안 어디서든 새로 시작한다.
    let near: GeoPoint | undefined;
    for (const kind of SLOT_KINDS) {
      const place = await pickForSlot(ctx, kind, date, near);
      if (place) {
        ctx.used.add(keyOf(place));
        near = place.location;
      }
      slots.push({ kind, place });
    }
    days.push({ date, slots });
  }

  if (days.every((day) => day.slots.every((slot) => !slot.place))) {
    throw new Error(`No places found for region ${region.code}`);
  }

  return {
    id,
    createdAt: now.toISOString(),
    startDate,
    nights,
    region,
    regionWasRandom: request.region === null,
    filters,
    days,
    sourceId: source.id,
    rerollsLeft: REROLLS_PER_TRIP,
  };
}

/** 한 칸만 다시 뽑는다. 새로 갈 곳이 없으면 null을 돌려주고 횟수도 줄지 않는다. */
export async function rerollSlot(
  trip: Trip,
  dayIndex: number,
  slotIndex: number,
  source: PlaceSource,
  rng: Rng = Math.random,
): Promise<Trip | null> {
  const day = trip.days[dayIndex];
  const slot = day?.slots[slotIndex];
  if (!day || !slot || trip.rerollsLeft <= 0) return null;

  const keysOf = (days: TripDay[]) =>
    new Set(days.flatMap((d) => d.slots.flatMap((s) => (s.place ? [keyOf(s.place)] : []))));
  // 바로 앞 장소를 기준으로 하고, 첫 칸이면 그다음 장소를 기준으로 한다.
  const others = [...day.slots.slice(0, slotIndex).reverse(), ...day.slots.slice(slotIndex + 1)];
  const near = others.find((s) => s.place)?.place?.location;

  const pickExcluding = (used: Set<string>) =>
    pickForSlot(
      { source, region: trip.region, filters: trip.filters, used, rng },
      slot.kind,
      day.date,
      near,
    );
  // 새로운 곳이 다 떨어졌으면 다른 날에 나온 곳까지 후보에 넣는다.
  const place = (await pickExcluding(keysOf(trip.days))) ?? (await pickExcluding(keysOf([day])));
  if (!place) return null;

  return {
    ...trip,
    rerollsLeft: trip.rerollsLeft - 1,
    days: trip.days.map((d, i) =>
      i !== dayIndex
        ? d
        : { ...d, slots: d.slots.map((s, j) => (j === slotIndex ? { ...s, place } : s)) },
    ),
  };
}
