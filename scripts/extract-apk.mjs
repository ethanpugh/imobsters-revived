import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import AdmZip from 'adm-zip';
import ffmpegPath from 'ffmpeg-static';

const ROOT = process.cwd();
const APK_PATH = path.join(ROOT, 'iMobsters.apk');
const OUT_BG = path.join(ROOT, 'public', 'assets', 'bg');
const OUT_ICONS = path.join(ROOT, 'public', 'assets', 'icons');
const OUT_AUDIO = path.join(ROOT, 'public', 'assets', 'audio');
const OUT_VIDEO = path.join(ROOT, 'public', 'assets', 'video');

const BACKGROUNDS = [
  'default_bg.png',
  'bg_landing.jpg',
  'bg_default.jpg',
  'bg_attack.jpg',
  'bg_investment.jpg',
  'bg_bank.jpg',
  'bg_group.jpg',
  'bg_equipment.jpg',
  'bg_favor.jpg',
  'bg_hospital.jpg',
  'bg_plain.jpg',
  'bg_missions.jpg',
];

const ICONS = [
  'attack.png',
  'attack_selected.png',
  'attack_w.png',
  'equipment.png',
  'equipment_selected.png',
  'equipment_w.png',
  'home.png',
  'home_selected.png',
  'home_w.png',
  'missions.png',
  'missions_selected.png',
  'missions_w.png',
  'recruit.png',
  'recruit_selected.png',
  'recruit_w.png',
  'buildings.png',
  'icon.png',
  'icon_12.png',
];

const AUDIO_NAMES = [
  'cashregisterclose1',
  'cashregisteropen1',
  'gunfire1',
  'gunfire2',
  'gunfire3',
  'music1',
  'music2',
  'music3',
  'policesiren1',
  'tap',
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function main() {
  if (!fs.existsSync(APK_PATH)) {
    throw new Error(`APK not found at ${APK_PATH}`);
  }
  if (!ffmpegPath) {
    throw new Error('ffmpeg-static binary path could not be resolved');
  }

  ensureDir(OUT_BG);
  ensureDir(OUT_ICONS);
  ensureDir(OUT_AUDIO);
  ensureDir(OUT_VIDEO);

  const zip = new AdmZip(APK_PATH);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'imobsters-apk-'));
  const results = [];

  try {
    // 1. Extract 12 Backgrounds
    for (const file of BACKGROUNDS) {
      const entry = zip.getEntry(`res/drawable/${file}`);
      if (!entry) throw new Error(`Missing APK entry: res/drawable/${file}`);
      const outPath = path.join(OUT_BG, file);
      fs.writeFileSync(outPath, entry.getData());
      results.push({ category: 'bg', name: file, size: fs.statSync(outPath).size });
    }

    // 2. Extract 18 Drawable Icons + xxhdpi PWA icon
    for (const file of ICONS) {
      const entry = zip.getEntry(`res/drawable/${file}`);
      if (!entry) throw new Error(`Missing APK entry: res/drawable/${file}`);
      const outPath = path.join(OUT_ICONS, file);
      fs.writeFileSync(outPath, entry.getData());
      results.push({ category: 'icon', name: file, size: fs.statSync(outPath).size });
    }

    const xxhdpiEntry = zip.getEntry('res/drawable-xxhdpi/icon.png');
    if (!xxhdpiEntry) throw new Error('Missing APK entry: res/drawable-xxhdpi/icon.png');
    const xxhdpiOut = path.join(OUT_ICONS, 'icon_xxhdpi.png');
    fs.writeFileSync(xxhdpiOut, xxhdpiEntry.getData());
    results.push({ category: 'icon', name: 'icon_xxhdpi.png', size: fs.statSync(xxhdpiOut).size });

    // 3. Transcode 10 .3gp audio files -> .mp3
    for (const name of AUDIO_NAMES) {
      const entry = zip.getEntry(`res/raw/${name}.3gp`);
      if (!entry) throw new Error(`Missing APK entry: res/raw/${name}.3gp`);
      const tempIn = path.join(tmpDir, `${name}.3gp`);
      const outPath = path.join(OUT_AUDIO, `${name}.mp3`);
      fs.writeFileSync(tempIn, entry.getData());
      execFileSync(
        ffmpegPath,
        ['-y', '-i', tempIn, '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', outPath],
        { stdio: 'pipe' }
      );
      results.push({ category: 'audio', name: `${name}.mp3`, size: fs.statSync(outPath).size });
    }

    // 4. Transcode mafia1.mov -> mafia1.mp4
    const videoEntry = zip.getEntry('res/raw/mafia1.mov');
    if (!videoEntry) throw new Error('Missing APK entry: res/raw/mafia1.mov');
    const tempVideoIn = path.join(tmpDir, 'mafia1.mov');
    const videoOut = path.join(OUT_VIDEO, 'mafia1.mp4');
    fs.writeFileSync(tempVideoIn, videoEntry.getData());
    execFileSync(
      ffmpegPath,
      [
        '-y',
        '-i',
        tempVideoIn,
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-movflags',
        '+faststart',
        videoOut,
      ],
      { stdio: 'pipe' }
    );
    results.push({ category: 'video', name: 'mafia1.mp4', size: fs.statSync(videoOut).size });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Verify all files > 0 bytes
  for (const item of results) {
    if (item.size <= 0) {
      throw new Error(`Extracted file is empty: ${item.category}/${item.name}`);
    }
  }

  console.log(`\nExtracted and verified ${results.length} assets from iMobsters.apk:`);
  console.table(results);
}

main();
