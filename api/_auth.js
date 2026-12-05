import crypto from 'crypto';

export const GITHUB_REPO_OWNER = 'musthofayaamusthofa-rgb';
export const GITHUB_REPO_NAME = 'alviero-self-studio.-Pilih-Public-a';
export const GITHUB_BRANCH = 'main';

const ALLOWED_UPLOAD_FOLDERS = new Set([
  'packages',
  'backgrounds',
  'promos',
  'banners',
  'albums',
  'gallery',
  'mua',
  'kebaya',
  'frames',
  'reviews',
  'categories',
  'grids',
  'selfstudio',
  'backdrops',
  'team',
  'qris'
]);

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/alviero-studio-foto\.vercel\.app$/i,
  /^https:\/\/alviero-[a-z0-9-]+\.vercel\.app$/i,
  /^https:\/\/(www\.)?alvierostudio\.[a-z.]+$/i,
  /^http:\/\/localhost(?::\d+)?$/i,
  /^http:\/\/127\.0\.0\.1(?::\d+)?$/i
];

export function applyCors(req, res, methods = 'GET, POST, OPTIONS') {
  const origin = String(req.headers?.origin || '').trim();
  if (origin && ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (!origin) {
    // Same-origin requests may omit Origin header; do not reflect arbitrary third-party origins.
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, x-github-token, x-admin-secret, x-admin-fresh'
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isValidAdminSecret(req) {
  const configuredSecret = String(process.env.ADMIN_API_SECRET || '').trim();
  if (!configuredSecret) return false;
  const providedSecret = String(req.headers?.['x-admin-secret'] || '').trim();
  return timingSafeEqualStr(providedSecret, configuredSecret);
}

/**
 * Resolve GitHub token strictly for WRITE operations (POST).
 * NEVER falls back to process.env.GITHUB_TOKEN for anonymous callers.
 * Allowed only if:
 *  1. Caller provides their own explicit GitHub PAT via x-github-token / Bearer Authorization, OR
 *  2. Caller provides valid x-admin-secret matching server ADMIN_API_SECRET (then may use process.env.GITHUB_TOKEN).
 */
export function resolveWriteGitHubToken(req) {
  const explicitToken = String(
    req.headers?.['x-github-token'] ||
      (req.headers?.authorization && req.headers.authorization.replace(/^Bearer\s+/i, '')) ||
      ''
  ).trim();

  if (explicitToken) {
    return explicitToken;
  }

  if (isValidAdminSecret(req) && process.env.GITHUB_TOKEN) {
    return String(process.env.GITHUB_TOKEN).trim();
  }

  return '';
}

/**
 * Sanitize upload subfolder against path traversal and enforce strict whitelist.
 */
export function sanitizeUploadFolder(rawFolder) {
  const cleaned = String(rawFolder || 'packages')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');

  if (!cleaned || !ALLOWED_UPLOAD_FOLDERS.has(cleaned)) {
    return null;
  }
  return cleaned;
}

export async function getFileSha(filePath, token) {
  try {
    const ghUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}?ref=${GITHUB_BRANCH}`;
    const res = await fetch(ghUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'AlvieroStudio-VercelAdmin'
      }
    });
    if (res.ok) {
      const data = await res.json();
      return data.sha;
    }
    return null;
  } catch {
    return null;
  }
}

export async function updateFileOnGitHub(filePath, contentStr, message, token) {
  const sha = await getFileSha(filePath, token);
  const base64Content = Buffer.from(contentStr, 'utf-8').toString('base64');
  const ghUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}`;

  const bodyPayload = {
    message,
    content: base64Content,
    branch: GITHUB_BRANCH
  };
  if (sha) {
    bodyPayload.sha = sha;
  }

  const res = await fetch(ghUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'AlvieroStudio-VercelAdmin'
    },
    body: JSON.stringify(bodyPayload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Gagal menyimpan ${filePath} ke GitHub (HTTP ${res.status})`);
  }
  return data;
}
