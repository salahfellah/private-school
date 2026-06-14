/* ============================================================
   SCOLARIS — shared UI primitives
   ============================================================ */
const { useState: useUiState, useRef: useUiRef, useEffect: useUiEffect } = React;

/* ---- Avatar ---- */
function Avatar({ name, color = '#6366f1', size = 34, initials: ini }) {
  const label = ini || (name ? name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() : '?');
  return (
    <span style={{ width: size, height: size, background: `color-mix(in oklab, ${color} 18%, var(--c-surface))`, color, fontSize: size * 0.38 }}
      className="inline-flex items-center justify-center rounded-full font-semibold flex-shrink-0 select-none ring-line">
      {label}
    </span>
  );
}

/* ---- Badge ---- */
function Badge({ tone = 'neutral', dot = false, children, className = '' }) {
  return <span className={`badge badge-${tone} ${dot ? 'badge-dot' : ''} ${className}`}>{children}</span>;
}

const PAY_MAP = {
  ok: { tone: 'success', label: 'Payé' },
  partial: { tone: 'warning', label: 'Partiel' },
  unpaid: { tone: 'danger', label: 'Impayé' },
};
function PaymentBadge({ status }) {
  const m = PAY_MAP[status] || PAY_MAP.ok;
  return <Badge tone={m.tone} dot>{m.label}</Badge>;
}

/* ---- Button (thin wrapper over .btn classes) ---- */
function Button({ variant = 'secondary', size = '', icon, iconRight, children, className = '', ...rest }) {
  const sz = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
  const onlyIcon = icon && !children;
  return (
    <button className={`btn btn-${variant} ${sz} ${onlyIcon ? 'btn-icon' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : 16} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 15 : 16} />}
    </button>
  );
}

/* ---- Card ---- */
function Card({ className = '', pad = true, hover = false, children, style }) {
  return (
    <div className={`card ${hover ? 'card-hover' : ''} ${className}`} style={{ padding: pad ? 'var(--card-pad)' : 0, ...style }}>
      {children}
    </div>
  );
}

function SectionTitle({ icon, title, subtitle, action }) {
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
function Sparkline({ data, w = 92, h = 30, color = 'var(--c-primary)', fill = true }) {
  const max = Math.max(...data), min = Math.min(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${d} L${w},${h} L0,${h} Z`;
  const gid = 'spk' + Math.random().toString(36).slice(2, 7);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      {fill && <><defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.22" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <path d={area} fill={`url(#${gid})`} /></>}
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---- KPI card ---- */
function KpiCard({ label, value, delta, deltaUp, icon, spark, sparkColor, foot }) {
  return (
    <Card className="card-hover" style={{ padding: 'var(--card-pad)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12.5px] text-muted font-medium">{label}</p>
          <p className="text-[26px] leading-tight font-semibold text-fg tnum mt-1.5">{value}</p>
        </div>
        {icon && <span className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--r-md)] bg-primary-weak text-on-tint flex-shrink-0"><Icon name={icon} size={18} /></span>}
      </div>
      <div className="flex items-center justify-between gap-2 mt-3">
        <div className="flex items-center gap-1.5 min-w-0">
          {delta != null && (
            <span className={`inline-flex items-center gap-0.5 text-[12px] font-semibold ${deltaUp ? 'text-success' : 'text-danger'}`}>
              <Icon name={deltaUp ? 'trending-up' : 'trending-down'} size={14} />{delta}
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
function SearchInput({ value, onChange, placeholder = 'Rechercher…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
      <input className="field focus-ring" style={{ paddingLeft: 34 }} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/* ---- Toggle / Switch ---- */
function Switch({ checked, onChange, label }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 cursor-pointer bg-transparent border-0 p-0" aria-label={label}>
      <span style={{ width: 38, height: 22, background: checked ? 'var(--c-primary)' : 'var(--c-border-strong)' }}
        className="relative rounded-full transition-colors flex-shrink-0">
        <span style={{ transform: checked ? 'translateX(16px)' : 'translateX(0)' }}
          className="absolute top-[2px] left-[2px] w-[18px] h-[18px] rounded-full bg-white shadow transition-transform" />
      </span>
      {label && <span className="text-[13.5px] text-fg">{label}</span>}
    </button>
  );
}

/* ---- Segmented control ---- */
function Segmented({ options, value, onChange, size }) {
  return (
    <div className={`seg ${size === 'sm' ? 'text-xs' : ''}`} role="tablist">
      {options.map((o) => {
        const v = typeof o === 'object' ? o.value : o;
        const l = typeof o === 'object' ? o.label : o;
        const ic = typeof o === 'object' ? o.icon : null;
        return (
          <button key={v} data-on={value === v ? '1' : '0'} onClick={() => onChange(v)} role="tab">
            {ic && <Icon name={ic} size={14} className="inline -mt-0.5 mr-1" />}{l}
          </button>
        );
      })}
    </div>
  );
}

/* ---- FormField ---- */
function FormField({ label, hint, required, error, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && <label className="label">{label}{required && <span className="text-danger ml-0.5">*</span>}</label>}
      {children}
      {hint && !error && <p className="text-[11.5px] text-subtle">{hint}</p>}
      {error && <p className="text-[11.5px] text-danger">{error}</p>}
    </div>
  );
}

/* ---- Modal ---- */
const MODAL_TONE = { primary: 'bg-primary-weak text-on-tint', danger: 'bg-danger-weak text-danger', success: 'bg-success-weak text-success', warning: 'bg-warning-weak text-warning', info: 'bg-info-weak text-info' };
function Modal({ open, onClose, title, subtitle, icon, iconTone = 'primary', children, footer, size = 'md' }) {
  useUiEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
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
            {icon && <span className={`inline-flex items-center justify-center w-9 h-9 rounded-[var(--r-md)] flex-shrink-0 mt-0.5 ${MODAL_TONE[iconTone] || MODAL_TONE.primary}`}><Icon name={icon} size={18} /></span>}
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-fg">{title}</h2>
              {subtitle && <p className="text-[12.5px] text-muted mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm -mr-1.5 -mt-1" onClick={onClose} aria-label="Fermer"><Icon name="x" size={18} /></button>
        </div>
        <div className="px-6 py-5 space-y-4">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2.5 bg-surface2 rounded-b-[var(--r-lg)]">{footer}</div>}
      </div>
    </div>
  );
}

/* ---- ConfirmDialog ---- */
function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = 'Confirmer', danger = true, icon }) {
  return (
    <Modal open={open} onClose={onClose} size="sm" icon={icon || (danger ? 'alert-triangle' : 'help-circle')} iconTone={danger ? 'danger' : 'primary'} title={title}
      footer={<><Button variant="ghost" onClick={onClose}>Annuler</Button><Button variant={danger ? 'danger' : 'primary'} icon={danger ? 'trash' : 'check'} onClick={() => { onConfirm && onConfirm(); onClose(); }}>{confirmLabel}</Button></>}>
      <p className="text-[13.5px] text-muted leading-relaxed">{body}</p>
    </Modal>
  );
}

/* ---- Drawer (right side) ---- */
function Drawer({ open, onClose, title, subtitle, children, footer, width = 480 }) {
  useUiEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex justify-end animate-fade" style={{ background: 'var(--c-overlay)' }} onClick={onClose}>
      <div className="h-full bg-surface border-l border-border flex flex-col" style={{ width, maxWidth: '92vw', boxShadow: 'var(--shadow-pop)', animation: 'slide-in-right .26s cubic-bezier(.32,.72,.36,1)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border flex-shrink-0">
          <div className="min-w-0"><h2 className="text-[16px] font-semibold text-fg">{title}</h2>{subtitle && <p className="text-[12.5px] text-muted mt-0.5">{subtitle}</p>}</div>
          <button className="btn btn-ghost btn-icon btn-sm -mr-1.5" onClick={onClose} aria-label="Fermer"><Icon name="x" size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-border flex items-center justify-end gap-2.5 flex-shrink-0">{footer}</div>}
      </div>
    </div>
  );
}

/* ---- Tabs (underline style) ---- */
function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex items-center gap-1 border-b border-border">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`relative px-3.5 py-2.5 text-[13.5px] font-medium transition-colors -mb-px flex items-center gap-1.5 ${value === t.id ? 'text-fg' : 'text-muted hover:text-fg'}`}>
          {t.icon && <Icon name={t.icon} size={15} />}{t.label}
          {t.count != null && <span className={`ml-0.5 text-[11px] px-1.5 py-0.5 rounded-full ${value === t.id ? 'bg-primary-weak text-on-tint' : 'bg-surface2 text-muted'}`}>{t.count}</span>}
          {value === t.id && <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-primary rounded-full" />}
        </button>
      ))}
    </div>
  );
}

/* ---- Progress bar ---- */
function Progress({ value, max = 100, tone = 'primary', height = 7 }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const bg = { primary: 'var(--c-primary)', success: 'var(--c-success)', warning: 'var(--c-warning)', danger: 'var(--c-danger)' }[tone];
  return (
    <div className="w-full rounded-full overflow-hidden" style={{ height, background: 'var(--c-surface-3)' }}>
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: bg }} />
    </div>
  );
}

/* ---- DataTable (sortable + optional selectable + bulk bar) ---- */
function DataTable({ columns, data, keyField = 'id', selectable = false, onRowClick, bulkActions, emptyLabel = 'Aucun résultat' }) {
  const [sort, setSort] = useUiState({ key: null, dir: 'asc' });
  const [sel, setSel] = useUiState([]);
  const sorted = React.useMemo(() => {
    if (!sort.key) return data;
    const col = columns.find((c) => c.key === sort.key);
    const acc = col && col.sortAccessor ? col.sortAccessor : (r) => r[sort.key];
    return [...data].sort((a, b) => {
      const x = acc(a), y = acc(b);
      if (x === y) return 0;
      const r = x > y ? 1 : -1;
      return sort.dir === 'asc' ? r : -r;
    });
  }, [data, sort, columns]);
  const toggleSort = (key) => setSort((s) => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' });
  const allSel = selectable && sorted.length > 0 && sel.length === sorted.length;
  const toggleAll = () => setSel(allSel ? [] : sorted.map((r) => r[keyField]));
  const toggleOne = (id) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);

  return (
    <div className="card overflow-hidden" style={{ padding: 0 }}>
      {selectable && sel.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-primary-weak border-b border-border animate-fade">
          <span className="text-[13px] font-medium text-on-tint">{sel.length} sélectionné{sel.length > 1 ? 's' : ''}</span>
          <div className="flex items-center gap-2">
            {bulkActions}
            <button className="btn btn-ghost btn-sm" onClick={() => setSel([])}>Annuler</button>
          </div>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr>
              {selectable && (
                <th style={{ width: 44 }} className="!pr-0">
                  <input type="checkbox" checked={allSel} onChange={toggleAll} className="align-middle accent-[var(--c-primary)] w-3.5 h-3.5 cursor-pointer" />
                </th>
              )}
              {columns.map((c) => (
                <th key={c.key} style={{ width: c.width, textAlign: c.align || 'left' }} className={c.sortable ? 'cursor-pointer select-none' : ''} onClick={c.sortable ? () => toggleSort(c.key) : undefined}>
                  <span className={`inline-flex items-center gap-1 ${c.align === 'right' ? 'flex-row-reverse' : ''}`}>
                    {c.label}
                    {c.sortable && <Icon name={sort.key === c.key ? (sort.dir === 'asc' ? 'arrow-up' : 'arrow-down') : 'arrow-up-down'} size={12} className={sort.key === c.key ? 'text-fg' : 'text-subtle'} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 ? (
              <tr><td colSpan={columns.length + (selectable ? 1 : 0)} className="text-center text-muted py-10">{emptyLabel}</td></tr>
            ) : sorted.map((row) => (
              <tr key={row[keyField]} className={onRowClick ? 'cursor-pointer' : ''} onClick={onRowClick ? () => onRowClick(row) : undefined} data-sel={sel.includes(row[keyField]) ? '1' : undefined}>
                {selectable && (
                  <td className="!pr-0" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={sel.includes(row[keyField])} onChange={() => toggleOne(row[keyField])} className="align-middle accent-[var(--c-primary)] w-3.5 h-3.5 cursor-pointer" />
                  </td>
                )}
                {columns.map((c) => (
                  <td key={c.key} style={{ textAlign: c.align || 'left' }} className={c.cellClass || ''}>
                    {c.render ? c.render(row[c.key], row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---- StatRow (label/value list row) ---- */
function StatRow({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="text-[13px] font-semibold tnum" style={tone ? { color: `var(--c-${tone})` } : { color: 'var(--c-fg)' }}>{value}</span>
    </div>
  );
}

/* ---- EmptyState ---- */
function EmptyState({ icon = 'inbox', title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface2 text-subtle mb-3"><Icon name={icon} size={22} /></span>
      <p className="text-[14px] font-semibold text-fg">{title}</p>
      {body && <p className="text-[13px] text-muted mt-1 max-w-xs">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---- Dropdown menu (click) ---- */
function Menu({ trigger, items, align = 'right' }) {
  const [open, setOpen] = useUiState(false);
  const ref = useUiRef(null);
  useUiEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);
  return (
    <div className="relative inline-flex" ref={ref}>
      <span onClick={() => setOpen((o) => !o)}>{trigger}</span>
      {open && (
        <div className={`absolute top-full mt-1.5 ${align === 'right' ? 'right-0' : 'left-0'} z-50 min-w-[180px] card py-1.5 animate-pop`} style={{ padding: '6px', boxShadow: 'var(--shadow-pop)' }}>
          {items.map((it, i) => it.divider ? <div key={i} className="divider my-1.5 -mx-1.5" /> : (
            <button key={i} onClick={() => { setOpen(false); it.onClick && it.onClick(); }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--r-sm)] text-[13px] text-left transition-colors ${it.danger ? 'text-danger hover:bg-danger-weak' : 'text-fg hover:bg-surface2'}`}>
              {it.icon && <Icon name={it.icon} size={15} className={it.danger ? '' : 'text-muted'} />}{it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---- Tooltip (CSS title-ish, simple hover) ---- */
function InfoChip({ icon, tone = 'neutral', children }) {
  return <span className={`inline-flex items-center gap-1.5 text-[12px] ${tone === 'muted' ? 'text-muted' : 'text-fg'}`}>{icon && <Icon name={icon} size={13} className="text-subtle" />}{children}</span>;
}

Object.assign(window, {
  Avatar, Badge, PaymentBadge, Button, Card, SectionTitle, Sparkline, KpiCard, SearchInput, Switch,
  Segmented, FormField, Modal, ConfirmDialog, Drawer, Tabs, Progress, DataTable, EmptyState, Menu, InfoChip, StatRow,
});
