'use client';
import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft, UserCog, Star, Briefcase, Globe2, Award,
  CheckCircle2, XCircle, Video, FileText, DollarSign,
  Clock, BarChart3, AlertCircle, BadgeCheck, ShieldAlert,
  Play, RefreshCw, Loader2, Mail, Calendar, Hash,
  Languages, Info, ChevronRight, Pencil, Save, X, Trash2,
} from 'lucide-react';
import {
  fetchCoachById,
  calcProfileCompleteness,
  updateCoach,
  activateCoach,
  deactivateCoach,
  deleteCoach,
} from '@/lib/coachApi';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SPEC_COLORS = [
  { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-400' },
  { bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-200',  dot: 'bg-violet-400'  },
  { bg: 'bg-orange-50',  text: 'text-orange-700',  border: 'border-orange-200',  dot: 'bg-orange-400'  },
  { bg: 'bg-rose-50',    text: 'text-rose-700',    border: 'border-rose-200',    dot: 'bg-rose-400'    },
  { bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200',    dot: 'bg-blue-400'    },
  { bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-200',   dot: 'bg-amber-400'   },
];
const SPEC_MAP = {};
function getSpecColor(spec) {
  if (!SPEC_MAP[spec]) {
    SPEC_MAP[spec] = SPEC_COLORS[Object.keys(SPEC_MAP).length % SPEC_COLORS.length];
  }
  return SPEC_MAP[spec];
}

function fmt(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function CoachAvatar({ coach }) {
  const [err, setErr] = useState(false);
  const url = coach.profilePhoto?.imageUrl || (typeof coach.profilePhoto === 'string' ? coach.profilePhoto : null);
  if (url && !err) {
    return (
      <img
        src={url}
        alt={`${coach.firstName} ${coach.lastName || ''}`}
        className="w-28 h-28 rounded-2xl object-cover border-4 border-white shadow-xl"
        onError={() => setErr(true)}
      />
    );
  }
  return (
    <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 border-4 border-white shadow-xl flex items-center justify-center">
      <UserCog size={44} className="text-white" />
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
      <ShieldAlert size={12} /> Pending
    </span>
  );
}

function StatCard({ icon, label, value, sub, color = 'text-teal-500', bg = 'bg-teal-50' }) {
  return (
    <div className={`${bg} rounded-2xl p-4 flex items-center gap-4`}>
      <div className={`w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm flex-shrink-0`}>
        {React.cloneElement(icon, { size: 18, className: color })}
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-xl font-bold text-gray-900 leading-tight">{value}</p>
        {sub && <p className="text-[11px] text-gray-400">{sub}</p>}
      </div>
    </div>
  );
}

function SectionCard({ title, icon, children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden ${className}`}>
      <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-2">
        {React.cloneElement(icon, { size: 15, className: 'text-teal-500' })}
        <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide">{title}</h2>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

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
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-gray-600">Profile Completeness</span>
        <span className={`text-lg font-bold ${textColor}`}>{score}%</span>
      </div>
      <div className="h-3 bg-gray-100 rounded-full overflow-hidden shadow-inner">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-700`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

function CompletenessChecklist({ checks }) {
  const labels = {
    firstName: 'First Name', lastName: 'Last Name', email: 'Email',
    bio: 'Bio', profilePhoto: 'Profile Photo', specialization: 'Specialization',
    languages: 'Languages', experienceYear: 'Experience', certificate: 'Certificate(s)',
    introVideo: 'Intro Video', pricePerSession: 'Pricing', what_do: 'What I Do', why_work: 'Why I Work',
  };
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {checks.map(({ key, pass, weight }) => (
        <div key={key} className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${pass ? 'bg-emerald-50 border-emerald-100' : 'bg-gray-50 border-gray-100'}`}>
          {pass
            ? <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
            : <XCircle size={14} className="text-rose-400 flex-shrink-0" />
          }
          <span className={`text-xs font-medium ${pass ? 'text-gray-700' : 'text-gray-400'}`}>{labels[key] || key}</span>
          <span className="text-[10px] text-gray-300 ml-auto">{weight}pt</span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function CoachDetailPage() {
  const router = useRouter();
  const params = useParams();
  const coachId = params?.coachId;

  const [coach, setCoach] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [actionLoading, setActionLoading] = useState(null); // 'activate' | 'update' | 'delete'
  const [feedback, setFeedback] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '' });

  const syncCoach = (c) => {
    setCoach(c);
    if (c) {
      sessionStorage.setItem(`coach_${coachId}`, JSON.stringify(c));
      setForm({
        firstName: c.firstName || '',
        lastName: c.lastName || '',
        email: c.email || '',
        phone: c.phone || c.phoneNumber || c.mobile || '',
      });
    }
  };

  useEffect(() => {
    if (!coachId) return;

    // Try sessionStorage first (set by the list page on "View Details" click)
    try {
      const cached = sessionStorage.getItem(`coach_${coachId}`);
      if (cached) {
        syncCoach(JSON.parse(cached));
        setLoading(false);
        return;
      }
    } catch (_) {}

    // Fallback: fetch from API
    fetchCoachById(coachId)
      .then(data => {
        if (!data) throw new Error('Coach not found');
        syncCoach(data);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [coachId]);

  const handleToggleActive = async () => {
    if (!coach) return;
    setActionLoading('activate');
    setFeedback(null);
    try {
      if (coach.isActive) {
        await deactivateCoach(coachId);
        syncCoach({ ...coach, isActive: false });
        setFeedback({ type: 'success', message: 'Coach deactivated successfully.' });
      } else {
        await activateCoach(coachId);
        syncCoach({ ...coach, isActive: true });
        setFeedback({ type: 'success', message: 'Coach activated successfully.' });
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
      const updated = await updateCoach(coachId, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      syncCoach({
        ...coach,
        ...updated,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      setEditOpen(false);
      setFeedback({ type: 'success', message: 'Coach details updated successfully.' });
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
      await deleteCoach(coachId);
      sessionStorage.removeItem(`coach_${coachId}`);
      router.push('/dashboard/Allcoaches');
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
      setConfirmDelete(false);
      setActionLoading(null);
    }
  };


  // ── Loading state ──
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <Loader2 size={40} className="animate-spin text-teal-500" />
        <p className="text-gray-400 text-sm font-medium">Loading coach profile…</p>
      </div>
    );
  }

  // ── Error state ──
  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-6">
        <AlertCircle size={48} className="text-red-400" />
        <p className="text-gray-700 font-semibold text-lg">Failed to load coach</p>
        <p className="text-gray-400 text-sm">{error}</p>
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
        >
          <ArrowLeft size={14} /> Go Back
        </button>
      </div>
    );
  }

  if (!coach) return null;

  const { score, checks } = calcProfileCompleteness(coach);
  const fullName = [coach.firstName, coach.lastName].filter(Boolean).join(' ') || 'Unnamed Coach';
  const priceINR = coach.pricePerSession?.INR?.amount;
  const priceUSD = coach.pricePerSession?.USD?.amount;
  const hasVideo = !!coach.introVideo?.url;
  const hasCerts = Array.isArray(coach.certificate) && coach.certificate.length > 0;

  return (
    <div className="min-h-screen">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* ── Back bar & Actions ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:border-teal-300 transition-all shadow-sm"
            >
              <ArrowLeft size={14} /> All Coaches
            </button>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <span>Coaches</span>
              <ChevronRight size={12} />
              <span className="text-gray-700 font-medium">{fullName}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setEditOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold hover:bg-teal-100 transition"
            >
              <Pencil size={13} /> Edit Coach
            </button>

            <button
              onClick={handleToggleActive}
              disabled={actionLoading === 'activate'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition disabled:opacity-50 ${
                coach.isActive
                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              {actionLoading === 'activate' ? (
                <Loader2 size={13} className="animate-spin" />
              ) : coach.isActive ? (
                <XCircle size={13} />
              ) : (
                <CheckCircle2 size={13} />
              )}
              {coach.isActive ? 'Deactivate' : 'Activate'}
            </button>

            <button
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold hover:bg-red-100 transition"
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
        </div>

        {/* ── Feedback Banner ── */}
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

        {/* ── Edit Form Card ── */}
        {editOpen && (
          <form onSubmit={handleUpdateSubmit} className="bg-white rounded-2xl shadow-sm border border-teal-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900">Edit Coach Information</h2>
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

        {/* ── Delete Confirmation ── */}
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

        {/* ── Hero Header ── */}
        <div className="bg-gradient-to-br from-teal-500 via-cyan-600 to-blue-600 rounded-3xl p-8 text-white shadow-xl shadow-teal-200/40 relative overflow-hidden">
          {/* decorative circles */}
          <div className="absolute -top-16 -right-16 w-56 h-56 bg-white/10 rounded-full" />
          <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-white/5 rounded-full" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-end gap-6">
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <CoachAvatar coach={coach} />
              {hasVideo && (
                <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center shadow-lg" title="Has intro video">
                  <Play size={12} className="text-white ml-0.5" />
                </div>
              )}
            </div>

            {/* Name + badges */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <StatusBadge isVerified={coach.isVerified} isActive={coach.isActive} />
                {hasCerts && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30">
                    <Award size={10} /> {coach.certificate.length} cert{coach.certificate.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-bold tracking-tight mb-1">{fullName}</h1>
              <p className="text-teal-100 text-sm flex items-center gap-1.5">
                <Mail size={13} /> {coach.email || '—'}
              </p>

              {/* Quick facts row */}
              <div className="flex flex-wrap gap-4 mt-4 text-sm text-white/80">
                {coach.experienceYear > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Briefcase size={13} className="text-teal-200" />
                    <span className="font-semibold text-white">{coach.experienceYear}</span> yr{coach.experienceYear !== 1 ? 's' : ''}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Clock size={13} className="text-teal-200" />
                  <span className="font-semibold text-white">{coach.sessionTime || 60}</span> min/session
                </span>
                <span className="flex items-center gap-1.5">
                  <Star size={13} className="text-amber-300 fill-amber-300" />
                  <span className="font-semibold text-white">{(coach.rating || 0).toFixed(1)}</span> rating
                </span>
                {coach.languages?.length > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Globe2 size={13} className="text-teal-200" />
                    {coach.languages.slice(0, 3).join(', ')}
                    {coach.languages.length > 3 && ` +${coach.languages.length - 3}`}
                  </span>
                )}
              </div>
            </div>

            {/* Refresh */}
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 px-3 py-2 bg-white/15 hover:bg-white/25 rounded-xl text-xs font-medium transition backdrop-blur-sm self-start"
            >
              <ArrowLeft size={13} /> Back
            </button>
          </div>
        </div>

        {/* ── Stats Row ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard icon={<Briefcase />} label="Experience" value={`${coach.experienceYear ?? '—'} yr`} bg="bg-teal-50" color="text-teal-600" />
          <StatCard icon={<Clock />} label="Session Length" value={`${coach.sessionTime || 60} min`} bg="bg-blue-50" color="text-blue-500" />
          <StatCard icon={<Star />} label="Rating" value={(coach.rating || 0).toFixed(1)} sub="out of 5" bg="bg-amber-50" color="text-amber-500" />
          <StatCard
            icon={<DollarSign />}
            label="Price / Session"
            value={priceINR != null ? `₹${priceINR}` : priceUSD != null ? `$${priceUSD}` : '—'}
            sub={priceINR != null && priceUSD != null ? `$${priceUSD} USD` : undefined}
            bg="bg-green-50"
            color="text-green-600"
          />
        </div>

        {/* ── Main 2-col grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Left column (2/3) ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Bio */}
            {coach.bio && (
              <SectionCard title="Bio" icon={<Info />}>
                <p className="text-sm text-gray-700 leading-relaxed">{coach.bio}</p>
              </SectionCard>
            )}

            {/* What I Do / Why I Work */}
            {(coach.what_do || coach.why_work) && (
              <SectionCard title="About" icon={<Info />}>
                <div className="space-y-4">
                  {coach.what_do && (
                    <div className="bg-teal-50 border border-teal-100 rounded-xl p-4">
                      <p className="text-xs font-semibold text-teal-600 uppercase tracking-wider mb-2">What I Do</p>
                      <p className="text-sm text-gray-700 leading-relaxed">{coach.what_do}</p>
                    </div>
                  )}
                  {coach.why_work && (
                    <div className="bg-cyan-50 border border-cyan-100 rounded-xl p-4">
                      <p className="text-xs font-semibold text-cyan-600 uppercase tracking-wider mb-2">Why I Work</p>
                      <p className="text-sm text-gray-700 leading-relaxed">{coach.why_work}</p>
                    </div>
                  )}
                </div>
              </SectionCard>
            )}

            {/* Specializations */}
            <SectionCard title="Specializations" icon={<Award />}>
              {coach.specialization?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {coach.specialization.map((spec, i) => {
                    const c = getSpecColor(spec);
                    return (
                      <span key={i} className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${c.bg} ${c.text} border ${c.border}`}>
                        <span className={`w-2 h-2 rounded-full ${c.dot}`} />
                        {spec}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-400 italic">No specializations listed</p>
              )}
            </SectionCard>

            {/* Media & Certificates */}
            <SectionCard title="Media & Certificates" icon={<Video />}>
              <div className="space-y-6">
                {/* Intro Video */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Play size={12} /> Intro Video
                  </p>
                  {hasVideo ? (
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3">
                      <video
                        src={coach.introVideo.url}
                        controls
                        className="w-full rounded-xl max-h-64 object-cover shadow"
                      />
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span className="truncate">{coach.introVideo.fileName}</span>
                        {coach.introVideo.sizeBytes && (
                          <span className="flex-shrink-0 ml-3">{(coach.introVideo.sizeBytes / 1024 / 1024).toFixed(1)} MB</span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 rounded-xl p-8 flex flex-col items-center justify-center gap-2 border border-dashed border-gray-200">
                      <Video size={28} className="text-gray-300" />
                      <p className="text-xs text-gray-400">No intro video uploaded</p>
                    </div>
                  )}
                </div>

                {/* Certificates */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Award size={12} /> Certificates ({coach.certificate?.length || 0})
                  </p>
                  {hasCerts ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {coach.certificate.map((cert, i) => (
                        <a
                          key={cert._id || i}
                          href={cert.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative bg-amber-50 border border-amber-100 rounded-xl overflow-hidden hover:border-amber-300 hover:shadow-md transition-all"
                        >
                          {cert.fileType?.startsWith('image/') ? (
                            <img
                              src={cert.url}
                              alt={cert.fileName}
                              className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={e => { e.target.style.display = 'none'; }}
                            />
                          ) : (
                            <div className="w-full h-28 flex items-center justify-center bg-amber-50">
                              <FileText size={32} className="text-amber-400" />
                            </div>
                          )}
                          <div className="px-3 py-2">
                            <p className="text-[11px] text-gray-600 truncate font-medium">{cert.fileName}</p>
                            <p className="text-[10px] text-gray-400">{cert.sizeBytes ? `${(cert.sizeBytes / 1024).toFixed(0)} KB` : ''}</p>
                          </div>
                          <div className="absolute top-2 right-2 bg-amber-500 text-white rounded px-1.5 py-0.5 text-[9px] font-bold opacity-0 group-hover:opacity-100 transition">Open</div>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-gray-50 rounded-xl p-8 flex flex-col items-center justify-center gap-2 border border-dashed border-gray-200">
                      <Award size={28} className="text-gray-300" />
                      <p className="text-xs text-gray-400">No certificates uploaded</p>
                    </div>
                  )}
                </div>
              </div>
            </SectionCard>

          </div>

          {/* ── Right column (1/3) ── */}
          <div className="space-y-6">

            {/* Profile Completeness */}
            <SectionCard title="Profile Completeness" icon={<BarChart3 />}>
              <div className="space-y-5">
                <CompletenessBar score={score} />
                {score < 100 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2">
                    <AlertCircle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700">
                      <strong>{100 - score}%</strong> away from a complete profile.
                    </p>
                  </div>
                )}
                <CompletenessChecklist checks={checks} />
              </div>
            </SectionCard>

            {/* Languages */}
            {coach.languages?.length > 0 && (
              <SectionCard title="Languages" icon={<Globe2 />}>
                <div className="flex flex-wrap gap-2">
                  {coach.languages.map((l, i) => (
                    <span key={i} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium border border-blue-100">
                      {l}
                    </span>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* Pricing */}
            {(priceINR != null || priceUSD != null) && (
              <SectionCard title="Pricing" icon={<DollarSign />}>
                <div className="space-y-3">
                  {priceINR != null && (
                    <div className="flex items-center justify-between bg-green-50 rounded-xl px-4 py-3 border border-green-100">
                      <span className="text-sm font-medium text-gray-600">INR</span>
                      <div className="text-right">
                        <span className="text-xl font-bold text-gray-900">₹{priceINR}</span>
                        {coach.pricePerSession?.INR?.is_override && (
                          <p className="text-[10px] text-gray-400">Custom rate</p>
                        )}
                      </div>
                    </div>
                  )}
                  {priceUSD != null && (
                    <div className="flex items-center justify-between bg-green-50 rounded-xl px-4 py-3 border border-green-100">
                      <span className="text-sm font-medium text-gray-600">USD</span>
                      <div className="text-right">
                        <span className="text-xl font-bold text-gray-900">${priceUSD?.toFixed(2)}</span>
                        {coach.pricePerSession?.USD?.is_override && (
                          <p className="text-[10px] text-gray-400">Custom rate</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </SectionCard>
            )}

            {/* Metadata */}
            <SectionCard title="Metadata" icon={<Hash />}>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-gray-400 font-medium flex-shrink-0">Coach ID</span>
                  <span className="text-gray-600 font-mono text-right break-all">{coach._id}</span>
                </div>
                {coach.firebaseId && (
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-gray-400 font-medium flex-shrink-0">Firebase ID</span>
                    <span className="text-gray-600 font-mono text-right break-all">{coach.firebaseId}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Joined</span>
                  <span className="text-gray-600 flex items-center gap-1"><Calendar size={10} /> {fmt(coach.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Updated</span>
                  <span className="text-gray-600 flex items-center gap-1"><Calendar size={10} /> {fmt(coach.updatedAt)}</span>
                </div>
              </div>
            </SectionCard>

          </div>
        </div>

        {/* ── Sessions Section placeholder ── */}
        {/* Add session history, upcoming sessions, etc. here */}

      </div>
    </div>
  );
}
