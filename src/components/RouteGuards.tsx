import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { Logo } from './Logo';

export function FullPageLoader({ label = 'Opening the registry…' }: { label?: string }) {
  return (
    <div className="app-loader" role="status" aria-live="polite">
      <Logo variant="dark" />
      <span className="app-loader__bar" aria-hidden="true">
        <i />
      </span>
      <span className="app-loader__text">{label}</span>
    </div>
  );
}

function homeForUser(kind: 'admin' | 'adjudicator' | 'student'): string {
  if (kind === 'admin') return '/admin';
  if (kind === 'adjudicator') return '/adjudicator';
  return '/app';
}

export function RequireAdmin() {
  const { user, isReady } = useAuth();
  const location = useLocation();
  if (!isReady) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.kind !== 'admin') return <Navigate to={homeForUser(user.kind)} replace />;
  return <Outlet />;
}

export function RequireAdjudicator() {
  const { user, isReady } = useAuth();
  const location = useLocation();
  if (!isReady) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.kind !== 'adjudicator') return <Navigate to={homeForUser(user.kind)} replace />;
  return <Outlet />;
}

export function RequireStudent() {
  const { user, isReady } = useAuth();
  const location = useLocation();
  if (!isReady) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.kind !== 'student') return <Navigate to={homeForUser(user.kind)} replace />;
  return <Outlet />;
}

export function HomeRedirect() {
  const { user, isReady } = useAuth();
  if (!isReady) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homeForUser(user.kind)} replace />;
}
