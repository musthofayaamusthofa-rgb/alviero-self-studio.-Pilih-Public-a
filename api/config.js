import {
  GITHUB_REPO_OWNER,
  GITHUB_REPO_NAME,
  GITHUB_BRANCH,
  applyCors,
  resolveWriteGitHubToken,
  updateMultipleFilesOnGitHub
} from './_auth.js';

export default async function handler(req, res) {
  applyCors(req, res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. GET: Fetch latest config with Vercel Edge CDN Caching for public traffic
  if (req.method === 'GET') {
    try {
      const isAdminFresh =
        req.query?.fresh === '1' ||
        Boolean(req.query?.refresh) ||
        String(req.headers?.['x-admin-fresh'] || '') === '1';

      if (isAdminFresh) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      } else {
        // Browser selalu revalidasi (max-age=0); Edge CDN cache singkat 5 detik + SWR 10 detik
        // Perubahan dari Dashboard langsung tampil di seluruh HP/laptop klien dalam ~5 detik
        // sekaligus tetap melindungi limit GitHub API saat promo ramai
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=5, stale-while-revalidate=10');
      }

      const token =
        req.headers['x-github-token'] ||
        (req.headers.authorization && req.headers.authorization.replace(/^Bearer\s+/i, '')) ||
        process.env.GITHUB_TOKEN;

      const ghHeaders = {
        Accept: 'application/vnd.github.raw+json',
        'User-Agent': 'AlvieroStudio-VercelAdmin',
        ...(isAdminFresh ? { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } : {})
      };
      if (token) {
        ghHeaders.Authorization = `Bearer ${token}`;
      }

      // Fast path: GitHub Contents API with raw payload
      try {
        const ghUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/src/data/studioConfig.json?ref=${GITHUB_BRANCH}`;
        const ghRes = await fetch(ghUrl, { headers: ghHeaders, cache: 'no-store' });
        if (ghRes.ok) {
          const data = await ghRes.json();
          return res.status(200).json({ success: true, data });
        }
      } catch {}

      // Fallback: raw.githubusercontent.com
      const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/${GITHUB_BRANCH}/src/data/studioConfig.json?t=${Date.now()}`;
      const configRes = await fetch(rawUrl, { cache: 'no-store' });
      if (configRes.ok) {
        const data = await configRes.json();
        return res.status(200).json({ success: true, data });
      }
      return res.status(500).json({ error: 'Gagal memuat konfigurasi dari GitHub.' });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  // 2. POST: Save config to GitHub repo (STRICT AUTH — never anonymous)
  if (req.method === 'POST') {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const token = resolveWriteGitHubToken(req);

      if (!token) {
        return res.status(401).json({
          error: 'Akses ditolak. Diperlukan Token GitHub Admin atau kunci autentikasi server yang valid.'
        });
      }

      const newConfig = req.body;
      if (!newConfig || !Array.isArray(newConfig.backgrounds) || !Array.isArray(newConfig.timeSlots)) {
        return res.status(400).json({ error: 'Struktur konfigurasi tidak valid.' });
      }

      newConfig.lastUpdated = new Date().toISOString();
      const contentStr = JSON.stringify(newConfig, null, 2);
      const commitMsg = `Update studioConfig.json via Alviero Cloud Dashboard [${new Date().toLocaleTimeString('id-ID')}]`;

      await updateMultipleFilesOnGitHub(
        [
          { path: 'src/data/studioConfig.json', content: contentStr },
          { path: 'public/data/studioConfig.json', content: contentStr }
        ],
        commitMsg,
        token
      );

      return res.status(200).json({
        success: true,
        message: 'Konfigurasi studio berhasil disimpan langsung ke GitHub! Vercel otomatis memperbarui web dalam ~30-60 detik.',
        lastUpdated: newConfig.lastUpdated
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
