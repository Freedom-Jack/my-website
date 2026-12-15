/** Small actions shared by the contact sheet, project notes and long-form archive. */
export const clipboard = {
  done: 'Done',
  copy: 'Copy',
  copied: 'Copied',
  receipt: '{result}. {value}',
  manual: 'Copy this address',
  help: 'Automatic copy failed. Press Ctrl+C or Command+C, or hold the address and choose Copy.',
  for: '{action} for {subject}',
} as const;

export const coverActions = {
  label: 'Game artwork',
  tap: 'Tap a cover',
  browse: 'Slide or tap',
  help: 'Choose a cover',
  alt: 'Artwork for {name}',
  show: 'Show artwork for {name}',
  close: 'Close artwork',
  count: 'Show all {n} titles',
  hide: 'Hide titles',
  missing: 'Artwork unavailable',
  loading: 'Loading artwork…',
} as const;

export const motion = {
  pause: 'Pause motion',
  resume: 'Resume motion',
  hint: 'Pause the painting and illustrations on this device.',
  paused: 'The painting and illustrations are paused on this device.',
} as const;

export const navigation = {
  skip: 'Skip to content',
  label: 'Main',
} as const;

export const illustrations = {
  play: 'Play',
  stop: 'Stop',
  replay: 'Replay',
  label: '{action} {name} illustration',
  unavailable: 'Playback unavailable.',
  details: 'Explore the {name} illustration',
  hint: 'Use the arrow keys to move between labels. Press Enter to read a detail and Escape to clear the selection.',
  restore: 'Show the full caption',
  clear: 'Clear the diagram selection',
} as const;
