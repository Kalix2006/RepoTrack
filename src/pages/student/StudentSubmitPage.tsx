import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileText,
  Link2,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';
import { Github } from '../../components/GithubIcon';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { KEY_LOG_MAX_BYTES, KEY_LOG_MAX_FILES } from '../../lib/constants';
import { parseGitHubRepoUrl } from '../../lib/github';
import { formatBytes, keyLogLineCount, readKeyLogFile } from '../../lib/keyLog';
import {
  actorFromUser,
  cn,
  firstName,
  formatDateTime,
  studentSubmission,
  submissionOwnerId,
} from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';
import { useToast } from '../../store/ToastContext';
import type { KeyLogFile, KeyLogMeta } from '../../types';

const SAMPLE_URL = 'https://github.com/octocat/Hello-World';

const PREP_CHECKS = [
  'The repository is public on GitHub.',
  'At least one commit is pushed to the default branch.',
  'The repo is your own project — every student registers their own.',
  'The URL points to the repository root, like github.com/owner/repo.',
  `Up to ${KEY_LOG_MAX_FILES} .log key logs are optional — attach build, server, or test output if you want the reviewer to see it.`,
];

const NEXT_STEPS = [
  {
    title: 'GitHub validation',
    text: 'RepoTrack reads your repo’s default branch and latest commit through the GitHub API.',
  },
  {
    title: 'Organizer review',
    text: 'Your link and key logs join the verification queue. An organizer checks the details.',
  },
  {
    title: 'Verified or changes requested',
    text: 'If something needs fixing, you’ll get a note and can resubmit the link with updated key logs.',
  },
];

function logMetaLine(log: KeyLogMeta, status: string): string {
  const parts = [formatBytes(log.size)];
  if (typeof log.content === 'string') {
    const lines = keyLogLineCount(log.content);
    parts.push(`${lines} line${lines === 1 ? '' : 's'}`);
  }
  if (log.uploadedAt && status !== 'new') {
    parts.push(`uploaded ${formatDateTime(log.uploadedAt)}`);
  }
  parts.push(status);
  return parts.join(' · ');
}

export function StudentSubmitPage() {
  const { db, submitRepository } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [url, setUrl] = useState(() => {
    if (!db || !user || user.kind !== 'student') return '';
    return studentSubmission(user.id, db.submissions)?.repositoryUrl ?? '';
  });
  const [keptIds, setKeptIds] = useState<string[]>(() => {
    if (!db || !user || user.kind !== 'student') return [];
    const current = studentSubmission(user.id, db.submissions);
    return (current?.keyLogs ?? []).map((log) => log.id);
  });
  const [newLogs, setNewLogs] = useState<KeyLogFile[]>([]);
  const [logError, setLogError] = useState<string | null>(null);
  const [logBusy, setLogBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const userId = user && user.kind === 'student' ? user.id : null;

  const preview = useMemo(() => {
    if (!db || !userId) return null;
    const parsed = parseGitHubRepoUrl(url);
    if (!parsed) return { parsed: null, duplicateLabel: null as string | null };
    const candidate = `${parsed.owner}/${parsed.repo}`.toLowerCase();
    const duplicate = db.submissions.find(
      (submission) =>
        submissionOwnerId(submission) !== userId &&
        submission.repoFullName.toLowerCase() === candidate,
    );
    if (!duplicate) return { parsed, duplicateLabel: null as string | null };
    const owner = db.students.find((student) => student.id === submissionOwnerId(duplicate));
    const team = db.teams.find((item) => item.id === duplicate.teamId);
    const duplicateLabel = owner
      ? `${owner.name} (${team?.teamCode ?? 'another team'})`
      : (team?.teamCode ?? 'another student');
    return { parsed, duplicateLabel };
  }, [db, url, userId]);

  if (!db || !user || user.kind !== 'student') return null;

  const student = db.students.find((item) => item.id === user.id);
  const team = student ? db.teams.find((item) => item.id === student.teamId) : undefined;
  if (!student || !team) return null;

  const existing = studentSubmission(student.id, db.submissions);
  const savedLogs = existing?.keyLogs ?? [];
  const activeCount = keptIds.length + newLogs.length;
  const atLogLimit = activeCount >= KEY_LOG_MAX_FILES;

  const backAction = (
    <Link to="/app" className="btn-rt btn-rt--ink">
      <ArrowLeft size={15} aria-hidden="true" />
      Back to submission desk
    </Link>
  );

  if (existing?.status === 'verified') {
    return (
      <div className="page-stack">
        <PageHeader
          eyebrow={`${team.teamCode} · Submission desk`}
          title="Submit a repository"
          description="Your repository is already verified and safely on the record."
        />
        <div className="rt-card not-found-card">
          <EmptyState
            icon={CheckCircle2}
            title="Already verified — nothing to update"
            description="An organizer has verified your repository. If something truly needs to change, ask an organizer to reopen the submission with changes."
            action={
              <div className="empty-actions">
                {backAction}
                <a
                  href={existing.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-rt btn-rt--outline"
                >
                  <ExternalLink size={15} aria-hidden="true" />
                  Open on GitHub
                </a>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  if (existing?.locked) {
    return (
      <div className="page-stack">
        <PageHeader
          eyebrow={`${team.teamCode} · Submission desk`}
          title="Submit a repository"
          description="Your current submission is locked by an organizer and can’t be replaced right now."
        />
        <div className="rt-card not-found-card">
          <EmptyState
            icon={Lock}
            title="This link is locked"
            description="You can’t replace your repository link or key logs while it’s locked. Ask an organizer to unlock it, then come back here to resubmit."
            action={backAction}
          />
        </div>
      </div>
    );
  }

  const busy = submitting;
  const hasTyped = url.trim().length > 0;
  const parsed = preview?.parsed ?? null;
  const duplicateLabel = preview?.duplicateLabel ?? null;

  const handleLogFiles = async (files: File[]) => {
    if (files.length === 0 || logBusy) return;
    setLogBusy(true);
    setLogError(null);

    const remaining = Math.max(0, KEY_LOG_MAX_FILES - activeCount);
    const accepted: KeyLogFile[] = [];
    const errors: string[] = [];

    for (let index = 0; index < files.length; index += 1) {
      if (index >= remaining) {
        errors.push(
          `You can attach up to ${KEY_LOG_MAX_FILES} key log files per submission. ${files.length - remaining} file${files.length - remaining === 1 ? ' was' : 's were'} not added.`,
        );
        break;
      }
      const result = await readKeyLogFile(files[index]);
      if (result.ok) {
        accepted.push(result.data);
      } else {
        errors.push(`${files[index].name}: ${result.error}`);
      }
    }

    if (accepted.length > 0) {
      setNewLogs((previous) => [...previous, ...accepted]);
    }
    if (errors.length > 0) {
      setLogError(errors.join(' '));
    }
    setLogBusy(false);
  };

  const handleInputChange = (files: FileList | null) => {
    const list = files ? Array.from(files) : [];
    if (fileInputRef.current) fileInputRef.current.value = '';
    void handleLogFiles(list);
  };

  const handleRemoveNewLog = (id: string) => {
    setNewLogs((previous) => previous.filter((log) => log.id !== id));
    setLogError(null);
  };

  const handleToggleSavedLog = (id: string) => {
    setLogError(null);
    if (keptIds.includes(id)) {
      setKeptIds((previous) => previous.filter((item) => item !== id));
      return;
    }
    if (keptIds.length + newLogs.length >= KEY_LOG_MAX_FILES) {
      setLogError(`You can attach up to ${KEY_LOG_MAX_FILES} key log files per submission.`);
      return;
    }
    setKeptIds((previous) => [...previous, id]);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || logBusy) return;
    setError(null);

    const checked = parseGitHubRepoUrl(url);
    if (!checked) {
      setError(
        'That doesn’t look like a GitHub repository link. Use the format https://github.com/owner/repository.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitRepository({
        studentId: student.id,
        rawUrl: url,
        keepLogIds: keptIds,
        newLogs,
        actor: actorFromUser(user),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const attached = result.data.keyLogs?.length ?? 0;
      toast.success(
        existing ? 'Repository link updated' : 'Repository registered',
        `${result.data.repoFullName} is ${existing ? 'back ' : ''}in the review queue${
          attached > 0 ? ` with ${attached} key log${attached === 1 ? '' : 's'}.` : '.'
        }`,
      );
      navigate('/app');
    } catch {
      setError('Couldn’t submit your repository. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const hasAnyLogs = savedLogs.length > 0 || newLogs.length > 0;

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={`Team ${team.teamNumber} · ${team.teamCode} · ${existing ? 'Update submission' : 'New submission'}`}
        title={existing ? 'Update your repository link' : 'Register your repository'}
        description={
          existing
            ? `Submitting a new link replaces the current one, resets the review, and re-runs every GitHub check. You can also add, remove, or replace key logs (up to ${KEY_LOG_MAX_FILES} files).`
            : student.appTitle
              ? `Paste the public GitHub repository for ${student.appTitle}. RepoTrack checks it with the GitHub API before it joins the review queue.${student.githubUsername ? '' : ' Your first submission also links your GitHub account to your log-book entry.'}`
              : 'Paste a public GitHub repository URL for your own project. RepoTrack checks it with the GitHub API before it joins the review queue.'
        }
      />

      <div className="row g-4 align-items-start">
        <div className="col-lg-7">
          <section className="rt-card submit-card" aria-labelledby="submit-form-title">
            <div className="rt-card__header">
              <div>
                <div className="rt-eyebrow">Repository link &amp; key logs</div>
                <h2 id="submit-form-title" className="rt-card__title">
                  {existing ? 'Replace the current link' : 'Tell us where your code lives'}
                </h2>
              </div>
            </div>
            <div className="rt-card__body rt-card__body--flush-top">
              {existing ? (
                <div className="current-link">
                  <div className="current-link__copy">
                    <div className="rt-eyebrow">Current link</div>
                    <div className="current-link__repo">{existing.repoFullName}</div>
                    <div className="current-link__note">
                      {existing.status === 'changes_requested'
                        ? 'Fixing the note below? Resubmitting resets the status to In review.'
                        : 'Resubmitting resets the status to In review and re-checks the latest commit.'}
                    </div>
                  </div>
                  <StatusBadge status={existing.status} />
                </div>
              ) : null}

              {existing?.status === 'changes_requested' && existing.reviewNote ? (
                <div className="callout callout--changes" role="note">
                  <AlertCircle size={18} aria-hidden="true" />
                  <div>
                    <div className="callout__title">What to fix before resubmitting</div>
                    <p className="callout__text">{existing.reviewNote}</p>
                  </div>
                </div>
              ) : null}

              <form className="submit-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
                <div className="form-field">
                  <label htmlFor="repo-url" className="form-label-rt">
                    GitHub repository URL
                  </label>
                  <div className="url-input">
                    <Github size={18} aria-hidden="true" />
                    <input
                      id="repo-url"
                      type="url"
                      className={`form-control rt-input${error ? ' is-invalid' : ''}`}
                      placeholder="https://github.com/your-username/your-repo"
                      value={url}
                      onChange={(event) => {
                        setUrl(event.target.value);
                        if (error) setError(null);
                      }}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      disabled={busy}
                      autoFocus
                      aria-invalid={error ? true : undefined}
                      aria-describedby="repo-url-help"
                    />
                  </div>

                  <div className="url-preview" aria-live="polite">
                    {!hasTyped ? (
                      <span className="url-preview__idle">
                        <Link2 size={14} aria-hidden="true" />
                        Paste the link to your repository root — not a file, branch, or pull request.
                      </span>
                    ) : parsed && duplicateLabel ? (
                      <span className="url-preview__warn">
                        <AlertCircle size={15} aria-hidden="true" />
                        This repository is already registered to {duplicateLabel}. Every student
                        needs their own repo.
                      </span>
                    ) : parsed ? (
                      <span className="url-preview__ok">
                        <CheckCircle2 size={15} aria-hidden="true" />
                        Looks like a GitHub repo: <code>{parsed.owner}/{parsed.repo}</code>
                      </span>
                    ) : (
                      <span className="url-preview__idle">
                        <AlertCircle size={14} aria-hidden="true" />
                        Waiting for a link shaped like <code>github.com/owner/repository</code>.
                      </span>
                    )}
                  </div>
                  <span id="repo-url-help" className="form-field__hint">
                    Public repositories only. Format: <code>https://github.com/owner/repository</code>.
                  </span>
                </div>

                <div className="sample-row">
                  <button
                    type="button"
                    className="sample-link"
                    onClick={() => {
                      setUrl(SAMPLE_URL);
                      setError(null);
                    }}
                    disabled={busy}
                  >
                    <Link2 size={14} aria-hidden="true" />
                    Use a sample public repo
                  </button>
                  <span className="sample-row__note">octocat/Hello-World · demo helper</span>
                </div>

                <div className="form-field">
                  <label htmlFor="key-log-input" className="form-label-rt">
                    Key log files{' '}
                    <span className="form-label-optional">
                      Optional · up to {KEY_LOG_MAX_FILES} .log files · {formatBytes(KEY_LOG_MAX_BYTES)} each
                    </span>
                  </label>
                  <input
                    ref={fileInputRef}
                    id="key-log-input"
                    type="file"
                    accept=".log,text/plain"
                    multiple
                    className="keylog-input"
                    onChange={(event) => handleInputChange(event.target.files)}
                    disabled={busy || logBusy || atLogLimit}
                    tabIndex={-1}
                  />

                  {!hasAnyLogs ? (
                    <div className="keylog-upload">
                      <span className="keylog-upload__icon" aria-hidden="true">
                        <Upload size={20} />
                      </span>
                      <div className="keylog-upload__copy">
                        <div className="keylog-upload__name">Attach your key logs</div>
                        <div className="keylog-upload__meta">
                          Plain-text .log files, up to {KEY_LOG_MAX_FILES} files of{' '}
                          {formatBytes(KEY_LOG_MAX_BYTES)} each. The reviewer sees them next to your
                          repository link.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-rt btn-rt--outline keylog-upload__btn"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={busy || logBusy}
                      >
                        {logBusy ? (
                          <Loader2 size={15} className="spin" aria-hidden="true" />
                        ) : (
                          <Upload size={15} aria-hidden="true" />
                        )}
                        {logBusy ? 'Reading…' : 'Choose .log files'}
                      </button>
                    </div>
                  ) : (
                    <>
                      <ul className="keylog-upload-list">
                        {savedLogs.map((log) => {
                          const kept = keptIds.includes(log.id);
                          return (
                            <li
                              key={log.id}
                              className={cn('keylog-item', !kept && 'keylog-item--removed')}
                            >
                              <span className="keylog-item__icon" aria-hidden="true">
                                <FileText size={18} />
                              </span>
                              <div className="keylog-item__copy">
                                <div className="keylog-item__name">{log.name}</div>
                                <div className="keylog-item__meta">
                                  {logMetaLine(log, kept ? 'saved' : 'will be removed')}
                                </div>
                              </div>
                              <span
                                className={cn(
                                  'log-tag',
                                  kept ? 'log-tag--saved' : 'log-tag--removed',
                                )}
                              >
                                {kept ? 'Saved' : 'Removed'}
                              </span>
                              <div className="keylog-item__actions">
                                <button
                                  type="button"
                                  className="btn-rt btn-rt--ghost btn-rt--sm"
                                  onClick={() => handleToggleSavedLog(log.id)}
                                  disabled={busy || logBusy}
                                  aria-label={
                                    kept ? `Remove ${log.name}` : `Keep ${log.name}`
                                  }
                                >
                                  {kept ? (
                                    <>
                                      <X size={14} aria-hidden="true" />
                                      Remove
                                    </>
                                  ) : (
                                    <>
                                      <RotateCcw size={14} aria-hidden="true" />
                                      Keep
                                    </>
                                  )}
                                </button>
                              </div>
                            </li>
                          );
                        })}
                        {newLogs.map((log) => (
                          <li key={log.id} className="keylog-item">
                            <span className="keylog-item__icon" aria-hidden="true">
                              <FileText size={18} />
                            </span>
                            <div className="keylog-item__copy">
                              <div className="keylog-item__name">{log.name}</div>
                              <div className="keylog-item__meta">{logMetaLine(log, 'new')}</div>
                            </div>
                            <span className="log-tag log-tag--new">New</span>
                            <div className="keylog-item__actions">
                              <button
                                type="button"
                                className="btn-rt btn-rt--ghost btn-rt--sm"
                                onClick={() => handleRemoveNewLog(log.id)}
                                disabled={busy || logBusy}
                                aria-label={`Remove ${log.name}`}
                              >
                                <X size={14} aria-hidden="true" />
                                Remove
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <div className="keylog-upload-more">
                        <button
                          type="button"
                          className="btn-rt btn-rt--outline btn-rt--sm"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={busy || logBusy || atLogLimit}
                        >
                          {logBusy ? (
                            <Loader2 size={14} className="spin" aria-hidden="true" />
                          ) : (
                            <Plus size={14} aria-hidden="true" />
                          )}
                          {logBusy ? 'Reading…' : 'Add more .log files'}
                        </button>
                        <span className="keylog-upload-more__note">
                          {atLogLimit
                            ? `${activeCount} of ${KEY_LOG_MAX_FILES} attached — remove one to add another.`
                            : `${activeCount} of ${KEY_LOG_MAX_FILES} attached · ${formatBytes(KEY_LOG_MAX_BYTES)} max each.`}
                        </span>
                      </div>
                    </>
                  )}

                  {logError ? (
                    <span className="form-field__error" role="alert">
                      {logError}
                    </span>
                  ) : null}
                  <span className="form-field__hint">
                    Optional. Paste the important lines from your build, server, or test run into
                    .log files — don’t include passwords, tokens, or other secrets. Saved logs stay
                    with your submission unless you remove them.
                  </span>
                </div>

                {error ? (
                  <div className="form-error form-error--lg" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                ) : null}

                {busy ? (
                  <div className="validation-panel" role="status" aria-live="polite">
                    <span className="validation-panel__spinner" aria-hidden="true">
                      <Loader2 size={20} className="spin" />
                    </span>
                    <div>
                      <div className="validation-panel__title">Checking with GitHub…</div>
                      <p className="validation-panel__text">
                        Confirming the repository is public and reading its default branch and
                        latest commit. Keep this tab open — this usually takes a second.
                      </p>
                      <div className="validation-panel__chips">
                        <span className="validation-chip validation-chip--done">
                          <CheckCircle2 size={13} aria-hidden="true" />
                          Link format checked
                        </span>
                        <span className="validation-chip">
                          <Clock3 size={13} aria-hidden="true" />
                          GitHub metadata
                        </span>
                        <span className="validation-chip">
                          <Clock3 size={13} aria-hidden="true" />
                          Duplicate scan
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="submit-actions">
                  <button
                    type="submit"
                    className="btn-rt btn-rt--signal btn-rt--lg"
                    disabled={busy || logBusy}
                  >
                    {busy ? (
                      <Loader2 size={17} className="spin" aria-hidden="true" />
                    ) : (
                      <ShieldCheck size={17} aria-hidden="true" />
                    )}
                    {busy
                      ? 'Validating with GitHub…'
                      : existing
                        ? 'Validate & resubmit repository'
                        : 'Validate & submit repository'}
                    {!busy ? <ArrowRight size={17} aria-hidden="true" /> : null}
                  </button>
                  <Link to="/app" className="btn-rt btn-rt--ghost">
                    Cancel
                  </Link>
                </div>
              </form>
            </div>
          </section>
        </div>

        <div className="col-lg-5">
          <div className="submit-side">
            <section className="rt-card" aria-labelledby="prep-title">
              <div className="rt-card__header">
                <div>
                  <div className="rt-eyebrow">Quick check</div>
                  <h2 id="prep-title" className="rt-card__title">
                    Before you submit
                  </h2>
                </div>
              </div>
              <div className="rt-card__body rt-card__body--flush-top">
                <ul className="prep-list">
                  {PREP_CHECKS.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="submit-privacy">
                  <ShieldCheck size={17} aria-hidden="true" />
                  <p>
                    RepoTrack never clones your repo, runs your code, or asks for your GitHub
                    password. It only reads public metadata through the GitHub REST API. Key logs
                    you attach (up to {KEY_LOG_MAX_FILES} files of {formatBytes(KEY_LOG_MAX_BYTES)}{' '}
                    each) are stored privately for you and the event organizers.
                  </p>
                </div>
              </div>
            </section>

            <section className="rt-card" aria-labelledby="next-title">
              <div className="rt-card__header">
                <div>
                  <div className="rt-eyebrow">After you click submit</div>
                  <h2 id="next-title" className="rt-card__title">
                    What happens next
                  </h2>
                </div>
              </div>
              <div className="rt-card__body rt-card__body--flush-top">
                <ol className="process-steps">
                  {NEXT_STEPS.map((step, index) => (
                    <li key={step.title} className="process-step">
                      <span className="process-step__num" aria-hidden="true">
                        {index + 1}
                      </span>
                      <div>
                        <div className="process-step__title">{step.title}</div>
                        <p className="process-step__text">{step.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="process-foot">
                  <UserRound size={14} aria-hidden="true" />
                  Submitting as {firstName(student.name)} · {team.teamCode} · {team.teamName}
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
