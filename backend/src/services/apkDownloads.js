import { randomUUID } from 'node:crypto';
import { query } from '../config/db.js';
import asyncHandler from '../utils/asyncHandler.js';

const today = 'DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE)';

export function trackApkDownload(req, res) {
  if (req.method !== 'GET' || /prefetch/i.test(req.get('Sec-Purpose') || req.get('Purpose') || '')) return;
  const cookie = req.cookies?.apk_browser;
  const browser = typeof cookie === 'string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(cookie)
    ? cookie : randomUUID();
  if (cookie !== browser) {
    res.cookie('apk_browser', browser, {
      httpOnly: true, sameSite: 'lax', path: '/downloads',
      secure: req.secure || process.env.NODE_ENV === 'production', maxAge: 365 * 86400000,
    });
  }
  res.once('finish', async () => {
    // Count full responses only, never individual range chunks or conditional requests.
    if (res.statusCode === 206) {
      const range = /^bytes 0-(\d+)\/(\d+)$/.exec(res.get('Content-Range') || '');
      if (!range || Number(range[1]) + 1 !== Number(range[2])) return;
    } else if (res.statusCode !== 200) return;
    if (!(Number(res.get('Content-Length')) > 0) || !res.get('Content-Disposition')) return;
    try {
      await query(`INSERT INTO apk_downloads (browserId, downloadDay) VALUES (?, ${today})
        ON DUPLICATE KEY UPDATE downloads = downloads + 1`, [browser]);
    } catch (err) {
      console.error('APK download count unavailable', err.code);
    }
  });
}

export const apkStats = asyncHandler(async (req, res) => {
  const [[row]] = await query(`SELECT COUNT(DISTINCT browserId) AS browsers,
    SUM(downloads) AS total,
    SUM(IF(downloadDay = ${today}, downloads, 0)) AS todayCount,
    SUM(IF(downloadDay >= ${today} - INTERVAL 6 DAY, downloads, 0)) AS weekCount
    FROM apk_downloads`);
  res.json({ success: true, total: Number(row.total), browsers: Number(row.browsers),
    today: Number(row.todayCount), week: Number(row.weekCount) });
});
