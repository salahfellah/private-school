/* Scolaris UI primitives — TSX port of the design's ui.jsx (do not redesign). */
import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';
import { initials as initialsOf } from '../lib/utils';

/* ---- Avatar ---- */
export function Avatar({ name, color = '#6366f1', size = 34 }: { name: string; color?: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, background: `color-mix(in oklab, ${color} 18%, var(--c-surface))`, color, fontSize: size * 0.38 }}
      className="inline-flex items-center justify-center rounded-full font-semibold flex-shrink-0 select-none ring-line"
    >
      {initialsOf(name || '?')}
    </span>
  );
}

/* ---- Badge ---- */
export function Badge({ tone = 'neutral', dot = false, children, className = '' }: { tone?: string; dot?: boolean; children: ReactNode; className?: string }) {
  return <span className={`badge badge-${tone} ${dot ? 'badge-dot' : ''} ${className}`}>{children}</span>;
}

const PAY_TONE: Record<string, string> = {
  OK: 'success', PARTIAL: 'warning', UNPAID: 'danger',
  COMPLETED: 'success', VOID: 'neutral', REFUNDED: 'warning',
};
export function PaymentBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const key = status in PAY_TONE ? status : 'OK';
  return <Badge tone={PAY_TONE[key]} dot>{t(`payBadge.${key}`)}</Badge>;
}

/* ---- Button ---- */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
  size?: '' | 'sm' | 'lg';
  icon?: string;
  iconRight?: string;
}
export function Button({ variant = 'secondary', size = '', icon, iconRight, children, className = '', ...rest }: ButtonProps) {
  const sz = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
  const onlyIcon = icon && !children;
  return (
    <button className={`btn btn-${variant} ${sz} ${onlyIcon ? 'btn-icon' : ''} focus-ring ${className}`} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : 16} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 15 : 16} />}
    </button>
  );
}

/* ---- Card ---- */
export function Card({ className = '', pad = true, hover = false, children, style }: { className?: string; pad?: boolean; hover?: boolean; children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div className={`card ${hover ? 'card-hover' : ''} ${className}`} style={{ padding: pad ? 'var(--card-pad)' : 0, ...style }}>
      {children}
    </div>
  );
}

export function SectionTitle({ icon, title, subtitle, action }: { icon?: string; title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-3.5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {icon && <Icon name={icon} size={17} className="text-muted" />}
          <h3 className="text-[15px] font-semibold text-fg">{title}</h3>
        </div>
        {subtitle && <p className="text-[12.5px] text-muted mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---- Sparkline ---- */
export function Sparkline({ data, w = 92, h = 30, color = 'var(--c-primary)', fill = true }: { data: number[]; w?: number; h?: number; color?: string; fill?: boolean }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${d} L${w},${h} L0,${h} Z`;
  const gid = useRef('spk' + Math.random().toString(36).slice(2, 7)).current;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      {fill && (
        <>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.22" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gid})`} />
        </>
      )}
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---- KPI card ---- */
export function KpiCard({ label, value, delta, deltaUp, icon, spark, sparkColor, foot }: {
  label: ReactNode; value: ReactNode; delta?: ReactNode; deltaUp?: boolean; icon?: string;
  spark?: number[]; sparkColor?: string; foot?: ReactNode;
}) {
  return (
    <Card className="card-hover">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12.5px] text-muted font-medium">{label}</p>
          <p className="text-[26px] leading-tight font-semibold text-fg tnum mt-1.5">{value}</p>
        </div>
        {icon && (
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--r-md)] bg-primary-weak text-on-tint flex-shrink-0">
            <Icon name={icon} size={18} />
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 mt-3">
        <div className="flex items-center gap-1.5 min-w-0">
          {delta != null && (
            <span className={`inline-flex items-center gap-0.5 text-[12px] font-semibold ${deltaUp ? 'text-success' : 'text-danger'}`}>
              <Icon name={deltaUp ? 'trending-up' : 'trending-down'} size={14} />
              {delta}
            </span>
          )}
          {foot && <span className="text-[12px] text-subtle truncate">{foot}</span>}
        </div>
        {spark && <Sparkline data={spark} color={sparkColor || 'var(--c-primary)'} />}
      </div>
    </Card>
  );
}

/* ---- SearchInput ---- */
export function SearchInput({ value, onChange, placeholder = 'Rechercher…', className = '' }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
      <input className="field focus-ring" style={{ paddingLeft: 34 }} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/* ---- Switch ---- */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2.5 cursor-pointer bg-transparent border-0 p-0" aria-label={label}>
      <span style={{ width: 38, height: 22, background: checked ? 'var(--c-primary)' : 'var(--c-border-strong)' }} className="relative rounded-full transition-colors flex-shrink-0">
        <span style={{ transform: checked ? 'translateX(16px)' : 'translateX(0)' }} className="absolute top-[2px] left-[2px] w-[18px] h-[18px] rounded-full bg-white shadow transition-transform" />
      </span>
      {label && <span className="text-[13.5px] text-fg">{label}</span>}
    </button>
  );
}

/* ---- Segmented control ---- */
export function Segmented({ options, value, onChange, size }: {
  options: ({ value: string; label: string; icon?: string } | string)[];
  value: string; onChange: (v: string) => void; size?: 'sm';
}) {
  return (
    <div className={`seg ${size === 'sm' ? 'text-xs' : ''}`} role="tablist">
      {options.map((o) => {
        const v = typeof o === 'object' ? o.value : o;
        const l = typeof o === 'object' ? o.label : o;
        const ic = typeof o === 'object' ? o.icon : null;
        return (
          <button key={v} data-on={value === v ? '1' : '0'} onClick={() => onChange(v)} role="tab" type="button">
            {ic && <Icon name={ic} size={14} className="inline -mt-0.5 mr-1" />}
            {l}
          </button>
        );
      })}
    </div>
  );
}

/* ---- FormField ---- */
export function FormField({ label, hint, required, error, children, className = '' }: {
  label?: string; hint?: string; required?: boolean; error?: string; children: ReactNode; className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="label">
          {label}
          {required && <span className="text-danger ml-0.5">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[11.5px] text-subtle">{hint}</p>}
      {error && <p className="text-[11.5px] text-danger">{error}</p>}
    </div>
  );
}

/* ---- Modal ---- */
const MODAL_TONE: Record<string, string> = {
  primary: 'bg-primary-weak text-on-tint',
  danger: 'bg-danger-weak text-danger',
  success: 'bg-success-weak text-success',
  warning: 'bg-warning-weak text-warning',
  info: 'bg-info-weak text-info',
};
export function Modal({ open, onClose, title, subtitle, icon, iconTone = 'primary', children, footer, size = 'md' }: {
  open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; icon?: string;
  iconTone?: string; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  const maxW = { sm: 420, md: 540, lg: 720, xl: 920 }[size] || 540;
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 sm:p-6 overflow-y-auto animate-fade" style={{ background: 'var(--c-overlay)', backdropFilter: 'blur(2px)' }} onClick={onClose}>
      <div className="card w-full animate-pop my-8" style={{ maxWidth: maxW, boxShadow: 'var(--shadow-pop)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-border">
          <div className="flex items-start gap-3 min-w-0">
            {icon && (
              <span className={`inline-flex items-center justify-center w-9 h-9 rounded-[var(--r-md)] flex-shrink-0 mt-0.5 ${MODAL_TONE[iconTone] || MODAL_TONE.primary}`}>
                <Icon name={icon} size={18} />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-fg">{title}</h2>
              {subtitle && <p className="text-[12.5px] text-muted mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm -mr-1.5 -mt-1" onClick={onClose} aria-label="Fermer">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2.5 bg-surface2 rounded-b-[var(--r-lg)]">{footer}</div>}
      </div>
    </div>
  );
}

/* ---- ConfirmDialog ---- */
export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = 'Confirmer', danger = true, icon }: {
  open: boolean; onClose: () => void; onConfirm?: () => void; title: ReactNode; body: ReactNode;
  confirmLabel?: string; danger?: boolean; icon?: string;
}) {
  return (
    <Modal open={open} onClose={onClose} size="sm" icon={icon || (danger ? 'alert-triangle' : 'help-circle')} iconTone={danger ? 'danger' : 'primary'} title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant={danger ? 'danger' : 'primary'} icon={danger ? 'trash' : 'check'} onClick={() => { onConfirm && onConfirm(); onClose(); }}>
            {confirmLabel}
          </Button>
        </>
      }>
      <p className="text-[13.5px] text-muted leading-relaxed">{body}</p>
    </Modal>
  );
}

/* ---- Drawer ---- */
export function Drawer({ open, onClose, title, subtitle, children, footer, width = 480 }: {
  open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; children: ReactNode;
  footer?: ReactNode; width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex justify-end animate-fade" style={{ background: 'var(--c-overlay)' }} onClick={onClose}>
      <div className="h-full bg-surface border-l border-border flex flex-col" style={{ width, maxWidth: '92vw', boxShadow: 'var(--shadow-pop)', animation: 'slide-in-right .26s cubic-bezier(.32,.72,.36,1)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold text-fg">{title}</h2>
            {subtitle && <p className="text-[12.5px] text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button className="btn btn-ghost btn-icon btn-sm -mr-1.5" onClick={onClose} aria-label="Fermer">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-border flex items-center justify-end gap-2.5 flex-shrink-0">{footer}</div>}
      </div>
    </div>
  );
}

/* ---- Tabs ---- */
export function Tabs({ tabs, value, onChange }: {
  tabs: { id: string; label: string; icon?: string; count?: number }[];
  value: string; onChange: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-border">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)} type="button"
          className={`relative px-3.5 py-2.5 text-[13.5px] font-medium transition-colors -mb-px flex items-center gap-1.5 ${value === t.id ? 'text-fg' : 'text-muted hover:text-fg'}`}>
          {t.icon && <Icon name={t.icon} size={15} />}
          {t.label}
          {t.count != null && (
            <span className={`ml-0.5 text-[11px] px-1.5 py-0.5 rounded-full ${value === t.id ? 'bg-primary-weak text-on-tint' : 'bg-surface2 text-muted'}`}>{t.count}</span>
          )}
          {value === t.id && <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-primary rounded-full" />}
        </button>
      ))}
    </div>
  );
}

/* ---- Progress ---- */
export function Progress({ value, max = 100, tone = 'primary', height = 7 }: { value: number; max?: number; tone?: string; height?: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const bg: Record<string, string> = {
    primary: 'var(--c-primary)', success: 'var(--c-success)', warning: 'var(--c-warning)',
    danger: 'var(--c-danger)', info: 'var(--c-info)',
  };
  return (
    <div className="w-full rounded-full overflow-hidden" style={{ height, background: 'var(--c-surface-3)' }}>
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: bg[tone] || bg.primary }} />
    </div>
  );
}

/* ---- StatRow ---- */
export function StatRow({ label, value, tone }: { label: ReactNode; value: ReactNode; tone?: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="text-[13px] font-semibold tnum" style={tone ? { color: `var(--c-${tone})` } : { color: 'var(--c-fg)' }}>{value}</span>
    </div>
  );
}

/* ---- EmptyState ---- */
export function EmptyState({ icon = 'inbox', title, body, action }: { icon?: string; title: ReactNode; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface2 text-subtle mb-3">
        <Icon name={icon} size={22} />
      </span>
      <p className="text-[14px] font-semibold text-fg">{title}</p>
      {body && <p className="text-[13px] text-muted mt-1 max-w-xs">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---- Menu (dropdown) ---- */
export interface MenuItem {
  icon?: string;
  label?: string;
  onClick?: () => void;
  danger?: boolean;
  divider?: boolean;
}
export function Menu({ trigger, items, align = 'right' }: { trigger: ReactNode; items: MenuItem[]; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);
  return (
    <div className="relative inline-flex" ref={ref}>
      <span onClick={() => setOpen((o) => !o)}>{trigger}</span>
      {open && (
        <div className={`absolute top-full mt-1.5 ${align === 'right' ? 'right-0' : 'left-0'} z-50 min-w-[180px] card animate-pop`} style={{ padding: 6, boxShadow: 'var(--shadow-pop)' }}>
          {items.map((it, i) =>
            it.divider ? (
              <div key={i} className="divider my-1.5 -mx-1.5" />
            ) : (
              <button key={i} type="button" onClick={() => { setOpen(false); it.onClick && it.onClick(); }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--r-sm)] text-[13px] text-left transition-colors ${it.danger ? 'text-danger hover:bg-danger-weak' : 'text-fg hover:bg-surface2'}`}>
                {it.icon && <Icon name={it.icon} size={15} className={it.danger ? '' : 'text-muted'} />}
                {it.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

/* ---- InfoChip ---- */
export function InfoChip({ icon, children }: { icon?: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-fg">
      {icon && <Icon name={icon} size={13} className="text-subtle" />}
      {children}
    </span>
  );
}

/* ---- Skeleton ---- */
export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton ${className}`} style={style} />;
}
export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="card overflow-hidden" style={{ padding: 0 }}>
      <div className="px-4 py-3 bg-surface2 border-b border-border"><Skeleton className="h-3 w-40" /></div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3 border-b border-border last:border-0">
          <Skeleton className="w-8 h-8 !rounded-full" />
          <Skeleton className="h-3 flex-1 max-w-[220px]" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
      ))}
    </div>
  );
}
export function KpiSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card" style={{ padding: 'var(--card-pad)' }}>
          <Skeleton className="h-3 w-24 mb-3" />
          <Skeleton className="h-7 w-32 mb-3" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

/* ---- PageHeader ---- */
export function PageHeader({ title, subtitle, actions, icon }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; icon?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          {icon && (
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--r-md)] bg-primary-weak text-on-tint flex-shrink-0">
              <Icon name={icon} size={18} />
            </span>
          )}
          <h1 className="text-[20px] sm:text-[22px] font-semibold text-fg tracking-tight">{title}</h1>
        </div>
        {subtitle && <p className="text-[13px] text-muted mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </div>
  );
}

/* ---- PageLoader (route suspense fallback) ---- */
export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-24">
      <span className="inline-block w-6 h-6 rounded-full border-2 border-border-strong border-t-primary animate-spin" />
    </div>
  );
}

/* ---- Toast (minimal) ---- */
let toastListener: ((msg: string, tone: 'success' | 'danger') => void) | null = null;
export function toast(msg: string, tone: 'success' | 'danger' = 'success') {
  toastListener?.(msg, tone);
}
export function ToastHost() {
  const [items, setItems] = useState<{ id: number; msg: string; tone: 'success' | 'danger' }[]>([]);
  useEffect(() => {
    toastListener = (msg, tone) => {
      const id = Date.now() + Math.random();
      setItems((s) => [...s, { id, msg, tone }]);
      setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3200);
    };
    return () => { toastListener = null; };
  }, []);
  return (
    <div className="fixed bottom-5 right-5 z-[200] flex flex-col gap-2">
      {items.map((t) => (
        <div key={t.id} className="card animate-pop flex items-center gap-2.5 px-4 py-3" style={{ boxShadow: 'var(--shadow-pop)' }}>
          <Icon name={t.tone === 'success' ? 'check-circle' : 'alert-circle'} size={17} className={t.tone === 'success' ? 'text-success' : 'text-danger'} />
          <span className="text-[13px] text-fg">{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
