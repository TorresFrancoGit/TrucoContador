import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  assert.deepEqual(
    [...buf.subarray(0, 8)],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    `${filePath} must be a valid PNG`,
  );
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

// 1. Verify dist/index.html & linked assets exist
const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
assert.match(indexHtml, /rel="manifest"\s+href="\/manifest\.webmanifest"/);
assert.match(indexHtml, /rel="apple-touch-icon"/);

const assetUrls = [...indexHtml.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1]);
assert.ok(assetUrls.length >= 5, 'index.html should link manifest, icons, css and js');
for (const url of assetUrls) {
  const target = path.join(distDir, url.slice(1));
  assert.ok(fs.existsSync(target), `Referenced asset missing in dist: ${url}`);
}

// 2. Verify manifest.webmanifest structure & icons
const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.start_url, '/');
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);

let has192 = false;
let has512 = false;
let hasMaskable = false;
for (const icon of manifest.icons) {
  const iconFile = path.join(distDir, icon.src.replace(/^\//, ''));
  assert.ok(fs.existsSync(iconFile), `Manifest icon missing: ${icon.src}`);
  const { width, height } = readPngDimensions(iconFile);
  const [expectedW, expectedH] = icon.sizes.split('x').map(Number);
  assert.equal(width, expectedW, `${icon.src} width mismatch`);
  assert.equal(height, expectedH, `${icon.src} height mismatch`);
  if (expectedW === 192) has192 = true;
  if (expectedW === 512 && icon.purpose === 'any') has512 = true;
  if (expectedW === 512 && icon.purpose === 'maskable') hasMaskable = true;
}
assert.ok(has192 && has512 && hasMaskable, 'Manifest must include 192, 512, and maskable 512 icons');

// 3. Verify apple-touch-icon PNG integrity
const appleDims = readPngDimensions(path.join(distDir, 'icons', 'apple-touch-icon.png'));
assert.deepEqual(appleDims, { width: 180, height: 180 });

// 4. Verify Service Worker syntax compiles cleanly
const swCode = fs.readFileSync(path.join(distDir, 'sw.js'), 'utf8');
new vm.Script(swCode, { filename: 'sw.js' });
assert.match(swCode, /precacheAppShell/);
assert.match(swCode, /\/manifest\.webmanifest/);

// 5. Verify vercel.json is valid JSON with SW headers
const vercelCfg = JSON.parse(fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8'));
assert.ok(
  vercelCfg.headers.some((h) => h.source === '/sw.js'),
  'vercel.json must configure no-cache headers for /sw.js',
);

console.log('✓ All PWA, bundle, icon, Service Worker, and Vercel config checks passed!');
