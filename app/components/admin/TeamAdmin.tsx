'use client';

import { useEffect, useState } from 'react';
import { Plus, UserX, UserCheck, X } from 'lucide-react';
import { useConfirm } from './ConfirmDialog';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'employee';
  isActive: boolean;
}

interface AddEmployeeForm {
  name: string;
  email: string;
  password: string;
}

const initialForm: AddEmployeeForm = { name: '', email: '', password: '' };

export function TeamAdmin() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<AddEmployeeForm>(initialForm);
  const [formErrors, setFormErrors] = useState<Partial<AddEmployeeForm>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { confirm } = useConfirm();

  useEffect(() => {
    fetchTeam();
  }, []);

  async function fetchTeam() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/team');
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Failed to load team: ${res.status}`);
      }
      const { data } = await res.json();
      setMembers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  }

  function validateForm(): boolean {
    const errors: Partial<AddEmployeeForm> = {};

    if (!form.name.trim() || form.name.trim().length < 1 || form.name.trim().length > 100) {
      errors.name = 'Name must be between 1 and 100 characters';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    setActionError(null);
    setSuccessMsg(null);

    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Failed to add employee');
      }

      const { data } = await res.json();
      setMembers((prev) => [...prev, data]);
      setSuccessMsg(`Successfully added ${data.name} (${data.email})`);
      setForm(initialForm);
      setFormErrors({});
      setShowForm(false);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add employee');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeactivate(member: TeamMember) {
    const ok = await confirm({
      title: 'Deactivate Employee',
      message: `Are you sure you want to deactivate ${member.name}? They will lose access to the admin panel.`,
      confirmText: 'Deactivate',
      destructive: true,
    });
    if (!ok) return;

    setActionError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/admin/team/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'deactivate' }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Failed to deactivate employee');
      }

      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, isActive: false } : m))
      );
      setSuccessMsg(`${member.name} has been deactivated`);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to deactivate employee');
    }
  }

  async function handleReactivate(member: TeamMember) {
    setActionError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/admin/team/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reactivate' }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Failed to reactivate employee');
      }

      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, isActive: true } : m))
      );
      setSuccessMsg(`${member.name} has been reactivated`);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reactivate employee');
    }
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">Team management</span>
          <h1 className="mt-2 font-display text-display-sm text-forest">Owner and employee access</h1>
          <p className="mt-2 text-sm text-trail">Manage team members and their access levels</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} /> Add Employee
        </button>
      </div>

      {/* Success / Error Messages */}
      {successMsg && (
        <div className="mt-4 rounded-card border border-teal/20 bg-teal/5 px-4 py-3 text-sm text-teal">
          {successMsg}
        </div>
      )}
      {actionError && (
        <div className="mt-4 rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {actionError}
        </div>
      )}

      {/* Add Employee Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest/40 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-card bg-white p-6 shadow-xl">
            <button
              className="absolute right-4 top-4 text-trail hover:text-forest"
              onClick={() => { setShowForm(false); setFormErrors({}); setForm(initialForm); }}
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <h2 className="font-display text-lg text-forest">Add Employee</h2>
            <p className="mt-1 text-sm text-trail">Create a new employee account with temporary credentials.</p>
            <form onSubmit={handleAddEmployee} className="mt-5 space-y-4">
              <div>
                <label className="label" htmlFor="emp-name">Name</label>
                <input
                  id="emp-name"
                  className="field"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full name"
                  maxLength={100}
                />
                {formErrors.name && <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>}
              </div>
              <div>
                <label className="label" htmlFor="emp-email">Email</label>
                <input
                  id="emp-email"
                  className="field"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="employee@ecoexplores.com"
                />
                {formErrors.email && <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>}
              </div>
              <div>
                <label className="label" htmlFor="emp-password">Temporary Password</label>
                <input
                  id="emp-password"
                  className="field"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                />
                {formErrors.password && <p className="mt-1 text-xs text-red-600">{formErrors.password}</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="btn-primary flex-1"
                  disabled={submitting}
                >
                  {submitting ? 'Adding...' : 'Add Employee'}
                </button>
                <button
                  type="button"
                  className="rounded-btn border border-forest/20 px-4 py-2 text-sm text-forest hover:bg-mist"
                  onClick={() => { setShowForm(false); setFormErrors({}); setForm(initialForm); }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Team Members Table */}
      {loading ? (
        <div className="mt-8 text-center text-sm text-trail">Loading team members...</div>
      ) : error ? (
        <div className="mt-8 rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
          <button className="ml-3 underline" onClick={fetchTeam}>Retry</button>
        </div>
      ) : (
        <div className="card mt-8 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className="border-t border-forest/10">
                  <td className="p-4 font-bold text-forest">{member.name}</td>
                  <td className="p-4 text-trail">{member.email}</td>
                  <td className="p-4">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                      member.role === 'owner'
                        ? 'bg-gold/20 text-forest'
                        : 'bg-mist text-trail'
                    }`}>
                      {member.role === 'owner' ? 'Owner' : 'Employee'}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1.5 text-xs ${
                      member.isActive ? 'text-teal' : 'text-red-500'
                    }`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        member.isActive ? 'bg-teal' : 'bg-red-400'
                      }`} />
                      {member.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-4">
                    {member.role !== 'owner' && (
                      member.isActive ? (
                        <button
                          className="inline-flex items-center gap-1.5 rounded-btn border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                          onClick={() => handleDeactivate(member)}
                        >
                          <UserX size={14} /> Deactivate
                        </button>
                      ) : (
                        <button
                          className="inline-flex items-center gap-1.5 rounded-btn border border-teal/30 px-3 py-1.5 text-xs text-teal hover:bg-teal/5"
                          onClick={() => handleReactivate(member)}
                        >
                          <UserCheck size={14} /> Reactivate
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-sm text-trail">
                    No team members found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
