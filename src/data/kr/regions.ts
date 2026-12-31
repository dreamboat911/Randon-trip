import type { RegionRef } from '@/domain/types';

/** 국내 시·도. code는 법정동 시도코드(TourAPI의 lDongRegnCd)와 같다. */
const table: [code: string, name: string][] = [
  ['11', '서울'], ['26', '부산'], ['27', '대구'], ['28', '인천'], ['29', '광주'],
  ['30', '대전'], ['31', '울산'], ['36110', '세종'], ['41', '경기'], ['51', '강원'],
  ['43', '충북'], ['44', '충남'], ['52', '전북'], ['46', '전남'], ['47', '경북'],
  ['48', '경남'], ['50', '제주'],
];

export const KR_REGIONS: RegionRef[] = table.map(([code, name]) => ({
  sourceId: 'kr',
  code,
  name,
}));
