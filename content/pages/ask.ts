const northstar = 'What is Northstar?';
const evaluation = 'How do you evaluate agents?';
const languages = 'Which languages do you code in?';
const frameworks = 'What AI frameworks do you use?';
const benchmark = 'What is briefbench?';

export const ask = {
  title: 'Questions',
  hint: 'Search projects, essay headings and the résumé. Your question stays on this device.',
  label: 'Ask about the work',
  placeholder: 'Ask about the work',
  submit: 'Ask',
  clear: 'Clear',
  examples: [northstar, evaluation, languages],
  previous: 'Previous question',
  next: 'Ask next',
  read: 'Read “{title}”',
  section: 'Read the section “{title}”',
  fetching: 'Searching…',
  loading: 'Loading the model…',
  matching: 'Comparing passages…',
  optional: 'Search by meaning',
  size: '38 MB download',
  private: 'Personal details are outside this collection.',
  missing: 'No matches. Try a project name or a skill.',
  unavailable: 'The search text could not be loaded. Check your connection and try again.',
  failed: 'The model could not run. You can still search by keyword.',
  unsure: 'No close match by meaning.',
  matches: 'Matching passages',
  unnamedTips: 'This snapshot counts the three tips that helped but doesn’t name them.',
  nearest: 'Closest passage by meaning',
};

/** Prompts to offer beside an excerpt, by the section it came from.
 * Keep these aligned with the existing filed questions. */
export const followUps: Record<string, string[]> = {
  'row-northstar-agent-memory': [northstar, 'How far along is Northstar?', evaluation, benchmark],
  'row-briefbench': [benchmark, 'How many tips worked?', evaluation],
  'row-ai-stock-insight': [
    'What is Stock Insight?',
    'How often does Stock Insight check its sources?',
    'What data tools do you use?',
  ],
  'row-logic-foundry': ['What does Logic Foundry do?', 'How did Logic Foundry perform?', evaluation],
  'cv-exp-title': ['Have you built an email agent?', northstar, evaluation],
  'cv-skills-title': [frameworks, 'What data tools do you use?', 'What certifications do you have?'],
  'cv-certs-title': ['Which cloud platforms have you used?', frameworks],
  'cv-edu-title': ['What did you study?', languages, 'What academic honors did you receive?'],
  'cv-summary-title': [evaluation, 'How big is your team?'],
};
