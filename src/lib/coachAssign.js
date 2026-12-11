const API_BASE_URL = 'https://admin.devdoot.org/admin/humanova';

const getAuthHeader = () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : '';
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    'ngrok-skip-browser-warning': 'true',
  };
};

export const getAllSchools = async () => {
  try {
    let allSchools = [];
    let currentPage = 1;
    let totalPages = 1;

    while (currentPage <= totalPages) {
      const response = await fetch(`${API_BASE_URL}/schools?page=${currentPage}&limit=100`, {
        method: 'GET',
        headers: getAuthHeader(),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      allSchools = [...allSchools, ...(result.schools || result.data || [])];
      totalPages = result.totalPages || 1;
      currentPage++;
    }

    return {
      success: true,
      data: allSchools,
      total: allSchools.length,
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
