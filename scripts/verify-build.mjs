import { createHash } from 'node:crypto';
import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = path.join(projectRoot, 'dist');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function exists(relativePath) {
  try { await access(path.join(outputRoot, relativePath)); return true; }
  catch { return false; }
}

async function collectFiles(directory = outputRoot) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectFiles(absolute));
    else files.push(path.relative(outputRoot, absolute).split(path.sep).join('/'));
  }
  return files;
}

const index = await readFile(path.join(outputRoot, 'index.html'), 'utf8');
const worker = await readFile(path.join(outputRoot, 'sw.js'), 'utf8');
const buildInfo = JSON.parse(await readFile(path.join(outputRoot, 'build-info.json'), 'utf8'));

assert(!index.includes('?v='), 'Generated index still contains a manually maintained query version.');
assert(!index.includes('content="dev"'), 'Generated index still reports the dev build.');
assert(index.includes(`content="${buildInfo.displayBuildId}"`), 'Index and build-info.json disagree about the build ID.');
assert(worker.includes(`const BUILD_ID = ${JSON.stringify(buildInfo.buildId)};`), 'Service Worker and build-info.json disagree about the build ID.');

const precacheMatch = worker.match(/const PRECACHE_URLS = (\[[\s\S]*?\]);/);
assert(precacheMatch, 'Could not read the generated precache list.');
const precacheUrls = JSON.parse(precacheMatch[1]);
for (const url of precacheUrls) {
  const relativePath = url.replace(/^\.\//, '');
  assert(await exists(relativePath), `Precached file does not exist: ${url}`);
}

const runtimeReferences = [...index.matchAll(/(?:href|src)="([^"]+)"/g)].map(match => match[1]);
for (const reference of runtimeReferences) {
  if (/^(?:https?:|data:|#)/.test(reference)) continue;
  assert(await exists(reference), `Index references a missing file: ${reference}`);
}

const files = await collectFiles();
for (const relativePath of files) {
  const match = relativePath.match(/\.([a-f0-9]{12})\.(?:css|js|webp|png|webmanifest)$/);
  if (!match) continue;
  const content = await readFile(path.join(outputRoot, relativePath));
  const actual = createHash('sha256').update(content).digest('hex').slice(0, 12);
  assert(actual === match[1], `Content hash does not match file contents: ${relativePath}`);
}

const generatedGame = files.find(file => /^game\.[a-f0-9]{12}\.js$/.test(file));
assert(generatedGame, 'Fingerprinted game JavaScript is missing.');
const game = await readFile(path.join(outputRoot, generatedGame), 'utf8');
for (const unversioned of ['assets/range.webp', 'assets/units.webp', 'assets/tank.webp']) {
  assert(!game.includes(`'${unversioned}'`), `Game still references an unversioned asset: ${unversioned}`);
}

console.log(`Verified build ${buildInfo.displayBuildId}: ${files.length} files, ${precacheUrls.length} precached.`);
