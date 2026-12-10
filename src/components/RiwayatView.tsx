import React, { useMemo, useState } from 'react';
import { Calendar, Check, FilePlus2, RefreshCw, X } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus } from '../types';
import {
  formatIndoDate,
  formatMonthLabel,
  getMonthKey,
  getRecentMonthKeys,
  getTodayDateStr,
  getWorkingDaysInMonth,
} from '../lib/dateUtils';
import { DashedClockEmptyIcon } from './AppIcons';
import { MobileHeader } from './MobileHeader';

interface RiwayatViewProps {
  records: AttendanceRecord[];
  unreadCount: number;
  onBack: () => void;
  onOpenNotifications: () => void;
  onRefresh: () => void;
  onSubmitLeaveOrSick: (
    date: string,
    status: Exclude<AttendanceStatus, 'Hadir'>,
    note: string
  ) => Promise<void>;
}

export function RiwayatView({
  records,
  unreadCount,
  onBack,
  onOpenNotifications,
  onRefresh,
  onSubmitLeaveOrSick,
}: RiwayatViewProps) {
  const monthOptions = useMemo(() => getRecentMonthKeys(6), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonthKey());
  const [refreshing, setRefreshing] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveDate, setLeaveDate] = useState(getTodayDateStr());
  const [leaveStatus, setLeaveStatus] = useState<'Izin' | 'Sakit'>('Izin');
  const [leaveNote, setLeaveNote] = useState('');
  const [saving, setSaving] = useState(false);

  const monthRecords = useMemo(
    () => records.filter((r) => r.monthKey === selectedMonth),
    [records, selectedMonth]
  );

  const hadirCount = monthRecords.filter((r) => r.status === 'Hadir').length;
  const izinCount = monthRecords.filter((r) => r.status === 'Izin').length;
  const sakitCount = monthRecords.filter((r) => r.status === 'Sakit').length;
  const workingDays = getWorkingDaysInMonth(selectedMonth);

  const handleRefresh = () => {
    setRefreshing(true);
    onRefresh();
    setTimeout(() => setRefreshing(false), 500);
  };

  const handleSaveLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveNote.trim()) return;
    setSaving(true);
    try {
      await onSubmitLeaveOrSick(leaveDate, leaveStatus, leaveNote);
      setLeaveNote('');
      setLeaveModalOpen(false);
      setSelectedMonth(leaveDate.slice(0, 7));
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

      <div className="px-4 lg:px-8 -mt-14 lg:mt-6 max-w-4xl mx-auto space-y-4">
        {/* Top Summary Card (matches Screenshot 2) */}
        <section className="bg-white rounded-[22px] p-5 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-[20px] font-bold text-slate-900">
                Riwayat Presensi
              </h1>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                {monthRecords.length === 0
                  ? `Belum ada catatan presensi di bulan ${formatMonthLabel(selectedMonth)}. Jumlah hari kerja bulan ini ${workingDays} hari.`
                  : `Tercatat ${monthRecords.length} catatan presensi di bulan ${formatMonthLabel(selectedMonth)}. Jumlah hari kerja bulan ini ${workingDays} hari.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLeaveModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-[#1E46B8] text-xs font-semibold hover:bg-sky-100 transition-colors shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              Ajukan Izin / Sakit
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-5">
            <div className="rounded-2xl bg-[#EBF7FF] border border-[#C5E8FE] p-3.5">
              <p className="text-2xl font-bold text-[#0284C7] tabular-nums">
                {hadirCount}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Hari Hadir
              </p>
            </div>
            <div className="rounded-2xl bg-[#FEF6E4] border border-[#FCE4B2] p-3.5">
              <p className="text-2xl font-bold text-[#D97706] tabular-nums">
                {izinCount}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">Izin</p>
            </div>
            <div className="rounded-2xl bg-[#F3F0FF] border border-[#DFD8FE] p-3.5">
              <p className="text-2xl font-bold text-[#4F46E5] tabular-nums">
                {sakitCount}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">Sakit</p>
            </div>
          </div>
        </section>

        {/* Horizontal Month Selector Bar */}
        <div className="bg-white rounded-[20px] p-2.5 shadow-[0_4px_16px_rgba(15,23,42,0.04)] flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setLeaveModalOpen(true)}
            title="Ajukan Izin / Sakit"
            aria-label="Ajukan Izin atau Sakit"
            className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#0EA5E9] flex items-center justify-center shrink-0 hover:bg-sky-100 transition-colors cursor-pointer"
          >
            <Calendar className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {monthOptions.map((mKey) => {
              const active = selectedMonth === mKey;
              return (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => setSelectedMonth(mKey)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E6F4FE] text-[#0284C7]'
                      : 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  <span>{formatMonthLabel(mKey)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Refresh + Mobile Leave CTA */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => setLeaveModalOpen(true)}
            className="sm:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1E46B8] cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Ajukan Izin / Sakit
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-[#1E46B8] hover:bg-white transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>

        {/* Empty State or Attendance List */}
        {monthRecords.length === 0 ? (
          <div className="py-12 px-4 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-3xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] flex items-center justify-center mb-5">
              <DashedClockEmptyIcon />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Belum ada data presensi
            </h2>
            <p className="text-sm text-slate-500 mt-1.5 max-w-xs leading-relaxed">
              Tarik layar ke bawah untuk menyegarkan jika data sudah tersedia.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {monthRecords.map((rec) => {
              const statusColor =
                rec.status === 'Hadir'
                  ? 'text-[#0284C7]'
                  : rec.status === 'Izin'
                    ? 'text-[#D97706]'
                    : 'text-[#4F46E5]';
              return (
                <article
                  key={rec.id}
                  className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className={`font-bold ${statusColor}`}>{rec.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.locationLabel}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">
                      {formatIndoDate(rec.date)}
                    </h3>
                    {rec.note && (
                      <p className="text-xs text-slate-600 mt-1">{rec.note}</p>
                    )}
                  </div>

                  {rec.status === 'Hadir' && (
                    <div className="flex items-center gap-5 text-xs border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-100">
                      <div>
                        <p className="text-slate-400">Masuk</p>
                        <p className="font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                          {rec.checkInTime || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Pulang</p>
                        <p className="font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                          {rec.checkOutTime || '—'}
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Leave / Sick Submission Modal */}
      {leaveModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Ajukan Izin atau Sakit"
        >
          <form
            onSubmit={handleSaveLeave}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Ajukan Izin / Sakit
              </h3>
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Jenis Ketidakhadiran
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Izin', 'Sakit'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLeaveStatus(st)}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        leaveStatus === st
                          ? 'bg-[#1E46B8] text-white border-[#1E46B8]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="leave-date"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Tanggal
                </label>
                <input
                  id="leave-date"
                  type="date"
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="leave-note"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Keterangan
                </label>
                <textarea
                  id="leave-note"
                  rows={3}
                  value={leaveNote}
                  onChange={(e) => setLeaveNote(e.target.value)}
                  placeholder="Tuliskan alasan izin atau keterangan sakit..."
                  maxLength={300}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-xl bg-[#1E46B8] text-white text-sm font-semibold hover:bg-[#193A9C] transition-colors cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengajuan'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
