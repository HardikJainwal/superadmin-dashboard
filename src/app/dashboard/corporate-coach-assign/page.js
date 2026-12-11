'use client'
import { useState, useEffect } from 'react';

const API_BASE_URL = '/api/proxy/admin/humanova';
const COACH_API_URL = 'https://api.devdoot.org/v1/api/coach';
const SESSIONS_API_URL = 'https://api.humanova.live/api/v1/school/booking-status/admin';


const getAuthHeader = (token) => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`
});

const getAllSchools = async (token) => {
  try {
    let allSchools = [];
    let currentPage = 1;
    let totalPages = 1;


    while (currentPage <= totalPages) {
      const response = await fetch(`${API_BASE_URL}/schools?page=${currentPage}&limit=100`, {
        method: 'GET',
        headers: {
          ...getAuthHeader(token),
          'ngrok-skip-browser-warning': 'true',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      allSchools = [...allSchools, ...(result.schools || [])];
      totalPages = result.totalPages || 1;
      currentPage++;
    }

    return {
      success: true,
      data: allSchools,
      total: allSchools.length
    };
  } catch (error) {
    console.error('Error fetching schools:', error);
    return {
      success: false,
      error: error.message || 'Failed to fetch schools',
      data: []
    };
  }
};

const getAllCoaches = async () => {
  try {
    let allCoaches = [];
    let currentPage = 1;
    let totalPages = 1;

    // Fetch all pages from devdoot openSearch API
    while (currentPage <= totalPages) {
      const response = await fetch(`${COACH_API_URL}/openSearch?page=${currentPage}&limit=100`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const coaches = result.data?.data || result.results || result.data || [];
      allCoaches = [...allCoaches, ...(Array.isArray(coaches) ? coaches : [])];
      totalPages = result.totalPages || 1;
      currentPage++;
    }

    return {
      success: true,
      data: allCoaches,
      total: allCoaches.length
    };
  } catch (error) {
    console.error('Error fetching coaches:', error);
    return {
      success: false,
      error: error.message || 'Failed to fetch coaches',
      data: []
    };
  }
};

const updateCoachTimings = async (schoolId, coachTimings) => {
  try {
    const response = await fetch(`${API_BASE_URL}/coaches/initialize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        schoolId,
        coachTimings,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error('Error updating coach timings:', error);
    return { success: false, error: error.message };
  }
};

// Fetch bookings for one status (pending / confirmed) from the new API
const getBookingsByStatus = async (organizationId, bookingStatus, token) => {
  const params = new URLSearchParams({
    bookingStatus,
    userType: 'analytics',
    organizationId,
  });

  const response = await fetch(`${SESSIONS_API_URL}?${params.toString()}`, {
    method: 'GET',
    headers: {
      ...getAuthHeader(token),
      'ngrok-skip-browser-warning': 'true',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }

  const result = await response.json();

  // Defensive extraction - adjust here if response shape differs
  const list =
    result.data?.data ||
    result.data?.bookings ||
    result.data?.sessions ||
    result.bookings ||
    result.sessions ||
    result.data ||
    [];

  const arr = Array.isArray(list) ? list : [];
  return arr.map((item) => ({ ...item, bookingStatus }));
};

// Get all sessions = pending + confirmed
const getSessions = async (organizationId, token) => {
  try {
    const [pending, confirmed] = await Promise.all([
      getBookingsByStatus(organizationId, 'pending', token),
      getBookingsByStatus(organizationId, 'confirmed', token),
    ]);

    return { success: true, data: [...pending, ...confirmed] };
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return { success: false, error: error.message };
  }
};

const rejectSession = async (sessionId, reassignCoach, newCoachId, token) => {
  try {
    const response = await fetch(`${API_BASE_URL}/coaches/rejectSession/${sessionId}`, {
      method: 'POST',
      headers: getAuthHeader(token),
      body: JSON.stringify({
        reassignCoach,
        newCoachId: reassignCoach ? newCoachId : undefined,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error('Error rejecting session:', error);
    return { success: false, error: error.message };
  }
};

const initializeManualSession = async (formData, token) => {
  try {
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const response = await fetch(`${API_BASE_URL}/coaches/initialize/manual`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error('Error initializing manual session:', error);
    return { success: false, error: error.message };
  }
};

const formatDate = (value) => {
  if (!value) return 'N/A';
  const d = new Date(value);
  return isNaN(d.getTime()) ? 'N/A' : d.toLocaleDateString();
};

const formatTime = (value) => {
  if (!value) return 'N/A';
  const d = new Date(value);
  return isNaN(d.getTime()) ? 'N/A' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const CorporateCoachManager = () => {
  const [activeTab, setActiveTab] = useState('timings');
  const [schoolId, setSchoolId] = useState('');
  const [authToken, setAuthToken] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('access_token') || '';
    }
    return '';
  });

  const [schools, setSchools] = useState([]);
  const [allCoaches, setAllCoaches] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [coaches, setCoaches] = useState([
    { coachId: '', coachName: '', specialization: '', defaultStartTime: '16:00', defaultEndTime: '17:00' }
  ]);
  const [sessions, setSessions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedSession, setSelectedSession] = useState(null);
  const [reassignCoach, setReassignCoach] = useState(false);
  const [newCoachId, setNewCoachId] = useState('');

  // Manual Session Creation State
  const [manualSessionForm, setManualSessionForm] = useState({
    coachId: '',
    coachName: '',
    specialization: '',
    startTime: '',
    endTime: '',
    limit: '15',
    sessionName: '',
    description: '',
  });
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);

  // Fetch schools and coaches on mount
  useEffect(() => {
    if (authToken) {
      fetchInitialData();
    }
  }, [authToken]);

  const fetchInitialData = async () => {
    setLoadingData(true);
    await Promise.all([fetchSchools(), fetchCoaches()]);
    setLoadingData(false);
  };

  const fetchSchools = async () => {
    const result = await getAllSchools(authToken);
    if (result.success) {
      setSchools(result.data);
      if (result.data.length > 0 && !schoolId) {
        setSchoolId(result.data[0]._id);
      }
    } else {
      setMessage(`Error fetching organizations: ${result.error}`);
    }
  };

  const fetchCoaches = async () => {
    const result = await getAllCoaches();
    if (result.success) {
      setAllCoaches(result.data);
    } else {
      setMessage(`Error fetching coaches: ${result.error}`);
    }
  };

  const handleCoachChange = (index, field, value) => {
    const updatedCoaches = [...coaches];
    updatedCoaches[index][field] = value;

    // Auto-populate coachName and specialization when coachId is selected
    if (field === 'coachId') {
      const selectedCoach = allCoaches.find(c => c._id === value);
      if (selectedCoach) {
        updatedCoaches[index].coachName = selectedCoach.firstName
          ? `${selectedCoach.firstName} ${selectedCoach.lastName || ''}`.trim()
          : (selectedCoach.coachName || selectedCoach.name || '');
        updatedCoaches[index].specialization = Array.isArray(selectedCoach.specialization)
          ? selectedCoach.specialization.join(', ')
          : (selectedCoach.specialization || '');
      } else {
        updatedCoaches[index].coachName = '';
        updatedCoaches[index].specialization = '';
      }
    }

    setCoaches(updatedCoaches);
  };

  const handleManualCoachChange = (selectedCoachId) => {
    const selectedCoach = allCoaches.find(c => c._id === selectedCoachId);
    let coachName = '';
    let specialization = '';
    if (selectedCoach) {
      coachName = selectedCoach.firstName
        ? `${selectedCoach.firstName} ${selectedCoach.lastName || ''}`.trim()
        : (selectedCoach.coachName || selectedCoach.name || '');
      specialization = Array.isArray(selectedCoach.specialization)
        ? selectedCoach.specialization.join(', ')
        : (selectedCoach.specialization || '');
    }
    setManualSessionForm(prev => ({
      ...prev,
      coachId: selectedCoachId,
      coachName: coachName || prev.coachName,
      specialization: specialization || prev.specialization,
    }));
  };

  const handleBannerChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const handleManualSessionSubmit = async (e) => {
    e.preventDefault();

    if (!schoolId) {
      setMessage('Error: Please select an Organization');
      return;
    }
    if (!manualSessionForm.coachId) {
      setMessage('Error: Please select a Coach');
      return;
    }
    if (!manualSessionForm.sessionName) {
      setMessage('Error: Please enter a Session Name');
      return;
    }
    if (!manualSessionForm.startTime || !manualSessionForm.endTime) {
      setMessage('Error: Please select Start Time and End Time');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('schoolId', schoolId);
      formData.append('coachId', manualSessionForm.coachId);
      formData.append('coachName', manualSessionForm.coachName);
      formData.append('specialization', manualSessionForm.specialization);

      // Convert local datetime input format to ISO strings
      const startISO = new Date(manualSessionForm.startTime).toISOString();
      const endISO = new Date(manualSessionForm.endTime).toISOString();
      formData.append('startTime', startISO);
      formData.append('endTime', endISO);

      formData.append('limit', manualSessionForm.limit || '15');
      formData.append('sessionName', manualSessionForm.sessionName);
      formData.append('description', manualSessionForm.description);

      if (bannerFile) {
        formData.append('banner', bannerFile);
      }

      const result = await initializeManualSession(formData, authToken);

      if (result.success) {
        setMessage('Manual coach session initialized successfully with banner!');
        setManualSessionForm({
          coachId: '',
          coachName: '',
          specialization: '',
          startTime: '',
          endTime: '',
          limit: '15',
          sessionName: '',
          description: '',
        });
        setBannerFile(null);
        setBannerPreview(null);
      } else {
        setMessage(`Error: ${result.error}`);
      }
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addCoach = () => {
    setCoaches([
      ...coaches,
      { coachId: '', coachName: '', specialization: '', defaultStartTime: '', defaultEndTime: '' }
    ]);
  };

  const removeCoach = (index) => {
    const updatedCoaches = coaches.filter((_, i) => i !== index);
    setCoaches(updatedCoaches);
  };

  const handleSubmitTimings = async () => {
    setLoading(true);
    setMessage('');

    const result = await updateCoachTimings(schoolId, coaches);

    if (result.success) {
      setMessage('Coach timings updated successfully!');
    } else {
      setMessage(`Error: ${result.error}`);
    }

    setLoading(false);
  };

  const fetchSessions = async () => {
    if (!authToken) {
      setMessage('Error: Please enter an authorization token');
      return;
    }
    if (!schoolId) {
      setMessage('Error: Please select an Organization');
      return;
    }

    setLoading(true);
    setMessage('');

    const result = await getSessions(schoolId, authToken);

    if (result.success) {
      setSessions(result.data);
      setMessage('Sessions loaded successfully!');
    } else {
      setMessage(`Error: ${result.error}`);
    }

    setLoading(false);
  };

  const handleRejectSession = async (sessionId) => {
    if (!authToken) {
      setMessage('Error: Please enter an authorization token');
      return;
    }

    if (reassignCoach && !newCoachId) {
      setMessage('Error: Please select a new coach for reassignment');
      return;
    }

    setLoading(true);
    setMessage('');

    const result = await rejectSession(sessionId, reassignCoach, newCoachId, authToken);

    if (result.success) {
      setMessage('Session rejected successfully!');
      setSelectedSession(null);
      setReassignCoach(false);
      setNewCoachId('');
      fetchSessions();
    } else {
      setMessage(`Error: ${result.error}`);
    }

    setLoading(false);
  };

  const getCoachName = (coachId) => {
    const coach = allCoaches.find(c => c._id === coachId);
    if (!coach) return 'Unknown Coach';
    return coach.firstName ? `${coach.firstName} ${coach.lastName || ''}`.trim() : (coach.coachName || coach.name || 'Unknown Coach');
  };

  const filteredSessions = sessions.filter(
    (s) => statusFilter === 'all' || s.bookingStatus === statusFilter
  );

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-4xl font-bold text-gray-800 mb-8">Corporate Coach Management</h1>

      {/* Loading Indicator for Initial Data */}
      {loadingData && (
        <div className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200 text-center">
          <p className="text-blue-700 font-medium">Loading organizations and coaches...</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('timings')}
          className={`px-6 py-3 font-medium transition ${activeTab === 'timings'
              ? 'border-b-2 border-blue-500 text-blue-600'
              : 'text-gray-500 hover:text-gray-700'
            }`}
        >
          Update Timings
        </button>
        <button
          onClick={() => setActiveTab('sessions')}
          className={`px-6 py-3 font-medium transition ${activeTab === 'sessions'
              ? 'border-b-2 border-blue-500 text-blue-600'
              : 'text-gray-500 hover:text-gray-700'
            }`}
        >
          Manage Sessions
        </button>
        <button
          onClick={() => setActiveTab('manualSession')}
          className={`px-6 py-3 font-medium transition ${activeTab === 'manualSession'
              ? 'border-b-2 border-blue-500 text-blue-600'
              : 'text-gray-500 hover:text-gray-700'
            }`}
        >
          Create Manual Session (with Banner)
        </button>
      </div>

      {/* Organization Selection */}
      <div className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200">
        <label htmlFor="schoolId" className="block text-sm font-medium text-gray-700 mb-2">
          Select Organization {schools.length > 0 && `(${schools.length} organizations available)`}
        </label>
        <select
          id="schoolId"
          value={schoolId}
          onChange={(e) => setSchoolId(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
          disabled={loadingData || schools.length === 0}
        >
          <option value="">Select an organization</option>
          {schools.map((school) => (
            <option key={school._id} value={school._id}>
              {school.schoolName || school.name || school._id}
            </option>
          ))}
        </select>
      </div>

      {/* Update Timings Tab */}
      {activeTab === 'timings' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Coach Timings</h3>

            <div className="space-y-4">
              {coaches.map((coach, index) => (
                <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Coach {allCoaches.length > 0 && `(${allCoaches.length} coaches available)`}
                      </label>
                      <select
                        value={coach.coachId}
                        onChange={(e) => handleCoachChange(index, 'coachId', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        required
                        disabled={loadingData}
                      >
                        <option value="">Select a coach</option>
                        {allCoaches.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.firstName ? `${c.firstName} ${c.lastName || ''}`.trim() : (c.coachName || 'Unnamed')} - {Array.isArray(c.specialization) ? c.specialization.join(', ') : (c.specialization || 'N/A')}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={coach.defaultStartTime}
                        onChange={(e) => handleCoachChange(index, 'defaultStartTime', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={coach.defaultEndTime}
                        onChange={(e) => handleCoachChange(index, 'defaultEndTime', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        required
                      />
                    </div>
                  </div>

                  {coaches.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCoach(index)}
                      className="mt-3 px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition duration-200 text-sm font-medium"
                    >
                      Remove Coach
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addCoach}
              className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition duration-200 font-medium"
            >
              + Add Coach
            </button>
          </div>

          <button
            onClick={handleSubmitTimings}
            disabled={loading || !schoolId}
            className="w-full px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition duration-200 font-semibold text-lg"
          >
            {loading ? 'Updating...' : 'Update Timings'}
          </button>
        </div>
      )}

      {/* Manage Sessions Tab */}
      {activeTab === 'sessions' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={fetchSessions}
              disabled={loading || !authToken || !schoolId}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition duration-200 font-semibold"
            >
              {loading ? 'Loading...' : 'Load Sessions'}
            </button>

            {sessions.length > 0 && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                <option value="all">All ({sessions.length})</option>
                <option value="pending">
                  Pending ({sessions.filter((s) => s.bookingStatus === 'pending').length})
                </option>
                <option value="confirmed">
                  Confirmed ({sessions.filter((s) => s.bookingStatus === 'confirmed').length})
                </option>
              </select>
            )}
          </div>

          {filteredSessions.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-gray-800">Sessions ({filteredSessions.length})</h3>
              {filteredSessions.map((session, idx) => {
                const sessionId = session._id || session.id;
                const status = session.bookingStatus || session.status;
                const coachNameText =
                  session.coach?.name ||
                  session.coachName ||
                  (session.coachId ? getCoachName(session.coachId) : 'N/A');
                const coachIdText = session.coach?.id || session.coach?._id || session.coachId || 'N/A';
                const specializationText = Array.isArray(session.coach?.specialization)
                  ? session.coach.specialization.join(', ')
                  : (session.coach?.specialization || session.specialization || 'N/A');
                const startValue = session.startDate || session.startTime;

                return (
                  <div key={sessionId || idx} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Session ID</p>
                        <p className="font-medium text-gray-800 text-xs break-all">{sessionId || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Session Name</p>
                        <p className="font-medium text-gray-800">{session.sessionName || session.coachType || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Coach Name</p>
                        <p className="font-medium text-gray-800">{coachNameText}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Coach ID</p>
                        <p className="font-medium text-gray-800 text-xs break-all">{coachIdText}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Specialization</p>
                        <p className="font-medium text-gray-800">{specializationText}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Status</p>
                        <p className={`font-medium inline-block px-2 py-1 rounded text-sm ${status === 'confirmed' ? 'bg-green-100 text-green-800' :
                            status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              status === 'rejected' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                          }`}>
                          {status}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Start Date</p>
                        <p className="font-medium text-gray-800">
                          {formatDate(startValue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Time</p>
                        <p className="font-medium text-gray-800">
                          {formatTime(session.startTime)} - {formatTime(session.endTime)}
                        </p>
                      </div>
                    </div>

                    {session.coachLink && (
                      <div className="mt-3">
                        <p className="text-sm text-gray-600 mb-1">Coach Link</p>
                        <a
                          href={session.coachLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 text-xs break-all underline"
                        >
                          {session.coachLink}
                        </a>
                      </div>
                    )}

                    <button
                      onClick={() => setSelectedSession(sessionId)}
                      disabled={status === 'rejected' || !sessionId}
                      className="mt-4 px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition duration-200 text-sm font-medium"
                    >
                      {status === 'rejected' ? 'Already Rejected' : 'Reject Session'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Reject Session Modal */}
          {selectedSession && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg p-6 max-w-md w-full">
                <h3 className="text-xl font-semibold text-gray-800 mb-4">Reject Session</h3>

                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="reassign"
                      checked={reassignCoach}
                      onChange={(e) => setReassignCoach(e.target.checked)}
                      className="mr-2 w-4 h-4"
                    />
                    <label htmlFor="reassign" className="text-sm font-medium text-gray-700">
                      Reassign to another coach
                    </label>
                  </div>

                  {reassignCoach && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select New Coach
                      </label>
                      <select
                        value={newCoachId}
                        onChange={(e) => setNewCoachId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      >
                        <option value="">Select a coach</option>
                        {allCoaches.map((c) => (
                          <option key={c._id} value={c._id}>
                            {getCoachName(c._id)} - {Array.isArray(c.specialization) ? c.specialization.join(', ') : (c.specialization || 'N/A')}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={() => {
                        setSelectedSession(null);
                        setReassignCoach(false);
                        setNewCoachId('');
                      }}
                      className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition duration-200 font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleRejectSession(selectedSession)}
                      disabled={loading}
                      className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition duration-200 font-medium"
                    >
                      {loading ? 'Rejecting...' : 'Confirm Reject'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Manual Session Tab */}
      {activeTab === 'manualSession' && (
        <form onSubmit={handleManualSessionSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Initialize Manual Session with Banner</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Coach <span className="text-red-500">*</span>
              </label>
              <select
                value={manualSessionForm.coachId}
                onChange={(e) => handleManualCoachChange(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
                disabled={loadingData}
              >
                <option value="">Select a coach</option>
                {allCoaches.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.firstName ? `${c.firstName} ${c.lastName || ''}`.trim() : (c.coachName || 'Unnamed')} - {Array.isArray(c.specialization) ? c.specialization.join(', ') : (c.specialization || 'N/A')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Session Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={manualSessionForm.sessionName}
                onChange={(e) => setManualSessionForm({ ...manualSessionForm, sessionName: e.target.value })}
                placeholder="e.g. Fit Session 2"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coach Name
              </label>
              <input
                type="text"
                value={manualSessionForm.coachName}
                onChange={(e) => setManualSessionForm({ ...manualSessionForm, coachName: e.target.value })}
                placeholder="e.g. Mr. Hawk"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Specialization
              </label>
              <input
                type="text"
                value={manualSessionForm.specialization}
                onChange={(e) => setManualSessionForm({ ...manualSessionForm, specialization: e.target.value })}
                placeholder="e.g. Fitness Coaching"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Time <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={manualSessionForm.startTime}
                onChange={(e) => setManualSessionForm({ ...manualSessionForm, startTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Time <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={manualSessionForm.endTime}
                onChange={(e) => setManualSessionForm({ ...manualSessionForm, endTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Participant Limit (Capacity)
              </label>
              <input
                type="number"
                value={manualSessionForm.limit}
                onChange={(e) => setManualSessionForm({ ...manualSessionForm, limit: e.target.value })}
                placeholder="15"
                min="1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Session Description
              </label>
              <textarea
                value={manualSessionForm.description}
                onChange={(e) => setManualSessionForm({ ...manualSessionForm, description: e.target.value })}
                placeholder="Group fitness coaching session..."
                rows="3"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Session Banner Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleBannerChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {bannerPreview && (
                <div className="mt-4">
                  <p className="text-xs font-medium text-gray-500 mb-2">Banner Preview:</p>
                  <img
                    src={bannerPreview}
                    alt="Banner preview"
                    className="max-h-48 rounded-lg object-cover border border-gray-200 shadow-sm"
                  />
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !schoolId}
            className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition duration-200 font-semibold text-lg"
          >
            {loading ? 'Creating Session...' : 'Create Manual Session'}
          </button>
        </form>
      )}

      {/* Message Display */}
      {message && (
        <div className={`mt-6 p-4 rounded-lg font-medium ${message.includes('Error')
            ? 'bg-red-100 text-red-800 border border-red-300'
            : 'bg-green-100 text-green-800 border border-green-300'
          }`}>
          {message}
        </div>
      )}
    </div>
  );
};

export default CorporateCoachManager;