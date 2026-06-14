"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const types_1 = require("./types");
describe('parseListQuery', () => {
    it('defaults to page 1, limit 20, ascending', () => {
        const q = (0, types_1.parseListQuery)({});
        expect(q).toMatchObject({ page: 1, limit: 20, skip: 0, sortDir: 'asc' });
    });
    it('computes skip from page and limit', () => {
        expect((0, types_1.parseListQuery)({ page: '3', limit: '15' }).skip).toBe(30);
    });
    it('clamps limit to 100 and floors page at 1', () => {
        expect((0, types_1.parseListQuery)({ limit: '500' }).limit).toBe(100);
        expect((0, types_1.parseListQuery)({ page: '0' }).page).toBe(1);
        expect((0, types_1.parseListQuery)({ page: '-4' }).page).toBe(1);
    });
    it('parses "key:desc" sort tokens', () => {
        const q = (0, types_1.parseListQuery)({ sort: 'name:desc' });
        expect(q.sortKey).toBe('name');
        expect(q.sortDir).toBe('desc');
    });
    it('applies the default sort when none is supplied', () => {
        expect((0, types_1.parseListQuery)({}, 'lastName:asc').sortKey).toBe('lastName');
    });
    it('trims blank search to undefined', () => {
        expect((0, types_1.parseListQuery)({ search: '   ' }).search).toBeUndefined();
        expect((0, types_1.parseListQuery)({ search: ' Ali ' }).search).toBe('Ali');
    });
});
describe('listMeta', () => {
    it('computes totalPages, never below 1', () => {
        expect((0, types_1.listMeta)(1, 20, 45)).toEqual({ page: 1, limit: 20, total: 45, totalPages: 3 });
        expect((0, types_1.listMeta)(1, 20, 0).totalPages).toBe(1);
    });
});
//# sourceMappingURL=types.spec.js.map