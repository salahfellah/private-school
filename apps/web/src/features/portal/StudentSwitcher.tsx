import { Avatar } from '../../components/ui';
import { usePortal } from './usePortal';

/** Shown only when the account is linked to more than one child. */
export function StudentSwitcher() {
  const { students, selectedId, select } = usePortal();
  if (students.length <= 1) return null;
  return (
    <div className="flex items-center gap-2 mb-4 overflow-x-auto">
      {students.map((s) => (
        <button key={s.id} onClick={() => select(s.id)} data-active={s.id === selectedId ? '1' : '0'}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border text-[13px] whitespace-nowrap data-[active=1]:bg-primary-weak data-[active=1]:text-on-tint data-[active=1]:border-primary">
          <Avatar name={`${s.firstName} ${s.lastName}`} color={s.color} size={22} />{s.firstName}
        </button>
      ))}
    </div>
  );
}
