'use client'
import React, { useState, useEffect } from 'react';
import {
  FileText, BarChart3, Image as ImageIcon, X, Plus, Upload, RefreshCw,
  MessageSquare, Users, CheckCircle2, Send, Building2, Globe, Pencil, Trash2, AlertCircle
} from 'lucide-react';
import {
  createPost,
  getCommunityGroups,
  createCommunityGroup,
  updateCommunityGroup,
  deleteCommunityGroup
} from '@/lib/corporateCommunity';

/* ---------- Reusable modal ---------- */
const Modal = ({ title, onClose, busy = false, children }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [busy, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-50"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

const CorporateCommunity = () => {
  /* ---------- Post state ---------- */
  const [postType, setPostType] = useState('text');
  const [message, setMessage] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [schoolId, setSchoolId] = useState('');
  const [postScope, setPostScope] = useState('global');
  const [loading, setLoading] = useState(false);

  /* ---------- Groups state ---------- */
  const [availableGroups, setAvailableGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  /* ---------- Group modal state ---------- */
  const [groupModal, setGroupModal] = useState(null); // { mode: 'create' | 'edit', group? }
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupCoverImage, setGroupCoverImage] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [savingGroup, setSavingGroup] = useState(false);
  const [groupModalError, setGroupModalError] = useState('');

  /* ---------- Delete modal state ---------- */
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingGroup, setDeletingGroup] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  /* ---------- Toast ---------- */
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', text }

  const showToast = (type, text) => setToast({ type, text });

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    fetchCommunityGroups();
  }, []);

  // Local preview for newly picked cover image
  useEffect(() => {
    if (!groupCoverImage) {
      setCoverPreview(null);
      return;
    }
    const url = URL.createObjectURL(groupCoverImage);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [groupCoverImage]);

  const fetchCommunityGroups = async () => {
    setLoadingGroups(true);
    try {
      const result = await getCommunityGroups();
      if (result.success) {
        setAvailableGroups(result.data || []);
      } else {
        showToast('error', result.error || 'Failed to fetch groups');
        setAvailableGroups([]);
      }
    } catch (error) {
      showToast('error', 'Failed to fetch groups');
      setAvailableGroups([]);
    }
    setLoadingGroups(false);
  };

  /* ---------- Group modal handlers ---------- */
  const resetGroupForm = () => {
    setGroupName('');
    setGroupDescription('');
    setGroupCoverImage(null);
    setGroupModalError('');
  };

  const openCreateGroup = () => {
    resetGroupForm();
    setGroupModal({ mode: 'create' });
  };

  const openEditGroup = (group) => {
    setGroupName(group.name || '');
    setGroupDescription(group.description || '');
    setGroupCoverImage(null);
    setGroupModalError('');
    setGroupModal({ mode: 'edit', group });
  };

  const closeGroupModal = () => {
    if (savingGroup) return;
    setGroupModal(null);
    resetGroupForm();
  };

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    setGroupModalError('');

    if (!groupName.trim() || !groupDescription.trim()) {
      setGroupModalError('Group name and description are required');
      return;
    }

    const isEdit = groupModal?.mode === 'edit';
    setSavingGroup(true);

    try {
      const result = isEdit
        ? await updateCommunityGroup(
            groupModal.group._id,
            groupName.trim(),
            groupDescription.trim(),
            groupCoverImage
          )
        : await createCommunityGroup(
            groupName.trim(),
            groupDescription.trim(),
            groupCoverImage
          );

      if (result.success) {
        showToast('success', isEdit ? 'Group updated successfully' : 'Group created successfully');
        setGroupModal(null);
        resetGroupForm();
        await fetchCommunityGroups();
      } else {
        setGroupModalError(result.error || `Failed to ${isEdit ? 'update' : 'create'} group`);
      }
    } catch (error) {
      setGroupModalError(error.message || `Failed to ${isEdit ? 'update' : 'create'} group`);
    } finally {
      setSavingGroup(false);
    }
  };

  /* ---------- Delete modal handlers ---------- */
  const openDeleteGroup = (group) => {
    setDeleteError('');
    setDeleteTarget(group);
  };

  const closeDeleteModal = () => {
    if (deletingGroup) return;
    setDeleteTarget(null);
    setDeleteError('');
  };

  const confirmDeleteGroup = async () => {
    if (!deleteTarget) return;
    setDeletingGroup(true);
    setDeleteError('');

    try {
      const result = await deleteCommunityGroup(deleteTarget._id);

      if (result.success) {
        showToast('success', `"${deleteTarget.name}" deleted`);
        setSelectedGroups((prev) => prev.filter((id) => id !== deleteTarget._id));
        setDeleteTarget(null);
        await fetchCommunityGroups();
      } else {
        setDeleteError(result.error || 'Failed to delete group');
      }
    } catch (error) {
      setDeleteError(error.message || 'Failed to delete group');
    } finally {
      setDeletingGroup(false);
    }
  };

  /* ---------- Post handlers ---------- */
  const handleGroupToggle = (groupId) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const addPollOption = () => setPollOptions([...pollOptions, '']);

  const removePollOption = (index) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== index));
    }
  };

  const handlePollOptionChange = (index, value) => {
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    setPollOptions(newOptions);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview(null);
    const fileInput = document.getElementById('imageInput');
    if (fileInput) fileInput.value = '';
  };

  const resetForm = () => {
    setMessage('');
    setPollOptions(['', '']);
    setImage(null);
    setImagePreview(null);
    setSelectedGroups([]);
    setPostType('text');
    setSchoolId('');
    setPostScope('global');
    const fileInput = document.getElementById('imageInput');
    if (fileInput) fileInput.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setToast(null);

    try {
      if (!message.trim()) {
        showToast('error', 'Message is required');
        return;
      }

      if (postScope === 'school' && !schoolId.trim()) {
        showToast('error', 'School ID is required for school-specific posts');
        return;
      }

      if (postType === 'poll') {
        const validOptions = pollOptions.filter((opt) => opt.trim() !== '');
        if (validOptions.length < 2) {
          showToast('error', 'Poll must have at least 2 options');
          return;
        }
      }

      if (postType === 'image' && !image) {
        showToast('error', 'Please select an image');
        return;
      }

      const postData = {
        postType,
        message: message.trim(),
        groups: selectedGroups
      };

      if (postScope === 'school' && schoolId.trim()) {
        postData.schoolId = schoolId.trim();
      }

      if (postType === 'poll') {
        postData.pollOptions = pollOptions.filter((opt) => opt.trim() !== '');
      }

      if (postType === 'image') {
        postData.image = image;
      }

      const result = await createPost(postData);

      if (result.success) {
        showToast(
          'success',
          `Post created successfully! ${postScope === 'school' ? '(Posted to specific school)' : '(Posted globally)'}`
        );
        resetForm();
      } else {
        showToast('error', result.error || 'Failed to create post');
      }
    } catch (error) {
      showToast('error', error.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  const isEditMode = groupModal?.mode === 'edit';
  const existingCover = isEditMode ? groupModal.group.coverImage : null;

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-[60] max-w-sm w-[calc(100%-2rem)]">
          <div
            className={`flex items-start gap-3 p-4 rounded-xl shadow-xl border ${
              toast.type === 'success'
                ? 'bg-green-50 border-green-300 text-green-800'
                : 'bg-red-50 border-red-300 text-red-800'
            }`}
            role="status"
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            )}
            <span className="flex-1 text-sm font-semibold">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 rounded hover:bg-black/5"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="w-full px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-4 bg-indigo-600 rounded-xl shadow-lg">
              <MessageSquare className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl sm:text-5xl font-bold text-gray-900">Community Hub</h1>
              <p className="text-gray-600 mt-2 font-medium">Create and share posts with your community</p>
            </div>
          </div>
        </div>

        {/* Manage Community Groups */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 mb-6">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-6">
            <div className="flex items-center gap-3">
              <div className="w-1 h-8 bg-indigo-600 rounded-full"></div>
              <h2 className="text-2xl font-bold text-gray-900">Community Groups</h2>
              <span className="text-sm font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                {availableGroups.length}
              </span>
            </div>
            <button
              type="button"
              onClick={openCreateGroup}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-all shadow"
            >
              <Plus className="w-5 h-5" />
              New Group
            </button>
          </div>

          {loadingGroups ? (
            <div className="text-gray-500 text-sm py-10 text-center">
              <RefreshCw className="w-6 h-6 mx-auto mb-2 animate-spin text-indigo-600" />
              Loading groups...
            </div>
          ) : availableGroups.length === 0 ? (
            <div className="text-center py-10 border-2 border-dashed border-gray-300 rounded-xl">
              <Users className="w-10 h-10 mx-auto mb-3 text-gray-400" />
              <p className="text-gray-600 font-semibold mb-1">No groups yet</p>
              <p className="text-sm text-gray-500 mb-4">Create your first community group to start posting.</p>
              <button
                type="button"
                onClick={openCreateGroup}
                className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700"
              >
                Create Group
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {availableGroups.map((group) => (
                <div
                  key={group._id}
                  className="flex flex-col border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-all bg-white"
                >
                  <img
                    src={group.coverImage || '/placeholder.png'}
                    alt={group.name}
                    className="w-full h-32 object-cover bg-gray-100"
                  />
                  <div className="flex-1 p-4">
                    <p className="font-bold text-gray-900 truncate">{group.name}</p>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{group.description}</p>
                    <p className="text-xs text-indigo-600 font-semibold mt-2">{group.postCount || 0} posts</p>
                  </div>
                  <div className="flex gap-2 p-4 pt-0">
                    <button
                      type="button"
                      onClick={() => openEditGroup(group)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all"
                    >
                      <Pencil className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteGroup(group)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create Post Form */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 bg-indigo-600 rounded-full"></div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Create Post</h2>
          </div>

         
          <form onSubmit={handleSubmit}>
            {/* Post Scope Selection */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">Post Scope</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  className={`py-4 px-4 rounded-xl border-2 font-semibold transition-all ${
                    postScope === 'global'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-indigo-400'
                  }`}
                  onClick={() => setPostScope('global')}
                >
                  <Globe className={`w-6 h-6 mx-auto mb-2 ${postScope === 'global' ? 'text-white' : 'text-indigo-600'}`} />
                  Global Post
                </button>
                <button
                  type="button"
                  className={`py-4 px-4 rounded-xl border-2 font-semibold transition-all ${
                    postScope === 'school'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-indigo-400'
                  }`}
                  onClick={() => setPostScope('school')}
                >
                  <Building2 className={`w-6 h-6 mx-auto mb-2 ${postScope === 'school' ? 'text-white' : 'text-indigo-600'}`} />
                  School Specific
                </button>
              </div>
            </div>

            {postScope === 'school' && (
              <div className="mb-6">
                <label htmlFor="schoolId" className="block text-sm font-semibold text-gray-700 mb-3">
                  School ID *
                </label>
                <input
                  type="text"
                  id="schoolId"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                  placeholder="Enter School ID (e.g., 68a4117f518700bc75ae09ff)"
                  required={postScope === 'school'}
                />
                <p className="text-xs text-gray-500 mt-2">This post will only be visible to the specified school</p>
              </div>
            )}

            {/* Post Type Selection */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">Post Type</label>
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {[
                  { type: 'text', icon: FileText, label: 'Text' },
                  { type: 'poll', icon: BarChart3, label: 'Poll' },
                  { type: 'image', icon: ImageIcon, label: 'Image' }
                ].map(({ type, icon: Icon, label }) => (
                  <button
                    key={type}
                    type="button"
                    className={`py-4 px-3 sm:px-4 rounded-xl border-2 font-semibold transition-all ${
                      postType === type
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-indigo-400'
                    }`}
                    onClick={() => setPostType(type)}
                  >
                    <Icon className={`w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-2 ${postType === type ? 'text-white' : 'text-indigo-600'}`} />
                    <span className="text-xs sm:text-sm">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Message Input */}
            <div className="mb-6">
              <label htmlFor="message" className="block text-sm font-semibold text-gray-700 mb-3">
                {postType === 'poll' ? 'Poll Question' : 'Message'} *
              </label>
              <textarea
                id="message"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none transition-all"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={postType === 'poll' ? 'What would you like to ask?' : 'Share something...'}
                rows={4}
                required
              />
            </div>

            {/* Poll Options */}
            {postType === 'poll' && (
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Poll Options</label>
                <div className="space-y-3 mb-4">
                  {pollOptions.map((option, index) => (
                    <div key={index} className="flex gap-3">
                      <input
                        type="text"
                        className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        value={option}
                        onChange={(e) => handlePollOptionChange(index, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                        required
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          className="px-4 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-all"
                          onClick={() => removePollOption(index)}
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="flex items-center gap-2 px-5 py-2.5 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-all font-semibold"
                  onClick={addPollOption}
                >
                  <Plus className="w-5 h-5" />
                  Add Option
                </button>
              </div>
            )}

            {/* Image Upload */}
            {postType === 'image' && (
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Image *</label>
                {!imagePreview ? (
                  <div>
                    <input
                      type="file"
                      id="imageInput"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="imageInput"
                      className="block border-2 border-dashed border-gray-300 rounded-xl p-12 sm:p-16 text-center cursor-pointer hover:border-indigo-500 hover:bg-gray-50 transition-all"
                    >
                      <Upload className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 text-gray-400" />
                      <span className="text-gray-700 font-semibold">Click to upload image</span>
                      <p className="text-sm text-gray-500 mt-2">PNG, JPG up to 10MB</p>
                    </label>
                  </div>
                ) : (
                  <div className="relative rounded-xl overflow-hidden border-2 border-gray-300">
                    <img src={imagePreview} alt="Preview" className="w-full max-h-96 object-contain bg-gray-100" />
                    <button
                      type="button"
                      className="absolute top-4 right-4 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all shadow-lg flex items-center gap-2 font-semibold"
                      onClick={removeImage}
                    >
                      <X className="w-5 h-5" />
                      Remove
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Groups Selection (select only, manage above) */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Post to Groups (Optional)
              </label>
              {loadingGroups ? (
                <div className="text-gray-500 text-sm py-4 text-center">
                  <RefreshCw className="w-5 h-5 mx-auto mb-2 animate-spin text-indigo-600" />
                  Loading groups...
                </div>
              ) : availableGroups.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {availableGroups.map((group) => {
                    const active = selectedGroups.includes(group._id);
                    return (
                      <button
                        key={group._id}
                        type="button"
                        onClick={() => handleGroupToggle(group._id)}
                        className={`flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full border-2 text-sm font-semibold transition-all ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-400'
                        }`}
                      >
                        <img
                          src={group.coverImage || '/placeholder.png'}
                          alt=""
                          className="w-7 h-7 rounded-full object-cover bg-gray-100"
                        />
                        {group.name}
                        {active && <CheckCircle2 className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No groups available. Create one above.</p>
              )}
              {selectedGroups.length > 0 && (
                <p className="text-sm text-green-700 font-semibold mt-3">
                  {selectedGroups.length} group(s) selected
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                type="button"
                className="flex-1 sm:flex-none px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                onClick={resetForm}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-8 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Posting...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Create Post
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Create / Edit Group Modal */}
      {groupModal && (
        <Modal
          title={isEditMode ? 'Edit Community Group' : 'Create Community Group'}
          onClose={closeGroupModal}
          busy={savingGroup}
        >
          <form onSubmit={handleSaveGroup} className="space-y-5">
            {groupModalError && (
              <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-300 text-red-700 rounded-xl text-sm font-semibold">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{groupModalError}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Group Name *</label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter group name"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                autoFocus
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Description *</label>
              <textarea
                value={groupDescription}
                onChange={(e) => setGroupDescription(e.target.value)}
                placeholder="Describe your community group"
                rows={3}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Cover Image</label>

              {(coverPreview || existingCover) && (
                <div className="relative mb-3 rounded-xl overflow-hidden border-2 border-gray-300">
                  <img
                    src={coverPreview || existingCover}
                    alt="Cover preview"
                    className="w-full h-40 object-cover bg-gray-100"
                  />
                  {coverPreview && (
                    <button
                      type="button"
                      onClick={() => setGroupCoverImage(null)}
                      className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 shadow"
                      aria-label="Remove new image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}

              <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer text-gray-700 font-semibold hover:border-indigo-500 hover:bg-gray-50 transition-all">
                <Upload className="w-5 h-5 text-indigo-600" />
                {coverPreview || existingCover ? 'Change image' : 'Upload image'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setGroupCoverImage(e.target.files?.[0] || null)}
                />
              </label>
              {isEditMode && !coverPreview && (
                <p className="text-xs text-gray-500 mt-2">Leave empty to keep current image.</p>
              )}
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={closeGroupModal}
                disabled={savingGroup}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingGroup}
                className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingGroup && <RefreshCw className="w-4 h-4 animate-spin" />}
                {savingGroup
                  ? isEditMode ? 'Saving...' : 'Creating...'
                  : isEditMode ? 'Save Changes' : 'Create Group'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <Modal title="Delete group?" onClose={closeDeleteModal} busy={deletingGroup}>
          <div className="flex items-start gap-4 mb-5">
            <div className="p-3 bg-red-100 rounded-full flex-shrink-0">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-gray-800">
                You are about to delete <span className="font-bold">"{deleteTarget.name}"</span>.
              </p>
              <p className="text-sm text-gray-500 mt-1">This action cannot be undone.</p>
            </div>
          </div>

          {deleteError && (
            <div className="flex items-start gap-2 p-3 mb-5 bg-red-50 border border-red-300 text-red-700 rounded-xl text-sm font-semibold">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{deleteError}</span>
            </div>
          )}

          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={deletingGroup}
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteGroup}
              disabled={deletingGroup}
              className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 disabled:opacity-50"
            >
              {deletingGroup && <RefreshCw className="w-4 h-4 animate-spin" />}
              {deletingGroup ? 'Deleting...' : 'Yes, Delete'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default CorporateCommunity;