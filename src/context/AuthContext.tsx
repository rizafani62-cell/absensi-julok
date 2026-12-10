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

export interface AdminAuthStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'setup';
  adminUsername: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authMode: 'username' | 'google' | 'admin' | null;
  usernameToken: string | null;
  adminToken: string | null;
  adminStatus: AdminAuthStatus | null;
  isAuthenticated: boolean;
  authReady: boolean;
  profileLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  fetchAdminStatus: () => Promise<AdminAuthStatus | null>;
  setupAdmin: (input: { username: string; password: string }) => Promise<boolean>;
  signInAsAdmin: (username: string, password: string) => Promise<boolean>;
  signInWithUsername: (username: string, password: string) => Promise<boolean>;
  registerWithUsername: (input: {
    username: string;
    password: string;
    displayName: string;
    schoolName: string;
  }) => Promise<boolean>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<void>;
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
  const [usernameToken, setUsernameToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminAuthStatus | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setUsernameToken(null);
        setAdminToken(null);
      } else {
        setProfile((prev) =>
          prev?.authMode === 'username' || prev?.authMode === 'admin'
            ? prev
            : null
        );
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
          setProfile({
            ...(snap.data() as UserProfile),
            authMode: 'google',
          });
          setProfileLoading(false);
        } else {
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

  const safeJson = async <T,>(res: Response): Promise<T> => {
    const text = await res.text();
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(
        `Server mengembalikan respons tidak valid (HTTP ${res.status}). Pastikan endpoint /api aktif.`
      );
    }
  };

  const fetchAdminStatus = async (): Promise<AdminAuthStatus | null> => {
    try {
      const res = await fetch('/api/admin/status');
      const data = await safeJson<AdminAuthStatus & { error?: string }>(res);
      if (!res.ok) return null;
      const status: AdminAuthStatus = {
        configured: Boolean(data.configured),
        mode: data.mode || 'setup',
        adminUsername: data.adminUsername || 'admin',
      };
      setAdminStatus(status);
      return status;
    } catch {
      return null;
    }
  };

  const setupAdmin = async (input: {
    username: string;
    password: string;
  }): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await safeJson<{
        token?: string;
        profile?: UserProfile;
        error?: string;
      }>(res);
      if (!res.ok || !data.token || !data.profile) {
        setAuthError(data.error || 'Gagal mengaktifkan akun admin.');
        await fetchAdminStatus();
        return false;
      }
      if (user) {
        await signOut(auth);
      }
      setUsernameToken(null);
      setAdminToken(data.token);
      setProfile({ ...data.profile, authMode: 'admin', role: 'Admin' });
      setAdminStatus({
        configured: true,
        mode: 'claimed',
        adminUsername: data.profile.username || input.username,
      });
      return true;
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server admin.'
      );
      return false;
    }
  };

  const signInAsAdmin = async (
    username: string,
    password: string
  ): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await safeJson<{
        token?: string;
        profile?: UserProfile;
        error?: string;
      }>(res);
      if (!res.ok || !data.token || !data.profile) {
        setAuthError(data.error || 'Gagal masuk ke dashboard admin.');
        if (res.status === 409) {
          await fetchAdminStatus();
        }
        return false;
      }
      if (user) {
        await signOut(auth);
      }
      setUsernameToken(null);
      setAdminToken(data.token);
      setProfile({ ...data.profile, authMode: 'admin', role: 'Admin' });
      return true;
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server admin.'
      );
      return false;
    }
  };

  const signInWithUsername = async (
    username: string,
    password: string
  ): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await safeJson<{
        token?: string;
        profile?: UserProfile;
        error?: string;
      }>(res);
      if (!res.ok || !data.token || !data.profile) {
        setAuthError(data.error || 'Gagal masuk dengan username.');
        return false;
      }
      if (user) {
        await signOut(auth);
      }
      setAdminToken(null);
      setUsernameToken(data.token);
      setProfile({ ...data.profile, authMode: 'username' });
      return true;
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server autentikasi.'
      );
      return false;
    }
  };

  const registerWithUsername = async (input: {
    username: string;
    password: string;
    displayName: string;
    schoolName: string;
  }): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await safeJson<{
        token?: string;
        profile?: UserProfile;
        error?: string;
      }>(res);
      if (!res.ok || !data.token || !data.profile) {
        setAuthError(data.error || 'Gagal mendaftarkan username.');
        return false;
      }
      if (user) {
        await signOut(auth);
      }
      setAdminToken(null);
      setUsernameToken(data.token);
      setProfile({ ...data.profile, authMode: 'username' });
      return true;
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server autentikasi.'
      );
      return false;
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ) => {
    if (!usernameToken) {
      throw new Error('Perubahan password hanya tersedia untuk akun username.');
    }
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${usernameToken}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await safeJson<{ error?: string }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Gagal mengganti password.');
    }
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      setUsernameToken(null);
      setAdminToken(null);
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
    setUsernameToken(null);
    setAdminToken(null);
    setProfile(null);
    if (user) {
      await signOut(auth);
    }
  };

  const updateProfileFields: AuthContextValue['updateProfileFields'] = async (
    fields
  ) => {
    if (!profile) return;

    if (usernameToken) {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${usernameToken}`,
        },
        body: JSON.stringify(fields),
      });
      const data = await safeJson<{
        profile?: UserProfile;
        error?: string;
      }>(res);
      if (!res.ok || !data.profile) {
        throw new Error(data.error || 'Gagal memperbarui profil.');
      }
      setProfile({ ...data.profile, authMode: 'username' });
      return;
    }

    if (!user) return;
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
      payload.radiusMeters = Math.max(
        10,
        Math.min(50000, Math.round(fields.radiusMeters))
      );
    }
    try {
      await updateDoc(userRef, payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  };

  const authMode: 'username' | 'google' | 'admin' | null = adminToken
    ? 'admin'
    : usernameToken
      ? 'username'
      : user
        ? 'google'
        : null;

  const isAuthenticated = Boolean(
    user ||
      (usernameToken && profile?.authMode === 'username') ||
      (adminToken && profile?.authMode === 'admin')
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authMode,
        usernameToken,
        adminToken,
        adminStatus,
        isAuthenticated,
        authReady,
        profileLoading,
        authError,
        clearAuthError: () => setAuthError(null),
        fetchAdminStatus,
        setupAdmin,
        signInAsAdmin,
        signInWithUsername,
        registerWithUsername,
        changePassword,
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
