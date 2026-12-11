'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft, User as UserIcon, Globe2, CheckCircle2, XCircle,
  AlertCircle, BadgeCheck, ShieldAlert, RefreshCw, Loader2,
  Mail, Phone, Calendar, Hash, Shield, Pencil, Trash2, X, Save,
} from 'lucide-react';
import {
  fetchUserById,
  updateUser,
  activateUser,
  deactivateUser,
  verifyUser,
  unverifyUser,
  deleteUser,
} from '@/lib/userApi';

function fmt(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

function getFullName(user) {
  const combined = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return combined || user.name || user.fullName || user.username || 'Unnamed User';
}

function getPhotoUrl(user) {
  return (
    user.profilePhoto?.imageUrl ||
    (typeof user.profilePhoto === 'string' ? user.profilePhoto : null) ||
    user.avatar?.imageUrl ||
    (typeof user.avatar === 'string' ? user.avatar : null) ||
    user.profileImage ||
    null
  );
}

function UserAvatar({ user }) {
  const [err, setErr] = useState(false);
  const url = getPhotoUrl(user);
  const fullName = getFullName(user);
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  if (url && !err) {
    return (
      <img
        src={url}
        alt={fullName}
        className="w-28 h-28 rounded-2xl object-cover border-4 border-white shadow-xl"
        onError={() => setErr(true)}
      />
    );
  }
  return (
    <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 border-4 border-white shadow-xl flex items-center justify-center text-white text-3xl font-bold">
      {initials || <UserIcon size={44} />}
    </div>
  );
}

function StatusBadge({ isVerified, isActive }) {
  if (isVerified && isActive) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
        <BadgeCheck size={12} /> Active & Verified
      </span>
    );
  }
  if (isVerified && !isActive) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 border border-blue-200">
        <CheckCircle2 size={12} /> Verified — Inactive
      </span>
    );
  }
  if (isActive && !isVerified) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
        <AlertCircle size={12} /> Active — Unverified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-500 border border-gray-200">
      <ShieldAlert size={12} /> Inactive
    </span>
  );
}

export default function UserDetailPage() {
  const { userId } = useParams();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Action states
  const [actionLoading, setActionLoading] = useState(null); // 'activate' | 'verify' | 'update' | 'delete'
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message }
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '' });

  const syncUser = useCallback((u) => {
    setUser(u);
    if (u) {
      sessionStorage.setItem(`user_${userId}`, JSON.stringify(u));
      setForm({
        firstName: u.firstName || '',
        lastName: u.lastName || '',
        email: u.email || '',
        phone: u.phone || u.phoneNumber || u.mobile || '',
      });
    }
  }, [userId]);

  const load = useCallback(async (forceApi = false) => {
    setLoading(true);
    setError(null);
    try {
      if (!forceApi) {
        const cached = sessionStorage.getItem(`user_${userId}`);
        if (cached) {
          syncUser(JSON.parse(cached));
        }
      }
      const fetched = await fetchUserById(userId);
      if (!fetched) throw new Error('User not found');
      syncUser(fetched);
    } catch (err) {
      // If we already have cached user and only background refresh failed, keep showing user
      if (!sessionStorage.getItem(`user_${userId}`) || forceApi) {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [userId, syncUser]);

  useEffect(() => {
    if (userId) load();
  }, [userId, load]);

  const handleToggleActive = async () => {
    if (!user) return;
    setActionLoading('activate');
    setFeedback(null);
    try {
      if (user.isActive) {
        await deactivateUser(userId);
        syncUser({ ...user, isActive: false });
        setFeedback({ type: 'success', message: 'User deactivated successfully.' });
      } else {
        await activateUser(userId);
        syncUser({ ...user, isActive: true });
        setFeedback({ type: 'success', message: 'User activated successfully.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleVerify = async () => {
    if (!user) return;
    setActionLoading('verify');
    setFeedback(null);
    try {
      if (user.isVerified) {
        await unverifyUser(userId);
        syncUser({ ...user, isVerified: false });
        setFeedback({ type: 'success', message: 'User verification removed.' });
      } else {
        await verifyUser(userId);
        syncUser({ ...user, isVerified: true });
        setFeedback({ type: 'success', message: 'User verified successfully.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setActionLoading('update');
    setFeedback(null);
    try {
      const updated = await updateUser(userId, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      syncUser({ ...user, ...updated, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), phone: form.phone.trim() });
      setEditOpen(false);
      setFeedback({ type: 'success', message: 'User details updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    setActionLoading('delete');
    setFeedback(null);
    try {
      await deleteUser(userId);
      sessionStorage.removeItem(`user_${userId}`);
      router.push('/dashboard/users');
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
      setConfirmDelete(false);
      setActionLoading(null);
    }
  };

  if (loading && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={36} className="animate-spin text-teal-500" />
          <p className="text-sm text-gray-400">Loading user profile…</p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="max-w-3xl mx-auto mt-12 bg-white rounded-2xl shadow-sm border border-red-100 p-10 text-center">
        <AlertCircle size={40} className="mx-auto text-red-400 mb-3" />
        <h2 className="text-lg font-bold text-gray-900 mb-1">Could not load user</h2>
        <p className="text-sm text-gray-500 mb-6">{error || 'User not found'}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => router.push('/dashboard/users')}
            className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium hover:bg-gray-50"
          >
            Back to Users
          </button>
          <button
            onClick={() => load(true)}
            className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const fullName = getFullName(user);
  const phone = user.phone || user.phoneNumber || user.mobile;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => router.push('/dashboard/users')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-teal-600 transition"
        >
          <ArrowLeft size={16} /> Back to All Users
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => load(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>

          <button
            onClick={() => setEditOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold hover:bg-teal-100 transition"
          >
            <Pencil size={13} /> Edit User
          </button>

          <button
            onClick={handleToggleActive}
            disabled={actionLoading === 'activate'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition disabled:opacity-50 ${
              user.isActive
                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            {actionLoading === 'activate' ? (
              <Loader2 size={13} className="animate-spin" />
            ) : user.isActive ? (
              <XCircle size={13} />
            ) : (
              <CheckCircle2 size={13} />
            )}
            {user.isActive ? 'Deactivate' : 'Activate'}
          </button>

          <button
            onClick={handleToggleVerify}
            disabled={actionLoading === 'verify'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition disabled:opacity-50 ${
              user.isVerified
                ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
            }`}
          >
            {actionLoading === 'verify' ? (
              <Loader2 size={13} className="animate-spin" />
            ) : user.isVerified ? (
              <ShieldAlert size={13} />
            ) : (
              <BadgeCheck size={13} />
            )}
            {user.isVerified ? 'Unverify' : 'Verify'}
          </button>

          <button
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold hover:bg-red-100 transition"
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)} className="opacity-60 hover:opacity-100">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Edit Form Drawer / Card */}
      {editOpen && (
        <form onSubmit={handleUpdateSubmit} className="bg-white rounded-2xl shadow-sm border border-teal-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Edit User Information</h2>
            <button type="button" onClick={() => setEditOpen(false)} className="text-gray-400 hover:text-gray-600">
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">First Name</label>
              <input
                type="text"
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Last Name</label>
              <input
                type="text"
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading === 'update'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50"
            >
              {actionLoading === 'update' ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-red-900">Delete {fullName}?</p>
            <p className="text-xs text-red-700">This action cannot be undone.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={actionLoading === 'delete'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
            >
              {actionLoading === 'delete' && <Loader2 size={13} className="animate-spin" />}
              Confirm Delete
            </button>
          </div>
        </div>
      )}

      {/* Hero Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-600" />
        <div className="px-8 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-end gap-5 -mt-14 mb-6">
            <UserAvatar user={user} />
            <div className="flex-1 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900">{fullName}</h1>
                <StatusBadge isVerified={user.isVerified} isActive={user.isActive} />
              </div>
              <p className="text-sm text-gray-500 mt-1">{user.email || 'No email provided'}</p>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
              <Mail size={18} className="text-teal-500 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400 font-medium">Email</p>
                <p className="text-sm font-semibold text-gray-800 truncate">{user.email || '—'}</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
              <Phone size={18} className="text-cyan-500 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400 font-medium">Phone</p>
                <p className="text-sm font-semibold text-gray-800 truncate">
                  {phone ? `${user.countryCode ? `${user.countryCode} ` : ''}${phone}` : '—'}
                </p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
              <Globe2 size={18} className="text-blue-500 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400 font-medium">Country</p>
                <p className="text-sm font-semibold text-gray-800 truncate">{user.country || '—'}</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
              <Shield size={18} className="text-violet-500 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400 font-medium">Role / Gender</p>
                <p className="text-sm font-semibold text-gray-800 capitalize truncate">
                  {[user.role, user.gender].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
              <Calendar size={18} className="text-amber-500 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400 font-medium">Created At</p>
                <p className="text-sm font-semibold text-gray-800">{fmt(user.createdAt)}</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
              <Hash size={18} className="text-gray-400 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400 font-medium">User ID</p>
                <p className="text-xs font-mono text-gray-700 truncate">{user._id || user.id || '—'}</p>
              </div>
            </div>
          </div>

          {/* Account Flags */}
          <div className="mt-6 pt-6 border-t border-gray-100 flex flex-wrap gap-3">
            <div className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold ${user.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              {user.isActive ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              Account {user.isActive ? 'Active' : 'Inactive'}
            </div>
            <div className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold ${user.isVerified ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
              {user.isVerified ? <BadgeCheck size={14} /> : <ShieldAlert size={14} />}
              {user.isVerified ? 'Verified User' : 'Not Verified'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
