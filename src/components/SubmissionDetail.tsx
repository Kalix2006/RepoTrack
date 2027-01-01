import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  CircleDot,
  Clock3,
  Code2,
  Copy,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  Loader2,
  Lock,
  LockOpen,
  MessageSquareWarning,
  Star,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import {
  actorFromUser,
  cn,
  formatDateTime,
  formatYesNo,
  shortSha,
  submissionOwnerId,
} from '../lib/utils';
import type { Submission, Team } from '../types';
import { Github } from './GithubIcon';
import { KeyLogViewer } from './KeyLogViewer';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';
import { SubmissionChecks } from './SubmissionChecks';

interface SubmissionDetailProps {
  team: Team;
  submission: Submission;
  mode: 'admin' | 'student';
  submitterName?: string;
  className?: string;
}

export function SubmissionDetail({
  team,
  submission,
  mode,
  submitterName,
  className,
}: SubmissionDetailProps) {
  const { db, verifySubmission, requestChanges, setSubmissionLock, clearSubmission } = useData();
  const { user } = useAuth();
  const toast = useToast();

  const [busyAction, setBusyAction] = useState<'verify' | 'lock' | 'clear' | 'apk' | null>(null);
  const [changesOpen, setChangesOpen] = useState(false);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [submittingNote, setSubmittingNote] = useState(false);
  const [copied, setCopied] = useState(false);

  const checksPassed = Object.values(submission.checks).filter(Boolean).length;
  const checksTotal = Object.keys(submission.checks).length;
  const reviewerName =
    submission.verifiedBy || submission.reviewedBy
      ? (db?.admins.find((admin) => admin.id === (submission.verifiedBy ?? submission.reviewedBy))
          ?.name ?? 'Organizer')
      : null;
  const owner = db?.students.find((student) => student.id === submissionOwnerId(submission));
  const submitterLabel = submitterName ?? owner?.name ?? 'Student';

  const handleCopySha = async () => {
    try {
      await navigator.clipboard.writeText(submission.commitSha);
      setCopied(true);
      toast.info('Commit SHA copied');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error('Couldn’t copy automatically', 'Select the SHA and copy it manually.');
    }
  };

  const handleVerify = async () => {
    if (!user || busyAction !== null) return;
    setBusyAction('verify');
    try {
      const result = await verifySubmission({
        submissionId: submission.id,
        actor: actorFromUser(user),
      });
      if (result.ok) {
        toast.success('Repository verified', `${submitterLabel}’s repository is now marked as verified.`);
      } else {
        toast.error('Could not verify', result.error);
      }
    } catch {
      toast.error('Could not verify', 'Check your connection and try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleLock = async () => {
    if (!user || busyAction !== null) return;
    setBusyAction('lock');
    const nextLocked = !submission.locked;
    try {
      const result = await setSubmissionLock({
        submissionId: submission.id,
        actor: actorFromUser(user),
        locked: nextLocked,
      });
      if (result.ok) {
        toast.success(
          nextLocked ? 'Submission locked' : 'Submission unlocked',
          nextLocked
            ? `${submitterLabel} can no longer change this repository link.`
            : `${submitterLabel} can update the repository link again.`,
        );
      } else {
        toast.error('Could not update the lock', result.error);
      }
    } catch {
      toast.error('Could not update the lock', 'Check your connection and try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearSubmission = async () => {
    if (!user || busyAction !== null) return;
    const confirmed = window.confirm(
      `Clear the submission for ${submitterLabel} (${submission.repoFullName})? The student will be able to submit again.`,
    );
    if (!confirmed) return;
    setBusyAction('clear');
    try {
      const result = await clearSubmission(submission.id, actorFromUser(user));
      if (result.ok) {
        toast.success('Submission cleared', `${submitterLabel} can submit a repository again.`);
      } else {
        toast.error('Could not clear submission', result.error);
      }
    } catch {
      toast.error('Could not clear submission', 'Something went wrong. Try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadApk = async () => {
    if (busyAction !== null) return;
    setBusyAction('apk');
    try {
      const proxy = (import.meta.env.VITE_GITHUB_PROXY_URL as string | undefined)?.replace(/\/+$/, '');
      const base = proxy || 'https://api.github.com';
      const branch = encodeURIComponent(submission.defaultBranch || 'main');
      const treeRes = await fetch(
        `${base}/repos/${submission.repoFullName}/git/trees/${branch}?recursive=1`,
      );
      const apks: Array<{ name: string; url: string }> = [];
      if (treeRes.ok) {
        const data = (await treeRes.json()) as {
          tree?: Array<{ type: string; path: string }>;
        };
        for (const item of data.tree ?? []) {
          if (item.type === 'blob' && item.path.toLowerCase().endsWith('.apk')) {
            apks.push({
              name: item.path.split('/').pop() || 'app.apk',
              url: `https://raw.githubusercontent.com/${submission.repoFullName}/${branch}/${item.path}`,
            });
          }
        }
      }
      if (apks.length === 0) {
        const relRes = await fetch(`${base}/repos/${submission.repoFullName}/releases/latest`);
        if (relRes.ok) {
          const rel = (await relRes.json()) as {
            assets?: Array<{ name: string; browser_download_url: string }>;
          };
          for (const asset of rel.assets ?? []) {
            if (asset.name.toLowerCase().endsWith('.apk')) {
              apks.push({ name: asset.name, url: asset.browser_download_url });
            }
          }
        }
      }
      if (apks.length === 0) {
        toast.info('No APK found', 'No .apk file was found in this repository or its latest release.');
        return;
      }
      window.open(apks[0].url, '_blank', 'noopener,noreferrer');
      toast.success('APK download started', apks[0].name);
    } catch {
      toast.error('Could not check repository', 'Check your connection and try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const openChanges = () => {
    setNote(submission.reviewNote ?? '');
    setNoteError(null);
    setChangesOpen(true);
  };

  const handleRequestChanges = async () => {
    if (!user || submittingNote) return;
    setSubmittingNote(true);
    try {
      const result = await requestChanges({
        submissionId: submission.id,
        actor: actorFromUser(user),
        note,
      });
      if (!result.ok) {
        setNoteError(result.error);
        return;
      }
      setChangesOpen(false);
      setNoteError(null);
      toast.success('Changes requested', `${submitterLabel} can update the link and key logs, then resubmit.`);
    } catch {
      setNoteError('Couldn’t send the request. Check your connection and try again.');
    } finally {
      setSubmittingNote(false);
    }
  };

  return (
    <div className={cn('submission-detail', className)}>
      <div className="submission-detail__top">
        <div className="repo-ident">
          <span className="repo-ident__icon" aria-hidden="true">
            <Github size={21} strokeWidth={1.8} />
          </span>
          <div className="repo-ident__copy">
            <div className="rt-eyebrow">Repository</div>
            <a
              className="repo-ident__name"
              href={submission.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{submission.repoFullName}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            {submission.description ? (
              <p className="repo-ident__desc">{submission.description}</p>
            ) : null}
            <div className="repo-ident__owner">
              <UserRound size={13} aria-hidden="true" />
              <span>
                {submitterLabel}
                {owner?.githubUsername ? ` · @${owner.githubUsername}` : ''}
              </span>
            </div>
          </div>
        </div>
        <div className="submission-detail__status">
          <StatusBadge status={submission.status} locked={submission.locked} />
        </div>
      </div>

      <div className="repo-link">
        <div className="repo-link__copy">
          <span className="repo-link__label">Repository link</span>
          <a
            className="repo-link__url"
            href={submission.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open this repository on GitHub in a new tab"
          >
            <Github size={15} aria-hidden="true" />
            <span>{submission.htmlUrl}</span>
          </a>
        </div>
        <a
          className="btn-rt btn-rt--ink btn-rt--sm repo-link__btn"
          href={submission.htmlUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open on GitHub
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>

      <div className="repo-stats" aria-label="Repository activity">
        <span className="repo-stat">
          <Code2 size={14} aria-hidden="true" />
          {submission.language ?? 'Language not detected'}
        </span>
        <span className="repo-stat">
          <Star size={14} aria-hidden="true" />
          {submission.stars} star{submission.stars === 1 ? '' : 's'}
        </span>
        <span className="repo-stat">
          <GitFork size={14} aria-hidden="true" />
          {submission.forks} fork{submission.forks === 1 ? '' : 's'}
        </span>
        <span className="repo-stat">
          <CircleDot size={14} aria-hidden="true" />
          {submission.openIssues} open issue{submission.openIssues === 1 ? '' : 's'}
        </span>
      </div>

      <dl className="meta-grid">
        <div className="meta-grid__item">
          <dt>
            <GitBranch size={14} aria-hidden="true" />
            Default branch
          </dt>
          <dd>
            <code className="rt-code">{submission.defaultBranch}</code>
          </dd>
        </div>
        <div className="meta-grid__item">
          <dt>
            <GitCommitHorizontal size={14} aria-hidden="true" />
            Latest commit
          </dt>
          <dd className="meta-grid__sha">
            <code className="rt-code">{shortSha(submission.commitSha)}</code>
            <button
              type="button"
              className="meta-copy"
              onClick={() => void handleCopySha()}
              aria-label="Copy full commit SHA"
              title={submission.commitSha}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>
          </dd>
        </div>
        <div className="meta-grid__item">
          <dt>
            <UserRound size={14} aria-hidden="true" />
            Commit author
          </dt>
          <dd>{submission.commitAuthor}</dd>
        </div>
        <div className="meta-grid__item">
          <dt>
            <Clock3 size={14} aria-hidden="true" />
            Committed
          </dt>
          <dd>{formatDateTime(submission.commitDate)}</dd>
        </div>
        <div className="meta-grid__item meta-grid__item--wide">
          <dt>
            <CheckCircle2 size={14} aria-hidden="true" />
            Latest commit message
          </dt>
          <dd className="meta-grid__message">{submission.commitMessage}</dd>
        </div>
      </dl>

      {mode === 'admin' && owner ? (
        <section className="submission-section logbook-card" aria-label="Log-book entry">
          <div className="submission-section__head">
            <h3 className="submission-section__title">Log-book entry</h3>
            <span className="mini-pill mini-pill--slate">
              {owner.serialNumber !== null ? `SL ${owner.serialNumber}` : 'Added after log book'} · Team{' '}
              {team.teamNumber}
            </span>
          </div>
          <dl className="meta-grid">
            <div className="meta-grid__item">
              <dt>Enrollment number</dt>
              <dd>
                <code className="rt-code">{owner.enrollmentNumber}</code>
              </dd>
            </div>
            <div className="meta-grid__item">
              <dt>Department</dt>
              <dd>{owner.department || '—'}</dd>
            </div>
            <div className="meta-grid__item">
              <dt>Chest number</dt>
              <dd>
                <code className="rt-code">{owner.chestNumber || '—'}</code>
              </dd>
            </div>
            <div className="meta-grid__item">
              <dt>Venue</dt>
              <dd>{team.venue || '—'}</dd>
            </div>
            <div className="meta-grid__item">
              <dt>Certificate required</dt>
              <dd>{formatYesNo(owner.certificateRequired)}</dd>
            </div>
            <div className="meta-grid__item">
              <dt>Paid</dt>
              <dd>{formatYesNo(owner.paid)}</dd>
            </div>
            <div className="meta-grid__item meta-grid__item--wide">
              <dt>App</dt>
              <dd className="meta-grid__message">
                {owner.appTitle ? (
                  <>
                    <strong>{owner.appTitle}</strong>
                    {owner.appDescription ? ` — ${owner.appDescription}` : ''}
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}

      {submission.status === 'changes_requested' && submission.reviewNote ? (
        <div className="callout callout--changes" role="note">
          <MessageSquareWarning size={18} aria-hidden="true" />
          <div>
            <div className="callout__title">What to fix</div>
            <p className="callout__text">{submission.reviewNote}</p>
            <div className="callout__meta">
              {reviewerName ?? 'Organizer'}
              {submission.reviewedAt ? ` · ${formatDateTime(submission.reviewedAt)}` : ''}
            </div>
          </div>
        </div>
      ) : null}

      <section className="submission-section" aria-label="GitHub validation">
        <div className="submission-section__head">
          <h3 className="submission-section__title">GitHub validation</h3>
          <span className="mini-pill mini-pill--green">
            {checksPassed} / {checksTotal} passed
          </span>
        </div>
        <SubmissionChecks checks={submission.checks} />
      </section>

      <section className="submission-section" aria-label="Key logs">
        <div className="submission-section__head">
          <h3 className="submission-section__title">
            Key logs
            {submission.keyLogs.length > 1 ? (
              <span className="submission-section__count">{submission.keyLogs.length}</span>
            ) : null}
          </h3>
          <span
            className={cn(
              'mini-pill',
              submission.keyLogs.length > 0 ? 'mini-pill--green' : 'mini-pill--slate',
            )}
            title={submission.keyLogs.map((log) => log.name).join(', ') || undefined}
          >
            {submission.keyLogs.length === 0
              ? 'Not attached'
              : submission.keyLogs.length === 1
                ? submission.keyLogs[0].name
                : `${submission.keyLogs.length} files`}
          </span>
        </div>
        <KeyLogViewer logs={submission.keyLogs} />
      </section>

      <section className="submission-section" aria-label="Review trail">
        <div className="submission-section__head">
          <h3 className="submission-section__title">Review trail</h3>
        </div>
        <ol className="review-trail">
          <li className="review-trail__row review-trail__row--done">
            <span className="review-trail__marker" aria-hidden="true">
              <Check size={12} strokeWidth={2.8} />
            </span>
            <div>
              <div className="review-trail__label">Repository submitted</div>
              <div className="review-trail__meta">
                {formatDateTime(submission.submittedAt)} · {submitterLabel}
              </div>
            </div>
          </li>
          {submission.status === 'verified' ? (
            <li className="review-trail__row review-trail__row--done">
              <span className="review-trail__marker" aria-hidden="true">
                <Check size={12} strokeWidth={2.8} />
              </span>
              <div>
                <div className="review-trail__label">Verified by organizer</div>
                <div className="review-trail__meta">
                  {formatDateTime(submission.verifiedAt ?? submission.reviewedAt ?? submission.updatedAt)} ·{' '}
                  {reviewerName ?? 'Organizer'}
                </div>
              </div>
            </li>
          ) : null}
          {submission.status === 'changes_requested' ? (
            <>
              <li className="review-trail__row review-trail__row--changes">
                <span className="review-trail__marker" aria-hidden="true">
                  <MessageSquareWarning size={12} strokeWidth={2.4} />
                </span>
                <div>
                  <div className="review-trail__label">Changes requested</div>
                  <div className="review-trail__meta">
                    {formatDateTime(submission.reviewedAt ?? submission.updatedAt)} ·{' '}
                    {reviewerName ?? 'Organizer'}
                  </div>
                </div>
              </li>
              <li className="review-trail__row review-trail__row--waiting">
                <span className="review-trail__marker" aria-hidden="true" />
                <div>
                  <div className="review-trail__label">Waiting for {submitterLabel} to resubmit</div>
                  <div className="review-trail__meta">
                    {submission.locked
                      ? 'Unlock the submission so the student can update the link.'
                      : 'The student can replace the link and key logs from their dashboard.'}
                  </div>
                </div>
              </li>
            </>
          ) : null}
          {submission.status === 'pending' ? (
            <li className="review-trail__row review-trail__row--waiting">
              <span className="review-trail__marker" aria-hidden="true" />
              <div>
                <div className="review-trail__label">Organizer review</div>
                <div className="review-trail__meta">Waiting in the verification queue</div>
              </div>
            </li>
          ) : null}
        </ol>
      </section>

      {mode === 'admin' ? (
        <div className="submission-admin">
          {submission.locked ? (
            <div className="callout callout--locked" role="note">
              <Lock size={16} aria-hidden="true" />
              <p className="callout__text">
                This link is locked. {submitterLabel} can’t change it until you unlock it.
              </p>
            </div>
          ) : null}
          <div className="submission-actions">
            {submission.status !== 'verified' ? (
              <button
                type="button"
                className="btn-rt btn-rt--ink"
                onClick={() => void handleVerify()}
                disabled={busyAction !== null}
              >
                {busyAction === 'verify' ? (
                  <Loader2 size={16} className="spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={16} aria-hidden="true" />
                )}
                Verify repository
              </button>
            ) : null}
            <button
              type="button"
              className="btn-rt btn-rt--outline"
              onClick={openChanges}
              disabled={busyAction !== null}
            >
              <MessageSquareWarning size={16} aria-hidden="true" />
              {submission.status === 'verified' ? 'Reopen with changes' : 'Request changes'}
            </button>
            <button
              type="button"
              className={cn(
                'btn-rt',
                submission.locked ? 'btn-rt--outline' : 'btn-rt--ghost',
                'submission-actions__lock',
              )}
              onClick={() => void handleToggleLock()}
              disabled={busyAction !== null}
            >
              {busyAction === 'lock' ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : submission.locked ? (
                <LockOpen size={16} aria-hidden="true" />
              ) : (
                <Lock size={16} aria-hidden="true" />
              )}
              {submission.locked ? 'Unlock link' : 'Lock link'}
            </button>

            <button
              type="button"
              className="btn-rt btn-rt--outline"
              onClick={() => void handleDownloadApk()}
              disabled={busyAction !== null}
            >
              {busyAction === 'apk' ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <Download size={16} aria-hidden="true" />
              )}
              Download APK
            </button>

            <button
              type="button"
              className="btn-rt btn-rt--ghost"
              style={{ color: 'var(--rt-danger, #dc2626)' }}
              onClick={() => void handleClearSubmission()}
              disabled={busyAction !== null}
            >
              {busyAction === 'clear' ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <Trash2 size={16} aria-hidden="true" />
              )}
              Clear submission
            </button>
          </div>
        </div>
      ) : null}

      <Modal
        open={changesOpen}
        onClose={() => {
          if (!submittingNote) {
            setChangesOpen(false);
            setNoteError(null);
          }
        }}
        eyebrow={`${team.teamCode} · ${team.teamName}`}
        title="Request changes"
        description={`Tell ${submitterLabel} exactly what to fix. They’ll see this note on their dashboard and can resubmit the link and key logs.`}
        size="md"
        footer={
          <>
            <button
              type="button"
              className="btn-rt btn-rt--outline"
              onClick={() => {
                setChangesOpen(false);
                setNoteError(null);
              }}
              disabled={submittingNote}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-rt btn-rt--signal"
              onClick={() => void handleRequestChanges()}
              disabled={submittingNote}
            >
              {submittingNote ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <MessageSquareWarning size={16} aria-hidden="true" />
              )}
              Send request
            </button>
          </>
        }
      >
        <div className="form-field">
          <label htmlFor="review-note" className="form-label-rt">
            Note for the student
          </label>
          <textarea
            id="review-note"
            className={cn('form-control rt-textarea', noteError && 'is-invalid')}
            rows={5}
            maxLength={500}
            autoFocus
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              if (noteError) setNoteError(null);
            }}
            placeholder="e.g. Add setup steps to the README and push your latest commit."
            aria-describedby={noteError ? 'review-note-error' : 'review-note-help'}
          />
          <div className="form-field__foot">
            {noteError ? (
              <span id="review-note-error" className="form-field__error" role="alert">
                {noteError}
              </span>
            ) : (
              <span id="review-note-help" className="form-field__hint">
                Be specific and kind. The note is stored in the audit trail.
              </span>
            )}
            <span className="form-field__count">{note.length}/500</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
