import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomBar } from '@/components/BottomBar';
import { LinkButton } from '@/components/Button';
import { Message } from '@/components/Message';
import { PlaceImage } from '@/components/PlaceImage';
import { getSource } from '@/data/sources';
import { TOUR_API_SOURCE_ID } from '@/data/sources/TourApiSource';
import type { Place } from '@/domain/types';
import { useFormat } from '@/i18n/useFormat';
import { getTrip } from '@/storage/tripStorage';
import { categoryColors, colors } from '@/theme/colors';
import { kakaoMapUrl } from '@/utils/maps';
import { useWide } from '@/utils/useWide';

export default function PlaceDetailScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const wide = useWide();
  const { id, tripId } = useLocalSearchParams<{ id: string; tripId: string }>();
  const [place, setPlace] = useState<Place | null>();

  useEffect(() => {
    let active = true;
    const load = async () => {
      const trip = await getTrip(tripId).catch(() => undefined);
      const found = trip?.days.flatMap((d) => d.slots).find((s) => s.place?.id === id)?.place;
      if (!active) return;
      setPlace(found ?? null);
      if (!found) return;
      // 상세 설명은 있으면 좋은 정보라 실패해도 기본 정보만 보여 준다.
      const detailed = await getSource(found.sourceId).getDetails(found).catch(() => found);
      if (active) setPlace(detailed);
    };
    void load();
    return () => {
      active = false;
    };
  }, [id, tripId]);

  if (place === undefined) return null;
  if (place === null) return <Message text={t('placeDetail.notFound')} />;

  const facts = [
    { label: t('placeDetail.menu'), value: place.tagline },
    {
      label: t('placeDetail.period'),
      value: place.startDate && place.endDate && format.range(place.startDate, place.endDate),
    },
    { label: t('placeDetail.address'), value: place.address },
    { label: t('placeDetail.phone'), value: place.phone },
  ].filter((fact) => fact.value);

  return (
    <View style={[styles.container, wide && styles.spread]}>
      {wide && <PlaceImage place={place} iconSize={120} style={styles.page} />}
      <View style={styles.page}>
        <ScrollView contentContainerStyle={styles.content}>
          {!wide && <PlaceImage place={place} iconSize={88} style={styles.photo} />}
          <View style={styles.body}>
            <Text style={[styles.category, { color: categoryColors[place.category].fg }]}>
              {t(`category.${place.category}`)}
            </Text>
            <Text accessibilityRole="header" style={styles.name}>
              {place.name}
            </Text>
            {place.dateUnconfirmed && (
              <Text style={styles.warning}>{t('placeDetail.dateUnconfirmed')}</Text>
            )}
            {facts.map(({ label, value }) => (
              <View key={label} style={styles.fact}>
                <Text style={styles.factLabel}>{label}</Text>
                <Text selectable style={styles.factValue}>
                  {value}
                </Text>
              </View>
            ))}
            {place.description && <Text style={styles.description}>{place.description}</Text>}
            {place.sourceId === TOUR_API_SOURCE_ID && (
              <Text style={styles.source}>{t('placeDetail.source')}</Text>
            )}
          </View>
        </ScrollView>
        <BottomBar>
          <LinkButton
            label={t(place.approximateLocation ? 'placeDetail.openMap' : 'placeDetail.directions')}
            href={kakaoMapUrl(place)}
          />
        </BottomBar>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  spread: { flexDirection: 'row' },
  page: { flex: 1 },
  content: { paddingBottom: 32 },
  photo: { height: 280 },
  body: { padding: 20, gap: 10 },
  category: { fontSize: 14, fontWeight: '700' },
  name: { fontSize: 28, lineHeight: 36, fontWeight: '800', color: colors.text, marginBottom: 8 },
  warning: {
    padding: 14,
    borderRadius: 14,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
    backgroundColor: '#FFF3D1',
    overflow: 'hidden',
  },
  fact: { flexDirection: 'row', gap: 12 },
  factLabel: { width: 72, fontSize: 15, lineHeight: 22, color: colors.textMuted },
  factValue: { flex: 1, fontSize: 15, lineHeight: 22, color: colors.text },
  description: { marginTop: 10, fontSize: 16, lineHeight: 26, color: colors.text },
  source: { marginTop: 10, fontSize: 13, color: colors.textMuted },
});
