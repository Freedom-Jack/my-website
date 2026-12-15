/**
 * Home's folding screen uses the publishers' original artwork.
 *
 *   node tools/build-games.ts --from <folder of originals>
 *   node tools/build-games.ts --panels grand-theft-auto-vi phantom-blade-zero monster-hunter-world
 *
 * --from reads originals named by slug outside the repo. Each full cover keeps its official title.
 * --panels recuts just the named strips from the checked-in 1360 × 765 covers, leaving all other
 * files and URLs alone. Both modes use the same rectangles on the normalized covers. Review old
 * files separately after checking the new manifest. Neither mode clears the output directory.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

type Art = {
  source: string;
  cut?: [number, number, number, number]; // Original fractions before fitting to 16:9.
  paper?: true;
  focus: string;
  panel: [left: number, top: number, width: number, height: number]; // Pixels on the 1360 × 765 cover.
  panelWidth?: number;
  lift?: number;
};

type Picture = { a: string; a2: string; t: string; s: string; focus: string; source: string };

const ART: Record<string, Art> = {
  arknights: {
    source:
      "arknights.global (Yostar), its wallpaper gallery: Happy Half Year Anniversary (2020), the first cast (the Doctor, Amiya, Kal'tsit, Ch'en) under the logo, Arknights over its Chinese title",
    focus: '50% 50%',
    panel: [857, 0, 136, 765],
  },
  'wuthering-waves': {
    source:
      "Kuro Games' own Chinese channel on YouTube (@WutheringWaves.ZH.official): the picture of its launch film, Waking of a World (May 2024), the heroine beside the title, in Chinese over Wuthering Waves (the stores' art is a later update's; Kuro's sites are filtered, Bilibili refuses)",
    focus: '50% 40%',
    panel: [653, 0, 136, 765],
  },
  'azur-promilia': {
    source:
      'Apple App Store (China), Azur Promilia (Shanghai ManNai, Manjuu): its launch key art, the title at its corner, cut above the launch slogan and its watermark',
    cut: [0, 0, 0.88, 0.66],
    focus: '50% 50%',
    panel: [1074, 0, 136, 765],
  },
  'grand-theft-auto-vi': {
    source: 'Microsoft Store, Grand Theft Auto VI (Rockstar Games): TitledHeroArt, its cover art',
    focus: '50% 50%',
    panel: [41, 26, 127, 712],
  },
  'black-myth-wukong': {
    source:
      'Microsoft Store (China), Black Myth: Wukong (Game Science): TitledHeroArt, the key art with the Chinese title in brush and its seal',
    focus: '50% 50%',
    panel: [925, 0, 136, 765],
  },
  'phantom-blade-zero': {
    source: 'S-GAME, pbz.s-game.com: its own share picture, the hero under the Chinese title in brush',
    cut: [0.03, 0, 0.93, 1],
    focus: '50% 50%',
    panel: [188, 0, 170, 765], // The first character ends at x=356. The next starts at x=358.
    panelWidth: 170,
    lift: 1.1,
  },
  brotato: {
    source: 'Microsoft Store, Brotato (Seaven Studio): TitledHeroArt',
    focus: '50% 40%',
    panel: [639, 306, 82, 459],
  },
  'monster-hunter-world': {
    source: 'Microsoft Store, Monster Hunter: World (Capcom): TitledHeroArt, its launch key art',
    focus: '50% 50%',
    panel: [386, 0, 136, 765],
  },
};

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'public/games');
const jsonOut = path.join(root, 'src/features/home/game-art.json');
const LEAF = '#f9faf8';

async function cover(file: string, art: Art) {
  let img = sharp(file).rotate();
  const meta = await img.metadata();
  if (art.cut && meta.width && meta.height) {
    const [l, t, w, h] = art.cut;
    img = sharp(
      await img
        .extract({
          left: Math.round(meta.width * l),
          top: Math.round(meta.height * t),
          width: Math.round(meta.width * w),
          height: Math.round(meta.height * h),
        })
        .toBuffer(),
    );
  }
  if (art.paper) img = sharp(await img.flatten({ background: LEAF }).toBuffer());
  // every picture is cut to 16:9, so all of them meet the leaf alike
  return img.resize(1360, 765, { fit: 'cover', position: 'centre' }).toBuffer();
}

function strip(base: Buffer, art: Art) {
  const [left, top, width, height] = art.panel;
  return sharp(base)
    .extract({ left, top, width, height })
    .resize(art.panelWidth ?? 136, 765)
    .modulate({ brightness: art.lift ?? 1 })
    .webp({ quality: 64, effort: 6 })
    .toBuffer();
}

const [mode, ...args] = process.argv.slice(2);
if (!(mode === '--from' && args.length === 1) && !(mode === '--panels' && args.length)) {
  throw new Error('Usage: node tools/build-games.ts --from <folder> | --panels <slug> [...]');
}

const previous: Record<string, Picture> = existsSync(jsonOut) ? JSON.parse(await readFile(jsonOut, 'utf8')) : {};
const out: Record<string, Picture> = {};
const pending = new Map<string, Buffer>();

// Legacy cuts shared a hash. Keep every byte-identical URL and fingerprint new files independently.
async function asset(slug: string, kind: 'a' | 'a2' | 't' | 's', data: Buffer) {
  const old = previous[slug]?.[kind];
  if (old) {
    const file = path.join(outDir, path.basename(old));
    if (existsSync(file) && (await readFile(file)).equals(data)) return old;
  }
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 8);
  const name = `${slug}-${hash}-${kind}.webp`;
  const file = path.join(outDir, name);
  if (!existsSync(file)) pending.set(file, data);
  else if (!(await readFile(file)).equals(data)) throw new Error(`Conflicting immutable file: ${name}`);
  return `/games/${name}`;
}

if (mode === '--panels') {
  Object.assign(out, previous);
  for (const slug of new Set(args)) {
    if (!Object.hasOwn(ART, slug) || !Object.hasOwn(previous, slug)) throw new Error(`Unknown panel: ${slug}`);
    const picture = previous[slug];
    if (!new RegExp(`^/games/${slug}-[a-f0-9]{8}-a2[.]webp$`).test(picture.a2)) {
      throw new Error(`Unexpected cover path for ${slug}`);
    }
    const base = await readFile(path.join(outDir, path.basename(picture.a2)));
    const { width, height } = await sharp(base).metadata();
    if (width !== 1360 || height !== 765) throw new Error(`Unexpected cover dimensions for ${slug}`);
    out[slug] = { ...picture, s: await asset(slug, 's', await strip(base, ART[slug])) };
  }
} else {
  const files = readdirSync(args[0]);
  for (const [slug, art] of Object.entries(ART)) {
    const file = files.find((name) => name.replace(/\.(jpe?g|png|webp)$/i, '') === slug);
    if (!file) {
      if (previous[slug]) throw new Error(`Missing original for ${slug}. Use --panels to recut strips.`);
      continue;
    }
    const base = await cover(path.join(args[0], file), art);
    out[slug] = {
      a: await asset(slug, 'a', await sharp(base).resize(680, 383).webp({ quality: 66, effort: 6 }).toBuffer()),
      a2: await asset(slug, 'a2', await sharp(base).webp({ quality: 58, effort: 6 }).toBuffer()),
      t: await asset(slug, 't', await sharp(base).resize(128, 72).webp({ quality: 70, effort: 6 }).toBuffer()),
      s: await asset(slug, 's', await strip(base, art)),
      focus: art.focus,
      source: art.source,
    };
  }
}

// Finish all input checks and encodes before writing anything. Publish references last.
await mkdir(outDir, { recursive: true });
for (const [file, data] of pending) await writeFile(file, data, { flag: 'wx' });
const manifest = JSON.stringify(out, null, 2) + '\n';
if (!existsSync(jsonOut) || manifest !== (await readFile(jsonOut, 'utf8'))) await writeFile(jsonOut, manifest);
console.log(`build-games: ${pending.size} new files, ${Object.keys(out).length} games in game-art.json`);
