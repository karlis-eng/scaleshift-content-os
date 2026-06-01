/**
 * Apify scraper for Instagram + TikTok content analysis.
 * Usage: node apify-scrape.mjs <handle> <apify_token> [--deep]
 *
 * --deep: scrape all-time top posts (no date filter)
 * default: last 30 days only (recency mode for weekly trend briefs)
 *
 * Writes combined results to content-strategy/.raw-<handle>.json
 */

// SSL cert verification fails on this machine for external APIs
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../../../..');

const [,, handle, token, flag] = process.argv;
const deepMode = flag === '--deep';

if (!handle || !token) {
  console.error('Usage: node apify-scrape.mjs <handle> <apify_token> [--deep]');
  process.exit(1);
}

const cleanHandle = handle.replace(/^@/, '');
const outFile = path.join(projectRoot, 'content-strategy', `.raw-${cleanHandle}.json`);

// Date filter: last 30 days unless deep mode
const fromDate = deepMode ? null : (() => {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
})();

const APIFY_BASE = 'https://api.apify.com/v2';
const MAX_ITEMS = deepMode ? 50 : 20;
const POLL_INTERVAL_MS = 5000;
const MAX_WAIT_MS = 5 * 60 * 1000; // 5 minutes max

async function startRun(actorId, input) {
  const res = await fetch(`${APIFY_BASE}/acts/${actorId}/runs?token=${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to start actor ${actorId}: ${res.status} ${err}`);
  }
  const data = await res.json();
  return data.data.id; // run ID
}

async function waitForRun(runId) {
  const start = Date.now();
  while (Date.now() - start < MAX_WAIT_MS) {
    const res = await fetch(`${APIFY_BASE}/actor-runs/${runId}?token=${token}`);
    const data = await res.json();
    const status = data.data.status;
    if (status === 'SUCCEEDED') return data.data.defaultDatasetId;
    if (['FAILED', 'ABORTED', 'TIMED-OUT'].includes(status)) {
      throw new Error(`Actor run ${runId} ended with status: ${status}`);
    }
    console.log(`  Run ${runId} status: ${status} — waiting...`);
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
  }
  throw new Error(`Actor run ${runId} timed out after ${MAX_WAIT_MS / 1000}s`);
}

async function fetchDataset(datasetId) {
  const res = await fetch(`${APIFY_BASE}/datasets/${datasetId}/items?token=${token}&limit=${MAX_ITEMS}`);
  if (!res.ok) throw new Error(`Failed to fetch dataset ${datasetId}: ${res.status}`);
  return res.json();
}

async function scrapeInstagram(username) {
  console.log(`[IG] Starting scrape for @${username}${fromDate ? ` (from ${fromDate})` : ' (all-time top)'}`);

  const input = {
    directUrls: [`https://www.instagram.com/${username}/`],
    resultsType: 'posts',
    resultsLimit: MAX_ITEMS,
    addParentData: false,
    ...(fromDate ? { onlyPostsNewerThan: fromDate } : {}),
  };

  const runId = await startRun('apify~instagram-scraper', input);
  console.log(`[IG] Run started: ${runId}`);
  const datasetId = await waitForRun(runId);
  const items = await fetchDataset(datasetId);
  console.log(`[IG] Got ${items.length} posts`);

  return items.map(p => ({
    platform: 'instagram',
    id: p.id || p.shortCode,
    url: p.url,
    type: p.type, // 'Video', 'Image', 'Sidecar'
    caption: p.caption || '',
    likesCount: p.likesCount || 0,
    commentsCount: p.commentsCount || 0,
    videoViewCount: p.videoViewCount || 0,
    videoDuration: p.videoDuration || null, // seconds
    timestamp: p.timestamp,
    hashtags: p.hashtags || [],
  }));
}

async function scrapeTikTok(username) {
  console.log(`[TT] Starting scrape for @${username}${fromDate ? ` (from ${fromDate})` : ' (all-time top)'}`);

  const input = {
    profiles: [`https://www.tiktok.com/@${username}`],
    resultsPerPage: MAX_ITEMS,
    shouldDownloadVideos: false,
    shouldDownloadCovers: false,
    ...(fromDate ? { newerThan: fromDate } : {}),
  };

  const runId = await startRun('clockworks~tiktok-scraper', input);
  console.log(`[TT] Run started: ${runId}`);
  const datasetId = await waitForRun(runId);
  const items = await fetchDataset(datasetId);
  console.log(`[TT] Got ${items.length} videos`);

  return items.map(v => ({
    platform: 'tiktok',
    id: v.id,
    url: v.webVideoUrl || v.url,
    type: 'Video',
    caption: v.text || '',
    likesCount: v.diggCount || 0,
    commentsCount: v.commentCount || 0,
    videoViewCount: v.playCount || 0,
    videoDuration: v.videoMeta?.duration || null, // seconds
    timestamp: v.createTime ? new Date(v.createTime * 1000).toISOString() : null,
    hashtags: (v.challenges || []).map(c => c.title),
  }));
}

async function main() {
  console.log(`\nAnalyzing @${cleanHandle} | mode: ${deepMode ? 'deep (all-time)' : 'recent (30 days)'}\n`);

  const results = { handle: cleanHandle, mode: deepMode ? 'deep' : 'recent', fromDate, scrapedAt: new Date().toISOString(), posts: [] };

  // Run both scrapers; allow one to fail without killing the other
  const [igResult, ttResult] = await Promise.allSettled([
    scrapeInstagram(cleanHandle),
    scrapeTikTok(cleanHandle),
  ]);

  if (igResult.status === 'fulfilled') {
    results.posts.push(...igResult.value);
  } else {
    console.warn(`[IG] Scrape failed: ${igResult.reason.message}`);
    results.igError = igResult.reason.message;
  }

  if (ttResult.status === 'fulfilled') {
    results.posts.push(...ttResult.value);
  } else {
    console.warn(`[TT] Scrape failed: ${ttResult.reason.message}`);
    results.ttError = ttResult.reason.message;
  }

  // Sort by engagement (likes + comments) descending
  results.posts.sort((a, b) => (b.likesCount + b.commentsCount) - (a.likesCount + a.commentsCount));

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
  console.log(`\nRaw data saved to ${outFile}`);
  console.log(`Total posts: ${results.posts.length} (${results.posts.filter(p => p.platform === 'instagram').length} IG, ${results.posts.filter(p => p.platform === 'tiktok').length} TT)`);
}

main().catch(err => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
