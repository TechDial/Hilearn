import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, NativeModules } from 'react-native';
import en from '@/locales/en.json';
import pt from '@/locales/pt.json';

// Supported languages
export type SupportedLanguage = 'en' | 'pt';

export const LANGUAGES: { code: SupportedLanguage; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'pt', label: 'Portuguese', nativeLabel: 'Português' },
];

const translations: Record<SupportedLanguage, typeof en> = { en, pt };

// Detect system language
function getSystemLanguage(): SupportedLanguage {
  try {
    let locale = 'en';
    if (Platform.OS === 'ios') {
      locale =
        NativeModules.SettingsManager?.settings?.AppleLocale ||
        NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] ||
        'en';
    } else if (Platform.OS === 'android') {
      locale = NativeModules.I18nManager?.localeIdentifier || 'en';
    } else {
      // Web
      locale = typeof navigator !== 'undefined' ? navigator.language : 'en';
    }
    const langCode = locale.split(/[-_]/)[0].toLowerCase();
    if (langCode in translations) return langCode as SupportedLanguage;
    return 'en';
  } catch {
    return 'en';
  }
}

// Language store (persisted)
interface LanguageStore {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
}

export const useLanguageStore = create<LanguageStore>()(
  persist(
    (set) => ({
      language: getSystemLanguage(),
      setLanguage: (lang) => set({ language: lang }),
    }),
    {
      name: 'raylene-language',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Deep get a nested key from an object using dot notation
// e.g., get(obj, 'tabs.today') => obj.tabs.today
function deepGet(obj: Record<string, unknown>, path: string): string {
  const keys = path.split('.');
  let current: unknown = obj;
  for (const key of keys) {
    if (current && typeof current === 'object' && key in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return path; // fallback: return the key itself
    }
  }
  return typeof current === 'string' ? current : path;
}

/**
 * Translation hook. Returns a `tr()` function.
 *
 * Usage:
 *   const tr = useTranslation();
 *   tr('tabs.today')       // "Today" or "Hoje"
 *   tr('common.cancel')    // "Cancel" or "Cancelar"
 */
export function useTranslation() {
  const language = useLanguageStore((s) => s.language);
  const dict = translations[language] || translations.en;

  return function tr(key: string): string {
    return deepGet(dict as unknown as Record<string, unknown>, key);
  };
}
