"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toCsv = toCsv;
function toCsv(rows, columns) {
    const escape = (v) => {
        const s = v == null ? '' : String(v);
        return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = columns.map((c) => escape(c.label)).join(',');
    const body = rows.map((r) => columns.map((c) => escape(r[c.key])).join(',')).join('\n');
    return `﻿${header}\n${body}\n`;
}
//# sourceMappingURL=csv.js.map