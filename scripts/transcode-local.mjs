#!/usr/bin/env node
/**
 * FREE transcoding path: run FFmpeg locally to produce a poster (AVIF) + one 720p HLS
 * rendition for each input video, then upload to R2 and set video_poster / hls_url.
 * Requires ffmpeg on PATH. Usage: node scripts/transcode-local.mjs <input.mp4> <session-id>
 *
 * Production replaces this with: R2 event → Cloudflare Queue → FFmpeg in a Container.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const [input, sessionId] = process.argv.slice(2);
if (!input || !sessionId) {
  console.error('usage: transcode-local.mjs <input.mp4> <session-id>');
  process.exit(2);
}
const out = `out/${sessionId}`;
mkdirSync(out, { recursive: true });

// Poster frame at 1s → AVIF
execFileSync('ffmpeg', ['-y', '-ss', '1', '-i', input, '-frames:v', '1', `${out}/poster.avif`], {
  stdio: 'inherit',
});
// 720p H.264 HLS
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

console.log(`\nDone → ${out}/poster.avif + ${out}/index.m3u8`);
console.log('Next: upload to R2 (wrangler r2 object put) and PATCH the session video_poster/hls_url.');
