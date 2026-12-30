import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  FileText,
  GitPullRequest,
  MapPin,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { Drawer } from '../../components/Drawer';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { SubmissionDetail } from '../../components/SubmissionDetail';
import { downloadCsv, getReports } from '../../lib/reports';
import {
  actorFromUser,
  cn,
  formatDate,
  formatDateTime,
  shortSha,
  sortTeams,
  submissionOwnerId,
  timeAgo,
} from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';
import { useToast } from '../../store/ToastContext';
import type { Student, SubmissionStatus } from '../../types';

type TabKey = 'all' | SubmissionStatus | 'locked';

const TAB_DEFS: Array<{ key: TabKey; label: string }> = [
  { key: 'all', label: 'All submissions' },
  { key: 'pending', label: 'In review' },
  { key: 'changes_requested', label: 'Changes requested' },
  { key: 'verified', label: 'Verified' },
  { key: 'locked', label: 'Locked' },
];

function isTabKey(value: string | null): value is TabKey {
  return value === 'all' || value === 'pending' || value === 'changes_requested' || value === 'verified' || value === 'locked';
}

export function SubmissionsPage() {
  const { db, logAudit } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<TabKey>(() => {
    const status = searchParams.get('status');
    return isTabKey(status) ? status : 'all';
  });

  const derived = useMemo(() => {
    if (!db) return null;
    const teams = sortTeams(db.teams);
    const teamsById = new Map(teams.map((team) => [team.id, team]));
    const studentsById = new Map(db.students.map((student) => [student.id, student]));
    const rows = [...db.submissions]
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .map((submission) => {
        const team = teamsById.get(submission.teamId);
        const owner: Student | undefined = studentsById.get(submissionOwnerId(submission));
        return {
          submission,
          team,
          owner,
          submitterName: owner?.name ?? 'Former student',
        };
      })
      .filter((row) => row.team);
    const counts: Record<TabKey, number> = {
      all: rows.length,
      pending: rows.filter((row) => row.submission.status === 'pending').length,
      changes_requested: rows.filter((row) => row.submission.status === 'changes_requested').length,
      verified: rows.filter((row) => row.submission.status === 'verified').length,
      locked: rows.filter((row) => row.submission.locked).length,
    };
    return { rows, counts, teamsById };
  }, [db]);

  const selectedSubmissionId = searchParams.get('submission');
  const legacyTeamCode = searchParams.get('team');
  const selectedRow = useMemo(() => {
    if (!derived) return null;
    if (selectedSubmissionId) {
      return derived.rows.find((row) => row.submission.id === selectedSubmissionId) ?? null;
    }
    if (legacyTeamCode) {
      return (
        derived.rows.find(
          (row) => row.team?.teamCode.toLowerCase() === legacyTeamCode.toLowerCase(),
        ) ?? null
      );
    }
    return null;
  }, [derived, selectedSubmissionId, legacyTeamCode]);

  const filteredRows = useMemo(() => {
    if (!derived) return [];
    const needle = query.trim().toLowerCase();
    return derived.rows.filter(({ submission, team, owner, submitterName }) => {
      const matchesTab =
        tab === 'all'
          ? true
          : tab === 'locked'
            ? submission.locked
            : submission.status === tab;
      if (!matchesTab) return false;
      if (!needle) return true;
      const haystack = [
        team?.teamCode ?? '',
        team?.teamName ?? '',
        team ? `team ${team.teamNumber}` : '',
        team?.venue ?? '',
        owner?.name ?? submitterName,
        owner?.email ?? '',
        owner?.enrollmentNumber ?? '',
        owner?.chestNumber ?? '',
        owner?.department ?? '',
        owner?.appTitle ?? '',
        owner?.appDescription ?? '',
        owner?.githubUsername ?? '',
        submission.repoFullName,
        submission.commitSha,
        submission.defaultBranch,
        submission.language ?? '',
        ...submission.keyLogs.map((log) => log.name),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [derived, tab, query]);

  if (!db || !user || user.kind !== 'admin' || !derived) return null;

  const { counts } = derived;
  const totalSubmissions = counts.all;
  const hasFilters = tab !== 'all' || query.trim().length > 0;

  const updateParam = (key: string, value: string | null) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  };

  const selectTab = (nextTab: TabKey) => {
    setTab(nextTab);
    updateParam('status', nextTab === 'all' ? null : nextTab);
  };

  const openDrawer = (submissionId: string) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('team');
        next.set('submission', submissionId);
        return next;
      },
      { replace: true },
    );
  };

  const closeDrawer = () => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('submission');
        next.delete('team');
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    setQuery('');
    setTab('all');
    updateParam('status', null);
  };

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
        eyebrow="Verification desk"
        title="Submissions"
        description="Review each participant’s public GitHub repository and key logs alongside their log-book entry (enrollment, chest number and app), then mark it verified, request changes, or lock the link."
        actions={
          <button type="button" className="btn-rt btn-rt--outline" onClick={handleExport}>
            <Download size={16} aria-hidden="true" />
            Export CSV
          </button>
        }
      />

      <div className="filter-tabs" role="group" aria-label="Filter submissions by status">
        {TAB_DEFS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={cn('filter-tab', tab === item.key && 'is-active')}
            onClick={() => selectTab(item.key)}
            aria-pressed={tab === item.key}
          >
            {item.label}
            <span className="filter-tab__count">{counts[item.key]}</span>
          </button>
        ))}
      </div>

      <section className="rt-card" aria-label="Submission list">
        <div className="list-toolbar">
          <div className="list-toolbar__search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              placeholder="Search team, venue, student, enrollment, app, repo, or SHA…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search submissions"
            />
            {query ? (
              <button
                type="button"
                className="list-toolbar__clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            ) : null}
          </div>
          <div className="list-toolbar__filters">
            <span className="list-toolbar__count">
              {filteredRows.length} of {totalSubmissions} submission
              {totalSubmissions === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="list-empty">
            <EmptyState
              icon={hasFilters ? SearchX : GitPullRequest}
              title={
                totalSubmissions === 0
                  ? 'No repositories submitted yet'
                  : hasFilters
                    ? 'No submissions match these filters'
                    : 'Nothing in this view'
              }
              description={
                totalSubmissions === 0
                  ? 'When students validate and submit their own GitHub links, they’ll arrive here for review.'
                  : 'Try another status, or clear the search to see every submission.'
              }
              action={
                hasFilters ? (
                  <button type="button" className="btn-rt btn-rt--outline" onClick={clearFilters}>
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table rt-table rt-table--submissions align-middle">
                <caption className="visually-hidden">
                  Student repositories with owner, latest commit, status, and review action
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Team</th>
                    <th scope="col">Student</th>
                    <th scope="col">Repository</th>
                    <th scope="col">Latest commit</th>
                    <th scope="col">Submitted</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="visually-hidden">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map(({ submission, team, owner, submitterName }) => {
                    if (!team) return null;
                    const isSelected = selectedRow?.submission.id === submission.id;
                    return (
                      <tr key={submission.id} className={cn(isSelected && 'is-selected')}>
                        <td>
                          <div className="team-cell">
                            <Avatar name={team.teamName} size="sm" />
                            <div>
                              <div className="team-cell__code">
                                {team.teamCode} · #{team.teamNumber}
                              </div>
                              <div className="team-cell__name">{team.teamName}</div>
                              <div className="team-cell__venue">
                                <MapPin size={11} aria-hidden="true" />
                                {team.venue || 'Venue not set'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="student-cell">
                            <div className="student-cell__name">{submitterName}</div>
                            <div className="student-cell__meta">
                              {owner?.enrollmentNumber ?? '—'}
                              {owner?.githubUsername ? ` · @${owner.githubUsername}` : ''}
                            </div>
                            {owner?.appTitle ? (
                              <div className="student-cell__app">{owner.appTitle}</div>
                            ) : null}
                          </div>
                        </td>
                        <td>
                          <div className="repo-cell">
                            <a
                              className="repo-cell__name repo-cell__link"
                              href={submission.htmlUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open this repository on GitHub in a new tab"
                            >
                              <span>{submission.repoFullName}</span>
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                            <span className="repo-cell__meta">
                              {submission.language ?? 'Unknown language'}
                              {submission.keyLogs.length > 0 ? (
                                <span
                                  className="repo-cell__tag"
                                  title={`Key logs: ${submission.keyLogs.map((log) => log.name).join(', ')}`}
                                >
                                  <FileText size={11} aria-hidden="true" />
                                  {submission.keyLogs.length === 1
                                    ? 'Key log'
                                    : `${submission.keyLogs.length} key logs`}
                                </span>
                              ) : null}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="commit-cell">
                            <code className="rt-code">{shortSha(submission.commitSha)}</code>
                            <span className="commit-cell__branch">{submission.defaultBranch}</span>
                          </div>
                        </td>
                        <td>
                          <time
                            dateTime={submission.submittedAt}
                            title={formatDateTime(submission.submittedAt)}
                            className="date-cell"
                          >
                            <span>{timeAgo(submission.submittedAt)}</span>
                            <small>{formatDate(submission.submittedAt)}</small>
                          </time>
                        </td>
                        <td>
                          <StatusBadge status={submission.status} locked={submission.locked} />
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn-rt btn-rt--outline btn-rt--sm"
                            onClick={() => openDrawer(submission.id)}
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="table-foot">
              <span>
                Showing {filteredRows.length} of {totalSubmissions} submission
                {totalSubmissions === 1 ? '' : 's'}
              </span>
              <span>{counts.pending} waiting for review</span>
            </div>
          </>
        )}
      </section>

      <Drawer
        open={Boolean(selectedRow)}
        onClose={closeDrawer}
        eyebrow={
          selectedRow?.team ? `${selectedRow.team.teamCode} · ${selectedRow.team.teamName}` : undefined
        }
        title="Submission review"
        subtitle={
          selectedRow ? (
            <span className="rt-drawer__repo">
              {selectedRow.submitterName} · {selectedRow.submission.repoFullName}
            </span>
          ) : undefined
        }
      >
        {selectedRow?.team ? (
          <SubmissionDetail
            team={selectedRow.team}
            submission={selectedRow.submission}
            mode="admin"
            submitterName={selectedRow.submitterName}
          />
        ) : null}
      </Drawer>
    </div>
  );
}
