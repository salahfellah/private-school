import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar, Button, FormField, Modal, Segmented, toast } from '../../components/ui';
import { apiErrorMessage, get, getWithMeta, post } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { methodLabel, money, PAYMENT_METHODS } from '../../lib/utils';
import { useAuth } from '../../stores/auth';

interface Enrollment { id: string; groupName: string; subjectName: string; monthlyFee: number; status: string }
interface StudentLite { id: string; firstName: string; lastName: string; color: string; outstanding: number; enrollments: Enrollment[] }
interface SearchResult { students: { id: string; label: string; sub: string; color: string }[] }

const QUICK = [2000, 3000, 5000, 10000];

export function PaymentFormModal({ open, onClose, presetStudentId }: { open: boolean; onClose: () => void; presetStudentId?: string }) {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [studentId, setStudentId] = useState<string | undefined>(presetStudentId);
  const [search, setSearch] = useState('');
  const [enrollmentId, setEnrollmentId] = useState<string | undefined>();
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState('CASH');
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (open) { setStudentId(presetStudentId); setSearch(''); setEnrollmentId(undefined); setAmount(0); setMethod('CASH'); } }, [open, presetStudentId]);

  const { data: results } = useQuery({
    queryKey: ['search', search],
    queryFn: () => get<SearchResult>('/search', { q: search }),
    enabled: open && !presetStudentId && search.trim().length > 0,
  });

  const { data: student } = useQuery({
    queryKey: keys.students.detail(schoolId, studentId || ''),
    queryFn: () => get<StudentLite>(`/students/${studentId}`),
    enabled: open && !!studentId,
  });

  useEffect(() => {
    const active = student?.enrollments?.filter((e) => e.status === 'ACTIVE') || [];
    if (active.length && !enrollmentId) setEnrollmentId(active[0].id);
  }, [student]);

  const submit = async () => {
    if (!studentId || amount <= 0) { toast(t('payment.selectStudentAmount'), 'danger'); return; }
    setSaving(true);
    try {
      const res = await post<{ receiptNumber: string; sessionsCredited: number }>('/finance/payments', { studentId, enrollmentId, amount, method });
      qc.invalidateQueries({ queryKey: ['students', schoolId] });
      qc.invalidateQueries({ queryKey: ['finance', schoolId] });
      qc.invalidateQueries({ queryKey: keys.dashboard(schoolId) });
      toast(res.sessionsCredited
        ? t('payment.recordedSessions', { receipt: res.receiptNumber, sessions: res.sessionsCredited })
        : t('payment.recorded', { receipt: res.receiptNumber }));
      onClose();
    } catch (e) { toast(apiErrorMessage(e), 'danger'); }
    finally { setSaving(false); }
  };

  const activeEnrollments = student?.enrollments?.filter((e) => e.status === 'ACTIVE') || [];

  return (
    <Modal open={open} onClose={onClose} size="md" icon="wallet" title={t('payment.title')}
      subtitle={student ? `${student.firstName} ${student.lastName}` : t('payment.subtitle')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="primary" icon="check" onClick={submit} disabled={saving || !studentId}>{saving ? t('common.saving') : t('payment.collect')}</Button>
      </>}>
      {!presetStudentId && !student && (
        <FormField label={t('payment.student')} required>
          <input className="field focus-ring" placeholder={t('payment.searchStudent')} value={search} onChange={(e) => setSearch(e.target.value)} />
          {results && results.students.length > 0 && (
            <div className="mt-1.5 flex flex-col gap-1 max-h-40 overflow-y-auto">
              {results.students.map((s) => (
                <button key={s.id} type="button" onClick={() => { setStudentId(s.id); setSearch(''); }} className="flex items-center gap-2.5 p-2 rounded-[var(--r-md)] hover:bg-surface2 text-left">
                  <Avatar name={s.label} color={s.color} size={28} /><span className="text-[13px] text-fg">{s.label}</span><span className="text-[11.5px] text-subtle ml-auto">{s.sub}</span>
                </button>
              ))}
            </div>
          )}
        </FormField>
      )}

      {student && (
        <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-[var(--r-md)] bg-surface2">
          <Avatar name={`${student.firstName} ${student.lastName}`} color={student.color} size={36} />
          <div className="flex-1 min-w-0"><p className="text-[13.5px] font-medium text-fg">{student.firstName} {student.lastName}</p><p className="text-[12px] text-muted">{t('payment.outstanding', { amount: money(student.outstanding) })}</p></div>
        </div>
      )}

      {activeEnrollments.length > 0 && (
        <FormField label={t('payment.subjectGroup')}>
          <select className="field focus-ring" value={enrollmentId} onChange={(e) => setEnrollmentId(e.target.value)}>
            {activeEnrollments.map((e) => <option key={e.id} value={e.id}>{e.subjectName} · {e.groupName} ({money(e.monthlyFee)})</option>)}
          </select>
        </FormField>
      )}

      <FormField label={t('payment.amount')} required>
        <input className="field focus-ring tnum" type="number" min={0} value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} />
        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
          {QUICK.map((q) => <button key={q} type="button" onClick={() => setAmount(q)} className="px-2.5 py-1 rounded-[var(--r-md)] text-[12px] border border-border hover:bg-surface2 tnum">{money(q)}</button>)}
        </div>
      </FormField>

      <FormField label={t('payment.method')}>
        <Segmented value={method} onChange={setMethod} options={PAYMENT_METHODS.map((m) => ({ value: m.value, label: methodLabel(m.value) }))} />
      </FormField>
    </Modal>
  );
}
