// Regenerates PNG/ICO icons from public/icon-de-la-fleur-au-miel.svg.
// Usage (from apps/frontend): pnpm add -D sharp && node scripts/generate-icons.mjs
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync('public/icon-de-la-fleur-au-miel.svg');
const out = (n) => `public/${n}`;
const png = (size) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer();

const targets = {
  'favicon-16x16.png': 16,
  'favicon-32x32.png': 32,
  'apple-touch-icon.png': 180,
  'android-chrome-192x192.png': 192,
  'android-chrome-512x512.png': 512,
};
for (const [name, size] of Object.entries(targets)) writeFileSync(out(name), await png(size));

// favicon.ico with embedded 16/32/48 PNGs
const sizes = [16, 32, 48];
const imgs = await Promise.all(sizes.map(png));
const header = Buffer.alloc(6);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = 6 + 16 * sizes.length;
const dir = sizes.map((s, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s, 0); e.writeUInt8(s, 1);
  e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(imgs[i].length, 8); e.writeUInt32LE(offset, 12);
  offset += imgs[i].length;
  return e;
});
writeFileSync(out('favicon.ico'), Buffer.concat([header, ...dir, ...imgs]));