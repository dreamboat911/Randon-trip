import { randomUUID } from 'expo-crypto';

import { getSource, primarySource, sampleSource } from '@/data/sources';
import { generateTrip, rerollSlot, type TripRequest } from '@/domain/itinerary';
import type { Trip } from '@/domain/types';
import { saveTrip } from '@/storage/tripStorage';

/** 일정을 만들어 저장한다. 온라인 데이터를 못 쓰면 내장 데이터로 만든다. */
export async function createTrip(request: TripRequest): Promise<Trip> {
  const id = randomUUID();
  let trip: Trip;
  try {
    trip = await generateTrip(request, primarySource, { id });
  } catch (error) {
    if (primarySource === sampleSource) throw error;
    console.warn('Falling back to built-in places:', error);
    trip = await generateTrip(request, sampleSource, { id });
  }
  await saveTrip(trip);
  return trip;
}

export async function rerollAndSave(
  trip: Trip,
  dayIndex: number,
  slotIndex: number,
): Promise<Trip | null> {
  const next = await rerollSlot(trip, dayIndex, slotIndex, getSource(trip.sourceId));
  if (next) await saveTrip(next);
  return next;
}
