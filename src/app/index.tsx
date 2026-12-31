import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { PlaceImage } from '@/components/PlaceImage';
import type { Trip } from '@/domain/types';
import { useFormat } from '@/i18n/useFormat';
import { listTrips } from '@/storage/tripStorage';
import { colors } from '@/theme/colors';
import { useWide } from '@/utils/useWide';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { top, bottom } = useSafeAreaInsets();
  const wide = useWide();
  const [trips, setTrips] = useState<Trip[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listTrips()
        .catch(() => [])
        .then((loaded) => {
          if (active) setTrips(loaded);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const headline = (
    <>
      <Text accessibilityRole="header" style={[styles.headline, wide && styles.headlineWide]}>
        {t('home.headline')}
      </Text>
      <Text style={[styles.tagline, wide && styles.taglineWide]}>{t('home.tagline')}</Text>
    </>
  );
  const create = <Button label={t('home.createTrip')} onPress={() => router.push('/trip/new')} />;
  const list = (
    <FlatList
      style={styles.page}
      data={trips ?? []}
      keyExtractor={(trip) => trip.id}
      contentContainerStyle={[styles.list, { paddingTop: top + (wide ? 24 : 32) }]}
      ListHeaderComponent={
        <View style={styles.header}>
          {!wide && headline}
          <Text style={[styles.sectionTitle, wide && styles.sectionTitleWide]}>{t('home.savedTrips')}</Text>
        </View>
      }
      ListEmptyComponent={
        trips ? (
          <View style={styles.empty}>
            <Ionicons name="dice" size={56} color={colors.primary} />
            <Text style={styles.emptyTitle}>{t('home.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('home.emptyBody')}</Text>
          </View>
        ) : undefined
      }
      renderItem={({ item }) => <TripCard trip={item} />}
    />
  );

  // 펼친 폴드에서는 왼쪽에 시작 버튼, 오른쪽에 내 여행을 나란히 둔다.
  if (wide) {
    return (
      <View style={[styles.container, styles.spread]}>
        <View style={[styles.leftPage, { paddingTop: top + 32, paddingBottom: bottom + 32 }]}>
          <View style={styles.leftBody}>
            <Ionicons name="dice" size={96} color={colors.primary} />
            {headline}
          </View>
          {create}
        </View>
        {list}
      </View>
    );
  }
  return (
    <View style={styles.container}>
      {list}
      <BottomBar>{create}</BottomBar>
    </View>
  );
}

function TripCard({ trip }: { trip: Trip }) {
  const format = useFormat();
  const places = trip.days.flatMap((d) => d.slots.flatMap((s) => (s.place ? [s.place] : [])));
  const cover = places.find((p) => p.imageUrl) ?? places[0];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {cover && <PlaceImage place={cover} iconSize={48} style={styles.cover} />}
      <View style={styles.cardBody}>
        <View style={styles.cardTitleRow}>
          <Text style={styles.cardTitle}>{trip.region.name}</Text>
          <Text style={styles.duration}>{format.duration(trip.nights)}</Text>
        </View>
        <Text style={styles.cardText}>{format.tripDates(trip.startDate, trip.nights)}</Text>
        <Text style={styles.cardText} numberOfLines={1}>
          {places.map((p) => p.name).join(' · ')}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  spread: { flexDirection: 'row' },
  page: { flex: 1 },
  leftPage: { width: '50%', paddingHorizontal: 32, backgroundColor: colors.sun },
  leftBody: { flex: 1, justifyContent: 'center', gap: 12 },
  list: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
  header: { gap: 10 },
  headline: { fontSize: 32, lineHeight: 42, fontWeight: '800', color: colors.text },
  headlineWide: { fontSize: 38, lineHeight: 50 },
  tagline: { fontSize: 16, lineHeight: 24, color: colors.textMuted },
  taglineWide: { color: colors.text },
  sectionTitleWide: { marginTop: 0 },
  sectionTitle: { marginTop: 28, fontSize: 20, fontWeight: '700', color: colors.text },
  empty: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 44,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  emptyTitle: { marginTop: 8, fontSize: 17, fontWeight: '700', color: colors.text },
  emptyBody: { fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  card: { borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surface },
  pressed: { opacity: 0.85 },
  cover: { height: 140 },
  cardBody: { padding: 18, gap: 4 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  duration: { fontSize: 14, fontWeight: '700', color: colors.primary },
  cardText: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
});
