import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Plus,
  QrCode,
  Search,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Student, StudentAttendance } from '../types';
import { isValidNisn } from '../lib/dateUtils';
import { MobileHeader } from './MobileHeader';

interface DataMuridViewProps {
  todayDate: string;
  students: Student[];
  studentAttendances: StudentAttendance[];
  unreadCount: number;
  onBack: () => void;
  onOpenNotifications: () => void;
  onAddStudent: (nisn: string, name: string, className: string) => Promise<void>;
  onSeedStudents: () => Promise<void>;
  onOpenQrScanner: () => void;
}

export function DataMuridView({
  todayDate,
  students,
  studentAttendances,
  unreadCount,
  onBack,
  onOpenNotifications,
  onAddStudent,
  onSeedStudents,
  onOpenQrScanner,
}: DataMuridViewProps) {
  const [queryText, setQueryText] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('SEMUA');
  const [addOpen, setAddOpen] = useState(false);
  const [qrStudent, setQrStudent] = useState<Student | null>(null);

  const [nisn, setNisn] = useState('');
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const classList = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.className) set.add(s.className);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [students]);

  const todayPresentNisns = useMemo(() => {
    const set = new Set<string>();
    for (const att of studentAttendances) {
      if (att.date === todayDate) set.add(att.nisn);
    }
    return set;
  }, [studentAttendances, todayDate]);

  const filteredStudents = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClass !== 'SEMUA' && s.className !== selectedClass) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    });
  }, [students, selectedClass, queryText]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanNisn = nisn.replace(/\D/g, '');
    if (!isValidNisn(cleanNisn)) {
      setFormError('NISN harus tepat 10 digit angka.');
      return;
    }
    if (!name.trim() || !className.trim()) {
      setFormError('Nama murid dan kelas wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      await onAddStudent(cleanNisn, name.trim(), className.trim());
      setNisn('');
      setName('');
      setClassName('');
      setAddOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data murid.');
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

      <div className="px-4 lg:px-8 mt-3 lg:mt-6 max-w-4xl mx-auto space-y-4">
        {/* Top Summary Card */}
        <section className="bg-white rounded-[22px] p-5 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-[20px] font-bold text-slate-900">Data Murid</h1>
              <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                Kelola daftar murid, kartu QR NISN 10 digit, dan pantau kehadiran harian per kelas.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenQrScanner}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-sky-50 text-[#1E46B8] text-xs font-semibold hover:bg-sky-100 flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan QR</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setAddOpen(true);
                }}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#1E46B8] text-white text-xs font-semibold hover:bg-[#193A9C] flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Murid</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-5">
            <div className="rounded-2xl bg-[#EBF7FF] border border-[#C5E8FE] p-3.5">
              <p className="text-2xl font-bold text-[#0284C7] tabular-nums">
                {students.length}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Total Murid
              </p>
            </div>
            <div className="rounded-2xl bg-[#EDFBF2] border border-[#C1F0D0] p-3.5">
              <p className="text-2xl font-bold text-[#16A34A] tabular-nums">
                {todayPresentNisns.size}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Hadir Hari Ini
              </p>
            </div>
            <div className="rounded-2xl bg-[#F3F0FF] border border-[#DFD8FE] p-3.5">
              <p className="text-2xl font-bold text-[#4F46E5] tabular-nums">
                {classList.length}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                Rombel Kelas
              </p>
            </div>
          </div>
        </section>

        {/* Filter Bar */}
        <section className="bg-white rounded-[22px] p-4 shadow-[0_6px_24px_rgba(15,23,42,0.05)] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Cari nama murid, NISN 10 digit, atau kelas..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
            />
          </div>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            aria-label="Filter kelas"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
          >
            <option value="SEMUA">Semua Kelas</option>
            {classList.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </section>

        {/* Student List */}
        {students.length === 0 ? (
          <section className="bg-white rounded-[22px] p-8 shadow-[0_6px_24px_rgba(15,23,42,0.05)] text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EEF5FF] text-[#1E46B8] flex items-center justify-center">
              <Users className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Belum Ada Data Murid
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Tambahkan murid dengan NISN 10 digit atau muat data contoh untuk mulai membuat kartu QR dan absensi kelas.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void onSeedStudents()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-sky-50 text-[#1E46B8] text-xs font-semibold hover:bg-sky-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Muat 5 Contoh Murid</span>
              </button>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1E46B8] text-white text-xs font-semibold hover:bg-[#193A9C] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Tambah Murid Baru</span>
              </button>
            </div>
          </section>
        ) : filteredStudents.length === 0 ? (
          <section className="bg-white rounded-[22px] p-8 shadow-[0_6px_24px_rgba(15,23,42,0.05)] text-center text-xs text-slate-500">
            Tidak ada murid yang cocok dengan pencarian atau filter kelas saat ini.
          </section>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredStudents.map((stu) => {
              const presentToday = todayPresentNisns.has(stu.nisn);
              return (
                <div
                  key={stu.id}
                  className="bg-white rounded-[20px] p-4 shadow-[0_4px_18px_rgba(15,23,42,0.05)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {stu.name}
                      </h3>
                      {presentToday && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700 shrink-0">
                          Hadir
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      NISN {stu.nisn}
                    </p>
                    <p className="text-xs font-semibold text-[#1E46B8]">
                      {stu.className}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setQrStudent(stu)}
                    className="shrink-0 min-h-[38px] px-3 py-2 rounded-xl bg-[#EEF5FF] hover:bg-blue-100 text-[#1E46B8] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Kartu QR</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Data Murid"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Tambah Data Murid
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  NISN (10 Digit)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value.replace(/\D/g, ''))}
                  placeholder="Contoh: 0084512390"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Lengkap Murid
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Aulia Rahma"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Kelas
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Contoh: XI IPA 1"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#1E46B8] hover:bg-[#193A9C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Murid'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Card Preview Modal */}
      {qrStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Kartu QR Murid"
        >
          <div className="bg-white w-full max-w-xs rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1E46B8]">
                Kartu QR SMAN 1 Julok
              </span>
              <button
                type="button"
                onClick={() => setQrStudent(null)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4F7FC] border border-slate-200 inline-flex flex-col items-center">
              <QRCodeSVG value={qrStudent.nisn} size={172} level="M" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                {qrStudent.name}
              </h3>
              <p className="text-xs font-semibold text-[#1E46B8] mt-0.5">
                {qrStudent.className}
              </p>
              <p className="text-xs font-mono text-slate-500 mt-1 tabular-nums">
                NISN: {qrStudent.nisn}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
