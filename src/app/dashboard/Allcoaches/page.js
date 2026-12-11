'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, Loader2, UserCog, Star, Briefcase, Globe2, Award,
  RefreshCw, ChevronDown, X, Users, Eye,
  CheckCircle2, XCircle, ChevronLeft, ChevronRight,
  DollarSign, Clock, BarChart3, Play, AlertCircle,
  BadgeCheck, ShieldAlert, ArrowUpDown, Trash2,
} from 'lucide-react';
import {
  fetchAdminCoaches,
  calcProfileCompleteness,
  activateCoach,
  deactivateCoach,
  deleteCoach,
} from '@/lib/coachApi';

// ─── Specialization Color Palette ─────────────────────────────────────────────
const SPEC_COLORS = [
  { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-400' },
  { bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-200',  dot: 'bg-violet-400'  },
  { bg: 'bg-orange-50',  text: 'text-orange-700',  border: 'border-orange-200',  dot: 'bg-orange-400'  },
  { bg: 'bg-rose-50',    text: 'text-rose-700',    border: 'border-rose-200',    dot: 'bg-rose-400'    },
  { bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200',    dot: 'bg-blue-400'    },
  { bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-200',   dot: 'bg-amber-400'   },
];

const SPEC_COLOR_MAP = {};
function getSpecColor(spec) {
  if (!SPEC_COLOR_MAP[spec]) {
    const idx = Object.keys(SPEC_COLOR_MAP).length % SPEC_COLORS.length;
    SPEC_COLOR_MAP[spec] = SPEC_COLORS[idx];
  }
  return SPEC_COLOR_MAP[spec];
}

// ─── Profile Completeness Bar ─────────────────────────────────────────────────
function CompletenessBar({ score }) {
  const color =
    score >= 80 ? 'from-emerald-400 to-green-500' :
    score >= 50 ? 'from-amber-400 to-orange-500' :
                  'from-rose-400 to-red-500';

  const textColor =
    score >= 80 ? 'text-emerald-700' :
    score >= 50 ? 'text-amber-700' :
                  'text-rose-700';

  return (
    <div className="flex items-center gap-2 min-w-[90px]">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-500`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className={`text-xs font-bold ${textColor}`}>{score}%</span>
    </div>
  );
}

// ─── Star Rating ──────────────────────────────────────────────────────────────
function StarRating({ rating = 0, max = 5 }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          size={12}
          className={i < Math.round(rating)
            ? 'text-amber-400 fill-amber-400'
            : 'text-gray-200 fill-gray-200'}
        />
      ))}
      <span className="text-xs text-gray-500 ml-1 font-medium">{(rating || 0).toFixed(1)}</span>
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ isVerified, isActive }) {
  if (isVerified && isActive) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <BadgeCheck size={10} /> Active & Verified
      </span>
    );
  }
  if (isVerified && !isActive) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
        <CheckCircle2 size={10} /> Verified (Inactive)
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

// ─── Coach Avatar ─────────────────────────────────────────────────────────────
function CoachAvatar({ coach }) {
  const [imgError, setImgError] = useState(false);
  const photoUrl = coach.profilePhoto?.imageUrl || (typeof coach.profilePhoto === 'string' ? coach.profilePhoto : null);

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={`${coach.firstName || ''} ${coach.lastName || ''}`}
        className="w-10 h-10 rounded-lg object-cover border border-gray-200 flex-shrink-0"
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center flex-shrink-0">
      <UserCog size={17} className="text-white" />
    </div>
  );
}

// ─── Active Toggle Switch ─────────────────────────────────────────────────────
function ActiveToggle({ isActive, busy, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!isActive}
      onClick={onToggle}
      disabled={busy}
      title={isActive ? 'Click to deactivate account' : 'Click to activate account'}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
        isActive ? 'bg-emerald-500' : 'bg-gray-300'
      }`}
    >
      <span
        className={`inline-flex h-4 w-4 transform items-center justify-center rounded-full bg-white shadow transition-transform duration-200 ${
          isActive ? 'translate-x-6' : 'translate-x-1'
        }`}
      >
        {busy && <Loader2 size={10} className="animate-spin text-gray-500" />}
      </span>
    </button>
  );
}

// ─── Pagination Controls ───────────────────────────────────────────────────────
function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const pages = [];
  const start = Math.max(1, page - 3);
  const end = Math.min(totalPages, page + 3);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex items-center justify-between bg-white rounded-xl shadow-sm border border-gray-100 px-5 py-3">
      <p className="text-sm text-gray-500">
        Showing <span className="font-semibold text-gray-900">{from}–{to}</span> of{' '}
        <span className="font-semibold text-gray-900">{total}</span> coaches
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
const AllCoachesPage = () => {
  const [coaches, setCoaches] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  // ── Server-side filters (matching Users page) ────────────────────
  const [searchQuery, setSearchQuery]           = useState('');
  const [debouncedSearch, setDebouncedSearch]   = useState('');
  const [countryInput, setCountryInput]         = useState('');
  const [debouncedCountry, setDebouncedCountry] = useState('');
  const [isActiveFilter, setIsActiveFilter]     = useState(undefined);   // undefined | true | false
  const [isVerifiedFilter, setIsVerifiedFilter] = useState(undefined); // undefined | true | false
  const [sortBy, setSortBy]                     = useState('createdAt');
  const [sortOrder, setSortOrder]               = useState('DESC');

  // ── Client-side filters (applied on top of server result) ────────
  const [specFilter, setSpecFilter]                 = useState('');
  const [completenessFilter, setCompletenessFilter] = useState('all');

  // ── Row actions state ────────────────────────────────────────────
  const [busyMap, setBusyMap]         = useState({});
  const [actionError, setActionError] = useState(null);

  const router = useRouter();

  // Debounce search input → 400 ms
  const debounceRef = useRef(null);
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(debounceRef.current);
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

  // Reset to page 1 when server-side filters/sort change
  useEffect(() => {
    setPage(1);
  }, [isActiveFilter, isVerifiedFilter, sortBy, sortOrder]);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAdminCoaches({
        page: p,
        limit: 10,
        sortBy,
        sortOrder,
        search:     debouncedSearch || undefined,
        country:    debouncedCountry || undefined,
        isActive:   isActiveFilter,
        isVerified: isVerifiedFilter,
      });
      setCoaches(result.coaches || []);
      setPagination(result.pagination || null);
    } catch (err) {
      setError(err.message);
      setCoaches([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, debouncedCountry, isActiveFilter, isVerifiedFilter, sortBy, sortOrder]);

  useEffect(() => { load(page); }, [page, load]);

  const handlePageChange = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Toggle helper: cycles undefined → true → false → undefined
  const cycleTriState = (current, setter) => {
    if (current === undefined) setter(true);
    else if (current === true) setter(false);
    else setter(undefined);
  };

  const handleToggleActive = async (coach) => {
    const id = coach._id;
    if (!id) return;
    setBusyMap((m) => ({ ...m, [id]: 'activate' }));
    setActionError(null);
    try {
      if (coach.isActive) {
        await deactivateCoach(id);
        setCoaches((list) => list.map((c) => (c._id === id ? { ...c, isActive: false } : c)));
      } else {
        await activateCoach(id);
        setCoaches((list) => list.map((c) => (c._id === id ? { ...c, isActive: true } : c)));
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyMap((m) => { const next = { ...m }; delete next[id]; return next; });
    }
  };

  const handleDeleteCoach = async (coach) => {
    const id = coach._id;
    if (!id) return;
    const fullName = [coach.firstName, coach.lastName].filter(Boolean).join(' ') || 'this coach';
    if (!window.confirm(`Delete ${fullName}? This cannot be undone.`)) return;
    setBusyMap((m) => ({ ...m, [id]: 'delete' }));
    setActionError(null);
    try {
      await deleteCoach(id);
      setCoaches((list) => list.filter((c) => c._id !== id));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyMap((m) => { const next = { ...m }; delete next[id]; return next; });
    }
  };

  // Derived specializations from current page results
  const allSpecs = [...new Set(coaches.flatMap((c) => c.specialization || []).filter(Boolean))];

  // Client-side filtering (spec + completeness on current page only)
  const filteredCoaches = coaches.filter((c) => {
    const matchesSpec = !specFilter || c.specialization?.includes(specFilter);

    const { score } = calcProfileCompleteness(c);
    const matchesCompleteness =
      completenessFilter === 'all'    ? true :
      completenessFilter === 'high'   ? score >= 80 :
      completenessFilter === 'medium' ? score >= 50 && score < 80 :
      completenessFilter === 'low'    ? score < 50 : true;

    return matchesSpec && matchesCompleteness;
  });

  const hasActiveFilters =
    Boolean(debouncedSearch || debouncedCountry || specFilter) ||
    isActiveFilter !== undefined ||
    isVerifiedFilter !== undefined ||
    completenessFilter !== 'all';

  // Aggregate stats
  const totalCoaches = pagination?.total || coaches.length;
  const avgScore = coaches.length
    ? Math.round(coaches.reduce((s, c) => s + calcProfileCompleteness(c).score, 0) / coaches.length)
    : 0;
  const verifiedCount = coaches.filter((c) => c.isVerified).length;
  const activeCount = coaches.filter((c) => c.isActive).length;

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
                <h1 className="text-3xl font-bold mb-1 tracking-tight">Coach Management</h1>
                <p className="text-teal-100 text-sm">View and manage all registered coaches — track profile completeness, status, and readiness</p>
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
                <Users size={14} /> <span className="font-semibold">{totalCoaches}</span> Total Coaches
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-lg px-4 py-2 text-sm">
                <BarChart3 size={14} /> <span className="font-semibold">{avgScore}%</span> Avg Completeness
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-lg px-4 py-2 text-sm">
                <BadgeCheck size={14} /> <span className="font-semibold">{verifiedCount}</span> Verified (page)
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-lg px-4 py-2 text-sm">
                <CheckCircle2 size={14} /> <span className="font-semibold">{activeCount}</span> Active (page)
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
                id="coach-search"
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
                id="coach-country-filter"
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
                id="coach-sort-by"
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
              id="coach-sort-order"
              onClick={() => setSortOrder((prev) => (prev === 'DESC' ? 'ASC' : 'DESC'))}
              title="Toggle sort order"
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition"
            >
              <ArrowUpDown size={13} />
              {sortOrder}
            </button>

            {/* Specialization Filter (client-side on current page) */}
            {allSpecs.length > 0 && (
              <div className="relative">
                <select
                  id="spec-filter"
                  value={specFilter}
                  onChange={(e) => setSpecFilter(e.target.value)}
                  className="pl-3 pr-8 py-2.5 border-2 border-gray-200 rounded-lg text-xs font-semibold text-gray-600 focus:border-teal-500 focus:outline-none transition appearance-none bg-white cursor-pointer"
                >
                  <option value="">All Specializations</option>
                  {allSpecs.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            )}

            {/* Completeness Filter (client-side on current page) */}
            <div className="flex items-center gap-1.5">
              <BarChart3 size={14} className="text-gray-400" />
              {[
                { value: 'all',    label: 'All' },
                { value: 'high',   label: '≥80%',   color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
                { value: 'medium', label: '50–79%', color: 'bg-amber-100 text-amber-700 border-amber-200' },
                { value: 'low',    label: '<50%',   color: 'bg-rose-100 text-rose-700 border-rose-200' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  id={`completeness-${opt.value}`}
                  onClick={() => setCompletenessFilter(opt.value)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-all duration-200 ${
                    completenessFilter === opt.value
                      ? (opt.color || 'bg-teal-600 text-white border-teal-600 shadow-sm')
                      : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Clear all filters */}
            {hasActiveFilters && (
              <button
                id="clear-filters"
                onClick={() => {
                  setSearchQuery('');
                  setCountryInput('');
                  setIsActiveFilter(undefined);
                  setIsVerifiedFilter(undefined);
                  setSpecFilter('');
                  setCompletenessFilter('all');
                }}
                className="flex items-center gap-1 px-3 py-2.5 rounded-lg text-xs font-semibold border border-dashed border-gray-300 text-gray-400 hover:border-red-300 hover:text-red-500 transition-all duration-200"
              >
                <X size={12} /> Clear Filters
              </button>
            )}
          </div>

          <p className="text-xs text-gray-400">
            {filteredCoaches.length} coach{filteredCoaches.length !== 1 ? 'es' : ''} shown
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

        {/* ── Table Content ── */}
        {loading ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-20 flex flex-col items-center gap-3">
            <Loader2 size={36} className="animate-spin text-teal-500" />
            <p className="text-gray-400 text-sm font-medium">Loading coaches…</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-10 text-center">
            <AlertCircle size={36} className="mx-auto text-red-400 mb-3" />
            <p className="text-red-600 font-semibold mb-1">Failed to load coaches</p>
            <p className="text-gray-400 text-sm mb-4">{error}</p>
            <button onClick={() => load(page)} className="px-5 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition">
              Retry
            </button>
          </div>
        ) : filteredCoaches.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-20 text-center">
            <UserCog size={48} className="mx-auto text-gray-200 mb-4" />
            <p className="text-gray-500 font-semibold">No coaches found</p>
            <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Coach</th>
                    <th className="py-3.5 px-4">Specialization</th>
                    <th className="py-3.5 px-4">Session & Pricing</th>
                    <th className="py-3.5 px-4">Rating & Profile</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Active Toggle</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredCoaches.map((coach) => {
                    const id = coach._id;
                    const { score } = calcProfileCompleteness(coach);
                    const fullName = [coach.firstName, coach.lastName].filter(Boolean).join(' ') || 'Unnamed Coach';
                    const priceINR = coach.pricePerSession?.INR?.amount;
                    const priceUSD = coach.pricePerSession?.USD?.amount;
                    const hasIntroVideo = !!coach.introVideo?.url;
                    const hasCert = Array.isArray(coach.certificate) && coach.certificate.length > 0;
                    const busyAction = id ? busyMap[id] : undefined;
                    const isBusy = Boolean(busyAction);

                    return (
                      <tr key={id || coach.email} className="hover:bg-teal-50/20 transition-colors">
                        {/* Coach */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <CoachAvatar coach={coach} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-gray-900 truncate max-w-[180px]">{fullName}</span>
                                {hasIntroVideo && (
                                  <span title="Has intro video" className="text-blue-500"><Play size={11} /></span>
                                )}
                                {hasCert && (
                                  <span title="Has certificate" className="text-amber-500"><Award size={11} /></span>
                                )}
                              </div>
                              <p className="text-xs text-gray-400 truncate max-w-[200px]">{coach.email || '—'}</p>
                              {coach.country && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-gray-400 mt-0.5">
                                  <Globe2 size={10} /> {coach.country}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Specialization */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[210px]">
                            {coach.specialization?.length > 0 ? (
                              <>
                                {coach.specialization.slice(0, 2).map((spec, i) => {
                                  const c = getSpecColor(spec);
                                  return (
                                    <span key={i} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${c.bg} ${c.text} border ${c.border}`}>
                                      <span className={`w-1 h-1 rounded-full ${c.dot}`} />
                                      {spec.length > 18 ? `${spec.slice(0, 18)}…` : spec}
                                    </span>
                                  );
                                })}
                                {coach.specialization.length > 2 && (
                                  <span className="text-[10px] text-gray-400 px-1">+{coach.specialization.length - 2}</span>
                                )}
                              </>
                            ) : (
                              <span className="text-xs text-gray-400 italic">None</span>
                            )}
                          </div>
                        </td>

                        {/* Session & Pricing */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-1 text-xs text-gray-600">
                            <div className="flex items-center gap-2">
                              {coach.experienceYear != null && coach.experienceYear > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <Briefcase size={11} className="text-teal-500" />
                                  {coach.experienceYear} yr{coach.experienceYear !== 1 ? 's' : ''}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1">
                                <Clock size={11} className="text-blue-400" />
                                {coach.sessionTime || 60}m
                              </span>
                            </div>
                            {(priceINR != null || priceUSD != null) && (
                              <div className="flex items-center gap-1 font-medium text-gray-800">
                                <DollarSign size={11} className="text-green-500" />
                                {priceINR != null ? `₹${priceINR}` : `$${priceUSD?.toFixed(2)}`}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Rating & Completeness */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-1.5">
                            <StarRating rating={coach.rating || 0} />
                            <CompletenessBar score={score} />
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge isVerified={coach.isVerified} isActive={coach.isActive} />
                        </td>

                        {/* Activate / Deactivate Toggle */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex flex-col items-center gap-1">
                            <ActiveToggle
                              isActive={coach.isActive}
                              busy={busyAction === 'activate'}
                              onToggle={() => handleToggleActive(coach)}
                            />
                            <span className={`text-[10px] font-semibold ${coach.isActive ? 'text-emerald-600' : 'text-gray-400'}`}>
                              {coach.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                sessionStorage.setItem(`coach_${coach._id}`, JSON.stringify(coach));
                                router.push(`/dashboard/Allcoaches/${coach._id}`);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-teal-50 text-teal-700 rounded-lg hover:bg-teal-100 transition"
                            >
                              <Eye size={12} />
                              Details
                            </button>

                            <button
                              onClick={() => handleDeleteCoach(coach)}
                              disabled={isBusy}
                              title="Delete coach"
                              className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition disabled:opacity-50"
                            >
                              {busyAction === 'delete' ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Pagination ── */}
        {!loading && !error && (
          <Pagination pagination={pagination} onPageChange={handlePageChange} />
        )}
      </div>
    </div>
  );
};

export default AllCoachesPage;
