import type { PageWords } from './types';

/**
 * The Résumé (/resume/): its facts live in content/resume.json, which follows Jack's own résumé (resume_ats.tex in
 * his career-kit repository) word for word; its PDF is that résumé's own, linked where it lives (`pdfHref`). This
 * file holds the page's own words: the section names are his résumé's.
 */
export const resumePage = {
  meta: {
    title: 'Qijin (Jack) Xu · Résumé',
    description:
      'Résumé of Qijin (Jack) Xu, Lead AI/ML Architect at CGI: LLM agents, RAG, data engineering, and cloud. On the web, as a PDF and as JSON.',
  },
  /** The page title beside his name and current role. */
  title: 'Résumé',
  /** From content/resume.json meta.lastModified. */
  updated: 'Updated',
  pdf: 'View PDF',
  print: 'Print',
  timeline: 'Timeline',
  returnToTimeline: 'Back to timeline',
  /**
   * His résumé's own PDF, in his career-kit repository: the button opens it, and the site's old /resume.pdf address
   * forwards to it (src/lib/redirects.ts). His call, 2026-12-02: "right now just link it", knowing that repository's
   * public history holds the old résumé's phone number and that the PDF's header names his city; he is updating it.
   */
  pdfHref: 'https://github.com/Freedom-Jack/career-kit/blob/resume-pdf/QijinXu_Resume.pdf',
  json: 'JSON Resume',
  /** his résumé's own section names, in its order */
  sections: {
    summary: 'Summary',
    skills: 'Technical Skills',
    experience: 'Experience',
    education: 'Education',
    certifications: 'Certifications',
  },
  award: 'CGI Impact Award',
  present: 'Present',
  /** "GPA: 3.9/4.0", first of the honours line. */
  gpa: 'GPA: {score}',
} satisfies PageWords & Record<string, unknown>;
