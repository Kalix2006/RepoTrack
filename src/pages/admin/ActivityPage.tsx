import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileDown,
  GitPullRequest,
  ScrollText,
  Search,
  SearchX,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  auditGroup,
  auditMeta,
  cn,
  formatDateTime,
  ROLE_LABEL,
  timeAgo,
} from '../../lib/utils';
import { useData } from '../../store/DataContext';
import type { AuditLog } from '../../types';

type GroupKey = 'all' | 'team' | 'submission' | 'review' | 'access' | 'report';

const GROUP_TABS: Array<{ key: GroupKey; label: string }> = [
  { key: 'all', label: 'All events' },
  { key: 'team', label: 'Teams & students' },
  { key: 'submission', label: 'Submissions' },
  { key: 'review', label: 'Reviews' },
  { key: 'access', label: 'Access' },
  { key: 'report', label: 'Exports' },
];

const PAGE_SIZE = 12;

function GroupIcon({ log }: { log: AuditLog }) {
  switch (auditGroup(log)) {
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

export function ActivityPage() {
  const { db } = useData();
  const [group, setGroup] = useState<GroupKey>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const logs = useMemo(
    () =>
      db
        ? [...db.auditLogs].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
          )
        : [],
    [db],
  );

  const groupCounts = useMemo(() => {
    const counts: Record<GroupKey, number> = {
      all: logs.length,
      team: 0,
      submission: 0,
      review: 0,
      access: 0,
      report: 0,
    };
    for (const log of logs) {
      const key = auditGroup(log);
      if (key in counts) counts[key as GroupKey] += 1;
    }
    return counts;
  }, [logs]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (group !== 'all' && auditGroup(log) !== group) return false;
      if (!needle) return true;
      const haystack = [
        log.actorName,
        ROLE_LABEL[log.actorRole] ?? log.actorRole,
        auditMeta(log.action).label,
        log.target,
        log.detail ?? '',
        log.action,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [group, logs, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const hasFilters = group !== 'all' || query.trim().length > 0;

  const selectGroup = (next: GroupKey) => {
    setGroup(next);
    setPage(1);
  };

  const clearFilters = () => {
    setGroup('all');
    setQuery('');
    setPage(1);
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Audit trail"
        title="Activity log"
        description="Every sign-in, registration, submission, and review decision, recorded in order. Newest events appear first."
        actions={<span className="count-pill">{logs.length} events recorded</span>}
      />

      <div className="filter-tabs" role="group" aria-label="Filter activity by category">
        {GROUP_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={cn('filter-tab', group === tab.key && 'is-active')}
            onClick={() => selectGroup(tab.key)}
            aria-pressed={group === tab.key}
          >
            {tab.label}
            <span className="filter-tab__count">{groupCounts[tab.key]}</span>
          </button>
        ))}
      </div>

      <section className="rt-card" aria-label="Audit events">
        <div className="list-toolbar">
          <div className="list-toolbar__search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              placeholder="Search by person, action, team, or repository…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              aria-label="Search activity log"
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
            <span className="list-toolbar__count">
              {filtered.length} of {logs.length} event{logs.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="list-empty">
            <EmptyState
              icon={hasFilters ? SearchX : ScrollText}
              title={hasFilters ? 'No activity matches these filters' : 'No activity recorded yet'}
              description={
                hasFilters
                  ? 'Try a different category or a broader search. Every recorded event is still here.'
                  : 'Sign-ins, team changes, submissions, and reviews will appear here as they happen.'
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
              <table className="table rt-table rt-table--activity align-middle">
                <caption className="visually-hidden">Audit log events in reverse chronological order</caption>
                <thead>
                  <tr>
                    <th scope="col">When</th>
                    <th scope="col">Who</th>
                    <th scope="col">What happened</th>
                    <th scope="col">Target</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((log) => {
                    const meta = auditMeta(log.action);
                    const groupKey = auditGroup(log);
                    return (
                      <tr key={log.id}>
                        <td>
                          <time className="audit-when" dateTime={log.timestamp}>
                            <span>{formatDateTime(log.timestamp)}</span>
                            <small>{timeAgo(log.timestamp)}</small>
                          </time>
                        </td>
                        <td>
                          <div className="audit-who">
                            <Avatar name={log.actorName} size="xs" />
                            <div>
                              <div className="audit-who__name">{log.actorName}</div>
                              <div className="audit-who__role">
                                {ROLE_LABEL[log.actorRole] ?? log.actorRole}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="audit-what">
                            <span
                              className={`activity-item__icon activity-item__icon--${groupKey}`}
                              aria-hidden="true"
                            >
                              <GroupIcon log={log} />
                            </span>
                            <div>
                              <div className="audit-what__label">{meta.label}</div>
                              {log.detail ? (
                                <div className="audit-what__detail">{log.detail}</div>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="audit-target">{log.target}</span>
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
                {filtered.length} event{filtered.length === 1 ? '' : 's'}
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
    </div>
  );
}
