import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Crown,
  ExternalLink,
  GitPullRequest,
  Lock,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { Github } from '../../components/GithubIcon';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { StatusStamp } from '../../components/StatusStamp';
import { SubmissionDetail } from '../../components/SubmissionDetail';
import {
  firstName,
  formatYesNo,
  getGreeting,
  sortRoster,
  studentSubmission,
} from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';
import type { Submission, Team } from '../../types';

const STEPS = [
  {
    number: '01',
    title: 'Create a public repo',
    text: 'Use your own GitHub account. Keep it public and add your project code.',
  },
  {
    number: '02',
    title: 'Push your project',
    text: 'Commit and push to the default branch so GitHub has a latest commit.',
  },
  {
    number: '03',
    title: 'Register the link',
    text: 'Paste your repo URL and attach up to 4 .log key logs if you have them. RepoTrack checks it and queues it for review.',
  },
];

const RULES = [
  'Public GitHub repository under your own account',
  'At least one commit on the default branch',
  'Every student registers their own project — one repository per student',
  'Up to 4 optional .log key logs (128 KB each) are shown to the reviewer with your repository',
  'You can update your own link while it isn’t locked or verified',
];

function ReceiptBanner({
  submission,
  studentName,
}: {
  submission: Submission;
  studentName: string;
}) {
  if (submission.status === 'verified') {
    return (
      <div className="receipt-banner receipt-banner--verified">
        <div className="receipt-banner__copy">
          <div className="rt-eyebrow">Repository receipt</div>
          <h2 className="receipt-banner__title">Verified and on the record.</h2>
          <p className="receipt-banner__text">
            An organizer checked this repository and its latest commit. Nothing else is needed from{' '}
            {firstName(studentName)} — keep building if you like.
          </p>
        </div>
        <StatusStamp status="verified" />
      </div>
    );
  }
  if (submission.status === 'pending') {
    return (
      <div className="receipt-banner receipt-banner--pending">
        <div className="receipt-banner__copy">
          <div className="rt-eyebrow">Repository receipt</div>
          <h2 className="receipt-banner__title">In the review queue.</h2>
          <p className="receipt-banner__text">
            {submission.locked
              ? 'An organizer will check this repository shortly. It’s locked for now, so it can’t be changed while it waits.'
              : 'An organizer will check this repository and its key logs. You can still replace the link or manage key logs while it’s in review — it will be re-validated and re-queued.'}
          </p>
        </div>
        <StatusStamp status="pending" />
      </div>
    );
  }
  return (
    <div className="receipt-banner receipt-banner--changes">
      <div className="receipt-banner__copy">
        <div className="rt-eyebrow">Repository receipt</div>
        <h2 className="receipt-banner__title">A few changes are needed.</h2>
        <p className="receipt-banner__text">
          Fix the items in the organizer’s note below, push your latest commit, then resubmit the
          link with updated key logs. It goes back into the review queue as a fresh submission.
        </p>
      </div>
      <StatusStamp status="changes_requested" />
    </div>
  );
}

function NoSubmissionHero({ team, appTitle }: { team: Team; appTitle: string }) {
  return (
    <section className="student-hero" aria-labelledby="student-hero-title">
      <div className="student-hero__grid" aria-hidden="true" />
      <div className="rt-eyebrow rt-eyebrow--lime">Your submission · Not started</div>
      <h2 id="student-hero-title" className="student-hero__title">
        Ship your code on GitHub. Then log it here.
      </h2>
      <p className="student-hero__desc">
        {appTitle ? (
          <>
            <strong>{appTitle}</strong> is on the official log book.{' '}
          </>
        ) : null}
        Your repository stays yours. RepoTrack only reads the public link, its default branch, its
        latest commit, and the key logs you attach — it never clones or runs your code.
      </p>

      <ol className="hero-steps">
        {STEPS.map((step) => (
          <li key={step.number} className="hero-step">
            <span className="hero-step__number">{step.number}</span>
            <div>
              <div className="hero-step__title">{step.title}</div>
              <p className="hero-step__text">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="student-hero__foot">
        <span className="student-hero__state">
          <i aria-hidden="true" />
          Waiting for your repository link
        </span>
        <Link to="/app/submit" className="btn-rt btn-rt--lime">
          Register repository
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <span className="student-hero__member-note">
          {team.teamCode} · {team.teamName}
        </span>
      </div>
    </section>
  );
}

export function StudentOverview() {
  const { db } = useData();
  const { user } = useAuth();

  if (!db || !user || user.kind !== 'student') return null;

  const student = db.students.find((item) => item.id === user.id);
  const team = student ? db.teams.find((item) => item.id === student.teamId) : undefined;
  if (!student || !team) return null;

  const roster = sortRoster(db.students.filter((item) => item.teamId === team.id));
  const submission = studentSubmission(student.id, db.submissions);
  const isLeader = student.role === 'leader';
  const canSubmit = !submission || (!submission.locked && submission.status !== 'verified');

  let description: string;
  if (!submission) {
    description =
      'This is your submission desk. Build your project in your own GitHub account, then register the public repository link and up to 4 optional .log key logs here.';
  } else if (submission.status === 'verified') {
    description = 'Your repository is verified and recorded. Nothing else is needed from you.';
  } else if (submission.status === 'pending') {
    description = submission.locked
      ? 'Your repository is locked and waiting for an organizer to review it.'
      : 'Your repository is in the review queue. You can still update the link and key logs until an organizer locks or verifies it.';
  } else {
    description = submission.locked
      ? 'An organizer requested changes, but your link is locked. Ask an organizer to unlock it before resubmitting.'
      : 'An organizer requested a few changes. Update your GitHub repo, then resubmit the link and key logs here.';
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={`Team ${team.teamNumber} · ${team.teamCode} · ${isLeader ? 'Team leader' : 'Team member'}`}
        title={`${getGreeting()}, ${firstName(student.name)}.`}
        description={description}
        actions={
          submission ? (
            canSubmit ? (
              <Link to="/app/submit" className="btn-rt btn-rt--signal">
                <GitPullRequest size={16} aria-hidden="true" />
                Update repository link
              </Link>
            ) : (
              <a
                href={submission.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-rt btn-rt--outline"
              >
                <Github size={16} aria-hidden="true" />
                View on GitHub
              </a>
            )
          ) : (
            <Link to="/app/submit" className="btn-rt btn-rt--signal">
              <GitPullRequest size={16} aria-hidden="true" />
              Submit repository
            </Link>
          )
        }
      />

      <div className="row g-4 align-items-start">
        <div className="col-lg-8">
          {!submission ? (
            <NoSubmissionHero team={team} appTitle={student.appTitle} />
          ) : (
            <section className="rt-card receipt-card" aria-label="Repository submission receipt">
              <ReceiptBanner submission={submission} studentName={student.name} />
              <div className="rt-card__body receipt-card__body">
                <SubmissionDetail
                  team={team}
                  submission={submission}
                  mode="student"
                  submitterName={student.name}
                />

                {canSubmit ? (
                  <div className="student-next-step">
                    <div>
                      <div className="student-next-step__title">
                        {submission.status === 'changes_requested'
                          ? 'Pushed your fix? Send the link back for review.'
                          : 'Need to point at a different repository or update key logs?'}
                      </div>
                      <p className="student-next-step__text">
                        {submission.status === 'changes_requested'
                          ? 'Resubmitting replaces the old link and key logs, resets the review, and re-runs every GitHub check.'
                          : 'Submitting a new link or changing key logs updates the submission and restarts the review.'}
                      </p>
                    </div>
                    <Link to="/app/submit" className="btn-rt btn-rt--outline">
                      {submission.status === 'changes_requested' ? 'Resubmit repository' : 'Update link'}
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                ) : null}

                {submission.locked && submission.status !== 'verified' ? (
                  <div className="callout callout--locked student-lock-note">
                    <Lock size={17} aria-hidden="true" />
                    <p className="callout__text">
                      This link is locked by an organizer, so it can’t be changed right now. Ask
                      them to unlock it if you need to resubmit.
                    </p>
                  </div>
                ) : null}
              </div>
            </section>
          )}
        </div>

        <div className="col-lg-4">
          <div className="student-side">
            <section className="rt-card entry-card" aria-labelledby="entry-title">
              <div className="rt-card__header">
                <div>
                  <div className="rt-eyebrow">Official log book</div>
                  <h2 id="entry-title" className="rt-card__title">
                    Your log-book entry
                  </h2>
                </div>
                <span className="count-pill">
                  {student.serialNumber !== null ? `SL ${student.serialNumber}` : 'New entry'}
                </span>
              </div>
              <div className="rt-card__body rt-card__body--flush-top">
                <dl className="entry-grid">
                  <div>
                    <dt>Enrollment</dt>
                    <dd>
                      <code className="rt-code rt-code--plain">{student.enrollmentNumber}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>Department</dt>
                    <dd>{student.department || '—'}</dd>
                  </div>
                  <div>
                    <dt>Chest number</dt>
                    <dd>
                      <code className="rt-code rt-code--plain">{student.chestNumber || '—'}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>Certificate</dt>
                    <dd>{formatYesNo(student.certificateRequired)}</dd>
                  </div>
                  <div>
                    <dt>Fee</dt>
                    <dd>{formatYesNo(student.paid)}</dd>
                  </div>
                  <div>
                    <dt>GitHub</dt>
                    <dd>
                      {student.githubUsername
                        ? `@${student.githubUsername}`
                        : 'Linked on first submission'}
                    </dd>
                  </div>
                </dl>
                <div className="entry-app">
                  <span className="entry-app__label">App on record</span>
                  <strong className="entry-app__title">
                    {student.appTitle || 'App title not recorded'}
                  </strong>
                  {student.appDescription ? (
                    <p className="entry-app__desc">{student.appDescription}</p>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="rt-card squad-card" aria-labelledby="squad-title">
              <div className="rt-card__header">
                <div>
                  <div className="rt-eyebrow">Your squad</div>
                  <h2 id="squad-title" className="rt-card__title">
                    {team.teamName}
                  </h2>
                </div>
                <Link to="/app/team" className="text-link">
                  View team
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>
              <div className="rt-card__body rt-card__body--flush-top">
                <div className="squad-code-row">
                  <span className="code-chip">{team.teamCode}</span>
                  <span className="squad-code-row__count">
                    Team {team.teamNumber} · {roster.length}/{db.settings.maxMembersPerTeam} ·{' '}
                    {team.venue || 'Venue not set'}
                  </span>
                </div>
                <ul className="squad-list">
                  {roster.map((member) => {
                    const memberSubmission = studentSubmission(member.id, db.submissions);
                    return (
                      <li key={member.id} className="squad-member">
                        <Avatar name={member.name} size="sm" />
                        <div className="squad-member__copy">
                          <div className="squad-member__name">
                            {member.name}
                            {member.id === student.id ? (
                              <span className="you-tag">You</span>
                            ) : null}
                          </div>
                          <div className="squad-member__app">
                            {member.appTitle || 'App title not recorded'}
                          </div>
                          <div className="squad-member__meta">
                            <span>
                              {member.githubUsername ? `@${member.githubUsername}` : 'GitHub not linked'}
                            </span>
                            <span aria-hidden="true">·</span>
                            {memberSubmission ? (
                              <a
                                href={memberSubmission.htmlUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="squad-member__repo"
                                title={`Open ${memberSubmission.repoFullName} on GitHub`}
                              >
                                {memberSubmission.repoName}
                                <ExternalLink size={11} aria-hidden="true" />
                              </a>
                            ) : (
                              <span>No repo yet</span>
                            )}
                          </div>
                        </div>
                        <div className="squad-member__side">
                          {member.role === 'leader' ? (
                            <span className="role-badge">
                              <Crown size={12} aria-hidden="true" />
                              Leader
                            </span>
                          ) : (
                            <span className="role-badge role-badge--member">Member</span>
                          )}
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
              </div>
            </section>

            <section className="rt-card rules-card" aria-labelledby="rules-title">
              <div className="rt-card__header">
                <div>
                  <div className="rt-eyebrow">Submission rules</div>
                  <h2 id="rules-title" className="rt-card__title">
                    What counts as ready
                  </h2>
                </div>
              </div>
              <div className="rt-card__body rt-card__body--flush-top">
                <ul className="rules-list">
                  {RULES.map((rule) => (
                    <li key={rule}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
                <p className="rules-card__note">
                  Repositories are checked with the GitHub REST API. Private repositories aren’t
                  supported in this release. Every team member submits their own project.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
