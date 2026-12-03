/**
 * A note's slides for LinkedIn (tools/post.ts linkedin): the note unrolled as one handscroll, cut into pages of
 * 1080 × 1350 (the tallest a feed shows), posted as a document (a PDF) that the reader swipes through.
 *
 * As on Writing, the scroll is the painting's end, a strip of silk, then the note's sheets, the silk mount above and
 * below. The first page is the painting with the note's title in its sky; the middle pages are the note's own cut
 * (its front matter's `slides`, else its paragraphs, the first sentence of each set large); the last is its last
 * line, signed and sealed: his seal and one carved from each commit it came from. A seal rides each join, half on
 * each page, so the next page is always half in view: what pulls the swipe. Words are the note's and
 * content/pages/writing.ts's; nothing else is written here.
 *
 * This only writes the page (HTML); post.ts has Chrome draw it and cuts it.
 */
import path from 'node:path';
import { writing } from '../content/pages/writing.ts';
import { site } from '../content/site.ts';
import { commitSealSvg, xuSealSvg } from '../src/features/writing/seal-cut.ts';
import { dayRange, longDate } from '../src/lib/dates.ts';

export const PAGE = { w: 1080, h: 1350 };

export interface Commit {
  sha: string;
  date: string;
}
export interface Slide {
  label?: string;
  lead?: string;
  big?: string;
  beside?: string;
  tally?: boolean;
  figure?: boolean;
  text?: string;
}
export interface Tally {
  label?: string;
  big: string;
  beside?: string;
  marks: { n: number; label: string }[];
  alt: string;
}
export interface SlideNote {
  slug: string;
  number: number;
  title: string;
  published: string;
  from?: { repo: string; commits?: Commit[] };
  tally?: Tally;
  slides?: Slide[];
  figure?: { file: string; alt: string };
  /** the body's paragraphs, as plain text */
  paragraphs: string[];
}

const ROOT = process.cwd();
const file = (...p: string[]) => `file://${path.join(ROOT, ...p)}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const svgUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** A paragraph's first sentence, and the rest ("22.5K" is no sentence's end). */
function lead(p: string): { lead: string; rest: string } {
  const m = /^(.+?[.!?])\s+(?=[A-Z0-9“"])/.exec(p);
  return m ? { lead: m[1]!, rest: p.slice(m[0].length) } : { lead: p, rest: '' };
}

/** The middle pages: the note's own cut, else its paragraphs but the last, over at most three pages. */
export function middle(n: SlideNote): Slide[] {
  if (n.slides?.length) return n.slides;
  const ps = n.paragraphs.slice(0, -1);
  const k = Math.min(3, ps.length);
  const out: Slide[] = [];
  for (let i = 0; i < k; i++) {
    const text = ps.slice(Math.round((i * ps.length) / k), Math.round(((i + 1) * ps.length) / k)).join(' ');
    const l = lead(text);
    out.push({ lead: l.lead, ...(l.rest ? { text: l.rest } : {}) });
  }
  const at = Math.min(1, out.length - 1);
  if (at >= 0 && n.tally) out[at]!.tally = true;
  else if (at >= 0 && n.figure) out[at]!.figure = true;
  return out;
}

const shortSha = (c: Commit) => c.sha.slice(0, 7);
function span(n: SlideNote): string {
  const cs = [...(n.from?.commits ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  if (!cs.length) return '';
  return cs.length === 1 ? shortSha(cs[0]!) : `${shortSha(cs[0]!)}..${shortSha(cs.at(-1)!)}`;
}
function workDays(n: SlideNote): string {
  const ds = (n.from?.commits ?? []).map((c) => c.date).sort();
  return ds.length ? dayRange(ds[0]!, ds.at(-1)!) : longDate(n.published);
}
const and = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

function tallyHtml(t: Tally, label?: string): string {
  const kinds = ['ring', 'wash', 'grey', 'solid'];
  const marks = t.marks.flatMap((m, k) => Array.from({ length: m.n }, () => `<i class="${kinds[k]}"></i>`)).join('');
  const key = t.marks.map((m, k) => `<span><i class="${kinds[k]}"></i><b>${m.n}</b>${esc(m.label)}</span>`).join('');
  return `${(label ?? t.label) ? `<div class="lab">${esc(label ?? t.label!)}</div>` : ''}
    <div class="pair"><div class="big">${esc(t.big)}</div>${t.beside ? `<div class="beside">${esc(t.beside)}</div>` : ''}</div>
    <div class="dots">${marks}</div><div class="key">${key}</div>`;
}

function middleHtml(s: Slide, n: SlideNote): string {
  const parts: string[] = [];
  if (s.tally && n.tally) parts.push(tallyHtml(n.tally, s.label));
  else if (s.label) parts.push(`<div class="lab">${esc(s.label)}</div>`);
  if (s.lead) parts.push(`<div class="lead">${esc(s.lead)}</div>`);
  if (s.big && !(s.tally && n.tally))
    parts.push(
      `<div class="pair solo"><div class="big">${esc(s.big)}</div>${s.beside ? `<div class="beside">${esc(s.beside)}</div>` : ''}</div>`,
    );
  if (s.figure && n.figure)
    parts.push(`<img class="figure" src="${file('public', 'writing', n.slug, n.figure.file)}" alt="" />`);
  if (s.text) parts.push(`<div class="text">${esc(s.text)}</div>`);
  return parts.join('\n');
}

/** The page Chrome draws: the whole scroll, `count` pages wide. */
export function slidesHtml(n: SlideNote): { html: string; count: number } {
  const mids = middle(n);
  const count = 2 + mids.length;
  const W = count * PAGE.w;
  // the scroll's panels: the painting runs a little into the second page, then the silk, then a sheet a page
  const PAINT = 1250;
  const SEP = 40;
  const sheets = [{ x: PAINT + SEP, w: 2 * PAGE.w - PAINT - SEP }];
  for (let i = 2; i < count; i++) sheets.push({ x: i * PAGE.w, w: PAGE.w });
  sheets.at(-1)!.w -= SEP; // the silk at the scroll's end
  const tones = ['#e8eef0', '#f2f0e9', '#eef1ed', '#f3eee2'];
  const last = n.paragraphs.at(-1) ?? '';
  const commits = n.from?.commits ?? [];
  const seals = [
    `<img class="own" src="${svgUri(xuSealSvg(256))}" alt="" />`,
    ...commits.map((c) => `<img class="carved" src="${svgUri(commitSealSvg(c.sha, 256))}" alt="" />`),
  ].join('');
  const ride = [PAINT + SEP / 2, ...sheets.slice(1).map((s) => s.x)];
  const rideY = [330, 980, 300, 900, 420];
  const rideTurn = [-4, 3, -3, 4, -2];

  const pages = sheets
    .map((s, i) => {
      const inner = i < mids.length ? middleHtml(mids[i]!, n) : '';
      const pad = i === 0 ? 90 : 110;
      const body =
        i < mids.length
          ? `<div class="col" style="left:${pad}px;width:${s.w - pad - 90}px">${inner}</div>`
          : `<div class="col last" style="left:100px;width:${s.w - 200}px"><div class="lead end">${esc(last)}</div></div>
           <div class="signed"><div class="name">${esc(site.name)}</div><div class="when">${n.from ? `${esc(writing.after)}<br />` : ''}${esc(workDays(n))}</div></div>
           <div class="seals">${seals}</div>
           ${commits.length ? `<div class="sealed">${esc(writing.linkedin.sealed.replace('{commits}', and(commits.map(shortSha))))}</div>` : ''}`;
      return `<div class="panel sheet" style="left:${s.x}px;width:${s.w}px;--tone:${tones[i % tones.length]}">${body}</div>`;
    })
    .join('\n');

  const title = n.title.length <= 40 ? 112 : n.title.length <= 64 ? 96 : 84;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><title>${esc(n.title)}</title>
<style>
@font-face { font-family: Ink; src: url(${file('src/app/fonts/shippori-mincho-b1-500.woff2')}) format('woff2'); font-weight: 500; }
@font-face { font-family: Text; src: url(${file('src/app/fonts/hanken-grotesk.woff2')}) format('woff2'); font-weight: 100 900; }
:root { --ink: #0c151c; --ink-2: #2b3941; --ink-3: #4b5b64; --ink-4: #8a9aa3;
  --tooth: url(${file('src/features/writing/tooth.svg')});
  --silk: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='28'%3E%3Crect width='28' height='28' fill='%23c9d3d6'/%3E%3Cpath d='M14 0L28 14L14 28L0 14Z' fill='none' stroke='%23bdc8cc' stroke-width='1.4'/%3E%3Cpath d='M14 9L19 14L14 19L9 14Z' fill='%23d3dcde'/%3E%3C/svg%3E"); }
* { box-sizing: border-box; margin: 0; }
body { width: ${W}px; height: ${PAGE.h}px; position: relative; overflow: hidden; background: var(--silk); font-family: Text, sans-serif; color: var(--ink); -webkit-font-smoothing: antialiased; }
.mount { position: absolute; left: 0; right: 0; top: 46px; bottom: 46px; border-block: 2px solid #a9b5ba; }
.panel { position: absolute; top: 0; bottom: 0; }
.painting { left: 0; width: ${PAINT}px; background: url(${file('public/scenes/band/writing-wide-a@2x.webp')}) 30% 18% / auto 122% no-repeat, #e9eef0; }
.painting::before { content: ''; position: absolute; inset: 0; background: radial-gradient(120% 70% at 18% 8%, rgb(241 244 242 / .88), rgb(241 244 242 / .55) 45%, transparent 70%); }
.painting::after, .sheet::after { content: ''; position: absolute; inset: 0; background: var(--tooth); background-size: 512px; opacity: .55; mix-blend-mode: multiply; pointer-events: none; }
.sep { left: ${PAINT}px; width: ${SEP}px; background: var(--silk); border-inline: 2px solid #aeb9bd; filter: brightness(.97); }
.endsilk { left: ${W - SEP}px; width: ${SEP}px; background: var(--silk); border-left: 2px solid #aeb9bd; }
.sheet { background: var(--tone); }
.sheet + .sheet { box-shadow: inset 2px 0 0 rgb(12 21 28 / .13), -10px 0 16px -12px rgb(12 21 28 / .4); }
.lab { font: 600 28px/1.2 Text; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-3); }
.t1 { position: absolute; left: 96px; top: 150px; width: 900px; font: 500 ${title}px/1.06 Ink; letter-spacing: -.01em; position: absolute; z-index: 1; }
.no { position: absolute; left: 96px; top: 96px; z-index: 1; }
.git { position: absolute; left: 96px; bottom: 78px; z-index: 1; font: 500 30px/1 Text; letter-spacing: .05em; color: var(--ink-2); }
.git span { color: var(--ink-3); }
.cue { position: absolute; left: 800px; bottom: 74px; z-index: 1; font: 500 34px/1 Text; color: var(--ink-2); display: flex; gap: 14px; align-items: center; }
.cue i { display: block; width: 90px; height: 2px; background: var(--ink-2); position: relative; }
.cue i::after { content: ''; position: absolute; right: -2px; top: -7px; width: 14px; height: 14px; border-top: 2px solid var(--ink-2); border-right: 2px solid var(--ink-2); transform: rotate(45deg); }
.col { position: absolute; top: 104px; z-index: 1; --k: 1; display: flex; flex-direction: column; }
.col > * + * { margin-top: calc(48px * var(--k)); }
.col .lab + * { margin-top: calc(12px * var(--k)); }
.lead { font: 500 calc(70px * var(--k))/1.18 Ink; }
.lead.end { font-size: calc(76px * var(--k)); line-height: 1.2; }
.text { font-size: calc(46px * var(--k)); line-height: 1.45; font-weight: 450; }
.pair { display: flex; align-items: flex-end; gap: 30px; }
.pair.solo { display: block; }
.big { font: 500 calc(330px * var(--k))/.82 Ink; letter-spacing: -.03em; }
.pair.solo .big { font-size: calc(340px * var(--k)); line-height: 1; letter-spacing: -.04em; margin-left: -12px; }
.beside { font-size: calc(44px * var(--k)); line-height: 1.3; padding-bottom: 16px; max-width: 9.5em; }
.pair.solo .beside { margin-top: 18px; padding: 0; }
.dots { display: grid; grid-template-columns: repeat(10, calc(50px * var(--k))); gap: calc(26px * var(--k)); }
.dots i { width: calc(50px * var(--k)); aspect-ratio: 1; border-radius: 50%; }
.ring { border: 3px solid var(--ink-4); } .wash { background: #9dbcd6; } .grey { background: var(--ink-4); } .solid { background: var(--ink); }
.key { display: flex; flex-wrap: wrap; gap: 8px 24px; font-size: calc(33px * var(--k)); color: var(--ink-2); margin-top: calc(34px * var(--k)) !important; }
.key span { display: flex; align-items: center; gap: 8px; }
.key i { display: block; width: 22px; aspect-ratio: 1; border-radius: 50%; }
.key b { font: 500 calc(42px * var(--k))/1 Ink; color: var(--ink); }
.figure { max-width: 100%; max-height: 640px; object-fit: contain; object-position: left; mix-blend-mode: multiply; }
.signed { position: absolute; left: 100px; bottom: 96px; z-index: 1; }
.name { font: 500 52px/1.2 Ink; }
.when { font-size: 32px; line-height: 1.4; color: var(--ink-2); margin-top: 10px; }
.seals { position: absolute; right: 96px; bottom: 118px; z-index: 1; display: flex; gap: 26px; align-items: flex-end; }
.seals img { display: block; mix-blend-mode: multiply; opacity: .93; }
.seals .own { width: 100px; rotate: -2deg; } .seals .carved { width: 150px; } .seals .carved:nth-child(odd) { rotate: -1deg; } .seals .carved:nth-child(even) { rotate: 1.5deg; }
.sealed { position: absolute; right: 96px; bottom: 62px; z-index: 1; font-size: 30px; color: var(--ink-2); letter-spacing: .03em; }
.ride { position: absolute; width: 84px; translate: -50% 0; z-index: 3; mix-blend-mode: multiply; opacity: .93; }
</style></head><body>
<div class="mount">
  <div class="panel painting">
    <div class="lab no">${esc(writing.series.no)} ${n.number} · ${esc(writing.series.name)}</div>
    <div class="t1">${esc(n.title)}</div>
    ${n.from ? `<div class="git">${esc(n.from.repo)} <span>${esc(span(n))}</span></div>` : ''}
    <div class="cue">${esc(writing.linkedin.unroll)} <i></i></div>
  </div>
  <div class="panel sep"></div>
  ${pages}
  <div class="panel endsilk"></div>
  ${ride.map((x, i) => `<img class="ride" src="${svgUri(xuSealSvg(256))}" alt="" style="left:${x}px;top:${rideY[i % rideY.length]}px;rotate:${rideTurn[i % rideTurn.length]}deg" />`).join('')}
</div>
<script>
// a page's words fit its page: what runs over is set smaller, a step at a time
for (const col of document.querySelectorAll('.col')) {
  const room = col.closest('.panel').clientHeight - 104 - (col.classList.contains('last') ? 330 : 110);
  for (let k = 1; k >= 0.6 && col.scrollHeight > room; k -= 0.04) col.style.setProperty('--k', k.toFixed(2));
}
</script>
</body></html>`;
  return { html, count };
}
