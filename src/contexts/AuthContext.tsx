import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, signInWithEmailAndPassword, signInWithGoogle, signOutUser, verifyEmailDomain } from '../lib/firebase'; // Import Firebase functions

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'faculty' | 'admin';
  username: string;
  isDemo?: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password?: string, firebaseUser?: any) => Promise<boolean>;
  logout: () => Promise<void>;
  loading: boolean;
  getAuthToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Demo users for faster access
const demoUsers: User[] = [
  { id: '1', email: 'student1@ugrad.iiuc.ac.bd', name: 'Ahmed Rahman', role: 'student', username: 'student1', isDemo: true },
  { id: '2', email: 'faculty1@iiuc.ac.bd', name: 'Nazim Uddin', role: 'faculty', username: 'faculty1', isDemo: true },
  { id: '3', email: 'admin1@iiuc.ac.bd', name: 'Mohammad Ali', role: 'admin', username: 'admin1', isDemo: true }
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Firebase auth state listener
    const unsubscribe = auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser) {
        const { isValid, role } = verifyEmailDomain(firebaseUser.email || '');
        if (isValid && role) {
          const newUser: User = {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '',
            role: role as 'student' | 'faculty' | 'admin',
            username: firebaseUser.email?.split('@')[0] || '',
            isDemo: false
          };
          setUser(newUser);
          localStorage.setItem('iiuc_user', JSON.stringify(newUser));
        }
      } else {
        setUser(null);
        localStorage.removeItem('iiuc_user');
        localStorage.removeItem('iiuc_demo_token');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getAuthToken = async (): Promise<string | null> => {
    if (user?.isDemo) {
      // Return demo token for demo users
      return `demo_${user.id}`;
    } else {
      // Return Firebase token for real users
      const currentUser = auth.currentUser;
      if (currentUser) {
        try {
          return await currentUser.getIdToken();
        } catch (error) {
          console.error('Error getting Firebase token:', error);
          return null;
        }
      }
    }
    return null;
  };

  const login = async (email: string, password?: string, firebaseUser?: any): Promise<boolean> => {
    setLoading(true);
    try {
      const { isValid, role } = verifyEmailDomain(email);
      if (!isValid || !role) {
        throw new Error('Invalid email domain. Please use your university email');
      }

      if (password) {
        console.log(`Attempting demo login with email: ${email}`); // Debug
        const demoFirebaseUser = await signInWithEmailAndPassword(email, password);
        const isDemo = demoUsers.some(u => u.email === email);
        if (demoFirebaseUser.user.email === email) {
          const demoUser = demoUsers.find(u => u.email === email);
          const newUser: User = {
            id: demoFirebaseUser.user.uid,
            email: demoFirebaseUser.user.email || '',
            name: demoUser?.name || demoFirebaseUser.user.displayName || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            role: role as 'student' | 'faculty' | 'admin',
            username: email.split('@')[0],
            isDemo: isDemo
          };
          setUser(newUser);
          localStorage.setItem('iiuc_user', JSON.stringify(newUser));
          if (isDemo) {
            localStorage.setItem('iiuc_demo_token', `demo_${newUser.id}`);
          }
          setLoading(false);
          return true;
        }
        return false;
      }

      // If firebaseUser is provided, use it directly (for Google sign-in)
      if (firebaseUser) {
        console.log(`Using provided Firebase user for email: ${email}`); // Debug
        if (firebaseUser.email === email) {
          const newUser: User = {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: firebaseUser.displayName || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            role: role as 'student' | 'faculty' | 'admin',
            username: email.split('@')[0],
            isDemo: false
          };
          setUser(newUser);
          localStorage.setItem('iiuc_user', JSON.stringify(newUser));
          setLoading(false);
          return true;
        }
        return false;
      }

      // Fallback: call signInWithGoogle if no firebaseUser provided
      console.log(`Attempting Google login with email: ${email}`); // Debug
      const newFirebaseUser = await signInWithGoogle();
      if (newFirebaseUser.email === email) {
        const newUser: User = {
          id: newFirebaseUser.uid,
          email: newFirebaseUser.email || '',
          name: newFirebaseUser.displayName || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          role: role as 'student' | 'faculty' | 'admin',
          username: email.split('@')[0],
          isDemo: false
        };
        setUser(newUser);
        localStorage.setItem('iiuc_user', JSON.stringify(newUser));
        setLoading(false);
        return true;
      }

      return false;
    } catch (error: any) {
      console.error('Login error:', error); // Debug
      let errorMessage = 'An error occurred during sign-in.';
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'Demo account does not exist. Please ensure the account is created in Firebase.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password for demo account.';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Invalid credentials provided.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email format.';
      } else {
        errorMessage = error.message || errorMessage;
      }
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await signOutUser();
      setUser(null);
      localStorage.removeItem('iiuc_user');
      localStorage.removeItem('iiuc_demo_token');
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, getAuthToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};