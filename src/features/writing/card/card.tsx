import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { site } from '@content/site';
import { writing } from '@content/pages/writing';
import { lakeCentre } from '../lake';
import type { NoteMeta } from '../notes';
import { commitSpan, workDays } from '../record';
import { commitSealSvg, xuSealSvg } from '../seal-cut';

/**
 * A note's link preview (/writing/<slug>/og.png, 1200 × 630), made from the note alone when the site is built:
 * a piece of its scroll, as on Writing. The silk mount; the lake in the painting (the Writing still, cut from the
 * engine), a strip of silk with a seal riding it; then the note's sheet: its number, its title in the ink, what it
 * is about and where it came from, his name and the days of the work, and its seals (his own, and one carved from
 * each commit). Nothing is lettered on the painting itself. Its LinkedIn slides are tools/slides.ts's.
 *
 * The faces are the site's own two, the same subset as src/app/fonts (static TrueType here: the card's renderer
 * reads no WOFF2 and no variable font). The colours are the tokens' (styles/tokens.css).
 */

const C = {
  ink: '#0c151c',
  ink2: '#2b3941',
  ink3: '#4b5b64',
  silkEdge: '#a9b5ba',
  tone: '#f4f2ec',
} as const;

const ROOT = process.cwd();
const here = (f: string) => readFileSync(path.join(ROOT, 'src/features/writing/card', f));
const FONTS = [
  { name: 'Ink', data: here('shippori-mincho-b1-500.ttf'), weight: 500 as const, style: 'normal' as const },
  { name: 'Text', data: here('hanken-grotesk-400.ttf'), weight: 400 as const, style: 'normal' as const },
  { name: 'Text', data: here('hanken-grotesk-600.ttf'), weight: 600 as const, style: 'normal' as const },
];

const dataUri = (mime: string, b: Buffer) => `data:${mime};base64,${b.toString('base64')}`;
const svg = (s: string) => dataUri('image/svg+xml', Buffer.from(s));

/** The lake: Writing's still (public/scenes/band/writing-wide-a@2x.webp, the band's own file), as a PNG (the
 *  card's renderer reads no WebP). */
const LAKE = await (async () => {
  const still = sharp(path.join(ROOT, 'public/scenes/band/writing-wide-a@2x.webp'));
  const { width = 0, height = 0 } = await still.metadata();
  return { src: dataUri('image/png', await still.png().toBuffer()), w: width, h: height };
})();

/** The paper's tooth (features/writing/tooth.svg), over the sheet's own tone. */
const TOOTH = dataUri('image/svg+xml', readFileSync(path.join(ROOT, 'src/features/writing/tooth.svg')));
/** The silk of the mount: a small woven lozenge. */
const SILK = svg(
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14"><rect width="14" height="14" fill="#c9d3d6"/><path d="M7 0L14 7L7 14L0 7Z" fill="none" stroke="#bdc8cc" stroke-width=".8"/><path d="M7 4.5L9.5 7L7 9.5L4.5 7Z" fill="#d3dcde"/></svg>`,
);

const W = 1200;
const H = 630;
const MOUNT = 22; // the silk above and below
const LAKE_W = 350;
const SEP = 18;
const END = 18;

/** Allow for three lines, keeping the longest word whole where possible. A long identifier
 *  can wrap at the smallest size. The estimate uses this face's average letter width. */
function titleStyle(title: string, width: number) {
  const longest = Math.max(...title.split(/[\s-]+/).map((word) => word.length));
  const em = Math.max(longest, title.length / (3 * 0.85)) * 0.56;
  const fontSize = [72, 62, 54, 48, 42].find((px) => em * px <= width) ?? 38;
  return {
    width,
    fontSize,
    textWrap: 'balance',
    wordBreak: longest * 0.56 * fontSize > width ? 'break-word' : 'normal',
  } as const;
}

/** A window on the lake, `w × h`, the still scaled `s`, centred on the note's own view along the shore. */
function Lake({ n, w, h, s }: { n: NoteMeta; w: number; h: number; s: number }) {
  const { cx, cy } = lakeCentre(n.number);
  return (
    <div style={{ display: 'flex', position: 'relative', width: w, height: h, overflow: 'hidden' }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the card's renderer, not a page */}
      <img
        src={LAKE.src}
        alt=""
        width={Math.round(LAKE.w * s)}
        height={Math.round(LAKE.h * s)}
        style={{ position: 'absolute', left: Math.round(w / 2 - cx * s), top: Math.round(h / 2 - cy * s) }}
      />
    </div>
  );
}

const Label = ({ children, size }: { children: React.ReactNode; size: number }) => (
  <div
    style={{
      display: 'flex',
      fontFamily: 'Text',
      fontWeight: 600,
      fontSize: size,
      letterSpacing: '0.16em',
      textTransform: 'uppercase',
      color: C.ink3,
    }}
  >
    {children}
  </div>
);

/** The link preview: 1200 × 630. */
export function wideCard(n: NoteMeta): ImageResponse {
  const inner = H - MOUNT * 2;
  const sheetW = W - LAKE_W - SEP - END;
  // Keep the words inside the centre square when a compact preview crops the sides.
  const inset = 52;
  const textWidth = (W + H) / 2 - LAKE_W - SEP - inset - 28;
  const record = [
    n.topic ? writing.topics[n.topic] : '',
    n.from ? `${writing.from} ${n.from.repo} ${commitSpan(n)}`.trim() : '',
  ]
    .filter(Boolean)
    .join('  ·  ');
  const seal = (src: string, size: number, turn: number) => (
    // eslint-disable-next-line @next/next/no-img-element -- the card's renderer
    <img src={src} alt="" width={size} height={size} style={{ transform: `rotate(${turn}deg)`, opacity: 0.93 }} />
  );
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: W,
        height: H,
        backgroundImage: `url(${SILK})`,
        backgroundRepeat: 'repeat',
        backgroundSize: '14px 14px',
      }}
    >
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: 0,
          right: 0,
          top: MOUNT,
          height: inner,
          borderTop: `1px solid ${C.silkEdge}`,
          borderBottom: `1px solid ${C.silkEdge}`,
        }}
      >
        <Lake n={n} w={LAKE_W} h={inner - 2} s={0.62} />
        <div
          style={{ display: 'flex', width: SEP, borderLeft: '1px solid #aeb9bd', borderRight: '1px solid #aeb9bd' }}
        />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            width: sheetW,
            padding: `44px 48px 40px ${inset}px`,
            backgroundColor: C.tone,
            backgroundImage: `url(${TOOTH})`,
            backgroundSize: '256px 256px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <Label size={14}>{writing.series.no}</Label>
            <div style={{ display: 'flex', fontFamily: 'Ink', fontSize: 40, lineHeight: 1, color: C.ink }}>
              {n.number}
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 22,
              fontFamily: 'Ink',
              ...titleStyle(n.title, textWidth),
              lineHeight: 1.1,
              letterSpacing: '-0.012em',
              color: C.ink,
            }}
          >
            {n.title}
          </div>
          {record ? (
            <div
              style={{
                display: 'flex',
                width: textWidth,
                marginTop: 18,
                fontFamily: 'Text',
                fontSize: 18,
                color: C.ink3,
              }}
            >
              {record}
            </div>
          ) : null}
          <div
            style={{
              display: 'flex',
              position: 'absolute',
              left: inset,
              right: 48,
              bottom: 40,
              alignItems: 'flex-end',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', fontFamily: 'Ink', fontSize: 30, color: C.ink }}>{site.name}</div>
              <div style={{ display: 'flex', marginTop: 6, fontFamily: 'Text', fontSize: 16, color: C.ink3 }}>
                {n.from ? `${writing.after} ${workDays(n)}` : workDays(n)}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
              {seal(svg(xuSealSvg(128)), 56, -2)}
              {(n.from?.commits ?? []).map((c, i) => (
                <div key={c.sha} style={{ display: 'flex' }}>
                  {seal(svg(commitSealSvg(c.sha, 160)), 64, i % 2 ? 1.5 : -1)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* the seal riding the silk between the painting and the sheet */}
      <div style={{ display: 'flex', position: 'absolute', left: LAKE_W + SEP / 2 - 24, top: 300 }}>
        {seal(svg(xuSealSvg(128)), 48, -4)}
      </div>
    </div>,
    { width: W, height: H, fonts: FONTS },
  );
}
