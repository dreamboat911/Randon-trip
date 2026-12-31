import type { PlaceCategory } from '@/domain/types';

export const colors = {
  background: '#FFFFFF',
  surface: '#F4F5F7',
  text: '#17191F',
  textMuted: '#666D7A',
  primary: '#E8431F',
  primarySoft: '#FFECE6',
  onPrimary: '#FFFFFF',
  border: '#E4E7EC',
  sun: '#FFC53D',
  disabled: '#C9CED6',
} as const;

/** 장소 종류별 색. 사진이 없을 때 카드 바탕으로도 쓴다. */
export const categoryColors: Record<PlaceCategory, { bg: string; fg: string }> = {
  attraction: { bg: '#DDF3EA', fg: '#0B6B4F' },
  restaurant: { bg: '#FFE9D2', fg: '#9A4A00' },
  event: { bg: '#E9E4FF', fg: '#5336C2' },
};
