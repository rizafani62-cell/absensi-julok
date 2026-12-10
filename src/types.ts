import type { Timestamp } from 'firebase/firestore';

export type AppRoute =
  | 'home'
  | 'riwayat'
  | 'mengajar'
  | 'data-murid'
  | 'riwayat-kelas'
  | 'qr-siswa'
  | 'profil';

export interface UserProfile {
  uid: string;
  username?: string;
  authMode?: 'username' | 'google' | 'admin';
  displayName: string;
  email: string;
  phone: string;
  schoolName: string;
  role: 'Guru' | 'Admin';
  biometricEnabled: boolean;
  schoolLat: number;
  schoolLng: number;
  radiusMeters: number;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface AdminOverviewData {
  teachers: UserProfile[];
  attendanceRecords: AttendanceRecord[];
  schedules: TeachingSchedule[];
  students: Student[];
  studentAttendances: StudentAttendance[];
  schoolSettings: {
    schoolName: string;
    schoolLat: number;
    schoolLng: number;
    radiusMeters: number;
  };
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit';

export interface AttendanceRecord {
  id: string;
  uid: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  status: AttendanceStatus;
  checkInTime: string;
  checkOutTime: string;
  note: string;
  locationLabel: string;
  distanceMeters: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type ScheduleStatus = 'terjadwal' | 'proses' | 'selesai';

export interface TeachingSchedule {
  id: string;
  uid: string;
  date: string; // YYYY-MM-DD
  subject: string;
  className: string;
  room: string;
  startTime: string;
  endTime: string;
  status: ScheduleStatus;
  topic: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Student {
  id: string;
  ownerId: string;
  nisn: string;
  name: string;
  className: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type StudentAttendanceStatus = 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit';

export interface StudentAttendance {
  id: string;
  recordedBy: string;
  nisn: string;
  studentName: string;
  className: string;
  date: string;
  scanTime: string;
  status: StudentAttendanceStatus;
  piketMode: boolean;
  method: 'qr' | 'manual';
  createdAt: Timestamp;
}

export interface AppNotification {
  id: string;
  uid: string;
  title: string;
  message: string;
  type: 'presensi' | 'jadwal' | 'siswa' | 'info';
  read: boolean;
  createdAt: Timestamp;
}
