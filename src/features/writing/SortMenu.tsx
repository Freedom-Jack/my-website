'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import styles from './writing.module.css';

/**
 * A dropdown in the manner of Anthropic's header menus: a pill that names what is chosen (inked when open), and under
 * it a rounded sheet of choices. A listbox to a screen reader: the pill opens it, the arrows move through it, Enter or
 * Space chooses, Escape or a press elsewhere closes it, and the pill takes the focus back.
 */
export function SortMenu<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const chosen = options.find((o) => o.id === value) ?? options[0]!;

  // (a press anywhere else closes it; once open, the keys go to the list)
  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const show = () => {
    setActive(Math.max(0, options.indexOf(chosen)));
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) pill.current?.focus();
  };
  const pick = (i: number) => {
    onChange(options[i]!.id);
    close(true);
  };
  const onPillKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      show();
    }
  };
  const onListKey = (e: KeyboardEvent) => {
    const last = options.length - 1;
    const move: Record<string, number> = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: last,
    };
    if (e.key in move) {
      e.preventDefault();
      setActive(move[e.key]!);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  return (
    <div className={styles.menu} ref={root}>
      <span className={styles.menuLabel} id={`${id}-label`}>
        {label}
      </span>
      <button
        ref={pill}
        type="button"
        id={`${id}-pill`}
        className={styles.menuPill}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-pill`}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={onPillKey}
      >
        {chosen.label}
        <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
          <path d="M3 4.5 6 7.5 9 4.5" />
        </svg>
      </button>
      <ul
        ref={list}
        id={`${id}-list`}
        className={styles.menuSheet}
        role="listbox"
        tabIndex={-1}
        aria-labelledby={`${id}-label`}
        aria-activedescendant={open ? `${id}-${options[active]!.id}` : undefined}
        hidden={!open}
        onKeyDown={onListKey}
      >
        {options.map((o, i) => (
          <li
            key={o.id}
            id={`${id}-${o.id}`}
            role="option"
            aria-selected={o.id === value}
            data-active={i === active ? '' : undefined}
            onPointerEnter={() => setActive(i)}
            onClick={() => pick(i)}
          >
            {o.label}
            <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
              <path d="M2.5 6.4 5 8.8 9.6 3.4" />
            </svg>
          </li>
        ))}
      </ul>
    </div>
  );
}
