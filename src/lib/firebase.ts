import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword as firebaseSignInWithEmailAndPassword, signOut, onAuthStateChanged, signInAnonymously, type User } from 'firebase/auth';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDabCfKwcT-BhOQVspU53gNhbfPfHmOr9U",
  authDomain: "iiuc-resource.firebaseapp.com",
  projectId: "iiuc-resource",
  storageBucket: "iiuc-resource.firebasestorage.app",
  messagingSenderId: "338022025262",
  appId: "1:338022025262:web:21b4d09725bcca6db077bf",
  measurementId: "G-9HM7G52B9W"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Google Auth Provider
export const googleProvider = new GoogleAuthProvider();

// Configure Google Auth Provider
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Sign in with Google
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    console.error('Error signing in with Google:', error);
    
    // Provide more specific error messages
    if (error.code === 'auth/configuration-not-found') {
      throw new Error('Firebase Authentication is not properly configured. Please check your Firebase project settings.');
    } else if (error.code === 'auth/popup-closed-by-user') {
      throw new Error('Sign-in was cancelled by the user.');
    }
    else {
      throw new Error(`Authentication failed: ${error.message}`);
    }
  }
};

// Sign out
export const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
};

// Sign in anonymously for demo users
export const signInWithEmailAndPassword = async (email: string, password: string) => {
  return await firebaseSignInWithEmailAndPassword(auth, email, password);
};

// Auth state observer
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// Verify email domain
export const verifyEmailDomain = (email: string) => {
  const domain = email.split('@')[1];
  
  if (domain === 'iiuc.ac.bd') {
    return { role: 'faculty', isValid: true };
  } else if (domain === 'ugrad.iiuc.ac.bd') {
    return { role: 'student', isValid: true };
  }
  else if (domain === 'admin.iiuc.ac.bd') {
    return { role: 'admin', isValid: true };
  }
  
  return { role: null, isValid: false };
};

export default app; 