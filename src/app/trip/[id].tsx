import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';
import type { Trip } from '@/domain/types';
import { getTrip } from '@/storage/tripStorage';

export default function TripDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);

  useEffect(() => {
    getTrip(id).then((found) => setTrip(found ?? null));
  }, [id]);

  if (trip === undefined) return null;
  if (trip === null) return <Placeholder message={t('tripDetail.notFound')} />;
  return <Placeholder message={t('common.comingSoon')} />;
}
