import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import type { StudentAttendance, TeachingSchedule } from '../types';
import { formatIndoDate } from '../lib/dateUtils';
import { GraduationCapEmptyIcon } from './AppIcons';
import { MobileHeader } from './MobileHeader';

interface RiwayatKelasViewProps {
  schedules: TeachingSchedule[];
  studentAttendances: StudentAttendance[];
  unreadCount: number;
  onBack: () => void;
  onOpenNotifications: () => void;
  onRefresh: () => void;
  onNavigateMengajar: () => void;
}

export function RiwayatKelasView({
  schedules,
  studentAttendances,
  unreadCount,
  onBack,
  onOpenNotifications,
  onRefresh,
  onNavigateMengajar,
}: RiwayatKelasViewProps) {
  const [subTab, setSubTab] = useState<'sesi' | 'murid'>('sesi');
  const [selectedClass, setSelectedClass] = useState<string>('SEMUA');
  const [refreshing, setRefreshing] = useState(false);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of schedules) {
      if (s.className) set.add(s.className);
    }
    for (const a of studentAttendances) {
      if (a.className) set.add(a.className);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [schedules, studentAttendances]);

  const sortedSchedules = useMemo(() => {
    return [...schedules]
      .filter((s) => selectedClass === 'SEMUA' || s.className === selectedClass)
      .sort((a, b) => {
        const cmp = b.date.localeCompare(a.date);
        return cmp !== 0 ? cmp : b.startTime.localeCompare(a.startTime);
      });
  }, [schedules, selectedClass]);

  const filteredStudentAtt = useMemo(() => {
    return [...studentAttendances]
      .filter((a) => selectedClass === 'SEMUA' || a.className === selectedClass)
      .sort((a, b) => {
        const cmp = b.date.localeCompare(a.date);
        return cmp !== 0 ? cmp : b.scanTime.localeCompare(a.scanTime);
      });
  }, [studentAttendances, selectedClass]);

  const completedSessions = schedules.filter((s) => s.status === 'selesai').length;
  const activeSessions = schedules.filter((s) => s.status === 'proses').length;

  const handleRefresh = () => {
    setRefreshing(true);
    onRefresh();
    setTimeout(() => setRefreshing(false), 500);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] pb-12">
      <MobileHeader
        showBack
        onBack={onBack}
        unreadCount={unreadCount}
        onOpenNotifications={onOpenNotifications}
      />

      <div className="px-4 lg:px-8 mt-3 lg:mt-6 max-w-4xl mx-auto space-y-4">
        {/* Summary Card */}
        <section className="bg-white rounded-[22px] p-5 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-[20px] font-bold text-slate-900">
                Riwayat Kelas
              </h1>
              <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                Rekam jejak sesi mengajar di kelas beserta catatan kehadiran murid per pertemuan.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="min-h-[38px] px-3 py-2 rounded-xl bg-sky-50 text-[#1E46B8] text-xs font-semibold hover:bg-sky-100 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-5">
            <div className="rounded-2xl bg-[#EBF7FF] border border-[#C5E8FE] p-3.5">
              <p className="text-2xl font-bold text-[#0284C7] tabular-nums">
                {schedules.length}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Total Sesi
              </p>
            </div>
            <div className="rounded-2xl bg-[#EDFBF2] border border-[#C1F0D0] p-3.5">
              <p className="text-2xl font-bold text-[#16A34A] tabular-nums">
                {completedSessions}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Selesai{activeSessions > 0 ? ` (${activeSessions} aktif)` : ''}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F3F0FF] border border-[#DFD8FE] p-3.5">
              <p className="text-2xl font-bold text-[#4F46E5] tabular-nums">
                {studentAttendances.length}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Presensi Murid
              </p>
            </div>
          </div>
        </section>

        {/* Sub-Tabs & Class Filter */}
        <section className="bg-white rounded-[22px] p-4 shadow-[0_6px_24px_rgba(15,23,42,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setSubTab('sesi')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                subTab === 'sesi'
                  ? 'bg-white text-[#1E46B8] shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Sesi Mengajar ({sortedSchedules.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('murid')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                subTab === 'murid'
                  ? 'bg-white text-[#1E46B8] shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Kehadiran Murid ({filteredStudentAtt.length})
            </button>
          </div>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            aria-label="Filter kelas"
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
          >
            <option value="SEMUA">Semua Kelas</option>
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </section>

        {/* Content */}
        {subTab === 'sesi' ? (
          sortedSchedules.length === 0 ? (
            <section className="bg-white rounded-[22px] p-8 shadow-[0_6px_24px_rgba(15,23,42,0.05)] text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EEF5FF] flex items-center justify-center">
                <GraduationCapEmptyIcon />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Belum Ada Riwayat Kelas
                </h2>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                  Mulai sesi mengajar dari menu Mengajar untuk merekam materi dan riwayat kelas Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateMengajar}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1E46B8] text-white text-xs font-semibold hover:bg-[#193A9C] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpenCheck className="w-4 h-4" />
                <span>Buka Menu Mengajar</span>
              </button>
            </section>
          ) : (
            <div className="space-y-3">
              {sortedSchedules.map((sch) => (
                <article
                  key={sch.id}
                  className="bg-white rounded-[20px] p-4 shadow-[0_4px_18px_rgba(15,23,42,0.05)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {formatIndoDate(sch.date)}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                        {sch.subject} · {sch.className}
                      </h3>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 inline-flex items-center gap-1 ${
                        sch.status === 'selesai'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : sch.status === 'proses'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-sky-50 text-[#1E46B8] border border-sky-200'
                      }`}
                    >
                      {sch.status === 'selesai' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {sch.status === 'selesai'
                          ? 'Selesai'
                          : sch.status === 'proses'
                            ? 'Berlangsung'
                            : 'Terjadwal'}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="font-mono tabular-nums font-semibold">
                      {sch.startTime} – {sch.endTime}
                    </span>
                    {sch.room && <span>· {sch.room}</span>}
                  </div>

                  {sch.topic && (
                    <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                      Materi: {sch.topic}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )
        ) : filteredStudentAtt.length === 0 ? (
          <section className="bg-white rounded-[22px] p-8 shadow-[0_6px_24px_rgba(15,23,42,0.05)] text-center text-xs text-slate-500">
            Belum ada catatan kehadiran murid untuk kelas yang dipilih.
          </section>
        ) : (
          <div className="space-y-2.5">
            {filteredStudentAtt.map((att) => (
              <div
                key={att.id}
                className="bg-white rounded-[18px] p-4 shadow-[0_4px_16px_rgba(15,23,42,0.04)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {att.studentName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {att.className} ·{' '}
                    <span className="font-mono tabular-nums">NISN {att.nisn}</span>
                  </p>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <span
                    className={`inline-flex px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                      att.status === 'Hadir'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {att.status}
                  </span>
                  <p className="text-[11px] font-mono tabular-nums text-slate-500">
                    {att.date} · {att.scanTime}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
