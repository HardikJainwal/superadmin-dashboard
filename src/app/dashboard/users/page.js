'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, Loader2, Users, Globe2, RefreshCw, ChevronDown, X,
  Eye, CheckCircle2, XCircle, ChevronLeft, ChevronRight,
  AlertCircle, BadgeCheck, ShieldAlert, Mail, Phone, Calendar,
  ArrowUpDown, User as UserIcon,
} from 'lucide-react';
import {
  fetchAdminUsers,
  activateUser,
  deactivateUser,
  verifyUser,
  unverifyUser,
  deleteUser,
} from '@/lib/userApi';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getUserId(user) {
  return user._id || user.id;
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

function fmtDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ isVerified, isActive }) {
  if (isVerified && isActive) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <BadgeCheck size={10} /> Active
      </span>
    );
  }
  if (isVerified && !isActive) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
        <CheckCircle2 size={10} /> Verified
      </span>
    );
  }
  if (isActive && !isVerified) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
        <AlertCircle size={10} /> Unverified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">
      <ShieldAlert size={10} /> Inactive
    </span>
  );
}

// ─── User Avatar ──────────────────────────────────────────────────────────────
function UserAvatar({ user, size = 'md' }) {
  const [imgError, setImgError] = useState(false);
  const photoUrl = getPhotoUrl(user);
  const fullName = getFullName(user);
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const sizes = {
    sm: 'w-10 h-10 rounded-lg text-xs',
    md: 'w-14 h-14 rounded-xl text-base',
    lg: 'w-24 h-24 rounded-2xl text-2xl',
  };

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={fullName}
        className={`${sizes[size]} object-cover border-2 border-white shadow-md`}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div className={`${sizes[size]} bg-gradient-to-br from-teal-400 to-cyan-500 border-2 border-white shadow-md flex items-center justify-center text-white font-bold`}>
      {initials || <UserIcon size={22} />}
    </div>
  );
}

// ─── User Card ────────────────────────────────────────────────────────────────
function UserCard({ user, onView, onToggleActive, onToggleVerify, onDelete, busyAction }) {
  const id = getUserId(user);
  const fullName = getFullName(user);
  const phone = user.phone || user.phoneNumber || user.mobile;
  const isBusy = Boolean(busyAction);

  return (
    <div className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:shadow-teal-100/40 hover:border-teal-200 transition-all duration-300 flex flex-col">
      {/* Card Top */}
      <div className="bg-gradient-to-br from-teal-500/8 via-cyan-500/5 to-blue-500/8 px-5 pt-5 pb-3 relative">
        <div className="absolute top-3 right-3">
          <StatusBadge isVerified={user.isVerified} isActive={user.isActive} />
        </div>

        <div className="flex items-start gap-3">
          <div className="relative flex-shrink-0 group-hover:scale-105 transition-transform duration-300">
            <UserAvatar user={user} size="md" />
          </div>

          <div className="flex-1 min-w-0 pt-0.5 pr-14">
            <h3 className="font-bold text-gray-900 text-sm leading-tight truncate">{fullName}</h3>
            <p className="text-[11px] text-gray-500 truncate mt-0.5 flex items-center gap-1">
              <Mail size={10} className="text-gray-400 flex-shrink-0" />
              {user.email || 'No email'}
            </p>

            {/* Country & Role chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {user.country && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  <Globe2 size={9} />
                  {user.country}
                </span>
              )}
              {user.role && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-50 text-violet-700 border border-violet-200 capitalize">
                  {user.role}
                </span>
              )}
              {user.gender && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600 border border-gray-200 capitalize">
                  {user.gender}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="px-5 py-3 space-y-2.5 flex-1 flex flex-col">
        <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
          {phone && (
            <span className="flex items-center gap-1">
              <Phone size={11} className="text-teal-500" />
              {user.countryCode ? `${user.countryCode} ` : ''}{phone}
            </span>
          )}
          {user.createdAt && (
            <span className="flex items-center gap-1">
              <Calendar size={11} className="text-blue-400" />
              Joined {fmtDate(user.createdAt)}
            </span>
          )}
        </div>

        {/* Verification / Active pills */}
        <div className="flex items-center gap-2 text-[11px] pt-1">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${user.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
            {user.isActive ? <CheckCircle2 size={10} /> : <XCircle size={10} />}
            {user.isActive ? 'Active' : 'Inactive'}
          </span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${user.isVerified ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
            {user.isVerified ? <BadgeCheck size={10} /> : <ShieldAlert size={10} />}
            {user.isVerified ? 'Verified' : 'Unverified'}
          </span>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2 mt-auto">
          <div className="flex items-center gap-1">
            <button
              onClick={onToggleActive}
              disabled={isBusy}
              title={user.isActive ? 'Deactivate user' : 'Activate user'}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition disabled:opacity-50 ${
                user.isActive
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              {busyAction === 'activate' ? '…' : user.isActive ? 'Deactivate' : 'Activate'}
            </button>
            <button
              onClick={onToggleVerify}
              disabled={isBusy}
              title={user.isVerified ? 'Remove verification' : 'Verify user'}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition disabled:opacity-50 ${
                user.isVerified
                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              {busyAction === 'verify' ? '…' : user.isVerified ? 'Unverify' : 'Verify'}
            </button>
            <button
              onClick={onDelete}
              disabled={isBusy}
              title="Delete user"
              className="px-2 py-1 rounded-md text-[11px] font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition disabled:opacity-50"
            >
              {busyAction === 'delete' ? '…' : 'Delete'}
            </button>
          </div>
          <button
            onClick={onView}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-teal-50 text-teal-700 rounded-lg hover:bg-teal-100 active:scale-95 transition-all duration-150"
          >
            <Eye size={12} />
            Details
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Pagination Controls ───────────────────────────────────────────────────────
function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  // Show at most 7 page buttons around current page
  const pages = [];
  const start = Math.max(1, page - 3);
  const end = Math.min(totalPages, page + 3);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex items-center justify-between bg-white rounded-xl shadow-sm border border-gray-100 px-5 py-3">
      <p className="text-sm text-gray-500">
        Showing <span className="font-semibold text-gray-900">{from}–{to}</span> of{' '}
        <span className="font-semibold text-gray-900">{total}</span> users
      </p>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
        >
          <ChevronLeft size={15} />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`w-8 h-8 rounded-lg text-sm font-medium transition ${
              p === page
                ? 'bg-teal-600 text-white shadow-sm'
                : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN PAGE COMPONENT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  // ── Server-side filters ──────────────────────────────────────────
  const [searchQuery, setSearchQuery]         = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [countryInput, setCountryInput]       = useState('');
  const [debouncedCountry, setDebouncedCountry] = useState('');
  const [isActiveFilter, setIsActiveFilter]   = useState(undefined);   // undefined | true | false
  const [isVerifiedFilter, setIsVerifiedFilter] = useState(undefined); // undefined | true | false
  const [sortBy, setSortBy]                   = useState('createdAt');
  const [sortOrder, setSortOrder]             = useState('DESC');
  const [busyMap, setBusyMap]                 = useState({});
  const [actionError, setActionError]         = useState(null);

  const router = useRouter();

  // Debounce search input → 400 ms
  const searchDebounceRef = useRef(null);
  useEffect(() => {
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(searchDebounceRef.current);
  }, [searchQuery]);

  // Debounce country input → 400 ms
  const countryDebounceRef = useRef(null);
  useEffect(() => {
    clearTimeout(countryDebounceRef.current);
    countryDebounceRef.current = setTimeout(() => {
      setDebouncedCountry(countryInput.trim().toUpperCase());
      setPage(1);
    }, 400);
    return () => clearTimeout(countryDebounceRef.current);
  }, [countryInput]);

  // Reset to page 1 when filters/sort change
  useEffect(() => {
    setPage(1);
  }, [isActiveFilter, isVerifiedFilter, sortBy, sortOrder]);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAdminUsers({
        page: p,
        limit: 10,
        sortBy,
        sortOrder,
        search:     debouncedSearch || undefined,
        country:    debouncedCountry || undefined,
        isActive:   isActiveFilter,
        isVerified: isVerifiedFilter,
      });
      setUsers(result.users || []);
      setPagination(result.pagination || null);
    } catch (err) {
      setError(err.message);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, debouncedCountry, isActiveFilter, isVerifiedFilter, sortBy, sortOrder]);

  useEffect(() => { load(page); }, [page, load]);

  const handlePageChange = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleActive = async (user) => {
    const id = getUserId(user);
    if (!id) return;
    setBusyMap((m) => ({ ...m, [id]: 'activate' }));
    setActionError(null);
    try {
      if (user.isActive) {
        await deactivateUser(id);
        setUsers((list) => list.map((u) => (getUserId(u) === id ? { ...u, isActive: false } : u)));
      } else {
        await activateUser(id);
        setUsers((list) => list.map((u) => (getUserId(u) === id ? { ...u, isActive: true } : u)));
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyMap((m) => { const next = { ...m }; delete next[id]; return next; });
    }
  };

  const handleToggleVerify = async (user) => {
    const id = getUserId(user);
    if (!id) return;
    setBusyMap((m) => ({ ...m, [id]: 'verify' }));
    setActionError(null);
    try {
      if (user.isVerified) {
        await unverifyUser(id);
        setUsers((list) => list.map((u) => (getUserId(u) === id ? { ...u, isVerified: false } : u)));
      } else {
        await verifyUser(id);
        setUsers((list) => list.map((u) => (getUserId(u) === id ? { ...u, isVerified: true } : u)));
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyMap((m) => { const next = { ...m }; delete next[id]; return next; });
    }
  };

  const handleDeleteUser = async (user) => {
    const id = getUserId(user);
    if (!id) return;
    if (!window.confirm(`Delete ${getFullName(user)}? This cannot be undone.`)) return;
    setBusyMap((m) => ({ ...m, [id]: 'delete' }));
    setActionError(null);
    try {
      await deleteUser(id);
      setUsers((list) => list.filter((u) => getUserId(u) !== id));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyMap((m) => { const next = { ...m }; delete next[id]; return next; });
    }
  };

  // Toggle helper: cycles undefined → true → false → undefined
  const cycleTriState = (current, setter) => {
    if (current === undefined) setter(true);
    else if (current === true) setter(false);
    else setter(undefined);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch || debouncedCountry) ||
    isActiveFilter !== undefined ||
    isVerifiedFilter !== undefined;

  // Aggregate stats
  const totalUsers = pagination?.total ?? users.length;
  const verifiedCount = users.filter((u) => u.isVerified).length;
  const activeCount = users.filter((u) => u.isActive).length;
  const countryCount = new Set(users.map((u) => u.country).filter(Boolean)).size;

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto space-y-5">

        {/* ── Page Header ── */}
        <div className="bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-600 rounded-2xl p-8 text-white shadow-xl shadow-teal-200/50 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute -top-16 -right-16 w-64 h-64 bg-white rounded-full" />
            <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-white rounded-full" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold mb-1 tracking-tight">User Management</h1>
                <p className="text-teal-100 text-sm">View, search, and filter all registered users across regions and verification states</p>
              </div>
              <button
                onClick={() => load(page)}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-white/15 hover:bg-white/25 rounded-lg text-sm font-medium transition backdrop-blur-sm disabled:opacity-50"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>

            {/* Stats pills */}
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-lg px-4 py-2 text-sm">
                <Users size={14} /> <span className="font-semibold">{totalUsers}</span> Total Users
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-lg px-4 py-2 text-sm">
                <BadgeCheck size={14} /> <span className="font-semibold">{verifiedCount}</span> Verified (page)
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-lg px-4 py-2 text-sm">
                <CheckCircle2 size={14} /> <span className="font-semibold">{activeCount}</span> Active (page)
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-lg px-4 py-2 text-sm">
                <Globe2 size={14} /> <span className="font-semibold">{countryCount}</span> Countries (page)
              </div>
            </div>
          </div>
        </div>

        {/* ── Filter Bar ── */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search (server-side) */}
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                id="user-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email…"
                className="w-full pl-10 pr-8 py-2.5 border-2 border-gray-200 rounded-lg focus:border-teal-500 focus:outline-none transition text-sm"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Country filter (server-side, e.g. IN, US) */}
            <div className="relative w-36">
              <Globe2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                id="country-filter"
                value={countryInput}
                onChange={(e) => setCountryInput(e.target.value)}
                placeholder="Country (IN)"
                maxLength={5}
                className="w-full pl-8 pr-7 py-2.5 border-2 border-gray-200 rounded-lg focus:border-teal-500 focus:outline-none transition text-sm uppercase placeholder:normal-case"
              />
              {countryInput && (
                <button onClick={() => setCountryInput('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X size={13} />
                </button>
              )}
            </div>

            {/* isActive toggle (server-side) */}
            <button
              id="filter-active"
              onClick={() => cycleTriState(isActiveFilter, setIsActiveFilter)}
              title="Cycle: All → Active → Inactive"
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border transition-all duration-200 ${
                isActiveFilter === true
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                  : isActiveFilter === false
                  ? 'bg-rose-100 text-rose-700 border-rose-300'
                  : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {isActiveFilter === true  ? <CheckCircle2 size={13} /> :
               isActiveFilter === false ? <XCircle size={13} /> :
               <CheckCircle2 size={13} className="opacity-40" />}
              {isActiveFilter === true ? 'Active' : isActiveFilter === false ? 'Inactive' : 'Active'}
            </button>

            {/* isVerified toggle (server-side) */}
            <button
              id="filter-verified"
              onClick={() => cycleTriState(isVerifiedFilter, setIsVerifiedFilter)}
              title="Cycle: All → Verified → Unverified"
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border transition-all duration-200 ${
                isVerifiedFilter === true
                  ? 'bg-blue-100 text-blue-700 border-blue-300'
                  : isVerifiedFilter === false
                  ? 'bg-orange-100 text-orange-700 border-orange-300'
                  : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {isVerifiedFilter === true  ? <BadgeCheck size={13} /> :
               isVerifiedFilter === false ? <ShieldAlert size={13} /> :
               <BadgeCheck size={13} className="opacity-40" />}
              {isVerifiedFilter === true ? 'Verified' : isVerifiedFilter === false ? 'Unverified' : 'Verified'}
            </button>

            {/* Sort By */}
            <div className="relative">
              <select
                id="sort-by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="pl-3 pr-8 py-2.5 border-2 border-gray-200 rounded-lg text-xs font-semibold text-gray-600 focus:border-teal-500 focus:outline-none transition appearance-none bg-white cursor-pointer"
              >
                <option value="createdAt">Sort: Created At</option>
                <option value="firstName">Sort: First Name</option>
                <option value="email">Sort: Email</option>
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>

            {/* Sort Order */}
            <button
              id="sort-order"
              onClick={() => setSortOrder((prev) => (prev === 'DESC' ? 'ASC' : 'DESC'))}
              title="Toggle sort order"
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition"
            >
              <ArrowUpDown size={13} />
              {sortOrder}
            </button>

            {/* Clear all server-side filters */}
            {hasActiveFilters && (
              <button
                id="clear-filters"
                onClick={() => {
                  setSearchQuery('');
                  setCountryInput('');
                  setIsActiveFilter(undefined);
                  setIsVerifiedFilter(undefined);
                }}
                className="flex items-center gap-1 px-3 py-2.5 rounded-lg text-xs font-semibold border border-dashed border-gray-300 text-gray-400 hover:border-red-300 hover:text-red-500 transition-all duration-200"
              >
                <X size={12} /> Clear Filters
              </button>
            )}
          </div>

          <p className="text-xs text-gray-400">
            {users.length} user{users.length !== 1 ? 's' : ''} shown
            {pagination && ` · Page ${page} of ${pagination.totalPages}`}
            {hasActiveFilters && (
              <span className="ml-2 text-teal-500 font-medium">· Filters active</span>
            )}
          </p>
        </div>

        {/* ── Action Error Banner ── */}
        {actionError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm flex items-center justify-between">
            <span>{actionError}</span>
            <button onClick={() => setActionError(null)} className="text-red-500 hover:text-red-700">
              <X size={15} />
            </button>
          </div>
        )}

        {/* ── Content ── */}
        {loading ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-20 flex flex-col items-center gap-3">
            <Loader2 size={36} className="animate-spin text-teal-500" />
            <p className="text-gray-400 text-sm font-medium">Loading users…</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-10 text-center">
            <AlertCircle size={36} className="mx-auto text-red-400 mb-3" />
            <p className="text-red-600 font-semibold mb-1">Failed to load users</p>
            <p className="text-gray-400 text-sm mb-4">{error}</p>
            <button onClick={() => load(page)} className="px-5 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition">
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-20 text-center">
            <Users size={48} className="mx-auto text-gray-200 mb-4" />
            <p className="text-gray-500 font-semibold">No users found</p>
            <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {users.map((user) => {
              const id = getUserId(user);
              return (
                <UserCard
                  key={id || user.email}
                  user={user}
                  busyAction={id ? busyMap[id] : undefined}
                  onToggleActive={() => handleToggleActive(user)}
                  onToggleVerify={() => handleToggleVerify(user)}
                  onDelete={() => handleDeleteUser(user)}
                  onView={() => {
                    if (id) {
                      sessionStorage.setItem(`user_${id}`, JSON.stringify(user));
                      router.push(`/dashboard/users/${id}`);
                    }
                  }}
                />
              );
            })}
          </div>
        )}

        {/* ── Pagination ── */}
        {!loading && !error && (
          <Pagination pagination={pagination} onPageChange={handlePageChange} />
        )}
      </div>
    </div>
  );
}
