import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Place } from '@/domain/types';
import { categoryColors, colors } from '@/theme/colors';

const HEIGHT = 150;
const PADDING = 28;
const DOT = 28;

/** 지도 키 없이 하루 동선의 방향과 거리감을 보여 주는 약도 */
export function RouteSketch({ places, label }: { places: Place[]; label: string }) {
  const [width, setWidth] = useState(0);

  const lats = places.map((p) => p.location.lat);
  const lngs = places.map((p) => p.location.lng);
  const minLat = Math.min(...lats);
  const minLng = Math.min(...lngs);
  // 위도에 따라 줄어드는 경도 간격을 보정한다.
  const lngScale = Math.cos((minLat * Math.PI) / 180);
  const spanLng = (Math.max(...lngs) - minLng) * lngScale;
  const spanLat = Math.max(...lats) - minLat;
  const innerW = Math.max(width - PADDING * 2, 1);
  const innerH = HEIGHT - PADDING * 2;
  const scale = Math.min(innerW / Math.max(spanLng, 1e-6), innerH / Math.max(spanLat, 1e-6));
  const points = places.map(({ location }) => ({
    x: PADDING + (innerW - spanLng * scale) / 2 + (location.lng - minLng) * lngScale * scale,
    y: HEIGHT - PADDING - (innerH - spanLat * scale) / 2 - (location.lat - minLat) * scale,
  }));

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${places.map((p) => p.name).join(', ')}`}
      style={styles.box}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 &&
        points.slice(1).map((to, i) => {
          const from = points[i]!;
          const length = Math.hypot(to.x - from.x, to.y - from.y);
          return (
            <View
              key={i}
              style={[
                styles.line,
                {
                  width: length,
                  left: (from.x + to.x) / 2 - length / 2,
                  top: (from.y + to.y) / 2 - 1.5,
                  transform: [{ rotate: `${Math.atan2(to.y - from.y, to.x - from.x)}rad` }],
                },
              ]}
            />
          );
        })}
      {width > 0 &&
        points.map(({ x, y }, i) => (
          <View
            key={places[i]!.id}
            style={[
              styles.dot,
              {
                left: x - DOT / 2,
                top: y - DOT / 2,
                backgroundColor: categoryColors[places[i]!.category].fg,
              },
            ]}
          >
            <Text style={styles.dotText}>{i + 1}</Text>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: HEIGHT, borderRadius: 16, backgroundColor: colors.surface, overflow: 'hidden' },
  line: { position: 'absolute', height: 3, borderRadius: 2, backgroundColor: colors.disabled },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { color: colors.onPrimary, fontSize: 13, fontWeight: '800' },
});
