import type { GeoPoint, ISODate, Place, PlaceCategory, RegionRef } from '@/domain/types';

export interface PlaceQuery {
  region: RegionRef;
  category: PlaceCategory;
  /** 행사 검색 시 이 날짜에 열리는 것만 */
  date?: ISODate;
  near?: GeoPoint;
  radiusKm?: number;
}

/**
 * 장소·맛집·행사 데이터 출처의 공통 인터페이스.
 * 국내는 TourAPI/카카오, 해외 확장 시 다른 구현을 추가해 갈아 끼운다.
 */
export interface PlaceSource {
  readonly id: string;
  listRegions(): Promise<RegionRef[]>;
  findPlaces(query: PlaceQuery): Promise<Place[]>;
}
