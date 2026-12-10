import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function resolveDataDir(): string {
  if (process.env.VERCEL === '1' || process.env.VERCEL === 'true') {
    return path.resolve(os.tmpdir(), 'absensi-sman1julok-data');
  }
  return path.resolve(process.cwd(), '.data');
}

const DATA_DIR = resolveDataDir();
const STORE_PATH = path.resolve(DATA_DIR, 'absensi-store.json');

interface StoredUser {
  uid: string;
  username: string;
  passwordHash: string;
  displayName: string;
  email: string;
  phone: string;
  schoolName: string;
  role: 'Guru';
  biometricEnabled: boolean;
  schoolLat: number;
  schoolLng: number;
  radiusMeters: number;
  createdAt: string;
  updatedAt: string;
}

interface StoredAttendance {
  id: string;
  uid: string;
  date: string;
  monthKey: string;
  status: 'Hadir' | 'Izin' | 'Sakit';
  checkInTime: string;
  checkOutTime: string;
  note: string;
  locationLabel: string;
  distanceMeters: number;
  createdAt: string;
  updatedAt: string;
}

interface StoredSchedule {
  id: string;
  uid: string;
  date: string;
  subject: string;
  className: string;
  room: string;
  startTime: string;
  endTime: string;
  status: 'terjadwal' | 'proses' | 'selesai';
  topic: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredStudent {
  id: string;
  ownerId: string;
  nisn: string;
  name: string;
  className: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredStudentAttendance {
  id: string;
  recordedBy: string;
  nisn: string;
  studentName: string;
  className: string;
  date: string;
  scanTime: string;
  status: 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit';
  piketMode: boolean;
  method: 'qr' | 'manual';
  createdAt: string;
}

interface StoredNotification {
  id: string;
  uid: string;
  title: string;
  message: string;
  type: 'presensi' | 'jadwal' | 'siswa' | 'info';
  read: boolean;
  createdAt: string;
}

interface AdminCredential {
  username: string;
  passwordHash: string;
  updatedAt: string;
}

interface SchoolSettings {
  schoolName: string;
  schoolLat: number;
  schoolLng: number;
  radiusMeters: number;
}

const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  schoolName: 'SMA Negeri 1 Julok',
  schoolLat: 5.0046,
  schoolLng: 97.7052,
  radiusMeters: 150,
};

interface StoreData {
  users: StoredUser[];
  attendanceRecords: StoredAttendance[];
  teachingSchedules: StoredSchedule[];
  students: StoredStudent[];
  studentAttendances: StoredStudentAttendance[];
  notifications: StoredNotification[];
  adminCredential?: AdminCredential;
  schoolSettings?: SchoolSettings;
}

type TokenRole = 'guru' | 'admin';

interface AuthedRequest extends Request {
  authUid?: string;
  authUsername?: string;
  authRole?: TokenRole;
}

let storeLock: Promise<void> = Promise.resolve();
let memoryFallbackStore: StoreData | null = null;

function createEmptyStore(): StoreData {
  return {
    users: [],
    attendanceRecords: [],
    teachingSchedules: [],
    students: [],
    studentAttendances: [],
    notifications: [],
    schoolSettings: { ...DEFAULT_SCHOOL_SETTINGS },
  };
}

function normalizeSchoolSettings(
  input?: Partial<SchoolSettings>
): SchoolSettings {
  const schoolName =
    typeof input?.schoolName === 'string' && input.schoolName.trim()
      ? input.schoolName.trim().slice(0, 120)
      : DEFAULT_SCHOOL_SETTINGS.schoolName;
  const schoolLat =
    typeof input?.schoolLat === 'number' && Number.isFinite(input.schoolLat)
      ? Math.max(-90, Math.min(90, input.schoolLat))
      : DEFAULT_SCHOOL_SETTINGS.schoolLat;
  const schoolLng =
    typeof input?.schoolLng === 'number' && Number.isFinite(input.schoolLng)
      ? Math.max(-180, Math.min(180, input.schoolLng))
      : DEFAULT_SCHOOL_SETTINGS.schoolLng;
  const radiusMeters =
    typeof input?.radiusMeters === 'number' && Number.isFinite(input.radiusMeters)
      ? Math.max(10, Math.min(50000, Math.round(input.radiusMeters)))
      : DEFAULT_SCHOOL_SETTINGS.radiusMeters;
  return { schoolName, schoolLat, schoolLng, radiusMeters };
}

function normalizeStore(parsed: Partial<StoreData>): StoreData {
  const adminCredential =
    parsed.adminCredential &&
    typeof parsed.adminCredential.username === 'string' &&
    typeof parsed.adminCredential.passwordHash === 'string'
      ? parsed.adminCredential
      : undefined;

  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    attendanceRecords: Array.isArray(parsed.attendanceRecords)
      ? parsed.attendanceRecords
      : [],
    teachingSchedules: Array.isArray(parsed.teachingSchedules)
      ? parsed.teachingSchedules
      : [],
    students: Array.isArray(parsed.students) ? parsed.students : [],
    studentAttendances: Array.isArray(parsed.studentAttendances)
      ? parsed.studentAttendances
      : [],
    notifications: Array.isArray(parsed.notifications)
      ? parsed.notifications
      : [],
    adminCredential,
    schoolSettings: normalizeSchoolSettings(parsed.schoolSettings),
  };
}

async function readStore(): Promise<StoreData> {
  if (memoryFallbackStore) {
    return memoryFallbackStore;
  }
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    return normalizeStore(JSON.parse(raw) as Partial<StoreData>);
  } catch {
    return createEmptyStore();
  }
}

async function mutateStore<T>(fn: (store: StoreData) => Promise<T> | T): Promise<T> {
  let result!: T;
  const run = storeLock.then(async () => {
    const store = await readStore();
    result = await fn(store);
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tmpPath = path.resolve(
        DATA_DIR,
        `absensi-store.${crypto.randomUUID()}.tmp`
      );
      await fs.writeFile(tmpPath, JSON.stringify(store, null, 2), 'utf8');
      await fs.rename(tmpPath, STORE_PATH);
      memoryFallbackStore = null;
    } catch {
      // Fallback to in-memory store if filesystem is strictly read-only
      memoryFallbackStore = store;
    }
  });
  storeLock = run.then(
    () => undefined,
    () => undefined
  );
  await run;
  return result;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function verifyConstantTimeSecret(candidate: string, expected: string): boolean {
  const candidateDigest = crypto.createHash('sha256').update(candidate).digest();
  const expectedDigest = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(candidateDigest, expectedDigest);
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function signSessionToken(
  uid: string,
  username: string,
  role: TokenRole = 'guru'
): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid,
      username,
      role,
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(
  token: string
): { uid: string; username: string; role: TokenRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { uid?: string; username?: string; role?: string; exp?: number };
    if (
      typeof decoded.uid !== 'string' ||
      typeof decoded.username !== 'string' ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }
    if (decoded.exp <= Date.now()) return null;
    const role: TokenRole = decoded.role === 'admin' ? 'admin' : 'guru';
    return { uid: decoded.uid, username: decoded.username, role };
  } catch {
    return null;
  }
}

function sanitizeUser(user: StoredUser) {
  return {
    uid: user.uid,
    username: user.username,
    authMode: 'username' as const,
    displayName: user.displayName,
    email: user.email,
    phone: user.phone,
    schoolName: user.schoolName,
    role: user.role,
    biometricEnabled: user.biometricEnabled,
    schoolLat: user.schoolLat,
    schoolLng: user.schoolLng,
    radiusMeters: user.radiusMeters,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getTodayDateStr(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTimeStr(now = new Date()): string {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function buildAdminProfile(username: string, schoolSettings: SchoolSettings) {
  const nowIso = new Date().toISOString();
  return {
    uid: 'admin',
    username,
    authMode: 'admin' as const,
    displayName: 'Administrator Sekolah',
    email: `${username}@sman1julok.sch.id`,
    phone: '',
    schoolName: schoolSettings.schoolName,
    role: 'Admin' as const,
    biometricEnabled: false,
    schoolLat: schoolSettings.schoolLat,
    schoolLng: schoolSettings.schoolLng,
    radiusMeters: schoolSettings.radiusMeters,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak valid. Silakan masuk kembali.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Sesi kedaluwarsa. Silakan masuk kembali.' });
    return;
  }
  if (verified.role !== 'guru') {
    res.status(403).json({ error: 'Akses ini khusus akun guru.' });
    return;
  }
  req.authUid = verified.uid;
  req.authUsername = verified.username;
  req.authRole = verified.role;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi admin tidak valid. Silakan masuk kembali.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Sesi admin kedaluwarsa. Silakan masuk kembali.' });
    return;
  }
  if (verified.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Memerlukan hak akses Admin.' });
    return;
  }
  req.authUid = verified.uid;
  req.authUsername = verified.username;
  req.authRole = verified.role;
  next();
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Auth Routes
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const rawUsername = clampStr(req.body?.username, 32).toLowerCase();
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName = clampStr(req.body?.displayName, 100);
    const schoolName =
      clampStr(req.body?.schoolName, 120) || 'SMA Negeri 1 Julok';
    const emailInput = clampStr(req.body?.email, 150);

    if (!/^[a-z0-9._-]{3,32}$/.test(rawUsername)) {
      res.status(400).json({
        error:
          'Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }
    if (!displayName) {
      res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
      return;
    }

    const email =
      emailInput && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput)
        ? emailInput
        : `${rawUsername}@sman1julok.sch.id`;

    try {
      const created = await mutateStore((store) => {
        const exists = store.users.some((u) => u.username === rawUsername);
        if (exists) {
          return null;
        }
        const nowIso = new Date().toISOString();
        const uid = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
        const settings = normalizeSchoolSettings(store.schoolSettings);
        const user: StoredUser = {
          uid,
          username: rawUsername,
          passwordHash: hashPassword(password),
          displayName,
          email,
          phone: '',
          schoolName: schoolName || settings.schoolName,
          role: 'Guru',
          biometricEnabled: false,
          schoolLat: settings.schoolLat,
          schoolLng: settings.schoolLng,
          radiusMeters: settings.radiusMeters,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        store.users.push(user);
        store.notifications.push({
          id: `ntf_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
          uid,
          title: 'Selamat Datang di Absensi SMAN 1 Julok',
          message: `Akun guru @${rawUsername} siap digunakan untuk presensi harian, jadwal mengajar, dan scan QR siswa.`,
          type: 'info',
          read: false,
          createdAt: nowIso,
        });
        return user;
      });

      if (!created) {
        res.status(409).json({
          error:
            'Username sudah terdaftar. Silakan gunakan username lain atau masuk.',
        });
        return;
      }

      const token = signSessionToken(created.uid, created.username);
      res.status(201).json({ token, profile: sanitizeUser(created) });
    } catch {
      res.status(500).json({ error: 'Gagal mendaftarkan akun.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const rawUsername = clampStr(req.body?.username, 32).toLowerCase();
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawUsername || !password) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }

    const store = await readStore();
    const user = store.users.find((u) => u.username === rawUsername);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Username atau password tidak sesuai.' });
      return;
    }

    const token = signSessionToken(user.uid, user.username);
    res.json({ token, profile: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthedRequest, res: Response) => {
    const store = await readStore();
    const user = store.users.find((u) => u.uid === req.authUid);
    if (!user) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    res.json({ profile: sanitizeUser(user) });
  });

  app.patch(
    '/api/auth/profile',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const updated = await mutateStore((store) => {
        const user = store.users.find((u) => u.uid === uid);
        if (!user) return null;

        if (
          typeof req.body?.displayName === 'string' &&
          req.body.displayName.trim()
        ) {
          user.displayName = clampStr(req.body.displayName, 100);
        }
        if (typeof req.body?.phone === 'string') {
          user.phone = clampStr(req.body.phone, 30);
        }
        if (
          typeof req.body?.schoolName === 'string' &&
          req.body.schoolName.trim()
        ) {
          user.schoolName = clampStr(req.body.schoolName, 120);
        }
        if (typeof req.body?.biometricEnabled === 'boolean') {
          user.biometricEnabled = req.body.biometricEnabled;
        }
        if (
          typeof req.body?.schoolLat === 'number' &&
          Number.isFinite(req.body.schoolLat)
        ) {
          user.schoolLat = Math.max(-90, Math.min(90, req.body.schoolLat));
        }
        if (
          typeof req.body?.schoolLng === 'number' &&
          Number.isFinite(req.body.schoolLng)
        ) {
          user.schoolLng = Math.max(-180, Math.min(180, req.body.schoolLng));
        }
        if (
          typeof req.body?.radiusMeters === 'number' &&
          Number.isFinite(req.body.radiusMeters)
        ) {
          user.radiusMeters = Math.max(
            10,
            Math.min(50000, Math.round(req.body.radiusMeters))
          );
        }
        user.updatedAt = new Date().toISOString();
        return user;
      });

      if (!updated) {
        res.status(404).json({ error: 'Profil tidak ditemukan.' });
        return;
      }
      res.json({ profile: sanitizeUser(updated) });
    }
  );

  app.post(
    '/api/auth/change-password',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const currentPassword =
        typeof req.body?.currentPassword === 'string'
          ? req.body.currentPassword
          : '';
      const newPassword =
        typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (newPassword.length < 6 || newPassword.length > 128) {
        res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
        return;
      }

      const ok = await mutateStore((store) => {
        const user = store.users.find((u) => u.uid === uid);
        if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
          return false;
        }
        user.passwordHash = hashPassword(newPassword);
        user.updatedAt = new Date().toISOString();
        return true;
      });

      if (!ok) {
        res.status(401).json({ error: 'Password saat ini tidak sesuai.' });
        return;
      }
      res.json({ success: true });
    }
  );

  // Data Routes (Strictly Scoped to req.authUid)
  app.get(
    '/api/data/bootstrap',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const store = await readStore();
      res.json({
        attendanceRecords: store.attendanceRecords
          .filter((r) => r.uid === uid)
          .sort((a, b) => b.date.localeCompare(a.date)),
        schedules: store.teachingSchedules
          .filter((s) => s.uid === uid)
          .sort((a, b) => a.startTime.localeCompare(b.startTime)),
        students: store.students
          .filter((s) => s.ownerId === uid)
          .sort((a, b) => a.name.localeCompare(b.name)),
        studentAttendances: store.studentAttendances
          .filter((s) => s.recordedBy === uid)
          .sort((a, b) => {
            const cmp = b.date.localeCompare(a.date);
            return cmp !== 0 ? cmp : b.scanTime.localeCompare(a.scanTime);
          }),
        notifications: store.notifications
          .filter((n) => n.uid === uid)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      });
    }
  );

  app.post(
    '/api/data/attendance/check-in',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const locationLabel =
        clampStr(req.body?.locationLabel, 120) || 'Area Sekolah';
      const distanceMeters =
        typeof req.body?.distanceMeters === 'number' &&
        Number.isFinite(req.body.distanceMeters)
          ? Math.max(0, Math.round(req.body.distanceMeters))
          : 0;

      const now = new Date();
      const date = getTodayDateStr(now);
      const monthKey = date.slice(0, 7);
      const checkInTime = getTimeStr(now);
      const nowIso = now.toISOString();
      const docId = `${uid}_${date}`;

      await mutateStore((store) => {
        const idx = store.attendanceRecords.findIndex((r) => r.id === docId);
        const rec: StoredAttendance = {
          id: docId,
          uid,
          date,
          monthKey,
          status: 'Hadir',
          checkInTime,
          checkOutTime:
            idx >= 0 ? store.attendanceRecords[idx].checkOutTime : '',
          note: '',
          locationLabel,
          distanceMeters,
          createdAt: idx >= 0 ? store.attendanceRecords[idx].createdAt : nowIso,
          updatedAt: nowIso,
        };
        if (idx >= 0) {
          store.attendanceRecords[idx] = rec;
        } else {
          store.attendanceRecords.push(rec);
        }
        store.notifications.push({
          id: `ntf_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
          uid,
          title: 'Check-in Berhasil',
          message: `Presensi masuk tercatat pada pukul ${checkInTime} (${locationLabel}).`,
          type: 'presensi',
          read: false,
          createdAt: nowIso,
        });
      });

      res.json({ success: true });
    }
  );

  app.post(
    '/api/data/attendance/check-out',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const now = new Date();
      const date = getTodayDateStr(now);
      const checkOutTime = getTimeStr(now);
      const nowIso = now.toISOString();
      const docId = `${uid}_${date}`;

      const updated = await mutateStore((store) => {
        const rec = store.attendanceRecords.find(
          (r) => r.id === docId && r.uid === uid
        );
        if (!rec) return false;
        rec.checkOutTime = checkOutTime;
        rec.updatedAt = nowIso;
        store.notifications.push({
          id: `ntf_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
          uid,
          title: 'Check-out Berhasil',
          message: `Presensi pulang tercatat pada pukul ${checkOutTime}.`,
          type: 'presensi',
          read: false,
          createdAt: nowIso,
        });
        return true;
      });

      if (!updated) {
        res.status(400).json({ error: 'Belum ada data check-in hari ini.' });
        return;
      }
      res.json({ success: true });
    }
  );

  app.post(
    '/api/data/attendance/leave',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const date = clampStr(req.body?.date, 10);
      const status = req.body?.status === 'Sakit' ? 'Sakit' : 'Izin';
      const note = clampStr(req.body?.note, 300);

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !note) {
        res.status(400).json({ error: 'Tanggal dan keterangan wajib diisi.' });
        return;
      }

      const monthKey = date.slice(0, 7);
      const docId = `${uid}_${date}`;
      const nowIso = new Date().toISOString();

      await mutateStore((store) => {
        const idx = store.attendanceRecords.findIndex((r) => r.id === docId);
        if (idx >= 0) {
          store.attendanceRecords[idx].status = status;
          store.attendanceRecords[idx].note = note;
          store.attendanceRecords[idx].updatedAt = nowIso;
        } else {
          store.attendanceRecords.push({
            id: docId,
            uid,
            date,
            monthKey,
            status,
            checkInTime: '',
            checkOutTime: '',
            note,
            locationLabel: 'Pengajuan Guru',
            distanceMeters: 0,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
        store.notifications.push({
          id: `ntf_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
          uid,
          title: `Pengajuan ${status} Tersimpan`,
          message: `Catatan ${status.toLowerCase()} untuk tanggal ${date} telah dicatat.`,
          type: 'presensi',
          read: false,
          createdAt: nowIso,
        });
      });

      res.json({ success: true });
    }
  );

  app.post(
    '/api/data/schedules',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const subject = clampStr(req.body?.subject, 100);
      const className = clampStr(req.body?.className, 60);
      const room = clampStr(req.body?.room, 60);
      const startTime = clampStr(req.body?.startTime, 10);
      const endTime = clampStr(req.body?.endTime, 10);
      const topic = clampStr(req.body?.topic, 200);
      const date = clampStr(req.body?.date, 10) || getTodayDateStr();

      if (
        !subject ||
        !className ||
        !startTime ||
        !endTime ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
      ) {
        res.status(400).json({
          error: 'Mata pelajaran, kelas, dan jam mengajar wajib diisi.',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      await mutateStore((store) => {
        store.teachingSchedules.push({
          id: `sch_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
          uid,
          date,
          subject,
          className,
          room,
          startTime,
          endTime,
          status: 'terjadwal',
          topic,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      });

      res.status(201).json({ success: true });
    }
  );

  app.post(
    '/api/data/schedules/seed',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const todayDate = getTodayDateStr();
      const nowIso = new Date().toISOString();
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

      await mutateStore((store) => {
        for (const item of sample) {
          store.teachingSchedules.push({
            id: `sch_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
            uid,
            date: todayDate,
            subject: item.subject,
            className: item.className,
            room: item.room,
            startTime: item.startTime,
            endTime: item.endTime,
            status: 'terjadwal',
            topic: item.topic,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
        store.notifications.push({
          id: `ntf_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
          uid,
          title: 'Jadwal Mengajar Ditambahkan',
          message: '3 sesi jadwal mengajar hari ini telah dimuat.',
          type: 'jadwal',
          read: false,
          createdAt: nowIso,
        });
      });

      res.json({ success: true });
    }
  );

  app.patch(
    '/api/data/schedules/:id',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const id = req.params.id;
      const action = req.body?.action;
      const topic = clampStr(req.body?.topic, 200);

      const statusResult = await mutateStore((store) => {
        const sch = store.teachingSchedules.find(
          (s) => s.id === id && s.uid === uid
        );
        if (!sch) return 'not_found';
        if (sch.status === 'selesai') return 'locked';
        if (action === 'start' && sch.status === 'terjadwal') {
          sch.status = 'proses';
          sch.updatedAt = new Date().toISOString();
          return 'ok';
        }
        if (action === 'finish' && sch.status === 'proses') {
          sch.status = 'selesai';
          sch.topic = topic || sch.topic;
          sch.updatedAt = new Date().toISOString();
          return 'ok';
        }
        return 'invalid';
      });

      if (statusResult === 'not_found') {
        res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
        return;
      }
      if (statusResult !== 'ok') {
        res.status(400).json({ error: 'Perubahan status sesi tidak valid.' });
        return;
      }
      res.json({ success: true });
    }
  );

  app.delete(
    '/api/data/schedules/:id',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const id = req.params.id;
      await mutateStore((store) => {
        store.teachingSchedules = store.teachingSchedules.filter(
          (s) => !(s.id === id && s.uid === uid)
        );
      });
      res.json({ success: true });
    }
  );

  app.post(
    '/api/data/students',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const nisn = clampStr(req.body?.nisn, 10);
      const name = clampStr(req.body?.name, 100);
      const className = clampStr(req.body?.className, 60);

      if (!/^\d{10}$/.test(nisn) || !name || !className) {
        res.status(400).json({
          error: 'NISN harus tepat 10 digit angka, nama, dan kelas wajib diisi.',
        });
        return;
      }

      const docId = `${uid}_${nisn}`;
      const nowIso = new Date().toISOString();
      await mutateStore((store) => {
        const idx = store.students.findIndex((s) => s.id === docId);
        const stu: StoredStudent = {
          id: docId,
          ownerId: uid,
          nisn,
          name,
          className,
          createdAt: idx >= 0 ? store.students[idx].createdAt : nowIso,
          updatedAt: nowIso,
        };
        if (idx >= 0) {
          store.students[idx] = stu;
        } else {
          store.students.push(stu);
        }
      });

      res.status(201).json({ success: true });
    }
  );

  app.post(
    '/api/data/students/seed',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const nowIso = new Date().toISOString();
      const sample = [
        { nisn: '0084512390', name: 'Aulia Rahma', className: 'XI IPA 1' },
        { nisn: '0087123405', name: 'Muhammad Rizki', className: 'XI IPA 1' },
        { nisn: '0091234876', name: 'Cut Nabila Putri', className: 'XII IPA 2' },
        { nisn: '0096543210', name: 'Fajar Ramadhan', className: 'X Merdeka 3' },
        { nisn: '0089988776', name: 'Siti Azzahra', className: 'XI IPA 1' },
      ];

      await mutateStore((store) => {
        for (const s of sample) {
          const docId = `${uid}_${s.nisn}`;
          if (!store.students.some((item) => item.id === docId)) {
            store.students.push({
              id: docId,
              ownerId: uid,
              nisn: s.nisn,
              name: s.name,
              className: s.className,
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          }
        }
      });

      res.json({ success: true });
    }
  );

  app.post(
    '/api/data/student-attendances',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const nisn = clampStr(req.body?.nisn, 10);
      if (!/^\d{10}$/.test(nisn)) {
        res.status(400).json({
          error: 'Format QR / NISN tidak valid. Gunakan 10 digit angka.',
        });
        return;
      }

      const allowedStatuses = ['Hadir', 'Terlambat', 'Izin', 'Sakit'] as const;
      const status = allowedStatuses.includes(req.body?.status)
        ? (req.body.status as (typeof allowedStatuses)[number])
        : 'Hadir';
      const piketMode = Boolean(req.body?.piketMode);
      const method = req.body?.method === 'manual' ? 'manual' : 'qr';
      const date = getTodayDateStr();
      const scanTime = getTimeStr();
      const nowIso = new Date().toISOString();
      const docId = `${uid}_${date}_${nisn}`;

      const result = await mutateStore((store) => {
        const matched = store.students.find(
          (s) => s.ownerId === uid && s.nisn === nisn
        );
        const studentName =
          clampStr(req.body?.studentName, 100) ||
          matched?.name ||
          `Siswa NISN ${nisn}`;
        const className =
          clampStr(req.body?.className, 60) ||
          matched?.className ||
          'Kelas Umum';

        const already = store.studentAttendances.some(
          (item) => item.id === docId
        );
        if (already) {
          return { studentName, className, alreadyRecorded: true };
        }

        store.studentAttendances.push({
          id: docId,
          recordedBy: uid,
          nisn,
          studentName,
          className,
          date,
          scanTime,
          status,
          piketMode,
          method,
          createdAt: nowIso,
        });
        return { studentName, className, alreadyRecorded: false };
      });

      res.json(result);
    }
  );

  app.delete(
    '/api/data/student-attendances/:id',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const id = req.params.id;
      await mutateStore((store) => {
        store.studentAttendances = store.studentAttendances.filter(
          (item) => !(item.id === id && item.recordedBy === uid)
        );
      });
      res.json({ success: true });
    }
  );

  app.patch(
    '/api/data/notifications/:id/read',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      const id = req.params.id;
      await mutateStore((store) => {
        const item = store.notifications.find(
          (n) => n.id === id && n.uid === uid
        );
        if (item) item.read = true;
      });
      res.json({ success: true });
    }
  );

  app.post(
    '/api/data/notifications/read-all',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.authUid!;
      await mutateStore((store) => {
        for (const item of store.notifications) {
          if (item.uid === uid) item.read = true;
        }
      });
      res.json({ success: true });
    }
  );

  // Admin Auth & Management Routes
  app.get('/api/admin/status', async (_req: Request, res: Response) => {
    const envPasscode = getEnvAdminPasscode();
    const store = await readStore();
    if (envPasscode) {
      res.json({
        configured: true,
        mode: 'env',
        adminUsername: store.adminCredential?.username || 'admin',
      });
      return;
    }
    if (store.adminCredential) {
      res.json({
        configured: true,
        mode: 'claimed',
        adminUsername: store.adminCredential.username,
      });
      return;
    }
    res.json({
      configured: false,
      mode: 'setup',
      adminUsername: 'admin',
    });
  });

  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    const envPasscode = getEnvAdminPasscode();
    if (envPasscode) {
      res.status(403).json({
        error:
          'Mode passcode server (ADMIN_PASSCODE) sedang aktif. Gunakan halaman masuk Admin.',
      });
      return;
    }

    const rawUsername = clampStr(req.body?.username || 'admin', 32).toLowerCase();
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[a-z0-9._-]{3,32}$/.test(rawUsername)) {
      res.status(400).json({
        error:
          'Username admin harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password admin minimal 6 karakter.' });
      return;
    }

    const result = await mutateStore((store) => {
      if (store.adminCredential) {
        return { alreadyClaimed: true as const };
      }
      const nowIso = new Date().toISOString();
      store.adminCredential = {
        username: rawUsername,
        passwordHash: hashPassword(password),
        updatedAt: nowIso,
      };
      return {
        alreadyClaimed: false as const,
        settings: normalizeSchoolSettings(store.schoolSettings),
      };
    });

    if (result.alreadyClaimed) {
      res.status(409).json({
        error: 'Akun admin sudah diaktifkan sebelumnya. Silakan masuk sebagai Admin.',
      });
      return;
    }

    const token = signSessionToken('admin', rawUsername, 'admin');
    res.status(201).json({
      token,
      profile: buildAdminProfile(rawUsername, result.settings),
    });
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const rawUsername = clampStr(req.body?.username || 'admin', 32).toLowerCase();
    const password =
      typeof req.body?.password === 'string'
        ? req.body.password
        : typeof req.body?.passcode === 'string'
          ? req.body.passcode
          : '';

    if (!rawUsername || !password) {
      res
        .status(400)
        .json({ error: 'Username dan password/passcode admin wajib diisi.' });
      return;
    }

    const envPasscode = getEnvAdminPasscode();
    const store = await readStore();
    const settings = normalizeSchoolSettings(store.schoolSettings);

    if (envPasscode) {
      const expectedUsername = store.adminCredential?.username || 'admin';
      const usernameMatches =
        rawUsername === 'admin' || rawUsername === expectedUsername;
      if (
        !usernameMatches ||
        !verifyConstantTimeSecret(password, envPasscode)
      ) {
        res.status(401).json({ error: 'Username atau passcode admin salah.' });
        return;
      }
      const token = signSessionToken('admin', rawUsername, 'admin');
      res.json({
        token,
        profile: buildAdminProfile(rawUsername, settings),
      });
      return;
    }

    if (!store.adminCredential) {
      res.status(409).json({
        error: 'Akun admin belum diaktifkan. Silakan buat password admin terlebih dahulu.',
      });
      return;
    }

    if (
      rawUsername !== store.adminCredential.username ||
      !verifyPassword(password, store.adminCredential.passwordHash)
    ) {
      res.status(401).json({ error: 'Username atau password admin tidak sesuai.' });
      return;
    }

    const token = signSessionToken('admin', store.adminCredential.username, 'admin');
    res.json({
      token,
      profile: buildAdminProfile(store.adminCredential.username, settings),
    });
  });

  app.get(
    '/api/admin/overview',
    requireAdmin,
    async (_req: AuthedRequest, res: Response) => {
      const store = await readStore();
      res.json({
        teachers: store.users
          .map(sanitizeUser)
          .sort((a, b) => a.displayName.localeCompare(b.displayName)),
        attendanceRecords: [...store.attendanceRecords].sort((a, b) =>
          b.date.localeCompare(a.date)
        ),
        schedules: [...store.teachingSchedules].sort((a, b) => {
          const cmp = b.date.localeCompare(a.date);
          return cmp !== 0 ? cmp : a.startTime.localeCompare(b.startTime);
        }),
        students: [...store.students].sort((a, b) => a.name.localeCompare(b.name)),
        studentAttendances: [...store.studentAttendances].sort((a, b) => {
          const cmp = b.date.localeCompare(a.date);
          return cmp !== 0 ? cmp : b.scanTime.localeCompare(a.scanTime);
        }),
        schoolSettings: normalizeSchoolSettings(store.schoolSettings),
      });
    }
  );

  app.post(
    '/api/admin/teachers',
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const rawUsername = clampStr(req.body?.username, 32).toLowerCase();
      const password =
        typeof req.body?.password === 'string' ? req.body.password : '';
      const displayName = clampStr(req.body?.displayName, 100);
      const phone = clampStr(req.body?.phone, 30);

      if (!/^[a-z0-9._-]{3,32}$/.test(rawUsername)) {
        res.status(400).json({
          error:
            'Username guru harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).',
        });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password awal minimal 6 karakter.' });
        return;
      }
      if (!displayName) {
        res.status(400).json({ error: 'Nama lengkap guru wajib diisi.' });
        return;
      }

      const created = await mutateStore((store) => {
        if (store.users.some((u) => u.username === rawUsername)) {
          return null;
        }
        const settings = normalizeSchoolSettings(store.schoolSettings);
        const schoolName =
          clampStr(req.body?.schoolName, 120) || settings.schoolName;
        const nowIso = new Date().toISOString();
        const uid = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
        const user: StoredUser = {
          uid,
          username: rawUsername,
          passwordHash: hashPassword(password),
          displayName,
          email: `${rawUsername}@sman1julok.sch.id`,
          phone,
          schoolName,
          role: 'Guru',
          biometricEnabled: false,
          schoolLat: settings.schoolLat,
          schoolLng: settings.schoolLng,
          radiusMeters: settings.radiusMeters,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        store.users.push(user);
        store.notifications.push({
          id: `ntf_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
          uid,
          title: 'Akun Guru Dibuat Admin',
          message: `Akun guru @${rawUsername} telah didaftarkan oleh Administrator.`,
          type: 'info',
          read: false,
          createdAt: nowIso,
        });
        return user;
      });

      if (!created) {
        res.status(409).json({ error: 'Username tersebut sudah digunakan.' });
        return;
      }
      res.status(201).json({ teacher: sanitizeUser(created) });
    }
  );

  app.patch(
    '/api/admin/teachers/:uid/reset-password',
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.params.uid;
      const newPassword =
        typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (newPassword.length < 6 || newPassword.length > 128) {
        res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
        return;
      }

      const found = await mutateStore((store) => {
        const user = store.users.find((u) => u.uid === uid);
        if (!user) return false;
        user.passwordHash = hashPassword(newPassword);
        user.updatedAt = new Date().toISOString();
        return true;
      });

      if (!found) {
        res.status(404).json({ error: 'Akun guru tidak ditemukan.' });
        return;
      }
      res.json({ success: true });
    }
  );

  app.delete(
    '/api/admin/teachers/:uid',
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const uid = req.params.uid;
      const removed = await mutateStore((store) => {
        const exists = store.users.some((u) => u.uid === uid);
        if (!exists) return false;
        store.users = store.users.filter((u) => u.uid !== uid);
        store.attendanceRecords = store.attendanceRecords.filter(
          (r) => r.uid !== uid
        );
        store.teachingSchedules = store.teachingSchedules.filter(
          (s) => s.uid !== uid
        );
        store.students = store.students.filter((s) => s.ownerId !== uid);
        store.studentAttendances = store.studentAttendances.filter(
          (s) => s.recordedBy !== uid
        );
        store.notifications = store.notifications.filter((n) => n.uid !== uid);
        return true;
      });

      if (!removed) {
        res.status(404).json({ error: 'Akun guru tidak ditemukan.' });
        return;
      }
      res.json({ success: true });
    }
  );

  app.patch(
    '/api/admin/school-settings',
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const updated = await mutateStore((store) => {
        const current = normalizeSchoolSettings(store.schoolSettings);
        const next = normalizeSchoolSettings({
          schoolName:
            typeof req.body?.schoolName === 'string' && req.body.schoolName.trim()
              ? req.body.schoolName
              : current.schoolName,
          schoolLat:
            typeof req.body?.schoolLat === 'number'
              ? req.body.schoolLat
              : current.schoolLat,
          schoolLng:
            typeof req.body?.schoolLng === 'number'
              ? req.body.schoolLng
              : current.schoolLng,
          radiusMeters:
            typeof req.body?.radiusMeters === 'number'
              ? req.body.radiusMeters
              : current.radiusMeters,
        });
        store.schoolSettings = next;
        const nowIso = new Date().toISOString();
        for (const u of store.users) {
          u.schoolName = next.schoolName;
          u.schoolLat = next.schoolLat;
          u.schoolLng = next.schoolLng;
          u.radiusMeters = next.radiusMeters;
          u.updatedAt = nowIso;
        }
        return next;
      });

      res.json({ schoolSettings: updated });
    }
  );

  app.delete(
    '/api/admin/attendance/:id',
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const id = req.params.id;
      await mutateStore((store) => {
        store.attendanceRecords = store.attendanceRecords.filter(
          (r) => r.id !== id
        );
      });
      res.json({ success: true });
    }
  );

  return app;
}
