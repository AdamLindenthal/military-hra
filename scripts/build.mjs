import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = path.join(projectRoot, 'dist');

function discoverBuildId() {
  if (process.env.BUILD_ID) return process.env.BUILD_ID;
  try {
    return execFileSync('git', ['rev-parse', '--verify', 'HEAD'], {
      cwd: projectRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
  } catch {
    return `local-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`;
  }
}

function safeBuildId(value) {
  const safe = value.toLowerCase().replace(/[^a-z0-9._-]/g, '-').slice(0, 40);
  if (!safe) throw new Error('BUILD_ID must contain at least one letter or number.');
  return safe;
}

function digest(content) {
  return createHash('sha256').update(content).digest('hex').slice(0, 12);
}

function fingerprintedPath(relativePath, content) {
  const parsed = path.posix.parse(relativePath);
  return path.posix.join(parsed.dir, `${parsed.name}.${digest(content)}${parsed.ext}`);
}

async function emit(relativePath, content) {
  const destination = path.join(outputRoot, relativePath);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, content);
}

async function read(relativePath) {
  return readFile(path.join(projectRoot, relativePath));
}

async function emitFingerprinted(relativePath, transform) {
  const source = await read(relativePath);
  const content = transform ? await transform(source) : source;
  const outputPath = fingerprintedPath(relativePath, content);
  await emit(outputPath, content);
  return outputPath;
}

function replaceRequired(source, search, replacement, label) {
  if (!source.includes(search)) throw new Error(`Build marker not found: ${label}`);
  return source.replace(search, replacement);
}

const buildId = safeBuildId(discoverBuildId());
const displayBuildId = /^[a-f0-9]{40}$/.test(buildId) ? buildId.slice(0, 12) : buildId;
await rm(outputRoot, { recursive: true, force: true });
await mkdir(outputRoot, { recursive: true });

const assets = {};
for (const relativePath of [
  'assets/range.webp',
  'assets/units.webp',
  'assets/tank.webp',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png'
]) {
  assets[relativePath] = await emitFingerprinted(relativePath);
}

const cssPath = await emitFingerprinted('styles.css');
const gamePath = await emitFingerprinted('game.js', sourceBuffer => {
  let source = sourceBuffer.toString('utf8');
  for (const relativePath of ['assets/range.webp', 'assets/units.webp', 'assets/tank.webp']) {
    source = replaceRequired(source, `'${relativePath}'`, `'${assets[relativePath]}'`, relativePath);
  }
  return source;
});

const manifestPath = await emitFingerprinted('manifest.webmanifest', sourceBuffer => {
  const manifest = JSON.parse(sourceBuffer.toString('utf8'));
  for (const icon of manifest.icons) {
    const original = icon.src;
    if (!assets[original]) throw new Error(`Manifest asset not emitted: ${original}`);
    icon.src = assets[original];
  }
  return `${JSON.stringify(manifest, null, 2)}\n`;
});

let index = (await read('index.html')).toString('utf8');
index = replaceRequired(index, 'content="dev"', `content="${displayBuildId}"`, 'app build meta');
index = replaceRequired(index, 'href="manifest.webmanifest"', `href="${manifestPath}"`, 'manifest link');
index = replaceRequired(index, 'href="assets/icons/icon-192.png"', `href="${assets['assets/icons/icon-192.png']}"`, 'favicon link');
index = replaceRequired(index, 'href="styles.css"', `href="${cssPath}"`, 'stylesheet link');
index = replaceRequired(index, 'src="game.js"', `src="${gamePath}"`, 'game script');
await emit('index.html', index);

const buildInfo = `${JSON.stringify({ buildId, displayBuildId, builtAt: new Date().toISOString() }, null, 2)}\n`;
await emit('build-info.json', buildInfo);

const precacheUrls = [
  './index.html',
  `./${cssPath}`,
  `./${gamePath}`,
  `./${manifestPath}`,
  ...Object.values(assets).map(asset => `./${asset}`),
  './build-info.json'
];
let worker = (await read('sw.js')).toString('utf8');
worker = replaceRequired(worker, "const BUILD_ID = 'dev';", `const BUILD_ID = ${JSON.stringify(buildId)};`, 'service worker build ID');
const precacheBlock = /\/\* BUILD:PRECACHE:START \*\/[\s\S]*?\/\* BUILD:PRECACHE:END \*\//;
if (!precacheBlock.test(worker)) throw new Error('Service worker precache markers not found.');
worker = worker.replace(precacheBlock, `/* BUILD:PRECACHE:START */\nconst PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};\n/* BUILD:PRECACHE:END */`);
await emit('sw.js', worker);
await emit('.nojekyll', '');

console.log(`Built ${displayBuildId} into dist/ (${precacheUrls.length} precached files).`);
