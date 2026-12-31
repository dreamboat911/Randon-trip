import { KR_REGIONS } from '@/data/kr/regions';
import type { ISODate, Place, PlaceCategory } from '@/domain/types';
import { addDays } from '@/utils/date';
import { distanceKm } from '@/utils/geo';

import { guessFoodTags } from './foodTags';
import type { PlaceQuery, PlaceSource } from './PlaceSource';

export const TOUR_API_SOURCE_ID = 'tourapi';

const BASE_URL = 'https://apis.data.go.kr/B551011/KorService2';
const TIMEOUT_MS = 10_000;
const PAGE_SIZE = 1000;
/** locationBasedList2가 받는 반경 상한(m) */
const MAX_RADIUS_M = 20_000;
/** 이미 시작한 축제도 잡히도록 여행일보다 이만큼 앞에서부터 조회한다. */
const FESTIVAL_LOOKBACK_DAYS = 90;

/** 12 관광지, 14 문화시설, 39 음식점 */
const CONTENT_TYPES: Record<Exclude<PlaceCategory, 'event'>, string[]> = {
  attraction: ['12', '14'],
  restaurant: ['39'],
};

type RawItem = Record<string, string | undefined>;
type Params = Record<string, string | number>;

const compact = (date: ISODate) => date.replaceAll('-', '');
const text = (value: string | undefined) => value?.trim() || undefined;

function parseDate(value: string | undefined): ISODate | undefined {
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(value ?? '');
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined;
}

export function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

/** 응답 본문에서 목록을 꺼낸다. 오류 응답은 XML이거나 header만 있어 모두 예외로 바꾼다. */
export function parseItems(body: string): RawItem[] {
  let json: any;
  try {
    json = JSON.parse(body);
  } catch {
    throw new Error('TourAPI returned a non-JSON response');
  }
  const header = json?.response?.header;
  if (header?.resultCode !== '0000') {
    throw new Error(`TourAPI error ${header?.resultCode ?? json?.resultCode ?? 'unknown'}`);
  }
  // 결과가 없으면 items가 빈 문자열로 온다.
  const item = json.response.body?.items?.item;
  if (!item) return [];
  return Array.isArray(item) ? item : [item];
}

export function toPlace(raw: RawItem, category: PlaceCategory): Place | null {
  const lat = Number(raw.mapy);
  const lng = Number(raw.mapx);
  const name = text(raw.title);
  if (!raw.contentid || !name || !lat || !lng) return null;
  return {
    id: raw.contentid,
    sourceId: TOUR_API_SOURCE_ID,
    category,
    name,
    location: { lat, lng },
    address: text(raw.addr1),
    // iOS는 http 이미지를 막으므로 https로 바꾼다.
    imageUrl: text(raw.firstimage)?.replace(/^http:/, 'https:'),
    phone: raw.tel ? text(stripHtml(raw.tel)) : undefined,
    ...(category === 'restaurant' && { foodTags: guessFoodTags(name) }),
    ...(category === 'event' && {
      startDate: parseDate(raw.eventstartdate),
      endDate: parseDate(raw.eventenddate),
    }),
  };
}

/** 한국관광공사 국문 관광정보 서비스(TourAPI 4.0) */
export class TourApiSource implements PlaceSource {
  readonly id = TOUR_API_SOURCE_ID;
  private readonly cache = new Map<string, Promise<RawItem[]>>();

  constructor(
    private readonly serviceKey: string,
    private readonly fetchImpl: typeof fetch = (...args) => fetch(...args),
  ) {}

  async listRegions() {
    return KR_REGIONS;
  }

  async findPlaces({ region, category, date, near, radiusKm }: PlaceQuery): Promise<Place[]> {
    const inRadius = (p: Place) =>
      !near || radiusKm === undefined || distanceKm(near, p.location) <= radiusKm;

    if (category === 'event') {
      const items = await this.request('searchFestival2', {
        lDongRegnCd: region.code,
        ...(date && { eventStartDate: compact(addDays(date, -FESTIVAL_LOOKBACK_DAYS)) }),
        arrange: 'A',
      });
      return this.toPlaces(items, category).filter(
        (p) =>
          inRadius(p) &&
          (!date || (!!p.startDate && !!p.endDate && p.startDate <= date && date <= p.endDate)),
      );
    }

    const radiusM = near && radiusKm !== undefined ? radiusKm * 1000 : undefined;
    const lists = await Promise.all(
      CONTENT_TYPES[category].map((contentTypeId) =>
        near && radiusM !== undefined && radiusM <= MAX_RADIUS_M
          ? this.request('locationBasedList2', {
              contentTypeId,
              mapX: near.lng,
              mapY: near.lat,
              radius: Math.round(radiusM),
              arrange: 'E',
            })
          : this.request('areaBasedList2', { contentTypeId, lDongRegnCd: region.code, arrange: 'A' }),
      ),
    );
    return this.toPlaces(lists.flat(), category).filter(inRadius);
  }

  async getDetails(place: Place): Promise<Place> {
    const [item] = await this.request('detailCommon2', { contentId: place.id });
    if (!item) return place;
    return {
      ...place,
      description: item.overview ? text(stripHtml(item.overview)) : place.description,
      phone: item.tel ? (text(stripHtml(item.tel)) ?? place.phone) : place.phone,
    };
  }

  private toPlaces(items: RawItem[], category: PlaceCategory): Place[] {
    return items.map((raw) => toPlace(raw, category)).filter((p) => p !== null);
  }

  private request(operation: string, params: Params): Promise<RawItem[]> {
    const query = Object.entries({
      MobileOS: 'ETC',
      MobileApp: 'RandomTrip',
      _type: 'json',
      ...(operation !== 'detailCommon2' && { numOfRows: PAGE_SIZE, pageNo: 1 }),
      ...params,
    })
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');
    const cacheKey = `${operation}?${query}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;
    const pending = this.fetchItems(cacheKey);
    this.cache.set(cacheKey, pending);
    pending.catch(() => this.cache.delete(cacheKey));
    return pending;
  }

  private async fetchItems(pathAndQuery: string): Promise<RawItem[]> {
    // 공공데이터포털은 인코딩된 키와 디코딩된 키를 둘 다 준다. 어느 쪽을 넣어도 되게 한다.
    const key = this.serviceKey.includes('%')
      ? this.serviceKey
      : encodeURIComponent(this.serviceKey);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await this.fetchImpl(`${BASE_URL}/${pathAndQuery}&serviceKey=${key}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`TourAPI HTTP ${res.status}`);
      return parseItems(await res.text());
    } finally {
      clearTimeout(timer);
    }
  }
}
