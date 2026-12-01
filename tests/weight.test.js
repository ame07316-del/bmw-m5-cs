import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (relative) => readFileSync(path.join(root, relative), 'utf8');
const size = (relative) => statSync(path.join(root, relative)).size;

function walk(dir, files = []) {
  for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const relative = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(relative, files);
    else files.push(relative);
  }
  return files;
}

test('the page ships no 3D engine and no web fonts', () => {
  const pkg = JSON.parse(read('package.json'));
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const heavy of ['three', '@react-three/fiber', '@fontsource/cormorant-garamond', '@fontsource/manrope']) {
    assert.equal(dependencies[heavy], undefined, `${heavy} should not be a dependency`);
  }
  assert.equal(pkg.dependencies.react !== undefined, true);
});

test('no 3D models, textures or font files are left in the repo', () => {
  const files = walk('public').concat(walk('src'), walk('tests'));
  const offenders = files.filter((file) => /\.(glb|gltf|bin|ktx2|hdr|woff2?|ttf|otf)$/i.test(file));
  assert.deepEqual(offenders, []);
  const sourceAssets = path.join(root, 'assets');
  assert.deepEqual(existsSync(sourceAssets) ? walk('assets') : [], [], 'the 48 MB source model folder is gone');
});

test('the whole public folder stays under a quarter of a megabyte', () => {
  const total = walk('public').reduce((sum, file) => sum + size(file), 0);
  assert.ok(total < 260_000, `public weighs ${total} bytes`);
  assert.ok(size('public/images/m4-car.webp') < 45_000, 'the hero photograph is compressed');
  assert.ok(size('public/images/m4-car-480.webp') < 25_000, 'the phone photograph is smaller still');
  for (const clip of ['public/audio/m4-start.mp3', 'public/audio/m4-rev.mp3']) {
    assert.ok(size(clip) < 120_000, `${clip} is small`);
  }
});

test('the hero image is preloaded with its responsive sizes', () => {
  const html = read('index.html');
  assert.match(html, /rel="preload"[\s\S]{0,200}as="image"/);
  assert.match(html, /m4-car\.webp/);
  assert.match(html, /imagesrcset="[^"]*m4-car-480\.webp 480w/);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /name="theme-color"/);
});

test('the stylesheet uses system fonts and never a network font', () => {
  const css = read('src/style.css');
  assert.doesNotMatch(css, /@font-face/);
  assert.doesNotMatch(css, /fonts\.googleapis|fonts\.gstatic/);
  assert.match(css, /--serif:/);
});

test('the engine sound is only built on a tap, not on import', () => {
  const app = read('src/App.jsx');
  assert.match(app, /new Engine\(\)/);
  assert.doesNotMatch(app, /preload="auto"/);
});
