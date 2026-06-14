import { describe, expect, it } from 'vitest';
import { fmtHour, initials, methodLabel, money, moneyK, toMin } from './utils';

// money()/moneyK() wrap their output in Unicode LTR isolates (U+2066/U+2069)
// so amounts render correctly inside RTL (Arabic) text. Strip them for assertions.
const plain = (s: string) => s.replace(/[⁦⁩]/g, '');

describe('formatters', () => {
  it('formats money with DA suffix', () => {
    expect(plain(money(0))).toBe('0 DA');
    expect(money(1500)).toContain('DA');
    expect(money(1500)).toContain('1');
  });

  it('abbreviates thousands', () => {
    expect(plain(moneyK(12000))).toBe('12k');
    expect(plain(moneyK(3500))).toMatch(/k$/);
  });

  it('formats minutes as HH:MM', () => {
    expect(fmtHour(480)).toBe('08:00');
    expect(fmtHour(570)).toBe('09:30');
    expect(fmtHour(0)).toBe('00:00');
  });

  it('parses HH:MM to minutes (round-trips with fmtHour)', () => {
    expect(toMin('08:00')).toBe(480);
    expect(toMin('14:45')).toBe(885);
    expect(fmtHour(toMin('10:15'))).toBe('10:15');
  });

  it('builds two-letter initials', () => {
    expect(initials('Yacine Mansouri')).toBe('YM');
    expect(initials('Omar')).toBe('O');
  });

  it('maps payment method codes to French labels', () => {
    expect(methodLabel('CASH')).toBe('Espèces');
    expect(methodLabel('CHEQUE')).toBe('Chèque');
    expect(methodLabel('UNKNOWN')).toBe('UNKNOWN');
  });
});
