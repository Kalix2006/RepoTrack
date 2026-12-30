import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardCheck,
  Clock3,
  Crown,
  ExternalLink,
  FileText,
  GitPullRequest,
  Info,
  MapPin,
  Pencil,
  Trash2,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { AddStudentModal } from '../../components/AddStudentModal';
import { Avatar } from '../../components/Avatar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EditTeamModal } from '../../components/EditTeamModal';
import { EmptyState } from '../../components/EmptyState';
import { Github } from '../../components/GithubIcon';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { SubmissionDetail } from '../../components/SubmissionDetail';
import { DEFAULT_STUDENT_PASSWORD } from '../../lib/constants';
import {
  actorFromUser,
  cn,
  firstName,
  formatDate,
  formatYesNo,
  sortRoster,
  studentSubmission,
  submissionOwnerId,
  summarizeTeamSubmissions,
  teamSubmissionProgress,
} from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';
import { useToast } from '../../store/ToastContext';
import type { Student, YesNo } from '../../types';

function FlagPill({ value }: { value: YesNo }) {
  return (
    <span
      className={cn(
        'flag-pill',
        value === true && 'flag-pill--yes',
        value === false && 'flag-pill--no',
        value === null && 'flag-pill--unknown',
      )}
    >
      {formatYesNo(value)}
    </span>
  );
}

export function TeamDetailPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const { db, promoteToLeader, removeStudent } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Student | null>(null);
  const autoOpenedRef = useRef(false);

  const team = db?.teams.find((item) => item.id === teamId) ?? null;
  const roster = useMemo(() => {
    if (!db || !team) return [];
    return sortRoster(db.students.filter((student) => student.teamId === team.id));
  }, [db, team]);

  const records = useMemo(() => {
    if (!db || !team) return [];
    const studentsById = new Map(db.students.map((student) => [student.id, student]));
    return db.submissions
      .filter((submission) => submission.teamId === team.id)
      .map((submission) => ({
        submission,
        owner: studentsById.get(submissionOwnerId(submission)),
      }))
      .sort((a, b) => {
        const orderA = roster.findIndex((student) => student.id === submissionOwnerId(a.submission));
        const orderB = roster.findIndex((student) => student.id === submissionOwnerId(b.submission));
        return (orderA === -1 ? 99 : orderA) - (orderB === -1 ? 99 : orderB);
      });
  }, [db, team, roster]);

  useEffect(() => {
    const justCreated = (location.state as { justCreated?: boolean } | null)?.justCreated;
    if (!autoOpenedRef.current && justCreated && team && roster.length === 0) {
      autoOpenedRef.current = true;
      setAddOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate, roster.length, team]);

  if (!db || !user || user.kind !== 'admin') return null;

  if (!team) {
    return (
      <div className="page-stack">
        <Link to="/admin/teams" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          All teams
        </Link>
        <div className="rt-card not-found-card">
          <EmptyState
            icon={UsersRound}
            title="Team not found"
            description="This Team ID isn’t in the registry. It may have been deleted, or the link is out of date."
            action={
              <Link to="/admin/teams" className="btn-rt btn-rt--ink">
                Back to teams
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const summary = summarizeTeamSubmissions(team.id, db.submissions, db.students);
  const rosterFull = roster.length >= db.settings.maxMembersPerTeam;

  const handlePromote = async (student: Student) => {
    try {
      const result = await promoteToLeader({ studentId: student.id, actor: actorFromUser(user) });
      if (result.ok) {
        toast.success(
          `${student.name} is now team leader`,
          `${firstName(student.name)} leads ${team.teamCode}’s roster. Every member still submits their own repository.`,
        );
      } else {
        toast.error('Could not change team leader', result.error);
      }
    } catch {
      toast.error('Could not change team leader', 'Check your connection and try again.');
    }
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    try {
      const result = await removeStudent({ studentId: removeTarget.id, actor: actorFromUser(user) });
      if (result.ok) {
        toast.success(
          `${removeTarget.name} removed`,
          `${removeTarget.enrollmentNumber} is no longer on ${team.teamCode}.`,
        );
      } else {
        toast.error('Could not remove student', result.error);
      }
    } catch {
      toast.error('Could not remove student', 'Check your connection and try again.');
    } finally {
      setRemoveTarget(null);
    }
  };

  return (
    <div className="page-stack">
      <Link to="/admin/teams" className="back-link">
        <ArrowLeft size={15} aria-hidden="true" />
        All teams
      </Link>

      <PageHeader
        eyebrow={`Team ${team.teamNumber} · ${team.teamCode} · Official log book`}
        title={team.teamName}
        description={`Venue ${team.venue || 'not set'} · ${roster.length} of ${db.settings.maxMembersPerTeam} students registered · ${teamSubmissionProgress(summary)} submitted. Update the log-book record or review each member’s repository here.`}
        actions={
          <>
            <button type="button" className="btn-rt btn-rt--outline" onClick={() => setEditOpen(true)}>
              <Pencil size={15} aria-hidden="true" />
              Edit record
            </button>
            <button
              type="button"
              className="btn-rt btn-rt--signal"
              onClick={() => setAddOpen(true)}
              disabled={rosterFull}
              title={rosterFull ? 'This team’s roster is full' : undefined}
            >
              <UserPlus size={16} aria-hidden="true" />
              Add student
            </button>
          </>
        }
      />

      <section className="rt-card logbook-card" aria-labelledby="logbook-title">
        <div className="rt-card__header">
          <div>
            <div className="rt-eyebrow">Master log book · Team {team.teamNumber}</div>
            <h2 id="logbook-title" className="rt-card__title">
              Venue, schedule &amp; adjudication
            </h2>
          </div>
          <span className="count-pill">
            <MapPin size={12} aria-hidden="true" /> {team.venue || 'Venue not set'}
          </span>
        </div>
        <div className="rt-card__body logbook-card__body">
          <dl className="meta-grid">
            <div className="meta-grid__item">
              <dt>
                <Clock3 size={14} aria-hidden="true" />
                Start time
              </dt>
              <dd>
                {team.startTime ? <code className="rt-code">{team.startTime}</code> : 'Not recorded'}
              </dd>
            </div>
            <div className="meta-grid__item">
              <dt>
                <Clock3 size={14} aria-hidden="true" />
                Completion time
              </dt>
              <dd>
                {team.completionTime ? (
                  <code className="rt-code">{team.completionTime}</code>
                ) : (
                  'Not recorded'
                )}
              </dd>
            </div>
            <div className="meta-grid__item">
              <dt>
                <Clock3 size={14} aria-hidden="true" />
                Total duration
              </dt>
              <dd>
                {team.totalDuration ? (
                  <code className="rt-code">{team.totalDuration}</code>
                ) : (
                  'Not recorded'
                )}
              </dd>
            </div>
            <div className="meta-grid__item">
              <dt>
                <ClipboardCheck size={14} aria-hidden="true" />
                App runs properly
              </dt>
              <dd>
                <FlagPill value={team.adjudication.appRunsProperly} />
              </dd>
            </div>
            <div className="meta-grid__item">
              <dt>
                <ClipboardCheck size={14} aria-hidden="true" />
                Work log verified
              </dt>
              <dd>
                <FlagPill value={team.adjudication.workLogVerified} />
              </dd>
            </div>
            <div className="meta-grid__item">
              <dt>
                <ClipboardCheck size={14} aria-hidden="true" />
                Team qualified
              </dt>
              <dd>
                <FlagPill value={team.adjudication.teamQualified} />
              </dd>
            </div>
            <div className="meta-grid__item">
              <dt>Signature</dt>
              <dd>{team.adjudication.signature || 'Not signed yet'}</dd>
            </div>
          </dl>
          <div className="logbook-remarks">
            <span className="logbook-remarks__label">
              Remarks of adjudicator / witness / time keeper
            </span>
            <p className="logbook-remarks__text">
              {team.adjudication.remarks || 'No remarks recorded yet.'}
            </p>
          </div>
        </div>
        <div className="rt-card__footnote">
          <Info size={14} aria-hidden="true" />
          <span>
            Team created {formatDate(team.createdAt)}. Use “Edit record” to update the venue,
            schedule and adjudication once the attempt is underway.
          </span>
        </div>
      </section>

      <div className="row g-4 align-items-start">
        <div className="col-lg-7">
          <section className="rt-card" aria-labelledby="roster-title">
            <div className="rt-card__header">
              <div>
                <div className="rt-eyebrow">Roster</div>
                <h2 id="roster-title" className="rt-card__title">
                  Students
                </h2>
              </div>
              <div className="roster-header__meta">
                <span className={`count-pill${rosterFull ? ' count-pill--full' : ''}`}>
                  {roster.length} / {db.settings.maxMembersPerTeam} registered
                </span>
              </div>
            </div>
            <div className="rt-card__body rt-card__body--flush-top">
              {roster.length === 0 ? (
                <EmptyState
                  icon={UserPlus}
                  title="No students on this team yet"
                  description="Add the first student — they’ll automatically become the team leader and can register their own repository."
                  action={
                    <button type="button" className="btn-rt btn-rt--signal" onClick={() => setAddOpen(true)}>
                      <UserPlus size={16} aria-hidden="true" />
                      Add first student
                    </button>
                  }
                />
              ) : (
                <ul className="roster-list">
                  {roster.map((student) => {
                    const isLeader = student.role === 'leader';
                    const studentRepo = studentSubmission(student.id, db.submissions);
                    const removeBlocked = Boolean(studentRepo) || (isLeader && roster.length > 1);
                    const removeTitle = studentRepo
                      ? 'This student has a repository submission — remove is disabled to preserve verification records'
                      : isLeader && roster.length > 1
                        ? 'Promote another student to leader before removing the current leader'
                        : 'Remove from team';
                    return (
                      <li key={student.id} className="roster-row roster-row--rich">
                        <Avatar name={student.name} size="md" />
                        <div className="roster-row__copy">
                          <div className="roster-row__name-line">
                            <span className="sl-pill">
                              {student.serialNumber !== null ? `SL ${student.serialNumber}` : 'New'}
                            </span>
                            <span className="roster-row__name">{student.name}</span>
                            {isLeader ? (
                              <span className="role-badge">
                                <Crown size={12} aria-hidden="true" />
                                Team leader
                              </span>
                            ) : (
                              <span className="role-badge role-badge--member">Member</span>
                            )}
                            {studentRepo ? (
                              <span className="mini-pill mini-pill--green">
                                <FileText size={11} aria-hidden="true" />
                                {studentRepo.keyLogs.length > 0
                                  ? `Repo + ${studentRepo.keyLogs.length} key log${studentRepo.keyLogs.length === 1 ? '' : 's'}`
                                  : 'Repo submitted'}
                              </span>
                            ) : null}
                          </div>
                          <div className="roster-row__meta roster-row__meta--ids">
                            <span className="meta-chip meta-chip--mono">{student.enrollmentNumber}</span>
                            <span className="meta-chip">{student.department || 'No department'}</span>
                            <span className="meta-chip">Chest {student.chestNumber || '—'}</span>
                            <span
                              className={cn(
                                'meta-chip',
                                student.certificateRequired === true && 'meta-chip--yes',
                                student.certificateRequired === false && 'meta-chip--no',
                              )}
                            >
                              Certificate: {formatYesNo(student.certificateRequired)}
                            </span>
                            <span
                              className={cn(
                                'meta-chip',
                                student.paid === true && 'meta-chip--yes',
                                student.paid === false && 'meta-chip--no',
                              )}
                            >
                              Fee: {formatYesNo(student.paid, 'Not recorded')}
                            </span>
                          </div>
                          <div className="roster-row__app">
                            <span className="roster-row__app-title">
                              {student.appTitle || 'App title not recorded'}
                            </span>
                            {student.appDescription ? (
                              <span className="roster-row__app-desc">{student.appDescription}</span>
                            ) : null}
                          </div>
                          <div className="roster-row__meta">
                            <a href={`mailto:${student.email}`} className="roster-row__link">
                              {student.email}
                            </a>
                            <span className="roster-row__sep" aria-hidden="true">
                              ·
                            </span>
                            {student.githubUsername ? (
                              <a
                                href={`https://github.com/${student.githubUsername}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="roster-row__link roster-row__link--github"
                              >
                                <Github size={13} aria-hidden="true" />@{student.githubUsername}
                              </a>
                            ) : (
                              <span className="roster-row__link roster-row__link--muted">
                                GitHub linked on first submission
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="roster-row__actions">
                          {!isLeader ? (
                            <button
                              type="button"
                              className="icon-action"
                              onClick={() => void handlePromote(student)}
                              aria-label={`Make ${student.name} team leader`}
                              title="Make team leader"
                            >
                              <Crown size={16} />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="icon-action icon-action--danger"
                            onClick={() => setRemoveTarget(student)}
                            disabled={removeBlocked}
                            aria-label={`Remove ${student.name} from ${team.teamCode}`}
                            title={removeTitle}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="rt-card__footnote">
              <Info size={14} aria-hidden="true" />
              <span>
                New students receive the default password{' '}
                <code className="rt-code">{DEFAULT_STUDENT_PASSWORD}</code>. Every student submits
                and manages their own repository; the leader role is for roster identity only.
                Students with a submission can’t be removed.
              </span>
            </div>
          </section>
        </div>

        <div className="col-lg-5">
          <section className="rt-card" aria-labelledby="project-submissions-title">
            <div className="rt-card__header">
              <div>
                <div className="rt-eyebrow">Project submissions</div>
                <h2 id="project-submissions-title" className="rt-card__title">
                  Member repositories
                </h2>
              </div>
              <span className="count-pill">
                {summary.submitted} of {summary.totalMembers}
              </span>
            </div>
            <div className="rt-card__body rt-card__body--flush-top">
              {roster.length === 0 ? (
                <EmptyState
                  icon={GitPullRequest}
                  title="No students to submit yet"
                  description="Add students to the roster first. Each student will register their own GitHub repository from their workspace."
                />
              ) : (
                <ul className="squad-list squad-list--roomy">
                  {roster.map((member) => {
                    const memberSubmission = studentSubmission(member.id, db.submissions);
                    return (
                      <li key={member.id} className="squad-member">
                        <Avatar name={member.name} size="sm" />
                        <div className="squad-member__copy">
                          <div className="squad-member__name">{member.name}</div>
                          <div className="squad-member__app">
                            {member.appTitle || 'App title not recorded'}
                            {member.department ? ` · ${member.department}` : ''}
                          </div>
                          <div className="squad-member__meta">
                            {memberSubmission ? (
                              <a
                                href={memberSubmission.htmlUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="squad-member__repo-link"
                                title={`Open ${memberSubmission.repoFullName} on GitHub`}
                              >
                                {memberSubmission.repoFullName}
                                <ExternalLink size={11} aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="squad-member__repo-none">No repository yet</span>
                            )}
                          </div>
                        </div>
                        <div className="squad-member__side squad-member__side--stack">
                          <StatusBadge
                            status={memberSubmission ? memberSubmission.status : 'not_submitted'}
                            locked={memberSubmission?.locked}
                            compact
                          />
                          {memberSubmission ? (
                            <a
                              href={`#record-${memberSubmission.id}`}
                              className="mini-link"
                              title={`Jump to ${member.name}’s verification record`}
                            >
                              View record
                            </a>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="rt-card__footnote">
              <Info size={14} aria-hidden="true" />
              <span>
                Team status rolls up every member’s repository. All members must be verified for the
                team to show as verified.
              </span>
            </div>
          </section>
        </div>
      </div>

      <section aria-labelledby="verification-records-title" className="team-records">
        <div className="team-records__head">
          <div>
            <div className="rt-eyebrow">Repository submissions</div>
            <h2 id="verification-records-title" className="team-records__title">
              Verification records
            </h2>
          </div>
          <StatusBadge status={summary.status} locked={summary.locked} />
        </div>

        {records.length === 0 ? (
          <div className="rt-card">
            <div className="rt-card__body">
              <EmptyState
                icon={GitPullRequest}
                title={`${team.teamCode} is waiting for repositories`}
                description={
                  roster.length > 0
                    ? 'Each student can register a public GitHub link and up to 4 optional .log key logs from their dashboard. Validation and review happen here.'
                    : 'Add students to the team so they can register their public GitHub repositories.'
                }
              />
            </div>
          </div>
        ) : (
          <div className="team-records__list">
            {records.map(({ submission, owner }) => (
              <article
                key={submission.id}
                id={`record-${submission.id}`}
                className="rt-card team-record"
                aria-label={`Verification record for ${owner?.name ?? 'student'}`}
              >
                <div className="team-record__head">
                  <div className="team-record__who">
                    <Avatar name={owner?.name ?? 'Former student'} size="sm" />
                    <div>
                      <div className="team-record__name">
                        {owner?.name ?? 'Former student'}
                        {owner?.githubUsername ? (
                          <span className="team-record__handle">@{owner.githubUsername}</span>
                        ) : null}
                      </div>
                      <div className="team-record__meta">
                        {submission.repoFullName} · submitted {formatDate(submission.submittedAt)}
                        {submission.keyLogs.length > 0
                          ? ` · ${submission.keyLogs.length} key log${submission.keyLogs.length === 1 ? '' : 's'} (${submission.keyLogs.map((log) => log.name).join(', ')})`
                          : ''}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="team-record__body">
                  <SubmissionDetail
                    team={team}
                    submission={submission}
                    mode="admin"
                    submitterName={owner?.name}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <AddStudentModal open={addOpen} onClose={() => setAddOpen(false)} team={team} />
      <EditTeamModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        team={team}
        onDeleted={() => {
          setEditOpen(false);
          navigate('/admin/teams');
        }}
      />
      <ConfirmDialog
        open={removeTarget !== null}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemove}
        eyebrow={team.teamCode}
        title={removeTarget ? `Remove ${removeTarget.name}?` : 'Remove student?'}
        confirmLabel="Remove student"
        tone="danger"
      >
        <p>
          {removeTarget?.name} will be removed from <strong>{team.teamCode} · {team.teamName}</strong>{' '}
          and won’t be able to sign in to this team. Their enrollment number, email and GitHub
          username become available for another registration.
        </p>
        {removeTarget?.role === 'leader' ? (
          <p className="confirm-copy__note">
            This is the only student on the team. The team will have no leader until you add
            another student.
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
