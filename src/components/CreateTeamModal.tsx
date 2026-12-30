import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Hash, Loader2 } from 'lucide-react';
import { actorFromUser } from '../lib/utils';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import { useToast } from '../store/ToastContext';
import type { Team } from '../types';
import { Modal } from './Modal';

interface CreateTeamModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (team: Team) => void;
}

export function CreateTeamModal({ open, onClose, onCreated }: CreateTeamModalProps) {
  const { db, createTeam } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setVenue('');
      setError(null);
      setBusy(false);
    }
  }, [open]);

  if (!db) return null;

  const highest = db.teams.reduce((max, team) => {
    const digits = Number.parseInt(team.teamCode.replace(/\D/g, ''), 10);
    return Number.isFinite(digits) ? Math.max(max, digits) : max;
  }, 0);
  const nextCode = `TEAM-${String(highest + 1).padStart(3, '0')}`;
  const atCapacity = db.teams.length >= db.settings.maxTeams;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !user) return;
    setBusy(true);
    setError(null);
    try {
      const result = await createTeam({ teamName: name, venue, actor: actorFromUser(user) });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(
        `${result.data.teamCode} created`,
        `Team ${result.data.teamNumber} added at slot ${db.teams.length + 1}. Add the first student next — they’ll become the team leader.`,
      );
      onCreated(result.data);
    } catch {
      setError('Could not create the team. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      eyebrow="Team registry"
      title="Create a new team"
      description="RepoTrack assigns the next Team ID and log-book team number automatically. You’ll add up to four students on the team page."
      size="md"
      footer={
        <>
          <button type="button" className="btn-rt btn-rt--outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="submit"
            form="create-team-form"
            className="btn-rt btn-rt--signal"
            disabled={busy || atCapacity}
          >
            {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : null}
            Create team
            {!busy ? <ArrowRight size={16} aria-hidden="true" /> : null}
          </button>
        </>
      }
    >
      {atCapacity ? (
        <div className="callout callout--changes" role="note">
          <AlertCircle size={17} aria-hidden="true" />
          <p className="callout__text">
            All {db.settings.maxTeams} team slots are filled. Delete an empty team before creating
            another.
          </p>
        </div>
      ) : null}

      <form id="create-team-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="team-id-preview">
          <span className="team-id-preview__label">Assigned Team ID</span>
          <span className="team-id-preview__code">
            <Hash size={14} aria-hidden="true" />
            {nextCode}
          </span>
          <span className="team-id-preview__meta">
            Slot {db.teams.length + 1} of {db.settings.maxTeams}
          </span>
        </div>

        <div className="form-field">
          <label htmlFor="team-name" className="form-label-rt">
            Team name
          </label>
          <input
            id="team-name"
            type="text"
            className={`form-control rt-input${error ? ' is-invalid' : ''}`}
            placeholder="e.g. Midnight Compilers"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(null);
            }}
            maxLength={60}
            autoFocus
            autoComplete="off"
            disabled={busy || atCapacity}
            aria-describedby={error ? 'team-name-error' : 'team-name-help'}
          />
          <div className="form-field__foot">
            {error ? (
              <span id="team-name-error" className="form-field__error" role="alert">
                {error}
              </span>
            ) : (
              <span id="team-name-help" className="form-field__hint">
                Pick something memorable. You can rename the team later.
              </span>
            )}
            <span className="form-field__count">{name.length}/60</span>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="team-venue" className="form-label-rt">
            Venue (lab / room) <em className="form-optional">optional</em>
          </label>
          <input
            id="team-venue"
            type="text"
            className="form-control rt-input"
            placeholder="e.g. CG115 or CG111/(Lab 1)"
            value={venue}
            onChange={(event) => setVenue(event.target.value)}
            maxLength={60}
            autoComplete="off"
            disabled={busy || atCapacity}
          />
          <span className="form-field__hint">Can be updated later from the team page.</span>
        </div>
      </form>
    </Modal>
  );
}
