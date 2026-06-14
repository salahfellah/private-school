import { listMeta, parseListQuery } from './types';

describe('parseListQuery', () => {
  it('defaults to page 1, limit 20, ascending', () => {
    const q = parseListQuery({});
    expect(q).toMatchObject({ page: 1, limit: 20, skip: 0, sortDir: 'asc' });
  });

  it('computes skip from page and limit', () => {
    expect(parseListQuery({ page: '3', limit: '15' }).skip).toBe(30);
  });

  it('clamps limit to 100 and floors page at 1', () => {
    expect(parseListQuery({ limit: '500' }).limit).toBe(100);
    expect(parseListQuery({ page: '0' }).page).toBe(1);
    expect(parseListQuery({ page: '-4' }).page).toBe(1);
  });

  it('parses "key:desc" sort tokens', () => {
    const q = parseListQuery({ sort: 'name:desc' });
    expect(q.sortKey).toBe('name');
    expect(q.sortDir).toBe('desc');
  });

  it('applies the default sort when none is supplied', () => {
    expect(parseListQuery({}, 'lastName:asc').sortKey).toBe('lastName');
  });

  it('trims blank search to undefined', () => {
    expect(parseListQuery({ search: '   ' }).search).toBeUndefined();
    expect(parseListQuery({ search: ' Ali ' }).search).toBe('Ali');
  });
});

describe('listMeta', () => {
  it('computes totalPages, never below 1', () => {
    expect(listMeta(1, 20, 45)).toEqual({ page: 1, limit: 20, total: 45, totalPages: 3 });
    expect(listMeta(1, 20, 0).totalPages).toBe(1);
  });
});
