/**
 * 앱 전체에서 쓰는 도메인 타입.
 * 특정 데이터 출처(TourAPI, 카카오 등)나 국가에 묶이지 않도록 중립적으로 정의한다.
 */

/** ISO 날짜 문자열 (YYYY-MM-DD) */
export type ISODate = string;

export type TransportMode = 'car' | 'transit';

/** 일정 안에서 장소 간 이동을 얼마나 허용할지 */
export type TravelRadius = 'near' | 'medium' | 'any';

export type FoodRestriction = 'seafood' | 'meat' | 'spicy';

export interface TripFilters {
  transport: TransportMode;
  radius: TravelRadius;
  foodRestrictions: FoodRestriction[];
}

/**
 * 여행 지역. `sourceId` + `code` 조합으로 식별하며, 이름은 표시용이다.
 * 국내(시·도/시·군·구 코드)와 해외(국가/도시)를 같은 구조로 다룬다.
 */
export interface RegionRef {
  sourceId: string;
  code: string;
  name: string;
  /** 상위 지역 코드 (예: 시·군·구의 시·도) */
  parentCode?: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export type PlaceCategory = 'attraction' | 'restaurant' | 'event';

export interface Place {
  /** 출처 안에서의 고유 ID */
  id: string;
  sourceId: string;
  category: PlaceCategory;
  name: string;
  location: GeoPoint;
  address?: string;
  imageUrl?: string;
  description?: string;
  phone?: string;
  /** 대표 메뉴 등 짧은 설명 */
  tagline?: string;
  /** 이 장소에서 주로 파는 음식 종류. 음식 필터에 쓴다. */
  foodTags?: FoodRestriction[];
  /** 좌표가 근삿값이면 true. 길찾기를 이름 검색으로 연결한다. */
  approximateLocation?: boolean;
  /** 날짜가 확정되지 않은 축제(매년 비슷한 시기에 열림) */
  dateUnconfirmed?: boolean;
  /** 행사·축제 기간 */
  startDate?: ISODate;
  endDate?: ISODate;
}

export type SlotKind = 'morning' | 'lunch' | 'afternoon' | 'dinner';

export interface ItinerarySlot {
  kind: SlotKind;
  place: Place | null;
}

export interface TripDay {
  date: ISODate;
  slots: ItinerarySlot[];
}

export interface Trip {
  id: string;
  createdAt: string;
  startDate: ISODate;
  /** 0 = 당일치기 */
  nights: number;
  region: RegionRef;
  regionWasRandom: boolean;
  filters: TripFilters;
  days: TripDay[];
  /** 일정을 만든 데이터 출처. 다시 뽑을 때도 같은 출처를 쓴다. */
  sourceId: string;
  rerollsLeft: number;
}
