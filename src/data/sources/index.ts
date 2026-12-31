import type { PlaceSource } from './PlaceSource';
import { SampleSource } from './SampleSource';
import { TourApiSource } from './TourApiSource';

const tourApiKey = process.env.EXPO_PUBLIC_TOUR_API_KEY?.trim();

export const sampleSource: PlaceSource = new SampleSource();

/** 인증키가 있으면 TourAPI, 없으면 내장 데이터를 쓴다. */
export const primarySource: PlaceSource = tourApiKey ? new TourApiSource(tourApiKey) : sampleSource;

export function getSource(id: string): PlaceSource {
  return id === primarySource.id ? primarySource : sampleSource;
}
