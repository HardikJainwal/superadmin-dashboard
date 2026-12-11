'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Save,
  X,
  RefreshCw,
  ClipboardList,
  Layers,
  Globe,
  Calendar,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Trash2,
  List,
  AlignLeft,
  BarChart3,
  CalendarDays,
  Edit3,
  Building2,
  Loader2
} from 'lucide-react';
import { getSurveys, createSurvey, updateSurvey, deleteSurvey } from '@/lib/surveyService';
import { getAllOrgs } from '@/lib/corporateService';

const SurveysPage = () => {
  // Survey lists & pagination state
  const [surveys, setSurveys] = useState([]);
  const [fetchingSurveys, setFetchingSurveys] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit] = useState(10);

  // Organizations state for ORG scope
  const [orgs, setOrgs] = useState([]);
  const [fetchingOrgs, setFetchingOrgs] = useState(false);

  // Form modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSurveyId, setEditingSurveyId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Form data state
  const [formData, setFormData] = useState({
    title: '',
    question: '',
    options: ['Excellent', 'Good', 'Average', 'Poor'],
    scope: 'GLOBAL',
    schoolId: '',
    targetType: 'ALL',
    priority: 'NORMAL',
    frequencyType: 'ONCE',
    intervalHours: '',
    startsAt: '',
    endsAt: ''
  });

  const [newOptionText, setNewOptionText] = useState('');

  // Fetch surveys from service
  const fetchSurveysList = async (page = 1) => {
    setFetchingSurveys(true);
    try {
      const data = await getSurveys(page, limit);
      // Backend return format check (can be array or paginated object)
      let surveyData = [];
      if (Array.isArray(data)) {
        surveyData = data;
        setTotalCount(data.length);
        setTotalPages(1);
      } else if (data.data && Array.isArray(data.data)) {
        surveyData = data.data;
        setTotalCount(data.total || data.data.length);
        setTotalPages(data.totalPages || 1);
        if (data.page) setCurrentPage(data.page);
      } else if (data.results && Array.isArray(data.results)) {
        surveyData = data.results;
        setTotalCount(data.total || data.results.length);
        setTotalPages(data.totalPages || 1);
        if (data.page) setCurrentPage(data.page);
      } else if (data.surveys && Array.isArray(data.surveys)) {
        surveyData = data.surveys;
        setTotalCount(data.total || data.surveys.length);
        setTotalPages(data.totalPages || 1);
      }

      setSurveys(surveyData);
    } catch (error) {
      console.error('Error fetching surveys:', error);
      showFeedback('error', 'Error fetching surveys: ' + error.message);
      setSurveys([]);
    } finally {
      setFetchingSurveys(false);
    }
  };

  const fetchOrgsList = async () => {
    setFetchingOrgs(true);
    try {
      const data = await getAllOrgs();
      setOrgs(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching orgs:', error);
    } finally {
      setFetchingOrgs(false);
    }
  };

  useEffect(() => {
    fetchSurveysList(1);
    fetchOrgsList();
  }, []);

  const showFeedback = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleOptionChange = (index, value) => {
    setFormData((prev) => {
      const updatedOptions = [...prev.options];
      updatedOptions[index] = value;
      return { ...prev, options: updatedOptions };
    });
  };

  const addOption = () => {
    const text = newOptionText.trim();
    if (!text) {
      showFeedback('error', 'Option text cannot be empty');
      return;
    }
    if (formData.options.includes(text)) {
      showFeedback('error', 'This option already exists');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      options: [...prev.options, text]
    }));
    setNewOptionText('');
  };

  const removeOption = (indexToRemove) => {
    if (formData.options.length <= 2) {
      showFeedback('error', 'A survey must have at least 2 options');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      options: prev.options.filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const resetForm = () => {
    setFormData({
      title: '',
      question: '',
      options: ['Excellent', 'Good', 'Average', 'Poor'],
      scope: 'GLOBAL',
      schoolId: '',
      targetType: 'ALL',
      priority: 'NORMAL',
      frequencyType: 'ONCE',
      intervalHours: '',
      startsAt: '',
      endsAt: ''
    });
    setNewOptionText('');
    setEditingSurveyId(null);
    setIsFormOpen(false);
  };

  const handleEditClick = (survey) => {
    const toLocalDatetime = (isoStr) => {
      if (!isoStr) return '';
      try {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return '';
        const offset = d.getTimezoneOffset();
        const local = new Date(d.getTime() - offset * 60000);
        return local.toISOString().slice(0, 16);
      } catch {
        return '';
      }
    };

    setFormData({
      title: survey.title || '',
      question: survey.question || '',
      options: survey.options || ['Excellent', 'Good', 'Average', 'Poor'],
      scope: survey.scope || 'GLOBAL',
      schoolId: survey.schoolId || survey.school || '',
      targetType: survey.targetType || 'ALL',
      priority: survey.priority || 'NORMAL',
      frequencyType: survey.frequencyType || 'ONCE',
      intervalHours: survey.intervalHours || '',
      startsAt: toLocalDatetime(survey.startsAt),
      endsAt: toLocalDatetime(survey.endsAt)
    });
    setEditingSurveyId(survey._id || survey.id);
    setIsFormOpen(true);
  };

  const handleDeleteSurvey = async (surveyId) => {
    if (!window.confirm('Are you sure you want to delete this survey?')) return;
    setFetchingSurveys(true);
    try {
      await deleteSurvey(surveyId);
      showFeedback('success', 'Survey deleted successfully!');
      fetchSurveysList(currentPage);
    } catch (error) {
      showFeedback('error', error.message || 'Failed to delete survey');
      setFetchingSurveys(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validations
    if (!formData.title.trim()) {
      showFeedback('error', 'Survey Title is required');
      return;
    }
    if (!formData.question.trim()) {
      showFeedback('error', 'Survey Question is required');
      return;
    }
    const cleanOptions = formData.options.map(opt => opt.trim()).filter(Boolean);
    if (cleanOptions.length < 2) {
      showFeedback('error', 'At least 2 non-empty options are required');
      return;
    }
    if (formData.scope === 'ORG' && !formData.schoolId) {
      showFeedback('error', 'Please select an Organization for ORG scope');
      return;
    }
    if (formData.frequencyType === 'CUSTOM' && (!formData.intervalHours || Number(formData.intervalHours) <= 0)) {
      showFeedback('error', 'Please enter valid Interval Hours for CUSTOM frequency');
      return;
    }
    if (!formData.startsAt) {
      showFeedback('error', 'Start Date & Time is required');
      return;
    }
    if (!formData.endsAt) {
      showFeedback('error', 'End Date & Time is required');
      return;
    }

    const start = new Date(formData.startsAt);
    const end = new Date(formData.endsAt);

    if (end <= start) {
      showFeedback('error', 'End Date & Time must be after Start Date & Time');
      return;
    }

    setLoading(true);

    const payload = {
      title: formData.title.trim(),
      question: formData.question.trim(),
      options: cleanOptions,
      scope: formData.scope,
      targetType: formData.targetType,
      priority: formData.priority,
      frequencyType: formData.frequencyType,
      startsAt: start.toISOString(),
      endsAt: end.toISOString()
    };

    if (formData.scope === 'ORG' && formData.schoolId) {
      payload.schoolId = formData.schoolId;
    }

    if (formData.frequencyType === 'CUSTOM' && formData.intervalHours) {
      payload.intervalHours = Number(formData.intervalHours);
    }

    try {
      if (editingSurveyId) {
        await updateSurvey(editingSurveyId, payload);
        showFeedback('success', 'Survey updated successfully!');
      } else {
        await createSurvey(payload);
        showFeedback('success', 'Survey created successfully!');
      }
      resetForm();
      fetchSurveysList(1); // Refresh list
    } catch (error) {
      showFeedback('error', error.message || (editingSurveyId ? 'Failed to update survey' : 'Failed to create survey'));
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    fetchSurveysList(newPage);
  };

  const formatDateString = (isoStr) => {
    if (!isoStr) return '';
    const date = new Date(isoStr);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPriorityBadgeStyles = (priority) => {
    switch (priority) {
      case 'CRITICAL':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'HIGH':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'NORMAL':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'LOW':
        return 'bg-slate-50 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-850 flex items-center gap-3">
              <div className="p-2.5 bg-purple-100 text-purple-600 rounded-xl">
                <ClipboardList size={24} />
              </div>
              Survey Management
            </h1>
            <p className="text-slate-500 text-xs md:text-sm mt-1">
              Create and manage pulse surveys to collect feedback from organizations and employees
            </p>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <button
              onClick={() => fetchSurveysList(currentPage)}
              disabled={fetchingSurveys}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2.5 rounded-xl text-sm transition-all disabled:opacity-50"
            >
              <RefreshCw size={16} className={fetchingSurveys ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              onClick={() => setIsFormOpen(true)}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-md shadow-purple-500/10 hover:shadow-purple-500/20 active:scale-[0.98] transition-all"
            >
              <Plus size={18} />
              Add Survey
            </button>
          </div>
        </div>

        {/* Message Alert Banner */}
        {message.text && (
          <div
            className={`p-4 rounded-xl text-sm font-semibold border shadow-sm flex items-center gap-2.5 transition-all duration-300 animate-in fade-in slide-in-from-top-4 ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 size={18} className="text-emerald-500 flex-shrink-0" />
            ) : (
              <AlertCircle size={18} className="text-rose-500 flex-shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <ClipboardList size={22} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Surveys</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{totalCount}</h3>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Globe size={22} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Global Surveys</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-0.5">
                {surveys.filter(s => s.scope === 'GLOBAL').length}
              </h3>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Layers size={22} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Organization Surveys</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-0.5">
                {surveys.filter(s => s.scope === 'ORG').length}
              </h3>
            </div>
          </div>
        </div>

        {/* Surveys Content Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Sparkles size={18} className="text-purple-600" />
                Active Surveys
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">List of live, draft, and completed corporate surveys</p>
            </div>
            {fetchingSurveys && (
              <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-3 py-1 rounded-full animate-pulse flex items-center gap-1.5">
                <RefreshCw size={12} className="animate-spin" /> Fetching...
              </span>
            )}
          </div>

          {/* Empty State */}
          {!fetchingSurveys && surveys.length === 0 ? (
            <div className="py-16 text-center bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-200 space-y-3">
              <ClipboardList size={40} className="text-slate-300 mx-auto" />
              <p className="text-base font-semibold text-slate-650">No surveys found</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">Create a survey using the &quot;Add Survey&quot; button above to start collecting responses.</p>
            </div>
          ) : fetchingSurveys && surveys.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="animate-spin rounded-full h-10 w-10 border-2 border-purple-600 border-t-transparent mx-auto"></div>
              <p className="text-sm font-semibold text-slate-500">Loading surveys...</p>
            </div>
          ) : (
            /* Cards Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {surveys.map((survey) => (
                <div
                  key={survey._id || survey.id}
                  className="group bg-white rounded-2xl border border-slate-250 p-5 hover:shadow-lg hover:border-purple-300 transition-all duration-350 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Badges, tags, and action buttons */}
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex flex-wrap gap-2">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase border ${getPriorityBadgeStyles(survey.priority)}`}>
                          {survey.priority}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase border ${
                          survey.scope === 'GLOBAL'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-purple-50 text-purple-700 border-purple-200'
                        }`}>
                          {survey.scope}
                        </span>
                        {survey.scope === 'ORG' && (survey.schoolId || survey.school) && (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 rounded-md max-w-[160px] truncate" title={orgs.find(o => (o._id || o.id) === (survey.schoolId || survey.school))?.name || (survey.schoolId || survey.school)}>
                            {orgs.find(o => (o._id || o.id) === (survey.schoolId || survey.school))?.name || `Org: ${(survey.schoolId || survey.school).slice(-6)}`}
                          </span>
                        )}
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 rounded-md uppercase">
                          {survey.targetType}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-655 rounded-md">
                          {survey.frequencyType === 'CUSTOM' && survey.intervalHours
                            ? `EVERY ${survey.intervalHours} HRS`
                            : survey.frequencyType}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => handleEditClick(survey)}
                          className="p-1.5 text-slate-450 hover:text-purple-650 hover:bg-purple-50 rounded-lg transition-colors"
                          title="Edit Survey"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteSurvey(survey._id || survey.id)}
                          className="p-1.5 text-slate-450 hover:text-rose-650 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Survey"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Question Details */}
                    <div>
                      <h3 className="text-base font-bold text-slate-800 group-hover:text-purple-700 transition-colors line-clamp-1">
                        {survey.title}
                      </h3>
                      <p className="text-xs text-slate-450 mt-1 font-semibold flex items-start gap-1">
                        <AlignLeft size={13} className="mt-0.5 text-slate-400 flex-shrink-0" />
                        <span className="line-clamp-2">{survey.question}</span>
                      </p>
                    </div>

                    {/* Options Showcase (Styled like survey progress) */}
                    <div className="space-y-2 pt-2">
                      {survey.options?.map((option, idx) => (
                        <div key={idx} className="relative flex items-center justify-between px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                          <span className="text-xs font-semibold text-slate-700">{option}</span>
                          <span className="text-[10px] text-slate-400 font-bold font-mono">Choice {idx + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dates Section */}
                  <div className="border-t border-slate-100 mt-5 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5 font-medium">
                      <CalendarDays size={13} className="text-slate-400" />
                      <span>Starts: {formatDateString(survey.startsAt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-medium">
                      <Clock size={13} className="text-slate-400" />
                      <span>Ends: {formatDateString(survey.endsAt)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-5 mt-4">
              <span className="text-xs text-slate-500 font-medium">
                Page {currentPage} of {totalPages} ({totalCount} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-40 disabled:hover:bg-slate-100"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="p-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-40 disabled:hover:bg-slate-100"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Create Survey Modal Form */}
        {isFormOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 animate-in zoom-in-95 duration-200">
              <div className="p-6">
                
                {/* Modal Header */}
                <div className="flex justify-between items-center mb-6 border-b border-slate-150 pb-4">
                  <h2 className="text-xl font-bold text-slate-805 flex items-center gap-2">
                    <ClipboardList className="text-purple-600" size={20} />
                    {editingSurveyId ? 'Edit Survey' : 'Create New Survey'}
                  </h2>
                  <button
                    onClick={resetForm}
                    className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Modal Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  
                  {/* Title */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Survey Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g. Employee Engagement Feedback"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                    />
                  </div>

                  {/* Question */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Survey Question <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      name="question"
                      value={formData.question}
                      onChange={handleInputChange}
                      required
                      rows="2.5"
                      placeholder="e.g. How satisfied are you with the support provided by your coach this week?"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all resize-none"
                    />
                  </div>

                  {/* Options Dynamic Builder */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Answer Choices / Options <span className="text-rose-500">*</span>
                    </label>
                    
                    <div className="space-y-2 mb-3">
                      {formData.options.map((option, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={option}
                            onChange={(e) => handleOptionChange(index, e.target.value)}
                            required
                            placeholder={`Choice ${index + 1}`}
                            className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-550 outline-none transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => removeOption(index)}
                            disabled={formData.options.length <= 2}
                            className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-40 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Add Option Input Row */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newOptionText}
                        onChange={(e) => setNewOptionText(e.target.value)}
                        placeholder="Add new choice..."
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addOption();
                          }
                        }}
                        className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-550 outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={addOption}
                        className="px-4 py-2 bg-purple-50 text-purple-700 font-bold border border-purple-200 rounded-xl hover:bg-purple-100 text-xs transition-colors"
                      >
                        Add Choice
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Minimum 2 options are required.</p>
                  </div>

                  {/* Scope & Target Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Scope <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="scope"
                        value={formData.scope}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                      >
                        <option value="GLOBAL">GLOBAL</option>
                        <option value="ORG">ORG</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Target Type <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="targetType"
                        value={formData.targetType}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                      >
                        <option value="ALL">ALL</option>
                        <option value="GROUPS">GROUPS</option>
                        <option value="EMPLOYEES">EMPLOYEES</option>
                      </select>
                    </div>
                  </div>

                  {/* Organization Selector - Only visible when Scope is ORG */}
                  {formData.scope === 'ORG' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                        <Building2 size={14} className="text-purple-600" />
                        Select Organization <span className="text-rose-500">*</span>
                      </label>
                      {fetchingOrgs ? (
                        <div className="flex items-center gap-2 text-xs text-slate-500 py-2.5 px-4 bg-slate-50 rounded-xl border border-slate-200">
                          <Loader2 size={14} className="animate-spin text-purple-600" />
                          Loading organizations...
                        </div>
                      ) : (
                        <select
                          name="schoolId"
                          value={formData.schoolId}
                          onChange={handleInputChange}
                          required={formData.scope === 'ORG'}
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                        >
                          <option value="">Select an organization...</option>
                          {orgs.map((org) => (
                            <option key={org._id || org.id} value={org._id || org.id}>
                              {org.name} {org.companyCode ? `(${org.companyCode})` : ''}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {/* Priority & Frequency Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Priority <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="priority"
                        value={formData.priority}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                      >
                        <option value="NORMAL">NORMAL</option>
                        <option value="LOW">LOW</option>
                        <option value="HIGH">HIGH</option>
                        <option value="CRITICAL">CRITICAL</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Frequency Type <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="frequencyType"
                        value={formData.frequencyType}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                      >
                        <option value="ONCE">ONCE</option>
                        <option value="EVERY_7_DAYS">EVERY 7 DAYS</option>
                        <option value="CUSTOM">CUSTOM</option>
                      </select>
                    </div>
                  </div>

                  {/* Interval Hours - Only visible when Frequency Type is CUSTOM */}
                  {formData.frequencyType === 'CUSTOM' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                        <Clock size={14} className="text-purple-600" />
                        Interval Hours <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        name="intervalHours"
                        value={formData.intervalHours}
                        onChange={handleInputChange}
                        min="1"
                        placeholder="e.g. 48"
                        required={formData.frequencyType === 'CUSTOM'}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">Specify how many hours between pulse triggers (e.g. 48 for 48 hours).</p>
                    </div>
                  )}

                  {/* Starts At & Ends At */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Starts At <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        name="startsAt"
                        value={formData.startsAt}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Ends At <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        name="endsAt"
                        value={formData.endsAt}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                      />
                    </div>
                  </div>

                  {/* Modal Footer Actions */}
                  <div className="flex gap-3 pt-6 border-t border-slate-100 mt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white py-2.5 px-4 rounded-xl text-sm font-bold shadow-md shadow-purple-500/10 hover:shadow-purple-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                      <Save size={18} />
                      {loading 
                        ? (editingSurveyId ? 'Updating...' : 'Creating...') 
                        : (editingSurveyId ? 'Save Changes' : 'Create Survey')
                      }
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-5 py-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 text-sm font-semibold text-slate-600 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>

                </form>

              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default SurveysPage;
