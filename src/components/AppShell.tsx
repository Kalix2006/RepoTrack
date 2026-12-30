import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  FileDown,
  GitPullRequest,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  UserCheck,
  UsersRound,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { cn, formatLongDate, studentSubmission } from '../lib/utils';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Avatar } from './Avatar';
import { Logo, LogoMark } from './Logo';
import { StatusBadge } from './StatusBadge';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  badge?: number;
  badgeTone?: 'muted' | 'signal';
}

function pageTitleFor(pathname: string): string {
  if (pathname.startsWith('/admin/teams/')) return 'Team details';
  if (pathname === '/admin/teams') return 'Teams';
  if (pathname === '/admin/adjudicators') return 'Adjudicators';
  if (pathname === '/admin/submissions') return 'Submissions';
  if (pathname === '/admin/reports') return 'Reports';
  if (pathname === '/admin/activity') return 'Activity log';
  if (pathname === '/admin') return 'Overview';
  if (pathname === '/app/team') return 'My team';
  if (pathname === '/app/submit') return 'Submit repository';
  if (pathname === '/app') return 'Overview';
  return 'Workspace';
}

export function AppShell() {
  const { user, logout } = useAuth();
  const { db, workspaceError, refreshWorkspace } = useData();
  const [retrying, setRetrying] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 992px)');
    const onChange = () => {
      if (media.matches) setSidebarOpen(false);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [sidebarOpen]);

  const pendingCount = useMemo(
    () => db?.submissions.filter((submission) => submission.status === 'pending').length ?? 0,
    [db],
  );

  if (!user) return null;

  if (!db) {
    const handleRetry = async () => {
      if (retrying) return;
      setRetrying(true);
      try {
        await refreshWorkspace();
      } finally {
        setRetrying(false);
      }
    };
    return (
      <div className="workspace-error" role="alert">
        <div className="workspace-error__card">
          <span className="workspace-error__icon" aria-hidden="true">
            <UsersRound size={24} />
          </span>
          <h1 className="workspace-error__title">Couldn’t load your workspace</h1>
          <p className="workspace-error__text">
            {workspaceError ?? 'Something went wrong while loading your data. Check your connection and try again.'}
          </p>
          <div className="workspace-error__actions">
            <button
              type="button"
              className="btn-rt btn-rt--signal"
              onClick={() => void handleRetry()}
              disabled={retrying}
            >
              {retrying ? 'Retrying…' : 'Try again'}
            </button>
            <button
              type="button"
              className="btn-rt btn-rt--outline"
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = user.kind === 'admin';
  const isAdjudicator = user.kind === 'adjudicator';
  const team = user.kind === 'student'
    ? db.teams.find((item) => item.id === user.teamId) ?? null
    : null;
  // The sidebar status reflects the signed-in student's own project repository.
  const mySubmission = user.kind === 'student' ? studentSubmission(user.id, db.submissions) : null;
  const teamRoster = team ? db.students.filter((student) => student.teamId === team.id) : [];
  const registryPct = Math.round((db.teams.length / db.settings.maxTeams) * 100);

  const adminNav: NavItem[] = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/teams', label: 'Teams', icon: UsersRound, badge: db.teams.length, badgeTone: 'muted' },
    ...(user.kind === 'admin' && user.role === 'Event Administrator'
      ? [{ to: '/admin/adjudicators', label: 'Adjudicators', icon: UserCheck }]
      : []),
    {
      to: '/admin/submissions',
      label: 'Submissions',
      icon: GitPullRequest,
      badge: pendingCount > 0 ? pendingCount : undefined,
      badgeTone: 'signal',
    },
    { to: '/admin/reports', label: 'Reports', icon: FileDown },
    { to: '/admin/activity', label: 'Activity log', icon: ScrollText },
  ];

  const studentNav: NavItem[] = [
    { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/app/team', label: 'My team', icon: UsersRound },
    { to: '/app/submit', label: 'Submit repository', icon: GitPullRequest },
  ];

  const adjudicatorNav: NavItem[] = [
    { to: '/adjudicator', label: 'My Room', icon: LayoutDashboard, end: true },
  ];

  const navItems = isAdmin ? adminNav : isAdjudicator ? adjudicatorNav : studentNav;
  const roleLabel = isAdmin
    ? 'Organizer'
    : user.kind === 'adjudicator'
      ? `Adjudicator · ${user.roomCode}`
      : user.role === 'leader'
        ? 'Team leader'
        : 'Team member';
  const homePath = isAdmin ? '/admin' : isAdjudicator ? '/adjudicator' : '/app';
  const pageTitle = pageTitleFor(location.pathname);

  const handleLogout = () => {
    logout();
    toast.info('Signed out', 'Your session has ended.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {sidebarOpen ? (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside className={cn('app-sidebar', sidebarOpen && 'is-open')} aria-label="Primary navigation">
        <div className="sidebar-top">
          <NavLink to={homePath} className="sidebar-brand" aria-label="RepoTrack home">
            <Logo variant="light" />
          </NavLink>
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-event" title={db.settings.eventName}>
          <span className="sidebar-event__badge" aria-hidden="true">
            WR
          </span>
          <div className="sidebar-event__copy">
            <strong>{db.settings.shortName}</strong>
            <span>{db.settings.edition}</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label={isAdmin ? 'Organizer workspace' : 'Student workspace'}>
          <div className="sidebar-nav__label">Workspace</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cn('side-link', isActive && 'is-active')}
              >
                <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                <span className="side-link__text">{item.label}</span>
                {typeof item.badge === 'number' ? (
                  <span className={cn('side-link__badge', `side-link__badge--${item.badgeTone ?? 'muted'}`)}>
                    {item.badge}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />

        {isAdmin ? (
          <div className="sidebar-meter">
            <div className="sidebar-meter__row">
              <span>Registry fill</span>
              <strong>
                {db.teams.length}
                <small> / {db.settings.maxTeams}</small>
              </strong>
            </div>
            <div
              className="sidebar-meter__bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={db.settings.maxTeams}
              aria-valuenow={db.teams.length}
              aria-label="Team slots filled"
            >
              <span style={{ width: `${Math.min(100, Math.max(2, registryPct))}%` }} />
            </div>
            <p className="sidebar-meter__hint">
              {db.settings.maxTeams - db.teams.length} team slots still open
            </p>
          </div>
        ) : team ? (
          <div className="sidebar-team">
            <div className="sidebar-team__code">{team.teamCode}</div>
            <div className="sidebar-team__name">{team.teamName}</div>
            <div className="sidebar-team__meta">
              <StatusBadge
                status={mySubmission ? mySubmission.status : 'not_submitted'}
                locked={mySubmission?.locked}
                compact
              />
              <span className="sidebar-team__count">
                {teamRoster.length}/{db.settings.maxMembersPerTeam} students
              </span>
            </div>
          </div>
        ) : null}

        <div className="sidebar-user">
          <Avatar name={user.name} size="sm" />
          <div className="sidebar-user__copy">
            <div className="sidebar-user__name">{user.name}</div>
            <div className="sidebar-user__role">{roleLabel}</div>
          </div>
          <button
            type="button"
            className="sidebar-user__logout"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="topbar__menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <span className="topbar__mobile-brand" aria-hidden="true">
              <LogoMark size={22} />
            </span>
            <nav className="topbar__crumb" aria-label="Breadcrumb">
              <span className="topbar__crumb-root">Workspace</span>
              <ChevronRight size={13} aria-hidden="true" />
              <span className="topbar__crumb-current">{pageTitle}</span>
            </nav>
          </div>
          <div className="topbar__right">
            <span className="topbar-chip topbar-chip--role">
              <span className="topbar-chip__dot" aria-hidden="true" />
              {isAdmin ? 'Organizer view' : 'Team view'}
            </span>
            <span className="topbar-chip topbar-chip--date">
              <CalendarDays size={14} aria-hidden="true" />
              {formatLongDate(new Date())}
            </span>
          </div>
        </header>

        <main id="main-content" className="app-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
