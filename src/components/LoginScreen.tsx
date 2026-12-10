import React, { useEffect, useState } from 'react';
import {
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
} from 'lucide-react';
import { SmanJulokLogo } from './AppIcons';
import { useAuth } from '../context/AuthContext';

export function LoginScreen() {
  const {
    signInWithUsername,
    registerWithUsername,
    signInWithGoogle,
    fetchAdminStatus,
    setupAdmin,
    signInAsAdmin,
    adminStatus,
    authError,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'admin'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminPassword, setAdminPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [schoolName, setSchoolName] = useState('SMA Negeri 1 Julok');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'admin') return;
    let active = true;
    setCheckingAdmin(true);
    void fetchAdminStatus().then((status) => {
      if (!active) return;
      if (status?.adminUsername) {
        setAdminUsername(status.adminUsername);
      }
      setCheckingAdmin(false);
    });
    return () => {
      active = false;
    };
  }, [mode]);

  const switchMode = (next: 'login' | 'register' | 'admin') => {
    setMode(next);
    setLocalError(null);
    clearAuthError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setLocalError(null);
    clearAuthError();

    if (mode === 'admin') {
      const isSetupMode = adminStatus?.mode === 'setup';
      if (isSetupMode && adminPassword !== confirmPassword) {
        setLocalError('Konfirmasi password admin tidak cocok.');
        return;
      }
      setSubmitting(true);
      try {
        if (isSetupMode) {
          await setupAdmin({
            username: adminUsername || 'admin',
            password: adminPassword,
          });
        } else {
          await signInAsAdmin(adminUsername || 'admin', adminPassword);
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithUsername(username, password);
      } else {
        await registerWithUsername({
          username,
          password,
          displayName,
          schoolName,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isAdminSetup = mode === 'admin' && adminStatus?.mode === 'setup';
  const combinedError = localError || authError;

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex flex-col">
      {/* Curved Royal Blue Hero Header */}
      <div className="bg-[#1E46B8] text-white pt-10 pb-24 px-6 rounded-b-[36px] shadow-md">
        <div className="max-w-md mx-auto flex flex-col items-center text-center">
          <SmanJulokLogo />
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-balance">
            Presensi Guru &amp; Siswa Terpadu
          </h1>
          <p className="mt-2 text-sm text-blue-100 max-w-xs leading-relaxed">
            {mode === 'admin'
              ? 'Portal administrator untuk memantau rekap presensi, mengelola akun guru, dan mengatur radius sekolah.'
              : 'Masuk dengan akun guru Anda untuk presensi radius sekolah, jadwal mengajar, dan scan QR siswa.'}
          </p>
        </div>
      </div>

      {/* Login / Register / Admin Card */}
      <div className="flex-1 px-5 -mt-14 pb-10">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(15,23,42,0.08)] border border-slate-100 space-y-5">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`min-h-[40px] px-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#1E46B8] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`min-h-[40px] px-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#1E46B8] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Akun
            </button>
            <button
              type="button"
              onClick={() => switchMode('admin')}
              className={`min-h-[40px] px-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1 transition-all cursor-pointer ${
                mode === 'admin'
                  ? 'bg-white text-[#1E46B8] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Admin</span>
            </button>
          </div>

          {mode === 'admin' ? (
            checkingAdmin && !adminStatus ? (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-500">
                <div className="w-7 h-7 rounded-full border-2 border-slate-200 border-t-[#1E46B8] animate-spin" />
                <p className="text-xs font-medium">Memeriksa status admin server...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {isAdminSetup ? (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900 leading-relaxed">
                      <p className="font-bold">Aktivasi Admin Pertama</p>
                      <p className="mt-0.5 text-amber-800">
                        Passcode server belum diatur. Buat username dan password admin sekarang untuk mengunci dan mengelola dashboard admin.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-start gap-2.5">
                    <KeyRound className="w-4 h-4 text-[#1E46B8] shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-700 leading-relaxed">
                      <p className="font-bold text-slate-900">Masuk Dashboard Admin</p>
                      <p className="mt-0.5 text-slate-600">
                        {adminStatus?.mode === 'env'
                          ? 'Gunakan username admin dan passcode server (ADMIN_PASSCODE).'
                          : 'Masukkan username dan password admin sekolah Anda.'}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-username"
                    className="block text-xs font-semibold text-slate-600 mb-1.5"
                  >
                    Username Admin
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-username"
                      type="text"
                      autoComplete="username"
                      value={adminUsername}
                      onChange={(e) =>
                        setAdminUsername(
                          e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '')
                        )
                      }
                      placeholder="admin"
                      minLength={3}
                      maxLength={32}
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold text-slate-600 mb-1.5"
                  >
                    {adminStatus?.mode === 'env'
                      ? 'Passcode Admin'
                      : isAdminSetup
                        ? 'Buat Password Admin'
                        : 'Password Admin'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isAdminSetup ? 'new-password' : 'current-password'}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      minLength={6}
                      maxLength={128}
                      required
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isAdminSetup && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-xs font-semibold text-slate-600 mb-1.5"
                    >
                      Konfirmasi Password Admin
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="admin-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi password admin"
                        minLength={6}
                        maxLength={128}
                        required
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                      />
                    </div>
                  </div>
                )}

                {combinedError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {combinedError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#1E46B8] hover:bg-[#193A9C] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#1E46B8]/20 transition-all cursor-pointer"
                >
                  {submitting
                    ? 'Memproses...'
                    : isAdminSetup
                      ? 'Aktifkan & Masuk Dashboard Admin'
                      : 'Masuk Dashboard Admin'}
                </button>
              </form>
            )
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <>
                    <div>
                      <label
                        htmlFor="reg-name"
                        className="block text-xs font-semibold text-slate-600 mb-1.5"
                      >
                        Nama Lengkap
                      </label>
                      <div className="relative">
                        <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="reg-name"
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Contoh: Desi Muliana"
                          maxLength={100}
                          required
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-school"
                        className="block text-xs font-semibold text-slate-600 mb-1.5"
                      >
                        Sekolah
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="reg-school"
                          type="text"
                          value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)}
                          maxLength={120}
                          required
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-username"
                    className="block text-xs font-semibold text-slate-600 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) =>
                        setUsername(
                          e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '')
                        )
                      }
                      placeholder="Contoh: desi.muliana"
                      minLength={3}
                      maxLength={32}
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-slate-600 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'login' ? 'current-password' : 'new-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      minLength={6}
                      maxLength={128}
                      required
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {combinedError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {combinedError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#1E46B8] hover:bg-[#193A9C] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#1E46B8]/20 transition-all cursor-pointer"
                >
                  {submitting
                    ? 'Memproses...'
                    : mode === 'login'
                      ? 'Masuk'
                      : 'Daftar & Masuk'}
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-slate-200" />
                <span className="px-3 text-xs font-medium text-slate-400">atau</span>
                <div className="flex-1 border-t border-slate-200" />
              </div>

              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.99] text-slate-700 font-semibold text-sm flex items-center justify-center gap-3 transition-all cursor-pointer"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                Masuk dengan Google
              </button>
            </>
          )}

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Tersinkronisasi aman dengan akun SMAN 1 Julok</span>
          </div>
        </div>
      </div>
    </div>
  );
}
