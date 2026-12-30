import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Building2,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { formatDate } from '../../lib/utils';
import { useData } from '../../store/DataContext';
import { useToast } from '../../store/ToastContext';
import type { AdjudicatorAccount } from '../../types';

export function AdjudicatorsPage() {
  const { db, listAdjudicators, createAdjudicator, updateAdjudicator, removeAdjudicator } =
    useData();
  const toast = useToast();

  const [adjudicators, setAdjudicators] = useState<AdjudicatorAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdjudicatorAccount | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('adjudicator123');
  const [assignedVenue, setAssignedVenue] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const venues = useMemo(() => {
    if (!db) return [];
    const set = new Set<string>();
    for (const team of db.teams) {
      const v = team.venue.trim();
      if (v) set.add(v);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [db]);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await listAdjudicators();
    if (res.ok) {
      setAdjudicators(res.data);
    } else {
      toast.error('Could not load adjudicators', res.error);
    }
    setLoading(false);
  }, [listAdjudicators, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return adjudicators;
    return adjudicators.filter(
      (adj) =>
        adj.name.toLowerCase().includes(needle) ||
        adj.email.toLowerCase().includes(needle) ||
        adj.assignedVenue.toLowerCase().includes(needle),
    );
  }, [adjudicators, query]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setEmail('');
    setPassword('adjudicator123');
    setAssignedVenue(venues[0] ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (adj: AdjudicatorAccount) => {
    setEditing(adj);
    setName(adj.name);
    setEmail(adj.email);
    setPassword('');
    setAssignedVenue(adj.assignedVenue);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (editing) {
        const res = await updateAdjudicator({
          id: editing.id,
          name,
          email,
          assignedVenue,
        });
        if (!res.ok) {
          setFormError(res.error);
          return;
        }
        setAdjudicators((prev) =>
          prev.map((item) => (item.id === editing.id ? res.data : item)),
        );
        toast.success('Adjudicator updated', `${res.data.name} → ${res.data.assignedVenue}`);
      } else {
        const res = await createAdjudicator({
          name,
          email,
          password,
          assignedVenue,
        });
        if (!res.ok) {
          setFormError(res.error);
          return;
        }
        setAdjudicators((prev) => [...prev, res.data]);
        toast.success('Adjudicator added', `${res.data.name} assigned to ${res.data.assignedVenue}`);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (adj: AdjudicatorAccount) => {
    if (!window.confirm(`Remove adjudicator ${adj.name} (${adj.assignedVenue})?`)) return;
    setRemovingId(adj.id);
    try {
      const res = await removeAdjudicator(adj.id);
      if (res.ok) {
        setAdjudicators((prev) => prev.filter((item) => item.id !== adj.id));
        toast.success('Adjudicator removed', adj.name);
      } else {
        toast.error('Could not remove adjudicator', res.error);
      }
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Organizer · Adjudicators"
        title="Adjudicators"
        description="Assign room adjudicators. Each adjudicator can only view and evaluate teams in their allocated room."
        actions={
          <button type="button" className="btn-rt btn-rt--primary" onClick={openCreate}>
            <Plus size={16} aria-hidden="true" />
            Add adjudicator
          </button>
        }
      />

      <div className="card-rt" style={{ padding: '16px' }}>
        <div className="toolbar-rt" style={{ marginBottom: '16px' }}>
          <div className="search-field-rt" style={{ maxWidth: '340px', width: '100%' }}>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name, email, or room..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--rt-muted)' }}>
            <Loader2 size={20} className="spin" style={{ marginRight: '8px' }} />
            Loading adjudicators...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title={adjudicators.length === 0 ? 'No adjudicators yet' : 'No matching adjudicators'}
            description={
              adjudicators.length === 0
                ? 'Add an adjudicator and allocate them to a classroom or lab.'
                : 'Try a different search term.'
            }
            action={
              adjudicators.length === 0 ? (
                <button type="button" className="btn-rt btn-rt--primary" onClick={openCreate}>
                  <Plus size={16} aria-hidden="true" />
                  Add adjudicator
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="table-wrap-rt">
            <table className="table-rt">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Allocated Room</th>
                  <th>Added</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((adj) => (
                  <tr key={adj.id}>
                    <td style={{ fontWeight: 600 }}>{adj.name}</td>
                    <td>{adj.email}</td>
                    <td>
                      <span className="badge-rt badge-rt--neutral">
                        <Building2 size={13} aria-hidden="true" />
                        {adj.assignedVenue}
                      </span>
                    </td>
                    <td>{formatDate(adj.createdAt)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn-rt btn-rt--ghost btn-rt--sm"
                          onClick={() => openEdit(adj)}
                          title="Edit adjudicator"
                        >
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-rt btn-rt--ghost btn-rt--sm"
                          style={{ color: 'var(--rt-danger, #dc2626)' }}
                          onClick={() => void handleRemove(adj)}
                          disabled={removingId === adj.id}
                          title="Remove adjudicator"
                        >
                          {removingId === adj.id ? (
                            <Loader2 size={14} className="spin" aria-hidden="true" />
                          ) : (
                            <Trash2 size={14} aria-hidden="true" />
                          )}
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        eyebrow="Adjudicator account"
        title={editing ? 'Edit adjudicator' : 'Add adjudicator'}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="form-stack">
          <label className="field-rt">
            <span className="field-rt__label">Full name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dr. Priya Nair"
            />
          </label>

          <label className="field-rt">
            <span className="field-rt__label">Email address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. priya.nair@college.edu"
            />
          </label>

          {!editing && (
            <label className="field-rt">
              <span className="field-rt__label">Initial password</span>
              <input
                type="text"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </label>
          )}

          <label className="field-rt">
            <span className="field-rt__label">Allocated room / venue</span>
            {venues.length > 0 ? (
              <select
                required
                value={assignedVenue}
                onChange={(e) => setAssignedVenue(e.target.value)}
              >
                <option value="" disabled>
                  Select a room...
                </option>
                {venues.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={assignedVenue}
                onChange={(e) => setAssignedVenue(e.target.value)}
                placeholder="e.g. C101, Lab 2"
              />
            )}
          </label>

          {formError && (
            <p className="field-rt__error" role="alert">
              {formError}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
            <button
              type="button"
              className="btn-rt btn-rt--ghost"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="btn-rt btn-rt--primary" disabled={saving}>
              {saving && <Loader2 size={16} className="spin" aria-hidden="true" />}
              {editing ? 'Save changes' : 'Create adjudicator'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
