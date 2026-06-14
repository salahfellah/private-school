import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, useCan } from '../stores/auth';
import { Button, EmptyState } from '../components/ui';

/** Requires a valid session and a selected school. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { accessToken, activeSchoolId, memberships } = useAuth();
  const location = useLocation();
  if (!accessToken) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!activeSchoolId && memberships.length > 1) return <Navigate to="/select-school" replace />;
  return <>{children}</>;
}

/** Gates a route behind a permission code. */
export function PermissionRoute({ perm, children }: { perm: string; children: ReactNode }) {
  const can = useCan();
  if (!can(perm)) return <Forbidden />;
  return <>{children}</>;
}

export function Forbidden() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <EmptyState
        icon="lock"
        title={t('errors.forbidden')}
        body={t('errors.forbiddenBody')}
        action={
          <Button variant="primary" onClick={() => (window.location.href = '/')}>
            {t('errors.backToDashboard')}
          </Button>
        }
      />
    </div>
  );
}

export function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <EmptyState
        icon="search"
        title={t('errors.notFound')}
        body={t('errors.notFoundBody')}
        action={
          <Button variant="primary" onClick={() => (window.location.href = '/')}>
            {t('errors.backToDashboard')}
          </Button>
        }
      />
    </div>
  );
}
