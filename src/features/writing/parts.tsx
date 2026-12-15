import type { CSSProperties } from 'react';
import { site } from '@content/site';
import { writing } from '@content/pages/writing';
import { Seal } from '@/components/ui/Seal';
import { repoUrl } from '@/features/github/rules';
import { longDate } from '@/lib/dates';
import type { NoteCommit, NoteMeta, NoteTally } from './notes';
import { workDays } from './record';
import { CommitSeal } from './seals';
import styles from './parts.module.css';

/**
 * Long-form article figures and signature.
 *
 * Its reading time. The signature, at its end: his name,
 * "after the work," and the days of its commits, and its seals: his own, then one carved with each commit's hash;
 * a commit's seal opens its slip (the commit as git has it) under the pointer or the keyboard, and leads to the
 * commit itself where the repository may be linked.
 *
 * Its figure: a number made visible (the tally, drawn on the paper) or its own picture of the work.
 */

const short = (c: NoteCommit) => c.sha.slice(0, 7);

/** "2 min read" */
export const minutes = (note: NoteMeta) => writing.minutes.replace('{n}', String(note.minutes));

const count = (n: number) => n.toLocaleString('en-US');
/** A seal's slight turn, as a hand presses it: the same for the same seal on every build. */
const turn = (seed: string, i: number) => {
  let h = i * 7 + 3;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return `${((h % 9) - 4) * 0.55}deg`;
};

/** One commit's seal, and its slip: the hash, its subject, the repository and day, what it changed. */
function Commit({ note, c, where }: { note: NoteMeta; c: NoteCommit; where: string }) {
  const repo = note.from!.repo;
  const base = repoUrl(repo);
  const slip = `slip-${where}-${note.slug}-${c.sha.slice(0, 8)}`;
  const inner = (
    <>
      <CommitSeal sha={c.sha} id={`seal-${where}-${note.slug}-${c.sha.slice(0, 8)}`} className={styles.commitSeal} />
      <span className="visually-hidden">
        {writing.commit.label} {short(c)}
      </span>
      <span className={styles.slip} role="tooltip" id={slip}>
        <span className={styles.slipHash}>{c.sha.slice(0, 8)}</span>
        <span className={styles.slipSubject}>{c.subject}</span>
        <span className={styles.slipStat}>
          {repo} · {longDate(c.date)}
          <br />
          {count(c.files)} {c.files === 1 ? writing.commit.file : writing.commit.files} ·{' '}
          <span className={styles.add}>+{count(c.added)}</span> <span className={styles.del}>−{count(c.removed)}</span>
        </span>
      </span>
    </>
  );
  const style = { '--turn': turn(c.sha, 1) } as CSSProperties;
  return base ? (
    <a className={styles.commit} href={`${base}/commit/${c.sha}`} aria-describedby={slip} style={style}>
      {inner}
    </a>
  ) : (
    <span className={styles.commit} tabIndex={0} aria-describedby={slip} style={style}>
      {inner}
    </span>
  );
}

/**
 * The signature: his name and the days of the work, and the seals pressed under it. `where` keeps the seals' ids
 * apart where one note is on a page twice (Writing and its slides).
 */
export function NoteSign({ note, where, className }: { note: NoteMeta; where: string; className?: string }) {
  const commits = note.from?.commits ?? [];
  return (
    <footer className={`${styles.sign} ${className ?? ''}`}>
      <p className={styles.signName}>
        <span className={styles.name}>{site.name}</span>
        <span className={styles.when}>
          {note.from ? (
            <>
              {writing.after}
              <br />
            </>
          ) : null}
          {workDays(note)}
        </span>
      </p>
      <p className={styles.seals}>
        <span className={styles.own} style={{ '--turn': turn(note.slug, 0) } as CSSProperties}>
          <Seal id={`seal-${where}-${note.slug}`} className={styles.xuSeal} />
        </span>
        {commits.map((c) => (
          <Commit key={c.sha} note={note} c={c} where={where} />
        ))}
      </p>
    </footer>
  );
}

/** The tally: one mark per thing counted, by kind (open, azurite, grey, ink), its big number beside its words. */
export function TallyFigure({ tally, className }: { tally: NoteTally; className?: string }) {
  const kinds = [styles.ring, styles.wash, styles.grey, styles.solid];
  return (
    <figure className={`${styles.tally} ${className ?? ''}`} role="img" aria-label={tally.alt}>
      {tally.label ? <span className={styles.tallyLabel}>{tally.label}</span> : null}
      <span className={styles.tallyBig}>
        <b>{tally.big}</b>
        {tally.beside ? <span>{tally.beside}</span> : null}
      </span>
      <span className={styles.marks}>
        {tally.marks.flatMap((m, k) =>
          Array.from({ length: m.n }, (_, i) => <i key={`${k}.${i}`} className={kinds[k]} />),
        )}
      </span>
      <span className={styles.key}>
        {tally.marks.map((m, k) => (
          <span key={m.label}>
            <i className={kinds[k]} />
            <b>{m.n}</b> {m.label}
          </span>
        ))}
      </span>
    </figure>
  );
}

export function NoteFigure({
  note,
  className,
  eager = false,
}: {
  note: NoteMeta;
  className?: string;
  eager?: boolean;
}) {
  const f = note.figure;
  if (!f) return null;
  return (
    <figure className={`${styles.figure} ${className ?? ''}`}>
      <span className={styles.mount}>
        {/* eslint-disable-next-line @next/next/no-img-element -- prepared at its size when it is added */}
        <img
          src={f.src}
          alt={f.alt}
          width={f.width}
          height={f.height}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
        />
      </span>
      {f.caption ? <figcaption className="rec">{f.caption}</figcaption> : null}
    </figure>
  );
}
