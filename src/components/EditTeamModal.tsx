import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ClipboardCheck, Loader2, Lock, Trash2 } from 'lucide-react';
import { actorFromUser } from '../lib/utils';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import type { Team, YesNo } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

interface EditTeamModalProps {
  open: boolean;
  onClose: () => void;
  team: Team;
  onDeleted: () => void;
}

type FlagValue = '' | 'yes' | 'no';

function toFlagValue(value: YesNo): FlagValue {
  if (value === true) return 'yes';
  if (value === false) return 'no';
  return '';
}

function fromFlagValue(value: FlagValue): YesNo {
  if (value === 'yes') return true;
  if (value === 'no') return false;
  return null;
}

export function EditTeamModal({ open, onClose, team, onDeleted }: EditTeamModalProps) {
  const { db, updateTeam, deleteTeam } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(team.teamName);
  const [venue, setVenue] = useState(team.venue);
  const [startTime, setStartTime] = useState(team.startTime);
  const [completionTime, setCompletionTime] = useState(team.completionTime);
  const [totalDuration, setTotalDuration] = useState(team.totalDuration);
  const [appRuns, setAppRuns] = useState<FlagValue>(toFlagValue(team.adjudication.appRunsProperly));
  const [workLog, setWorkLog] = useState<FlagValue>(toFlagValue(team.adjudication.workLogVerified));
  const [qualified, setQualified] = useState<FlagValue>(toFlagValue(team.adjudication.teamQualified));
  const [remarks, setRemarks] = useState(team.adjudication.remarks);
  const [signature, setSignature] = useState(team.adjudication.signature);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(team.teamName);
      setVenue(team.venue);
      setStartTime(team.startTime);
      setCompletionTime(team.completionTime);
      setTotalDuration(team.totalDuration);
      setAppRuns(toFlagValue(team.adjudication.appRunsProperly));
      setWorkLog(toFlagValue(team.adjudication.workLogVerified));
      setQualified(toFlagValue(team.adjudication.teamQualified));
      setRemarks(team.adjudication.remarks);
      setSignature(team.adjudication.signature);
      setError(null);
      setBusy(false);
      setConfirmOpen(false);
      setDeleteError(null);
    }
  }, [open, team]);

  if (!db) return null;

  const roster = db.students.filter((student) => student.teamId === team.id);
  const hasSubmission = db.submissions.some((submission) => submission.teamId === team.id);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !user) return;
    setBusy(true);
    setError(null);
    try {
      const result = await updateTeam({
        teamId: team.id,
        teamName: name,
        venue,
        startTime,
        completionTime,
        totalDuration,
        adjudication: {
          appRunsProperly: fromFlagValue(appRuns),
          workLogVerified: fromFlagValue(workLog),
          teamQualified: fromFlagValue(qualified),
          remarks,
          signature,
        },
        actor: actorFromUser(user),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(
        'Team details updated',
        `${team.teamCode} saved${result.data.venue ? ` · venue ${result.data.venue}` : ''}.`,
      );
      onClose();
    } catch {
      setError('Could not save the team. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    try {
      const result = await deleteTeam({ teamId: team.id, actor: actorFromUser(user) });
      if (!result.ok) {
        setDeleteError(result.error);
        setConfirmOpen(false);
        toast.error('Could not delete team', result.error);
        return;
      }
      setConfirmOpen(false);
      toast.success(`${team.teamCode} deleted`, `${team.teamName} and its ${roster.length} student record${roster.length === 1 ? '' : 's'} were removed.`);
      onDeleted();
    } catch {
      setConfirmOpen(false);
      setDeleteError('Could not delete the team. Check your connection and try again.');
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={() => {
          if (!busy) onClose();
        }}
        eyebrow={`Team ${team.teamNumber} · ${team.teamCode}`}
        title="Edit log-book record"
        description="Update the team name, venue and schedule, and record the adjudicator’s findings."
        size="lg"
        footer={
          <>
            <button type="button" className="btn-rt btn-rt--outline" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="edit-team-form" className="btn-rt btn-rt--ink" disabled={busy}>
              {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : null}
              Save changes
            </button>
          </>
        }
      >
        <form id="edit-team-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="edit-team-name" className="form-label-rt">
                Team name
              </label>
              <input
                id="edit-team-name"
                type="text"
                className={`form-control rt-input${error ? ' is-invalid' : ''}`}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (error) setError(null);
                }}
                maxLength={60}
                autoFocus
                autoComplete="off"
                disabled={busy}
                aria-describedby={error ? 'edit-team-error' : undefined}
              />
              {error ? (
                <span id="edit-team-error" className="form-field__error" role="alert">
                  {error}
                </span>
              ) : null}
            </div>

            <div className="form-field">
              <label htmlFor="edit-team-venue" className="form-label-rt">
                Venue (lab / room)
              </label>
              <input
                id="edit-team-venue"
                type="text"
                className="form-control rt-input"
                placeholder="e.g. CG115 or CG111/(Lab 1)"
                value={venue}
                onChange={(event) => setVenue(event.target.value)}
                maxLength={60}
                autoComplete="off"
                disabled={busy}
              />
              <span className="form-field__hint">Printed on the log book exactly as written here.</span>
            </div>

            <div className="form-field">
              <label htmlFor="edit-team-start" className="form-label-rt">
                Start time
              </label>
              <input
                id="edit-team-start"
                type="text"
                className="form-control rt-input rt-input--mono"
                placeholder="e.g. 09:00"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                maxLength={20}
                autoComplete="off"
                disabled={busy}
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-team-completion" className="form-label-rt">
                Completion time
              </label>
              <input
                id="edit-team-completion"
                type="text"
                className="form-control rt-input rt-input--mono"
                placeholder="e.g. 21:00"
                value={completionTime}
                onChange={(event) => setCompletionTime(event.target.value)}
                maxLength={20}
                autoComplete="off"
                disabled={busy}
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-team-duration" className="form-label-rt">
                Total duration
              </label>
              <input
                id="edit-team-duration"
                type="text"
                className="form-control rt-input rt-input--mono"
                placeholder="e.g. 12h 00m"
                value={totalDuration}
                onChange={(event) => setTotalDuration(event.target.value)}
                maxLength={30}
                autoComplete="off"
                disabled={busy}
              />
            </div>
          </div>

          <div className="form-section-head">
            <span className="form-section-head__icon" aria-hidden="true">
              <ClipboardCheck size={16} />
            </span>
            <div>
              <h3 className="form-section-head__title">Adjudication</h3>
              <p className="form-section-head__text">
                Findings recorded by the adjudicator, witness and time keeper after the attempt.
                Leave a field on “Not recorded” until it is decided.
              </p>
            </div>
          </div>

          <div className="form-grid form-grid--three">
            <div className="form-field">
              <label htmlFor="edit-team-app-runs" className="form-label-rt">
                App runs properly
              </label>
              <select
                id="edit-team-app-runs"
                className="form-select rt-input"
                value={appRuns}
                onChange={(event) => setAppRuns(event.target.value as FlagValue)}
                disabled={busy}
              >
                <option value="">Not recorded</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="edit-team-worklog" className="form-label-rt">
                Work log verified
              </label>
              <select
                id="edit-team-worklog"
                className="form-select rt-input"
                value={workLog}
                onChange={(event) => setWorkLog(event.target.value as FlagValue)}
                disabled={busy}
              >
                <option value="">Not recorded</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="edit-team-qualified" className="form-label-rt">
                Team qualified
              </label>
              <select
                id="edit-team-qualified"
                className="form-select rt-input"
                value={qualified}
                onChange={(event) => setQualified(event.target.value as FlagValue)}
                disabled={busy}
              >
                <option value="">Not recorded</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>

            <div className="form-field form-grid__full">
              <label htmlFor="edit-team-remarks" className="form-label-rt">
                Remarks of adjudicator / witness / time keeper
              </label>
              <textarea
                id="edit-team-remarks"
                className="form-control rt-input rt-textarea rt-textarea--short"
                rows={2}
                placeholder="Optional remarks for the log book"
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                maxLength={400}
                disabled={busy}
              />
            </div>

            <div className="form-field form-grid__full">
              <label htmlFor="edit-team-signature" className="form-label-rt">
                Signature
              </label>
              <input
                id="edit-team-signature"
                type="text"
                className="form-control rt-input"
                placeholder="Name or initials of the signing official"
                value={signature}
                onChange={(event) => setSignature(event.target.value)}
                maxLength={80}
                autoComplete="off"
                disabled={busy}
              />
            </div>
          </div>
        </form>

        <div className="danger-zone">
          <div className="danger-zone__copy">
            <div className="danger-zone__title">
              <Trash2 size={15} aria-hidden="true" />
              Delete this team
            </div>
            {hasSubmission ? (
              <p>
                <Lock size={13} aria-hidden="true" /> This team has a repository submission, so it
                can’t be deleted. Verification records are kept for the audit trail.
              </p>
            ) : (
              <p>
                Removes {team.teamCode}, its name, and {roster.length} student record
                {roster.length === 1 ? '' : 's'}. Audit history is kept. This can’t be undone.
              </p>
            )}
            {deleteError ? (
              <div className="form-error" role="alert">
                <AlertCircle size={15} aria-hidden="true" />
                <span>{deleteError}</span>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className="btn-rt btn-rt--danger-soft"
            onClick={() => setConfirmOpen(true)}
            disabled={hasSubmission || busy}
            title={hasSubmission ? 'Teams with submissions can’t be deleted' : 'Delete team'}
          >
            <Trash2 size={15} aria-hidden="true" />
            Delete team
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        eyebrow={`${team.teamCode} · ${team.teamName}`}
        title="Delete this team?"
        confirmLabel="Delete team"
        tone="danger"
      >
        <p>
          <strong>{team.teamName}</strong> and its {roster.length} student record
          {roster.length === 1 ? '' : 's'} will be removed from the registry. Audit history stays
          intact. This can’t be undone.
        </p>
      </ConfirmDialog>
    </>
  );
}
