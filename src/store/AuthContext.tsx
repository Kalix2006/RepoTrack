import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  callRpc,
  getSupabase,
  isProduction,
  resolveLoginEmail,
  resolveSessionUser,
} from '../lib/backend';
import { DEMO_CREDENTIALS, DEMO_STUDENT, STORAGE_KEYS } from '../lib/constants';
import { hashPassword } from '../lib/hash';
import {
  loadSession,
  readJson,
  saveSession,
  writeJson,
  type StoredSession,
} from '../lib/storage';
import { actorFromUser } from '../lib/utils';
import type { ActionResult, AuditActor, Db, SessionUser } from '../types';
import { useData } from './DataContext';

const LOGIN_WINDOW_MS = 5 * 60_000;
const LOGIN_MAX_FAILURES = 5;

const INVALID_CREDENTIALS =
  'Incorrect email, enrollment number, or password. Check your details and try again.';

interface AuthContextValue {
  user: SessionUser | null;
  isReady: boolean;
  login: (email: string, password: string) => Promise<ActionResult>;
  demoLogin: (kind: 'admin' | 'adjudicator' | 'student') => Promise<ActionResult>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function resolveUser(db: Db | null, session: StoredSession | null): SessionUser | null {
  if (!db || !session) return null;
  if (session.kind === 'admin') {
    const admin = db.admins.find((item) => item.id === session.id);
    if (!admin) return null;
    return {
      kind: 'admin',
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };
  }
  if (session.kind === 'adjudicator') {
    const adjudicator = (db.adjudicators ?? []).find((item) => item.id === session.id);
    if (!adjudicator || !adjudicator.isActive) return null;
    return {
      kind: 'adjudicator',
      id: adjudicator.id,
      name: adjudicator.name,
      email: adjudicator.email,
      roomId: adjudicator.roomId,
      roomCode: adjudicator.roomCode,
    };
  }
  const student = db.students.find((item) => item.id === session.id);
  if (!student) return null;
  return {
    kind: 'student',
    id: student.id,
    name: student.name,
    email: student.email,
    role: student.role,
    teamId: student.teamId,
    githubUsername: student.githubUsername,
  };
}

interface AttemptMap {
  [email: string]: number[];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { db, isLoading, logAudit, authResolved, sessionUser, workspaceError } = useData();
  const [session, setSession] = useState<StoredSession | null>(() =>
    isProduction ? null : loadSession(),
  );

  const demoUser = useMemo(
    () => (isProduction ? null : resolveUser(db, session)),
    [db, session],
  );
  const user = isProduction ? sessionUser : demoUser;
  const isReady = isProduction
    ? authResolved && (sessionUser === null || db !== null || workspaceError !== null)
    : !isLoading && db !== null;

  useEffect(() => {
    if (isProduction) return;
    if (db && session && !resolveUser(db, session)) {
      setSession(null);
      saveSession(null);
    }
  }, [db, session]);

  const recordFailure = useCallback((email: string, now: number): number => {
    const attempts = readJson<AttemptMap>(STORAGE_KEYS.loginAttempts) ?? {};
    const recent = (attempts[email] ?? []).filter((time) => now - time < LOGIN_WINDOW_MS);
    recent.push(now);
    attempts[email] = recent;
    writeJson(STORAGE_KEYS.loginAttempts, attempts);
    return recent.length;
  }, []);

  const login = useCallback(
    async (identifierInput: string, password: string): Promise<ActionResult> => {
      if (isProduction) {
        const identifier = identifierInput.trim();
        if (!identifier || !password) {
          return { ok: false, error: 'Enter both your email or enrollment number and password.' };
        }

        const resolvedEmail = await resolveLoginEmail(identifier);
        if (!resolvedEmail.ok) return { ok: false, error: resolvedEmail.error };
        const email = resolvedEmail.data;
        if (!email) return { ok: false, error: INVALID_CREDENTIALS };

        try {
          const supabase = getSupabase();
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) {
            const status = (error as { status?: number }).status ?? 0;
            const message = (error.message ?? '').toLowerCase();
            if (status === 429 || /rate limit|too many/.test(message)) {
              return {
                ok: false,
                error: 'Too many sign-in attempts right now. Wait a minute, then try again.',
              };
            }
            if (/failed to fetch|network/.test(message)) {
              return {
                ok: false,
                error: 'Couldn’t reach the server. Check your connection and try again.',
              };
            }
            if (/invalid login credentials|invalid credentials/.test(message)) {
              return { ok: false, error: INVALID_CREDENTIALS };
            }
            if (/email not confirmed/.test(message)) {
              return {
                ok: false,
                error: 'This account isn’t activated yet. Contact your event organizer.',
              };
            }
            return { ok: false, error: error.message || 'Sign-in failed. Please try again.' };
          }

          const authUser = data.user ?? data.session?.user;
          if (!authUser) return { ok: false, error: 'Sign-in failed. Please try again.' };

          let linked: SessionUser | null = null;
          let lookupFailed = false;
          try {
            linked = await resolveSessionUser(authUser);
          } catch {
            lookupFailed = true;
          }
          if (lookupFailed) {
            try {
              await supabase.auth.signOut();
            } catch {
              // Ignore sign-out errors while cleaning up after a lookup failure.
            }
            return {
              ok: false,
              error:
                'Couldn’t verify your RepoTrack account. Check your connection and try again.',
            };
          }
          if (!linked) {
            try {
              await supabase.auth.signOut();
            } catch {
              // Ignore sign-out errors while cleaning up an unlinked account.
            }
            return {
              ok: false,
              error:
                'This sign-in isn’t linked to a RepoTrack student or organizer record yet. Contact your event organizer.',
            };
          }

          if (linked.kind === 'admin') {
            void callRpc('app_log_audit', {
              p_action: 'auth.login',
              p_target: 'Organizer workspace',
              p_detail: linked.email,
            });
          } else if (linked.kind === 'student') {
            void callRpc('app_log_audit', {
              p_action: 'auth.login',
              p_target: linked.role === 'leader' ? 'Team leader workspace' : 'Student workspace',
              p_detail: linked.role === 'leader' ? 'Team leader signed in' : 'Team member signed in',
            });
          }
          return { ok: true, data: undefined };
        } catch {
          return {
            ok: false,
            error: 'Couldn’t reach the server. Check your connection and try again.',
          };
        }
      }

      // ---- Offline demo sign-in --------------------------------------------------------
      if (!db) return { ok: false, error: 'Workspace is still loading. Try again in a moment.' };
      const identifier = identifierInput.trim().toLowerCase();
      if (!identifier || !password) {
        return { ok: false, error: 'Enter both your email or enrollment number and password.' };
      }

      const now = Date.now();
      const attempts = readJson<AttemptMap>(STORAGE_KEYS.loginAttempts) ?? {};
      const recent = (attempts[identifier] ?? []).filter((time) => now - time < LOGIN_WINDOW_MS);
      if (recent.length >= LOGIN_MAX_FAILURES) {
        const waitSeconds = Math.max(1, Math.ceil((recent[0] + LOGIN_WINDOW_MS - now) / 1000));
        return {
          ok: false,
          error: `Too many sign-in attempts. Try again in ${waitSeconds} second${waitSeconds === 1 ? '' : 's'}.`,
        };
      }

      const admin = db.admins.find((item) => (item.email ?? '').toLowerCase() === identifier);
      const adjudicator = admin
        ? undefined
        : (db.adjudicators ?? []).find(
            (item) => (item.email ?? '').toLowerCase() === identifier && item.isActive,
          );
      const student =
        admin || adjudicator
          ? undefined
          : db.students.find(
              (item) =>
                (item.email ?? '').toLowerCase() === identifier ||
                (item.enrollmentNumber ?? '').toLowerCase() === identifier,
            );
      const passwordHash = await hashPassword(password);
      const account = admin ?? adjudicator ?? student;

      if (!account || account.passwordHash !== passwordHash) {
        const failures = recordFailure(identifier, Date.now());
        const failedActor: AuditActor = {
          id: 'anonymous',
          name: identifier || 'Unknown email',
          role: 'system',
        };
        logAudit(
          failedActor,
          'auth.login_failed',
          'Sign-in',
          `Incorrect credentials · attempt ${failures} of ${LOGIN_MAX_FAILURES} in this window`,
        );
        return { ok: false, error: INVALID_CREDENTIALS };
      }

      if (attempts[identifier]) {
        delete attempts[identifier];
        writeJson(STORAGE_KEYS.loginAttempts, attempts);
      }

      const nextSession: StoredSession = admin
        ? { kind: 'admin', id: admin.id }
        : adjudicator
          ? { kind: 'adjudicator', id: adjudicator.id }
          : { kind: 'student', id: student!.id };
      saveSession(nextSession);
      setSession(nextSession);

      if (admin) {
        logAudit(
          { id: admin.id, name: admin.name, role: 'admin' },
          'auth.login',
          'Organizer workspace',
          admin.email,
        );
      } else if (adjudicator) {
        logAudit(
          { id: adjudicator.id, name: adjudicator.name, role: 'adjudicator' },
          'auth.login',
          `Room ${adjudicator.roomCode} workspace`,
          adjudicator.email,
        );
      } else if (student) {
        const team = db.teams.find((item) => item.id === student.teamId);
        logAudit(
          actorFromUser({
            kind: 'student',
            id: student.id,
            name: student.name,
            email: student.email,
            role: student.role,
            teamId: student.teamId,
            githubUsername: student.githubUsername,
          }),
          'auth.login',
          `${team?.teamCode ?? 'Team'} workspace`,
          student.role === 'leader' ? 'Team leader signed in' : 'Team member signed in',
        );
      }

      return { ok: true, data: undefined };
    },
    [db, logAudit, recordFailure],
  );

  const demoLogin = useCallback(
    async (kind: 'admin' | 'adjudicator' | 'student'): Promise<ActionResult> => {
      if (isProduction) {
        return {
          ok: false,
          error: 'Demo access is not available in the live workspace. Sign in with your event account.',
        };
      }
      if (kind === 'adjudicator' && db) {
        const firstAdj = (db.adjudicators ?? []).find((a) => a.isActive) ?? db.adjudicators?.[0];
        if (!firstAdj) {
          return { ok: false, error: 'No adjudicator accounts are configured yet.' };
        }
        const nextSession: StoredSession = { kind: 'adjudicator', id: firstAdj.id };
        saveSession(nextSession);
        setSession(nextSession);
        logAudit(
          { id: firstAdj.id, name: firstAdj.name, role: 'adjudicator' },
          'auth.login',
          `Room ${firstAdj.roomCode} workspace`,
          firstAdj.email,
        );
        return { ok: true, data: undefined };
      }
      if (kind === 'student' && db) {
        const demoEmail = DEMO_CREDENTIALS.student.email.toLowerCase();
        const demoEnrollment = DEMO_STUDENT.enrollmentNumber.toLowerCase();
        const hasDemoStudent = db.students.some(
          (item) =>
            (item.email ?? '').toLowerCase() === demoEmail ||
            (item.enrollmentNumber ?? '').toLowerCase() === demoEnrollment,
        );
        if (!hasDemoStudent) {
          // Workspaces migrated from an older seed may not contain the master log-book demo
          // student. Open the first team leader (or any student) so the demo still works.
          const fallback = db.students.find((item) => item.role === 'leader') ?? db.students[0];
          if (fallback) {
            const nextSession: StoredSession = { kind: 'student', id: fallback.id };
            saveSession(nextSession);
            setSession(nextSession);
            const team = db.teams.find((item) => item.id === fallback.teamId);
            logAudit(
              actorFromUser({
                kind: 'student',
                id: fallback.id,
                name: fallback.name,
                email: fallback.email,
                role: fallback.role,
                teamId: fallback.teamId,
                githubUsername: fallback.githubUsername,
              }),
              'auth.login',
              `${team?.teamCode ?? 'Team'} workspace`,
              'Demo student signed in',
            );
            return { ok: true, data: undefined };
          }
        }
      }
      const creds = kind === 'admin' ? DEMO_CREDENTIALS.admin : DEMO_CREDENTIALS.student;
      return login(creds.email, creds.password);
    },
    [db, logAudit, login],
  );

  const logout = useCallback(() => {
    if (isProduction) {
      void (async () => {
        try {
          if (user) {
            await callRpc('app_log_audit', {
              p_action: 'auth.logout',
              p_target: 'Sign-in',
              p_detail: 'Session ended by user',
            });
          }
        } finally {
          try {
            await getSupabase().auth.signOut();
          } catch {
            // The local session is cleared even if the network request fails.
          }
        }
      })();
      return;
    }
    if (user) {
      logAudit(actorFromUser(user), 'auth.logout', 'Sign-in', 'Session ended by user');
    }
    setSession(null);
    saveSession(null);
  }, [logAudit, user]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isReady, login, demoLogin, logout }),
    [user, isReady, login, demoLogin, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}
