// Takes the screenshot of a mockup page: how the memento step (②) makes or changes a mockup of the memento. The step
// writes the page as a throwaway HTML file, outside the repository; only the PNG goes into the memento.
//
// The screenshot is taken as the visual conformance tests take theirs: Playwright Chromium (the version of factory.yaml,
// tools.playwright, which the test scripts of the memento pin too), headless, a 1280 x 800 viewport, device scale factor 1,
// the full page, once its fonts have loaded, on the Linux runner of the factory. So a page that the regenerated app
// draws the same way gives the same pixels. The font Inter is there in the weights 400 to 700 (from @fontsource/inter):
// the page asks for it with font-family. The page loads nothing from the network: what it needs is in the HTML.
//
// With --compare, it also compares the screenshot with another PNG, as the visual tests do (pixelmatch, threshold
// 0.05), and says how many pixels differ and where, and writes the diff image next to the HTML file. The memento step
// compares a changed mockup with the old one: they may differ only where the change is.
//
// The HTML file must be in the folder of mockup pages (the folder mockups of the folder of the factory, which is
// $RUNNER_TEMP/factory/mockups). The screenshot goes to a .png file in the memento folder (the folder of the top module
// of factory.yaml, relative to the root of the repository, where the command runs) or in the folder of mockup pages.
//
// Usage: node mockup.mjs <page.html> <screenshot.png> [--compare <png>]
// Runs from $RUNNER_TEMP/mockup-tools, where its packages are installed. Exit code: 0 done, 1 refused or failed.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const VIEWPORT = { width: 1280, height: 800 };
export const THRESHOLD = 0.05;
const WEIGHTS = [400, 500, 600, 700];

const inside = (folder, file) => {
  const rel = path.relative(folder, file);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
};

// The memento folder of the repository at root, from factory.yaml.
export function mementoFolder(root) {
  const factory = path.join(root, 'factory.yaml');
  const spec = existsSync(factory) ? readFileSync(factory, 'utf8').match(/^spec:\s*["']?(.+?)["']?\s*$/m)?.[1] : null;
  if (!spec) throw new Error('factory.yaml has no key spec: the memento folder is unknown');
  return path.resolve(root, path.dirname(spec));
}

// Checks the paths of a command; returns them resolved, or throws why they are refused.
export function checkPaths({ page, out, compare }, { pages, root }) {
  const pagesFolder = path.resolve(pages);
  const html = path.resolve(page);
  if (path.extname(html).toLowerCase() !== '.html') throw new Error(`${page}: the page must be an .html file`);
  if (!inside(pagesFolder, html)) throw new Error(`${page}: the page must be in the folder of mockup pages ${pagesFolder}`);
  if (!existsSync(html)) throw new Error(`${page} does not exist`);

  const memento = mementoFolder(root);
  const png = path.resolve(root, out);
  if (path.extname(png).toLowerCase() !== '.png') throw new Error(`${out}: the screenshot must be a .png file`);
  if (!inside(memento, png) && !inside(pagesFolder, png)) {
    throw new Error(`${out}: the screenshot goes to the memento folder ${path.relative(root, memento)} or to ${pagesFolder}`);
  }
  // A link on the way must not lead out of those folders.
  mkdirSync(path.dirname(png), { recursive: true });
  const real = realpathSync(path.dirname(png));
  if (!inside(realpathSync(memento), path.join(real, 'x')) && !inside(realpathSync(pagesFolder), path.join(real, 'x'))) {
    throw new Error(`${out} leads out of the memento folder`);
  }
  const other = compare ? path.resolve(root, compare) : null;
  if (other && !existsSync(other)) throw new Error(`${compare} does not exist`);
  return { html, png, other, pagesFolder };
}

// The CSS that makes Inter of @fontsource/inter available to the page.
export function fontFaces(fontsFolder) {
  return WEIGHTS.flatMap((weight) =>
    ['latin', 'latin-ext'].map((subset) => {
      const file = path.join(fontsFolder, `inter-${subset}-${weight}-normal.woff2`);
      return `@font-face{font-family:'Inter';font-style:normal;font-weight:${weight};font-display:block;src:url('${pathToFileURL(file)}') format('woff2');}`;
    })).join('\n');
}

// The box around the differing pixels of a pixelmatch diff image (red pixels), or null.
export function diffBox(data, width, height) {
  let box = null;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      if (data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 0) {
        box = box ?? { x0: x, y0: y, x1: x, y1: y };
        box.x0 = Math.min(box.x0, x); box.y0 = Math.min(box.y0, y);
        box.x1 = Math.max(box.x1, x); box.y1 = Math.max(box.y1, y);
      }
    }
  }
  return box;
}

async function render(html, png, fontsFolder) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
    await page.route('**/*', (route) => (/^(file|data):/.test(route.request().url()) ? route.continue() : route.abort()));
    await page.goto(pathToFileURL(html).href);
    await page.addStyleTag({ content: fontFaces(fontsFolder) });
    await page.evaluate(async () => {
      // A font face of the page itself that points to the network fails to load; the faces above stand in.
      await Promise.allSettled([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 16px Inter`)));
      await document.fonts.ready.catch(() => {});
    });
    await page.screenshot({ path: png, fullPage: true });
  } finally {
    await browser.close();
  }
}

async function compareImages(png, before, name, diffFile) {
  const { PNG } = await import('pngjs');
  const { default: pixelmatch } = await import('pixelmatch');
  const a = PNG.sync.read(readFileSync(png));
  const b = PNG.sync.read(before);
  if (a.width !== b.width || a.height !== b.height) {
    return `The sizes differ: the screenshot is ${a.width} x ${a.height}, ${name} is ${b.width} x ${b.height}.`;
  }
  const diff = new PNG({ width: a.width, height: a.height });
  const n = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: THRESHOLD });
  writeFileSync(diffFile, PNG.sync.write(diff));
  const share = ((100 * n) / (a.width * a.height)).toFixed(3);
  const box = diffBox(diff.data, a.width, a.height);
  return n === 0
    ? `No pixel differs from ${name}.`
    : `${n} pixels (${share}%) differ from ${name}, within x ${box.x0}-${box.x1}, y ${box.y0}-${box.y1}. Diff image (differences in red): ${diffFile}`;
}

async function main(argv) {
  const args = [...argv];
  let compare = null;
  const at = args.indexOf('--compare');
  if (at >= 0) [, compare] = args.splice(at, 2);
  const [page, out, ...rest] = args;
  if (!page || !out || rest.length || (at >= 0 && !compare)) {
    throw new Error('usage: mockup.mjs <page.html> <screenshot.png> [--compare <png>]');
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  const pages = process.env.MOCKUP_PAGES ?? path.resolve(here, '../factory/mockups');
  const { html, png, other, pagesFolder } = checkPaths({ page, out, compare }, { pages, root: process.cwd() });
  // Read first: the screenshot may replace the very file it is compared with.
  const before = other ? readFileSync(other) : null;
  await render(html, png, path.join(here, 'node_modules/@fontsource/inter/files'));
  const { PNG } = await import('pngjs');
  const { width, height } = PNG.sync.read(readFileSync(png));
  console.log(`Wrote ${path.relative(process.cwd(), png) || png} (${width} x ${height}).`);
  if (other) {
    const diffFile = path.join(pagesFolder, `diff-${path.basename(png)}`);
    console.log(await compareImages(png, before, compare, diffFile));
  }
}

if (process.argv[1]?.endsWith('mockup.mjs')) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`mockup: ${error.message}`);
    process.exit(1);
  });
}
