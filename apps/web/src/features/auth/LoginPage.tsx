import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button, FormField } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, post } from '../../lib/api';
import { useAuth, type AuthUser, type Membership } from '../../stores/auth';

interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
  memberships: Membership[];
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const setSession = useAuth((s) => s.setSession);
  const [email, setEmail] = useState('admin@alfarabi.dz');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await post<LoginResult>('/auth/login', { email, password });
      setSession(res);
      navigate(res.memberships.length > 1 ? '/select-school' : '/', { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[400px]">
      <div className="flex flex-col items-center mb-7">
        <span className="inline-flex items-center justify-center w-12 h-12 rounded-[12px] mb-4" style={{ background: 'linear-gradient(145deg, var(--c-primary), color-mix(in oklab, var(--c-primary) 60%, #000))', boxShadow: 'var(--shadow-sm)' }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
            <path d="M22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
          </svg>
        </span>
        <h1 className="text-[22px] font-semibold text-fg">{t('auth.title')}</h1>
        <p className="text-[13px] text-muted mt-1">{t('auth.subtitle')}</p>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <form onSubmit={submit} className="space-y-4">
          <FormField label={t('auth.email')} required>
            <input className="field focus-ring" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} required />
          </FormField>
          <FormField label={t('auth.password')} required>
            <div className="relative">
              <input className="field focus-ring" style={{ paddingRight: 38 }} type={showPw ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
              <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-subtle hover:text-fg" aria-label={t('auth.showPassword')}>
                <Icon name="eye" size={16} />
              </button>
            </div>
          </FormField>
          {error && (
            <div className="flex items-center gap-2 text-[12.5px] text-danger badge-danger rounded-[var(--r-md)] px-3 py-2">
              <Icon name="alert-circle" size={15} /> {error}
            </div>
          )}
          <Button type="submit" variant="primary" size="lg" className="w-full justify-center" disabled={loading} iconRight={loading ? undefined : 'arrow-right'}>
            {loading ? t('auth.signingIn') : t('auth.signIn')}
          </Button>
        </form>
      </div>
      <p className="text-[11.5px] text-subtle text-center mt-5">{t('auth.demo')}</p>
    </div>
  );
}
