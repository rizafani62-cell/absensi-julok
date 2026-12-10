import { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  clampStr,
  getMonthKey,
  getTimeStr,
  getTodayDateStr,
  isValidNisn,
} from '../lib/dateUtils';
import type {
  AppNotification,
  AttendanceRecord,
  AttendanceStatus,
  Student,
  StudentAttendance,
  StudentAttendanceStatus,
  TeachingSchedule,
} from '../types';
import { useAuth } from '../context/AuthContext';

export function useAttendanceData() {
  const { user, authReady, authMode, usernameToken } = useAuth();
  const uid = user?.uid;

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [schedules, setSchedules] = useState<TeachingSchedule[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentAttendances, setStudentAttendances] = useState<StudentAttendance[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const refreshData = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const fetchServerBootstrap = useCallback(async () => {
    if (!usernameToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/data/bootstrap', {
        headers: {
          Authorization: `Bearer ${usernameToken}`,
        },
      });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        attendanceRecords: AttendanceRecord[];
        schedules: TeachingSchedule[];
        students: Student[];
        studentAttendances: StudentAttendance[];
        notifications: AppNotification[];
      };
      setAttendanceRecords(payload.attendanceRecords || []);
      setSchedules(payload.schedules || []);
      setStudents(payload.students || []);
      setStudentAttendances(payload.studentAttendances || []);
      setNotifications(payload.notifications || []);
    } finally {
      setLoading(false);
    }
  }, [usernameToken]);

  useEffect(() => {
    if (authMode === 'username' && usernameToken) {
      void fetchServerBootstrap();
      return;
    }

    if (!authReady || !uid) {
      setAttendanceRecords([]);
      setSchedules([]);
      setStudents([]);
      setStudentAttendances([]);
      setNotifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubs: Array<() => void> = [];

    const attQ = query(
      collection(db, 'attendanceRecords'),
      where('uid', '==', uid),
      limit(120)
    );
    unsubs.push(
      onSnapshot(
        attQ,
        (snap) => {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AttendanceRecord, 'id'>),
          }));
          items.sort((a, b) => b.date.localeCompare(a.date));
          setAttendanceRecords(items);
          setLoading(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendanceRecords')
      )
    );

    const schedQ = query(
      collection(db, 'teachingSchedules'),
      where('uid', '==', uid),
      limit(60)
    );
    unsubs.push(
      onSnapshot(
        schedQ,
        (snap) => {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TeachingSchedule, 'id'>),
          }));
          items.sort((a, b) => a.startTime.localeCompare(b.startTime));
          setSchedules(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'teachingSchedules')
      )
    );

    const stuQ = query(
      collection(db, 'students'),
      where('ownerId', '==', uid),
      limit(100)
    );
    unsubs.push(
      onSnapshot(
        stuQ,
        (snap) => {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Student, 'id'>),
          }));
          items.sort((a, b) => a.name.localeCompare(b.name));
          setStudents(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'students')
      )
    );

    const stuAttQ = query(
      collection(db, 'studentAttendances'),
      where('recordedBy', '==', uid),
      limit(100)
    );
    unsubs.push(
      onSnapshot(
        stuAttQ,
        (snap) => {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StudentAttendance, 'id'>),
          }));
          items.sort((a, b) => {
            const cmpDate = b.date.localeCompare(a.date);
            return cmpDate !== 0 ? cmpDate : b.scanTime.localeCompare(a.scanTime);
          });
          setStudentAttendances(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'studentAttendances')
      )
    );

    const notifQ = query(
      collection(db, 'notifications'),
      where('uid', '==', uid),
      limit(30)
    );
    unsubs.push(
      onSnapshot(
        notifQ,
        (snap) => {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AppNotification, 'id'>),
          }));
          items.sort((a, b) => {
            const ta =
              typeof a.createdAt === 'string'
                ? Date.parse(a.createdAt)
                : a.createdAt?.toMillis?.() ?? 0;
            const tb =
              typeof b.createdAt === 'string'
                ? Date.parse(b.createdAt)
                : b.createdAt?.toMillis?.() ?? 0;
            return tb - ta;
          });
          setNotifications(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, authMode, usernameToken, uid, refreshTick, fetchServerBootstrap]);

  const apiRequest = async <T = unknown>(
    url: string,
    method: 'POST' | 'PATCH' | 'DELETE',
    body?: unknown
  ): Promise<T> => {
    if (!usernameToken) {
      throw new Error('Sesi username tidak aktif.');
    }
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${usernameToken}`,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data: (T & { error?: string }) | null = null;
    try {
      data = JSON.parse(text) as T & { error?: string };
    } catch {
      throw new Error(`Respons server tidak valid (HTTP ${res.status}).`);
    }
    if (!res.ok) {
      throw new Error(data?.error || 'Permintaan gagal diproses.');
    }
    await fetchServerBootstrap();
    return data as T;
  };

  const createNotification = async (
    title: string,
    message: string,
    type: AppNotification['type']
  ) => {
    if (!uid) return;
    try {
      await addDoc(collection(db, 'notifications'), {
        uid,
        title: clampStr(title, 120),
        message: clampStr(message, 300),
        type,
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'notifications');
    }
  };

  const todayDate = getTodayDateStr();
  const todayRecord = attendanceRecords.find((r) => r.date === todayDate) ?? null;

  const checkInToday = async (locationLabel: string, distanceMeters: number) => {
    if (authMode === 'username') {
      await apiRequest('/api/data/attendance/check-in', 'POST', {
        locationLabel,
        distanceMeters,
      });
      return;
    }
    if (!uid) return;
    const now = new Date();
    const date = getTodayDateStr(now);
    const monthKey = getMonthKey(now);
    const checkInTime = getTimeStr(now);
    const docId = `${uid}_${date}`;
    const path = `attendanceRecords/${docId}`;

    try {
      await setDoc(doc(db, 'attendanceRecords', docId), {
        uid,
        date,
        monthKey,
        status: 'Hadir',
        checkInTime,
        checkOutTime: '',
        note: '',
        locationLabel: clampStr(locationLabel || 'Area Sekolah', 120),
        distanceMeters: Math.max(0, Math.round(distanceMeters)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await createNotification(
        'Check-in Berhasil',
        `Presensi masuk tercatat pada pukul ${checkInTime} (${locationLabel}).`,
        'presensi'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const checkOutToday = async () => {
    if (authMode === 'username') {
      await apiRequest('/api/data/attendance/check-out', 'POST');
      return;
    }
    if (!uid || !todayRecord) return;
    const checkOutTime = getTimeStr(new Date());
    const path = `attendanceRecords/${todayRecord.id}`;
    try {
      await updateDoc(doc(db, 'attendanceRecords', todayRecord.id), {
        checkOutTime,
        updatedAt: serverTimestamp(),
      });
      await createNotification(
        'Check-out Berhasil',
        `Presensi pulang tercatat pada pukul ${checkOutTime}.`,
        'presensi'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const submitLeaveOrSick = async (
    date: string,
    status: Exclude<AttendanceStatus, 'Hadir'>,
    note: string
  ) => {
    if (authMode === 'username') {
      await apiRequest('/api/data/attendance/leave', 'POST', { date, status, note });
      return;
    }
    if (!uid) return;
    const monthKey = date.slice(0, 7);
    const docId = `${uid}_${date}`;
    const path = `attendanceRecords/${docId}`;
    const existing = attendanceRecords.find((r) => r.id === docId);

    try {
      if (existing) {
        await updateDoc(doc(db, 'attendanceRecords', docId), {
          status,
          note: clampStr(note, 300),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'attendanceRecords', docId), {
          uid,
          date,
          monthKey,
          status,
          checkInTime: '',
          checkOutTime: '',
          note: clampStr(note, 300),
          locationLabel: 'Pengajuan Guru',
          distanceMeters: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await createNotification(
        `Pengajuan ${status} Tersimpan`,
        `Catatan ${status.toLowerCase()} untuk tanggal ${date} telah dicatat.`,
        'presensi'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const createSchedule = async (input: {
    subject: string;
    className: string;
    room: string;
    startTime: string;
    endTime: string;
    topic: string;
    date?: string;
  }) => {
    if (authMode === 'username') {
      await apiRequest('/api/data/schedules', 'POST', {
        ...input,
        date: input.date || todayDate,
      });
      return;
    }
    if (!uid) return;
    try {
      await addDoc(collection(db, 'teachingSchedules'), {
        uid,
        date: input.date || todayDate,
        subject: clampStr(input.subject, 100),
        className: clampStr(input.className, 60),
        room: clampStr(input.room, 60),
        startTime: clampStr(input.startTime, 10),
        endTime: clampStr(input.endTime, 10),
        status: 'terjadwal',
        topic: clampStr(input.topic, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'teachingSchedules');
    }
  };

  const seedSampleSchedules = async () => {
    if (authMode === 'username') {
      await apiRequest('/api/data/schedules/seed', 'POST');
      return;
    }
    if (!uid) return;
    const sample = [
      {
        subject: 'Matematika Wajib',
        className: 'XI IPA 1',
        room: 'Ruang 04',
        startTime: '07:30',
        endTime: '09:00',
        topic: 'Matriks dan Transformasi Geometri',
      },
      {
        subject: 'Matematika Peminatan',
        className: 'XII IPA 2',
        room: 'Ruang 09',
        startTime: '09:30',
        endTime: '11:00',
        topic: 'Limit Fungsi Trigonometri',
      },
      {
        subject: 'Matematika Wajib',
        className: 'X Merdeka 3',
        room: 'Ruang 02',
        startTime: '13:00',
        endTime: '14:30',
        topic: 'Sistem Persamaan Linear Tiga Variabel',
      },
    ];
    try {
      const batch = writeBatch(db);
      sample.forEach((item) => {
        const ref = doc(collection(db, 'teachingSchedules'));
        batch.set(ref, {
          uid,
          date: todayDate,
          subject: item.subject,
          className: item.className,
          room: item.room,
          startTime: item.startTime,
          endTime: item.endTime,
          status: 'terjadwal',
          topic: item.topic,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await createNotification(
        'Jadwal Mengajar Ditambahkan',
        '3 sesi jadwal mengajar hari ini telah dimuat.',
        'jadwal'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'teachingSchedules');
    }
  };

  const startSchedule = async (scheduleId: string) => {
    if (authMode === 'username') {
      await apiRequest(`/api/data/schedules/${encodeURIComponent(scheduleId)}`, 'PATCH', {
        action: 'start',
      });
      return;
    }
    const path = `teachingSchedules/${scheduleId}`;
    try {
      await updateDoc(doc(db, 'teachingSchedules', scheduleId), {
        status: 'proses',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const finishSchedule = async (scheduleId: string, topic: string) => {
    if (authMode === 'username') {
      await apiRequest(`/api/data/schedules/${encodeURIComponent(scheduleId)}`, 'PATCH', {
        action: 'finish',
        topic,
      });
      return;
    }
    const path = `teachingSchedules/${scheduleId}`;
    try {
      await updateDoc(doc(db, 'teachingSchedules', scheduleId), {
        status: 'selesai',
        topic: clampStr(topic, 200),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteSchedule = async (scheduleId: string) => {
    if (authMode === 'username') {
      await apiRequest(`/api/data/schedules/${encodeURIComponent(scheduleId)}`, 'DELETE');
      return;
    }
    const path = `teachingSchedules/${scheduleId}`;
    try {
      await deleteDoc(doc(db, 'teachingSchedules', scheduleId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addStudent = async (nisn: string, name: string, className: string) => {
    const cleanNisn = nisn.trim();
    if (!isValidNisn(cleanNisn)) {
      throw new Error('NISN harus tepat 10 digit angka.');
    }
    if (authMode === 'username') {
      await apiRequest('/api/data/students', 'POST', {
        nisn: cleanNisn,
        name,
        className,
      });
      return;
    }
    if (!uid) return;
    const docId = `${uid}_${cleanNisn}`;
    const path = `students/${docId}`;
    try {
      await setDoc(doc(db, 'students', docId), {
        ownerId: uid,
        nisn: cleanNisn,
        name: clampStr(name, 100),
        className: clampStr(className, 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const seedSampleStudents = async () => {
    if (authMode === 'username') {
      await apiRequest('/api/data/students/seed', 'POST');
      return;
    }
    if (!uid) return;
    const sample = [
      { nisn: '0084512390', name: 'Aulia Rahma', className: 'XI IPA 1' },
      { nisn: '0087123405', name: 'Muhammad Rizki', className: 'XI IPA 1' },
      { nisn: '0091234876', name: 'Cut Nabila Putri', className: 'XII IPA 2' },
      { nisn: '0096543210', name: 'Fajar Ramadhan', className: 'X Merdeka 3' },
      { nisn: '0089988776', name: 'Siti Azzahra', className: 'XI IPA 1' },
    ];
    try {
      const batch = writeBatch(db);
      sample.forEach((stu) => {
        const ref = doc(db, 'students', `${uid}_${stu.nisn}`);
        batch.set(ref, {
          ownerId: uid,
          nisn: stu.nisn,
          name: stu.name,
          className: stu.className,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'students');
    }
  };

  const recordStudentScan = async (params: {
    nisn: string;
    studentName?: string;
    className?: string;
    status?: StudentAttendanceStatus;
    piketMode: boolean;
    method: 'qr' | 'manual';
  }): Promise<{ studentName: string; className: string; alreadyRecorded: boolean }> => {
    const cleanNisn = params.nisn.trim();
    if (!isValidNisn(cleanNisn)) {
      throw new Error('Format QR / NISN tidak valid. Gunakan 10 digit angka.');
    }

    if (authMode === 'username') {
      return apiRequest<{
        studentName: string;
        className: string;
        alreadyRecorded: boolean;
      }>('/api/data/student-attendances', 'POST', {
        ...params,
        nisn: cleanNisn,
      });
    }

    if (!uid) throw new Error('Belum masuk akun.');

    const matchedStudent = students.find((s) => s.nisn === cleanNisn);
    const resolvedName = clampStr(
      params.studentName || matchedStudent?.name || `Siswa NISN ${cleanNisn}`,
      100
    );
    const resolvedClass = clampStr(
      params.className || matchedStudent?.className || 'Kelas Umum',
      60
    );

    const date = getTodayDateStr();
    const scanTime = getTimeStr();
    const docId = `${uid}_${date}_${cleanNisn}`;
    const already = studentAttendances.some((item) => item.id === docId);

    if (already) {
      return {
        studentName: resolvedName,
        className: resolvedClass,
        alreadyRecorded: true,
      };
    }

    const path = `studentAttendances/${docId}`;
    try {
      await setDoc(doc(db, 'studentAttendances', docId), {
        recordedBy: uid,
        nisn: cleanNisn,
        studentName: resolvedName,
        className: resolvedClass,
        date,
        scanTime,
        status: params.status || 'Hadir',
        piketMode: params.piketMode,
        method: params.method,
        createdAt: serverTimestamp(),
      });
      return {
        studentName: resolvedName,
        className: resolvedClass,
        alreadyRecorded: false,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const deleteStudentAttendance = async (entryId: string) => {
    if (authMode === 'username') {
      await apiRequest(
        `/api/data/student-attendances/${encodeURIComponent(entryId)}`,
        'DELETE'
      );
      return;
    }
    const path = `studentAttendances/${entryId}`;
    try {
      await deleteDoc(doc(db, 'studentAttendances', entryId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const markNotificationRead = async (notifId: string) => {
    if (authMode === 'username') {
      await apiRequest(
        `/api/data/notifications/${encodeURIComponent(notifId)}/read`,
        'PATCH'
      );
      return;
    }
    const path = `notifications/${notifId}`;
    try {
      await updateDoc(doc(db, 'notifications', notifId), {
        read: true,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const markAllNotificationsRead = async () => {
    if (authMode === 'username') {
      await apiRequest('/api/data/notifications/read-all', 'POST');
      return;
    }
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  };

  return {
    loading,
    todayDate,
    todayRecord,
    attendanceRecords,
    schedules,
    students,
    studentAttendances,
    notifications,
    refreshData,
    checkInToday,
    checkOutToday,
    submitLeaveOrSick,
    createSchedule,
    seedSampleSchedules,
    startSchedule,
    finishSchedule,
    deleteSchedule,
    addStudent,
    seedSampleStudents,
    recordStudentScan,
    deleteStudentAttendance,
    markNotificationRead,
    markAllNotificationsRead,
  };
}
