import { useTranslation } from 'react-i18next';

import type { ISODate } from '@/domain/types';
import { addDays, parseISO } from '@/utils/date';

type WeekdayKey = '0' | '1' | '2' | '3' | '4' | '5' | '6';
export const WEEKDAYS: WeekdayKey[] = ['0', '1', '2', '3', '4', '5', '6'];

/** 날짜와 기간을 현재 언어에 맞게 표시한다. */
export function useFormat() {
  const { t } = useTranslation();

  const date = (iso: ISODate) => {
    const { month, day, weekday } = parseISO(iso);
    return t('date.dayWithWeekday', { month, day, weekday: t(`weekday.${WEEKDAYS[weekday]!}`) });
  };
  const duration = (nights: number) =>
    nights === 0 ? t('duration.dayTrip') : t('duration.nightsDays', { nights, days: nights + 1 });
  const range = (start: ISODate, end: ISODate) =>
    start === end ? date(start) : t('date.range', { start: date(start), end: date(end) });
  const tripDates = (start: ISODate, nights: number) => range(start, addDays(start, nights));

  return { date, duration, range, tripDates };
}
