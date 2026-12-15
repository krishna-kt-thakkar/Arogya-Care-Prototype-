import React, { createContext, useContext, useState, useEffect } from 'react';
import { useFirebaseAuth } from '../backend/useFirebaseAuth';
import { hasFirebaseConfig } from '../backend/firebase';

interface User {
  id: string;
  name: string;
  email: string;
  gender: 'male' | 'female' | 'other';
  isGuest?: boolean;
  isSimulated?: boolean;
}

interface AuthResult {
  success: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  signup: (name: string, email: string, password: string, gender: 'male' | 'female' | 'other') => Promise<AuthResult>;
  signInWithGoogle: () => Promise<boolean>;
  sendOtp: (email: string) => Promise<AuthResult>;
  verifyOtp: (email: string, token: string) => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  continueAsGuest: () => void;
  logout: () => void;
  isLoading: boolean;
  isPrototypeMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    user: firebaseUser,
    loading: firebaseLoading,
    signIn,
    signUp,
    signOut,
    signInWithOtp,
    signInWithGoogle: firebaseSignInWithGoogle,
    resetPassword: firebaseResetPassword,
  } = useFirebaseAuth();

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Map Firebase user to our User interface when auth state changes
  useEffect(() => {
    if (firebaseLoading) {
      return;
    }

    if (firebaseUser) {
      const mappedUser: User = {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
        email: firebaseUser.email || '',
        gender: 'other',
        isGuest: false,
      };
      setUser(mappedUser);
    } else {
      // Check for guest or simulated session
      const guestSession = sessionStorage.getItem('arogya_guest_mode');
      if (guestSession) {
        try {
          const parsed = JSON.parse(guestSession);
          if (parsed.isGuest === true || parsed.isSimulated === true) {
            setUser(parsed);
          } else {
            sessionStorage.removeItem('arogya_guest_mode');
            setUser(null);
          }
        } catch {
          sessionStorage.removeItem('arogya_guest_mode');
          setUser(null);
        }
      } else {
        setUser(null);
      }
    }
    setIsLoading(false);
  }, [firebaseUser, firebaseLoading]);

  const createPrototypeSession = (userData: Omit<User, 'id'>): User => {
    const protoUser: User = {
      id: 'proto-' + Date.now(),
      ...userData,
    };
    sessionStorage.setItem('arogya_guest_mode', JSON.stringify(protoUser));
    setUser(protoUser);
    return protoUser;
  };

  const login = async (email: string, password: string): Promise<AuthResult> => {
    sessionStorage.removeItem('arogya_is_new_user');
    if (!hasFirebaseConfig) {
      const displayName = email.split('@')[0]?.replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Aarogya User';
      createPrototypeSession({
        name: displayName,
        email,
        gender: 'other',
        isGuest: false,
        isSimulated: true,
      });
      return { success: true };
    }

    try {
      await signIn(email, password);
      return { success: true };
    } catch (error: unknown) {
      console.error('Login error:', error);
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        return { success: false, error: 'Wrong email or password. Please try again.' };
      }
      if (code === 'auth/too-many-requests') {
        return { success: false, error: 'Too many failed attempts. Please try again later.' };
      }
      if (code === 'auth/user-disabled') {
        return { success: false, error: 'This account has been disabled.' };
      }
      return { success: false, error: (error as Error)?.message || 'Login failed' };
    }
  };

  const signup = async (name: string, email: string, password: string, gender: 'male' | 'female' | 'other'): Promise<AuthResult> => {
    sessionStorage.setItem('arogya_is_new_user', 'true');
    if (!hasFirebaseConfig) {
      createPrototypeSession({
        name: name.trim() || 'Aarogya User',
        email,
        gender,
        isGuest: false,
        isSimulated: true,
      });
      return { success: true };
    }

    try {
      await signUp(email, password, name, gender);
      return { success: true };
    } catch (error: unknown) {
      console.error('Signup error:', error);
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/email-already-in-use') {
        return { success: false, error: 'An account with this email already exists. Please log in instead.' };
      }
      if (code === 'auth/weak-password') {
        return { success: false, error: 'Password must be at least 6 characters long.' };
      }
      if (code === 'auth/invalid-email') {
        return { success: false, error: 'Please enter a valid email address.' };
      }
      return { success: false, error: (error as Error)?.message || 'Signup failed' };
    }
  };

  const sendOtp = async (email: string): Promise<AuthResult> => {
    if (!hasFirebaseConfig) {
      return { success: true };
    }

    try {
      await signInWithOtp(email);
      return { success: true };
    } catch (error: unknown) {
      console.error('OTP send error:', error);
      return { success: false, error: (error as Error)?.message || 'Failed to send OTP link. Please try again.' };
    }
  };

  const verifyOtp = async (email: string, token: string): Promise<AuthResult> => {
    if (!hasFirebaseConfig) {
      if (token.length !== 6) {
        return { success: false, error: 'Please enter a 6-digit code (e.g. 123456).' };
      }
      const displayName = email.split('@')[0]?.replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Aarogya User';
      createPrototypeSession({
        name: displayName,
        email,
        gender: 'other',
        isGuest: false,
        isSimulated: true,
      });
      return { success: true };
    }
    return { success: true };
  };

  const resetPassword = async (email: string): Promise<AuthResult> => {
    if (!hasFirebaseConfig) {
      return { success: true };
    }

    try {
      await firebaseResetPassword(email);
      return { success: true };
    } catch (error: unknown) {
      console.error('Reset password error:', error);
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/user-not-found') {
        return { success: false, error: 'No account found with this email address.' };
      }
      return { success: false, error: (error as Error)?.message || 'Failed to send reset link. Please try again.' };
    }
  };

  const signInWithGoogle = async (): Promise<boolean> => {
    if (!hasFirebaseConfig) {
      sessionStorage.removeItem('arogya_is_new_user');
      createPrototypeSession({
        name: 'Krishna Thakkar',
        email: 'krishna@arogyacare.in',
        gender: 'other',
        isGuest: false,
        isSimulated: true,
      });
      return true;
    }

    try {
      await firebaseSignInWithGoogle();
      return true;
    } catch (error: unknown) {
      console.error('Google Sign-In error:', error);
      throw error;
    }
  };

  const continueAsGuest = () => {
    const guestUser: User = {
      id: 'guest-' + Date.now(),
      name: 'Guest User',
      email: '',
      gender: 'other',
      isGuest: true,
    };
    sessionStorage.setItem('arogya_guest_mode', JSON.stringify(guestUser));
    setUser(guestUser);
  };

  const logout = async () => {
    try {
      sessionStorage.removeItem('arogya_guest_mode');
      if (hasFirebaseConfig) {
        await signOut();
      }
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{
      user, login, signup, signInWithGoogle,
      sendOtp, verifyOtp, resetPassword,
      continueAsGuest, logout, isLoading,
      isPrototypeMode: !hasFirebaseConfig
    }}>
      {children}
    </AuthContext.Provider>
  );
};
