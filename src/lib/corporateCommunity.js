const API_BASE_URL = 'https://admin.devdoot.org/admin/humanova';

const getHeaders = (isFormData = false) => {
  const headers = {};

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('access_token')
      : null;

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

export const getCommunityGroups = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/groups-counts`, {
     method: 'GET',
  headers: {
    ...getHeaders(),
    'ngrok-skip-browser-warning': 'true',
  }})

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return {
      success: true,
      data: result.groups || [],
    };
  } catch (error) {
    console.error('Error fetching community groups:', error);
    return {
      success: false,
      error: error.message || 'Failed to fetch community groups',
      data: [],
    };
  }
  
};

export const createTextPost = async (message, groups = []) => {
  try {
    const response = await fetch(`${API_BASE_URL}/school/communityPost`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        postType: 'text',
        message,
        groups,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return { success: true, data: result };
  } catch (error) {
    console.error('Error creating text post:', error);
    return { success: false, error: error.message || 'Failed to create text post' };
  }
};

export const createPollPost = async (message, pollOptions, groups = []) => {
  try {
    const response = await fetch(`${API_BASE_URL}/school/communityPost`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        postType: 'poll',
        message,
        groups,
        pollOptions,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return { success: true, data: result };
  } catch (error) {
    console.error('Error creating poll post:', error);
    return { success: false, error: error.message || 'Failed to create poll post' };
  }
};

export const createImagePost = async (message, image, groups = []) => {
  try {
    const formData = new FormData();
    formData.append('postType', 'image');
    formData.append('message', message);
    formData.append('images', image);

    if (groups.length > 0) {
      groups.forEach((groupId) => formData.append('groups', groupId));
    }

    const response = await fetch(`${API_BASE_URL}/school/communityPost`, {
      method: 'POST',
      headers: getHeaders(true),
      body: formData,
    });

    if (!response.ok) {
      let errorData;
      try {
        errorData = await response.json();
      } catch {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return { success: true, data: result };
  } catch (error) {
    console.error('Error creating image post:', error);
    return { success: false, error: error.message || 'Failed to create image post' };
  }
};

export const createPost = async (postData) => {
  const { postType, message, groups, pollOptions, image } = postData;

  if (postType === 'text') return createTextPost(message, groups);
  if (postType === 'poll') return createPollPost(message, pollOptions, groups);
  if (postType === 'image') return createImagePost(message, image, groups);

  return { success: false, error: 'Invalid post type' };
};

export const getSchoolPosts = async (schoolId) => {
  try {
    const url = schoolId
      ? `${API_BASE_URL}/school/communityPost?schoolId=${schoolId}`
      : `${API_BASE_URL}/school/communityPost`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return {
      success: true,
      data: result.posts || result.results || result.data || result || [],
    };
  } catch (error) {
    console.error('Error fetching school posts:', error);
    return {
      success: false,
      error: error.message || 'Failed to fetch school posts',
      data: [],
    };
  }
};

export const uploadSchoolLogo = async (logoFile) => {
  try {
    const formData = new FormData();
    formData.append('logo', logoFile);

    const response = await fetch(`${API_BASE_URL}/School/logo`, {
      method: 'POST',
      headers: getHeaders(true),
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return { success: true, data: result };
  } catch (error) {
    console.error('Error uploading school logo:', error);
    return { success: false, error: error.message || 'Failed to upload logo' };
  }
};

export const updateSchoolLogo = async (logoFile) => {
  try {
    const formData = new FormData();
    formData.append('logo', logoFile);

    const response = await fetch(`${API_BASE_URL}/School/logo/update`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return { success: true, data: result };
  } catch (error) {
    console.error('Error updating school logo:', error);
    return { success: false, error: error.message || 'Failed to update logo' };
  }
};
export const createCommunityGroup = async (name, description, coverImage) => {
  try {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);

    if (coverImage) {
      formData.append('coverImage', coverImage);
    }

    const response = await fetch(`${API_BASE_URL}/groups`, {
      method: 'POST',
      headers: {
        ...getHeaders(true),
        'ngrok-skip-browser-warning': 'true',
      },
      body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || `HTTP error! status: ${response.status}`
      );
    }

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Error creating community group:', error);

    return {
      success: false,
      error: error.message || 'Failed to create community group',
    };
  }
};

export const updateCommunityGroup = async (
  groupId,
  name,
  description,
  coverImage
) => {
  try {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);

    if (coverImage) {
      formData.append('coverImage', coverImage);
    }

    const response = await fetch(`${API_BASE_URL}/groups/${groupId}`, {
      method: 'PUT',
      headers: {
        ...getHeaders(true),
        'ngrok-skip-browser-warning': 'true',
      },
      body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to update community group');
    }

    return { success: true, data: result };
  } catch (error) {
    console.error('Error updating community group:', error);
    return {
      success: false,
      error: error.message || 'Failed to update community group',
    };
  }
};

export const deleteCommunityGroup = async (groupId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/groups/${groupId}`, {
      method: 'DELETE',
      headers: {
        ...getHeaders(),
        'ngrok-skip-browser-warning': 'true',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to delete community group');
    }

    return { success: true, data: result };
  } catch (error) {
    console.error('Error deleting community group:', error);
    return {
      success: false,
      error: error.message || 'Failed to delete community group',
    };
  }
};