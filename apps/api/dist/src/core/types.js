"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseListQuery = parseListQuery;
exports.listMeta = listMeta;
function parseListQuery(q, defaultSort) {
    const page = Math.max(1, parseInt(q.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(q.limit, 10) || 20));
    let sortKey;
    let sortDir = 'asc';
    const sort = q.sort || defaultSort;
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
function listMeta(page, limit, total) {
    return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
//# sourceMappingURL=types.js.map