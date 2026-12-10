import React from 'react';
import { ShieldCheck, MapPin, QrCode, CalendarCheck } from 'lucide-react';
import { SmanJulokLogo } from './AppIcons';
import { useAuth } from '../context/AuthContext';

export function LoginScreen() {
  const { signInWithGoogle, authError } = useAuth();

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex flex-col">
      {/* Curved Royal Blue Hero Header */}
      <div className="bg-[#1E46B8] text-white pt-12 pb-24 px-6 rounded-b-[36px] shadow-md">
        <div className="max-w-md mx-auto flex flex-col items-center text-center">
          <SmanJulokLogo />
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-balance">
            Presensi Guru & Siswa Terpadu
          </h1>
          <p className="mt-2 text-sm text-blue-100 max-w-xs leading-relaxed">
            Catat kehadiran guru berbasis radius sekolah, kelola jadwal mengajar, dan pindai QR siswa secara real-time.
          </p>
        </div>
      </div>

      {/* Login Card */}
      <div className="flex-1 px-5 -mt-14 pb-10">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(15,23,42,0.08)] border border-slate-100 space-y-6">
          <div className="space-y-3">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#1E46B8] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Check-in & Check-out Radius</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Validasi lokasi GPS sekolah otomatis sebelum presensi harian.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#1E46B8] flex items-center justify-center shrink-0">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Jadwal Mengajar & Riwayat</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pantau sesi mengajar aktif serta rekap kehadiran bulanan.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#1E46B8] flex items-center justify-center shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Scan QR NISN Siswa</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pindai kartu QR 10 digit NISN siswa langsung dari kamera perangkat.
                </p>
              </div>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#1E46B8] hover:bg-[#193A9C] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-3 shadow-md shadow-[#1E46B8]/20 transition-all cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            Masuk dengan Google
          </button>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Tersinkronisasi aman dengan akun sekolah Anda</span>
          </div>
        </div>
      </div>
    </div>
  );
}
