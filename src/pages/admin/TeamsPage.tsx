import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  MapPin,
  Plus,
  Search,
  SearchX,
  UsersRound,
  X,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { CreateTeamModal } from '../../components/CreateTeamModal';
import { EmptyState } from '../../components/EmptyState';
import { ImportTeamsModal } from '../../components/ImportTeamsModal';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { downloadCsv, getReports } from '../../lib/reports';
import {
  actorFromUser,
  sortRoster,
  sortTeams,
  submissionOwnerId,
  summarizeTeamSubmissions,
} from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';
import { useToast } from '../../store/ToastContext';
import type { DisplayStatus } from '../../types';

type StatusFilter = 'all' | DisplayStatus | 'locked';
type VenueFilter = 'all' | '__none__' | string;

const PAGE_SIZE = 25;

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'verified', label: 'Verified' },
  { value: 'pending', label: 'In review' },
  { value: 'changes_requested', label: 'Changes requested' },
  { value: 'not_submitted', label: 'Awaiting repo' },
  { value: 'locked', label: 'Locked' },
];

export function TeamsPage() {
  const { db, logAudit } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(() => searchParams.get('new') === '1');
  const [importOpen, setImportOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [venueFilter, setVenueFilter] = useState<VenueFilter>('all');
  const [page, setPage] = useState(1);

  const venues = useMemo(() => {
    if (!db) return [] as string[];
    return [...new Set(db.teams.map((team) => team.venue).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
  }, [db]);

  const rows = useMemo(() => {
    if (!db) return [];
    const rosterByTeam = new Map<string, typeof db.students>();
    for (const student of db.students) {
      const list = rosterByTeam.get(student.teamId) ?? [];
      list.push(student);
      rosterByTeam.set(student.teamId, list);
    }
    return sortTeams(db.teams).map((team) => {
      const roster = sortRoster(rosterByTeam.get(team.id) ?? []);
      const summary = summarizeTeamSubmissions(team.id, db.submissions, db.students);
      return {
        team,
        roster,
        leader: roster.find((student) => student.role === 'leader'),
        summary,
      };
    });
  }, [db]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter === 'locked') {
        if (!row.summary.locked) return false;
      } else if (statusFilter !== 'all' && row.summary.status !== statusFilter) {
        return false;
      }
      if (venueFilter === '__none__') {
        if (row.team.venue) return false;
      } else if (venueFilter !== 'all' && row.team.venue !== venueFilter) {
        return false;
      }
      if (!needle) return true;
      const haystack = [
        row.team.teamCode,
        row.team.teamName,
        `team ${row.team.teamNumber}`,
        row.team.venue,
        ...row.roster.map(
          (student) =>
            `${student.name} ${student.email} ${student.enrollmentNumber} chest ${student.chestNumber} ${student.department} ${student.appTitle} ${student.appDescription} ${student.githubUsername}`,
        ),
        ...row.summary.submissions.map(
          (submission) =>
            `${submission.repoFullName} ${(submission.keyLogs ?? []).map((log) => log.name).join(' ')}`,
        ),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [rows, query, statusFilter, venueFilter]);

  if (!db || !user || user.kind !== 'admin') return null;

  const studentsById = new Map(db.students.map((student) => [student.id, student]));
  const ownerOf = (studentId: string) => studentsById.get(studentId);

  const atCapacity = db.teams.length >= db.settings.maxTeams;
  const hasFilters =
    query.trim().length > 0 || statusFilter !== 'all' || venueFilter !== 'all';
  const hasUnassignedVenue = rows.some((row) => !row.team.venue);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * PAGE_SIZE;
  const paged = filtered.slice(start, start + PAGE_SIZE);

  const closeCreate = () => {
    setCreateOpen(false);
    if (searchParams.has('new')) setSearchParams({}, { replace: true });
  };

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setVenueFilter('all');
    setPage(1);
  };

  const handleExport = () => {
    const report = getReports(db).find((item) => item.key === 'teams');
    if (!report) return;
    downloadCsv(report.filename, report.csv);
    logAudit(
      actorFromUser(user),
      'report.exported',
      report.filename,
      `${report.count} team records exported as CSV`,
    );
    toast.success('Teams exported', `${report.filename} is in your downloads.`);
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Official log book · Team registry"
        title="Teams"
        description={`${rows.length} teams and ${db.students.length.toLocaleString('en-IN')} participants from the master log book. Add or import teams, keep venue and app details accurate, and track every member’s own repository.`}
        actions={
          <>
            <button
              type="button"
              className="btn-rt btn-rt--outline"
              onClick={() => setImportOpen(true)}
              title="Upload one Excel sheet with multiple teams and their students"
            >
              <FileSpreadsheet size={16} aria-hidden="true" />
              Import Excel
            </button>
            <button type="button" className="btn-rt btn-rt--outline" onClick={handleExport}>
              <Download size={16} aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              className="btn-rt btn-rt--signal"
              onClick={() => setCreateOpen(true)}
              disabled={atCapacity}
              title={atCapacity ? 'All team slots are filled' : undefined}
            >
              <Plus size={17} aria-hidden="true" />
              Create team
            </button>
          </>
        }
      />

      <section className="rt-card" aria-label="Team list">
        <div className="list-toolbar">
          <div className="list-toolbar__search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              placeholder="Search team, venue, student, enrollment, chest, or app…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              aria-label="Search teams"
            />
            {query ? (
              <button
                type="button"
                className="list-toolbar__clear"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            ) : null}
          </div>
          <div className="list-toolbar__filters">
            <select
              className="form-select"
              value={venueFilter}
              onChange={(event) => {
                setVenueFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter teams by venue"
            >
              <option value="all">All venues ({venues.length})</option>
              {venues.map((venue) => (
                <option key={venue} value={venue}>
                  {venue}
                </option>
              ))}
              {hasUnassignedVenue ? <option value="__none__">Venue not set</option> : null}
            </select>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
              aria-label="Filter teams by status"
            >
              {STATUS_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
            <span className="list-toolbar__count">
              {filtered.length} of {rows.length} team{rows.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="list-empty">
            <EmptyState
              icon={hasFilters ? SearchX : UsersRound}
              title={hasFilters ? 'No teams match these filters' : 'No teams yet'}
              description={
                hasFilters
                  ? 'Try a different name, venue, enrollment number, chest number, app, or filter. Your teams are still here.'
                  : 'Create your first team, then register up to four students on its team page.'
              }
              action={
                hasFilters ? (
                  <button type="button" className="btn-rt btn-rt--outline" onClick={clearFilters}>
                    Clear filters
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-rt btn-rt--signal"
                    onClick={() => setCreateOpen(true)}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Create team
                  </button>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table rt-table rt-table--teams rt-table--teams-rich align-middle">
                <caption className="visually-hidden">
                  Log-book teams with venue, leader, roster, app titles, member repositories, and rolled-up submission status
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Team</th>
                    <th scope="col">Team leader</th>
                    <th scope="col">Roster &amp; apps</th>
                    <th scope="col">Repositories</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="visually-hidden">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map(({ team, roster, leader, summary }) => {
                    const appTitles = roster.map((student) => student.appTitle).filter(Boolean);
                    return (
                      <tr key={team.id}>
                        <td>
                          <Link to={`/admin/teams/${team.id}`} className="team-cell team-cell--link">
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
                          </Link>
                        </td>
                        <td>
                          {leader ? (
                            <div className="leader-cell">
                              <div className="leader-cell__name">{leader.name}</div>
                              <div className="leader-cell__email">
                                <code className="rt-code rt-code--plain">{leader.enrollmentNumber}</code>
                                {leader.chestNumber ? ` · chest ${leader.chestNumber}` : ''}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-rt">No leader yet</span>
                          )}
                        </td>
                        <td>
                          {roster.length > 0 ? (
                            <div className="roster-cell roster-cell--stacked">
                              <div className="roster-cell__top">
                                <div className="avatar-stack" aria-hidden="true">
                                  {roster.slice(0, 4).map((student) => (
                                    <Avatar key={student.id} name={student.name} size="xs" />
                                  ))}
                                </div>
                                <span className="roster-cell__count">
                                  {roster.length} / {db.settings.maxMembersPerTeam}
                                </span>
                              </div>
                              {appTitles.length > 0 ? (
                                <span
                                  className="roster-cell__apps"
                                  title={appTitles.join(' · ')}
                                >
                                  {appTitles.slice(0, 2).join(' · ')}
                                  {appTitles.length > 2 ? ` +${appTitles.length - 2}` : ''}
                                </span>
                              ) : (
                                <span className="roster-cell__apps roster-cell__apps--muted">
                                  No app titles yet
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-rt">0 / {db.settings.maxMembersPerTeam}</span>
                          )}
                        </td>
                        <td>
                          {summary.submitted > 0 ? (
                            <div className="repo-cell">
                              <span className="repo-cell__meta repo-cell__meta--count">
                                {summary.submitted} of {summary.totalMembers} repos
                              </span>
                              {summary.submissions.slice(0, 2).map((submission) => {
                                const owner = ownerOf(submissionOwnerId(submission));
                                return (
                                  <a
                                    key={submission.id}
                                    className="repo-cell__name repo-cell__name--mono repo-cell__link"
                                    href={submission.htmlUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={`Open ${submission.repoFullName}${owner ? ` by ${owner.name}` : ''} on GitHub`}
                                  >
                                    <span>{submission.repoFullName}</span>
                                    <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                );
                              })}
                              {summary.submissions.length > 2 ? (
                                <span className="repo-cell__meta">
                                  +{summary.submissions.length - 2} more in team record
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-muted-rt">Not submitted yet</span>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={summary.status} locked={summary.locked} />
                        </td>
                        <td className="text-end">
                          <Link
                            to={`/admin/teams/${team.id}`}
                            className="row-manage"
                            aria-label={`Manage ${team.teamCode} ${team.teamName}`}
                          >
                            Manage
                            <ArrowUpRight size={15} aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="table-foot table-foot--pager">
              <span>
                Showing {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of{' '}
                {filtered.length} team{filtered.length === 1 ? '' : 's'} · {rows.length} /{' '}
                {db.settings.maxTeams} registry slots used
              </span>
              <div className="pager">
                <button
                  type="button"
                  className="btn-rt btn-rt--outline btn-rt--sm"
                  onClick={() => setPage(Math.max(1, safePage - 1))}
                  disabled={safePage <= 1}
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  Previous
                </button>
                <span className="pager__label">
                  Page {safePage} of {pageCount}
                </span>
                <button
                  type="button"
                  className="btn-rt btn-rt--outline btn-rt--sm"
                  onClick={() => setPage(Math.min(pageCount, safePage + 1))}
                  disabled={safePage >= pageCount}
                >
                  Next
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <CreateTeamModal
        open={createOpen}
        onClose={closeCreate}
        onCreated={(team) => {
          setCreateOpen(false);
          navigate(`/admin/teams/${team.id}`, { state: { justCreated: true } });
        }}
      />

      <ImportTeamsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          // Clear search and filters so newly imported teams are visible.
          setQuery('');
          setStatusFilter('all');
          setVenueFilter('all');
          setPage(1);
        }}
      />
    </div>
  );
}
