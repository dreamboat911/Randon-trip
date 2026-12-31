import '@/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';

import { DialogHost } from '@/components/DialogHost';
import { colors } from '@/theme/colors';

export default function RootLayout() {
  const { t } = useTranslation();

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerBackButtonDisplayMode: 'minimal',
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="trip/new" options={{ title: t('tripNew.title') }} />
        <Stack.Screen name="trip/[id]" options={{ title: t('tripDetail.title') }} />
        <Stack.Screen name="place/[id]" options={{ title: t('placeDetail.title') }} />
      </Stack>
      <DialogHost />
    </>
  );
}
