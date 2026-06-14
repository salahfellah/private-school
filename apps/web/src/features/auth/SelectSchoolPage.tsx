import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { useAuth } from '../../stores/auth';

export default function SelectSchoolPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { memberships, activeSchoolId, switchSchool, accessToken } = useAuth();

  if (!accessToken) { navigate('/login', { replace: true }); return null; }

  const choose = (schoolId: string) => {
    switchSchool(schoolId);
    navigate('/', { replace: true });
  };

  return (
    <div className="w-full max-w-[440px]">
      <div className="text-center mb-6">
        <h1 className="text-[20px] font-semibold text-fg">{t('auth.selectSchool')}</h1>
        <p className="text-[13px] text-muted mt-1">{t('auth.selectSchoolSub', { count: memberships.length })}</p>
      </div>
      <div className="flex flex-col gap-2.5">
        {memberships.map((m) => (
          <button key={m.schoolId} onClick={() => choose(m.schoolId)}
            className="card card-hover flex items-center gap-3.5 text-left" style={{ padding: 16 }} data-active={m.schoolId === activeSchoolId ? '1' : '0'}>
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--r-md)] bg-primary-weak text-on-tint flex-shrink-0">
              <Icon name="building" size={20} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[14.5px] font-semibold text-fg truncate">{m.schoolName}</p>
              <p className="text-[12.5px] text-muted">{m.role}{m.schoolType ? ` · ${m.schoolType}` : ''}</p>
            </div>
            <Icon name="chevron-right" size={18} className="text-subtle flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
