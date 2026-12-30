import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, MapPin, Search, Users } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { actorFromUser } from '../../lib/utils';
import { useAuth } from '../../store/AuthContext';
import { useData } from '../../store/DataContext';
import { useToast } from '../../store/ToastContext';
import type { Team, YesNo } from '../../types';

function flagLabel(value: YesNo): string {
  if (value === true) return 'YES';
  if (value === false) return 'NO';
  return 'Pending';
}

export function AdjudicatorOverview() {
  const { user } = useAuth();
  const { db, updateTeam } = useData();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [startTime, setStartTime] = useState('');
  const [completionTime, setCompletionTime] = useState('');
  const [totalDuration, setTotalDuration] = useState('');
  const [appRunsProperly, setAppRunsProperly] = useState<YesNo>(null);
  const [workLogVerified, setWorkLogVerified] = useState<YesNo>(null);
  const [teamQualified, setTeamQualified] = useState<YesNo>(null);
  const [remarks, setRemarks] = useState('');
  const [signature, setSignature] = useState('');

  const roomCode = user?.kind === 'adjudicator' ? user.roomCode : '';

  const roomTeams = useMemo(() => {
    if (!db || !roomCode) return [];
    return db.teams
      .filter((t) => t.venue === roomCode)
      .sort((a, b) => a.teamNumber - b.teamNumber);
  }, [db, roomCode]);

  const studentsByTeam = useMemo(() => {
    const map = new Map<string, typeof db extends null ? never : NonNullable<typeof db>['students']>();
    if (!db) return map;
    for (const s of db.students) {
      const list = map.get(s.teamId) ?? [];
      list.push(s);
      map.set(s.teamId, list);
    }
    return map;
  }, [db]);

  const filteredTeams = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roomTeams;
    return roomTeams.filter((team) => {
      if (team.teamName.toLowerCase().includes(q) || team.teamCode.toLowerCase().includes(q)) {
        return true;
      }
      const members = studentsByTeam.get(team.id) ?? [];
      return members.some(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.enrollmentNumber.toLowerCase().includes(q) ||
          m.chestNumber.toLowerCase().includes(q) ||
          m.appTitle.toLowerCase().includes(q),
      );
    });
  }, [query, roomTeams, studentsByTeam]);

  const roomStudentCount = useMemo(
    () => roomTeams.reduce((acc, t) => acc + (studentsByTeam.get(t.id)?.length ?? 0), 0),
    [roomTeams, studentsByTeam],
  );

  const qualifiedCount = useMemo(
    () => roomTeams.filter((t) => t.adjudication.teamQualified === true).length,
    [roomTeams],
  );

  const openEditor = (team: Team) => {
    setEditingTeamId(team.id);
    setStartTime(team.startTime);
    setCompletionTime(team.completionTime);
    setTotalDuration(team.totalDuration);
    setAppRunsProperly(team.adjudication.appRunsProperly);
    setWorkLogVerified(team.adjudication.workLogVerified);
    setTeamQualified(team.adjudication.teamQualified);
    setRemarks(team.adjudication.remarks);
    setSignature(team.adjudication.signature);
  };

  const handleSave = async (team: Team) => {
    if (!user) return;
    setSaving(true);
    const result = await updateTeam({
      teamId: team.id,
      teamName: team.teamName,
      venue: team.venue,
      startTime,
      completionTime,
      totalDuration,
      adjudication: {
        appRunsProperly,
        workLogVerified,
        teamQualified,
        remarks,
        signature,
      },
      actor: actorFromUser(user),
    });
    setSaving(false);
    if (!result.ok) {
      toast.error('Could not save adjudication', result.error);
      return;
    }
    toast.success(`${team.teamName} updated`);
    setEditingTeamId(null);
  };

  return (
    <div className="page-stack">
      <PageHeader
        title={`Room ${roomCode || 'Workspace'}`}
        description="Room-scoped adjudicator view. You can only view and adjudicate teams allocated to your assigned room."
      />

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <div className="card p-3 h-100">
            <div className="d-flex align-items-center gap-2 text-muted small">
              <MapPin size={16} />
              <span>Assigned Venue</span>
            </div>
            <div className="fs-4 fw-bold mt-1">{roomCode || '—'}</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card p-3 h-100">
            <div className="d-flex align-items-center gap-2 text-muted small">
              <Users size={16} />
              <span>Teams &amp; Students in Room</span>
            </div>
            <div className="fs-4 fw-bold mt-1">
              {roomTeams.length} teams · {roomStudentCount} students
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card p-3 h-100">
            <div className="d-flex align-items-center gap-2 text-muted small">
              <CheckCircle2 size={16} />
              <span>Qualified Teams</span>
            </div>
            <div className="fs-4 fw-bold mt-1">
              {qualifiedCount} / {roomTeams.length}
            </div>
          </div>
        </div>
      </div>

      <div className="card p-3 mb-3">
        <div className="input-group">
          <span className="input-group-text">
            <Search size={16} />
          </span>
          <input
            type="search"
            className="form-control"
            placeholder="Search by team number, student name, enrollment no., chest no., or app title…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="d-flex flex-column gap-3">
        {filteredTeams.map((team) => {
          const members = studentsByTeam.get(team.id) ?? [];
          const isEditing = editingTeamId === team.id;

          return (
            <div key={team.id} className="card p-3">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <div>
                  <h5 className="mb-0">
                    {team.teamName} <span className="text-muted fs-6">({team.venue})</span>
                  </h5>
                  <div className="small text-muted">
                    App Runs: <strong>{flagLabel(team.adjudication.appRunsProperly)}</strong> ·
                    Work Log: <strong>{flagLabel(team.adjudication.workLogVerified)}</strong> ·
                    Qualified: <strong>{flagLabel(team.adjudication.teamQualified)}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                  onClick={() => (isEditing ? setEditingTeamId(null) : openEditor(team))}
                >
                  <ClipboardCheck size={15} />
                  {isEditing ? 'Close' : 'Adjudicate'}
                </button>
              </div>

              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Chest</th>
                      <th>Participant</th>
                      <th>Enrollment</th>
                      <th>Dept</th>
                      <th>App Title &amp; Description</th>
                      <th>Cert / Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.id}>
                        <td className="font-monospace">{m.chestNumber}</td>
                        <td>{m.name}</td>
                        <td className="font-monospace">{m.enrollmentNumber}</td>
                        <td>{m.department}</td>
                        <td>
                          <div className="fw-semibold">{m.appTitle}</div>
                          <div className="small text-muted">{m.appDescription}</div>
                        </td>
                        <td className="small">
                          {m.certificateRequired === true ? 'Cert: YES' : m.certificateRequired === false ? 'Cert: NO' : 'Cert: —'}
                          {' · '}
                          {m.paid === true ? 'PAID' : m.paid === false ? 'NOT PAID' : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {isEditing && (
                <div className="border-top mt-3 pt-3">
                  <div className="row g-2">
                    <div className="col-md-4">
                      <label className="form-label small">Starting Time</label>
                      <input
                        className="form-control form-control-sm"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        placeholder="e.g. 09:00"
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">Completion Time</label>
                      <input
                        className="form-control form-control-sm"
                        value={completionTime}
                        onChange={(e) => setCompletionTime(e.target.value)}
                        placeholder="e.g. 21:00"
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">Total Duration</label>
                      <input
                        className="form-control form-control-sm"
                        value={totalDuration}
                        onChange={(e) => setTotalDuration(e.target.value)}
                        placeholder="e.g. 12h 00m"
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">App Runs Properly?</label>
                      <select
                        className="form-select form-select-sm"
                        value={appRunsProperly === null ? '' : String(appRunsProperly)}
                        onChange={(e) =>
                          setAppRunsProperly(e.target.value === '' ? null : e.target.value === 'true')
                        }
                      >
                        <option value="">Not recorded</option>
                        <option value="true">YES</option>
                        <option value="false">NO</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">Work Log Verified?</label>
                      <select
                        className="form-select form-select-sm"
                        value={workLogVerified === null ? '' : String(workLogVerified)}
                        onChange={(e) =>
                          setWorkLogVerified(e.target.value === '' ? null : e.target.value === 'true')
                        }
                      >
                        <option value="">Not recorded</option>
                        <option value="true">YES</option>
                        <option value="false">NO</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">Team Qualified?</label>
                      <select
                        className="form-select form-select-sm"
                        value={teamQualified === null ? '' : String(teamQualified)}
                        onChange={(e) =>
                          setTeamQualified(e.target.value === '' ? null : e.target.value === 'true')
                        }
                      >
                        <option value="">Not recorded</option>
                        <option value="true">YES</option>
                        <option value="false">NO</option>
                      </select>
                    </div>
                    <div className="col-md-8">
                      <label className="form-label small">Remarks</label>
                      <input
                        className="form-control form-control-sm"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Adjudicator / witness / time keeper remarks"
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">Signature</label>
                      <input
                        className="form-control form-control-sm"
                        value={signature}
                        onChange={(e) => setSignature(e.target.value)}
                        placeholder="Adjudicator name / initials"
                      />
                    </div>
                  </div>
                  <div className="mt-3 d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={saving}
                      onClick={() => void handleSave(team)}
                    >
                      {saving ? 'Saving…' : 'Save Adjudication'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
