import type { Place } from '@/domain/types';

/** 카카오맵 웹 링크. 앱이 설치돼 있으면 앱으로 이어진다. */
export function kakaoMapUrl(place: Place): `https://${string}` {
  const name = encodeURIComponent(place.name);
  if (place.approximateLocation) return `https://map.kakao.com/link/search/${name}`;
  // 이름 속 쉼표와 슬래시는 링크 형식의 구분자와 섞이므로 뺀다.
  const safeName = encodeURIComponent(place.name.replace(/[,/]/g, ' '));
  return `https://map.kakao.com/link/to/${safeName},${place.location.lat},${place.location.lng}`;
}
