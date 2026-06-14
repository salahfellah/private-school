import type { Request } from 'express';

export interface RequestUser {
  userId: string;
  email: string;
  isSuperAdmin: boolean;
}

export interface AppRequest extends Request {
  user?: RequestUser;
  schoolId?: string;
  permissions?: string[];
  roleName?: string;
}

export interface ListQuery {
  page: number;
  limit: number;
  skip: number;
  search?: string;
  sortKey?: string;
  sortDir: 'asc' | 'desc';
}

export function parseListQuery(q: Record<string, any>, defaultSort?: string): ListQuery {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(q.limit, 10) || 20));
  let sortKey: string | undefined;
  let sortDir: 'asc' | 'desc' = 'asc';
  const sort = (q.sort as string) || defaultSort;
  if (sort) {
    const [k, d] = sort.split(':');
    sortKey = k;
    sortDir = d === 'desc' ? 'desc' : 'asc';
  }
  return {
    page,
    limit,
    skip: (page - 1) * limit,
    search: typeof q.search === 'string' && q.search.trim() ? q.search.trim() : undefined,
    sortKey,
    sortDir,
  };
}

export function listMeta(page: number, limit: number, total: number) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
