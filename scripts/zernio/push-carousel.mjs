/**
 * Push rendered carousel slides to Zernio as a draft or scheduled post.
 * Usage: node scripts/zernio/push-carousel.mjs <slides-dir> [--caption "text"] [--platforms ig,linkedin] [--schedule "YYYY-MM-DDTHH:MM" tz-offset]
 *
 * Examples:
 *   node scripts/zernio/push-carousel.mjs carousel/automated-finance-system/slides
 *   node scripts/zernio/push-carousel.mjs carousel/automated-finance-system/slides --caption "My caption." --schedule "2026-05-28T18:00" +03:00
 *
 * Defaults to Instagram + LinkedIn. Omit --schedule to save as draft.
 * tz-offset defaults to +03:00 (Riga/EEST). Pass explicitly for other zones.
 */

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../../.env');

function loadEnv() {
  const raw = fs.readFileSync(envPath, 'utf8');
  const vars = {};
  for (const line of raw.split('\n')) {
    const match = line.match(/^([^#=\s]+)\s*=\s*(.*)$/);
    if (match) vars[match[1]] = match[2].trim();
  }
  return vars;
}

// --- Parse args ---
const args = process.argv.slice(2);
const slidesDir = args[0];
if (!slidesDir) {
  console.error('Usage: node push-carousel.mjs <slides-dir> [--caption "text"] [--platforms ig,linkedin] [--schedule "YYYY-MM-DDTHH:MM" +03:00]');
  process.exit(1);
}

let caption = '';
let platformsArg = 'ig,linkedin';
let scheduleStr = null;
let tzOffset = '+03:00';
for (let i = 1; i < args.length; i++) {
  if (args[i] === '--caption') caption = args[++i] ?? '';
  if (args[i] === '--platforms') platformsArg = args[++i] ?? 'ig,linkedin';
  if (args[i] === '--schedule') {
    scheduleStr = args[++i] ?? null;
    if (args[i + 1] && args[i + 1].match(/^[+-]\d{2}:\d{2}$/)) tzOffset = args[++i];
  }
}
const platformKeys = platformsArg.split(',').map(s => s.trim().toLowerCase());
const scheduledFor = scheduleStr ? new Date(`${scheduleStr}:00${tzOffset}`).toISOString() : null;

// --- Load env ---
const env = loadEnv();
const TOKEN = env.ZERNIO_API_KEY;
const PROFILE_ID = env.ZERNIO_PROFILE_ID;

// Map from shorthand → { accountId, platform }
const ACCOUNT_MAP = {
  ig:        { accountId: env.ZERNIO_INSTAGRAM_ACCOUNT_ID, platform: 'instagram' },
  instagram: { accountId: env.ZERNIO_INSTAGRAM_ACCOUNT_ID, platform: 'instagram' },
  linkedin:  { accountId: env.ZERNIO_LINKEDIN_ACCOUNT_ID,  platform: 'linkedin'  },
  tiktok:    { accountId: env.ZERNIO_TIKTOK_ACCOUNT_ID,    platform: 'tiktok'    },
  youtube:   { accountId: env.ZERNIO_YOUTUBE_ACCOUNT_ID,   platform: 'youtube'   },
};

if (!TOKEN) { console.error('Missing ZERNIO_API_KEY in .env'); process.exit(1); }
if (!PROFILE_ID) { console.error('Missing ZERNIO_PROFILE_ID in .env'); process.exit(1); }

const platforms = platformKeys.map(k => ACCOUNT_MAP[k]).filter(Boolean);
if (platforms.length === 0) {
  console.error('No accounts found for platforms:', platformKeys.join(', '));
  process.exit(1);
}

// --- Find slide PNGs ---
const slideFiles = fs.readdirSync(slidesDir)
  .filter(f => f.match(/^slide-\d+\.png$/i))
  .sort()
  .map(f => path.resolve(slidesDir, f));

if (slideFiles.length === 0) {
  console.error(`No slide-XX.png files found in ${slidesDir}`);
  process.exit(1);
}
console.log(`Found ${slideFiles.length} slides in ${slidesDir}`);

const BASE = 'https://zernio.com/api/v1';
const authHeaders = { Authorization: `Bearer ${TOKEN}` };

// --- Upload media, collect URLs ---
async function uploadMedia(filePath) {
  const filename = path.basename(filePath);
  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: 'image/png' });

  const form = new FormData();
  form.append('files', blob, filename);
  form.append('profileId', PROFILE_ID);

  const res = await fetch(`${BASE}/media`, {
    method: 'POST',
    headers: authHeaders,
    body: form,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Media upload failed for ${filename}: ${res.status} ${err}`);
  }

  const data = await res.json();
  const url = data.files?.[0]?.url;
  if (!url) throw new Error(`No URL returned for ${filename}: ${JSON.stringify(data)}`);
  return url;
}

console.log('\nUploading slides...');
const mediaUrls = [];
for (let i = 0; i < slideFiles.length; i++) {
  const url = await uploadMedia(slideFiles[i]);
  mediaUrls.push(url);
  console.log(`  [${i + 1}/${slideFiles.length}] ${path.basename(slideFiles[i])} → uploaded`);
}

// --- Create post ---
const postBody = {
  profileId: PROFILE_ID,
  content: caption,
  mediaItems: mediaUrls.map(url => ({ url, type: 'image' })),
  platforms: platforms.map(p => ({
    accountId: p.accountId,
    platform: p.platform,
    ...(scheduledFor ? { scheduledFor } : {}),
  })),
  ...(scheduledFor ? { scheduledFor } : {}),
};

const label = scheduledFor ? `Scheduling post for ${scheduledFor}...` : 'Saving draft to Zernio...';
console.log('\n' + label);

const postRes = await fetch(`${BASE}/posts`, {
  method: 'POST',
  headers: { ...authHeaders, 'Content-Type': 'application/json' },
  body: JSON.stringify(postBody),
});

if (!postRes.ok) {
  const err = await postRes.text();
  throw new Error(`Post creation failed: ${postRes.status} ${err}`);
}

const post = await postRes.json();
const postId = post.post?._id;

if (scheduledFor) {
  console.log(`\nScheduled — Post ID: ${postId}`);
  console.log(`Platforms: ${platforms.map(p => p.platform).join(', ')} | Slides: ${mediaUrls.length} | Time: ${scheduledFor}`);
} else {
  console.log(`\nDraft saved — Post ID: ${postId}`);
  console.log(`Platforms: ${platforms.map(p => p.platform).join(', ')} | Slides: ${mediaUrls.length}`);
  console.log('Open Zernio to review and schedule.');
}
