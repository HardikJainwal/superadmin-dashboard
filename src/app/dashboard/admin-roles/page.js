'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield, Users, Plus, Trash2, Edit3, Save, X, RefreshCw,
  ChevronDown, ChevronUp, AlertCircle, CheckCircle2, Loader2,
  Tag, ToggleLeft, ToggleRight, UserCheck, Key, Info
} from 'lucide-react';
import {
  listRoles, createAdminRole, updateAdminRole, deleteAdminRole,
  listAdminUsers, assignAdminUserRoles, toggleAdminUserActive
} from '@/lib/adminRolesService';

// ─── Toast ──────────────────────────────────────────────────────────────────
function Toast({ toast }) {
  if (!toast) return null;
  const isSuccess = toast.type === 'success';
  return (
    <div className={`fixed top-6 right-6 z-[999] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-medium animate-slideIn ${isSuccess ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
      }`}>
      {isSuccess ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
      {toast.text}
    </div>
  );
}

// ─── Scope Badge ─────────────────────────────────────────────────────────────
const BACKEND_META = {
  backendA: { label: 'Corporate',   cls: 'bg-violet-50  text-violet-700  border-violet-200'  },
  backendB: { label: 'Website',     cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  backendC: { label: 'School',      cls: 'bg-sky-50     text-sky-700     border-sky-200'     },
};

function ScopeBadge({ scope, onRemove }) {
  const prefix = Object.keys(BACKEND_META).find(k => scope.startsWith(k));
  const meta   = prefix ? BACKEND_META[prefix] : null;
  const cls    = meta ? meta.cls : 'bg-indigo-50 text-indigo-700 border-indigo-200';

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border ${cls}`}>
      {meta && (
        <span className="font-sans font-bold opacity-50 text-[10px] not-italic">[{meta.label}]</span>
      )}
      {scope}
      {onRemove && (
        <button onClick={() => onRemove(scope)} className="ml-1 hover:text-red-500 transition-colors">
          <X size={11} />
        </button>
      )}
    </span>
  );
}

// ─── Role Card ───────────────────────────────────────────────────────────────
function RoleCard({ role, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-violet-200">
              <Shield size={18} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-slate-800 text-sm truncate">{role.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{role.description || 'No description'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button onClick={() => onEdit(role)}
              className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
              <Edit3 size={15} />
            </button>
            <button onClick={() => onDelete(role._id || role.id)}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Scopes preview */}
        {role.scopes?.length > 0 && (
          <div className="mt-3">
            <button onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors">
              <Key size={12} />
              {role.scopes.length} scope{role.scopes.length !== 1 ? 's' : ''}
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {expanded && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {role.scopes.map(s => <ScopeBadge key={s} scope={s} />)}
              </div>
            )}
          </div>
        )}
        {!role.scopes?.length && (
          <div className="mt-3 text-xs text-slate-400 flex items-center gap-1">
            <Info size={11} /> No scopes defined
          </div>
        )}
      </div>

      <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 text-[10px] font-mono text-slate-400 truncate">
        ID: {role._id || role.id || '—'}
      </div>
    </div>
  );
}

// ─── Role Form Modal ──────────────────────────────────────────────────────────
function RoleFormModal({ role, onClose, onSave, loading }) {
  const isEdit = !!role;
  const [name, setName] = useState(role?.name || '');
  const [description, setDescription] = useState(role?.description || '');
  const [scopes, setScopes] = useState(role?.scopes || []);
  const [scopeInput, setScopeInput] = useState('');

  const addScope = () => {
    const trimmed = scopeInput.trim();
    if (trimmed && !scopes.includes(trimmed)) {
      setScopes(prev => [...prev, trimmed]);
    }
    setScopeInput('');
  };

  const removeScope = (s) => setScopes(prev => prev.filter(x => x !== s));

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addScope(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
              <Shield size={15} className="text-white" />
            </div>
            {isEdit ? 'Edit Role' : 'Create New Role'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <X size={18} className="text-slate-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Role Name *</label>
            <input value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. org-viewer"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-400 focus:border-transparent outline-none text-sm transition-all" />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)}
              placeholder="What can this role do?"
              rows={2}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-400 focus:border-transparent outline-none text-sm resize-none transition-all" />
          </div>

          {/* Scopes */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Scopes <span className="text-slate-400 font-normal">(press Enter or comma to add)</span>
            </label>

            {/* Backend Reference Legend */}
            <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <p className="text-xs font-bold text-amber-800 mb-2 flex items-center gap-1">
                <Info size={12} /> Backend API Reference
              </p>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold px-1.5 py-0.5 bg-violet-100 text-violet-700 rounded">backendA</span>
                  <span className="text-slate-600">→ <span className="font-semibold">Corporate</span> — orgs, employees, onboarding</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded">backendB</span>
                  <span className="text-slate-600">→ <span className="font-semibold">Website Management</span> — blogs, coaches, public content</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold px-1.5 py-0.5 bg-sky-100 text-sky-700 rounded">backendC</span>
                  <span className="text-slate-600">→ <span className="font-semibold">School Management</span> — groups, quizzes, programs</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <input value={scopeInput} onChange={e => setScopeInput(e.target.value)} onKeyDown={handleKeyDown}
                placeholder="e.g. backendA:read, backendC:write"
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-400 focus:border-transparent outline-none text-sm font-mono transition-all" />
              <button onClick={addScope}
                className="px-4 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors">
                Add
              </button>
            </div>
            {scopes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {scopes.map(s => <ScopeBadge key={s} scope={s} onRemove={removeScope} />)}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-5 border-t border-slate-100">
          <button onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button onClick={() => onSave({ name: name.trim(), description: description.trim(), scopes })}
            disabled={loading || !name.trim()}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl font-semibold text-sm shadow-lg shadow-violet-200 disabled:opacity-50 hover:shadow-xl transition-all hover:-translate-y-0.5">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {loading ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Role'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── User Row ─────────────────────────────────────────────────────────────────
function UserRow({ user, roles, onAssignRoles, onToggleActive, saving }) {
  const [editMode, setEditMode] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState(user.roles || []);

  const toggleRole = (roleName) => {
    setSelectedRoles(prev =>
      prev.includes(roleName) ? prev.filter(r => r !== roleName) : [...prev, roleName]
    );
  };

  const handleSave = async () => {
    await onAssignRoles(user._id || user.id, selectedRoles);
    setEditMode(false);
  };

  const userId = user._id || user.id;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between gap-4">
        {/* Avatar + Info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-100 text-white font-bold text-sm">
            {(user.name || user.email || 'U')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-slate-800 text-sm truncate">{user.name || '—'}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
            <p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">ID: {userId}</p>
          </div>
        </div>

        {/* Status & Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => onToggleActive(userId, !user.isActive)}
            disabled={saving === `active-${userId}`}
            title={user.isActive ? 'Deactivate user' : 'Activate user'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${user.isActive
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                : 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'
              }`}>
            {saving === `active-${userId}` ? (
              <Loader2 size={12} className="animate-spin" />
            ) : user.isActive ? (
              <ToggleRight size={14} />
            ) : (
              <ToggleLeft size={14} />
            )}
            {user.isActive ? 'Active' : 'Inactive'}
          </button>
          <button onClick={() => setEditMode(!editMode)}
            className="p-2 text-slate-500 hover:text-violet-600 hover:bg-violet-50 rounded-xl transition-all">
            <UserCheck size={15} />
          </button>
        </div>
      </div>

      {/* Current roles */}
      {!editMode && user.roles?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {user.roles.map(r => (
            <span key={r} className="inline-flex items-center gap-1 px-2 py-0.5 bg-violet-50 text-violet-700 rounded-lg text-[11px] font-semibold border border-violet-200">
              <Tag size={10} /> {r}
            </span>
          ))}
        </div>
      )}

      {/* Role edit panel */}
      {editMode && (
        <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <p className="text-xs font-bold text-slate-600 mb-3 flex items-center gap-1.5">
            <Tag size={12} /> Assign Roles
          </p>
          {roles.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {roles.map(role => {
                const roleName = role.name;
                const isSelected = selectedRoles.includes(roleName);
                return (
                  <button key={role._id || role.id} onClick={() => toggleRole(roleName)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${isSelected
                        ? 'bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-200'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
                      }`}>
                    {isSelected && <CheckCircle2 size={11} />}
                    {roleName}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No roles available. Create roles first.</p>
          )}
          <div className="flex gap-2 mt-3">
            <button onClick={() => setEditMode(false)}
              className="flex-1 px-3 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-100 transition-colors">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving === `role-${userId}`}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-violet-600 text-white rounded-xl text-xs font-semibold shadow-lg shadow-violet-200 hover:bg-violet-700 transition-all disabled:opacity-50">
              {saving === `role-${userId}` ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              Save Roles
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminRolesPage() {
  const [tab, setTab] = useState('roles'); // 'roles' | 'users'
  const [toast, setToast] = useState(null);

  // Roles state
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);

  // Modals
  const [roleModal, setRoleModal] = useState(null); // null | 'create' | role-object
  const [modalLoading, setModalLoading] = useState(false);

  // Saving state for async row actions
  const [saving, setSaving] = useState('');

  // Delete confirmation
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // ── Fetch Roles ──
  const fetchRoles = useCallback(async () => {
    setRolesLoading(true);
    try {
      const data = await listRoles();
      setRoles(Array.isArray(data) ? data : (data?.roles || data?.data || []));
    } catch (err) {
      showToast('error', `Roles: ${err.message}`);
    } finally {
      setRolesLoading(false);
    }
  }, [showToast]);

  // ── Fetch Users ──
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const data = await listAdminUsers();
      setUsers(Array.isArray(data) ? data : (data?.users || data?.data || []));
    } catch (err) {
      showToast('error', `Users: ${err.message}`);
    } finally {
      setUsersLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchRoles(); }, [fetchRoles]);
  useEffect(() => { if (tab === 'users') fetchUsers(); }, [tab, fetchUsers]);

  // ── Create / Update Role ──
  const handleSaveRole = async ({ name, description, scopes }) => {
    setModalLoading(true);
    try {
      if (roleModal && roleModal !== 'create') {
        // edit
        await updateAdminRole(roleModal._id || roleModal.id, { name, description, scopes });
        showToast('success', `Role "${name}" updated!`);
      } else {
        await createAdminRole({ name, description, scopes });
        showToast('success', `Role "${name}" created!`);
      }
      setRoleModal(null);
      fetchRoles();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setModalLoading(false);
    }
  };

  // ── Delete Role ──
  const handleDeleteRole = async (roleId) => {
    setDeleteConfirm(null);
    try {
      await deleteAdminRole(roleId);
      showToast('success', 'Role deleted.');
      fetchRoles();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  // ── Assign Roles to User ──
  const handleAssignRoles = async (userId, roleNames) => {
    setSaving(`role-${userId}`);
    try {
      await assignAdminUserRoles(userId, roleNames);
      showToast('success', 'Roles assigned!');
      fetchUsers();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSaving('');
    }
  };

  // ── Toggle Active ──
  const handleToggleActive = async (userId, isActive) => {
    setSaving(`active-${userId}`);
    try {
      await toggleAdminUserActive(userId, isActive);
      showToast('success', `User ${isActive ? 'activated' : 'deactivated'}!`);
      setUsers(prev => prev.map(u =>
        (u._id || u.id) === userId ? { ...u, isActive } : u
      ));
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSaving('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-violet-50/20 to-indigo-50/30 p-4 md:p-6">
      <Toast toast={toast} />

      {/* Role Form Modal */}
      {roleModal && (
        <RoleFormModal
          role={roleModal === 'create' ? null : roleModal}
          onClose={() => setRoleModal(null)}
          onSave={handleSaveRole}
          loading={modalLoading}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} className="text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Delete Role?</h3>
            <p className="text-sm text-slate-500 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={() => handleDeleteRole(deleteConfirm)}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl font-semibold text-sm hover:bg-red-700 transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-white/60 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-xl shadow-lg shadow-violet-200">
                  <Shield size={22} className="text-white" />
                </div>
                Role-Based Access Control
              </h1>
              <p className="text-slate-500 mt-1 ml-14">Manage roles, scopes, and user permissions</p>
            </div>
            <div className="flex items-center gap-3">
              {tab === 'roles' && (
                <button onClick={() => setRoleModal('create')}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl font-semibold text-sm shadow-lg shadow-violet-200 hover:shadow-xl transition-all hover:-translate-y-0.5">
                  <Plus size={16} /> New Role
                </button>
              )}
              <button onClick={tab === 'roles' ? fetchRoles : fetchUsers}
                disabled={rolesLoading || usersLoading}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-sm transition-all disabled:opacity-50">
                <RefreshCw size={16} className={(rolesLoading || usersLoading) ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-white/60 backdrop-blur-sm rounded-2xl border border-slate-200/60 shadow-sm w-fit">
          {[
            { key: 'roles', label: 'Roles', icon: Shield, count: roles.length },
            { key: 'users', label: 'Users', icon: Users, count: users.length },
          ].map(({ key, label, icon: Icon, count }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === key
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-200'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}>
              <Icon size={15} />
              {label}
              {count > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${tab === key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>{count}</span>
              )}
            </button>
          ))}
        </div>

        {/* ── ROLES TAB ── */}
        {tab === 'roles' && (
          <div>
            {rolesLoading ? (
              <div className="bg-white/80 rounded-2xl border border-slate-200 shadow-sm p-20 flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-violet-200 border-t-violet-600 rounded-full animate-spin" />
                <p className="text-slate-500 mt-4 text-sm">Loading roles...</p>
              </div>
            ) : roles.length === 0 ? (
              <div className="bg-white/80 rounded-2xl border border-dashed border-slate-300 shadow-sm p-20 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                  <Shield size={28} className="text-slate-400" />
                </div>
                <h3 className="text-lg font-bold text-slate-700 mb-1">No roles yet</h3>
                <p className="text-sm text-slate-400 mb-5">Create your first role to manage access control</p>
                <button onClick={() => setRoleModal('create')}
                  className="flex items-center gap-2 px-5 py-2.5 bg-violet-600 text-white rounded-xl font-semibold text-sm hover:bg-violet-700 transition-colors">
                  <Plus size={16} /> Create First Role
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {roles.map(role => (
                  <RoleCard
                    key={role._id || role.id}
                    role={role}
                    onEdit={r => setRoleModal(r)}
                    onDelete={id => setDeleteConfirm(id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── USERS TAB ── */}
        {tab === 'users' && (
          <div>
            {usersLoading ? (
              <div className="bg-white/80 rounded-2xl border border-slate-200 shadow-sm p-20 flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-violet-200 border-t-violet-600 rounded-full animate-spin" />
                <p className="text-slate-500 mt-4 text-sm">Loading users...</p>
              </div>
            ) : users.length === 0 ? (
              <div className="bg-white/80 rounded-2xl border border-dashed border-slate-300 shadow-sm p-20 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                  <Users size={28} className="text-slate-400" />
                </div>
                <h3 className="text-lg font-bold text-slate-700 mb-1">No users found</h3>
                <p className="text-sm text-slate-400">Users will appear here after they are created.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {users.map(user => (
                  <UserRow
                    key={user._id || user.id}
                    user={user}
                    roles={roles}
                    onAssignRoles={handleAssignRoles}
                    onToggleActive={handleToggleActive}
                    saving={saving}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes slideIn {
          from { transform: translateX(80px); opacity: 0; }
          to   { transform: translateX(0);   opacity: 1; }
        }
        .animate-slideIn { animation: slideIn 0.3s ease-out; }
      `}</style>
    </div>
  );
}
