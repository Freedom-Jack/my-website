import { work } from '@content/pages/work';
import type { Project } from '@/features/projects/source';
import { personRef } from '@/lib/jsonld';
import { absolute } from '@/lib/seo';

/** Only the projects in the visible selection. The archived drafts have no claim metadata. */
export function collectionLd(projects: Project[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${absolute('/work/')}#page`,
    url: absolute('/work/'),
    name: work.meta.title,
    description: work.meta.description,
    inLanguage: 'en-CA',
    author: personRef,
    hasPart: projects.map((p) => ({
      '@type': 'SoftwareSourceCode',
      name: p.title,
      description: p.line,
      codeRepository: p.url,
      programmingLanguage: p.language ?? undefined,
      creator: personRef,
    })),
  };
}
