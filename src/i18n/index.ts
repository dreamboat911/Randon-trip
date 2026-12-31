import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { ko, type Translation } from './locales/ko';

/** 새 언어를 추가할 때는 locales/에 파일을 만들고 여기에 등록한다. */
export const resources = {
  ko: { translation: ko },
} as const;

export type SupportedLanguage = keyof typeof resources;
export const DEFAULT_LANGUAGE: SupportedLanguage = 'ko';

function detectLanguage(): SupportedLanguage {
  const code = getLocales()[0]?.languageCode ?? DEFAULT_LANGUAGE;
  return code in resources ? (code as SupportedLanguage) : DEFAULT_LANGUAGE;
}

// eslint-disable-next-line import/no-named-as-default-member
void i18n.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
});

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: Translation };
  }
}

export default i18n;
