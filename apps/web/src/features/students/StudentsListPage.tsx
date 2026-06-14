import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, PageHeader, PaymentBadge,
  SearchInput, Segmented, TableSkeleton, toast,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, del, downloadFile, getWithMeta, post } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { money } from '../../lib/utils';
import { useAuth, useCan } from '../../stores/auth';
import { P } from '../../lib/permissions';
import { StudentFormModal, StudentForForm } from './StudentFormModal';

interface StudentRow {
  id: string; firstName: string; lastName: string; matricule: string; level: string; color: string;
  monthlyTotal: number; paymentStatus: string;
  enrollments: { id: string; groupName: string; subjectColor: string; sessionsRemaining: number; status: string }[];
}
interface ListData { items: StudentRow[]; viewCounts: { all: number; unpaid: number; partial: number; low: number; new: number } }

const VIEW_VALUES = ['all', 'unpaid', 'partial', 'low', 'new'];

export default function StudentsListPage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const can = useCan();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<StudentForForm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<StudentRow | null>(null);

  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t); }, [search]);
  useEffect(() => { setPage(1); setSelected([]); }, [view, debounced]);

  // open create modal when navigated with ?new=1
  useEffect(() => {
    if (params.get('new') === '1') { setEditing(null); setModalOpen(true); params.delete('new'); setParams(params, { replace: true }); }
  }, [params]);

  const queryParams = { view, search: debounced || undefined, page, limit: 15 };
  const { data, meta, isLoading } = useStudents(schoolId, queryParams);

  const items = data?.items || [];
  const counts = data?.viewCounts;
  const allSelected = items.length > 0 && selected.length === items.length;

  const toggleAll = () => setSelected(allSelected ? [] : items.map((s) => s.id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const remind = async () => {
    try {
      const res = await post<{ sent: number }>('/students/bulk/reminders', { studentIds: selected });
      toast(t('students.remindersSent', { count: res.sent }));
      setSelected([]);
    } catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    try {
      await del(`/students/${confirmDelete.id}`);
      qc.invalidateQueries({ queryKey: ['students', schoolId] });
      toast(t('students.withdrawn'));
    } catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };

  return (
    <div>
      <PageHeader title={t('pages.students.title')} subtitle={counts ? t('pages.students.subtitle', { count: counts.all }) : undefined}
        actions={<>
          {can(P.STUDENTS_EXPORT) && <Button variant="secondary" icon="download" onClick={() => downloadFile('/students/export', 'eleves.csv', { view, search: debounced || undefined }).catch((e) => toast(apiErrorMessage(e), 'danger'))}>{t('common.export')}</Button>}
          {can(P.STUDENTS_CREATE) && <Button variant="primary" icon="user-plus" onClick={() => { setEditing(null); setModalOpen(true); }}>{t('students.newStudent')}</Button>}
        </>} />

      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <Segmented value={view} onChange={setView} options={VIEW_VALUES.map((v) => ({
          value: v,
          label: counts ? `${t('students.views.' + v)} (${(counts as any)[v]})` : t('students.views.' + v),
        }))} />
        <SearchInput value={search} onChange={setSearch} placeholder={t('students.searchPlaceholder')} className="w-full sm:w-72" />
      </div>

      {selected.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 mb-3 rounded-[var(--r-md)] bg-primary-weak animate-pop">
          <span className="text-[13px] font-medium text-on-tint">{t('students.selectedCount', { count: selected.length })}</span>
          <div className="flex items-center gap-2">
            {can(P.STUDENTS_REMIND) && <Button size="sm" variant="secondary" icon="send" onClick={remind}>{t('students.remind')}</Button>}
            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>{t('common.cancel')}</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <TableSkeleton rows={8} />
      ) : items.length === 0 ? (
        <Card><EmptyState icon="users" title={t('students.empty')} body={t('students.emptyBody')} /></Card>
      ) : (
        <Card pad={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-surface2 border-b border-border text-[11.5px] uppercase tracking-wide text-subtle">
                  <th className="w-10 px-3 py-2.5"><input type="checkbox" checked={allSelected} onChange={toggleAll} className="align-middle" /></th>
                  <th className="text-left px-3 py-2.5 font-semibold">{t('students.thStudent')}</th>
                  <th className="text-left px-3 py-2.5 font-semibold hidden sm:table-cell">{t('students.thLevel')}</th>
                  <th className="text-left px-3 py-2.5 font-semibold hidden md:table-cell">{t('students.thGroups')}</th>
                  <th className="text-right px-3 py-2.5 font-semibold">{t('students.thMonthly')}</th>
                  <th className="text-left px-3 py-2.5 font-semibold">{t('students.thStatus')}</th>
                  <th className="w-10 px-3 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0 hover:bg-surface2 cursor-pointer" onClick={() => navigate(`/students/${s.id}`)}>
                    <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggle(s.id)} /></td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={`${s.firstName} ${s.lastName}`} color={s.color} size={32} />
                        <div className="min-w-0"><p className="font-medium text-fg truncate">{s.firstName} {s.lastName}</p><p className="text-[11.5px] text-subtle">{s.matricule}</p></div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 hidden sm:table-cell"><Badge tone="neutral">{s.level}</Badge></td>
                    <td className="px-3 py-2.5 hidden md:table-cell">
                      <div className="flex items-center gap-1 flex-wrap">
                        {s.enrollments.filter((e) => e.status === 'ACTIVE').slice(0, 3).map((e) => (
                          <span key={e.id} className="inline-flex items-center gap-1 text-[11.5px] text-muted">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: e.subjectColor }} />{e.groupName}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tnum">{money(s.monthlyTotal)}</td>
                    <td className="px-3 py-2.5"><PaymentBadge status={s.paymentStatus} /></td>
                    <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => navigate(`/students/${s.id}`)} aria-label={t('common.open')}><Icon name="chevron-right" size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <span className="text-[12.5px] text-muted">{t('students.pageInfo', { page: meta.page, totalPages: meta.totalPages, total: meta.total })}</span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" icon="chevron-left" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t('common.prev')}</Button>
                <Button size="sm" variant="secondary" iconRight="chevron-right" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>{t('common.next')}</Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <StudentFormModal open={modalOpen} onClose={() => setModalOpen(false)} student={editing} />
      <ConfirmDialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={doDelete}
        title={t('students.deleteTitle')} confirmLabel={t('students.deleteConfirm')}
        body={confirmDelete ? t('students.deleteBody', { name: `${confirmDelete.firstName} ${confirmDelete.lastName}` }) : ''} />
    </div>
  );
}

function useStudents(schoolId: string, params: Record<string, any>) {
  const { data, ...rest } = useQuery({
    queryKey: keys.students.list(schoolId, params),
    queryFn: () => getWithMeta<ListData>('/students', params),
  });
  return { data: data?.data, meta: data?.meta, ...rest };
}
