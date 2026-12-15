import { reviewing } from '../personal.ts';
import type { PageWords } from './types';

export const contact = {
  meta: {
    title: 'Qijin (Jack) Xu · Contact',
    description: 'Get in touch with Qijin Xu by email, on GitHub or on LinkedIn.',
  },
  title: 'Contact',
  intro: reviewing ? ['Tell me what you’re reading.', 'Or just say hello.'] : ['Get in touch with Qijin Xu.'],
  compose: 'Write an email',
  copyEmail: 'Copy email',
  copyProfile: 'Copy {profile} URL',
  profile: '{name} on {profile}',
  ways: { email: 'Email', linkedin: 'LinkedIn', github: 'GitHub' },
} satisfies PageWords & Record<string, unknown>;
