import { useState, useCallback } from 'react';
import { apiService } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { signInWithGoogle, auth } from '@/lib/firebase';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'faculty' | 'admin';
  username: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export const useUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const db = getFirestore();

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiService.getUsers();
      if (response.success) {
        const fetchedUsers = response.data.users.map((user: any) => ({
          ...user,
          createdAt: user.createdAt ? new Date(user.createdAt) : undefined,
          updatedAt: user.updatedAt ? new Date(user.updatedAt) : undefined
        }));
        setUsers(fetchedUsers);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch users',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const createUser = useCallback(async (userData: {
    email: string;
    password: string;
    name: string;
    role: 'student' | 'faculty' | 'admin';
  }) => {
    setLoading(true);
    try {
      const response = await apiService.createUser(userData);
      if (response.success) {
        const newUser = {
          ...response.data,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        setUsers(prev => [...prev, newUser]);
        toast({
          title: 'Success',
          description: 'User created successfully',
          variant: 'default'
        });
        return response.data;
      }
    } catch (error) {
      console.error('Error creating user:', error);
      toast({
        title: 'Error',
        description: 'Failed to create user',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Google invite flow for admin
  const inviteUserWithGoogle = useCallback(async (role: 'student' | 'faculty' | 'admin') => {
    setLoading(true);
    try {
      // Trigger Google sign-in popup
      const userCredential = await signInWithGoogle();
      const { uid, email, displayName } = userCredential;
      if (!email) throw new Error('No email returned from Google sign-in');
      const username = email.split('@')[0];
      const userDocRef = doc(db, 'profiles', uid);
      const userDoc = await getDoc(userDocRef);
      if (!userDoc.exists()) {
        // Create Firestore profile
        await setDoc(userDocRef, {
          id: uid,
          email,
          name: displayName || username,
          role,
          username,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
      toast({
        title: 'Success',
        description: `User ${email} invited successfully`,
        variant: 'default'
      });
      await fetchUsers();
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to invite user',
        variant: 'destructive'
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [db, fetchUsers, toast]);

  const getUserById = useCallback((id: string) => {
    return users.find(user => user.id === id);
  }, [users]);

  const getUsersByRole = useCallback((role: 'student' | 'faculty' | 'admin') => {
    return users.filter(user => user.role === role);
  }, [users]);

  const getStudents = useCallback(() => {
    return getUsersByRole('student');
  }, [getUsersByRole]);

  const getFaculty = useCallback(() => {
    return getUsersByRole('faculty');
  }, [getUsersByRole]);

  const getAdmins = useCallback(() => {
    return getUsersByRole('admin');
  }, [getUsersByRole]);

  return {
    users,
    loading,
    fetchUsers,
    createUser,
    inviteUserWithGoogle,
    getUserById,
    getUsersByRole,
    getStudents,
    getFaculty,
    getAdmins
  };
}; 