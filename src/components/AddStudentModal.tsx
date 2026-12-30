import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Info, Loader2, UserPlus } from 'lucide-react';
import { DEFAULT_STUDENT_PASSWORD, STUDENT_EMAIL_DOMAIN } from '../lib/constants';
import { actorFromUser } from '../lib/utils';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import type { Team, YesNo } from '../types';
import { Modal } from './Modal';

interface AddStudentModalProps {
  open: boolean;
  onClose: () => void;
  team: Team;
}

type FlagValue = '' | 'yes' | 'no';

function flagFromInput(value: FlagValue): YesNo {
  if (value === 'yes') return true;
  if (value === 'no') return false;
  return null;
}

export function AddStudentModal({ open, onClose, team }: AddStudentModalProps) {
  const { db, addStudent } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const [name, setName] = useState('');
  const [enrollment, setEnrollment] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [chest, setChest] = useState('');
  const [appTitle, setAppTitle] = useState('');
  const [appDescription, setAppDescription] = useState('');
  const [certificate, setCertificate] = useState<FlagValue>('');
  const [paid, setPaid] = useState<FlagValue>('');
  const [github, setGithub] = useState('');
  const [makeLeader, setMakeLeader] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setEnrollment('');
      setEmail('');
      setDepartment('');
      setChest('');
      setAppTitle('');
      setAppDescription('');
      setCertificate('');
      setPaid('');
      setGithub('');
      setMakeLeader(false);
      setError(null);
      setBusy(false);
    }
  }, [open]);

  if (!db) return null;

  const roster = db.students.filter((student) => student.teamId === team.id);
  const rosterCount = roster.length;
  const isFull = rosterCount >= db.settings.maxMembersPerTeam;
  const hasLeader = roster.some((student) => student.role === 'leader');
  const derivedEmail = enrollment.trim()
    ? `${enrollment.replace(/\s+/g, '').toLowerCase()}@${STUDENT_EMAIL_DOMAIN}`
    : '';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !user || isFull) return;
    setBusy(true);
    setError(null);
    const result = await addStudent({
      teamId: team.id,
      name,
      enrollmentNumber: enrollment,
      email,
      department,
      chestNumber: chest,
      appTitle,
      appDescription,
      certificateRequired: flagFromInput(certificate),
      paid: flagFromInput(paid),
      githubUsername: github,
      makeLeader: makeLeader || !hasLeader,
      actor: actorFromUser(user),
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast.success(
      `${result.data.name} added to ${team.teamCode}`,
      `SL ${result.data.serialNumber} · chest ${result.data.chestNumber} · default password ${DEFAULT_STUDENT_PASSWORD}. They sign in with ${result.data.enrollmentNumber} or ${result.data.email}.`,
    );
    onClose();
  };

  const clearError = () => {
    if (error) setError(null);
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      eyebrow={`${team.teamCode} · ${team.teamName}`}
      title="Register a student"
      description={`Add one student to this team. Roster ${rosterCount} of ${db.settings.maxMembersPerTeam}.`}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-rt btn-rt--outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="submit"
            form="add-student-form"
            className="btn-rt btn-rt--signal"
            disabled={busy || isFull}
          >
            {busy ? (
              <Loader2 size={16} className="spin" aria-hidden="true" />
            ) : (
              <UserPlus size={16} aria-hidden="true" />
            )}
            Add student
          </button>
        </>
      }
    >
      {isFull ? (
        <div className="callout callout--changes" role="note">
          <AlertCircle size={17} aria-hidden="true" />
          <p className="callout__text">
            This team’s roster is full ({db.settings.maxMembersPerTeam} of{' '}
            {db.settings.maxMembersPerTeam}). Remove a student before adding another.
          </p>
        </div>
      ) : null}

      <form id="add-student-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="form-grid">
          <div className="form-field form-grid__full">
            <label htmlFor="student-name" className="form-label-rt">
              Full name
            </label>
            <input
              id="student-name"
              type="text"
              className="form-control rt-input"
              placeholder="e.g. Ananya Iyer"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearError();
              }}
              maxLength={70}
              autoComplete="off"
              autoFocus
              disabled={busy || isFull}
            />
          </div>

          <div className="form-field">
            <label htmlFor="student-enrollment" className="form-label-rt">
              Enrollment number
            </label>
            <input
              id="student-enrollment"
              type="text"
              className="form-control rt-input rt-input--mono"
              placeholder="e.g. 2426K0301"
              value={enrollment}
              onChange={(event) => {
                setEnrollment(event.target.value);
                clearError();
              }}
              maxLength={20}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={busy || isFull}
            />
            <span className="form-field__hint">Unique. Used to sign in; stored in capitals.</span>
          </div>

          <div className="form-field">
            <label htmlFor="student-email" className="form-label-rt">
              Email address <em className="form-optional">optional</em>
            </label>
            <input
              id="student-email"
              type="email"
              className="form-control rt-input"
              placeholder={derivedEmail || 'name@campus.edu'}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearError();
              }}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={busy || isFull}
            />
            <span className="form-field__hint">
              {derivedEmail ? `Leave blank to use ${derivedEmail}.` : 'Leave blank to derive it from the enrollment number.'}
            </span>
          </div>

          <div className="form-field">
            <label htmlFor="student-department" className="form-label-rt">
              Department <em className="form-optional">optional</em>
            </label>
            <input
              id="student-department"
              type="text"
              className="form-control rt-input"
              placeholder="e.g. CS"
              value={department}
              onChange={(event) => {
                setDepartment(event.target.value);
                clearError();
              }}
              maxLength={60}
              autoComplete="off"
              disabled={busy || isFull}
            />
          </div>

          <div className="form-field">
            <label htmlFor="student-chest" className="form-label-rt">
              Chest number <em className="form-optional">optional</em>
            </label>
            <input
              id="student-chest"
              type="text"
              className="form-control rt-input rt-input--mono"
              placeholder="Auto"
              value={chest}
              onChange={(event) => {
                setChest(event.target.value);
                clearError();
              }}
              maxLength={16}
              autoComplete="off"
              spellCheck={false}
              disabled={busy || isFull}
            />
            <span className="form-field__hint">Leave blank for the next free number.</span>
          </div>

          <div className="form-field form-grid__full">
            <label htmlFor="student-app-title" className="form-label-rt">
              App title <em className="form-optional">optional</em>
            </label>
            <input
              id="student-app-title"
              type="text"
              className="form-control rt-input"
              placeholder="e.g. Utilitytrack"
              value={appTitle}
              onChange={(event) => {
                setAppTitle(event.target.value);
                clearError();
              }}
              maxLength={80}
              autoComplete="off"
              disabled={busy || isFull}
            />
          </div>

          <div className="form-field form-grid__full">
            <label htmlFor="student-app-description" className="form-label-rt">
              App description <em className="form-optional">optional</em>
            </label>
            <textarea
              id="student-app-description"
              className="form-control rt-input rt-textarea"
              rows={2}
              placeholder="One line about what the mobile app does."
              value={appDescription}
              onChange={(event) => {
                setAppDescription(event.target.value);
                clearError();
              }}
              maxLength={200}
              disabled={busy || isFull}
            />
          </div>

          <div className="form-field">
            <label htmlFor="student-certificate" className="form-label-rt">
              Certificate required <em className="form-optional">optional</em>
            </label>
            <select
              id="student-certificate"
              className="form-select rt-input"
              value={certificate}
              onChange={(event) => setCertificate(event.target.value as FlagValue)}
              disabled={busy || isFull}
            >
              <option value="">Not recorded</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="student-paid" className="form-label-rt">
              Paid <em className="form-optional">optional</em>
            </label>
            <select
              id="student-paid"
              className="form-select rt-input"
              value={paid}
              onChange={(event) => setPaid(event.target.value as FlagValue)}
              disabled={busy || isFull}
            >
              <option value="">Not recorded</option>
              <option value="yes">Paid</option>
              <option value="no">Not paid</option>
            </select>
          </div>

          <div className="form-field form-grid__full">
            <label htmlFor="student-github" className="form-label-rt">
              GitHub username <em className="form-optional">optional</em>
            </label>
            <div className="input-affix">
              <span aria-hidden="true">@</span>
              <input
                id="student-github"
                type="text"
                className="form-control rt-input"
                placeholder="Linked automatically on first submission"
                value={github}
                onChange={(event) => {
                  setGithub(event.target.value);
                  clearError();
                }}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={39}
                disabled={busy || isFull}
              />
            </div>
            <span className="form-field__hint">
              Leave blank if the student hasn’t shared it yet — the first repository submission links it.
            </span>
          </div>
        </div>

        {hasLeader ? (
          <label className="check-row" htmlFor="student-make-leader">
            <input
              id="student-make-leader"
              type="checkbox"
              className="form-check-input"
              checked={makeLeader}
              onChange={(event) => setMakeLeader(event.target.checked)}
              disabled={busy || isFull}
            />
            <span>
              <strong>Make this student the team leader</strong>
              <small>The current leader becomes a member. Every member still submits their own repository.</small>
            </span>
          </label>
        ) : (
          <div className="callout callout--info">
            <Info size={17} aria-hidden="true" />
            <p className="callout__text">
              The first student added to a team becomes its team leader.
            </p>
          </div>
        )}

        <div className="callout callout--subtle">
          <Info size={17} aria-hidden="true" />
          <p className="callout__text">
            New students receive the default password{' '}
            <code className="rt-code">{DEFAULT_STUDENT_PASSWORD}</code>. Share it with them after
            adding.
          </p>
        </div>

        {error ? (
          <div className="form-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
