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

export default function HomeScreen() {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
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

  return (
    <View style={styles.container}>
      <FlatList
        data={trips ?? []}
        keyExtractor={(trip) => trip.id}
        contentContainerStyle={[styles.list, { paddingTop: top + 32 }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.headline}>
              {t('home.headline')}
            </Text>
            <Text style={styles.tagline}>{t('home.tagline')}</Text>
            <Text style={styles.sectionTitle}>{t('home.savedTrips')}</Text>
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
      <BottomBar>
        <Button label={t('home.createTrip')} onPress={() => router.push('/trip/new')} />
      </BottomBar>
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
  list: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
  header: { gap: 10 },
  headline: { fontSize: 32, lineHeight: 42, fontWeight: '800', color: colors.text },
  tagline: { fontSize: 16, lineHeight: 24, color: colors.textMuted },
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
