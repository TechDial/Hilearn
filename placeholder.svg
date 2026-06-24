import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ThemeStore {
  isDark: boolean;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      isDark: false,
      toggleTheme: () => set((s) => ({ isDark: !s.isDark })),
    }),
    { name: 'raylene-theme', storage: createJSONStorage(() => AsyncStorage) }
  )
);

export type AppTheme = ReturnType<typeof getTheme>;

export function getTheme(isDark: boolean) {
  return {
    isDark,
    bg: isDark ? '#0F0F13' : '#F5F3FF',
    card: isDark ? '#1C1C26' : '#FFFFFF',
    cardAlt: isDark ? '#252533' : '#F9FAFB',
    border: isDark ? '#2E2E3F' : '#E5E7EB',
    text: isDark ? '#F1F0FF' : '#111827',
    textMuted: isDark ? '#8B8AA8' : '#6B7280',
    textFaint: isDark ? '#5C5B7A' : '#9CA3AF',
    accent: '#8B5CF6',
    accentLight: isDark ? '#2D1F4F' : '#EDE9FE',
    accentText: isDark ? '#C4B5FD' : '#7C3AED',
    green: '#10B981',
    greenLight: isDark ? '#052E1A' : '#D1FAE5',
    greenText: isDark ? '#34D399' : '#065F46',
    amber: '#F59E0B',
    amberLight: isDark ? '#2D1F05' : '#FEF3C7',
    amberText: isDark ? '#FCD34D' : '#92400E',
    red: '#EF4444',
    redLight: isDark ? '#2D0F0F' : '#FEE2E2',
    redText: isDark ? '#F87171' : '#B91C1C',
    tabBar: isDark ? '#15151F' : '#FFFFFF',
    tabBorder: isDark ? '#252533' : '#E5E7EB',
    headerBg: isDark ? '#15151F' : '#FFFFFF',
  };
}

export function useTheme() {
  const isDark = useThemeStore((s) => s.isDark);
  return getTheme(isDark);
}
