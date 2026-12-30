import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../store/AuthContext';

export function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? (user.kind === 'admin' ? '/admin' : '/app') : '/login';
  return (
    <div className="not-found-page">
      <div className="not-found-card-wrap">
        <Logo variant="dark" />
        <div className="not-found-code">404</div>
        <h1 className="not-found-title">This page isn’t on the registry.</h1>
        <p className="not-found-desc">
          The link may be out of date, or the page moved. Head back to your workspace and keep
          going.
        </p>
        <Link to={home} className="btn-rt btn-rt--ink">
          <ArrowLeft size={16} aria-hidden="true" />
          {user ? 'Back to workspace' : 'Back to sign in'}
        </Link>
      </div>
    </div>
  );
}
