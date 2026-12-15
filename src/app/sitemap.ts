import type { MetadataRoute } from 'next';
import { home } from '@content/pages/home';
import { journal } from '@content/journal';
import { entries } from '@/features/writing/journal';
import snapshot from '@content/projects/snapshot.json';
import { allNotes } from '@/features/writing/notes';
import { resume } from '@/features/resume/resume';
import { absolute } from '@/lib/seo';

/** /sitemap.xml: every page and the JSON Resume; never the 404 or the old addresses (nor /resume.pdf, which
 *  forwards to his career-kit PDF off the site). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const notes = (await allNotes()).filter((note) => !note.draft);
  const workDates = [snapshot.read, ...notes.map((n) => n.modified ?? n.published)];
  const latest = entries(journal)[0]?.date;
  const changed = resume.meta.lastModified;
  return [
    { url: absolute('/'), lastModified: home.meta.modified },
    { url: absolute('/about/'), lastModified: home.meta.modified },
    { url: absolute('/work/'), lastModified: workDates.sort().at(-1)! },
    { url: absolute('/writing/'), lastModified: latest ?? home.meta.modified },
    ...notes.map((n) => ({ url: absolute(n.href), lastModified: n.modified ?? n.published })),
    { url: absolute('/resume/'), lastModified: changed },
    { url: absolute('/contact/'), lastModified: home.meta.modified },
    { url: absolute('/resume.json'), lastModified: changed },
  ];
}
