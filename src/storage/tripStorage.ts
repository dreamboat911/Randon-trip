import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Trip } from '@/domain/types';

/** 저장 형식이 바뀌면 버전을 올리고 마이그레이션을 추가한다. */
const STORAGE_KEY = 'trips:v1';

async function readAll(): Promise<Trip[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Trip[]) : [];
  } catch {
    return [];
  }
}

async function writeAll(trips: Trip[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
}

/** 최근에 만든 여행이 먼저 오도록 정렬해서 돌려준다. */
export async function listTrips(): Promise<Trip[]> {
  const trips = await readAll();
  return trips.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getTrip(id: string): Promise<Trip | undefined> {
  const trips = await readAll();
  return trips.find((t) => t.id === id);
}

/** 같은 id가 있으면 덮어쓰고, 없으면 추가한다. */
export async function saveTrip(trip: Trip): Promise<void> {
  const trips = await readAll();
  const index = trips.findIndex((t) => t.id === trip.id);
  if (index >= 0) trips[index] = trip;
  else trips.push(trip);
  await writeAll(trips);
}

export async function deleteTrip(id: string): Promise<void> {
  const trips = await readAll();
  await writeAll(trips.filter((t) => t.id !== id));
}
