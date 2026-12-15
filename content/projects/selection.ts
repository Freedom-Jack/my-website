/** A closed contour, or the centres of individual marks on an edition's plate. */
export type WindowOnPaper = string | { radius: number; dots: [number, number][] };
type Detail = { text: string; area: WindowOnPaper };

/** Positions and leader lines use the original drawing's 960 x 540 viewBox.
 * The optional break in a label is used only on narrow drawings.
 * Ink is complete at the last --at + --t, in milliseconds. */
export interface DrawingNotes {
  /** The four outcomes of the counting board in this edition, if present. */
  measured?: string;
  duration: number;
  leaders: string;
  labels: [label: string, x: number, y: number, detail: Detail, align?: 'start' | 'end'][];
}

// Follow the printed rows in this snapshot, before the maker's slight jitter.
// The small dots are as important as the measured tips. See tools/showcase/figures.mjs.
const rows = ['unuunuuuuuuuuuu', 'uuuuuuuungumuun', 'uuuuuuumuuuuuug', 'mmmuuuuguuuuuu'];
function group(outcome: 'n' | 'g' | 'm' | 'u'): WindowOnPaper {
  const dots: [number, number][] = [];
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] === outcome) {
        dots.push([Math.round(480 + (i - 7) * 54 * 1.14), Math.round(270 + (j - 1.5) * 72 * 1.14)]);
      }
  });
  return { radius: outcome === 'u' ? 14 : 23, dots };
}

/**
 * Captions for one edition of the local snapshot. Never override a later
 * snapshot or the live GitHub selection with these historical results.
 *
 * See docs/SHOWCASE.md for the dated project notes behind the descriptions.
 * The drawings count steps and comparisons recorded in the adjacent snapshot.
 */
export const selection: {
  date: string;
  projects: Record<string, { line: string; caption: string; at: string; notes: DrawingNotes }>;
} = {
  date: '2026-12-02',
  projects: {
    briefbench: {
      at: '2a969256262c',
      notes: {
        measured: '12 measured',
        duration: 3020,
        leaders: 'M126 93Q116 103 113 117 M727 93Q726 108 727 125 M127 447Q117 436 113 421 M504 448Q489 437 485 422',
        labels: [
          [
            '4 no gain',
            146,
            59,
            {
              area: group('n'),
              text: 'The four open circles are tips that showed no gain on these tasks. Each had a measured result.',
            },
          ],
          [
            '47 unmeasured',
            716,
            59,
            {
              area: group('u'),
              text: 'The 47 small dots have no score here. Only the 12 large marks enter the comparison.',
            },
          ],
          [
            '5 mixed',
            146,
            481,
            {
              area: group('m'),
              text: 'Five split circles mark mixed results, the largest group among the 12 measured tips.',
            },
          ],
          [
            '3 gains',
            523,
            481,
            {
              area: group('g'),
              text: 'Three of the 12 measured tips helped on these tasks. The 47 small dots are outside that comparison.',
            },
          ],
        ],
      },
      line: 'Does a prompting tip help? Run the same task with and without the tip, then score both answers the same way.',
      caption:
        'Of 59 tips, 12 had results on these tasks. Three helped, five had mixed results and four showed no gain. The other 47 were unmeasured.',
    },
    'northstar-agent-memory': {
      at: '9c001eff90fd',
      notes: {
        duration: 2970,
        // The double ring marks maintenance next, then recall. Polaris is the last star.
        leaders:
          'M153 98Q142 112 138 130 M191 231Q209 223 226 210 M325 229Q310 233 296 247 M268 371Q279 342 309 335 M540 461Q440 432 341 409 M774 69Q787 68 799 70',
        labels: [
          [
            'Baseline tests',
            175,
            65,
            {
              area: { radius: 31, dots: [[136, 155]] },
              text: 'The first solid star marks baseline tests. The three solid stars are the steps completed by this date.',
            },
          ],
          [
            'Storage',
            182,
            237,
            {
              area: { radius: 28, dots: [[241, 197]] },
              text: 'Storage was the second completed step. Finding an earlier decision again was still on the roadmap.',
            },
            'end',
          ],
          [
            'Chat capture',
            341,
            225,
            {
              area: { radius: 28, dots: [[279, 260]] },
              text: 'Claude Code chat capture was the third completed step. The dashed line leads to the next one.',
            },
            'start',
          ],
          [
            'Maintenance',
            270,
            395,
            {
              area: { radius: 35, dots: [[332, 333]] },
              text: 'Three of eight steps were complete. The double ring marks the next one, maintenance.',
            },
            'end',
          ],
          [
            'Recall\nplanned',
            556,
            465,
            {
              area: { radius: 27, dots: [[311, 406]] },
              text: 'The first open star after maintenance is recall. Recovering earlier decisions was still planned.',
            },
            'start',
          ],
          [
            'North Star',
            758,
            69,
            {
              area: { radius: 40, dots: [[824, 70]] },
              text: 'The North Star marks the goal of finding a past decision and the reason behind it. Three of eight steps were complete.',
            },
            'end',
          ],
        ],
      },
      line: 'What did we decide last time, and why? Northstar aims to carry both answers from one AI chat into the next.',
      caption:
        'Three of eight steps were complete. Solid stars mark baseline tests, storage and Claude Code chat capture. Maintenance was next, then recall.',
    },
    'ai-stock-insight': {
      at: '5e1ddbceafdb',
      notes: {
        duration: 3669,
        // Point at a short tick and a tall one. The sheet illustrates a case.
        leaders: 'M139 429Q138 414 139 383 M397 429Q395 421 396 400 M618 141Q644 140 670 144',
        labels: [
          [
            'USGS\n5 min',
            139,
            483,
            {
              area: 'M61 356h156v23H61Z M233 356h156v23H233Z M405 356h84v23H405Z M676 356h56v23H676Z M748 356h156v23H748Z',
              text: 'Eleven short ticks fit between two hourly marks. They show checks of USGS earthquake reports every five minutes.',
            },
          ],
          [
            'TWSE\n1 hr',
            397,
            483,
            {
              area: 'M43 356h20v39H43Z M215 356h20v39H215Z M386 356h20v39H386Z M730 356h20v39H730Z',
              text: 'The tall ticks mark hourly checks of Taiwan Stock Exchange filings. A check can find no related filing.',
            },
          ],
          [
            'Case file',
            601,
            140,
            {
              area: 'M674 74l213 3 3 185-214 2Z',
              text: 'The sheet illustrates how a case keeps its sources together. An earthquake alone does not imply a company filing.',
            },
            'end',
          ],
        ],
      },
      line: 'If an earthquake strikes near a TSMC chip plant, Stock Insight checks for a related company filing. There may be none.',
      caption:
        'Short ticks mark checks of USGS earthquake reports every five minutes. Tall ticks mark hourly checks of Taiwan Stock Exchange filings.',
    },
    'logic-foundry': {
      at: '39c1f8afc824',
      notes: {
        duration: 3880,
        // The 50 synthetic records precede the test. Only 18 of 20 test
        // cases have a reference decision and appear in the two rows.
        leaders: 'M496 102Q497 120 496 133 M784 183Q783 206 785 224 M778 356Q775 335 776 316',
        labels: [
          [
            '50 records',
            177,
            54,
            {
              area: 'M170 94C370 90 368 446 170 446S-26 94 170 94Z',
              text: 'The loose dots are the 50 synthetic records used to derive the rules. The 20 test cases were separate.',
            },
          ],
          [
            '8 rules',
            496,
            68,
            {
              area: 'M397 140Q504 128 631 137L626 401Q503 413 396 401Z',
              text: 'Each stroke is a routing rule. The eight rules were tested on 20 cases, 18 with a reference decision.',
            },
          ],
          [
            '10 matched',
            784,
            149,
            {
              area: 'M678 230H912a18 18 0 0 1 0 36H678a18 18 0 0 1 0-36Z',
              text: 'The ten solid dots are matches among the 18 cases with a reference decision. Two of the 20 cases had no reference.',
            },
          ],
          [
            '8 abstained',
            778,
            391,
            {
              area: 'M678 274H862a18 18 0 0 1 0 36H678a18 18 0 0 1 0-36Z',
              text: 'An open circle means the rules gave no route. They abstained on eight of the 18 cases with a reference decision.',
            },
          ],
        ],
      },
      line: 'A prototype that turns help desk decisions into rules for routing new tickets. It can abstain when the records conflict.',
      caption:
        'Fifty synthetic records yielded eight rules. Of 20 test cases, 18 had a reference decision. The rules matched 10 and abstained on eight.',
    },
  },
};
