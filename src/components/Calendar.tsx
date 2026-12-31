import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ISODate } from '@/domain/types';
import { useFormat, WEEKDAYS } from '@/i18n/useFormat';
import { colors } from '@/theme/colors';
import { addDays, daysInMonth, parseISO, toISO } from '@/utils/date';

interface Props {
  start: ISODate;
  nights: number;
  min: ISODate;
  onChange: (date: ISODate) => void;
}

/** 출발일을 고르는 달력. 여행 기간 전체를 색으로 보여 준다. */
export function Calendar({ start, nights, min, onChange }: Props) {
  const { t } = useTranslation();
  const format = useFormat();
  const [view, setView] = useState(() => parseISO(start));
  const { year, month } = view;

  const end = addDays(start, nights);
  const monthStart = toISO(year, month, 1);
  const leading = parseISO(monthStart).weekday;
  const cells: (ISODate | null)[] = [
    ...Array<null>(leading).fill(null),
    ...Array.from({ length: daysInMonth(year, month) }, (_, i) => toISO(year, month, i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  const canGoBack = monthStart > min;
  const goBack = () => setView(parseISO(addDays(monthStart, -1)));
  const goNext = () => setView(parseISO(addDays(monthStart, daysInMonth(year, month))));

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.month}>{t('date.month', { year, month })}</Text>
        <View style={styles.arrows}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('calendar.previous')}
            disabled={!canGoBack}
            onPress={goBack}
            style={styles.arrow}
          >
            <Ionicons name="chevron-back" size={22} color={canGoBack ? colors.text : colors.disabled} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('calendar.next')}
            onPress={goNext}
            style={styles.arrow}
          >
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>
      </View>
      <View style={styles.week}>
        {WEEKDAYS.map((day) => (
          <Text key={day} style={styles.weekday}>
            {t(`weekday.${day}`)}
          </Text>
        ))}
      </View>
      {weeks.map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((date, j) => {
            if (!date) return <View key={j} style={styles.cell} />;
            const disabled = date < min;
            const isEdge = date === start || date === end;
            const inRange = date >= start && date <= end;
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityLabel={format.date(date)}
                accessibilityState={{ selected: inRange, disabled }}
                disabled={disabled}
                onPress={() => onChange(date)}
                style={[
                  styles.cell,
                  inRange && nights > 0 && styles.inRange,
                  date === start && styles.rangeStart,
                  date === end && styles.rangeEnd,
                ]}
              >
                <View style={[styles.day, isEdge && styles.dayEdge]}>
                  <Text
                    style={[
                      styles.dayText,
                      disabled && styles.dayDisabled,
                      isEdge && styles.dayEdgeText,
                    ]}
                  >
                    {parseISO(date).day}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  month: { fontSize: 16, fontWeight: '700', color: colors.text },
  arrows: { flexDirection: 'row' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 13, color: colors.textMuted, paddingVertical: 6 },
  cell: { flex: 1, height: 44, marginVertical: 2, alignItems: 'center', justifyContent: 'center' },
  inRange: { backgroundColor: colors.primarySoft },
  rangeStart: { borderTopLeftRadius: 22, borderBottomLeftRadius: 22 },
  rangeEnd: { borderTopRightRadius: 22, borderBottomRightRadius: 22 },
  day: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dayEdge: { backgroundColor: colors.primary },
  dayText: { fontSize: 16, color: colors.text },
  dayDisabled: { color: colors.disabled },
  dayEdgeText: { color: colors.onPrimary, fontWeight: '700' },
});
