import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

if (!ffmpegPath) {
  console.error('Error: ffmpeg-static binary not found.');
  process.exit(1);
}

const SIZE = 256;
const TARGET_FIT = 220; // ~86% fill inside 256x256 transparent canvas
const DIRS = ['equipment', 'loot', 'badges'].map((d) =>
  path.join(process.cwd(), 'public', 'assets', 'art', d)
);

function isBgCandidate(raw, idx) {
  const o = idx * 4;
  const r = raw[o];
  const g = raw[o + 1];
  const b = raw[o + 2];
  const a = raw[o + 3];
  return a < 16 || Math.max(r, g, b) <= 18;
}

function normalizeFile(filePath) {
  const raw = execFileSync(
    ffmpegPath,
    [
      '-v', 'error',
      '-i', filePath,
      '-vf', `scale=${SIZE}:${SIZE}:flags=lanczos`,
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-',
    ],
    { maxBuffer: 4 * 1024 * 1024 }
  );

  if (raw.length !== SIZE * SIZE * 4) {
    throw new Error(`Unexpected raw RGBA size for ${filePath}: ${raw.length}`);
  }

  // BFS flood-fill from all border pixels to remove pitch-black outer background
  const bg = new Uint8Array(SIZE * SIZE);
  const queue = new Int32Array(SIZE * SIZE);
  let head = 0;
  let tail = 0;

  const tryPush = (x, y) => {
    const idx = y * SIZE + x;
    if (bg[idx]) return;
    if (!isBgCandidate(raw, idx)) return;
    bg[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < SIZE; x++) {
    tryPush(x, 0);
    tryPush(x, SIZE - 1);
  }
  for (let y = 1; y < SIZE - 1; y++) {
    tryPush(0, y);
    tryPush(SIZE - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % SIZE;
    const y = (idx - x) / SIZE;
    if (x > 0) tryPush(x - 1, y);
    if (x < SIZE - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < SIZE - 1) tryPush(x, y + 1);
  }

  // Apply transparent alpha to bg pixels and soft 1px edge feathering on border
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const idx = y * SIZE + x;
      const o = idx * 4;
      if (bg[idx]) {
        raw[o + 3] = 0;
        continue;
      }

      const touchesBg =
        (x > 0 && bg[idx - 1]) ||
        (x < SIZE - 1 && bg[idx + 1]) ||
        (y > 0 && bg[idx - SIZE]) ||
        (y < SIZE - 1 && bg[idx + SIZE]);

      if (touchesBg) {
        const maxRGB = Math.max(raw[o], raw[o + 1], raw[o + 2]);
        if (maxRGB <= 36) {
          const feathered = Math.max(
            0,
            Math.min(255, Math.round(((maxRGB - 12) / 24) * 255))
          );
          raw[o + 3] = Math.min(raw[o + 3], feathered);
        }
      }
    }
  }

  // Tight bounding box on opaque foreground
  let minX = SIZE;
  let maxX = -1;
  let minY = SIZE;
  let maxY = -1;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const a = raw[(y * SIZE + x) * 4 + 3];
      if (a > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  if (minX >= maxX || minY >= maxY || bw < 16 || bh < 16) {
    console.warn(`[warn] Skipping ${path.basename(filePath)}: bounding box too small (${bw}x${bh})`);
    return null;
  }

  const croppedBuf = Buffer.allocUnsafe(bw * bh * 4);
  for (let row = 0; row < bh; row++) {
    const srcStart = ((minY + row) * SIZE + minX) * 4;
    const dstStart = row * bw * 4;
    raw.copy(croppedBuf, dstStart, srcStart, srcStart + bw * 4);
  }

  execFileSync(
    ffmpegPath,
    [
      '-v', 'error',
      '-y',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${bw}x${bh}`,
      '-i', 'pipe:0',
      '-vf',
      `scale=${TARGET_FIT}:${TARGET_FIT}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${SIZE}:${SIZE}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
      '-frames:v', '1',
      filePath,
    ],
    { input: croppedBuf, stdio: ['pipe', 'pipe', 'pipe'] }
  );

  return {
    file: path.relative(path.join(process.cwd(), 'public', 'assets', 'art'), filePath),
    bbox: `${bw}x${bh}`,
    offset: `(${minX},${minY})`,
  };
}

function main() {
  const results = [];
  for (const dir of DIRS) {
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.png'))
      .sort();
    for (const f of files) {
      const res = normalizeFile(path.join(dir, f));
      if (res) results.push(res);
    }
  }

  console.log(`Normalized & centered ${results.length} icon PNGs:`);
  console.table(results);
}

main();
