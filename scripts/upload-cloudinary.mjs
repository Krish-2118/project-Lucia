// Uploads the images listed in public/cloudinary-metadata/ to Cloudinary under their publicId, then writes each
// secure URL back into the metadata ("cloudinaryUrl", "uploaded": true) in every JSON file that lists it.
// Credentials: put CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name> in .env.local (git-ignored). Never printed.
// Only the images the site loads from that account (cloudFor in src/lib/cdn.ts) are sent; the rest are skipped.
// Usage:  node scripts/upload-cloudinary.mjs            site images only (skips the raw originals in intro/raw)
//         node scripts/upload-cloudinary.mjs --all      everything, raw originals included
//         node scripts/upload-cloudinary.mjs --dry      list what would be uploaded, send nothing
// Already-uploaded entries are skipped, so a failed run can simply be re-run.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudFor } from '../src/lib/cdn.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const metaDir = path.join(root, 'public', 'cloudinary-metadata');
const all = process.argv.includes('--all'), dry = process.argv.includes('--dry');

if (!dry) {
  try { process.loadEnvFile(path.join(root, '.env.local')); } catch { /* fall through to the check below */ }
}
const creds = (() => {
  if (dry) return null;
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(process.env.CLOUDINARY_URL ?? '');
  if (!m) { console.error('Missing or malformed CLOUDINARY_URL in .env.local (cloudinary://<api_key>:<api_secret>@<cloud_name>).'); process.exit(1); }
  return { key: m[1], secret: m[2], cloud: m[3] };
})();

// every metadata file, and the assets each one lists
const files = fs.readdirSync(metaDir, { recursive: true }).filter((f) => f.endsWith('.json')).map((f) => path.join(metaDir, f));
const docs = files.map((file) => ({ file, json: JSON.parse(fs.readFileSync(file, 'utf8')) }));
const assets = new Map(); // publicId -> asset (from index.json or any file)
for (const { json } of docs) for (const a of json.assets ?? []) if (!assets.has(a.publicId)) assets.set(a.publicId, a);

const pending = [...assets.values()].filter((a) => !a.uploaded && (all || !a.publicId.startsWith('intro/raw')));
// The site loads each image from one account (cloudFor in src/lib/cdn.ts). Uploaded to another, it would be marked done and still not show.
const todo = creds ? pending.filter((a) => cloudFor(a.publicId) === creds.cloud) : pending;
const mb = (n) => (n / 1e6).toFixed(1) + ' MB';
const size = todo.reduce((s, a) => s + fs.statSync(path.join(root, a.originalPath)).size, 0);
console.log(`${todo.length} to upload (${mb(size)})${all ? '' : ', raw originals skipped'}${dry ? ' [dry run]' : ''}`);
if (todo.length < pending.length) console.log(`${pending.length - todo.length} skipped: the site loads them from another Cloudinary account than ${creds.cloud} (src/lib/cdn.ts)`);
if (dry) { for (const a of todo) console.log(`  ${a.publicId}  -> ${cloudFor(a.publicId)}`); process.exit(0); }

// Signed upload: sha1 of the sorted params plus the secret (https://cloudinary.com/documentation/authentication_signatures).
async function upload(a) {
  const params = { overwrite: 'true', public_id: a.publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.append(k, v);
  form.append('api_key', creds.key);
  form.append('signature', crypto.createHash('sha1').update(toSign + creds.secret).digest('hex'));
  form.append('file', new Blob([fs.readFileSync(path.join(root, a.originalPath))]), a.filename);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${creds.cloud}/image/upload`, { method: 'POST', body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body.error?.message ?? `HTTP ${res.status}`).replaceAll(creds.key, '<api_key>')); // Cloudinary echoes the key
  return body.secure_url;
}

let done = 0, failed = 0;
const queue = [...todo];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let a; (a = queue.shift()); ) {
    try {
      const url = await upload(a);
      for (const { json } of docs) for (const x of json.assets ?? []) if (x.publicId === a.publicId) Object.assign(x, { cloudinaryUrl: url, uploaded: true });
      console.log(`  ok   ${a.publicId}`); done++;
    } catch (e) {
      console.log(`  FAIL ${a.publicId}: ${e.message}`); failed++;
    }
  }
}));
// save after the run, so a crash mid-way leaves the files as they were and the run can be repeated
for (const { file, json } of docs) fs.writeFileSync(file, JSON.stringify(json, null, 2) + '\n');
console.log(`${done} uploaded, ${failed} failed. Cloud name: ${creds.cloud}`);
process.exit(failed ? 1 : 0);
