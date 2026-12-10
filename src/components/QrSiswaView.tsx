import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  ChevronLeft,
  Keyboard,
  ListChecks,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import type {
  Student,
  StudentAttendance,
  StudentAttendanceStatus,
} from '../types';
import { isValidNisn } from '../lib/dateUtils';

interface QrSiswaViewProps {
  todayDate: string;
  students: Student[];
  studentAttendances: StudentAttendance[];
  onBack: () => void;
  onAddStudent: (nisn: string, name: string, className: string) => Promise<void>;
  onSeedStudents: () => Promise<void>;
  onRecordScan: (params: {
    nisn: string;
    studentName?: string;
    className?: string;
    status?: StudentAttendanceStatus;
    piketMode: boolean;
    method: 'qr' | 'manual';
  }) => Promise<{ studentName: string; className: string; alreadyRecorded: boolean }>;
  onDeleteAttendance: (entryId: string) => Promise<void>;
}

export function QrSiswaView({
  todayDate,
  students,
  studentAttendances,
  onBack,
  onAddStudent,
  onSeedStudents,
  onRecordScan,
  onDeleteAttendance,
}: QrSiswaViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScannedRef = useRef<{ nisn: string; ts: number } | null>(null);

  const [piketMode, setPiketMode] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'fallback'>('starting');
  const [manualOpen, setManualOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  const [nisnInput, setNisnInput] = useState('');
  const [manualStatus, setManualStatus] = useState<StudentAttendanceStatus>('Hadir');
  const [newStudentNisn, setNewStudentNisn] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentClass, setNewStudentClass] = useState('');
  const [showAddStudentForm, setShowAddStudentForm] = useState(false);
  const [qrPreviewStudent, setQrPreviewStudent] = useState<Student | null>(null);

  const [scanToast, setScanToast] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const todayScans = studentAttendances.filter((s) => s.date === todayDate);

  const handleDetectedCode = useCallback(
    async (rawCode: string, method: 'qr' | 'manual', status?: StudentAttendanceStatus) => {
      const digitsOnly = rawCode.replace(/\D/g, '');
      const candidate = digitsOnly.length === 10 ? digitsOnly : rawCode.trim();

      if (!isValidNisn(candidate)) {
        setScanToast({
          type: 'error',
          text: `QR terbaca "${rawCode.slice(0, 24)}", tetapi bukan NISN 10 digit.`,
        });
        return;
      }

      const now = Date.now();
      if (
        method === 'qr' &&
        lastScannedRef.current &&
        lastScannedRef.current.nisn === candidate &&
        now - lastScannedRef.current.ts < 3000
      ) {
        return;
      }
      lastScannedRef.current = { nisn: candidate, ts: now };

      try {
        const res = await onRecordScan({
          nisn: candidate,
          status: status || 'Hadir',
          piketMode,
          method,
        });
        setScanToast({
          type: res.alreadyRecorded ? 'info' : 'success',
          text: res.alreadyRecorded
            ? `${res.studentName} (${res.className}) sudah tercatat hari ini.`
            : `${res.studentName} (${res.className}) berhasil dicatat Hadir.`,
        });
      } catch (err) {
        setScanToast({
          type: 'error',
          text: err instanceof Error ? err.message : 'Gagal mencatat presensi.',
        });
      }
    },
    [onRecordScan, piketMode]
  );

  // Camera + jsQR scanning loop
  useEffect(() => {
    let active = true;
    let rafId = 0;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState('fallback');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState('active');

        const scanFrame = () => {
          if (!active) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            const w = video.videoWidth;
            const h = video.videoHeight;
            if (w > 0 && h > 0) {
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(video, 0, 0, w, h);
                const imgData = ctx.getImageData(0, 0, w, h);
                const code = jsQR(imgData.data, w, h, {
                  inversionAttempts: 'dontInvert',
                });
                if (code?.data) {
                  void handleDetectedCode(code.data, 'qr');
                }
              }
            }
          }
          rafId = requestAnimationFrame(scanFrame);
        };
        rafId = requestAnimationFrame(scanFrame);
      } catch {
        if (active) setCameraState('fallback');
      }
    }

    void startCamera();

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [handleDetectedCode]);

  const toggleTorch = async () => {
    const next = !torchOn;
    setTorchOn(next);
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (track && 'applyConstraints' in track) {
      try {
        await track.applyConstraints({
          advanced: [{ torch: next } as MediaTrackConstraintSet],
        });
      } catch {
        // Fallback: UI fill-light border state still indicates lamp active
      }
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleDetectedCode(nisnInput, 'manual', manualStatus);
    setNisnInput('');
    setManualOpen(false);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onAddStudent(newStudentNisn, newStudentName, newStudentClass);
      setNewStudentNisn('');
      setNewStudentName('');
      setNewStudentClass('');
      setShowAddStudentForm(false);
      setScanToast({
        type: 'success',
        text: 'Data siswa berhasil ditambahkan ke daftar.',
      });
    } catch (err) {
      setScanToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menambah siswa.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#050608] text-white flex flex-col relative overflow-hidden">
      {/* Torch Fill-Light Overlay if torch toggled on */}
      {torchOn && (
        <div
          className="pointer-events-none fixed inset-0 z-10 border-[10px] border-amber-200/40"
          aria-hidden="true"
        />
      )}

      {/* Dark Navy Top Header (matches Screenshot 4) */}
      <header className="bg-[#0B1533] px-4 py-3 flex items-center justify-between relative z-20 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke beranda"
            className="w-11 h-11 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-bold text-white">Presensi Siswa</h1>
        </div>

        <button
          type="button"
          onClick={() => setLogOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          <ListChecks className="w-4 h-4 text-sky-400" />
          <span className="tabular-nums">Log ({todayScans.length})</span>
        </button>
      </header>

      {/* Main Dark Camera Viewfinder */}
      <div className="flex-1 relative flex flex-col items-center justify-between px-4 py-5 z-20">
        {/* Background Live Camera Stream */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            cameraState === 'active' ? 'opacity-65' : 'opacity-0'
          }`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Floating White Banner Card (matches Screenshot 4) */}
        <div className="w-full max-w-md bg-white text-slate-900 rounded-[22px] p-4 shadow-xl flex items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] text-[#1E46B8] flex items-center justify-center shrink-0">
              <QrCode className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-slate-900 truncate">
                Scan QR Presensi Siswa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {piketMode ? 'Mode piket aktif' : 'Mode kelas reguler'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={piketMode}
            aria-label="Ubah mode piket"
            onClick={() => setPiketMode((v) => !v)}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
              piketMode ? 'bg-[#1E46B8]' : 'bg-slate-200'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                piketMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Toast Feedback */}
        {scanToast && (
          <div
            className={`w-full max-w-md px-4 py-3 rounded-2xl text-xs font-semibold flex items-center justify-between gap-2 relative z-10 shadow-lg ${
              scanToast.type === 'success'
                ? 'bg-emerald-600 text-white'
                : scanToast.type === 'info'
                  ? 'bg-sky-600 text-white'
                  : 'bg-red-600 text-white'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{scanToast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setScanToast(null)}
              className="text-white/80 hover:text-white cursor-pointer"
              aria-label="Tutup pesan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Centered QR Scan Square Frame with Bright Blue Corners (matches Screenshot 4) */}
        <div className="relative z-10 my-6 flex flex-col items-center">
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 border-2 border-white/85 rounded-2xl overflow-hidden bg-black/25">
            {/* 4 Bright Sky-Blue Corners */}
            <span className="absolute -top-0.5 -left-0.5 w-8 h-8 border-t-[5px] border-l-[5px] border-[#0EA5E9] rounded-tl-xl" />
            <span className="absolute -top-0.5 -right-0.5 w-8 h-8 border-t-[5px] border-r-[5px] border-[#0EA5E9] rounded-tr-xl" />
            <span className="absolute -bottom-0.5 -left-0.5 w-8 h-8 border-b-[5px] border-l-[5px] border-[#0EA5E9] rounded-bl-xl" />
            <span className="absolute -bottom-0.5 -right-0.5 w-8 h-8 border-b-[5px] border-r-[5px] border-[#0EA5E9] rounded-br-xl" />

            {/* Scanning beam */}
            <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-[#0EA5E9] to-transparent shadow-[0_0_12px_#0EA5E9] animate-scanline" />

            {cameraState === 'fallback' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center">
                <QrCode className="w-10 h-10 text-white/30 mb-2" />
                <p className="text-xs text-slate-300 leading-relaxed">
                  Kamera tidak aktif di peramban ini. Gunakan{' '}
                  <span className="text-sky-400 font-semibold">Input Manual</span>{' '}
                  atau pilih siswa contoh.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Prompt & 2 Outlined Pill Controls (matches Screenshot 4) */}
        <div className="w-full max-w-md space-y-5 relative z-10 pb-2">
          <div className="flex items-center justify-center gap-3 text-center px-3">
            <QrCode className="w-6 h-6 text-white/80 shrink-0" />
            <p className="text-sm font-medium text-white/95 leading-snug">
              Arahkan kamera ke QR Code siswa (NISN 10 digit)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => void toggleTorch()}
              className={`min-h-[48px] px-4 py-3 rounded-full border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                torchOn
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-black/40 text-white border-white/25 hover:bg-white/10'
              }`}
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Lampu</span>
            </button>

            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="min-h-[48px] px-4 py-3 rounded-full bg-black/40 border border-white/25 hover:bg-white/10 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Keyboard className="w-4 h-4" />
              <span>Input Manual</span>
            </button>
          </div>
        </div>
      </div>

      {/* Input Manual & Student Roster Sheet */}
      {manualOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Input Manual NISN Siswa"
        >
          <div className="bg-white text-slate-900 w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 max-h-[88vh] flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Input Manual NISN Siswa
                </h3>
                <p className="text-xs text-slate-500">
                  Masukkan 10 digit NISN atau pilih dari daftar siswa
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={nisnInput}
                  onChange={(e) => setNisnInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Contoh: 0084512390"
                  required
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E46B8]/30"
                />
                <select
                  value={manualStatus}
                  onChange={(e) =>
                    setManualStatus(e.target.value as StudentAttendanceStatus)
                  }
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                >
                  <option value="Hadir">Hadir</option>
                  <option value="Terlambat">Terlambat</option>
                  <option value="Izin">Izin</option>
                  <option value="Sakit">Sakit</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#1E46B8] text-white text-sm font-semibold hover:bg-[#193A9C] transition-colors cursor-pointer"
              >
                Catat Presensi Siswa
              </button>
            </form>

            {/* Student Roster Quick Pick / Seed */}
            <div className="border-t border-slate-100 pt-3 flex-1 overflow-y-auto space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">
                  Daftar Siswa ({students.length})
                </span>
                <div className="flex items-center gap-2">
                  {students.length === 0 && (
                    <button
                      type="button"
                      onClick={() => void onSeedStudents()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-[#1E46B8] text-xs font-semibold cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      Isi Siswa Contoh
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAddStudentForm((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    Tambah Siswa
                  </button>
                </div>
              </div>

              {showAddStudentForm && (
                <form
                  onSubmit={handleCreateStudent}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2"
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={newStudentNisn}
                    onChange={(e) => setNewStudentNisn(e.target.value.replace(/\D/g, ''))}
                    placeholder="NISN (10 digit angka)"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      placeholder="Nama Lengkap"
                      maxLength={100}
                      required
                      className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={newStudentClass}
                      onChange={(e) => setNewStudentClass(e.target.value)}
                      placeholder="Kelas (XI IPA 1)"
                      maxLength={60}
                      required
                      className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-[#1E46B8] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Simpan Siswa
                  </button>
                </form>
              )}

              {students.map((stu) => (
                <div
                  key={stu.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {stu.name}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {stu.nisn} · {stu.className}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQrPreviewStudent(stu)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      QR
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void handleDetectedCode(stu.nisn, 'manual', manualStatus);
                        setManualOpen(false);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1E46B8] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Catat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* QR Card Preview Modal */}
      {qrPreviewStudent && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white text-slate-900 rounded-3xl p-6 max-w-xs w-full text-center space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Kartu QR Siswa</span>
              <button
                type="button"
                onClick={() => setQrPreviewStudent(null)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-white border border-slate-200 rounded-2xl inline-block mx-auto">
              <QRCodeSVG value={qrPreviewStudent.nisn} size={172} />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">
                {qrPreviewStudent.name}
              </h4>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                NISN {qrPreviewStudent.nisn} · {qrPreviewStudent.className}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Today's Scanned Student Attendance Log Sheet */}
      {logOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Riwayat Scan Siswa Hari Ini"
        >
          <div className="bg-white text-slate-900 w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 max-h-[82vh] flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Presensi Siswa Hari Ini
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  Total tercatat: {todayScans.length} siswa
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLogOpen(false)}
                className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5">
              {todayScans.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Belum ada siswa yang dipindai hari ini.
                </div>
              ) : (
                todayScans.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-2xl border border-slate-100 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {entry.studentName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                        {entry.nisn} · {entry.className} · {entry.scanTime}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-emerald-700">
                        {entry.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => void onDeleteAttendance(entry.id)}
                        aria-label={`Hapus catatan ${entry.studentName}`}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
