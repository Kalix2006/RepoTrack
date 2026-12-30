import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileDown,
  GitPullRequest,
  GraduationCap,
  Hourglass,
  Plus,
  ScrollText,
  ShieldCheck,
  Users,
  UsersRound,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { RegistryBoard } from '../../components/RegistryBoard';
import { StatusBadge } from '../../components/StatusBadge';
import { downloadCsv, getReports } from '../../lib/reports';
import {
  actorFromUser,
  auditGroup,
  auditMeta,
  durationSince,
  firstName,
  formatDateTime,
  getGreeting,
  sortTeams,
  submissionOwnerId,
  summarizeTeamSubmissions,
  timeAgo,
} from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';
import { useToast } from '../../store/ToastContext';
import type { AuditLog, Submission } from '../../types';

function ActivityIcon({ log }: { log: AuditLog }) {
  const group = auditGroup(log);
  switch (group) {
    case 'review':
      return <CheckCircle2 size={15} strokeWidth={2} aria-hidden="true" />;
    case 'submission':
      return <GitPullRequest size={15} strokeWidth={2} aria-hidden="true" />;
    case 'team':
      return <UsersRound size={15} strokeWidth={2} aria-hidden="true" />;
    case 'report':
      return <FileDown size={15} strokeWidth={2} aria-hidden="true" />;
    case 'access':
      return <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />;
    default:
      return <ScrollText size={15} strokeWidth={2} aria-hidden="true" />;
  }
}

export function AdminOverview() {
  const { db, logAudit } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const derived = useMemo(() => {
    if (!db) return null;
    const teams = sortTeams(db.teams);
    const studentsById = new Map(db.students.map((student) => [student.id, student]));
    const submitted = db.submissions.length;
    const pending = db.submissions.filter((submission) => submission.status === 'pending').length;
    const changes = db.submissions.filter(
      (submission) => submission.status === 'changes_requested',
    ).length;
    const studentsWithRepo = db.students.filter((student) =>
      db.submissions.some((submission) => submissionOwnerId(submission) === student.id),
    ).length;
    const awaitingStudents = Math.max(0, db.students.length - studentsWithRepo);
    const percent = db.students.length
      ? Math.round((submitted / db.students.length) * 100)
      : 0;
    const seatsPct = Math.round((db.students.length / db.settings.maxStudents) * 1000) / 10;
    const teamSummaries = teams.map((team) =>
      summarizeTeamSubmissions(team.id, db.submissions, db.students),
    );
    const teamsOnBoard = teamSummaries.filter((summary) => summary.submitted > 0).length;
    const verifiedTeams = teamSummaries.filter((summary) => summary.status === 'verified').length;
    const pendingTeams = teamSummaries.filter((summary) => summary.status === 'pending').length;
    const changesTeams = teamSummaries.filter(
      (summary) => summary.status === 'changes_requested',
    ).length;
    const awaitingTeams = teamSummaries.filter(
      (summary) => summary.status === 'not_submitted',
    ).length;
    const boardPercent = teams.length ? Math.round((teamsOnBoard / teams.length) * 100) : 0;
    const queue = db.submissions
      .filter((submission) => submission.status === 'pending')
      .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());
    const recent = [...db.submissions]
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, 6);
    const teamsById = new Map(teams.map((team) => [team.id, team]));
    const ownerName = (submission: Submission) =>
      studentsById.get(submissionOwnerId(submission))?.name ?? 'Former student';
    return {
      teams,
      studentsById,
      submitted,
      pending,
      changes,
      awaitingStudents,
      percent,
      seatsPct,
      teamSummaries,
      teamsOnBoard,
      verifiedTeams,
      pendingTeams,
      changesTeams,
      awaitingTeams,
      boardPercent,
      queue,
      recent,
      teamsById,
      ownerName,
      activity: db.auditLogs.slice(0, 6),
      openSlots: db.settings.maxTeams - db.teams.length,
    };
  }, [db]);

  if (!db || !user || user.kind !== 'admin' || !derived) return null;

  const {
    teams,
    submitted,
    pending,
    changes,
    awaitingStudents,
    percent,
    seatsPct,
    teamsOnBoard,
    verifiedTeams,
    pendingTeams,
    changesTeams,
    awaitingTeams,
    boardPercent,
    queue,
    recent,
    teamsById,
    ownerName,
    activity,
    openSlots,
  } = derived;

  const handleExport = () => {
    const report = getReports(db).find((item) => item.key === 'submissions');
    if (!report) return;
    downloadCsv(report.filename, report.csv);
    logAudit(
      actorFromUser(user),
      'report.exported',
      report.filename,
      `${report.count} submission records exported as CSV`,
    );
    toast.success('Submissions exported', `${report.filename} is in your downloads.`);
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Event control · Live overview"
        title={`${getGreeting()}, ${firstName(user.name)}.`}
        description={`Official log book loaded: ${db.teams.length} teams and ${db.students.length.toLocaleString('en-IN')} participants. Track every repository submission and keep the attempt moving.`}
        actions={
          <>
            <button type="button" className="btn-rt btn-rt--outline" onClick={handleExport}>
              <Download size={16} aria-hidden="true" />
              Export report
            </button>
            <Link to="/admin/teams?new=1" className="btn-rt btn-rt--signal">
              <Plus size={17} aria-hidden="true" />
              Create team
            </Link>
          </>
        }
      />

      <div className="row g-3 g-xl-4">
        <div className="col-6 col-xl-3">
          <article className="rt-card stat-card stat-card--tide">
            <div className="stat-card__head">
              <span className="stat-card__label">Participants</span>
              <span className="stat-card__icon" aria-hidden="true">
                <GraduationCap size={19} />
              </span>
            </div>
            <div className="stat-card__value">
              {db.students.length.toLocaleString('en-IN')}
              <span className="stat-card__of">/ {db.settings.maxStudents.toLocaleString('en-IN')}</span>
            </div>
            <div className="stat-card__foot">{seatsPct}% of participant seats filled</div>
          </article>
        </div>
        <div className="col-6 col-xl-3">
          <article className="rt-card stat-card stat-card--petrol">
            <div className="stat-card__head">
              <span className="stat-card__label">Total teams</span>
              <span className="stat-card__icon" aria-hidden="true">
                <Users size={19} />
              </span>
            </div>
            <div className="stat-card__value">
              {teams.length}
              <span className="stat-card__of">/ {db.settings.maxTeams}</span>
            </div>
            <div className="stat-card__foot">{openSlots} team slots open</div>
          </article>
        </div>
        <div className="col-6 col-xl-3">
          <article className="rt-card stat-card stat-card--green">
            <div className="stat-card__head">
              <span className="stat-card__label">Submitted</span>
              <span className="stat-card__icon" aria-hidden="true">
                <GitPullRequest size={19} />
              </span>
            </div>
            <div className="stat-card__value">
              {submitted}
              <span className="stat-card__of">/ {db.students.length || 0}</span>
            </div>
            <div className="stat-card__foot">{percent}% of registered students</div>
          </article>
        </div>
        <div className="col-6 col-xl-3">
          <article className="rt-card stat-card stat-card--orange">
            <div className="stat-card__head">
              <span className="stat-card__label">Awaiting repo</span>
              <span className="stat-card__icon" aria-hidden="true">
                <Hourglass size={19} />
              </span>
            </div>
            <div className="stat-card__value">{awaitingStudents}</div>
            <div className="stat-card__foot">Participants yet to submit a repo</div>
          </article>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-xl-8">
          <section className="registry-panel" aria-labelledby="registry-panel-title">
            <div className="registry-panel__top">
              <div className="registry-panel__copy">
                <div className="rt-eyebrow rt-eyebrow--lime">Registry board</div>
                <h2 id="registry-panel-title" className="registry-panel__title">
                  {teams.length === 0
                    ? 'No teams on the board yet.'
                    : `${teamsOnBoard} of ${teams.length} teams have repositories on the board.`}
                </h2>
                <p className="registry-panel__desc">
                  Every cell is one of {db.settings.maxTeams} team slots. A team lights up as its
                  members submit their own repos and turns verified once every member’s repo is
                  verified — hover for details, click to open the team record.
                </p>
              </div>
              <div className="registry-panel__score" aria-label={`${boardPercent}% of teams started`}>
                <span className="registry-panel__pct">
                  {boardPercent}
                  <small>%</small>
                </span>
                <span className="registry-panel__score-label">teams started</span>
              </div>
            </div>

            <RegistryBoard
              teams={teams}
              submissions={db.submissions}
              students={db.students}
              totalSlots={db.settings.maxTeams}
              interactive
              onSelect={(teamId) => navigate(`/admin/teams/${teamId}`)}
            />

            <div className="registry-panel__foot">
              <div className="registry-panel__tally">
                <span>
                  <strong>{verifiedTeams}</strong> team{verifiedTeams === 1 ? '' : 's'} verified
                </span>
                <span>
                  <strong>{pendingTeams}</strong> in review
                </span>
                <span>
                  <strong>{changesTeams}</strong> revising
                </span>
                <span>
                  <strong>{awaitingTeams}</strong> awaiting repo
                </span>
              </div>
              <span className="registry-panel__capacity">
                {teams.length} / {db.settings.maxTeams} slots used
              </span>
            </div>
          </section>
        </div>

        <div className="col-xl-4">
          <section className="rt-card queue-card h-100" aria-labelledby="queue-title">
            <div className="rt-card__header">
              <div>
                <div className="rt-eyebrow">Verification queue</div>
                <h2 id="queue-title" className="rt-card__title">
                  Needs a look
                </h2>
              </div>
              <span className="count-pill">{pending} waiting</span>
            </div>
            <div className="rt-card__body queue-card__body">
              {queue.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="Queue is clear"
                  description="Every submitted repository has been reviewed. New links will land here."
                  className="empty-state--compact"
                />
              ) : (
                <div className="queue-list">
                  {queue.map((submission) => {
                    const team = teamsById.get(submission.teamId);
                    if (!team) return null;
                    return (
                      <Link
                        key={submission.id}
                        to={`/admin/submissions?submission=${encodeURIComponent(submission.id)}`}
                        className="queue-item"
                      >
                        <div className="queue-item__top">
                          <span className="queue-item__code">
                            {team.teamCode} · {ownerName(submission)}
                          </span>
                          <span className="queue-item__wait">
                            waiting {durationSince(submission.submittedAt)}
                          </span>
                        </div>
                        <div className="queue-item__repo">{submission.repoFullName}</div>
                        <div className="queue-item__bottom">
                          <span className="queue-item__team">{team.teamName}</span>
                          <span className="queue-item__cta">
                            Review
                            <ArrowRight size={14} aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
              {changes > 0 ? (
                <Link to="/admin/submissions?status=changes_requested" className="queue-foot-link">
                  <span>
                    <strong>{changes}</strong> submission{changes === 1 ? '' : 's'} revising a link
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-xl-8">
          <section className="rt-card h-100" aria-labelledby="recent-title">
            <div className="rt-card__header">
              <div>
                <div className="rt-eyebrow">Latest arrivals</div>
                <h2 id="recent-title" className="rt-card__title">
                  Recent submissions
                </h2>
              </div>
              <Link to="/admin/submissions" className="text-link">
                View all
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="rt-card__body rt-card__body--flush-top">
              {recent.length === 0 ? (
                <EmptyState
                  icon={GitPullRequest}
                  title="No repositories yet"
                  description="When students register their own GitHub links, they’ll appear here for review."
                />
              ) : (
                <div className="table-responsive">
                  <table className="table rt-table align-middle">
                    <thead>
                      <tr>
                        <th scope="col">Team</th>
                        <th scope="col">Repository</th>
                        <th scope="col">Submitted</th>
                        <th scope="col">Status</th>
                        <th scope="col" aria-label="Open" />
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((submission) => {
                        const team = teamsById.get(submission.teamId);
                        if (!team) return null;
                        return (
                          <tr key={submission.id}>
                            <td>
                              <div className="team-cell">
                                <Avatar name={team.teamName} size="sm" />
                                <div>
                                  <div className="team-cell__code">{team.teamCode}</div>
                                  <div className="team-cell__name">{team.teamName}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="repo-cell">
                                <a
                                  className="repo-cell__name repo-cell__link"
                                  href={submission.htmlUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <span>{submission.repoFullName}</span>
                                  <ArrowUpRight size={12} aria-hidden="true" />
                                </a>
                                <span className="repo-cell__meta">
                                  {ownerName(submission)} · {submission.defaultBranch}
                                </span>
                              </div>
                            </td>
                            <td>
                              <time dateTime={submission.submittedAt} title={formatDateTime(submission.submittedAt)}>
                                {timeAgo(submission.submittedAt)}
                              </time>
                            </td>
                            <td>
                              <StatusBadge status={submission.status} locked={submission.locked} />
                            </td>
                            <td className="text-end">
                              <Link
                                to={`/admin/submissions?submission=${encodeURIComponent(submission.id)}`}
                                className="row-arrow"
                                aria-label={`Review ${ownerName(submission)}’s submission`}
                              >
                                <ArrowUpRight size={17} />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="col-xl-4">
          <section className="rt-card h-100" aria-labelledby="activity-title">
            <div className="rt-card__header">
              <div>
                <div className="rt-eyebrow">Audit trail</div>
                <h2 id="activity-title" className="rt-card__title">
                  Latest activity
                </h2>
              </div>
              <Link to="/admin/activity" className="text-link">
                Open log
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="rt-card__body rt-card__body--flush-top">
              <ul className="activity-list">
                {activity.map((log) => {
                  const meta = auditMeta(log.action);
                  const group = auditGroup(log);
                  return (
                    <li key={log.id} className="activity-item">
                      <span
                        className={`activity-item__icon activity-item__icon--${
                          group === 'changes' ? 'submission' : group
                        }`}
                        aria-hidden="true"
                      >
                        <ActivityIcon log={log} />
                      </span>
                      <div className="activity-item__copy">
                        <div className="activity-item__text">
                          <strong>{log.actorName}</strong> · {meta.label}
                        </div>
                        <div className="activity-item__target">{log.target}</div>
                      </div>
                      <time
                        className="activity-item__time"
                        dateTime={log.timestamp}
                        title={formatDateTime(log.timestamp)}
                      >
                        {timeAgo(log.timestamp)}
                      </time>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
