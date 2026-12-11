'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2, Shield, UserCog, CheckCircle2, AlertCircle,
  Loader2, Search, Check, X, Plus, ChevronRight, ChevronLeft,
  RefreshCw, Save, Users, Mail, ArrowRight, Sparkles, Lock,
  RotateCcw, Info, Zap
} from 'lucide-react';
import {
  getAllOrgs, getAllRoles, createRole,
  getAllPermissions, assignRolePermissions,
  getOrgAdmins, assignUserRole
} from '@/lib/corporateService';

// ─── Step Config ────────────────────────────────────────────────────────────
const STEPS = [
  { id: 1, label: 'Select Org',        icon: Building2, color: 'amber'  },
  { id: 2, label: 'Create / Pick Role', icon: Shield,    color: 'violet' },
  { id: 3, label: 'Set Permissions',    icon: Lock,      color: 'indigo' },
  { id: 4, label: 'Assign to Admin',    icon: UserCog,   color: 'emerald'},
];

const STEP_COLORS = {
  amber:   { ring: 'ring-amber-400',   bg: 'bg-amber-500',   text: 'text-amber-600',   light: 'bg-amber-50',   border: 'border-amber-200',   gradient: 'from-amber-500 to-orange-500'  },
  violet:  { ring: 'ring-violet-400',  bg: 'bg-violet-500',  text: 'text-violet-600',  light: 'bg-violet-50',  border: 'border-violet-200',  gradient: 'from-violet-500 to-purple-600' },
  indigo:  { ring: 'ring-indigo-400',  bg: 'bg-indigo-500',  text: 'text-indigo-600',  light: 'bg-indigo-50',  border: 'border-indigo-200',  gradient: 'from-indigo-500 to-violet-600' },
  emerald: { ring: 'ring-emerald-400', bg: 'bg-emerald-500', text: 'text-emerald-600', light: 'bg-emerald-50', border: 'border-emerald-200', gradient: 'from-emerald-500 to-teal-600'  },
};

// ─── Category helpers for permissions ───────────────────────────────────────
const getCategory = (code) => (code ? code.split('_')[0].toLowerCase() : 'other');

const CAT_COLORS = {
  nova:       'from-violet-500 to-purple-600',
  expert:     'from-amber-500 to-orange-600',
  selfie:     'from-pink-500 to-rose-600',
  community:  'from-blue-500 to-indigo-600',
  reflection: 'from-teal-500 to-emerald-600',
  event:      'from-rose-500 to-red-600',
  resource:   'from-lime-500 to-green-600',
  role:       'from-indigo-500 to-blue-600',
  other:      'from-slate-400 to-slate-600',
};

const catGradient = (code) => CAT_COLORS[getCategory(code)] || CAT_COLORS.other;

// ─── Toast ───────────────────────────────────────────────────────────────────
function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`fixed top-6 right-6 z-[100] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl backdrop-blur-md text-sm font-medium animate-slideIn ${
      toast.type === 'success' ? 'bg-emerald-500/90 text-white' : 'bg-red-500/90 text-white'
    }`}>
      {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
      {toast.text}
    </div>
  );
}

// ─── Step Indicator ──────────────────────────────────────────────────────────
function StepIndicator({ currentStep, completedSteps }) {
  return (
    <div className="flex items-center justify-between w-full max-w-2xl mx-auto px-4">
      {STEPS.map((step, idx) => {
        const isDone    = completedSteps.includes(step.id);
        const isActive  = currentStep === step.id;
        const isLocked  = !isDone && !isActive && step.id > currentStep;
        const Icon      = step.icon;
        const c         = STEP_COLORS[step.color];

        return (
          <React.Fragment key={step.id}>
            <div className="flex flex-col items-center gap-1.5">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                isDone   ? `bg-gradient-to-br ${c.gradient} border-transparent shadow-lg`
                : isActive ? `bg-white ${c.ring} ring-2 shadow-md`
                : 'bg-slate-100 border-slate-200'
              }`}>
                {isDone
                  ? <Check size={16} className="text-white" />
                  : <Icon size={16} className={isActive ? c.text : 'text-slate-400'} />}
              </div>
              <span className={`text-[10px] font-semibold text-center leading-tight max-w-[60px] ${
                isActive ? c.text : isDone ? 'text-slate-600' : 'text-slate-400'
              }`}>{step.label}</span>
            </div>
            {idx < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 rounded-full transition-all duration-500 ${
                completedSteps.includes(step.id) ? `bg-gradient-to-r ${STEP_COLORS[STEPS[idx + 1].color].gradient}` : 'bg-slate-200'
              }`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function RoleManagementPage() {
  const [step, setStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [toast, setToast] = useState(null);

  // Step 1 — Org
  const [orgs, setOrgs] = useState([]);
  const [loadingOrgs, setLoadingOrgs] = useState(true);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [orgSearch, setOrgSearch] = useState('');

  // Step 2 — Role
  const [roles, setRoles] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [roleSearch, setRoleSearch] = useState('');
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleCode, setNewRoleCode] = useState('');
  const [creatingRole, setCreatingRole] = useState(false);

  // Step 3 — Permissions
  const [permissions, setPermissions] = useState([]);
  const [loadingPerms, setLoadingPerms] = useState(true);
  const [selectedPerms, setSelectedPerms] = useState([]);
  const [permSearch, setPermSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [savingPerms, setSavingPerms] = useState(false);
  const [permsSaved, setPermsSaved] = useState(false);

  // Step 4 — Admin
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [adminSearch, setAdminSearch] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignmentDone, setAssignmentDone] = useState(false);

  // ── Toast helper ────────────────────────────────────────────────────────────
  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const markDone = (s) => setCompletedSteps(prev => [...new Set([...prev, s])]);

  // ── Step 1: Load orgs ───────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoadingOrgs(true);
      try {
        const data = await getAllOrgs();
        setOrgs(Array.isArray(data) ? data : []);
      } catch (e) { showToast('error', e.message); }
      finally { setLoadingOrgs(false); }
    })();
  }, [showToast]);

  // ── Step 2: Load roles when org changes ─────────────────────────────────────
  useEffect(() => {
    if (!selectedOrg) return;
    (async () => {
      setLoadingRoles(true);
      setSelectedRole(null);
      setSelectedPerms([]);
      setPermsSaved(false);
      setSelectedAdmin(null);
      setAssignmentDone(false);
      try {
        const data = await getAllRoles(selectedOrg._id);
        setRoles(Array.isArray(data) ? data : []);
      } catch (e) { showToast('error', e.message); }
      finally { setLoadingRoles(false); }
    })();
  }, [selectedOrg, showToast]);

  // ── Load permissions once ───────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoadingPerms(true);
      try {
        const data = await getAllPermissions();
        setPermissions(Array.isArray(data) ? data : []);
      } catch (e) { showToast('error', e.message); }
      finally { setLoadingPerms(false); }
    })();
  }, [showToast]);

  // ── Load admins when org is set ─────────────────────────────────────────────
  useEffect(() => {
    if (!selectedOrg) return;
    (async () => {
      setLoadingAdmins(true);
      try {
        const data = await getOrgAdmins(selectedOrg._id);
        setAdmins(Array.isArray(data) ? data : []);
      } catch (e) { showToast('error', e.message); }
      finally { setLoadingAdmins(false); }
    })();
  }, [selectedOrg, showToast]);

  // ── Create Role ─────────────────────────────────────────────────────────────
  const handleCreateRole = async () => {
    if (!newRoleName.trim() || !newRoleCode.trim()) return showToast('error', 'Fill in name and code');
    setCreatingRole(true);
    try {
      await createRole({ name: newRoleName.trim(), code: newRoleCode.trim().toUpperCase(), orgId: selectedOrg._id });
      showToast('success', `Role "${newRoleName}" created!`);
      setNewRoleName(''); setNewRoleCode(''); setShowCreateRole(false);
      const data = await getAllRoles(selectedOrg._id);
      setRoles(Array.isArray(data) ? data : []);
    } catch (e) { showToast('error', e.message); }
    finally { setCreatingRole(false); }
  };

  // ── Save Permissions ────────────────────────────────────────────────────────
  const handleSavePerms = async () => {
    if (!selectedRole) return showToast('error', 'No role selected');
    if (selectedPerms.length === 0) return showToast('error', 'Select at least one permission');
    setSavingPerms(true);
    try {
      await assignRolePermissions(selectedRole._id, selectedPerms);
      showToast('success', `${selectedPerms.length} permissions saved to "${selectedRole.name}"!`);
      setPermsSaved(true);
      markDone(3);
    } catch (e) { showToast('error', e.message); }
    finally { setSavingPerms(false); }
  };

  // ── Assign Role to Admin ────────────────────────────────────────────────────
  const handleAssign = async () => {
    if (!selectedAdmin || !selectedRole) return showToast('error', 'Select admin and role');
    setAssigning(true);
    try {
      await assignUserRole(selectedAdmin._id, selectedRole._id);
      showToast('success', `Role "${selectedRole.name}" assigned to ${selectedAdmin.email}!`);
      setAssignmentDone(true);
      markDone(4);
    } catch (e) { showToast('error', e.message); }
    finally { setAssigning(false); }
  };

  // ── Permission filtering & grouping ────────────────────────────────────────
  const filteredPerms = permissions.filter(p => {
    const q = permSearch.toLowerCase();
    return (
      (filterCat === 'all' || getCategory(p.code) === filterCat) &&
      (!q || p.name?.toLowerCase().includes(q) || p.code?.toLowerCase().includes(q))
    );
  });
  const permCategories = ['all', ...new Set(permissions.map(p => getCategory(p.code)))];
  const groupedPerms = filteredPerms.reduce((acc, p) => {
    const cat = getCategory(p.code);
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(p);
    return acc;
  }, {});

  const togglePerm = (code) => setSelectedPerms(prev =>
    prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
  );
  const toggleCatPerms = (cat) => {
    const codes = permissions.filter(p => getCategory(p.code) === cat).map(p => p.code);
    const allSel = codes.every(c => selectedPerms.includes(c));
    setSelectedPerms(prev => allSel ? prev.filter(c => !codes.includes(c)) : [...new Set([...prev, ...codes])]);
  };

  // ── Go to next step ─────────────────────────────────────────────────────────
  const goNext = () => {
    markDone(step);
    setStep(s => Math.min(s + 1, 4));
  };
  const goPrev = () => setStep(s => Math.max(s - 1, 1));

  // ── Filtered lists ──────────────────────────────────────────────────────────
  const filteredOrgs   = orgs.filter(o => !orgSearch   || o.name?.toLowerCase().includes(orgSearch.toLowerCase()));
  const filteredRoles  = roles.filter(r => !roleSearch  || r.name?.toLowerCase().includes(roleSearch.toLowerCase()) || r.code?.toLowerCase().includes(roleSearch.toLowerCase()));
  const filteredAdmins = admins.filter(a => !adminSearch || a.email?.toLowerCase().includes(adminSearch.toLowerCase()));

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/20 to-violet-50/30 p-4 md:p-6">
      <Toast toast={toast} />

      <div className="max-w-5xl mx-auto space-y-6">

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-white/60 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-2xl shadow-lg shadow-violet-200">
                <Shield size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
                  Role Management
                </h1>
                <p className="text-slate-500 text-sm mt-0.5">
                  Create roles, set their permissions & assign them to admins — all in one place
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {selectedOrg && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-semibold text-amber-700">
                  <Building2 size={12} />
                  {selectedOrg.name}
                </div>
              )}
              {selectedRole && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-violet-50 border border-violet-200 rounded-xl text-xs font-semibold text-violet-700">
                  <Shield size={12} />
                  {selectedRole.name}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Step Progress ───────────────────────────────────────────────────── */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-white/60 p-6">
          <StepIndicator currentStep={step} completedSteps={completedSteps} />
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            STEP 1 — SELECT ORG
        ══════════════════════════════════════════════════════════════════════ */}
        {step === 1 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-white/60 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-3 mb-1">
                <div className="p-2 bg-amber-50 rounded-xl"><Building2 size={18} className="text-amber-600" /></div>
                <h2 className="text-lg font-bold text-slate-800">Select Organization</h2>
                <span className="ml-auto text-xs text-slate-400">{orgs.length} orgs</span>
              </div>
              <p className="text-sm text-slate-500 ml-11">Choose which org you want to manage roles for</p>
            </div>

            <div className="p-6">
              {loadingOrgs ? (
                <div className="flex items-center gap-3 py-8 justify-center text-slate-500">
                  <Loader2 size={20} className="animate-spin" /> Loading organizations...
                </div>
              ) : (
                <>
                  <div className="relative mb-4">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={orgSearch} onChange={e => setOrgSearch(e.target.value)}
                      placeholder="Search organizations..."
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                    {filteredOrgs.map(org => {
                      const isSel = selectedOrg?._id === org._id;
                      return (
                        <button key={org._id} onClick={() => setSelectedOrg(org)}
                          className={`text-left p-4 rounded-xl border-2 transition-all duration-200 group ${
                            isSel ? 'border-amber-400 bg-amber-50/80 shadow-md shadow-amber-100' : 'border-slate-200 bg-white hover:border-amber-300 hover:shadow-sm'
                          }`}>
                          <div className="flex items-center gap-3">
                            {org.schoolLogo
                              ? <img src={org.schoolLogo} alt="" className="w-10 h-10 rounded-xl object-cover flex-shrink-0" />
                              : <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">{org.name?.[0] || 'O'}</div>
                            }
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-slate-800 truncate">{org.name}</p>
                              <p className="text-xs text-slate-500 truncate">{org.city}, {org.state}</p>
                              <code className="text-[10px] font-mono text-slate-400">{org.companyCode}</code>
                            </div>
                            {isSel && <div className="w-6 h-6 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0"><Check size={13} className="text-white" /></div>}
                          </div>
                        </button>
                      );
                    })}
                    {filteredOrgs.length === 0 && <p className="col-span-2 text-center py-8 text-slate-400 text-sm">No organizations found</p>}
                  </div>
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end">
              <button onClick={goNext} disabled={!selectedOrg}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-semibold text-sm shadow-lg shadow-amber-200 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-xl hover:-translate-y-0.5 transition-all">
                Continue <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            STEP 2 — CREATE / SELECT ROLE
        ══════════════════════════════════════════════════════════════════════ */}
        {step === 2 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-white/60 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-3 mb-1">
                <div className="p-2 bg-violet-50 rounded-xl"><Shield size={18} className="text-violet-600" /></div>
                <h2 className="text-lg font-bold text-slate-800">Create or Select a Role</h2>
                <span className="ml-auto text-xs text-slate-400">{roles.length} roles</span>
              </div>
              <p className="text-sm text-slate-500 ml-11">
                Pick an existing role from <strong>{selectedOrg?.name}</strong> or create a new one
              </p>
            </div>

            <div className="p-6 space-y-4">
              {/* Create New Role inline form */}
              {showCreateRole ? (
                <div className="p-4 bg-violet-50 border border-violet-200 rounded-2xl space-y-3">
                  <h3 className="text-sm font-bold text-violet-800 flex items-center gap-2"><Plus size={14} /> New Role</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Role Name *</label>
                      <input value={newRoleName} onChange={e => setNewRoleName(e.target.value)}
                        placeholder="e.g. Sub-admin"
                        className="w-full px-3 py-2 bg-white border border-violet-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-400 transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Role Code *</label>
                      <input value={newRoleCode} onChange={e => setNewRoleCode(e.target.value)}
                        placeholder="SUB-ADMIN"
                        className="w-full px-3 py-2 bg-white border border-violet-200 rounded-xl text-sm font-mono uppercase outline-none focus:ring-2 focus:ring-violet-400 transition-all" />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => { setShowCreateRole(false); setNewRoleName(''); setNewRoleCode(''); }}
                      className="flex-1 py-2 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition-all">
                      Cancel
                    </button>
                    <button onClick={handleCreateRole} disabled={creatingRole || !newRoleName.trim() || !newRoleCode.trim()}
                      className="flex-1 flex items-center justify-center gap-2 py-2 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl text-sm font-semibold shadow-md shadow-violet-200 disabled:opacity-50 transition-all">
                      {creatingRole ? <><Loader2 size={14} className="animate-spin" /> Creating...</> : <><Plus size={14} /> Create Role</>}
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowCreateRole(true)}
                  className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-violet-300 text-violet-600 rounded-2xl text-sm font-semibold hover:border-violet-400 hover:bg-violet-50/50 transition-all">
                  <Plus size={16} /> Create a New Role for {selectedOrg?.name}
                </button>
              )}

              {/* Existing Roles */}
              {loadingRoles ? (
                <div className="flex items-center gap-3 py-6 justify-center text-slate-500 text-sm">
                  <Loader2 size={16} className="animate-spin" /> Loading roles...
                </div>
              ) : roles.length > 0 ? (
                <>
                  {roles.length > 4 && (
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input value={roleSearch} onChange={e => setRoleSearch(e.target.value)}
                        placeholder="Search roles..."
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-400 transition-all" />
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
                    {filteredRoles.map(role => {
                      const isSel = selectedRole?._id === role._id;
                      return (
                        <button key={role._id} onClick={() => setSelectedRole(role)}
                          className={`text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                            isSel ? 'border-violet-400 bg-violet-50/80 shadow-md shadow-violet-100' : 'border-slate-200 bg-white hover:border-violet-300 hover:shadow-sm'
                          }`}>
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${role.enabled ? 'bg-emerald-400' : 'bg-slate-300'}`} />
                                <p className="text-sm font-bold text-slate-800 truncate">{role.name}</p>
                              </div>
                              <code className="text-[11px] font-mono text-slate-500 mt-1 bg-slate-100 px-2 py-0.5 rounded inline-block">{role.code}</code>
                              <p className="text-[10px] text-slate-400 mt-1">{role.permissions?.length || 0} permissions</p>
                            </div>
                            {isSel && <div className="w-5 h-5 bg-violet-500 rounded-md flex items-center justify-center flex-shrink-0 ml-2"><Check size={11} className="text-white" /></div>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : !showCreateRole && (
                <div className="text-center py-8 text-slate-400">
                  <Shield size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No roles yet — create one above!</p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-between">
              <button onClick={goPrev} className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition-all">
                <ChevronLeft size={16} /> Back
              </button>
              <button onClick={goNext} disabled={!selectedRole}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-semibold text-sm shadow-lg shadow-violet-200 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-xl hover:-translate-y-0.5 transition-all">
                Set Permissions <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            STEP 3 — SET PERMISSIONS
        ══════════════════════════════════════════════════════════════════════ */}
        {step === 3 && (
          <div className="space-y-4">
            {/* Context bar */}
            <div className="bg-indigo-50 border border-indigo-200 rounded-2xl px-5 py-3 flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2 text-indigo-700 font-semibold">
                <Shield size={14} /> Role: <span className="font-bold">{selectedRole?.name}</span>
                <code className="text-[11px] font-mono bg-indigo-100 px-1.5 py-0.5 rounded">{selectedRole?.code}</code>
              </div>
              <div className="ml-auto flex items-center gap-2 text-indigo-600 text-xs">
                <Sparkles size={12} /> {selectedPerms.length} permission{selectedPerms.length !== 1 ? 's' : ''} selected
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-white/60 overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-xl"><Lock size={18} className="text-indigo-600" /></div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">Assign Permissions to Role</h2>
                    <p className="text-sm text-slate-500">Check the permissions you want to grant to <strong>{selectedRole?.name}</strong></p>
                  </div>
                </div>
              </div>

              {/* Search + Category Filter */}
              <div className="px-6 pt-4 pb-2 space-y-3 border-b border-slate-100">
                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={permSearch} onChange={e => setPermSearch(e.target.value)}
                    placeholder="Search permissions..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-400 transition-all" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {permCategories.map(cat => (
                    <button key={cat} onClick={() => setFilterCat(cat)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                        filterCat === cat ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}>
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 pb-2">
                  <button onClick={() => setSelectedPerms(filteredPerms.length === selectedPerms.length && filteredPerms.length > 0 ? [] : filteredPerms.map(p => p.code))}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors">
                    {selectedPerms.length === filteredPerms.length && filteredPerms.length > 0 ? 'Deselect All' : 'Select All Visible'}
                  </button>
                  {selectedPerms.length > 0 && (
                    <button onClick={() => setSelectedPerms([])} className="text-xs font-semibold text-red-500 hover:text-red-700 flex items-center gap-1">
                      <X size={11} /> Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Permission grid grouped by category */}
              <div className="p-4 space-y-4 max-h-[400px] overflow-y-auto">
                {loadingPerms ? (
                  <div className="flex items-center gap-3 py-8 justify-center text-slate-500 text-sm">
                    <Loader2 size={16} className="animate-spin" /> Loading permissions...
                  </div>
                ) : Object.entries(groupedPerms).map(([cat, perms]) => (
                  <div key={cat} className="border border-slate-100 rounded-2xl overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full bg-gradient-to-r ${catGradient(cat + '_')}`} />
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">{cat}</span>
                        <span className="text-xs text-slate-400">({perms.length})</span>
                      </div>
                      <button onClick={() => toggleCatPerms(cat)} className="text-xs font-semibold text-indigo-500 hover:text-indigo-700 transition-colors">
                        {perms.every(p => selectedPerms.includes(p.code)) ? 'Deselect Group' : 'Select Group'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 p-3">
                      {perms.map(perm => {
                        const isSel = selectedPerms.includes(perm.code);
                        return (
                          <button key={perm._id || perm.code} onClick={() => togglePerm(perm.code)}
                            className={`group text-left p-3 rounded-xl border-2 transition-all duration-150 ${
                              isSel ? 'border-indigo-400 bg-indigo-50/80 shadow-sm shadow-indigo-100' : 'border-slate-200 bg-white hover:border-indigo-300'
                            }`}>
                            <div className="flex items-start gap-2">
                              <div className={`mt-0.5 w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                                isSel ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300 group-hover:border-indigo-400'
                              }`}>
                                {isSel && <Check size={10} className="text-white" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-slate-800 truncate">{perm.name}</p>
                                <p className="text-[10px] font-mono text-slate-400 truncate">{perm.code}</p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {!loadingPerms && Object.keys(groupedPerms).length === 0 && (
                  <div className="text-center py-8 text-slate-400"><Lock size={32} className="mx-auto mb-2 opacity-30" /><p className="text-sm">No permissions match</p></div>
                )}
              </div>

              <div className="px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-sm text-slate-500">
                  {permsSaved
                    ? <span className="flex items-center gap-2 text-emerald-600 font-semibold"><CheckCircle2 size={16} /> Permissions saved! You can still adjust & re-save.</span>
                    : <span>{selectedPerms.length} permission{selectedPerms.length !== 1 ? 's' : ''} selected</span>}
                </div>
                <div className="flex gap-3">
                  <button onClick={goPrev} className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition-all">
                    <ChevronLeft size={16} /> Back
                  </button>
                  <button onClick={handleSavePerms} disabled={savingPerms || selectedPerms.length === 0}
                    className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-200 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-xl hover:-translate-y-0.5 transition-all">
                    {savingPerms ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : <><Save size={14} /> Save Permissions</>}
                  </button>
                  <button onClick={goNext} disabled={!permsSaved}
                    className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-emerald-200 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-xl hover:-translate-y-0.5 transition-all">
                    Assign Admin <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            STEP 4 — ASSIGN TO ADMIN
        ══════════════════════════════════════════════════════════════════════ */}
        {step === 4 && (
          <div className="space-y-4">
            {/* Context bar */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3 flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2 text-emerald-700">
                <Building2 size={14} /> <span className="font-bold">{selectedOrg?.name}</span>
              </div>
              <ArrowRight size={14} className="text-slate-400" />
              <div className="flex items-center gap-2 text-violet-700">
                <Shield size={14} /> <span className="font-bold">{selectedRole?.name}</span>
                <span className="text-emerald-600 text-xs font-semibold">({selectedPerms.length} perms)</span>
              </div>
              <ArrowRight size={14} className="text-slate-400" />
              <div className="text-slate-500 font-medium">→ assign to admin</div>
            </div>

            {assignmentDone ? (
              /* ── Success State ────────────────────────────────────────────── */
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-white/60 p-10 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-200">
                  <CheckCircle2 size={32} className="text-white" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">All Done! 🎉</h2>
                <p className="text-slate-500 text-sm mb-1">
                  Role <strong className="text-violet-700">{selectedRole?.name}</strong> has been assigned to{' '}
                  <strong className="text-emerald-700">{selectedAdmin?.email}</strong>
                </p>
                <p className="text-slate-400 text-xs mb-6">with {selectedPerms.length} permission{selectedPerms.length !== 1 ? 's' : ''} configured</p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button onClick={() => { setStep(2); setSelectedRole(null); setSelectedPerms([]); setPermsSaved(false); setSelectedAdmin(null); setAssignmentDone(false); setCompletedSteps([1]); }}
                    className="flex items-center gap-2 px-5 py-2.5 bg-violet-50 border border-violet-200 text-violet-700 rounded-xl text-sm font-semibold hover:bg-violet-100 transition-all">
                    <RotateCcw size={14} /> Configure Another Role
                  </button>
                  <button onClick={() => { setSelectedAdmin(null); setAssignmentDone(false); }}
                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-semibold hover:bg-emerald-100 transition-all">
                    <UserCog size={14} /> Assign Same Role to Another Admin
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-white/60 overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="p-2 bg-emerald-50 rounded-xl"><UserCog size={18} className="text-emerald-600" /></div>
                    <h2 className="text-lg font-bold text-slate-800">Assign Role to Admin</h2>
                    <span className="ml-auto text-xs text-slate-400">{admins.length} admins</span>
                  </div>
                  <p className="text-sm text-slate-500 ml-11">
                    Select which admin in <strong>{selectedOrg?.name}</strong> should get the <strong>{selectedRole?.name}</strong> role
                  </p>
                </div>

                <div className="p-6">
                  {loadingAdmins ? (
                    <div className="flex items-center gap-3 py-8 justify-center text-slate-500 text-sm">
                      <Loader2 size={16} className="animate-spin" /> Loading admins...
                    </div>
                  ) : (
                    <>
                      {admins.length > 4 && (
                        <div className="relative mb-4">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input value={adminSearch} onChange={e => setAdminSearch(e.target.value)}
                            placeholder="Search admins by email..."
                            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-400 transition-all" />
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
                        {filteredAdmins.map(admin => {
                          const isSel = selectedAdmin?._id === admin._id;
                          return (
                            <button key={admin._id} onClick={() => setSelectedAdmin(admin)}
                              className={`text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                                isSel ? 'border-emerald-400 bg-emerald-50/80 shadow-md shadow-emerald-100' : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm'
                              }`}>
                              <div className="flex items-start gap-3">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                                  {admin.email?.[0]?.toUpperCase() || 'A'}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-slate-800 truncate flex items-center gap-1">
                                    <Mail size={10} className="text-slate-400 flex-shrink-0" /> {admin.email}
                                  </p>
                                  <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                    admin.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                                  }`}>{admin.isActive ? 'Active' : 'Inactive'}</span>
                                </div>
                                {isSel && <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0"><Check size={11} className="text-white" /></div>}
                              </div>
                            </button>
                          );
                        })}
                        {filteredAdmins.length === 0 && (
                          <div className="col-span-full text-center py-8 text-slate-400">
                            <Users size={28} className="mx-auto mb-2 opacity-30" />
                            <p className="text-sm">No admins found</p>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                <div className="px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-sm text-slate-500">
                    {selectedAdmin
                      ? <span>Assign <strong className="text-violet-700">{selectedRole?.name}</strong> → <strong className="text-emerald-700">{selectedAdmin.email}</strong></span>
                      : <span className="text-slate-400">Select an admin above</span>}
                  </div>
                  <div className="flex gap-3">
                    <button onClick={goPrev} className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition-all">
                      <ChevronLeft size={16} /> Back
                    </button>
                    <button onClick={handleAssign} disabled={assigning || !selectedAdmin}
                      className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-emerald-200 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-xl hover:-translate-y-0.5 transition-all">
                      {assigning ? <><Loader2 size={14} className="animate-spin" /> Assigning...</> : <><UserCog size={14} /> Assign Role</>}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      <style jsx>{`
        @keyframes slideIn {
          from { transform: translateX(100px); opacity: 0; }
          to   { transform: translateX(0); opacity: 1; }
        }
        .animate-slideIn { animation: slideIn 0.3s ease-out; }
      `}</style>
    </div>
  );
}
