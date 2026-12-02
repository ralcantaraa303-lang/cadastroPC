import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { appPrefsStorage } from '@/services/storage';
import en from './locales/en.json';
import pt from './locales/pt.json';

export type SupportedLanguage = 'pt' | 'en';

const LANGUAGE_STORAGE_KEY = 'rigforge.language';

export function getPersistedLanguage(): SupportedLanguage {
  const stored = appPrefsStorage.getString(LANGUAGE_STORAGE_KEY);
  if (stored === 'pt' || stored === 'en') {
    return stored;
  }
  return 'pt';
}

export async function setPersistedLanguage(lang: SupportedLanguage): Promise<void> {
  appPrefsStorage.set(LANGUAGE_STORAGE_KEY, lang);
  if (i18n.language !== lang) {
    await i18n.changeLanguage(lang);
  }
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    compatibilityJSON: 'v4',
    resources: {
      en: { translation: en },
      pt: { translation: pt },
    },
    lng: getPersistedLanguage(),
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });
}

export default i18n;

