import { router } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Calendar } from '@/components/Calendar';
import { Chip } from '@/components/Chip';
import { DrawOverlay } from '@/components/DrawOverlay';
import { KR_REGIONS } from '@/data/kr/regions';
import { MAX_NIGHTS } from '@/domain/itinerary';
import type {
  FoodRestriction, RegionRef, TransportMode, TravelRadius, Trip,
} from '@/domain/types';
import { useFormat } from '@/i18n/useFormat';
import { createTrip } from '@/services/tripService';
import { colors } from '@/theme/colors';
import { todayISO } from '@/utils/date';
import { notify } from '@/utils/dialog';
import { useWide } from '@/utils/useWide';

const TRANSPORTS: TransportMode[] = ['car', 'transit'];
const RADII: TravelRadius[] = ['near', 'medium', 'any'];
const FOODS: FoodRestriction[] = ['seafood', 'meat', 'spicy'];
const NIGHTS = Array.from({ length: MAX_NIGHTS + 1 }, (_, i) => i);

export default function TripNewScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const wide = useWide();
  const [today] = useState(() => todayISO());
  const [startDate, setStartDate] = useState(today);
  const [nights, setNights] = useState(1);
  const [region, setRegion] = useState<RegionRef | null>(null);
  const [transport, setTransport] = useState<TransportMode>('car');
  const [radius, setRadius] = useState<TravelRadius>('medium');
  const [foodRestrictions, setFoodRestrictions] = useState<FoodRestriction[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [trip, setTrip] = useState<Trip | null>(null);

  const toggleFood = (food: FoodRestriction) =>
    setFoodRestrictions((prev) =>
      prev.includes(food) ? prev.filter((f) => f !== food) : [...prev, food],
    );

  const submit = async () => {
    setDrawing(true);
    try {
      setTrip(
        await createTrip({
          startDate,
          nights,
          region,
          filters: { transport, radius, foodRestrictions },
        }),
      );
    } catch (error) {
      console.warn('Failed to create trip:', error);
      setDrawing(false);
      notify(t('common.error'), t('common.retry'));
    }
  };

  const tripId = trip?.id;
  const showResult = useCallback(() => {
    if (!tripId) return;
    setDrawing(false);
    router.replace({ pathname: '/trip/[id]', params: { id: tripId } });
  }, [tripId]);

  const when = (
    <>
      <Section title={t('tripNew.when')}>
        <Calendar start={startDate} nights={nights} min={today} onChange={setStartDate} />
      </Section>
      <Section title={t('tripNew.howLong')} radio>
        {NIGHTS.map((n) => (
          <Chip key={n} label={format.duration(n)} selected={n === nights} onPress={() => setNights(n)} />
        ))}
      </Section>
    </>
  );
  const how = (
    <>
      <Section title={t('tripNew.where')} radio>
        <Chip label={t('tripNew.regionRandom')} selected={!region} onPress={() => setRegion(null)} />
        {KR_REGIONS.map((r) => (
          <Chip key={r.code} label={r.name} selected={region?.code === r.code} onPress={() => setRegion(r)} />
        ))}
      </Section>
      <Section title={t('tripNew.transport')} radio>
        {TRANSPORTS.map((v) => (
          <Chip key={v} label={t(`transport.${v}`)} selected={v === transport} onPress={() => setTransport(v)} />
        ))}
      </Section>
      <Section title={t('tripNew.radius')} radio>
        {RADII.map((v) => (
          <Chip key={v} label={t(`radius.${v}`)} selected={v === radius} onPress={() => setRadius(v)} />
        ))}
      </Section>
      <Section title={t('tripNew.food')} hint={t('tripNew.foodHint')} chips>
        {FOODS.map((v) => (
          <Chip
            key={v}
            role="checkbox"
            label={t(`food.${v}`)}
            selected={foodRestrictions.includes(v)}
            onPress={() => toggleFood(v)}
          />
        ))}
      </Section>
    </>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, wide && styles.spread]}>
        {wide ? (
          <>
            <View style={styles.page}>{when}</View>
            <View style={styles.page}>{how}</View>
          </>
        ) : (
          <>
            {when}
            {how}
          </>
        )}
      </ScrollView>
      <BottomBar>
        <Button label={t('tripNew.submit')} disabled={drawing} onPress={submit} />
      </BottomBar>
      {drawing && <DrawOverlay trip={trip} onDone={showResult} />}
    </View>
  );
}

interface SectionProps {
  title: string;
  hint?: string;
  /** 하나만 고르는 칩 묶음 */
  radio?: boolean;
  /** 여러 개를 고르는 칩 묶음 */
  chips?: boolean;
  children: ReactNode;
}

function Section({ title, hint, radio, chips, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      <View
        accessibilityRole={radio ? 'radiogroup' : undefined}
        accessibilityLabel={radio ? title : undefined}
        style={(radio || chips) && styles.chips}
      >
        {children}
      </View>
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40, gap: 36 },
  spread: { flexDirection: 'row', gap: 40 },
  page: { flex: 1, gap: 36 },
  section: { gap: 14 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
});
