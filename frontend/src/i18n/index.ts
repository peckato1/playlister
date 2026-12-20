import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import dayjs from 'dayjs';
import 'dayjs/locale/cs';
import cs from './cs';
import en from './en';

export const LANGUAGES = ['cs', 'en'] as const
export type Language = typeof LANGUAGES[number]

/** Where an explicit choice of the language is kept; without one, the browser's is used */
const STORAGE_KEY = 'language'

/** The texts of another language: all the keys of the English ones, and any other plural forms, e.g. `_few` */
export type Translation<T = typeof en> = { [K in keyof T]: T[K] extends string ? string : Translation<T[K]> } & { [key: string]: unknown }

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}

// before the first change of the language, which is the detected one
i18n.on('languageChanged', () => {
  const language = currentLanguage()
  dayjs.locale(language)
  document.documentElement.lang = language
})

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { cs: { translation: cs }, en: { translation: en } },
    supportedLngs: LANGUAGES,
    nonExplicitSupportedLngs: true,  // e.g. cs-CZ
    load: 'languageOnly',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },  // React escapes
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: STORAGE_KEY,
      caches: [],  // only a choice in the switch is kept, see setLanguage
      // Slovak readers understand Czech better than English
      convertDetectedLanguage: (language: string) => language.toLowerCase().startsWith('sk') ? 'cs' : language,
    },
  })

export function currentLanguage(): Language {
  return i18n.resolvedLanguage === 'cs' ? 'cs' : 'en'
}

/** A choice of the reader, kept for the next visits */
export function setLanguage(language: Language) {
  localStorage.setItem(STORAGE_KEY, language)
  i18n.changeLanguage(language)
}

export default i18n
