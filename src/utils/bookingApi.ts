export const GOOGLE_SHEETS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbx_RuTLV0Q0pMe3LRKvqGFELu4lV5j4cVx7YPuBdO6ux8ZWBmVONRs3g_qnN_5QXlL7-w/exec';

export function isLocalDevHostname(): boolean {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname || '';
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h.startsWith('192.168.') ||
    h.startsWith('10.')
  );
}

/**
 * Mengembalikan endpoint booking aktif:
 * - Di produksi Vercel: memakai proxy terlindungi `/api/book` (rate-limit + validasi + anti-spam).
 * - Di dev lokal: langsung ke Google Apps Script Web App.
 */
export function getBookingApiUrl(): string {
  return isLocalDevHostname() ? GOOGLE_SHEETS_SCRIPT_URL : '/api/book';
}

/**
 * Helper fetch dengan failover otomatis:
 * Jika `/api/book` tidak tersedia (404/502/503/504 atau gagal jaringan di preview non-Vercel),
 * otomatis fallback ke GOOGLE_SHEETS_SCRIPT_URL agar tidak ada booking klien yang gagal.
 * Respons 429 (rate-limit) & 400 (validasi) tetap dihormati tanpa bypass.
 */
export async function fetchBookingApi(
  queryOrPath: string,
  init?: RequestInit
): Promise<Response> {
  const primaryBase = getBookingApiUrl();
  const suffix = queryOrPath ? (queryOrPath.startsWith('?') ? queryOrPath : `?${queryOrPath}`) : '';

  if (primaryBase === GOOGLE_SHEETS_SCRIPT_URL) {
    return fetch(`${GOOGLE_SHEETS_SCRIPT_URL}${suffix}`, init);
  }

  try {
    const res = await fetch(`${primaryBase}${suffix}`, init);
    if (res.status === 404 || res.status === 405 || res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504) {
      return fetch(`${GOOGLE_SHEETS_SCRIPT_URL}${suffix}`, init);
    }
    return res;
  } catch (err: any) {
    if (err && err.name === 'AbortError') {
      throw err;
    }
    return fetch(`${GOOGLE_SHEETS_SCRIPT_URL}${suffix}`, init);
  }
}

/**
 * Tanggal hari ini dalam zona waktu WIB (Asia/Jakarta), format YYYY-MM-DD.
 * Mencegah bug mundur 1 hari pada pukul 00:00 - 06:59 WIB akibat UTC toISOString().
 */
export function getTodayJakartaYmd(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch { }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
