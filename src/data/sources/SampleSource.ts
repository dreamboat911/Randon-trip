import { KR_REGIONS } from '@/data/kr/regions';
import { SAMPLE_PLACES } from '@/data/sample/places';
import type { Place, PlaceCategory } from '@/domain/types';
import { parseISO } from '@/utils/date';
import { distanceKm } from '@/utils/geo';

import type { PlaceQuery, PlaceSource } from './PlaceSource';

export const SAMPLE_SOURCE_ID = 'sample';

/** 인증키나 인터넷 없이 동작하는 내장 데이터 출처 */
export class SampleSource implements PlaceSource {
  readonly id = SAMPLE_SOURCE_ID;

  async listRegions() {
    return KR_REGIONS;
  }

  async findPlaces({ region, category, date, near, radiusKm }: PlaceQuery): Promise<Place[]> {
    const places = this.load(region.code, category, date);
    if (!near || radiusKm === undefined) return places;
    return places.filter((p) => distanceKm(near, p.location) <= radiusKm);
  }

  async getDetails(place: Place) {
    return place;
  }

  private load(code: string, category: PlaceCategory, date?: string): Place[] {
    const sample = SAMPLE_PLACES[code];
    if (!sample) return [];
    const base = (name: string, lat: number, lng: number) => ({
      id: `${category}:${code}:${name}`,
      sourceId: this.id,
      category,
      name,
      location: { lat, lng },
      approximateLocation: true,
    });
    switch (category) {
      case 'attraction':
        return sample.attractions.map(([name, lat, lng]) => base(name, lat, lng));
      case 'restaurant':
        return sample.foods.map(([name, lat, lng, tagline, foodTags = []]) => ({
          ...base(name, lat, lng),
          tagline,
          foodTags,
        }));
      case 'event':
        return sample.festivals
          .filter(([, , , months]) => !date || months.includes(parseISO(date).month))
          .map(([name, lat, lng]) => ({ ...base(name, lat, lng), dateUnconfirmed: true }));
    }
  }
}
