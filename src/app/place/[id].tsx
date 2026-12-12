import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function PlaceDetailScreen() {
  const { t } = useTranslation();
  return <Placeholder message={t('common.comingSoon')} />;
}
