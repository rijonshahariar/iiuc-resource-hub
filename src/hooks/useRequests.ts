import { useState, useEffect } from 'react';
import { ResourceRequest } from '@/types/Resource';

export const useRequests = () => {
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRequests = async (email?: string) => {
    setLoading(true);
    try {
      const url = email
        ? `https://iiuc-resource-backend-production.up.railway.app/requestsByEmail?email=${email}`
        : 'https://iiuc-resource-backend-production.up.railway.app/requests';
      const response = await fetch(url);
      const data = await response.json();
  
      // convert to Date objects
      const mapped = data.map(item => ({
        ...item,
        startDate: new Date(item.startDate),
        endDate: new Date(item.endDate),
        createdAt: new Date(item.createdAt),
        updatedAt: new Date(item.updatedAt),
        approvedAt: item.approvedAt ? new Date(item.approvedAt) : undefined,
        checkedOutAt: item.checkedOutAt ? new Date(item.checkedOutAt) : undefined,
        returnedAt: item.returnedAt ? new Date(item.returnedAt) : undefined
      }));
  
      // sort by createdAt — newest first
      const sorted = mapped.sort((a, b) => b.createdAt - a.createdAt);
  
      setRequests(sorted);
    } catch (error) {
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const createRequest = async (request: Omit<ResourceRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => {
    try {
      const response = await fetch('https://iiuc-resource-backend-production.up.railway.app/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...request, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      });
      const data = await response.json();
      setRequests(prev => [...prev, { 
        id: data.insertedId, 
        ...request, 
        status: request.userRole === 'faculty' ? 'approved' : 'pending', 
        createdAt: new Date(), 
        updatedAt: new Date() 
      }]);
    } catch (error) {
      console.error('Error creating request:', error);
      throw error;
    }
  };

  const approveRequest = async (id: string, approvedBy: string) => {
    try {
      await fetch(`https://iiuc-resource-backend-production.up.railway.app/requests/${id}/approve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvedBy })
      });
      setRequests(prev => prev.map(req => req.id === id ? { ...req, status: 'approved', approvedBy, approvedAt: new Date(), updatedAt: new Date() } : req));
    } catch (error) {
      console.error('Error approving request:', error);
      throw error;
    }
  };

  const denyRequest = async (id: string, reason: string) => {
    try {
      await fetch(`https://iiuc-resource-backend-production.up.railway.app/requests/${id}/deny`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
      setRequests(prev => prev.map(req => req.id === id ? { ...req, status: 'denied', denyReason: reason, updatedAt: new Date() } : req));
    } catch (error) {
      console.error('Error denying request:', error);
      throw error;
    }
  };

  const checkoutRequest = async (id: string) => {
    try {
      await fetch(`https://iiuc-resource-backend-production.up.railway.app/requests/${id}/checkout`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' }
      });
      setRequests(prev => prev.map(req => req.id === id ? { ...req, status: 'checked-out', checkedOutAt: new Date(), updatedAt: new Date() } : req));
    } catch (error) {
      console.error('Error checking out request:', error);
      throw error;
    }
  };

  const returnRequest = async (id: string) => {
    try {
      await fetch(`https://iiuc-resource-backend-production.up.railway.app/requests/${id}/return`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' }
      });
      setRequests(prev => prev.map(req => req.id === id ? { ...req, status: 'returned', returnedAt: new Date(), updatedAt: new Date() } : req));
    } catch (error) {
      console.error('Error returning request:', error);
      throw error;
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  return { requests, createRequest, approveRequest, denyRequest, checkoutRequest, returnRequest, loading, fetchRequests };
};