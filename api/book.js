import { applyCors } from './_auth.js';

const DEFAULT_GOOGLE_SHEETS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbx_RuTLV0Q0pMe3LRKvqGFELu4lV5j4cVx7YPuBdO6ux8ZWBmVONRs3g_qnN_5QXlL7-w/exec';

const ALLOWED_ACTIONS = new Set(['check_slots', 'book_slot', 'upload_proof', 'extra_booking']);
const MAX_BODY_BYTES = 2.5 * 1024 * 1024; // 2.5 MB max (covers base64 proof image)

// In-memory sliding-window rate limiter per serverless instance
const rateStore = new Map();
let lastPruneAt = 0;

const RATE_LIMITS = {
  check_slots: { max: 90, windowMs: 60 * 1000 },
  book_slot: { max: 12, windowMs: 5 * 60 * 1000 },
  extra_booking: { max: 12, windowMs: 5 * 60 * 1000 },
  upload_proof: { max: 24, windowMs: 5 * 60 * 1000 }
};

function getClientIp(req) {
  const fwd = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || String(req.headers?.['x-real-ip'] || req.socket?.remoteAddress || 'unknown').trim();
}

function checkRateLimit(ip, action) {
  const rule = RATE_LIMITS[action] || RATE_LIMITS.book_slot;
  const now = Date.now();
  const key = `${action}:${ip}`;

  if (now - lastPruneAt > 60 * 1000) {
    lastPruneAt = now;
    for (const [k, timestamps] of rateStore.entries()) {
      const fresh = timestamps.filter((t) => now - t < 10 * 60 * 1000);
      if (fresh.length === 0) rateStore.delete(k);
      else rateStore.set(k, fresh);
    }
  }

  const prev = (rateStore.get(key) || []).filter((t) => now - t < rule.windowMs);
  if (prev.length >= rule.max) {
    return { allowed: false, retryAfterSec: Math.ceil((rule.windowMs - (now - prev[0])) / 1000) };
  }
  prev.push(now);
  rateStore.set(key, prev);
  return { allowed: true, retryAfterSec: 0 };
}

function parseIncomingBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
      return { __oversized: true };
    }
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

export default async function handler(req, res) {
  applyCors(req, res, 'GET, POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const targetUrl = String(process.env.GOOGLE_SHEETS_SCRIPT_URL || DEFAULT_GOOGLE_SHEETS_SCRIPT_URL).trim();
  const ip = getClientIp(req);

  try {
    // 1. GET: check_slots
    if (req.method === 'GET') {
      const action = String(req.query?.action || '').trim();
      if (action !== 'check_slots') {
        return res.status(400).json({ status: 'ERROR', code: 'INVALID_ACTION', message: 'Action GET tidak diizinkan.' });
      }

      const limit = checkRateLimit(ip, 'check_slots');
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        return res.status(429).json({
          status: 'ERROR',
          code: 'RATE_LIMITED',
          message: 'Terlalu banyak permintaan pengecekan jadwal. Coba lagi sebentar lagi.'
        });
      }

      const qs = new URLSearchParams();
      for (const field of ['action', 'date', 'studio_type', 'branch']) {
        if (req.query?.[field] !== undefined) {
          qs.set(field, String(req.query[field]).slice(0, 64));
        }
      }

      const upstream = await fetch(`${targetUrl}?${qs.toString()}`, {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store'
      });
      const text = await upstream.text();
      try {
        return res.status(upstream.ok ? 200 : upstream.status).json(JSON.parse(text));
      } catch {
        return res.status(502).json({ status: 'ERROR', message: 'Respons server jadwal tidak valid.' });
      }
    }

    // 2. POST: book_slot, upload_proof, extra_booking
    if (req.method === 'POST') {
      const payload = parseIncomingBody(req);
      if (payload.__oversized) {
        return res.status(413).json({ status: 'ERROR', code: 'PAYLOAD_TOO_LARGE', message: 'Ukuran data terlalu besar.' });
      }

      // Honeypot anti-bot check
      if (payload._hp || payload.website_url) {
        return res.status(400).json({ status: 'ERROR', code: 'SPAM_REJECTED', message: 'Permintaan tidak valid.' });
      }

      const action = String(payload.action || (String(payload.jenisPesanan || '').includes('EXTRA/MUA') ? 'extra_booking' : '')).trim();
      if (!ALLOWED_ACTIONS.has(action)) {
        return res.status(400).json({ status: 'ERROR', code: 'INVALID_ACTION', message: 'Action booking tidak valid.' });
      }

      const limit = checkRateLimit(ip, action);
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        return res.status(429).json({
          status: 'ERROR',
          code: 'RATE_LIMITED',
          message: 'Terlalu banyak percobaan reservasi dari jaringan Anda. Mohon tunggu beberapa menit.'
        });
      }

      // Basic structural sanity checks before touching Google Apps Script quota
      if (action === 'book_slot') {
        if (!payload.booking_id || !payload.date || !payload.time) {
          return res.status(400).json({
            status: 'ERROR',
            code: 'INVALID_BOOKING_INPUT',
            message: 'Booking ID, tanggal, dan jam wajib diisi.'
          });
        }
      } else if (action === 'upload_proof') {
        if (!payload.booking_id || !payload.image_base64 || String(payload.image_base64).length < 50) {
          return res.status(400).json({
            status: 'ERROR',
            code: 'INVALID_PROOF_INPUT',
            message: 'Booking ID dan bukti pembayaran wajib disertakan.'
          });
        }
      }

      const upstream = await fetch(targetUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      const text = await upstream.text();
      try {
        return res.status(upstream.ok ? 200 : upstream.status).json(JSON.parse(text));
      } catch {
        return res.status(502).json({ status: 'ERROR', message: 'Respons server booking tidak valid.' });
      }
    }

    return res.status(405).json({ status: 'ERROR', message: 'Method not allowed' });
  } catch (err) {
    return res.status(502).json({
      status: 'ERROR',
      code: 'UPSTREAM_ERROR',
      message: err?.message || 'Gagal menghubungi server booking.'
    });
  }
}
