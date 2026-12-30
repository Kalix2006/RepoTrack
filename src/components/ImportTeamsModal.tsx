import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  AlertCircle,
  Check,
  Download,
  FileSpreadsheet,
  FileUp,
  Loader2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { downloadTeamImportTemplate, readTeamImportFile } from '../lib/excel';
import {
  planTeamImport,
  type PlannedImportRow,
  type RawImportRow,
} from '../lib/teamImport';
import { actorFromUser, cn } from '../lib/utils';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import { Modal } from './Modal';

interface ImportTeamsModalProps {
  open: boolean;
  onClose: () => void;
  onImported?: () => void;
}

type Stage = 'idle' | 'reading' | 'preview';

const PREVIEW_HEAD_LIMIT = 200;

export function ImportTeamsModal({ open, onClose, onImported }: ImportTeamsModalProps) {
  const { db, importTeams } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [stage, setStage] = useState<Stage>('idle');
  const [fileName, setFileName] = useState('');
  const [sheetName, setSheetName] = useState('');
  const [rawRows, setRawRows] = useState<RawImportRow[] | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [templateBusy, setTemplateBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStage('idle');
    setFileName('');
    setSheetName('');
    setRawRows(null);
    setFileError(null);
    setImportError(null);
    setDragging(false);
    setImporting(false);
    setTemplateBusy(false);
    if (inputRef.current) inputRef.current.value = '';
  }, [open]);

  const plan = useMemo(() => (db && rawRows ? planTeamImport(db, rawRows) : null), [db, rawRows]);

  if (!db) return null;

  const busyReading = stage === 'reading';

  const openPicker = () => {
    if (busyReading || importing) return;
    inputRef.current?.click();
  };

  const handleFile = async (file: File) => {
    setFileError(null);
    setImportError(null);
    setDragging(false);
    setFileName(file.name);
    setStage('reading');
    const result = await readTeamImportFile(file);
    if (!result.ok) {
      setStage('idle');
      setRawRows(null);
      setSheetName('');
      setFileError(result.error);
      return;
    }
    setSheetName(result.sheetName);
    setRawRows(result.rows);
    setStage('preview');
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void handleFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (busyReading || importing) return;
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleTemplate = async () => {
    if (templateBusy) return;
    setTemplateBusy(true);
    try {
      await downloadTeamImportTemplate();
      toast.success(
        'Template downloaded',
        'repotrack-team-import-template.xlsx is in your downloads.',
      );
    } catch {
      toast.error('Couldn’t create the template', 'Please try again in a moment.');
    } finally {
      setTemplateBusy(false);
    }
  };

  const handleClose = () => {
    if (importing) return;
    onClose();
  };

  const handleImport = async () => {
    if (!user || !rawRows || !plan || importing || plan.validRows === 0) return;
    setImporting(true);
    setImportError(null);
    const result = await importTeams({ rows: rawRows, actor: actorFromUser(user) });
    if (!result.ok) {
      setImporting(false);
      setImportError(result.error);
      return;
    }
    setImporting(false);
    const { teamsCreated, existingTeamsUpdated, studentsAdded, skippedRows } = result.data;
    const parts: string[] = [];
    if (teamsCreated > 0) {
      parts.push(`${teamsCreated} team${teamsCreated === 1 ? '' : 's'} created`);
    }
    if (existingTeamsUpdated > 0) {
      parts.push(
        `${existingTeamsUpdated} existing team${existingTeamsUpdated === 1 ? '' : 's'} updated`,
      );
    }
    parts.push(`${studentsAdded} student${studentsAdded === 1 ? '' : 's'} registered`);
    if (skippedRows > 0) {
      parts.push(`${skippedRows} row${skippedRows === 1 ? '' : 's'} skipped`);
    }
    toast.success('Excel import complete', parts.join(' · '));
    onImported?.();
    onClose();
  };

  let shownRows: PlannedImportRow[] = [];
  let hiddenRowCount = 0;
  if (plan) {
    if (plan.rows.length <= PREVIEW_HEAD_LIMIT) {
      shownRows = plan.rows;
    } else {
      const head = plan.rows.slice(0, PREVIEW_HEAD_LIMIT);
      const inHead = new Set(head.map((item) => item.row));
      const laterIssues = plan.rows.filter(
        (item) => !inHead.has(item.row) && item.issues.length > 0,
      );
      shownRows = [...head, ...laterIssues];
      hiddenRowCount = plan.rows.length - shownRows.length;
    }
  }

  const footer =
    stage === 'preview' && plan ? (
      <>
        <span className="import-foot-note">
          {plan.invalidRows > 0
            ? `${plan.invalidRows} invalid row${plan.invalidRows === 1 ? '' : 's'} will be skipped.`
            : 'Only valid rows are saved.'}
        </span>
        <button
          type="button"
          className="btn-rt btn-rt--outline"
          onClick={openPicker}
          disabled={importing}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Choose another file
        </button>
        <button
          type="button"
          className="btn-rt btn-rt--signal"
          onClick={() => void handleImport()}
          disabled={importing || plan.validRows === 0}
        >
          {importing ? (
            <Loader2 size={16} className="spin" aria-hidden="true" />
          ) : (
            <Upload size={16} aria-hidden="true" />
          )}
          {importing
            ? 'Importing…'
            : plan.validRows > 0
              ? `Import ${plan.validRows} student${plan.validRows === 1 ? '' : 's'}`
              : 'Nothing to import'}
        </button>
      </>
    ) : (
      <button type="button" className="btn-rt btn-rt--outline" onClick={handleClose} disabled={busyReading}>
        Cancel
      </button>
    );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      eyebrow="Team registry · Excel import"
      title="Import teams from Excel"
      description="Upload one sheet with teams, students and log-book details. Only Team Name and Student Name are required; sheets with the old five columns still work. Nothing is saved until you review the rows and confirm."
      size="xl"
      className="import-modal"
      footer={footer}
    >
      <input
        ref={inputRef}
        type="file"
        className="import-file-input"
        accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
        onChange={handleInputChange}
        tabIndex={-1}
        aria-hidden="true"
      />

      {stage === 'preview' && plan && rawRows ? (
        <>
          <div className="import-filebar">
            <span className="import-filebar__icon" aria-hidden="true">
              <FileSpreadsheet size={19} />
            </span>
            <div className="import-filebar__copy">
              <span className="import-filebar__name">{fileName}</span>
              <span className="import-filebar__meta">
                Sheet “{sheetName}” · {plan.totalRows} student row{plan.totalRows === 1 ? '' : 's'} read
              </span>
            </div>
            <button
              type="button"
              className="btn-rt btn-rt--ghost btn-rt--sm"
              onClick={openPicker}
              disabled={importing}
            >
              Change file
            </button>
          </div>

          <div className="import-summary" aria-label="Import summary">
            <div className="import-summary__cell">
              <span className="import-summary__label">New teams</span>
              <strong className="import-summary__value">{plan.newTeamCount}</strong>
              <span className="import-summary__foot">
                {plan.newTeams.length === 0
                  ? 'All teams already exist'
                  : plan.newTeams.length === 1
                    ? `Gets code ${plan.newTeams[0].code}`
                    : `Codes ${plan.newTeams[0].code} to ${plan.newTeams[plan.newTeams.length - 1].code}`}
              </span>
            </div>
            <div className="import-summary__cell">
              <span className="import-summary__label">Existing teams</span>
              <strong className="import-summary__value">{plan.existingTeamCount}</strong>
              <span className="import-summary__foot">
                {plan.existingTeamCount > 0 ? 'Receive new students' : 'None matched by name'}
              </span>
            </div>
            <div className="import-summary__cell import-summary__cell--good">
              <span className="import-summary__label">Students to add</span>
              <strong className="import-summary__value">{plan.validRows}</strong>
              <span className="import-summary__foot">Start with password student123</span>
            </div>
            <div
              className={cn(
                'import-summary__cell',
                plan.invalidRows > 0 && 'import-summary__cell--warn',
              )}
            >
              <span className="import-summary__label">Rows skipped</span>
              <strong className="import-summary__value">{plan.invalidRows}</strong>
              <span className="import-summary__foot">
                {plan.invalidRows > 0 ? 'Listed in the preview below' : 'No issues found'}
              </span>
            </div>
          </div>

          {importError ? (
            <div className="form-error form-error--lg" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{importError}</span>
            </div>
          ) : null}

          {plan.invalidRows > 0 ? (
            <div className="callout callout--changes" role="status">
              <AlertCircle size={17} aria-hidden="true" />
              <div>
                <div className="callout__title">
                  {plan.invalidRows} row{plan.invalidRows === 1 ? '' : 's'} will be skipped
                </div>
                <p className="callout__text">
                  {plan.validRows > 0
                    ? `Fix the highlighted rows in your sheet and upload again to include them, or import the ${plan.validRows} valid row${plan.validRows === 1 ? '' : 's'} now.`
                    : 'Correct the highlighted rows in your sheet and upload the updated file.'}
                </p>
              </div>
            </div>
          ) : null}

          <div className="import-table-wrap">
            <table className="table rt-table import-table">
              <caption className="visually-hidden">
                Uploaded student rows with the team they join, assigned role, and validation status
              </caption>
              <thead>
                <tr>
                  <th scope="col">Row</th>
                  <th scope="col">Team</th>
                  <th scope="col">Student</th>
                  <th scope="col">Enrollment</th>
                  <th scope="col">App</th>
                  <th scope="col">GitHub</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {shownRows.map((item) => {
                  const ok = item.issues.length === 0;
                  return (
                    <Fragment key={item.row.rowNumber}>
                      <tr className={cn(!ok && 'import-row--error')}>
                        <td className="import-table__rownum">{item.row.rowNumber}</td>
                        <td>
                          <div className="import-team">
                            <span className="import-team__name">{item.teamName || '—'}</span>
                            {item.teamKey && ok ? (
                              <span
                                className={cn('import-chip', item.teamIsNew && 'import-chip--new')}
                              >
                                {item.teamIsNew
                                  ? `New · ${item.teamCode ?? 'no slot'}`
                                  : `${item.teamCode ?? 'Existing'} · existing`}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td>{item.row.name.trim() || '—'}</td>
                        <td className="import-table__mono">
                          {item.enrollmentNumber || '—'}
                          {ok && item.chestNumber ? (
                            <span className="import-table__sub">chest {item.chestNumber}</span>
                          ) : null}
                        </td>
                        <td>
                          {item.appTitle ? (
                            <>
                              <span className="import-table__app">{item.appTitle}</span>
                              {item.department ? (
                                <span className="import-table__sub">{item.department}</span>
                              ) : null}
                            </>
                          ) : (
                            <span className="import-table__dash">—</span>
                          )}
                        </td>
                        <td className="import-table__mono">
                          {item.github ? `@${item.github}` : '—'}
                        </td>
                        <td>
                          {ok ? (
                            <span
                              className={cn(
                                'import-role',
                                item.effectiveRole === 'leader' && 'import-role--leader',
                              )}
                            >
                              {item.effectiveRole === 'leader' ? 'Leader' : 'Member'}
                              {item.roleIsAuto ? <em>auto</em> : null}
                            </span>
                          ) : (
                            <span className="import-table__dash">—</span>
                          )}
                        </td>
                        <td>
                          {ok ? (
                            <span className="import-state import-state--ok">
                              <Check size={12} strokeWidth={3} aria-hidden="true" />
                              Ready
                            </span>
                          ) : (
                            <span className="import-state import-state--skip">Skipped</span>
                          )}
                        </td>
                      </tr>
                      {!ok ? (
                        <tr className="import-row-issues">
                          <td colSpan={8}>
                            <ul
                              className="import-issues"
                              aria-label={`Why row ${item.row.rowNumber} will be skipped`}
                            >
                              {item.issues.map((issue) => (
                                <li key={issue}>{issue}</li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {hiddenRowCount > 0 ? (
            <p className="import-table-note">
              Showing the first {PREVIEW_HEAD_LIMIT} rows plus every row with issues ·{' '}
              {hiddenRowCount} more row{hiddenRowCount === 1 ? '' : 's'} not shown (valid rows are
              still imported)
            </p>
          ) : null}
        </>
      ) : (
        <>
          {fileError ? (
            <div className="form-error form-error--lg" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{fileError}</span>
            </div>
          ) : null}

          <div
            className={cn('import-drop', dragging && 'is-dragging', busyReading && 'is-busy')}
            onDragOver={(event) => {
              event.preventDefault();
              if (!busyReading && !importing) setDragging(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setDragging(false);
              }
            }}
            onDrop={handleDrop}
          >
            <span className="import-drop__icon" aria-hidden="true">
              {busyReading ? (
                <Loader2 size={26} className="spin" />
              ) : (
                <FileSpreadsheet size={26} />
              )}
            </span>
            <div className="import-drop__copy">
              <h3 className="import-drop__title">
                {busyReading ? 'Reading your sheet…' : 'Drop your Excel sheet here'}
              </h3>
              <p className="import-drop__hint">
                {busyReading
                  ? `Checking ${fileName} for teams and students.`
                  : 'or choose a file from your computer'}
              </p>
              <div className="import-drop__meta" aria-hidden={busyReading}>
                <span>.xlsx</span>
                <span>.xls</span>
                <span>.csv</span>
                <span>up to 5 MB</span>
              </div>
            </div>
            <button
              type="button"
              className="btn-rt btn-rt--ink import-drop__btn"
              onClick={openPicker}
              disabled={busyReading}
            >
              {busyReading ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <FileUp size={16} aria-hidden="true" />
              )}
              {busyReading ? 'Reading…' : 'Choose file'}
            </button>
          </div>

          <div className="import-template">
            <div className="import-template__copy">
              <span className="rt-eyebrow">Start from the template</span>
              <p className="import-template__title">Not sure how to lay out the sheet?</p>
              <p className="import-template__hint">
                The template has every column (most of them optional), a guide tab, and example
                rows you can copy.
              </p>
            </div>
            <button
              type="button"
              className="btn-rt btn-rt--outline"
              onClick={() => void handleTemplate()}
              disabled={templateBusy || busyReading}
            >
              {templateBusy ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <Download size={16} aria-hidden="true" />
              )}
              {templateBusy ? 'Preparing…' : 'Download template'}
            </button>
          </div>

          <ul className="import-rules">
            <li>
              <span className="import-rules__icon" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span>
                <strong>One row per student.</strong> Repeat the Team Name for every member of the
                same team.
              </span>
            </li>
            <li>
              <span className="import-rules__icon" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span>
                <strong>Enrollment or email identifies each student.</strong> Add an Enrollment
                Number or Email per row; the other is filled automatically. Department, chest
                number, app details, certificate, paid and GitHub columns are optional.
              </span>
            </li>
            <li>
              <span className="import-rules__icon" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span>
                <strong>New names create teams.</strong> Team names that already exist receive the
                students, up to four per team and 300 teams in total.
              </span>
            </li>
            <li>
              <span className="import-rules__icon" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span>
                <strong>Role is optional.</strong> Mark Leader or Member; if nobody is marked, the
                first student of a new team becomes its leader.
              </span>
            </li>
          </ul>
        </>
      )}
    </Modal>
  );
}
