import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

const ARTIFACT_DIR =
  process.env.ART_SOURCE_DIR || path.join(process.cwd(), '.art-scratch');
const OUT_ROOT = path.join(process.cwd(), 'public', 'assets', 'art');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function runCrop(srcFile, outRel, filter) {
  const srcPath = path.join(ARTIFACT_DIR, srcFile);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing source art file: ${srcPath}`);
  }
  const outPath = path.join(OUT_ROOT, outRel);
  ensureDir(path.dirname(outPath));
  execFileSync(
    ffmpegPath,
    ['-y', '-i', srcPath, '-vf', filter, '-frames:v', '1', outPath],
    { stdio: 'pipe' }
  );
  const size = fs.statSync(outPath).size;
  if (size <= 0) throw new Error(`Empty output: ${outPath}`);
  return { file: outRel, size };
}

function quadFilter(quad, insetFrac, width, height) {
  const f = insetFrac;
  const keep = 0.5 - 2 * f;
  const xExpr =
    quad === 'TL' || quad === 'BL'
      ? `iw*${f.toFixed(4)}`
      : `iw*${(0.5 + f).toFixed(4)}`;
  const yExpr =
    quad === 'TL' || quad === 'TR'
      ? `ih*${f.toFixed(4)}`
      : `ih*${(0.5 + f).toFixed(4)}`;
  return `crop=iw*${keep.toFixed(4)}:ih*${keep.toFixed(4)}:${xExpr}:${yExpr},scale=${width}:${height}:flags=lanczos`;
}

function main() {
  if (!ffmpegPath) throw new Error('ffmpeg-static not found');

  const jobs = [
    // Class Portraits (1:1 -> 256x256)
    { src: 'class_tycoon_1796222238816.jpg', out: 'classes/tycoon.png', vf: 'scale=256:256:flags=lanczos' },
    { src: 'class_muscle_1796222236772.jpg', out: 'classes/muscle.png', vf: 'scale=256:256:flags=lanczos' },
    { src: 'class_operative_1796222240578.jpg', out: 'classes/operative.png', vf: 'scale=256:256:flags=lanczos' },

    // Real Estate (16:9 2x2 -> 320x180, 3% inset)
    { src: 're_1_1796222246198.jpg', out: 'realestate/street_stand.png', vf: quadFilter('TL', 0.03, 320, 180) },
    { src: 're_1_1796222246198.jpg', out: 'realestate/corner_store.png', vf: quadFilter('TR', 0.03, 320, 180) },
    { src: 're_1_1796222246198.jpg', out: 'realestate/pawn_shop.png', vf: quadFilter('BL', 0.03, 320, 180) },
    { src: 're_1_1796222246198.jpg', out: 'realestate/laundromat.png', vf: quadFilter('BR', 0.03, 320, 180) },

    { src: 're_2_1796222278269.jpg', out: 'realestate/restaurant.png', vf: quadFilter('TL', 0.03, 320, 180) },
    { src: 're_2_1796222278269.jpg', out: 'realestate/night_club.png', vf: quadFilter('TR', 0.03, 320, 180) },
    { src: 're_2_1796222278269.jpg', out: 'realestate/condo_complex.png', vf: quadFilter('BL', 0.03, 320, 180) },
    { src: 're_2_1796222278269.jpg', out: 'realestate/shopping_mall.png', vf: quadFilter('BR', 0.03, 320, 180) },

    { src: 're_3_1796222435762.jpg', out: 'realestate/luxury_hotel.png', vf: quadFilter('TL', 0.03, 320, 180) },
    { src: 're_3_1796222435762.jpg', out: 'realestate/office_tower.png', vf: quadFilter('TR', 0.03, 320, 180) },
    { src: 're_3_1796222435762.jpg', out: 'realestate/casino_resort.png', vf: quadFilter('BL', 0.03, 320, 180) },
    { src: 're_3_1796222435762.jpg', out: 'realestate/horse_track.png', vf: quadFilter('BR', 0.03, 320, 180) },

    { src: 're_4_1796222280314.jpg', out: 'realestate/oil_refinery.png', vf: quadFilter('TL', 0.03, 320, 180) },
    { src: 're_4_1796222280314.jpg', out: 'realestate/basketball_team.png', vf: quadFilter('TR', 0.03, 320, 180) },

    // Equipment (1:1 2x2 -> 256x256, 4% inset to remove divider seams)
    { src: 'eq_p1_1796222280739.jpg', out: 'equipment/leather_jacket.png', vf: quadFilter('TL', 0.04, 256, 256) },
    { src: 'eq_p1_1796222280739.jpg', out: 'equipment/guard_dog.png', vf: quadFilter('TR', 0.04, 256, 256) },
    { src: 'eq_p1_1796222280739.jpg', out: 'equipment/stab_vest.png', vf: quadFilter('BL', 0.04, 256, 256) },
    { src: 'eq_p1_1796222280739.jpg', out: 'equipment/kevlar_vest.png', vf: quadFilter('BR', 0.04, 256, 256) },

    { src: 'eq_w3_clean_1796222298163.jpg', out: 'equipment/cheytac_sniper.png', vf: quadFilter('TL', 0.04, 256, 256) },
    { src: 'eq_w3_clean_1796222298163.jpg', out: 'equipment/vulcan_minigun.png', vf: quadFilter('TR', 0.04, 256, 256) },

    // Loot (1:1 2x2 -> 256x256, 4% inset)
    { src: 'loot_1_1796222286507.jpg', out: 'loot/silver_chips.png', vf: quadFilter('TL', 0.04, 256, 256) },
    { src: 'loot_1_1796222286507.jpg', out: 'loot/stolen_watch.png', vf: quadFilter('TR', 0.04, 256, 256) },
    { src: 'loot_1_1796222286507.jpg', out: 'loot/encrypted_ledger.png', vf: quadFilter('BL', 0.04, 256, 256) },
    { src: 'loot_1_1796222286507.jpg', out: 'loot/gold_bullion.png', vf: quadFilter('BR', 0.04, 256, 256) },
  ];

  const results = jobs.map((j) => runCrop(j.src, j.out, j.vf));
  console.log(`\nSliced & optimized ${results.length} noir PNG assets:`);
  console.table(results);
}

main();
