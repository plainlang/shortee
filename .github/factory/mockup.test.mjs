// Tests of mockup.mjs without a browser: the paths it accepts, the fonts it gives the page, the box of a diff.
// Run: node --test .github/factory/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkPaths, fontFaces, diffBox, mementoFolder } from './mockup.mjs';

function setup(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'mockup-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(path.join(root, 'factory.yaml'), 'spec: memento/app.plain\n');
  mkdirSync(path.join(root, 'memento/resources/design'), { recursive: true });
  writeFileSync(path.join(root, 'memento/resources/design/home.png'), 'png');
  const pages = path.join(root, 'temp/mockups');
  mkdirSync(pages, { recursive: true });
  writeFileSync(path.join(pages, 'home.html'), '<p>home</p>');
  return { root, pages, opts: { root, pages } };
}

test('the memento folder comes from factory.yaml', (t) => {
  const { root } = setup(t);
  assert.equal(mementoFolder(root), path.join(root, 'memento'));
});

test('a page of the folder of mockup pages goes to a PNG in the memento or in that folder', (t) => {
  const { root, pages, opts } = setup(t);
  const page = path.join(pages, 'home.html');
  const a = checkPaths({ page, out: 'memento/resources/design/home.png', compare: 'memento/resources/design/home.png' }, opts);
  assert.equal(a.png, path.join(root, 'memento/resources/design/home.png'));
  assert.equal(a.other, path.join(root, 'memento/resources/design/home.png'));
  const b = checkPaths({ page, out: path.join(pages, 'draft.png') }, opts);
  assert.equal(b.png, path.join(pages, 'draft.png'));
  assert.equal(b.other, null);
  // A new folder in the memento is made.
  checkPaths({ page, out: 'memento/resources/design/new/page.png' }, opts);
});

test('other paths are refused', (t) => {
  const { root, pages, opts } = setup(t);
  const page = path.join(pages, 'home.html');
  writeFileSync(path.join(root, 'elsewhere.html'), '<p>x</p>');
  const refused = [
    [{ page: path.join(root, 'elsewhere.html'), out: 'memento/a.png' }, /in the folder of mockup pages/],
    [{ page: path.join(pages, 'missing.html'), out: 'memento/a.png' }, /does not exist/],
    [{ page: path.join(pages, 'home.htm'), out: 'memento/a.png' }, /\.html file/],
    [{ page, out: 'memento/a.jpg' }, /\.png file/],
    [{ page, out: 'src/a.png' }, /memento folder memento or to/],
    [{ page, out: 'memento/../a.png' }, /memento folder memento or to/],
    [{ page, out: 'memento/a.png', compare: 'memento/none.png' }, /does not exist/],
  ];
  for (const [args, why] of refused) assert.throws(() => checkPaths(args, opts), why, JSON.stringify(args));
  symlinkSync(root, path.join(root, 'memento/out'));
  assert.throws(() => checkPaths({ page, out: 'memento/out/a.png' }, opts), /leads out of the memento folder/);
});

test('the page gets Inter in the weights 400 to 700', () => {
  const css = fontFaces('/tools/node_modules/@fontsource/inter/files');
  for (const weight of [400, 500, 600, 700]) {
    assert.match(css, new RegExp(`font-weight:${weight};font-display:block;src:url\\('file:///tools/node_modules/@fontsource/inter/files/inter-latin-${weight}-normal\\.woff2'\\)`));
  }
  assert.equal(css.split('@font-face').length - 1, 8);
});

test('diffBox finds the box of the red pixels', () => {
  const width = 4, height = 3;
  const data = new Uint8Array(4 * width * height).fill(200);
  const red = (x, y) => data.set([255, 0, 0, 255], 4 * (y * width + x));
  assert.equal(diffBox(data, width, height), null);
  red(1, 0); red(2, 2);
  assert.deepEqual(diffBox(data, width, height), { x0: 1, y0: 0, x1: 2, y1: 2 });
});
