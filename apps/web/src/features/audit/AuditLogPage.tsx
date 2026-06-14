import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Badge, Button, Card, EmptyState, PageHeader, SearchInput, TableSkeleton,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { getWithMeta } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { useAuth } from '../../stores/auth';

interface AuditRow { id: string; action: string; entityType: string; entityId: string | null; actor: string; at: string }

const ACTION_ICON: Record<string, string> = {
  create: 'plus-circle', update: 'edit', delete: 'trash', void: 'x', pay: 'wallet',
  record: 'wallet', remind: 'send', save: 'check-circle', withdraw: 'user',
};
function iconFor(action: string) {
  const verb = action.split('.').pop() || '';
  return ACTION_ICON[verb] || 'activity';
}
function toneFor(action: string) {
  if (action.includes('delete') || action.includes('void') || action.includes('withdraw')) return 'danger';
  if (action.includes('create') || action.includes('record')) return 'success';
  if (action.includes('update')) return 'warning';
  return 'neutral';
}
const localeOf = (lng: string) => (lng === 'ar' ? 'ar' : lng === 'en' ? 'en-GB' : 'fr-FR');

export default function AuditLogPage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');

  const params = { page, limit: 25, action: action || undefined };
  const { data, isLoading } = useQuery({
    queryKey: keys.audit(schoolId, params),
    queryFn: () => getWithMeta<AuditRow[]>('/audit-logs', params),
  });
  const rows = data?.data || [];
  const meta = data?.meta;

  return (
    <div>
      <PageHeader title={t('pages.audit.title')} subtitle={t('pages.audit.subtitle')} />

      <div className="mb-4"><SearchInput value={action} onChange={(v) => { setAction(v); setPage(1); }} placeholder={t('audit.searchPlaceholder')} className="w-full sm:w-96" /></div>

      {isLoading ? <TableSkeleton rows={10} /> : !rows.length ? (
        <Card><EmptyState icon="file-text" title={t('audit.empty')} body={t('audit.emptyBody')} /></Card>
      ) : (
        <Card pad={false} className="overflow-hidden">
          <div className="flex flex-col">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 border-b border-border last:border-0 hover:bg-surface2">
                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 badge-${toneFor(r.action)}`}><Icon name={iconFor(r.action)} size={14} /></span>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-fg truncate">{r.action}</p>
                  <p className="text-[12px] text-subtle">{r.entityType}{r.entityId ? ` · ${r.entityId.slice(0, 8)}` : ''}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <Badge tone="neutral">{r.actor}</Badge>
                  <p className="text-[11px] text-subtle mt-0.5">{new Date(r.at).toLocaleString(localeOf(i18n.language))}</p>
                </div>
              </div>
            ))}
          </div>
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <span className="text-[12.5px] text-muted">{t('audit.pageInfo', { page: meta.page, totalPages: meta.totalPages, total: meta.total })}</span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" icon="chevron-left" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t('common.prev')}</Button>
                <Button size="sm" variant="secondary" iconRight="chevron-right" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>{t('common.next')}</Button>
              </div>
            </div>
          )}
        </Card>
      )}
      <button onClick={() => navigate('/settings')} className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg mt-4"><Icon name="arrow-left" size={15} /> {t('audit.backToSettings')}</button>
    </div>
  );
}
