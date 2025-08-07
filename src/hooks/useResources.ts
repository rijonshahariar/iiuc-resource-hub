
import { useState, useEffect } from 'react';
import { Resource } from '@/types/Resource';

export const useResources = () => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://iiuc-resource-backend-production.up.railway.app/resources');
      const data = await response.json();
      setResources(data.map(item => ({
        ...item,
        createdAt: new Date(item.createdAt)
      })));
    } catch (error) {
      console.error('Error fetching resources:', error);
    } finally {
      setLoading(false);
    }
  };

  const createResource = async (resource: Omit<Resource, 'id' | 'createdAt' | 'available'>) => {
    try {
      const response = await fetch('https://iiuc-resource-backend-production.up.railway.app/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...resource, createdAt: new Date().toISOString() })
      });
      const data = await response.json();
      setResources(prev => [...prev, { id: data.insertedId, ...resource, createdAt: new Date() }]);
    } catch (error) {
      console.error('Error creating resource:', error);
      throw error;
    }
  };

  // useResources.ts
const updateResource = async (id: string, resource: Omit<Resource, 'id' | 'createdAt' | 'available'>) => {
  try {
    const response = await fetch(`https://iiuc-resource-backend-production.up.railway.app/resources/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...resource, updatedAt: new Date().toISOString() })
    });
    if (!response.ok) {
      const errorData = await response.json(); // Error likely here
      throw new Error(errorData.error || 'Failed to update resource');
    }
    const data = await response.json();
    if (data.modifiedCount > 0) {
      setResources(prev =>
        prev.map(r =>
          r.id === id ? { ...r, ...resource, updatedAt: new Date() } : r
        )
      );
    }
  } catch (error) {
    console.error('Error updating resource:', error);
    throw error;
  }
};

  useEffect(() => {
    fetchResources();
  }, []);

  return { resources, createResource, updateResource, loading, fetchResources };
};
