import { home } from '@content/pages/home';
import { descriptions } from '@content/pages/llms';
import { site } from '@content/site';
import { openProjects } from '@/features/projects/source';
import { allNotes } from '@/features/writing/notes';
import { longDate } from '@/lib/dates';
import { plain } from '@/lib/markup';
import { absolute } from '@/lib/seo';

export const dynamic = 'force-static';

export async function GET() {
  const [open, notes] = await Promise.all([openProjects(), allNotes()]);
  const lines = [
    `# ${site.name}`,
    '',
    `> ${home.meta.description}`,
    '',
    '## Pages',
    ...site.nav.map(({ label, href }) => `- [${label}](${absolute(href)}) — ${descriptions[href]}`),
    '',
    `## Work as of ${longDate(open.read)}`,
    ...open.projects.map((p) => `- [${p.title}](${p.url}) — ${plain(p.line)}`),
    ...notes.filter((n) => !n.draft).map((n) => `- [${plain(n.title)}](${absolute(n.href)}) — ${plain(n.description)}`),
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' },
  });
}
