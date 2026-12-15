import { selection } from '@content/projects/selection';

/** A refresh can replace a drawing without changing the calendar date.
 * Keep the illustrated captions and the optional search index in sync. */
export function matchesEdition(snapshot: {
  read: string;
  projects: readonly { facts: { repo: string }; at: string }[];
}) {
  if (snapshot.read !== selection.date) return false;
  const projects = Object.entries(selection.projects);
  if (snapshot.projects.length !== projects.length) return false;
  return projects.every(([repo, { at }]) =>
    snapshot.projects.some((project) => project.facts.repo === repo && project.at === at),
  );
}
