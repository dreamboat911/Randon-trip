import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Trip } from '@/domain/types';
import { listTrips } from '@/storage/tripStorage';
import { colors } from '@/theme/colors';

export default function HomeScreen() {
  const { t } = useTranslation();
  const [trips, setTrips] = useState<Trip[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listTrips().then((loaded) => {
        if (active) setTrips(loaded);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const durationLabel = (nights: number) =>
    nights === 0
      ? t('duration.dayTrip')
      : t('duration.nightsDays', { nights, days: nights + 1 });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.title}>{t('home.title')}</Text>
        <Text style={styles.tagline}>{t('home.tagline')}</Text>
        <Link href="/trip/new" asChild>
          <Pressable style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>{t('home.createTrip')}</Text>
          </Pressable>
        </Link>
      </View>

      <Text style={styles.sectionTitle}>{t('home.savedTrips')}</Text>
      <FlatList
        data={trips}
        keyExtractor={(trip) => trip.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>{t('home.empty')}</Text>}
        renderItem={({ item }) => (
          <Link href={{ pathname: '/trip/[id]', params: { id: item.id } }} asChild>
            <Pressable style={styles.tripCard}>
              <Text style={styles.tripText}>
                {t('home.tripSummary', {
                  region: item.region.name,
                  date: item.startDate,
                  duration: durationLabel(item.nights),
                })}
              </Text>
            </Pressable>
          </Link>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  hero: { padding: 24, gap: 12 },
  title: { fontSize: 32, fontWeight: '800', color: colors.text },
  tagline: { fontSize: 16, color: colors.textMuted, lineHeight: 22 },
  primaryButton: {
    marginTop: 12,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.onPrimary, fontSize: 17, fontWeight: '700' },
  sectionTitle: {
    paddingHorizontal: 24,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  list: { padding: 24, gap: 10 },
  empty: { color: colors.textMuted },
  tripCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
  },
  tripText: { fontSize: 15, color: colors.text },
});
