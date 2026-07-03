#!/usr/bin/env node
/**
 * FREE transcoding path: FFmpeg → poster (AVIF) + 720p MP4 + HLS, then optional upload + PATCH.
 *
 * Usage:
 *   node scripts/transcode-local.mjs <input.mp4> <session-id>
 *   node scripts/transcode-local.mjs <input.mp4> <session-id> --api http://localhost:8787 --owner demo-key-a
 *
 * Requires ffmpeg on PATH. With --api, uploads via POST /media/upload and PATCHes the session.
 * Production replaces this with: R2 event → Cloudflare Queue → FFmpeg in a Container.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const apiIdx = args.indexOf('--api');
const ownerIdx = args.indexOf('--owner');
const apiBase = apiIdx >= 0 ? args[apiIdx + 1] : null;
const ownerKey = ownerIdx >= 0 ? args[ownerIdx + 1] : 'demo-key-a';
const positional = args.filter((a, i) => {
  if (a.startsWith('--')) return false;
  if (apiIdx >= 0 && i === apiIdx + 1) return false;
  if (ownerIdx >= 0 && i === ownerIdx + 1) return false;
  return true;
});

const [input, sessionId] = positional;
if (!input || !sessionId) {
  console.error('usage: transcode-local.mjs <input.mp4> <session-id> [--api URL] [--owner key]');
  process.exit(2);
}

const out = `out/${sessionId}`;
mkdirSync(out, { recursive: true });

execFileSync('ffmpeg', ['-y', '-ss', '1', '-i', input, '-frames:v', '1', `${out}/poster.avif`], {
  stdio: 'inherit',
});

execFileSync(
  'ffmpeg',
  [
    '-y',
    '-i',
    input,
    '-vf',
    'scale=-2:720',
    '-c:v',
    'h264',
    '-b:v',
    '2500k',
    '-c:a',
    'aac',
    '-movflags',
    '+faststart',
    `${out}/720p.mp4`,
  ],
  { stdio: 'inherit' },
);

execFileSync(
  'ffmpeg',
  [
    '-y',
    '-i',
    input,
    '-vf',
    'scale=-2:720',
    '-c:v',
    'h264',
    '-b:v',
    '2500k',
    '-c:a',
    'aac',
    '-hls_time',
    '6',
    '-hls_playlist_type',
    'vod',
    `${out}/index.m3u8`,
  ],
  { stdio: 'inherit' },
);

console.log(`\nDone → ${out}/poster.avif + ${out}/720p.mp4 + ${out}/index.m3u8`);

async function uploadFile(api, filePath, mime) {
  const bytes = readFileSync(filePath);
  const res = await fetch(`${api}/media/upload`, {
    method: 'POST',
    headers: { 'content-type': mime, 'x-oche-owner': ownerKey },
    body: bytes,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Upload failed (${res.status}): ${body}`);
  }
  return res.json();
}

if (apiBase) {
  try {
    const poster = await uploadFile(apiBase, `${out}/poster.avif`, 'image/avif');
    const video = await uploadFile(apiBase, `${out}/720p.mp4`, 'video/mp4');
    let hlsKey;
    try {
      const hls = await uploadFile(apiBase, `${out}/index.m3u8`, 'application/vnd.apple.mpegurl');
      hlsKey = hls.key;
    } catch {
      console.warn('HLS playlist upload skipped (optional).');
    }

    const patch = await fetch(`${apiBase}/sessions/${sessionId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-oche-owner': ownerKey },
      body: JSON.stringify({
        videoPoster: poster.key,
        videoUrl: video.key,
        ...(hlsKey ? { hlsUrl: hlsKey } : {}),
      }),
    });
    if (!patch.ok) {
      const body = await patch.text();
      throw new Error(`PATCH failed (${patch.status}): ${body}`);
    }
    console.log(`\nAttached media to session ${sessionId} via ${apiBase}`);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
} else {
  console.log(
    'Next: re-run with --api http://localhost:8787 to upload + PATCH, or wrangler r2 object put manually.',
  );
}
