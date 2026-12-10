import React, { useState } from 'react';
import {
  AtSign,
  Camera,
  ChevronRight,
  Fingerprint,
  Lock,
  LogOut,
  Mail,
  Phone,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types';
import { getInitials } from '../lib/dateUtils';
import { MobileHeader } from './MobileHeader';

interface ProfilViewProps {
  profile: UserProfile | null;
  unreadCount: number;
  onBack: () => void;
  onOpenNotifications: () => void;
  onUpdateProfile: (fields: {
    displayName?: string;
    phone?: string;
    schoolName?: string;
    biometricEnabled?: boolean;
  }) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ProfilView({
  profile,
  unreadCount,
  onBack,
  onOpenNotifications,
  onUpdateProfile,
  onChangePassword,
  onSignOut,
}: ProfilViewProps) {
  const displayName = profile?.displayName || 'Desi Muliana';
  const email = profile?.email || 'desimuliana@gmail.com';
  const username = profile?.username;
  const phone = profile?.phone || '';
  const schoolName = profile?.schoolName || 'SMA Negeri 1 Julok';
  const biometricEnabled = profile?.biometricEnabled ?? false;
  const initials = getInitials(displayName);

  const [editOpen, setEditOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [nameInput, setNameInput] = useState(displayName);
  const [phoneInput, setPhoneInput] = useState(phone);
  const [schoolInput, setSchoolInput] = useState(schoolName);
  const [saving, setSaving] = useState(false);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdMessage, setPwdMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const openEdit = () => {
    setNameInput(displayName);
    setPhoneInput(phone);
    setSchoolInput(schoolName);
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({
        displayName: nameInput,
        phone: phoneInput,
        schoolName: schoolInput,
      });
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] pb-12">
      <MobileHeader
        showBack
        onBack={onBack}
        unreadCount={unreadCount}
        onOpenNotifications={onOpenNotifications}
      />

      <div className="px-4 lg:px-8 -mt-14 lg:mt-6 max-w-2xl mx-auto space-y-6">
        {/* Top Profile Card (matches Screenshot 5) */}
        <section className="bg-white rounded-[22px] p-5 shadow-[0_6px_24px_rgba(15,23,42,0.06)] flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-full bg-[#EBF4FD] text-[#0EA5E9] font-extrabold text-2xl flex items-center justify-center border border-sky-100">
              {initials}
            </div>
            <button
              type="button"
              onClick={openEdit}
              aria-label="Edit profil"
              className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-[#0EA5E9] text-white border-2 border-white flex items-center justify-center shadow-sm hover:bg-sky-600 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-[20px] font-bold text-slate-900 truncate">
              {displayName}
            </h1>
            <p className="text-sm text-slate-500 truncate mt-0.5">{email}</p>
            <p className="text-xs font-bold text-[#0EA5E9] mt-2">
              {profile?.role || 'Guru'} · {schoolName}
            </p>
          </div>
        </section>

        {/* Kontak & Akun */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold text-slate-500 px-1">
            Kontak &amp; Akun
          </h2>
          <div className="bg-white rounded-[22px] shadow-[0_4px_16px_rgba(15,23,42,0.04)] border border-slate-100 divide-y divide-slate-100">
            {username && (
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-3.5 text-slate-600 shrink-0">
                  <AtSign className="w-5 h-5 text-slate-500" />
                  <span className="text-sm font-medium">Username</span>
                </div>
                <span className="text-sm font-bold text-slate-900 text-right font-mono">
                  @{username}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex items-center gap-3.5 text-slate-600 shrink-0">
                <Mail className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium">Email</span>
              </div>
              <span className="text-sm font-bold text-slate-900 text-right break-all">
                {email}
              </span>
            </div>

            <button
              type="button"
              onClick={openEdit}
              className="w-full flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5 text-slate-600 shrink-0">
                <Phone className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium">Telepon</span>
              </div>
              <span className="text-sm font-bold text-slate-900 text-right">
                {phone || 'Tidak tersedia'}
              </span>
            </button>
          </div>
        </section>

        {/* Keamanan */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold text-slate-500 px-1">Keamanan</h2>
          <div className="bg-white rounded-[22px] shadow-[0_4px_16px_rgba(15,23,42,0.04)] border border-slate-100 divide-y divide-slate-100">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="w-full flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <Lock className="w-5 h-5 text-slate-500 shrink-0" />
                <span className="text-sm font-bold text-slate-900">
                  Ganti Password
                </span>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400" />
            </button>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <Fingerprint className="w-5 h-5 text-slate-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">
                    Login Biometrik
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Aktifkan agar masuk lebih cepat
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={biometricEnabled}
                aria-label="Aktifkan Login Biometrik"
                onClick={() =>
                  void onUpdateProfile({ biometricEnabled: !biometricEnabled })
                }
                className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                  biometricEnabled ? 'bg-[#1E46B8]' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    biometricEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Logout Button */}
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="w-full min-h-[52px] rounded-2xl bg-white border border-red-200 hover:bg-red-50 text-red-500 font-bold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <LogOut className="w-5 h-5" />
          <span>Keluar</span>
        </button>
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Profil Guru"
        >
          <form
            onSubmit={handleSaveProfile}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Edit Profil</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={100}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Sekolah
                </label>
                <input
                  type="text"
                  value={schoolInput}
                  onChange={(e) => setSchoolInput(e.target.value)}
                  maxLength={120}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nomor Telepon
                </label>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  maxLength={30}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-xl bg-[#1E46B8] text-white text-sm font-semibold hover:bg-[#193A9C] transition-colors cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </form>
        </div>
      )}

      {/* Password Modal */}
      {passwordModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Ganti Password"
        >
          {profile?.authMode === 'username' ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPwdMessage(null);
                if (newPwd !== confirmPwd) {
                  setPwdMessage({
                    type: 'error',
                    text: 'Konfirmasi password baru tidak cocok.',
                  });
                  return;
                }
                setSaving(true);
                try {
                  await onChangePassword(currentPwd, newPwd);
                  setCurrentPwd('');
                  setNewPwd('');
                  setConfirmPwd('');
                  setPwdMessage({
                    type: 'success',
                    text: 'Password berhasil diperbarui.',
                  });
                } catch (err) {
                  setPwdMessage({
                    type: 'error',
                    text:
                      err instanceof Error
                        ? err.message
                        : 'Gagal mengganti password.',
                  });
                } finally {
                  setSaving(false);
                }
              }}
              className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Ganti Password
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setPasswordModalOpen(false);
                    setPwdMessage(null);
                  }}
                  className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Password Saat Ini
                  </label>
                  <input
                    type="password"
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Password Baru
                  </label>
                  <input
                    type="password"
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    minLength={6}
                    maxLength={128}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Konfirmasi Password Baru
                  </label>
                  <input
                    type="password"
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    minLength={6}
                    maxLength={128}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>
              </div>

              {pwdMessage && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold ${
                    pwdMessage.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {pwdMessage.text}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[46px] rounded-xl bg-[#1E46B8] text-white text-sm font-semibold hover:bg-[#193A9C] transition-colors cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Password Baru'}
              </button>
            </form>
          ) : (
            <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Keamanan Akun Google
                </h3>
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Akun Absensi SMAN 1 Julok Anda terhubung menggunakan autentikasi Google (
                <span className="font-semibold text-slate-900">{email}</span>).
                Perubahan kata sandi dan verifikasi dua langkah dikelola langsung
                melalui pengaturan keamanan Akun Google Anda.
              </p>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#1E46B8] text-white text-sm font-semibold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
