import i18n from '../i18n';

export const fmtInt = (n: number) =>
  Math.round(n).toLocaleString('fr-FR').replace(/ /g, ' ');

// Wrap a value in a Unicode LTR isolate so amounts like "1 000 DA" keep their
// number+unit order inside an RTL (Arabic) paragraph instead of being reordered
// by the bidi algorithm. Invisible/no-op in LTR (French/English) layouts.
const ltr = (s: string) => `⁦${s}⁩`;

export const money = (n: number) => ltr(`${fmtInt(n)} DA`);

export const moneyK = (n: number) =>
  ltr(`${(n / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 0 })}k`);

export const fmtDate = (d: string | Date) =>
  new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export const fmtHour = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};

export const initials = (name: string) =>
  name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export const cn = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' ');

export const DAYS_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Espèces' },
  { value: 'CHEQUE', label: 'Chèque' },
  { value: 'TRANSFER', label: 'Versement' },
  { value: 'CARD', label: 'Carte' },
] as const;

export const methodLabel = (m: string) =>
  i18n.t(`paymentMethods.${m}`, { defaultValue: m });

export const dayName = (i: number) => i18n.t(`days.${i}`, { defaultValue: DAYS_FR[i] ?? String(i) });

export const timeAgo = (d: string | Date) => {
  const diff = Date.now() - new Date(d).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return i18n.t('time.now');
  if (min < 60) return i18n.t('time.minsAgo', { count: min });
  const h = Math.floor(min / 60);
  if (h < 24) return i18n.t('time.hoursAgo', { count: h });
  const days = Math.floor(h / 24);
  return days === 1 ? i18n.t('time.yesterday') : i18n.t('time.daysAgo', { count: days });
};
