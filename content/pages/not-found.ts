import type { PageWords } from './types';

/** The 404: the lone peak, the path running into mist. noindex. */
export const notFoundPage = {
  meta: {
    title: 'Qijin (Jack) Xu · Page not found',
    description: 'This page doesn’t exist on Qijin Xu’s site.',
  },
  title: 'Page not found',
  line: 'This path ends here. Use the navigation above to choose another page.',
} satisfies PageWords & Record<string, unknown>;
