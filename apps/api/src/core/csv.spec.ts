import { toCsv } from './csv';

describe('toCsv', () => {
  const cols = [
    { key: 'name', label: 'Nom' },
    { key: 'amount', label: 'Montant' },
  ];

  it('emits a header row then data rows', () => {
    const out = toCsv([{ name: 'Ali', amount: 1500 }], cols);
    const lines = out.replace(/^﻿/, '').trim().split('\n');
    expect(lines[0]).toBe('Nom,Montant');
    expect(lines[1]).toBe('Ali,1500');
  });

  it('prefixes a UTF-8 BOM so Excel reads accents', () => {
    expect(toCsv([], cols).charCodeAt(0)).toBe(0xfeff);
  });

  it('quotes and escapes values containing commas, quotes or newlines', () => {
    const out = toCsv([{ name: 'Ben, "Le" Roi', amount: 'a\nb' }], cols);
    expect(out).toContain('"Ben, ""Le"" Roi"');
    expect(out).toContain('"a\nb"');
  });

  it('renders null/undefined as empty cells', () => {
    const out = toCsv([{ name: null, amount: undefined }], cols).replace(/^﻿/, '');
    expect(out.trim().split('\n')[1]).toBe(',');
  });
});
