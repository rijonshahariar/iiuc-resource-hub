import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://iiuc-resource-backend-production.up.railway.app';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// We'll set up the interceptor after importing AuthContext
let getAuthToken: (() => Promise<string | null>) | null = null;

export const setAuthTokenGetter = (tokenGetter: () => Promise<string | null>) => {
  getAuthToken = tokenGetter;
};

api.interceptors.request.use(async (config) => {
  if (getAuthToken) {
    try {
      const token = await getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting auth token:', error);
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error('Unauthorized access');
    }
    return Promise.reject(error);
  }
);

export const apiService = {
  // Authentication
  login: async (email: string, password: string) => {
    const response = await api.post('/api/auth/login', { email, password });
    return response.data;
  },

  // Resources
  getResources: async () => {
    const response = await api.get('/api/resources');
    return response.data;
  },

  createResource: async (resourceData: any) => {
    const response = await api.post('/api/resources', resourceData);
    return response.data;
  },

  updateResource: async (id: string, resourceData: any) => {
    const response = await api.put(`/api/resources/${id}`, resourceData);
    return response.data;
  },

  deleteResource: async (id: string) => {
    const response = await api.delete(`/api/resources/${id}`);
    return response.data;
  },

  // Requests
  getRequests: async () => {
    const response = await api.get('/api/requests');
    return response.data;
  },

  createRequest: async (requestData: any) => {
    const response = await api.post('/api/requests', requestData);
    return response.data;
  },

  updateRequest: async (id: string, requestData: any) => {
    const response = await api.patch(`/api/requests/${id}`, requestData);
    return response.data;
  },

  // Analytics
  getAnalytics: async () => {
    const response = await api.get('/api/analytics');
    return response.data;
  },

  // Notifications
  getNotifications: async () => {
    const response = await api.get('/api/notifications');
    return response.data;
  },

  markNotificationRead: async (id: string) => {
    const response = await api.patch(`/api/notifications/${id}/read`);
    return response.data;
  },

  // User management (for admin)
  createUser: async (userData: { email: string; password: string; name: string; role: string }) => {
    const response = await api.post('/api/auth/create-user', userData);
    return response.data;
  },

  getUsers: async () => {
    const response = await api.get('/api/auth/users');
    return response.data;
  }
};

export default api; 