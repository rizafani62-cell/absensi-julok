import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  Download,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SmanJulokLogo } from './AppIcons';
import type { AdminOverviewData, UserProfile } from '../types';

type AdminSection = 'overview' | 'teachers' | 'attendance' | 'settings';

interface AdminDashboardProps {
  adminToken: string;
  profile: UserProfile | null;
  onSignOut: () => Promise<void>;
}

function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function AdminDashboard({
  adminToken,
  profile,
  onSignOut,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [teacherQuery, setTeacherQuery] = useState('');
  const [attendanceSubTab, setAttendanceSubTab] = useState<'guru' | 'siswa'>('guru');
  const [attendanceDate, setAttendanceDate] = useState<string>(getTodayDateStr());
  const [showAllDates, setShowAllDates] = useState(false);
  const [attendanceQuery, setAttendanceQuery] = useState('');

  // Add Teacher Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingTeacher, setSavingTeacher] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<UserProfile | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resettingPw, setResettingPw] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'teacher'; uid: string; label: string }
    | { kind: 'attendance'; id: string; label: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  // School Settings Form
  const [schoolName, setSchoolName] = useState('SMA Negeri 1 Julok');
  const [schoolLat, setSchoolLat] = useState('5.0046');
  const [schoolLng, setSchoolLng] = useState('97.7052');
  const [radiusMeters, setRadiusMeters] = useState('150');
  const [savingSettings, setSavingSettings] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const apiCall = useCallback(
    async <T,>(url: string, options: RequestInit = {}): Promise<T> => {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          ...(options.headers || {}),
        },
      });
      const text = await res.text();
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        throw new Error(`Respons server tidak valid (HTTP ${res.status}).`);
      }
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          void onSignOut();
        }
        throw new Error(
          typeof parsed.error === 'string'
            ? parsed.error
            : `Permintaan gagal (HTTP ${res.status}).`
        );
      }
      return parsed as T;
    },
    [adminToken, onSignOut]
  );

  const loadOverview = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      setErrorMsg(null);
      try {
        const res = await apiCall<AdminOverviewData>('/api/admin/overview');
        setData(res);
        setSchoolName(res.schoolSettings.schoolName);
        setSchoolLat(String(res.schoolSettings.schoolLat));
        setSchoolLng(String(res.schoolSettings.schoolLng));
        setRadiusMeters(String(res.schoolSettings.radiusMeters));
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Gagal memuat data dashboard admin.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiCall]
  );

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  const todayDate = getTodayDateStr();

  const teacherMap = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const t of data?.teachers || []) {
      map.set(t.uid, t);
    }
    return map;
  }, [data]);

  const todayTeacherRecords = useMemo(() => {
    return (data?.attendanceRecords || []).filter((r) => r.date === todayDate);
  }, [data, todayDate]);

  const todayStudentScans = useMemo(() => {
    return (data?.studentAttendances || []).filter((s) => s.date === todayDate);
  }, [data, todayDate]);

  const filteredTeachers = useMemo(() => {
    const q = teacherQuery.trim().toLowerCase();
    const list = data?.teachers || [];
    if (!q) return list;
    return list.filter(
      (t) =>
        t.displayName.toLowerCase().includes(q) ||
        (t.username || '').toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q)
    );
  }, [data, teacherQuery]);

  const filteredTeacherAttendance = useMemo(() => {
    const q = attendanceQuery.trim().toLowerCase();
    return (data?.attendanceRecords || []).filter((rec) => {
      if (!showAllDates && attendanceDate && rec.date !== attendanceDate) {
        return false;
      }
      if (!q) return true;
      const teacher = teacherMap.get(rec.uid);
      return (
        (teacher?.displayName || '').toLowerCase().includes(q) ||
        (teacher?.username || '').toLowerCase().includes(q) ||
        rec.status.toLowerCase().includes(q) ||
        rec.locationLabel.toLowerCase().includes(q)
      );
    });
  }, [data, teacherMap, showAllDates, attendanceDate, attendanceQuery]);

  const filteredStudentAttendance = useMemo(() => {
    const q = attendanceQuery.trim().toLowerCase();
    return (data?.studentAttendances || []).filter((rec) => {
      if (!showAllDates && attendanceDate && rec.date !== attendanceDate) {
        return false;
      }
      if (!q) return true;
      return (
        rec.studentName.toLowerCase().includes(q) ||
        rec.nisn.toLowerCase().includes(q) ||
        rec.className.toLowerCase().includes(q) ||
        rec.status.toLowerCase().includes(q)
      );
    });
  }, [data, showAllDates, attendanceDate, attendanceQuery]);

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingTeacher) return;
    setSavingTeacher(true);
    setErrorMsg(null);
    try {
      await apiCall('/api/admin/teachers', {
        method: 'POST',
        body: JSON.stringify({
          displayName: newName,
          username: newUsername,
          phone: newPhone,
          password: newPassword,
          schoolName: data?.schoolSettings.schoolName,
        }),
      });
      setAddOpen(false);
      setNewName('');
      setNewUsername('');
      setNewPhone('');
      setNewPassword('');
      await loadOverview(false);
      showToast('Akun guru baru berhasil dibuat.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menambah guru.');
    } finally {
      setSavingTeacher(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resettingPw) return;
    setResettingPw(true);
    setErrorMsg(null);
    try {
      await apiCall(`/api/admin/teachers/${resetTarget.uid}/reset-password`, {
        method: 'PATCH',
        body: JSON.stringify({ newPassword: resetPasswordVal }),
      });
      setResetTarget(null);
      setResetPasswordVal('');
      showToast(`Password untuk ${resetTarget.displayName} berhasil direset.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mereset password.');
    } finally {
      setResettingPw(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      if (deleteTarget.kind === 'teacher') {
        await apiCall(`/api/admin/teachers/${deleteTarget.uid}`, {
          method: 'DELETE',
        });
        showToast(`Akun ${deleteTarget.label} telah dihapus.`);
      } else {
        await apiCall(`/api/admin/attendance/${deleteTarget.id}`, {
          method: 'DELETE',
        });
        showToast('Catatan presensi berhasil dihapus.');
      }
      setDeleteTarget(null);
      await loadOverview(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus data.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSettings) return;
    const latNum = Number(schoolLat);
    const lngNum = Number(schoolLng);
    const radNum = Number(radiusMeters);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum) || !Number.isFinite(radNum)) {
      setErrorMsg('Koordinat latitude, longitude, dan radius harus berupa angka valid.');
      return;
    }
    setSavingSettings(true);
    setErrorMsg(null);
    try {
      await apiCall('/api/admin/school-settings', {
        method: 'PATCH',
        body: JSON.stringify({
          schoolName,
          schoolLat: latNum,
          schoolLng: lngNum,
          radiusMeters: radNum,
        }),
      });
      await loadOverview(false);
      showToast('Pengaturan lokasi & radius sekolah berhasil diperbarui.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan sekolah.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Browser tidak mendukung geolokasi.');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSchoolLat(pos.coords.latitude.toFixed(6));
        setSchoolLng(pos.coords.longitude.toFixed(6));
        setLocatingGps(false);
      },
      () => {
        setErrorMsg('Gagal mendapatkan titik koordinat GPS dari perangkat.');
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleExportCsv = () => {
    if (attendanceSubTab === 'guru') {
      const headers = ['Tanggal', 'Nama Guru', 'Username', 'Status', 'Masuk', 'Pulang', 'Jarak (m)', 'Lokasi'];
      const rows = filteredTeacherAttendance.map((rec) => {
        const t = teacherMap.get(rec.uid);
        return [
          rec.date,
          t?.displayName || rec.uid,
          t?.username || '-',
          rec.status,
          rec.checkInTime || '-',
          rec.checkOutTime || '-',
          rec.distanceMeters,
          rec.locationLabel,
        ]
          .map(escapeCsvCell)
          .join(',');
      });
      const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rekap-presensi-guru-${showAllDates ? 'semua' : attendanceDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const headers = ['Tanggal', 'NISN', 'Nama Siswa', 'Kelas', 'Jam Scan', 'Status', 'Metode'];
      const rows = filteredStudentAttendance.map((rec) =>
        [
          rec.date,
          rec.nisn,
          rec.studentName,
          rec.className,
          rec.scanTime,
          rec.status,
          rec.method === 'qr' ? 'QR Scan' : 'Input Manual',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rekap-presensi-siswa-${showAllDates ? 'semua' : attendanceDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'teachers', label: 'Data Guru', icon: Users },
    { id: 'attendance', label: 'Rekap Presensi', icon: CalendarCheck },
    { id: 'settings', label: 'Pengaturan Radius', icon: Settings },
  ];

  const sectionTitle =
    navItems.find((item) => item.id === section)?.label || 'Ringkasan';

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex flex-col lg:flex-row">
      {/* Desktop Sidebar (260px fixed) */}
      <aside className="hidden lg:flex lg:w-[260px] lg:shrink-0 lg:flex-col bg-[#0F276D] text-white border-r border-blue-950/40">
        <div className="p-6 border-b border-white/10">
          <SmanJulokLogo />
          <div className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-xs font-semibold text-blue-100">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
            <span>Portal Administrator</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#1E46B8] shadow-sm'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-white/10">
            <p className="text-xs font-semibold text-blue-200">Masuk sebagai</p>
            <p className="text-sm font-bold text-white truncate">
              @{profile?.username || 'admin'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-red-500/20 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Mobile + Desktop Breadcrumb) */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="lg:hidden bg-[#1E46B8] px-3 py-1.5 rounded-xl text-white text-xs font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>Admin</span>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Absensi SMAN 1 Julok / Dashboard Admin
                </p>
                <h1 className="text-lg font-bold text-slate-900">{sectionTitle}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadOverview(true)}
                disabled={refreshing}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                />
                <span>Segarkan</span>
              </button>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="lg:hidden min-h-[38px] px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

          {/* Mobile Section Switcher */}
          <div className="lg:hidden mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#1E46B8] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
          {toast && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center justify-between">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-red-600 hover:text-red-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-2xl p-5 animate-pulse space-y-3"
                >
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-7 w-16 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          ) : section === 'overview' ? (
            <div className="space-y-5">
              {/* 4-Column KPI Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                    <span>Total Guru Terdaftar</span>
                    <Users className="w-4 h-4 text-[#1E46B8]" />
                  </div>
                  <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {data?.teachers.length ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Akun username aktif</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                    <span>Presensi Guru Hari Ini</span>
                    <CalendarCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {todayTeacherRecords.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 font-mono">{todayDate}</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                    <span>Scan QR Siswa Hari Ini</span>
                    <QrCode className="w-4 h-4 text-indigo-600" />
                  </div>
                  <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {todayStudentScans.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Total {(data?.students.length ?? 0).toLocaleString('id-ID')} siswa terdata
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                    <span>Radius Sekolah Aktif</span>
                    <MapPin className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {data?.schoolSettings.radiusMeters ?? 150} m
                  </p>
                  <p className="mt-1 text-xs text-slate-500 truncate">
                    {data?.schoolSettings.schoolName || 'SMA Negeri 1 Julok'}
                  </p>
                </div>
              </div>

              {/* Overview Tables */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        Presensi Guru Hari Ini
                      </h2>
                      <p className="text-xs text-slate-500 font-mono">{todayDate}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('attendance')}
                      className="text-xs font-semibold text-[#1E46B8] hover:underline cursor-pointer"
                    >
                      Lihat semua
                    </button>
                  </div>

                  {todayTeacherRecords.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Belum ada guru yang melakukan check-in hari ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            <th className="py-2.5 px-4">Guru</th>
                            <th className="py-2.5 px-3">Masuk</th>
                            <th className="py-2.5 px-3">Pulang</th>
                            <th className="py-2.5 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {todayTeacherRecords.slice(0, 8).map((rec) => {
                            const teacher = teacherMap.get(rec.uid);
                            return (
                              <tr key={rec.id} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-4">
                                  <p className="font-semibold text-slate-900">
                                    {teacher?.displayName || rec.uid}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    @{teacher?.username || '-'}
                                  </p>
                                </td>
                                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                                  {rec.checkInTime || '-'}
                                </td>
                                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                                  {rec.checkOutTime || '-'}
                                </td>
                                <td className="py-2.5 px-4">
                                  <span
                                    className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                      rec.status === 'Hadir'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {rec.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        Scan QR Siswa Hari Ini
                      </h2>
                      <p className="text-xs text-slate-500 font-mono">{todayDate}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAttendanceSubTab('siswa');
                        setSection('attendance');
                      }}
                      className="text-xs font-semibold text-[#1E46B8] hover:underline cursor-pointer"
                    >
                      Lihat semua
                    </button>
                  </div>

                  {todayStudentScans.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Belum ada scan QR siswa pada hari ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            <th className="py-2.5 px-4">Siswa</th>
                            <th className="py-2.5 px-3">NISN</th>
                            <th className="py-2.5 px-3">Jam</th>
                            <th className="py-2.5 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {todayStudentScans.slice(0, 8).map((scan) => (
                            <tr key={scan.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-4">
                                <p className="font-semibold text-slate-900">
                                  {scan.studentName}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {scan.className}
                                </p>
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                                {scan.nisn}
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                                {scan.scanTime}
                              </td>
                              <td className="py-2.5 px-4">
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                    scan.status === 'Hadir'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}
                                >
                                  {scan.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : section === 'teachers' ? (
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={teacherQuery}
                    onChange={(e) => setTeacherQuery(e.target.value)}
                    placeholder="Cari nama atau username guru..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1E46B8] hover:bg-[#193A9C] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Akun Guru</span>
                </button>
              </div>

              {filteredTeachers.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700">
                    {teacherQuery
                      ? 'Tidak ada akun guru yang cocok dengan pencarian.'
                      : 'Belum ada akun guru terdaftar.'}
                  </p>
                  <p className="text-xs text-slate-500">
                    Tambahkan akun guru baru atau arahkan guru untuk mendaftar lewat tab Daftar Akun.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        <th className="py-3 px-5">Nama Guru</th>
                        <th className="py-3 px-4">Username</th>
                        <th className="py-3 px-4">Telepon</th>
                        <th className="py-3 px-4">Radius</th>
                        <th className="py-3 px-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredTeachers.map((t) => (
                        <tr key={t.uid} className="hover:bg-slate-50/70">
                          <td className="py-3 px-5">
                            <p className="font-semibold text-slate-900">{t.displayName}</p>
                            <p className="text-[11px] text-slate-500">{t.schoolName}</p>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-700">
                            @{t.username || '-'}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                            {t.phone || '-'}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                            {t.radiusMeters} m
                          </td>
                          <td className="py-3 px-5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(t);
                                  setResetPasswordVal('');
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Reset Password</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    kind: 'teacher',
                                    uid: t.uid,
                                    label: t.displayName,
                                  })
                                }
                                aria-label={`Hapus ${t.displayName}`}
                                className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : section === 'attendance' ? (
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex p-1 rounded-xl bg-slate-100">
                    <button
                      type="button"
                      onClick={() => setAttendanceSubTab('guru')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        attendanceSubTab === 'guru'
                          ? 'bg-white text-[#1E46B8] shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      Presensi Guru ({filteredTeacherAttendance.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttendanceSubTab('siswa')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        attendanceSubTab === 'siswa'
                          ? 'bg-white text-[#1E46B8] shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      Presensi Siswa ({filteredStudentAttendance.length})
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ekspor CSV</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={attendanceQuery}
                      onChange={(e) => setAttendanceQuery(e.target.value)}
                      placeholder={
                        attendanceSubTab === 'guru'
                          ? 'Cari nama guru, username, atau lokasi...'
                          : 'Cari nama siswa, NISN, atau kelas...'
                      }
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={attendanceDate}
                      disabled={showAllDates}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAllDates((v) => !v)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        showAllDates
                          ? 'border-[#1E46B8] bg-blue-50 text-[#1E46B8]'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      Semua Tanggal
                    </button>
                  </div>
                </div>
              </div>

              {attendanceSubTab === 'guru' ? (
                filteredTeacherAttendance.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500">
                    Tidak ada catatan presensi guru untuk filter yang dipilih.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          <th className="py-3 px-5">Tanggal</th>
                          <th className="py-3 px-4">Guru</th>
                          <th className="py-3 px-3">Masuk</th>
                          <th className="py-3 px-3">Pulang</th>
                          <th className="py-3 px-4">Jarak / Lokasi</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredTeacherAttendance.map((rec) => {
                          const teacher = teacherMap.get(rec.uid);
                          return (
                            <tr key={rec.id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-5 font-mono tabular-nums text-slate-700">
                                {rec.date}
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-slate-900">
                                  {teacher?.displayName || rec.uid}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  @{teacher?.username || '-'}
                                </p>
                              </td>
                              <td className="py-3 px-3 font-mono tabular-nums text-slate-700">
                                {rec.checkInTime || '-'}
                              </td>
                              <td className="py-3 px-3 font-mono tabular-nums text-slate-700">
                                {rec.checkOutTime || '-'}
                              </td>
                              <td className="py-3 px-4 text-slate-600">
                                <span className="font-mono tabular-nums">
                                  {rec.distanceMeters}m
                                </span>{' '}
                                · {rec.locationLabel}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                    rec.status === 'Hadir'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}
                                >
                                  {rec.status}
                                </span>
                              </td>
                              <td className="py-3 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      kind: 'attendance',
                                      id: rec.id,
                                      label: `${teacher?.displayName || rec.uid} (${rec.date})`,
                                    })
                                  }
                                  aria-label="Hapus catatan presensi"
                                  className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              ) : filteredStudentAttendance.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  Tidak ada catatan presensi siswa untuk filter yang dipilih.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        <th className="py-3 px-5">Tanggal</th>
                        <th className="py-3 px-4">NISN</th>
                        <th className="py-3 px-4">Nama Siswa</th>
                        <th className="py-3 px-4">Kelas</th>
                        <th className="py-3 px-3">Jam Scan</th>
                        <th className="py-3 px-4">Metode</th>
                        <th className="py-3 px-5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredStudentAttendance.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-5 font-mono tabular-nums text-slate-700">
                            {rec.date}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                            {rec.nisn}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {rec.studentName}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{rec.className}</td>
                          <td className="py-3 px-3 font-mono tabular-nums text-slate-700">
                            {rec.scanTime}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {rec.method === 'qr' ? 'QR Scan' : 'Input Manual'}
                          </td>
                          <td className="py-3 px-5">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                rec.status === 'Hadir'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {rec.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl">
              <div className="mb-5">
                <h2 className="text-base font-bold text-slate-900">
                  Lokasi &amp; Radius Presensi Sekolah
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Perubahan koordinat dan radius otomatis diterapkan ke seluruh akun guru terdaftar dan akun guru baru.
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Nama Sekolah
                  </label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    maxLength={120}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Latitude Sekolah
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={schoolLat}
                      onChange={(e) => setSchoolLat(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Longitude Sekolah
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={schoolLng}
                      onChange={(e) => setSchoolLng(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Radius Maksimal Check-in (meter)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={50000}
                    value={radiusMeters}
                    onChange={(e) => setRadiusMeters(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleUseCurrentGps}
                    disabled={locatingGps}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <MapPin className="w-4 h-4 text-[#1E46B8]" />
                    <span>
                      {locatingGps ? 'Mengambil GPS...' : 'Gunakan Lokasi Saat Ini'}
                    </span>
                  </button>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1E46B8] hover:bg-[#193A9C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Sekolah'}
                  </button>
                </div>
              </form>
            </section>
          )}
        </main>
      </div>

      {/* Modal: Add Teacher */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Tambah Akun Guru Baru
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddTeacher} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Cut Nabila, S.Pd"
                  maxLength={100}
                  required
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) =>
                    setNewUsername(
                      e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '')
                    )
                  }
                  placeholder="contoh: cut.nabila"
                  minLength={3}
                  maxLength={32}
                  required
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  No. Telepon (Opsional)
                </label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  maxLength={30}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Password Awal
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  minLength={6}
                  maxLength={128}
                  required
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingTeacher}
                  className="px-4 py-2 rounded-xl bg-[#1E46B8] hover:bg-[#193A9C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingTeacher ? 'Menyimpan...' : 'Simpan Akun Guru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reset Teacher Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Reset Password Guru
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Masukkan password baru untuk{' '}
              <span className="font-bold text-slate-900">
                {resetTarget.displayName}
              </span>{' '}
              (@{resetTarget.username}).
            </p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="password"
                value={resetPasswordVal}
                onChange={(e) => setResetPasswordVal(e.target.value)}
                placeholder="Password baru minimal 6 karakter"
                minLength={6}
                maxLength={128}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resettingPw}
                  className="px-4 py-2 rounded-xl bg-[#1E46B8] hover:bg-[#193A9C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {resettingPw ? 'Memproses...' : 'Simpan Password Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Konfirmasi Hapus</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {deleteTarget.kind === 'teacher'
                ? `Hapus akun guru ${deleteTarget.label} beserta seluruh riwayat presensi dan jadwalnya? Tindakan ini tidak dapat dibatalkan.`
                : `Hapus catatan presensi ${deleteTarget.label}? Tindakan ini tidak dapat dibatalkan.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
