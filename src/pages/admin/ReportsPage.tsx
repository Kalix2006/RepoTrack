import {
  Check,
  Download,
  FileSpreadsheet,
  GitPullRequest,
  GraduationCap,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { downloadCsv, getReports } from '../../lib/reports';
import { actorFromUser } from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';
import { useToast } from '../../store/ToastContext';

type ReportKey = 'submissions' | 'teams' | 'students';

const REPORT_CARDS: Array<{
  key: ReportKey;
  title: string;
  description: string;
  icon: typeof GitPullRequest;
  tone: string;
  fields: string[];
}> = [
  {
    key: 'submissions',
    title: 'Submissions report',
    description:
      'One row per student’s registered repository with owner, key logs (up to 4 files), review, verification and log-book details.',
    icon: GitPullRequest,
    tone: 'green',
    fields: [
      'Team ID, team number, venue, and student owner',
      'SL no., enrollment, department, chest no., and app title / description',
      'Certificate required and paid flags from the log book',
      'Repository URL, latest commit, status, lock flag, review note, key log files, count, latest upload, total size and verifier details',
    ],
  },
  {
    key: 'teams',
    title: 'Teams report',
    description:
      'Every team on the log book with venue, schedule, adjudication, leader, roster, rolled-up status and repositories.',
    icon: UsersRound,
    tone: 'tide',
    fields: [
      'Team ID, team number, name, venue, and creation date',
      'Start time, completion time, total duration, and team leader',
      'App runs properly, work log verified, team qualified, remarks, and signature',
      'Member count, full roster, repository counts and team status',
    ],
  },
  {
    key: 'students',
    title: 'Students report',
    description:
      'The complete participant directory from the master log book with team assignments, roles, app details and repositories.',
    icon: GraduationCap,
    tone: 'orange',
    fields: [
      'Team ID, team number, team name, and venue',
      'SL no., student name, enrollment number, email, and GitHub username',
      'Department, chest number, app title, and app description',
      'Certificate required, paid, team role, repository status, lock flag and key logs (names + count)',
    ],
  },
];

export function ReportsPage() {
  const { db, logAudit } = useData();
  const { user } = useAuth();
  const toast = useToast();

  if (!db || !user || user.kind !== 'admin') return null;

  const reports = getReports(db);
  const reportByKey = new Map(reports.map((report) => [report.key, report]));

  const handleDownload = (key: ReportKey) => {
    const report = reportByKey.get(key);
    if (!report) return;
    downloadCsv(report.filename, report.csv);
    const recordLabel: Record<ReportKey, string> = {
      submissions: 'submission',
      teams: 'team',
      students: 'student',
    };
    logAudit(
      actorFromUser(user),
      'report.exported',
      report.filename,
      `${report.count} ${recordLabel[key]} record${report.count === 1 ? '' : 's'} exported as CSV`,
    );
    toast.success('Report downloaded', `${report.filename} is in your downloads.`);
  };

  const recordCounts: Record<ReportKey, number> = {
    submissions: db.submissions.length,
    teams: db.teams.length,
    students: db.students.length,
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Reports & exports"
        title="Reports"
        description="Download the official log book as CSV: every participant with enrollment, chest number and app, every team with venue, schedule and adjudication, and every repository submission. Every export is logged in the audit trail."
      />

      <div className="row g-4">
        {REPORT_CARDS.map((card) => {
          const Icon = card.icon;
          const report = reportByKey.get(card.key);
          const count = recordCounts[card.key];
          return (
            <div key={card.key} className="col-lg-4">
              <article className={`rt-card report-card report-card--${card.tone} h-100`}>
                <div className="report-card__top">
                  <span className="report-card__icon" aria-hidden="true">
                    <Icon size={22} strokeWidth={1.9} />
                  </span>
                  <span className="count-pill">
                    {count} record{count === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="report-card__body">
                  <h2 className="report-card__title">{card.title}</h2>
                  <p className="report-card__desc">{card.description}</p>
                  <ul className="report-card__fields">
                    {card.fields.map((field) => (
                      <li key={field}>
                        <span className="report-card__check" aria-hidden="true">
                          <Check size={12} strokeWidth={2.6} />
                        </span>
                        {field}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="report-card__foot">
                  <button
                    type="button"
                    className="btn-rt btn-rt--ink report-card__btn"
                    onClick={() => handleDownload(card.key)}
                    aria-label={`Download ${card.title} as CSV`}
                  >
                    <Download size={16} aria-hidden="true" />
                    Download CSV
                  </button>
                  <span className="report-card__file">{report?.filename ?? 'CSV export'}</span>
                </div>
              </article>
            </div>
          );
        })}
      </div>

      <section className="rt-card export-note" aria-label="About exports">
        <div className="export-note__lead">
          <span className="export-note__icon" aria-hidden="true">
            <ShieldCheck size={22} strokeWidth={1.9} />
          </span>
          <div>
            <div className="rt-eyebrow">For the record book</div>
            <h2 className="export-note__title">Exports that are ready for the event file.</h2>
            <p className="export-note__desc">
              Save a copy before the event opens, once verification closes, and before any bulk
              changes. The workspace lives in this browser, so downloaded files are your durable
              record.
            </p>
          </div>
        </div>
        <ul className="export-note__points">
          <li>
            <FileSpreadsheet size={16} aria-hidden="true" />
            <span>
              <strong>UTF-8 CSV</strong>
              Opens cleanly in Excel, Google Sheets, or Numbers
            </span>
          </li>
          <li>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              <strong>Audit logged</strong>
              Each download records who exported what, and when
            </span>
          </li>
          <li>
            <GitPullRequest size={16} aria-hidden="true" />
            <span>
              <strong>Live data</strong>
              Files reflect the registry at the moment you click download
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}
