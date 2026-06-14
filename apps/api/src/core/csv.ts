/** Minimal RFC-4180 CSV serializer (UTF-8 BOM so Excel reads accents). */
export function toCsv(rows: Record<string, any>[], columns: { key: string; label: string }[]): string {
  const escape = (v: any) => {
    const s = v == null ? '' : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map((c) => escape(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => escape(r[c.key])).join(',')).join('\n');
  return `﻿${header}\n${body}\n`;
}
