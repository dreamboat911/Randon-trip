import type { ISODate } from '@/domain/types';

const pad = (n: number) => String(n).padStart(2, '0');

export interface DateParts {
  year: number;
  /** 1~12 */
  month: number;
  day: number;
  /** 0 = 일요일 */
  weekday: number;
}

export function toISO(year: number, month: number, day: number): ISODate {
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** 기기 현지 시각 기준 오늘 */
export function todayISO(now: Date = new Date()): ISODate {
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** 시간대 영향을 받지 않도록 날짜 계산은 모두 UTC로 한다. */
export function addDays(date: ISODate, days: number): ISODate {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function parseISO(date: ISODate): DateParts {
  const d = new Date(`${date}T00:00:00Z`);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
  };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
