import type { PageWords } from './types';

/**
 * Home (/) and About (/about/): who he is. Home is his personal page (his word, 2026-11-26: "about me from a personal
 * website perspective ... non-work related"): his name and `first.me`, the sword formation in the painting's sky
 * (`swords`), and the games he plays (`games`). The old sword flight is off Home (his word, 2026-12-10: "remove it
 * from Home"); its words wait in `flight` while its code does. Now (`about.paragraphs[2]`, then `now.lines`) is off
 * for now. About shows `first.title` and `about` (his own paragraphs, approved). Where a cut is new it is marked
 * DRAFT or NEW WORDS (for Jack). The lines Home no longer shows (the counted proof, "What I work on", "Say hello")
 * are kept in NEW-WORDS.md, section 10.
 * Inline markup in these strings: CONTENT.md ("**bold**", "[link](/path/)", "{kept together}", "{{years}}").
 * No photograph of him anywhere on the site (his word, 2026-11-19).
 */
export const home = {
  meta: {
    title: 'Qijin (Jack) Xu · Lead AI/ML Architect',
    /** NEW WORDS (for Jack): what Home says, as a search result says it. */
    description:
      'Qijin (Jack) Xu builds AI for a living. The rest of the time: basketball, games, and a long xianxia novel.',
    /** The last change to Home's words (ProfilePage dateModified). */
    modified: '2026-12-10',
  },

  /** The approved hero sentences. Home no longer shows them (2026-11-26: it is his personal page now); kept here, they
   *  are the source of `first.title` and of the work pages' own words. */
  hero: {
    lead: [
      'Lead AI/ML Architect at CGI’s AI Center of Excellence. {I design} and ship {production AI} for banks and insurers: {LLM agents,} {retrieval systems,} and the data platforms underneath them.',
      'Right now I’m leading an agent that reads and documents legacy code written in a proprietary language.',
    ],
  },

  first: {
    /**
     * NEW WORDS (for Jack): Home's opening, under his name. Every fact in it is his own, from this file: the work and
     * the off-hours line (`now.held`, About's last paragraph). No city: Home keeps where he lives to itself (his word,
     * 2026-12-01: "get rid of all the personal info sensitive lines"); since, no page names his city at all (his
     * word, 2026-12-01, of the city: "no infomation for me like [that] etc. do that clean up for all my pages").
     */
    me: 'I build AI for a living. The rest of the time I’m on a basketball court, in a game, or deep in a {long xianxia novel.}',
    /** DRAFT: the title as a byline (content/resume.json basics.label and the employer; no city). About shows it. */
    title: 'Lead AI/ML Architect, CGI AI Center of Excellence.',
  },

  /**
   * The sword formation (src/features/home/swords/): in the sky of Home's painting, a small cultivator on a flying
   * sword with a wheel of swords round him, out of the xianxia novels he reads (`first.me` names them, so "one" here
   * is one of those). A hand in the sky calls the rest of his swords up out of the mist, and they follow it. These
   * two lines stand under `first.me` and say what he is and how to call him: `hint` where there is a pointer,
   * `hintTouch` where there is a finger. NEW WORDS (for Jack), both.
   */
  swords: {
    hint: 'The swordsman up in the sky is out of one. Move through the sky and his swords follow you; press, and they strike.',
    hintTouch: 'The swordsman up in the sky is out of one. Touch the sky and his swords come.',
  },

  about: {
    title: 'About me',
    paragraphs: [
      'I’ve spent the last {{years}} years putting AI into production at CGI: LLM agents, RAG platforms, and the data systems they stand on. Along the way the work earned two {CGI Impact Awards}, but the part I enjoy most is still the architecture: how the pieces fit, where the system can break, and how you know it works.',
      'I’m optimistic about AI because it isn’t floating on hype. It sits on real foundations, from cloud platforms and chipmakers to industries like manufacturing and finance that are already seeing the gains.',
      'I also build for myself. If a tool can make my own work easier, I usually {end up building it}.',
      'Away from the keyboard, I play basketball, play games, and read {wuxia and xianxia novels}.',
    ],
  },

  /**
   * "Now": shown only while it has real lines; update the month whenever they change (a unit test fails once the
   * month is more than 90 days old). Off for now: Building and Exploring are set aside (his word, 2026-12-01: "get rid
   * of building and exploring for now"), so Home shows no Now, and About's "I also build for myself" line, which led
   * them, stays on About only. `held`: lines kept but not shown (Off-hours: Home's opening says it now).
   */
  now: {
    title: 'Now',
    month: '2026-10',
    lines: [] as { label: string; text: string }[],
    held: [
      {
        label: 'Building',
        text: 'an agent memory system, and [Logic Foundry](https://github.com/Freedom-Jack/logic-foundry), an agent that turns logic buried in old materials into reusable artifacts (docs for people, rubrics for AI agents, even model weights).',
      },
      { label: 'Exploring', text: 'an AI-powered stock app.' },
      { label: 'Off-hours', text: 'basketball, games, and a long xianxia novel.' },
    ],
  },

  /**
   * Games: Home's second part, the games he plays, his own list (2026-12-01; "Playing" as its name "sounds weird",
   * his word). The ones he plays with others, all on China's servers (his word: they "have stronger social
   * property"), each lead to Contact, where a visitor can reach him (his word: "No emails, just sort of link to the
   * contact page"); it is the one place a page's body leads to another page, at his word. The address carries the
   * game (`/contact/?game=<slug>`) for Contact to use if it wants. The console games are only named, without saying
   * which console (his word: "dont care about the steam or ps5 ... just show a few most recent console games").
   * `month`: when the list was last true, printed beside the title (a unit test fails once it is more than 90 days
   * old). Each game's `slug` names its picture (his ask: "game title images, but nicely in my page and theme"), cut
   * by tools/build-games.ts from the publisher's own art; a game without one keeps the leaf's own picture. Every word
   * is NEW WORDS (for Jack).
   */
  games: {
    title: 'Games',
    month: '2026-12',
    line: 'The ones I play with others are all on China’s servers. If you play one too, {come find me.}',
    together: [
      { name: 'Arknights', slug: 'arknights' },
      { name: 'Wuthering Waves', slug: 'wuthering-waves' },
      { name: 'Azur Promilia', slug: 'azur-promilia' },
    ],
    go: 'Play together',
    lately: 'Lately on console',
    console: [
      { name: 'Grand Theft Auto VI', slug: 'grand-theft-auto-vi' },
      { name: 'Black Myth: Wukong', slug: 'black-myth-wukong' },
      { name: 'Phantom Blade Zero', slug: 'phantom-blade-zero' },
      { name: 'Brotato', slug: 'brotato' },
      { name: 'Monster Hunter: World', slug: 'monster-hunter-world' },
    ],
  },

  /**
   * The sword flight (src/features/home/flight/): Home's own painting, its peaks in a sea of cloud, and on it a small
   * cultivator on a flying sword, steered by the visitor; gathering the motes of light takes the cultivator up the
   * realms of the xianxia novels he reads, then through a heavenly tribulation to ascension. Every word here is NEW
   * WORDS (for Jack); the realms are the genre's own names for them, in English. No page shows it now: it is off
   * Home (above), and these words stay only as long as its component does.
   */
  flight: {
    caption:
      'In the xianxia novels I read, cultivators fly on their swords between peaks like these. Take one up: gather the light to break through.',
    hint: 'Move over the painting to fly.',
    hintTouch: 'Tap Fly, then steer with a finger.',
    start: 'Fly',
    land: 'Land',
    again: 'Fly again',
    realms: ['Qi Refining', 'Foundation Establishment', 'Golden Core', 'Nascent Soul'],
    trial: 'Heavenly Tribulation',
    ascended: 'Ascended.',
    label:
      'Home’s painting, its peaks in a sea of cloud, and a small cultivator on a flying sword who follows the pointer',
  },
} satisfies PageWords & Record<string, unknown>;
