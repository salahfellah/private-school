import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import en from './locales/en.json';
import fr from './locales/fr.json';
import { usePrefs } from '../stores/prefs';

i18n.use(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: usePrefs.getState().lang,
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
});

// Keep i18next in sync with the prefs store (language switcher).
usePrefs.subscribe((state) => {
  if (state.lang !== i18n.language) i18n.changeLanguage(state.lang);
});

export default i18n;
