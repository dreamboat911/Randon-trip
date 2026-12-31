import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Modal, StyleSheet, Text, View } from 'react-native';

import { KR_REGIONS } from '@/data/kr/regions';
import type { Trip } from '@/domain/types';
import { colors } from '@/theme/colors';
import { success, tick } from '@/utils/haptics';

/** 이름이 바뀌는 간격(ms). 뒤로 갈수록 느려져 멈춘다. */
const SPIN = [60, 60, 60, 70, 70, 80, 90, 100, 120, 150, 190, 240, 300];
const HOLD_MS = 700;

interface Reel {
  title: string;
  names: string[];
}

interface Props {
  /** null이면 아직 일정을 만드는 중 */
  trip: Trip | null;
  onDone: () => void;
}

/** 뽑기 연출: 지역(랜덤일 때) → 장소 순서로 이름이 돌다가 멈춘다. */
export function DrawOverlay({ trip, onDone }: Props) {
  return (
    <Modal visible animationType="fade" onRequestClose={() => {}}>
      <View style={styles.container}>
        {trip ? <Reels trip={trip} onDone={onDone} /> : <Waiting />}
      </View>
    </Modal>
  );
}

function Waiting() {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => i + 1), 80);
    return () => clearInterval(timer);
  }, []);
  return <Window title={t('draw.region')} name={KR_REGIONS[index % KR_REGIONS.length]!.name} />;
}

function Reels({ trip, onDone }: { trip: Trip; onDone: () => void }) {
  const { t } = useTranslation();
  const [reels] = useState<Reel[]>(() => {
    const first = trip.days[0]!.slots.flatMap((s) => (s.place ? [s.place.name] : []));
    const all = trip.days.flatMap((d) => d.slots.flatMap((s) => (s.place ? [s.place.name] : [])));
    const spin = (pool: string[], result: string) => [
      ...SPIN.slice(1).map((_, i) => pool[(i * 5 + 1) % pool.length]!),
      result,
    ];
    return [
      ...(trip.regionWasRandom
        ? [{ title: t('draw.region'), names: spin(KR_REGIONS.map((r) => r.name), trip.region.name) }]
        : []),
      {
        title: t('draw.places', { region: trip.region.name }),
        names: spin(all, first[0] ?? all[0]!),
      },
    ];
  });
  const [step, setStep] = useState({ reel: 0, index: 0 });
  const { title, names } = reels[step.reel]!;
  const stopped = step.index === names.length - 1;

  useEffect(() => {
    if (stopped) success();
    else tick();
    const timer = setTimeout(
      () => {
        if (!stopped) setStep((s) => ({ ...s, index: s.index + 1 }));
        else if (step.reel < reels.length - 1) setStep({ reel: step.reel + 1, index: 0 });
        else onDone();
      },
      stopped ? HOLD_MS : SPIN[step.index],
    );
    return () => clearTimeout(timer);
  }, [step, stopped, reels.length, onDone]);

  return <Window title={title} name={names[step.index]!} stopped={stopped} />;
}

function Window({ title, name, stopped = false }: { title: string; name: string; stopped?: boolean }) {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!stopped) return;
    scale.setValue(0.8);
    Animated.timing(scale, {
      toValue: 1,
      duration: 350,
      easing: Easing.out(Easing.back(2.5)),
      useNativeDriver: true,
    }).start();
  }, [stopped, scale]);

  return (
    <>
      <Text style={styles.title}>{title}</Text>
      <Animated.View style={[styles.window, stopped && styles.windowStopped, { transform: [{ scale }] }]}>
        <Text style={styles.name} numberOfLines={2} adjustsFontSizeToFit>
          {name}
        </Text>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 24,
    backgroundColor: colors.primary,
  },
  title: { color: colors.onPrimary, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  window: {
    width: '100%',
    maxWidth: 420,
    height: 170,
    borderRadius: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  windowStopped: { backgroundColor: colors.sun },
  name: { fontSize: 40, fontWeight: '900', color: colors.text, textAlign: 'center' },
});
