import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('Error: GEMINI_API_KEY environment variable is required.');
  process.exit(1);
}

if (!ffmpegPath) {
  console.error('Error: ffmpeg-static binary not found.');
  process.exit(1);
}

const RAW_DIR =
  process.env.ART_RAW_DIR || path.join(process.cwd(), '.art-scratch', 'art_raw');
const OUT_ROOT = path.join(process.cwd(), 'public', 'assets', 'art');

const ITEM_STYLE =
  'A clean 2x2 grid of 4 square game item icons on a pure solid pitch-black (#000000) background, no grid lines, no borders, no text, no labels, no letters, no numbers, no watermarks. 2009 dark-noir crime RPG realistic illustrated style with dramatic crimson and cold steel rim lighting, centered with generous black margin inside each quadrant.';

const BADGE_STYLE =
  'A clean 2x2 grid of 4 circular metallic mafia syndicate achievement medals on a pure solid pitch-black (#000000) background, no grid lines, no borders, no text, no letters, no numbers, no watermarks. 2009 dark-noir crime RPG style, polished dark gunmetal, crimson enamel, and antique gold, centered with generous black margin inside each quadrant.';

const SHEETS = [
  {
    name: 'eq_w1',
    prompt: `${ITEM_STYLE}
Top-left quadrant: heavy scarred steel brass knuckles.
Top-right quadrant: classic stiletto switchblade knife with dark pearl handle.
Bottom-left quadrant: lit glass bottle Molotov cocktail with fiery orange cloth wick.
Bottom-right quadrant: snub-nose .38 revolver with dark wood grip.`,
    slices: [
      { quad: 'TL', out: 'equipment/brass_knuckles.png' },
      { quad: 'TR', out: 'equipment/switchblade.png' },
      { quad: 'BL', out: 'equipment/molotov.png' },
      { quad: 'BR', out: 'equipment/revolver_38.png' },
    ],
  },
  {
    name: 'eq_w2',
    prompt: `${ITEM_STYLE}
Top-left quadrant: sawed-off double-barrel shotgun with dark walnut stock.
Top-right quadrant: weathered AK-47 assault rifle with wood furniture and curved magazine.
Bottom-left quadrant: black tactical PSG-1 precision sniper rifle with long scope.
Bottom-right quadrant: military RPG-7 rocket launcher with loaded warhead.`,
    slices: [
      { quad: 'TL', out: 'equipment/sawed_off.png' },
      { quad: 'TR', out: 'equipment/ak47.png' },
      { quad: 'BL', out: 'equipment/hk_psg1.png' },
      { quad: 'BR', out: 'equipment/rpg_launcher.png' },
    ],
  },
  {
    name: 'eq_p2',
    prompt: `${ITEM_STYLE}
Top-left quadrant: matte black SWAT ballistic tactical helmet with dark visor.
Top-right quadrant: imposing noir mobster bodyguard in black tailored suit, dark sunglasses, earpiece, stern expression.
Bottom-left quadrant: heavy black polycarbonate tactical riot body armor vest and shoulder plates.
Bottom-right quadrant: heavy armored juggernaut blast suit with reinforced ballistic collar and visor.`,
    slices: [
      { quad: 'TL', out: 'equipment/tactical_helmet.png' },
      { quad: 'TR', out: 'equipment/bodyguard.png' },
      { quad: 'BL', out: 'equipment/riot_armor.png' },
      { quad: 'BR', out: 'equipment/bunker_suit.png' },
    ],
  },
  {
    name: 'eq_v1',
    prompt: `${ITEM_STYLE}
Top-left quadrant: dark charcoal 1990s matte getaway sedan three-quarter view, headlights glowing dimly.
Top-right quadrant: sleek black stealth sport motorcycle with subtle crimson accents.
Bottom-left quadrant: classic glossy black executive mafia town car sedan.
Bottom-right quadrant: heavy matte black armored tactical SUV with tinted windows.`,
    slices: [
      { quad: 'TL', out: 'equipment/getaway_sedan.png' },
      { quad: 'TR', out: 'equipment/sport_bike.png' },
      { quad: 'BL', out: 'equipment/town_car.png' },
      { quad: 'BR', out: 'equipment/armored_suv.png' },
    ],
  },
  {
    name: 'eq_v2',
    prompt: `${ITEM_STYLE}
Top-left quadrant: long glossy black bulletproof stretch limousine with dark tinted windows.
Top-right quadrant: sleek dark matte armored tactical speedboat cutting through dark shadow.
Bottom-left quadrant: matte black angular stealth attack helicopter.
Bottom-right quadrant: sleek dark gunmetal private executive syndicate jet.`,
    slices: [
      { quad: 'TL', out: 'equipment/bulletproof_limo.png' },
      { quad: 'TR', out: 'equipment/attack_boat.png' },
      { quad: 'BL', out: 'equipment/stealth_chopper.png' },
      { quad: 'BR', out: 'equipment/armored_jet.png' },
    ],
  },
  {
    name: 'loot_2',
    prompt: `${ITEM_STYLE}
Top-left quadrant: rolled dark cyan architectural bank vault blueprints with subtle gold compass and red markings.
Top-right quadrant: ornate platinum mafia signet ring set with a glowing deep-blue sapphire.
Bottom-left quadrant: large faceted rare black diamond gleaming with subtle crimson and silver reflections.
Bottom-right quadrant: engraved 24k solid gold Desert Eagle heavy pistol.`,
    slices: [
      { quad: 'TL', out: 'loot/blueprints.png' },
      { quad: 'TR', out: 'loot/sapphire_ring.png' },
      { quad: 'BL', out: 'loot/black_diamond.png' },
      { quad: 'BR', out: 'loot/gold_deagle.png' },
    ],
  },
  {
    name: 'badge_1',
    prompt: `${BADGE_STYLE}
Top-left quadrant: gunmetal and crimson circular medal featuring a fedora silhouette and brass star.
Top-right quadrant: antique gold and crimson circular medal featuring a chess king piece over a city skyline.
Bottom-left quadrant: ornate gold and ruby circular syndicate crown medal with laurel wreath.
Bottom-right quadrant: dark steel and crimson circular medal with crossed smoking pistols.`,
    slices: [
      { quad: 'TL', out: 'badges/rookie.png' },
      { quad: 'TR', out: 'badges/mastermind.png' },
      { quad: 'BL', out: 'badges/big_boss.png' },
      { quad: 'BR', out: 'badges/wise_guy.png' },
    ],
  },
  {
    name: 'badge_2',
    prompt: `${BADGE_STYLE}
Top-left quadrant: crimson and obsidian circular medal featuring a glowing sniper crosshair reticle.
Top-right quadrant: weathered silver and crimson circular medal featuring a stoic skull with a fedora.
Bottom-left quadrant: completely empty pure solid pitch-black (#000000) square with nothing in it.
Bottom-right quadrant: completely empty pure solid pitch-black (#000000) square with nothing in it.`,
    slices: [
      { quad: 'TL', out: 'badges/hitman.png' },
      { quad: 'TR', out: 'badges/fall_guy.png' },
    ],
  },
];

const MODELS = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image'];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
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

function findExistingRaw(sheetName) {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const p = path.join(RAW_DIR, `${sheetName}.${ext}`);
    if (fs.existsSync(p) && fs.statSync(p).size > 0) {
      return p;
    }
  }
  return null;
}

async function callModel(model, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE'] },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`HTTP ${res.status} from ${model}: ${errText.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const imgPart = parts.find((p) => p.inlineData?.data)?.inlineData;
  if (!imgPart?.data) {
    throw new Error(`No inlineData image returned by ${model}`);
  }
  return imgPart;
}

async function generateSheetImage(sheet, force) {
  if (!force) {
    const existing = findExistingRaw(sheet.name);
    if (existing) {
      console.log(`[skip] Using existing raw sheet for ${sheet.name}: ${existing}`);
      return existing;
    }
  }

  let lastErr;
  for (const model of MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[gen] Requesting ${sheet.name} via ${model} (attempt ${attempt})...`);
        const imgPart = await callModel(model, sheet.prompt);
        const mime = imgPart.mimeType || 'image/png';
        const ext = mime.includes('jpeg') || mime.includes('jpg')
          ? 'jpg'
          : mime.includes('webp')
            ? 'webp'
            : 'png';
        ensureDir(RAW_DIR);
        const rawPath = path.join(RAW_DIR, `${sheet.name}.${ext}`);
        fs.writeFileSync(rawPath, Buffer.from(imgPart.data, 'base64'));
        console.log(`[ok] Saved raw sheet ${sheet.name} (${fs.statSync(rawPath).size} bytes)`);
        return rawPath;
      } catch (err) {
        lastErr = err;
        console.warn(`[warn] ${err.message}`);
        const status = err.status;
        if (status === 401 || status === 403) {
          throw err;
        }
        if (attempt === 1 && (status === 429 || status === 503 || !status)) {
          await sleep(3000);
          continue;
        }
        break;
      }
    }
  }
  throw lastErr;
}

function sliceSheet(rawPath, sheet) {
  const results = [];
  for (const s of sheet.slices) {
    const outPath = path.join(OUT_ROOT, s.out);
    ensureDir(path.dirname(outPath));
    const vf = quadFilter(s.quad, 0.04, 256, 256);
    execFileSync(
      ffmpegPath,
      ['-y', '-i', rawPath, '-vf', vf, '-frames:v', '1', outPath],
      { stdio: 'pipe' }
    );
    const size = fs.statSync(outPath).size;
    if (size <= 1024) {
      throw new Error(`Sliced file unexpectedly small (${size} bytes): ${outPath}`);
    }
    results.push({ file: s.out, size });
  }
  return results;
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const onlySheets = args.filter((a) => !a.startsWith('--'));
  const targetSheets =
    onlySheets.length > 0
      ? SHEETS.filter((s) => onlySheets.includes(s.name))
      : SHEETS;

  if (targetSheets.length === 0) {
    console.error('No matching sheet names found.');
    process.exit(1);
  }

  const allResults = [];
  for (let i = 0; i < targetSheets.length; i++) {
    const sheet = targetSheets[i];
    const rawPath = await generateSheetImage(sheet, force);
    const sliced = sliceSheet(rawPath, sheet);
    allResults.push(...sliced);
    if (i < targetSheets.length - 1) {
      await sleep(500);
    }
  }

  console.log(`\nGenerated & sliced ${allResults.length} noir PNG assets:`);
  console.table(allResults);
}

main().catch((err) => {
  console.error('\nGeneration failed:', err.message);
  process.exit(1);
});
