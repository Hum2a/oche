#!/usr/bin/env node
/**
 * Rasterise apps/web/public/icon.svg into PNG + ICO assets for favicons and PWA.
 * Run: node scripts/generate-icons.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'apps/web/public');
const iconSvg = readFileSync(path.join(publicDir, 'icon.svg'));

const sharp = (await import('sharp')).default;

const pngTargets = [
  { file: 'favicon-32.png', size: 32 },
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];

for (const { file, size } of pngTargets) {
  await sharp(iconSvg).resize(size, size).png().toFile(path.join(publicDir, file));
  console.log(`wrote ${file}`);
}

const favicon32 = await sharp(iconSvg).resize(32, 32).png().toBuffer();
try {
  const toIco = (await import('to-ico')).default;
  writeFileSync(path.join(publicDir, 'favicon.ico'), await toIco([favicon32]));
  console.log('wrote favicon.ico');
} catch {
  writeFileSync(path.join(publicDir, 'favicon.ico'), favicon32);
  console.warn('to-ico unavailable — wrote 32px PNG as favicon.ico fallback');
}
