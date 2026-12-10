export const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const HARI_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function getTodayDateStr(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTimeStr(now = new Date()): string {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = Number(monthStr) - 1;
  return `${BULAN_ID[monthIdx] ?? monthStr} ${yearStr}`;
}

export function formatIndoDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return `${HARI_ID[dt.getDay()]}, ${d} ${BULAN_ID[m - 1]} ${y}`;
}

export function getRecentMonthKeys(count = 6, baseDate = new Date()): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const dt = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
    result.push(getMonthKey(dt));
  }
  return result;
}

export function getWorkingDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 25;
  const daysInMonth = new Date(y, m, 0).getDate();
  let working = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dayOfWeek = new Date(y, m - 1, day).getDay();
    if (dayOfWeek !== 0) {
      working++; // Mon-Sat school working days (like 25-27 days/month in Indonesian schools)
    }
  }
  return working;
}

export function getInitials(name: string): string {
  const honorifics = new Set(['dr', 'drs', 'dra', 'prof', 'ir', 'h', 'hj', 'kh', 'ust']);
  const rawParts = name
    .trim()
    .split(/\s+/)
    .map((p) => p.replace(/[^a-zA-Z]/g, ''))
    .filter(Boolean);

  if (rawParts.length === 0) return 'GR';

  const parts =
    rawParts.length > 1 && honorifics.has(rawParts[0].toLowerCase())
      ? rawParts.slice(1)
      : rawParts;

  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function isValidNisn(value: string): boolean {
  return /^\d{10}$/.test(value.trim());
}

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}
