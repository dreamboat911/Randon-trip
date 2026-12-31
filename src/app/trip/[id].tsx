import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { PlaceImage } from '@/components/PlaceImage';
import { RouteSketch } from '@/components/RouteSketch';
import { SAMPLE_SOURCE_ID } from '@/data/sources/SampleSource';
import type { ItinerarySlot, Trip, TripDay } from '@/domain/types';
import { useFormat } from '@/i18n/useFormat';
import { rerollAndSave } from '@/services/tripService';
import { deleteTrip, getTrip } from '@/storage/tripStorage';
import { categoryColors, colors } from '@/theme/colors';
import { confirmDestructive, notify } from '@/utils/dialog';
import { distanceKm } from '@/utils/geo';
import { success } from '@/utils/haptics';
import { shareText } from '@/utils/shareText';
import { useWide } from '@/utils/useWide';

export default function TripDetailScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const wide = useWide();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null>();
  /** 다시 뽑는 중인 칸 ("일-칸") */
  const [rerolling, setRerolling] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getTrip(id)
      .catch(() => undefined)
      .then((found) => {
        if (active) setTrip(found ?? null);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (trip === undefined) return null;
  if (trip === null) return <Message text={t('tripDetail.notFound')} />;

  const reroll = async (dayIndex: number, slotIndex: number) => {
    setRerolling(`${dayIndex}-${slotIndex}`);
    try {
      const next = await rerollAndSave(trip, dayIndex, slotIndex);
      if (next) {
        setTrip(next);
        success();
      } else {
        notify(t('tripDetail.rerollEmpty'));
      }
    } catch {
      notify(t('tripDetail.rerollFailed'));
    } finally {
      setRerolling(null);
    }
  };

  const share = async () => {
    const lines = trip.days.flatMap((day, i) => [
      '',
      `${t('tripDetail.day', { number: i + 1 })} · ${format.date(day.date)}`,
      ...day.slots.map(
        (s) => `${t(`slot.${s.kind}`)}: ${s.place?.name ?? t('tripDetail.freeTitle')}`,
      ),
    ]);
    const title = t('tripDetail.shareTitle', {
      region: trip.region.name,
      duration: format.duration(trip.nights),
    });
    try {
      const result = await shareText([title, ...lines].join('\n'));
      if (result === 'copied') notify(t('tripDetail.copied'), t('tripDetail.copiedBody'));
    } catch {
      notify(t('common.error'), t('common.retry'));
    }
  };

  const remove = () =>
    confirmDestructive({
      message: t('tripDetail.deleteConfirm'),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      onConfirm: () => {
        deleteTrip(trip.id).then(
          () => router.dismissTo('/'),
          () => notify(t('common.error'), t('common.retry')),
        );
      },
    });

  const summary = (
    <View style={wide ? styles.heroPage : styles.hero}>
      <Text style={styles.heroLabel}>
        {t(trip.regionWasRandom ? 'tripDetail.regionPicked' : 'tripDetail.regionChosen')}
      </Text>
      <Text accessibilityRole="header" style={[styles.heroTitle, wide && styles.heroTitleWide]}>
        {trip.region.name}
      </Text>
      <Text style={styles.heroMeta}>
        {format.duration(trip.nights)} · {format.tripDates(trip.startDate, trip.nights)}
      </Text>
      <View style={styles.rerollBadge}>
        <Ionicons name="dice" size={16} color={colors.text} />
        <Text style={styles.rerollBadgeText}>
          {trip.rerollsLeft > 0
            ? t('tripDetail.rerollsLeft', { left: trip.rerollsLeft })
            : t('tripDetail.rerollsNone')}
        </Text>
      </View>
      {wide && (
        <View style={styles.heroButton}>
          <Button label={t('tripDetail.share')} onPress={share} />
        </View>
      )}
    </View>
  );
  const days = (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      {!wide && summary}
      {trip.days.map((day, dayIndex) => (
        <DaySection
          key={day.date}
          day={day}
          dayIndex={dayIndex}
          tripId={trip.id}
          canReroll={trip.rerollsLeft > 0 && !rerolling}
          showReroll={trip.rerollsLeft > 0}
          rerolling={rerolling}
          onReroll={reroll}
        />
      ))}
      {trip.sourceId === SAMPLE_SOURCE_ID && (
        <Text style={styles.notice}>{t('tripDetail.sampleNotice')}</Text>
      )}
      <Pressable accessibilityRole="button" onPress={remove} style={styles.delete}>
        <Text style={styles.deleteText}>{t('tripDetail.delete')}</Text>
      </Pressable>
    </ScrollView>
  );

  // 펼친 폴드에서는 왼쪽에 요약, 오른쪽에 일정을 나란히 둔다.
  if (wide) {
    return (
      <View style={[styles.container, styles.spread]}>
        {summary}
        {days}
      </View>
    );
  }
  return (
    <View style={styles.container}>
      {days}
      <BottomBar>
        <Button label={t('tripDetail.share')} onPress={share} />
      </BottomBar>
    </View>
  );
}

interface DaySectionProps {
  day: TripDay;
  dayIndex: number;
  tripId: string;
  canReroll: boolean;
  showReroll: boolean;
  rerolling: string | null;
  onReroll: (dayIndex: number, slotIndex: number) => void;
}

function DaySection({
  day, dayIndex, tripId, canReroll, showReroll, rerolling, onReroll,
}: DaySectionProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const places = day.slots.flatMap((s) => (s.place ? [s.place] : []));

  return (
    <View style={styles.day}>
      <View style={styles.dayHeader}>
        <Text accessibilityRole="header" style={styles.dayTitle}>
          {t('tripDetail.day', { number: dayIndex + 1 })}
        </Text>
        <Text style={styles.dayDate}>{format.date(day.date)}</Text>
      </View>
      {places.length > 1 && <RouteSketch places={places} label={t('tripDetail.route')} />}
      {day.slots.map((slot, slotIndex) => {
        const next = day.slots[slotIndex + 1]?.place;
        const km = slot.place && next ? distanceKm(slot.place.location, next.location) : null;
        return (
          <View key={slot.kind} style={styles.slotGroup}>
            <SlotCard
              slot={slot}
              order={slot.place ? places.indexOf(slot.place) + 1 : null}
              busy={rerolling === `${dayIndex}-${slotIndex}`}
              canReroll={canReroll}
              showReroll={showReroll}
              onReroll={() => onReroll(dayIndex, slotIndex)}
              onOpen={() =>
                router.push({
                  pathname: '/place/[id]',
                  params: { id: slot.place!.id, tripId },
                })
              }
            />
            {km !== null && (
              <View style={styles.leg}>
                <Ionicons name="arrow-down" size={14} color={colors.textMuted} />
                <Text style={styles.legText}>
                  {t('tripDetail.distance', { km: km < 10 ? km.toFixed(1) : Math.round(km) })}
                </Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

interface SlotCardProps {
  slot: ItinerarySlot;
  order: number | null;
  busy: boolean;
  canReroll: boolean;
  showReroll: boolean;
  onReroll: () => void;
  onOpen: () => void;
}

function SlotCard({ slot, order, busy, canReroll, showReroll, onReroll, onOpen }: SlotCardProps) {
  const { t } = useTranslation();
  const { place, kind } = slot;

  return (
    <View style={[styles.card, busy && styles.cardBusy]}>
      <Pressable
        accessibilityRole={place ? 'button' : undefined}
        disabled={!place || busy}
        onPress={onOpen}
        style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}
      >
        {place ? (
          <PlaceImage place={place} iconSize={32} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.freeThumb]}>
            <Ionicons name="walk" size={32} color={colors.textMuted} />
          </View>
        )}
        <View style={styles.cardBody}>
          <Text style={[styles.slotLabel, place && { color: categoryColors[place.category].fg }]}>
            {[order, t(`slot.${kind}`), place && t(`category.${place.category}`)]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <Text style={styles.placeName} numberOfLines={2}>
            {place?.name ?? t('tripDetail.freeTitle')}
          </Text>
          <Text style={styles.placeMeta} numberOfLines={1}>
            {place ? (place.tagline ?? place.address ?? '') : t('tripDetail.freeBody')}
          </Text>
        </View>
      </Pressable>
      {showReroll && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t(`slot.${kind}`)} ${t('tripDetail.reroll')}`}
          disabled={!canReroll}
          onPress={onReroll}
          style={({ pressed }) => [styles.reroll, pressed && styles.pressed]}
        >
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Ionicons name="dice-outline" size={24} color={colors.primary} />
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  spread: { flexDirection: 'row' },
  page: { flex: 1 },
  content: { padding: 20, paddingBottom: 32, gap: 32 },
  heroPage: { width: '50%', padding: 32, justifyContent: 'center', backgroundColor: colors.sun, gap: 6 },
  heroTitleWide: { fontSize: 72, lineHeight: 86 },
  heroButton: { marginTop: 28 },
  hero: { padding: 24, borderRadius: 24, backgroundColor: colors.sun, gap: 4 },
  heroLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  heroTitle: { fontSize: 44, lineHeight: 54, fontWeight: '900', color: colors.text },
  heroMeta: { fontSize: 15, lineHeight: 22, color: colors.text },
  rerollBadge: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: colors.background,
  },
  rerollBadgeText: { fontSize: 13, fontWeight: '700', color: colors.text },
  day: { gap: 14 },
  dayHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  dayTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  dayDate: { fontSize: 15, color: colors.textMuted },
  slotGroup: { gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  cardBusy: { opacity: 0.6 },
  cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 },
  pressed: { opacity: 0.6 },
  thumb: { width: 84, height: 84, borderRadius: 14 },
  freeThumb: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  cardBody: { flex: 1, gap: 3 },
  slotLabel: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  placeName: { fontSize: 17, lineHeight: 23, fontWeight: '700', color: colors.text },
  placeMeta: { fontSize: 14, color: colors.textMuted },
  reroll: { width: 52, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  leg: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 20 },
  legText: { fontSize: 13, color: colors.textMuted },
  notice: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  delete: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' },
  deleteText: { fontSize: 14, color: colors.textMuted, textDecorationLine: 'underline' },
});
