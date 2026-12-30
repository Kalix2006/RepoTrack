import { useMemo, useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Logo } from '../components/Logo';
import { RegistryBoard } from '../components/RegistryBoard';
import { FullPageLoader } from '../components/RouteGuards';
import { isProduction } from '../lib/backend';
import { DEMO_ADMIN, DEMO_CREDENTIALS, DEMO_STUDENT } from '../lib/constants';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';

type DemoKind = 'admin' | 'student';

const FALLBACK_EVENT = {
  eventName: 'Most Mobile Applications Developed with AI Assistance by a Team in 12 Hours',
  shortName: 'World Record Attempt',
  organiser: 'School of Computing Sciences',
  edition: 'Official Log Book · 2026',
  maxTeams: 300,
  maxStudents: 1200,
} as const;

export function LoginPage() {
  const { user, login, demoLogin } = useAuth();
  const { db, resetDemo, authResolved, publicStats } = useData();
  const toast = useToast();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoBusy, setDemoBusy] = useState<DemoKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const production = isProduction;

  const stats = useMemo(() => {
    if (production) {
      if (!publicStats) return null;
      return {
        teams: publicStats.teams,
        maxTeams: publicStats.maxTeams,
        students: publicStats.students,
        maxStudents: publicStats.maxStudents,
        submitted: publicStats.submittedTeams,
        submittedPct: publicStats.teams
          ? Math.round((publicStats.submittedTeams / publicStats.teams) * 100)
          : 0,
        verified: publicStats.verified,
        pending: publicStats.pending,
        changesRequested: publicStats.changesRequested,
        keyLogs: publicStats.keyLogs,
      };
    }
    if (!db) return null;
    const submitted = db.teams.filter((team) =>
      db.submissions.some((submission) => submission.teamId === team.id),
    ).length;
    return {
      teams: db.teams.length,
      maxTeams: db.settings.maxTeams,
      students: db.students.length,
      maxStudents: db.settings.maxStudents,
      submitted,
      submittedPct: db.teams.length ? Math.round((submitted / db.teams.length) * 100) : 0,
      verified: db.submissions.filter((submission) => submission.status === 'verified').length,
      pending: db.submissions.filter((submission) => submission.status === 'pending').length,
      changesRequested: db.submissions.filter(
        (submission) => submission.status === 'changes_requested',
      ).length,
      keyLogs: db.submissions.reduce((total, submission) => total + submission.keyLogs.length, 0),
    };
  }, [db, production, publicStats]);

  const demoStudent = useMemo(() => {
    if (!db) return DEMO_STUDENT;
    const master = db.students.find(
      (item) =>
        (item.email ?? '').toLowerCase() === DEMO_STUDENT.email ||
        (item.enrollmentNumber ?? '').toLowerCase() === DEMO_STUDENT.enrollmentNumber.toLowerCase(),
    );
    const pick = master ?? db.students.find((item) => item.role === 'leader') ?? db.students[0];
    if (!pick) return DEMO_STUDENT;
    return {
      name: pick.name,
      enrollmentNumber: pick.enrollmentNumber,
      appTitle: pick.appTitle || 'No app recorded',
    };
  }, [db]);

  if (production ? !authResolved : !db) {
    return (
      <FullPageLoader
        label={production ? 'Checking your session…' : 'Preparing the demo workspace…'}
      />
    );
  }

  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    const fallback = user.kind === 'admin' ? '/admin' : '/app';
    const target =
      from && ((user.kind === 'admin' && from.startsWith('/admin')) ||
        (user.kind === 'student' && from.startsWith('/app')))
        ? from
        : fallback;
    return <Navigate to={target} replace />;
  }

  const event = production
    ? {
        eventName: publicStats?.eventName ?? FALLBACK_EVENT.eventName,
        shortName: publicStats?.shortName ?? FALLBACK_EVENT.shortName,
        organiser: publicStats?.organiser ?? FALLBACK_EVENT.organiser,
        edition: publicStats?.edition ?? FALLBACK_EVENT.edition,
      }
    : {
        eventName: db?.settings.eventName ?? FALLBACK_EVENT.eventName,
        shortName: db?.settings.shortName ?? FALLBACK_EVENT.shortName,
        organiser: db?.settings.organiser ?? FALLBACK_EVENT.organiser,
        edition: db?.settings.edition ?? FALLBACK_EVENT.edition,
      };

  const maxTeams = stats?.maxTeams ?? FALLBACK_EVENT.maxTeams;
  const teams = stats?.teams ?? 0;
  const students = stats?.students ?? 0;
  const submitted = stats?.submitted ?? 0;
  const submittedPct = stats?.submittedPct ?? 0;
  const openSlots = Math.max(0, maxTeams - teams);

  const busy = submitting || demoBusy !== null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success('Signed in', 'Opening your workspace…');
    } catch {
      setError('Sign-in could not be completed. Reload the page and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (kind: DemoKind) => {
    if (busy) return;
    setError(null);
    setDemoBusy(kind);
    try {
      const result = await demoLogin(kind);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(
        kind === 'admin' ? 'Organizer demo' : 'Student demo',
        kind === 'admin'
          ? `Signed in as ${DEMO_ADMIN.name}.`
          : `Signed in as ${demoStudent.name} · ${demoStudent.enrollmentNumber} · ${demoStudent.appTitle}.`,
      );
    } catch {
      setError('The demo workspace could not be opened. Reload the page and try again.');
    } finally {
      setDemoBusy(null);
    }
  };

  const handleReset = async () => {
    await resetDemo();
    setResetOpen(false);
    setEmail('');
    setPassword('');
    setError(null);
    toast.success(
      'Workspace reset',
      'The official log book roster is back: 285 teams, 1,138 participants, no submissions yet.',
    );
  };

  return (
    <div className="login-shell">
      <section className="login-pitch" aria-label="About RepoTrack">
        <div className="login-pitch__grid" aria-hidden="true" />
        <div className="login-pitch__top">
          <Logo variant="light" />
          <span className="login-edition">{event.edition}</span>
        </div>

        <div className="login-pitch__body">
          <div className="rt-eyebrow rt-eyebrow--light login-pitch__eyebrow">
            {event.shortName} · {event.organiser}
          </div>
          <h1 className="login-title">
            Every repo.
            <br />
            <span className="login-title__accent">One ledger.</span>
          </h1>
          <p className="login-lead">
            {event.eventName}.{' '}
            {production && !stats
              ? 'Every participant submits their own GitHub repository — RepoTrack validates every link and gives organizers one clear view of the whole attempt.'
              : `${teams.toLocaleString('en-IN')} teams and ${students.toLocaleString('en-IN')} participants from the official log book each submit their own GitHub repository — RepoTrack validates every link and gives organizers one clear view of the whole attempt.`}
          </p>

          {production ? (
            <div className="login-preview login-preview--live" aria-label="Live registry totals">
              <div className="login-preview__head">
                <span className="login-preview__label">
                  <i className="login-preview__dot" aria-hidden="true" />
                  Live registry
                </span>
                <span className="login-preview__meta">
                  {stats ? `${teams.toLocaleString('en-IN')} of ${maxTeams} slots filled` : 'Loading live totals…'}
                </span>
              </div>
              <div className="login-live-stats">
                <div className="login-live-stat">
                  <strong>{stats ? teams.toLocaleString('en-IN') : '—'}</strong>
                  <span>Teams registered</span>
                </div>
                <div className="login-live-stat">
                  <strong>{stats ? students.toLocaleString('en-IN') : '—'}</strong>
                  <span>Participants</span>
                </div>
                <div className="login-live-stat">
                  <strong>{stats ? submitted.toLocaleString('en-IN') : '—'}</strong>
                  <span>Repos submitted</span>
                </div>
                <div className="login-live-stat">
                  <strong>{stats ? stats.verified.toLocaleString('en-IN') : '—'}</strong>
                  <span>Verified repos</span>
                </div>
                <div className="login-live-stat">
                  <strong>{stats ? stats.pending.toLocaleString('en-IN') : '—'}</strong>
                  <span>Awaiting review</span>
                </div>
                <div className="login-live-stat">
                  <strong>{stats ? stats.keyLogs.toLocaleString('en-IN') : '—'}</strong>
                  <span>Key logs stored</span>
                </div>
              </div>
              <div className="login-preview__foot">
                <span>{stats ? `${submittedPct}% of teams submitted` : 'Live totals unavailable right now'}</span>
                <span>Updated from the event registry</span>
              </div>
            </div>
          ) : (
            <div className="login-preview" aria-label="Live registry preview">
              <div className="login-preview__head">
                <span className="login-preview__label">
                  <i className="login-preview__dot" aria-hidden="true" />
                  Live registry
                </span>
                <span className="login-preview__meta">
                  {teams} of {maxTeams} slots filled
                </span>
              </div>
              {db ? (
                <RegistryBoard
                  teams={db.teams}
                  submissions={db.submissions}
                  students={db.students}
                  totalSlots={maxTeams}
                  maxCells={60}
                  compact
                />
              ) : null}
              <div className="login-preview__foot">
                <span>{submittedPct}% of teams submitted</span>
                <span>Showing the first 60 slots of {maxTeams}</span>
              </div>
            </div>
          )}
        </div>

        <div className="login-pitch__stats">
          <div>
            <strong>{stats ? teams.toLocaleString('en-IN') : '—'}</strong>
            <span>teams on the log book</span>
          </div>
          <div>
            <strong>{stats ? students.toLocaleString('en-IN') : '—'}</strong>
            <span>participants registered</span>
          </div>
          <div>
            <strong>{stats ? openSlots : '—'}</strong>
            <span>open team slots</span>
          </div>
        </div>
      </section>

      <section className="login-panel" aria-label="Sign in">
        <div className="login-panel__inner">
          <div className="login-mobile-brand">
            <Logo variant="dark" />
          </div>

          <div className="rt-eyebrow">Welcome back</div>
          <h2 className="login-heading">Sign in to RepoTrack</h2>
          <p className="login-sub">
            Students sign in with their enrollment number or campus email; organizers use their
            admin email. Everyone enters through the same door.
          </p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="login-email" className="form-label-rt">
                Email or enrollment number
              </label>
              <input
                id="login-email"
                name="email"
                type="text"
                className="form-control rt-input"
                placeholder="2426K0207 or you@campus.edu"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError(null);
                }}
                disabled={busy}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password" className="form-label-rt">
                Password
              </label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control rt-input"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError(null);
                  }}
                  disabled={busy}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  disabled={busy}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error ? (
              <div className="login-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <button type="submit" className="btn-rt btn-rt--ink btn-rt--lg login-submit" disabled={busy}>
              {submitting ? (
                <Loader2 size={17} className="spin" aria-hidden="true" />
              ) : null}
              {submitting ? 'Signing in…' : 'Sign in'}
              {!submitting ? <ArrowRight size={17} aria-hidden="true" /> : null}
            </button>
          </form>

          {production ? (
            <>
              <p className="login-demo-hint login-prod-hint">
                <LockKeyhole size={13} aria-hidden="true" />
                Accounts are created by event organizers. Sign in with your enrollment number and
                the password shared by your organizer.
              </p>
              <div className="login-foot">
                <p>
                  Live event workspace. Access is limited to registered participants and event
                  organizers.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="login-divider" role="separator">
                <span>or enter a demo workspace</span>
              </div>

              <div className="demo-list">
                <button
                  type="button"
                  className="demo-access"
                  onClick={() => void handleDemo('admin')}
                  disabled={busy}
                >
                  <span className="demo-access__icon demo-access__icon--admin" aria-hidden="true">
                    {demoBusy === 'admin' ? (
                      <Loader2 size={19} className="spin" />
                    ) : (
                      <ShieldCheck size={19} />
                    )}
                  </span>
                  <span className="demo-access__copy">
                    <strong>Organizer workspace</strong>
                    <span>{DEMO_ADMIN.name} · manage {teams} teams &amp; verify repos</span>
                  </span>
                  <ArrowRight size={17} className="demo-access__arrow" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className="demo-access"
                  onClick={() => void handleDemo('student')}
                  disabled={busy}
                >
                  <span className="demo-access__icon demo-access__icon--student" aria-hidden="true">
                    {demoBusy === 'student' ? (
                      <Loader2 size={19} className="spin" />
                    ) : (
                      <UsersRound size={19} />
                    )}
                  </span>
                  <span className="demo-access__copy">
                    <strong>Team leader workspace</strong>
                    <span>
                      {demoStudent.name} · {demoStudent.enrollmentNumber} · {demoStudent.appTitle}
                    </span>
                  </span>
                  <ArrowRight size={17} className="demo-access__arrow" aria-hidden="true" />
                </button>
              </div>

              <p className="login-demo-hint">
                <LockKeyhole size={13} aria-hidden="true" />
                Demo passwords: <code>{DEMO_CREDENTIALS.admin.password}</code> for organizer,{' '}
                <code>{DEMO_CREDENTIALS.student.password}</code> for teams.
              </p>

              <div className="login-foot">
                <p>
                  Preview workspace. Data stays in this browser and resets whenever you clear it.
                </p>
                <button type="button" className="login-reset" onClick={() => setResetOpen(true)}>
                  <RotateCcw size={13} aria-hidden="true" />
                  Reset demo data
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {!production ? (
        <ConfirmDialog
          open={resetOpen}
          onClose={() => setResetOpen(false)}
          onConfirm={handleReset}
          eyebrow="Demo workspace"
          title="Reset demo data?"
          confirmLabel="Reset demo data"
          tone="danger"
        >
          <p>
            This restores the official log book workspace: 285 teams and 1,138 participants with no
            repository submissions or adjudication results yet. Any teams, students, repository
            links, or adjudication entries you added in this browser will be removed.
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
