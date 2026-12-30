import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  ExternalLink,
  Info,
  MapPin,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import {
  formatDate,
  sortRoster,
  studentSubmission,
  summarizeTeamSubmissions,
  teamSubmissionProgress,
} from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';

export function StudentTeamPage() {
  const { db } = useData();
  const { user } = useAuth();

  if (!db || !user || user.kind !== 'student') return null;

  const student = db.students.find((item) => item.id === user.id);
  const team = student ? db.teams.find((item) => item.id === student.teamId) : undefined;
  if (!student || !team) return null;

  const roster = sortRoster(db.students.filter((item) => item.teamId === team.id));
  const leader = roster.find((item) => item.role === 'leader');
  const summary = summarizeTeamSubmissions(team.id, db.submissions, db.students);
  const mySubmission = studentSubmission(student.id, db.submissions);

  return (
    <div className="page-stack">
      <Link to="/app" className="back-link">
        <ArrowLeft size={15} aria-hidden="true" />
        Submission desk
      </Link>

      <PageHeader
        eyebrow={`Team ${team.teamNumber} · ${team.teamCode} · Official log book`}
        title={team.teamName}
        description={`${roster.length} of ${db.settings.maxMembersPerTeam} students registered · venue ${team.venue || 'not set'}. Here’s who’s on the team and where each member’s repository stands.`}
      />

      <div className="row g-4 align-items-start">
        <div className="col-lg-7">
          <section className="rt-card" aria-labelledby="student-roster-title">
            <div className="rt-card__header">
              <div>
                <div className="rt-eyebrow">Official log book · Roster</div>
                <h2 id="student-roster-title" className="rt-card__title">
                  The team
                </h2>
              </div>
              <span className="count-pill">
                {roster.length} of {db.settings.maxMembersPerTeam} students
              </span>
            </div>
            <div className="rt-card__body rt-card__body--flush-top">
              {roster.length === 0 ? (
                <EmptyState
                  icon={Crown}
                  title="No students on the roster yet"
                  description="An organizer will add your teammates soon."
                />
              ) : (
                <ul className="squad-list squad-list--roomy">
                  {roster.map((member) => {
                    const memberSubmission = studentSubmission(member.id, db.submissions);
                    return (
                      <li
                        key={member.id}
                        className={`squad-member${member.id === student.id ? ' squad-member--you' : ''}`}
                      >
                        <Avatar name={member.name} size="md" />
                        <div className="squad-member__copy">
                          <div className="squad-member__name">
                            {member.name}
                            {member.id === student.id ? <span className="you-tag">You</span> : null}
                            {member.role === 'leader' ? (
                              <span className="role-badge">
                                <Crown size={12} aria-hidden="true" />
                                Team leader
                              </span>
                            ) : (
                              <span className="role-badge role-badge--member">Member</span>
                            )}
                          </div>
                          <div className="roster-row__meta roster-row__meta--ids">
                            <span className="meta-chip meta-chip--mono">{member.enrollmentNumber}</span>
                            <span className="meta-chip">{member.department || 'No department'}</span>
                            <span className="meta-chip">Chest {member.chestNumber || '—'}</span>
                          </div>
                          <div className="squad-member__app">
                            {member.appTitle || 'App title not recorded'}
                          </div>
                          <div className="squad-member__meta">
                            <a href={`mailto:${member.email}`}>{member.email}</a>
                            <span aria-hidden="true">·</span>
                            {member.githubUsername ? (
                              <a
                                href={`https://github.com/${member.githubUsername}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                @{member.githubUsername}
                              </a>
                            ) : (
                              <span>GitHub linked on first submission</span>
                            )}
                          </div>
                          <div className="squad-member__repo">
                            {memberSubmission ? (
                              <a
                                href={memberSubmission.htmlUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Open ${memberSubmission.repoFullName} on GitHub`}
                              >
                                {memberSubmission.repoFullName}
                                <ExternalLink size={12} aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="squad-member__repo-none">No repository yet</span>
                            )}
                          </div>
                        </div>
                        <div className="squad-member__side">
                          <StatusBadge
                            status={memberSubmission ? memberSubmission.status : 'not_submitted'}
                            locked={memberSubmission?.locked}
                            compact
                          />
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
                {leader
                  ? `${leader.name} is the team leader. Every member registers and manages their own project repository.`
                  : 'This team has no leader yet. Ask an organizer to assign one.'}
              </span>
            </div>
          </section>
        </div>

        <div className="col-lg-5">
          <section className="rt-card" aria-labelledby="team-facts-title">
            <div className="rt-card__header">
              <div>
                <div className="rt-eyebrow">Team facts</div>
                <h2 id="team-facts-title" className="rt-card__title">
                  At a glance
                </h2>
              </div>
            </div>
            <div className="rt-card__body rt-card__body--flush-top">
              <dl className="facts-list">
                <div>
                  <dt>Team number</dt>
                  <dd>
                    <span className="code-chip">{team.teamCode}</span> · Team {team.teamNumber}
                  </dd>
                </div>
                <div>
                  <dt>Team name</dt>
                  <dd>{team.teamName}</dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>
                    <MapPin size={13} aria-hidden="true" /> {team.venue || 'Not recorded'}
                  </dd>
                </div>
                <div>
                  <dt>Start time</dt>
                  <dd>{team.startTime || 'Not recorded'}</dd>
                </div>
                <div>
                  <dt>Completion time</dt>
                  <dd>{team.completionTime || 'Not recorded'}</dd>
                </div>
                <div>
                  <dt>Total duration</dt>
                  <dd>{team.totalDuration || 'Not recorded'}</dd>
                </div>
                <div>
                  <dt>Team leader</dt>
                  <dd>{leader?.name ?? 'Not assigned'}</dd>
                </div>
                <div>
                  <dt>Roster</dt>
                  <dd>
                    {roster.length} of {db.settings.maxMembersPerTeam} students
                  </dd>
                </div>
                <div>
                  <dt>Repositories</dt>
                  <dd>{teamSubmissionProgress(summary)} submitted</dd>
                </div>
                <div>
                  <dt>Team status</dt>
                  <dd>
                    <StatusBadge status={summary.status} locked={summary.locked} />
                  </dd>
                </div>
                <div>
                  <dt>Your repository</dt>
                  <dd>
                    {mySubmission ? (
                      <a
                        href={mySubmission.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link text-link--inline"
                      >
                        {mySubmission.repoFullName}
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    ) : (
                      <Link to="/app/submit" className="text-link text-link--inline">
                        Not registered yet — submit yours
                      </Link>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>On the log book since</dt>
                  <dd>{formatDate(team.createdAt)}</dd>
                </div>
              </dl>
              {summary.allVerified ? (
                <div className="callout callout--info team-facts__note">
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <p className="callout__text">
                    Every member’s repository is verified. The whole team is safely on the record.
                  </p>
                </div>
              ) : summary.submitted === 0 ? (
                <div className="callout callout--subtle team-facts__note">
                  <Info size={17} aria-hidden="true" />
                  <p className="callout__text">
                    No one has submitted a repository yet. Each student registers their own project
                    from the submission desk.
                  </p>
                </div>
              ) : (
                <div className="callout callout--subtle team-facts__note">
                  <Info size={17} aria-hidden="true" />
                  <p className="callout__text">
                    Each member owns their own repository, status, and key logs. You can only update
                    your own submission.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
