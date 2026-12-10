import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { clampStr } from '../lib/dateUtils';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  profileLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateProfileFields: (fields: {
    displayName?: string;
    phone?: string;
    schoolName?: string;
    biometricEnabled?: boolean;
    schoolLat?: number;
    schoolLng?: number;
    radiusMeters?: number;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setProfileLoading(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    setProfileLoading(true);
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);

    const unsub = onSnapshot(
      userRef,
      async (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
          setProfileLoading(false);
        } else {
          // Initialize teacher profile on first sign-in
          try {
            const initialProfile = {
              uid: user.uid,
              displayName: clampStr(user.displayName || 'Guru Sekolah', 100),
              email: clampStr(user.email || 'guru@sekolah.sch.id', 150),
              phone: '',
              schoolName: 'SMA Negeri 1 Julok',
              role: 'Guru' as const,
              biometricEnabled: false,
              schoolLat: 5.0046,
              schoolLng: 97.7052,
              radiusMeters: 150,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, initialProfile);
          } catch (err) {
            setProfileLoading(false);
            handleFirestoreError(err, OperationType.WRITE, userPath);
          }
        }
      },
      (err) => {
        setProfileLoading(false);
        handleFirestoreError(err, OperationType.GET, userPath);
      }
    );

    return unsub;
  }, [authReady, user]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  const updateProfileFields: AuthContextValue['updateProfileFields'] = async (
    fields
  ) => {
    if (!user || !profile) return;
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (fields.displayName !== undefined) {
      payload.displayName = clampStr(fields.displayName || profile.displayName, 100);
    }
    if (fields.phone !== undefined) {
      payload.phone = clampStr(fields.phone, 30);
    }
    if (fields.schoolName !== undefined) {
      payload.schoolName = clampStr(fields.schoolName || profile.schoolName, 120);
    }
    if (fields.biometricEnabled !== undefined) {
      payload.biometricEnabled = Boolean(fields.biometricEnabled);
    }
    if (fields.schoolLat !== undefined) {
      payload.schoolLat = Math.max(-90, Math.min(90, fields.schoolLat));
    }
    if (fields.schoolLng !== undefined) {
      payload.schoolLng = Math.max(-180, Math.min(180, fields.schoolLng));
    }
    if (fields.radiusMeters !== undefined) {
      payload.radiusMeters = Math.max(10, Math.min(50000, Math.round(fields.radiusMeters)));
    }
    try {
      await updateDoc(userRef, payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        profileLoading,
        authError,
        signInWithGoogle,
        signOutUser,
        updateProfileFields,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
