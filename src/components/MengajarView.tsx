import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { TeachingSchedule } from '../types';
import { GraduationCapEmptyIcon } from './AppIcons';
import { MobileHeader } from './MobileHeader';

interface MengajarViewProps {
  todayDate: string;
  schedules: TeachingSchedule[];
  unreadCount: number;
  onBack: () => void;
  onOpenNotifications: () => void;
  onRefresh: () => void;
  onCreateSchedule: (input: {
    subject: string;
    className: string;
    room: string;
    startTime: string;
    endTime: string;
    topic: string;
    date?: string;
  }) => Promise<void>;
  onSeedSamples: () => Promise<void>;
  onStartSchedule: (id: string) => Promise<void>;
  onFinishSchedule: (id: string, topic: string) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
}

export function MengajarView({
  todayDate,
  schedules,
  unreadCount,
  onBack,
  onOpenNotifications,
  onRefresh,
  onCreateSchedule,
  onSeedSamples,
  onStartSchedule,
  onFinishSchedule,
  onDeleteSchedule,
}: MengajarViewProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [finishTarget, setFinishTarget] = useState<TeachingSchedule | null>(null);
  const [finishTopic, setFinishTopic] = useState('');
  const [saving, setSaving] = useState(false);

  const [subject, setSubject] = useState('');
  const [className, setClassName] = useState('');
  const [room, setRoom] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:30');
  const [topic, setTopic] = useState('');

  const todaySchedules = schedules.filter((s) => s.date === todayDate);
  const totalSesi = todaySchedules.length;
  const prosesCount = todaySchedules.filter((s) => s.status === 'proses').length;
  const selesaiCount = todaySchedules.filter((s) => s.status === 'selesai').length;

  const handleRefresh = () => {
    setRefreshing(true);
    onRefresh();
    setTimeout(() => setRefreshing(false), 500);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !className.trim()) return;
    setSaving(true);
    try {
      await onCreateSchedule({
        subject,
        className,
        room,
        startTime,
        endTime,
        topic,
        date: todayDate,
      });
      setSubject('');
      setClassName('');
      setRoom('');
      setTopic('');
      setAddModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finishTarget) return;
    setSaving(true);
    try {
      await onFinishSchedule(finishTarget.id, finishTopic || finishTarget.topic);
      setFinishTarget(null);
      setFinishTopic('');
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
        {/* Top Summary Card (matches Screenshot 3) */}
        <section className="bg-white rounded-[22px] p-5 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-[20px] font-bold text-slate-900">
                Jadwal Mengajar Hari Ini
              </h1>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                {totalSesi === 0
                  ? 'Tidak ada jadwal mengajar hari ini. Istirahat sejenak sebelum kembali mengecek besok.'
                  : `Terdapat ${totalSesi} sesi mengajar hari ini (${prosesCount} berlangsung, ${selesaiCount} selesai).`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E46B8] text-white text-xs font-semibold hover:bg-[#193A9C] transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Jadwal
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-5">
            <div className="rounded-2xl bg-[#EBF7FF] border border-[#C5E8FE] p-3.5">
              <p className="text-2xl font-bold text-[#0284C7] tabular-nums">
                {totalSesi}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Total sesi
              </p>
            </div>
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#BBF7D0] p-3.5">
              <p className="text-2xl font-bold text-[#16A34A] tabular-nums">
                {prosesCount}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Proses
              </p>
            </div>
            <div className="rounded-2xl bg-[#F3F0FF] border border-[#DFD8FE] p-3.5">
              <p className="text-2xl font-bold text-[#4F46E5] tabular-nums">
                {selesaiCount}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Selesai
              </p>
            </div>
          </div>
        </section>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="sm:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E46B8] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Jadwal
            </button>
            {totalSesi === 0 && (
              <button
                type="button"
                onClick={() => void onSeedSamples()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1E46B8] hover:bg-sky-50 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Isi Contoh Jadwal
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-[#1E46B8] hover:bg-white transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>

        {/* Empty State (matches Screenshot 3) or Schedule List */}
        {totalSesi === 0 ? (
          <div className="py-12 px-4 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-3xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] flex items-center justify-center mb-5">
              <GraduationCapEmptyIcon />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Tidak ada jadwal mengajar hari ini
            </h2>
            <p className="text-sm text-slate-500 mt-1.5 max-w-xs leading-relaxed">
              Tarik layar ke bawah untuk menyegarkan kembali.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {todaySchedules.map((item) => {
              const statusText =
                item.status === 'selesai'
                  ? 'Selesai'
                  : item.status === 'proses'
                    ? 'Sedang Mengajar'
                    : 'Terjadwal';
              const statusColor =
                item.status === 'selesai'
                  ? 'text-[#4F46E5]'
                  : item.status === 'proses'
                    ? 'text-[#16A34A]'
                    : 'text-[#0284C7]';

              return (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-100 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className={`font-bold ${statusColor}`}>{statusText}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.className}</span>
                        {item.room && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.room}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-1">
                        {item.subject}
                      </h3>
                      {item.topic && (
                        <p className="text-xs text-slate-600 mt-1">{item.topic}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-700 tabular-nums shrink-0">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {item.startTime} - {item.endTime}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    {item.status === 'terjadwal' && (
                      <button
                        type="button"
                        onClick={() => void onStartSchedule(item.id)}
                        className="px-4 py-2 rounded-xl bg-[#1E46B8] text-white text-xs font-semibold hover:bg-[#193A9C] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Mulai Sesi
                      </button>
                    )}
                    {item.status === 'proses' && (
                      <button
                        type="button"
                        onClick={() => {
                          setFinishTarget(item);
                          setFinishTopic(item.topic || '');
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selesaikan Sesi
                      </button>
                    )}
                    {item.status === 'selesai' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Sesi telah selesai
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => void onDeleteSchedule(item.id)}
                      aria-label={`Hapus jadwal ${item.subject}`}
                      className="w-9 h-9 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Schedule Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Jadwal Mengajar"
        >
          <form
            onSubmit={handleCreate}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Tambah Jadwal Mengajar
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mata Pelajaran
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Contoh: Matematika Wajib"
                  maxLength={100}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Kelas
                  </label>
                  <input
                    type="text"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="Contoh: XI IPA 1"
                    maxLength={60}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Ruangan
                  </label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="Contoh: Ruang 04"
                    maxLength={60}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Jam Mulai
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Jam Selesai
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Materi / Topik Pembelajaran
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Transformasi Geometri"
                  maxLength={200}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-xl bg-[#1E46B8] text-white text-sm font-semibold hover:bg-[#193A9C] transition-colors cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
            </button>
          </form>
        </div>
      )}

      {/* Finish Session Modal */}
      {finishTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Selesaikan Sesi Mengajar"
        >
          <form
            onSubmit={handleConfirmFinish}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Selesaikan Sesi Mengajar
              </h3>
              <button
                type="button"
                onClick={() => setFinishTarget(null)}
                className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {finishTarget.subject} · {finishTarget.className}
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ringkasan Materi yang Disampaikan
              </label>
              <textarea
                rows={3}
                value={finishTopic}
                onChange={(e) => setFinishTopic(e.target.value)}
                placeholder="Catat ringkasan materi atau tugas kelas..."
                maxLength={200}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Tandai Sesi Selesai'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
