import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Place, PlaceCategory } from '@/domain/types';
import { categoryColors } from '@/theme/colors';

const icons: Record<PlaceCategory, keyof typeof Ionicons.glyphMap> = {
  attraction: 'trail-sign',
  restaurant: 'restaurant',
  event: 'sparkles',
};

interface Props {
  place: Place;
  iconSize: number;
  style?: StyleProp<ViewStyle>;
}

/** 장소 사진. 사진이 없거나 불러오지 못하면 종류별 색과 아이콘을 보여 준다. */
export function PlaceImage({ place, iconSize, style }: Props) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const { bg, fg } = categoryColors[place.category];
  const showPhoto = place.imageUrl && place.imageUrl !== failedUrl;
  return (
    <View style={[styles.frame, { backgroundColor: bg }, style]}>
      {showPhoto ? (
        <Image
          source={place.imageUrl}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          onError={() => setFailedUrl(place.imageUrl)}
        />
      ) : (
        <Ionicons name={icons[place.category]} size={iconSize} color={fg} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
