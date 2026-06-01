/**
 * Run once to find your Zernio profile ID and account IDs.
 * Usage: node scripts/zernio/list-accounts.mjs
 *
 * Copy the IDs into .env:
 *   ZERNIO_PROFILE_ID=
 *   ZERNIO_INSTAGRAM_ACCOUNT_ID=
 *   ZERNIO_LINKEDIN_ACCOUNT_ID=
 *   ZERNIO_TIKTOK_ACCOUNT_ID=
 */

// SSL cert verification fails on this machine for external APIs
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

const env = loadEnv();
const TOKEN = env.ZERNIO_API_KEY;
const BASE = 'https://zernio.com/api/v1';

if (!TOKEN) {
  console.error('Missing ZERNIO_API_KEY in .env');
  process.exit(1);
}

const headers = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };

async function get(endpoint) {
  const res = await fetch(`${BASE}${endpoint}`, { headers });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

const profiles = await get('/profiles');
console.log('\n=== PROFILES ===');
for (const p of (profiles.profiles ?? profiles.data ?? [profiles])) {
  console.log(`  ID: ${p._id ?? p.id}  Name: ${p.name}`);
}

const accounts = await get('/accounts');
const accountList = accounts.accounts ?? accounts.data ?? [];
console.log('\n=== ACCOUNTS ===');
if (accountList.length === 0) {
  console.log('  (none) — Connect your Instagram, TikTok and LinkedIn accounts in the Zernio dashboard first.');
} else {
  for (const a of accountList) {
    console.log(`  ID: ${a._id ?? a.id}  Platform: ${a.platform}  Username: ${a.username ?? a.name}`);
  }
}

console.log('\nCopy the IDs above into your .env file.');
