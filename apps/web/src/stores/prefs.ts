import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface PrefsState {
  theme: 'light' | 'dark';
  accent: 'indigo' | 'blue' | 'violet' | 'emerald' | 'rose';
  density: 'comfortable' | 'compact';
  radius: 'sharp' | 'default' | 'round';
  sidebar: 'grouped' | 'flat' | 'compact';
  lang: 'fr' | 'ar' | 'en';
  set: (k: string, v: string) => void;
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      theme: 'light',
      accent: 'indigo',
      density: 'comfortable',
      radius: 'default',
      sidebar: 'grouped',
      lang: 'fr',
      set: (k, v) => set({ [k]: v } as any),
    }),
    { name: 'scolaris-prefs' },
  ),
);

export function applyPrefsToDocument(p: { theme: string; accent: string; density: string; radius: string; lang: string }) {
  const el = document.documentElement;
  el.dataset.theme = p.theme;
  el.dataset.accent = p.accent;
  el.dataset.density = p.density;
  el.dataset.radius = p.radius;
  el.setAttribute('dir', p.lang === 'ar' ? 'rtl' : 'ltr');
  el.setAttribute('lang', p.lang);
}
