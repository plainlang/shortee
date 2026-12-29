// Writes the section Design of a pull request of the factory: every mockup (an image resource of the memento) that the
// change adds, changes or deletes, as it was before and as it is after, side by side. This is where a person sees the
// new look before trying the preview.
//
// The images come from the result of memento-check (check.json: its resources with `image`, as paths from the folder
// of the top module) and are shown from the repository at the commit before the change and at the commit of the pull
// request. It prints nothing when no image changed.
//
// Usage: node design-section.mjs <check.json> <commit before> <commit after>   (Markdown on stdout)
// Environment: GITHUB_REPOSITORY, GITHUB_SERVER_URL (default https://github.com).
import { readFileSync } from 'node:fs';
import path from 'node:path';

const KINDS = { new: 'new', changed: 'changed', deleted: 'deleted' };

export function designSection(check, before, after, { repo, server = 'https://github.com' }) {
  const images = (check.resources ?? []).filter((r) => r.image || /\.(png|jpe?g)$/i.test(r.file));
  if (!images.length) return '';
  const dir = path.posix.dirname(check.spec ?? '.');
  const url = (commit, file) => `${server}/${repo}/blob/${commit}/${path.posix.join(dir, file)}?raw=true`;
  const img = (commit, file, alt) => `<img src="${url(commit, file)}" alt="${alt}" width="420">`;
  const lines = [
    `${images.length === 1 ? 'One mockup' : `${images.length} mockups`} of the memento changed. The regenerated app must look like the mockups after the change: its visual tests compare them.`,
    '',
    '| Mockup | Before | After |',
    '|---|---|---|',
  ];
  for (const { file, kind } of [...images].sort((a, b) => a.file.localeCompare(b.file))) {
    const name = path.posix.basename(file).replace(/\.(png|jpe?g)$/i, '');
    const was = kind === 'new' ? '(none)' : img(before, file, `${name} before`);
    const is = kind === 'deleted' ? '(deleted)' : img(after, file, `${name} after`);
    lines.push(`| \`${name}\`<br>${KINDS[kind] ?? kind} | ${was} | ${is} |`);
  }
  return lines.join('\n');
}

if (process.argv[1]?.endsWith('design-section.mjs')) {
  const [checkFile, before, after] = process.argv.slice(2);
  if (!checkFile || !before || !after) {
    console.error('usage: design-section.mjs <check.json> <commit before> <commit after>');
    process.exit(2);
  }
  const text = designSection(JSON.parse(readFileSync(checkFile, 'utf8')), before, after, {
    repo: process.env.GITHUB_REPOSITORY,
    server: process.env.GITHUB_SERVER_URL || 'https://github.com',
  });
  if (text) console.log(text);
}
