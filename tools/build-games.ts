/**
 * Cuts Home's game pictures (the Games part: content/pages/home.ts `games`) from the publishers' own art.
 *
 *   node tools/build-games.ts --from <folder of originals>
 *
 * The originals are never in this repo: each is a publisher's official art (a store's own picture, the game's own
 * site or its own channel), kept in a folder outside it, named by the game's slug (`arknights.jpg`, `brotato.png`, ...). The site gets
 * small cuts of them in public/games/, their names carrying a hash of what they hold, and
 * src/features/home/game-art.json, which says for each game its files, where its picture is best seen
 * (`focus`, a CSS position) and where it came from. A game without an original has no picture and no panel. The
 * only Chinese lettering a picture may carry is a Chinese game's own title in its official art (AGENTS.md); that is
 * checked by eye when an original is chosen, and noted in `ART` below.
 *
 *   a panel: <slug>-<hash>-s.webp (136 x 765), a tall narrow cut on its face or figure: the Games leaf at rest is
 *     a folding screen of the games, a panel each, side by side
 *   a picture: <slug>-<hash>-a.webp (680 wide) and -a2.webp (1360 wide), shown over the screen when its game is
 *     pointed at
 *   a thumbnail: <slug>-<hash>-t.webp (128 x 72), at the head of a game's line on a touch screen
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Each game's original: where it came from, what part of it to keep (`cut`: left, top, width, height, as fractions of
 * the original; else the whole), whether it is drawn on a clear ground and so laid on the leaf's paper (`paper`), and
 * where it is best seen when the leaf shows only part of it (`focus`, a CSS position), and where its panel of the
 * screen is cut (`panel`: its centre across, and how far down it starts), on a face or a figure and clear of
 * lettering, which cut so narrow only breaks into stray letters; a dark picture's panel is lifted (`lift`, a
 * brightness factor) so that it stands in the screen as a figure and not as a gap. Chosen to be the game at a
 * glance with its name (his words, 2026-12-02: "it needs to include the name of the games, ideally in Chinese for
 * all the chinese games, english for the rest", and the original art, not a later update's).
 */
const ART: Record<
  string,
  {
    source: string;
    cut?: [number, number, number, number];
    paper?: true;
    focus: string;
    panel: [number, number];
    lift?: number;
  }
> = {
  arknights: {
    source:
      "arknights.global (Yostar), its wallpaper gallery: Happy Half Year Anniversary (2020), the first cast (the Doctor, Amiya, Kal'tsit, Ch'en) under the logo, Arknights over its Chinese title",
    focus: '50% 50%',
    panel: [0.68, 0],
  },
  'wuthering-waves': {
    source:
      "Kuro Games' own Chinese channel on YouTube (@WutheringWaves.ZH.official): the picture of its launch film, Waking of a World (May 2024), the heroine beside the title, in Chinese over Wuthering Waves (the stores' art is a later update's; Kuro's sites are filtered, Bilibili refuses)",
    focus: '50% 40%',
    panel: [0.53, 0],
  },
  'azur-promilia': {
    source:
      'Apple App Store (China), Azur Promilia (Shanghai ManNai, Manjuu): its launch key art, the title at its corner, cut above the launch slogan and its watermark',
    cut: [0, 0, 0.88, 0.66],
    focus: '50% 50%',
    panel: [0.84, 0],
  },
  'grand-theft-auto-vi': {
    source: 'Microsoft Store, Grand Theft Auto VI (Rockstar Games): TitledHeroArt, its cover art',
    focus: '50% 50%',
    panel: [0.26, 0],
  },
  'black-myth-wukong': {
    source:
      'Microsoft Store (China), Black Myth: Wukong (Game Science): TitledHeroArt, the key art with the Chinese title in brush and its seal',
    focus: '50% 50%',
    panel: [0.73, 0],
  },
  'phantom-blade-zero': {
    source: 'S-GAME, pbz.s-game.com: its own share picture, the hero under the Chinese title in brush',
    cut: [0.03, 0, 0.93, 1],
    focus: '50% 50%',
    panel: [0.6, 0],
    lift: 2,
  },
  brotato: {
    source: 'Microsoft Store, Brotato (Seaven Studio): TitledHeroArt',
    focus: '50% 40%',
    panel: [0.5, 0.4],
  },
  'monster-hunter-world': {
    source: 'Microsoft Store, Monster Hunter: World (Capcom): TitledHeroArt, its launch key art',
    focus: '50% 50%',
    panel: [0.3, 0],
  },
};

/** The leaf's paper (styles/leaves.css --leaf), under art drawn on a clear ground. */
const LEAF = '#f9faf8';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'public/games');
const jsonOut = path.join(root, 'src/features/home/game-art.json');

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const from = arg('from');
if (!from || !existsSync(from)) {
  console.error('build-games: give the folder of originals: node tools/build-games.ts --from <folder>');
  process.exit(1);
}

const files = readdirSync(from);
const originalOf = (slug: string) => files.find((f) => f.replace(/\.(jpe?g|png|webp)$/i, '') === slug);

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

/** A panel of the screen: a tall cut 136:765, from `top` (a fraction of the height) down, centred on `x`. */
function panelOf([x, top]: [number, number]) {
  const t = Math.round(765 * top);
  const height = 765 - t;
  const width = Math.round((height * 136) / 765);
  const left = Math.min(1360 - width, Math.max(0, Math.round(1360 * x - width / 2)));
  return { left, top: t, width, height };
}

const out: Record<string, { a: string; a2: string; t: string; s: string; focus: string; source: string }> = {};
for (const [slug, art] of Object.entries(ART)) {
  const file = originalOf(slug);
  if (!file) {
    console.log(`  ${slug}: no original, no picture`);
    continue;
  }
  let img = sharp(path.join(from, file)).rotate();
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
  const base = await img.resize(1360, 765, { fit: 'cover', position: 'centre' }).toBuffer();
  const cuts = {
    a: await sharp(base).resize(680, 383).webp({ quality: 66, effort: 6 }).toBuffer(),
    a2: await sharp(base).webp({ quality: 58, effort: 6 }).toBuffer(),
    t: await sharp(base).resize(128, 72).webp({ quality: 70, effort: 6 }).toBuffer(),
    s: await sharp(base)
      .extract(panelOf(art.panel))
      .resize(136, 765)
      .modulate({ brightness: art.lift ?? 1 })
      .webp({ quality: 64, effort: 6 })
      .toBuffer(),
  };
  // the name's hash covers every cut, since the files are cached for good (next.config.ts)
  const hash = createHash('sha256')
    .update(Buffer.concat([cuts.a, cuts.a2, cuts.t, cuts.s]))
    .digest('hex')
    .slice(0, 8);
  const names = {
    a: `${slug}-${hash}-a.webp`,
    a2: `${slug}-${hash}-a2.webp`,
    t: `${slug}-${hash}-t.webp`,
    s: `${slug}-${hash}-s.webp`,
  };
  for (const k of ['a', 'a2', 't', 's'] as const) await writeFile(path.join(outDir, names[k]), cuts[k]);
  out[slug] = {
    a: `/games/${names.a}`,
    a2: `/games/${names.a2}`,
    t: `/games/${names.t}`,
    s: `/games/${names.s}`,
    focus: art.focus,
    source: art.source,
  };
  const kb = (b: Buffer) => `${Math.round(b.length / 1024)} KB`;
  console.log(`  ${slug}: ${kb(cuts.a)} · ${kb(cuts.a2)} · ${kb(cuts.t)} · panel ${kb(cuts.s)}`);
}
await writeFile(jsonOut, JSON.stringify(out, null, 2) + '\n');
console.log(
  `build-games: ${Object.keys(out).length} of ${Object.keys(ART).length} games have a picture -> public/games/`,
);
