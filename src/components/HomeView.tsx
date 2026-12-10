import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Fingerprint,
  LocateFixed,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import type {
  AppRoute,
  AttendanceRecord,
  StudentAttendance,
  TeachingSchedule,
  UserProfile,
} from '../types';
import {
  CheckInDoorIcon,
  CheckOutDoorIcon,
  MenuDataMuridIcon,
  MenuMengajarIcon,
  MenuProfilIcon,
  MenuQrSiswaIcon,
  MenuRiwayatIcon,
  MenuRiwayatKelasIcon,
} from './AppIcons';
import { getInitials, haversineDistanceMeters } from '../lib/dateUtils';
import { MobileHeader } from './MobileHeader';

interface HomeViewProps {
  profile: UserProfile | null;
  todayRecord: AttendanceRecord | null;
  todaySchedules: TeachingSchedule[];
  todayStudentScans: StudentAttendance[];
  unreadCount: number;
  onOpenNotifications: () => void;
  onNavigate: (route: AppRoute) => void;
  onCheckIn: (locationLabel: string, distanceMeters: number) => Promise<void>;
  onCheckOut: () => Promise<void>;
  onUpdateLocationSettings: (fields: {
    schoolLat?: number;
    schoolLng?: number;
    radiusMeters?: number;
  }) => Promise<void>;
}

export function HomeView({
  profile,
  todayRecord,
  todaySchedules,
  todayStudentScans,
  unreadCount,
  onOpenNotifications,
  onNavigate,
  onCheckIn,
  onCheckOut,
  onUpdateLocationSettings,
}: HomeViewProps) {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'checking' | 'ready' | 'unavailable'>('checking');
  const [simulateInRadius, setSimulateInRadius] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const displayName = profile?.displayName || 'Desi Muliana';
  const schoolName = profile?.schoolName || 'SMA Negeri 1 Julok';
  const initials = getInitials(displayName);

  const schoolLat = profile?.schoolLat ?? 5.0046;
  const schoolLng = profile?.schoolLng ?? 97.7052;
  const radiusMeters = profile?.radiusMeters ?? 150;

  const requestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('unavailable');
      return;
    }
    setGpsStatus('checking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGpsStatus('ready');
      },
      () => {
        setGpsStatus('unavailable');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    requestGps();
  }, []);

  const measuredDistance = coords
    ? haversineDistanceMeters(coords.lat, coords.lng, schoolLat, schoolLng)
    : null;

  const inRadius =
    simulateInRadius ||
    (measuredDistance !== null && measuredDistance <= radiusMeters);

  const effectiveDistance = simulateInRadius
    ? 12
    : measuredDistance ?? 9999;

  const hasCheckedIn = Boolean(todayRecord?.checkInTime);
  const hasCheckedOut = Boolean(todayRecord?.checkOutTime);
  const hasLeaveStatus =
    todayRecord && (todayRecord.status === 'Izin' || todayRecord.status === 'Sakit');

  const handleFloatingAction = async () => {
    if (submitting) return;

    if (hasLeaveStatus) {
      setFeedback(`Status hari ini tercatat: ${todayRecord?.status}.`);
      return;
    }

    if (!hasCheckedIn && !inRadius) {
      setLocationModalOpen(true);
      return;
    }

    setSubmitting(true);
    try {
      if (!hasCheckedIn) {
        await onCheckIn(
          simulateInRadius ? `${schoolName} (Simulasi)` : schoolName,
          effectiveDistance
        );
        setFeedback('Check-in berhasil dicatat.');
      } else if (!hasCheckedOut) {
        await onCheckOut();
        setFeedback('Check-out berhasil dicatat.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCalibrateSchoolHere = async () => {
    if (!coords) return;
    setSubmitting(true);
    try {
      await onUpdateLocationSettings({
        schoolLat: coords.lat,
        schoolLng: coords.lng,
      });
      setSimulateInRadius(false);
      setLocationModalOpen(false);
      setFeedback('Titik koordinat sekolah diperbarui ke lokasi Anda saat ini.');
    } finally {
      setSubmitting(false);
    }
  };

  const menuItems: Array<{
    id: AppRoute;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'riwayat', label: 'Riwayat', icon: <MenuRiwayatIcon /> },
    { id: 'mengajar', label: 'Mengajar', icon: <MenuMengajarIcon /> },
    { id: 'data-murid', label: 'Data Murid', icon: <MenuDataMuridIcon /> },
    { id: 'riwayat-kelas', label: 'Riwayat Kelas', icon: <MenuRiwayatKelasIcon /> },
    { id: 'qr-siswa', label: 'QR Siswa', icon: <MenuQrSiswaIcon /> },
    { id: 'profil', label: 'Profil', icon: <MenuProfilIcon /> },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FC] pb-28 lg:pb-12">
      <MobileHeader
        unreadCount={unreadCount}
        onOpenNotifications={onOpenNotifications}
      />

      {/* Desktop Top Strip */}
      <div className="hidden lg:flex items-center justify-between px-8 pt-5 pb-3 max-w-6xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Beranda Presensi</h1>
          <p className="text-sm text-slate-500 mt-0.5">{schoolName}</p>
        </div>
        <button
          type="button"
          onClick={() => setLocationModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <MapPin className="w-4 h-4 text-[#1E46B8]" />
          <span>
            {inRadius
              ? `Dalam Radius (${effectiveDistance} m)`
              : measuredDistance !== null
                ? `Di Luar Radius (${measuredDistance.toLocaleString('id-ID')} m)`
                : 'Cek Lokasi Radius'}
          </span>
        </button>
      </div>

      <div className="px-4 lg:px-8 mt-3 lg:mt-2 max-w-6xl mx-auto">
        {feedback && (
          <div className="mb-4 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              aria-label="Tutup pesan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Column (matches reference screenshot on mobile) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Floating User & Check-in/Check-out Card */}
            <section className="bg-white rounded-[22px] p-5 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">
              <div className="flex items-center gap-4">
                <div
                  aria-label={`Singkatan nama ${initials}`}
                  className="w-16 h-16 rounded-2xl bg-[#1E46B8] text-white font-bold text-xl uppercase tracking-wide flex items-center justify-center shrink-0 select-none"
                >
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[18px] sm:text-[19px] font-bold text-slate-900 leading-snug break-words">
                    {displayName}
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5 truncate">
                    {schoolName}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 my-4" />

              <div className="grid grid-cols-2 divide-x divide-slate-100">
                <div className="flex items-center gap-3 pr-3">
                  <div className="w-11 h-11 rounded-xl bg-[#EEF5FF] flex items-center justify-center shrink-0">
                    <CheckInDoorIcon />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">Check-in</p>
                    <p className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                      {todayRecord?.checkInTime ||
                        (hasLeaveStatus ? todayRecord?.status : '—')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pl-4">
                  <div className="w-11 h-11 rounded-xl bg-[#FEF2F2] flex items-center justify-center shrink-0">
                    <CheckOutDoorIcon />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">Check-out</p>
                    <p className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                      {todayRecord?.checkOutTime || '—'}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* MENU 4-Column Grid (6 tiles: 4 top + 2 bottom-left) */}
            <section aria-labelledby="menu-heading">
              <h3
                id="menu-heading"
                className="text-xs font-bold tracking-wider text-slate-500 uppercase mb-3.5 px-0.5"
              >
                MENU
              </h3>

              <div className="grid grid-cols-4 gap-x-3 gap-y-5 sm:gap-5">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="group flex flex-col items-center gap-2 focus:outline-none cursor-pointer"
                  >
                    <div className="w-full aspect-square max-w-[78px] bg-white rounded-2xl shadow-[0_4px_16px_rgba(15,23,42,0.05)] group-hover:shadow-[0_8px_20px_rgba(30,70,184,0.12)] group-active:scale-95 transition-all flex items-center justify-center p-2">
                      {item.icon}
                    </div>
                    <span className="text-[11.5px] sm:text-xs font-bold text-slate-800 text-center leading-tight">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Secondary Desktop Overview Column (visible cleanly on lg+ so desktop has full presence) */}
          <div className="hidden lg:block lg:col-span-5 space-y-5">
            <div className="bg-white rounded-[22px] p-5 shadow-[0_6px_24px_rgba(15,23,42,0.06)] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Ringkasan Hari Ini
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('mengajar')}
                  className="text-xs font-semibold text-[#1E46B8] hover:underline cursor-pointer"
                >
                  Lihat Jadwal
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#EBF7FF] border border-[#C5E8FE] p-3.5">
                  <p className="text-xl font-bold text-[#0284C7] tabular-nums">
                    {todaySchedules.length}
                  </p>
                  <p className="text-xs font-medium text-slate-600 mt-0.5">
                    Jadwal Mengajar
                  </p>
                </div>
                <div className="rounded-xl bg-[#F3F0FF] border border-[#DFD8FE] p-3.5">
                  <p className="text-xl font-bold text-[#4F46E5] tabular-nums">
                    {todayStudentScans.length}
                  </p>
                  <p className="text-xs font-medium text-slate-600 mt-0.5">
                    Siswa Terpindai
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleFloatingAction()}
                disabled={submitting || hasCheckedOut || Boolean(hasLeaveStatus)}
                className={`w-full min-h-[48px] px-5 py-3 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
                  hasCheckedOut || hasLeaveStatus
                    ? 'bg-emerald-600 text-white cursor-default'
                    : inRadius || hasCheckedIn
                      ? 'bg-[#1E46B8] hover:bg-[#193A9C] text-white shadow-md shadow-[#1E46B8]/20'
                      : 'bg-[#94A3B8] hover:bg-slate-500 text-white'
                }`}
              >
                {hasCheckedOut ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <Fingerprint className="w-5 h-5" />
                )}
                <span>
                  {hasLeaveStatus
                    ? `Status: ${todayRecord?.status}`
                    : hasCheckedOut
                      ? 'Presensi Hari Ini Selesai'
                      : hasCheckedIn
                        ? 'Check-out Sekarang'
                        : inRadius
                          ? 'Check-in Sekarang'
                          : 'Di Luar Radius'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Bottom-Right Check-in / Radius Button (matches Screenshot 1 on mobile) */}
      <div className="lg:hidden fixed bottom-6 right-5 z-30">
        <button
          type="button"
          onClick={() => void handleFloatingAction()}
          disabled={submitting || hasCheckedOut || Boolean(hasLeaveStatus)}
          className={`min-h-[50px] px-5 py-3 rounded-2xl font-semibold text-sm flex items-center gap-2.5 shadow-lg transition-all active:scale-95 cursor-pointer ${
            hasCheckedOut || hasLeaveStatus
              ? 'bg-emerald-600 text-white shadow-emerald-600/25'
              : inRadius || hasCheckedIn
                ? 'bg-[#1E46B8] text-white shadow-[#1E46B8]/30'
                : 'bg-[#9CA3AF] text-white shadow-slate-500/25'
          }`}
        >
          {hasCheckedOut ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : (
            <Fingerprint className="w-5 h-5" />
          )}
          <span>
            {hasLeaveStatus
              ? todayRecord?.status
              : hasCheckedOut
                ? 'Selesai'
                : hasCheckedIn
                  ? 'Check-out'
                  : inRadius
                    ? 'Check-in'
                    : 'Di Luar Radius'}
          </span>
        </button>
      </div>

      {/* Radius & GPS Settings Modal */}
      {locationModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Status Radius Presensi"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#1E46B8] flex items-center justify-center">
                  <Navigation className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Lokasi & Radius Sekolah
                  </h3>
                  <p className="text-xs text-slate-500">{schoolName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Status GPS Perangkat</span>
                <span className="font-semibold text-slate-800">
                  {gpsStatus === 'checking'
                    ? 'Mencari sinyal...'
                    : gpsStatus === 'ready'
                      ? 'Aktif'
                      : 'Izin lokasi belum aktif'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Jarak ke Sekolah</span>
                <span className="font-mono font-semibold text-slate-800 tabular-nums">
                  {simulateInRadius
                    ? '12 m (Simulasi)'
                    : measuredDistance !== null
                      ? `${measuredDistance.toLocaleString('id-ID')} m`
                      : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Batas Radius Diizinkan</span>
                <span className="font-mono font-semibold text-slate-800 tabular-nums">
                  {radiusMeters} m
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={requestGps}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LocateFixed className="w-4 h-4 text-[#1E46B8]" />
                Perbarui Lokasi GPS
              </button>

              {coords && (
                <button
                  type="button"
                  onClick={() => void handleCalibrateSchoolHere()}
                  disabled={submitting}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-50 text-xs font-semibold text-[#1E46B8] hover:bg-sky-100 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  Atur Titik Sekolah ke Lokasi Saya Sekarang
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSimulateInRadius((v) => !v);
                  setLocationModalOpen(false);
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1E46B8] text-white text-xs font-semibold hover:bg-[#193A9C] transition-colors cursor-pointer"
              >
                {simulateInRadius
                  ? 'Matikan Simulasi Radius'
                  : 'Simulasi Berada di Dalam Radius Sekolah'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
