import axios from 'axios';
import { getAuth } from 'firebase/auth';
import { Resource, ResourceRequest, UsageAnalytics } from '../types/Resource';

const API_BASE_URL = 'https://iiuc-resource-backend-production.up.railway.app';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add Firebase token to requests
api.interceptors.request.use(async (config) => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getAnalytics = async (): Promise<UsageAnalytics> => {
  const response = await api.get('/api/analytics/overview');
  return response.data.data.analytics;
};

export const getResources = async (): Promise<Resource[]> => {
  const response = await api.get('/api/resources');
  return response.data.data.resources.map((resource: any) => ({
    ...resource,
    createdAt: new Date(resource.createdAt),
    updatedAt: new Date(resource.updatedAt),
  }));
};

export const addResource = async (resource: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>): Promise<Resource> => {
  const response = await api.post('/api/resources', resource);
  return {
    ...response.data.data,
    createdAt: new Date(response.data.data.createdAt),
    updatedAt: new Date(response.data.data.updatedAt),
  };
};

export const getRequests = async (): Promise<ResourceRequest[]> => {
  const response = await api.get('/api/requests');
  return response.data.data.requests.map((request: any) => ({
    ...request,
    startDate: new Date(request.startDate),
    endDate: new Date(request.endDate),
    createdAt: new Date(request.createdAt),
    updatedAt: new Date(request.updatedAt),
    approvedAt: request.approvedAt ? new Date(request.approvedAt) : undefined,
    checkedOutAt: request.checkedOutAt ? new Date(request.checkedOutAt) : undefined,
    returnedAt: request.returnedAt ? new Date(request.returnedAt) : undefined,
  }));
};

export const updateRequest = async (
  requestId: string,
  updates: Partial<ResourceRequest> & { status: 'approved' | 'denied' | 'returned'; deniedReason?: string }
): Promise<ResourceRequest> => {
  const response = await api.patch(`/api/requests/${requestId}`, updates);
  return {
    ...response.data.data,
    startDate: new Date(response.data.data.startDate),
    endDate: new Date(response.data.data.endDate),
    createdAt: new Date(response.data.data.createdAt),
    updatedAt: new Date(response.data.data.updatedAt),
    approvedAt: response.data.data.approvedAt ? new Date(response.data.data.approvedAt) : undefined,
    checkedOutAt: response.data.data.checkedOutAt ? new Date(response.data.data.checkedOutAt) : undefined,
    returnedAt: response.data.data.returnedAt ? new Date(response.data.data.returnedAt) : undefined,
  };
};

export const sendOverdueNotification = async (requestId: string): Promise<void> => {
  await api.post(`/api/requests/${requestId}/notify-overdue`);
};