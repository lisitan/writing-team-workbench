import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const renderer = join(root, 'tools/local-illustration/render-svg.mjs');
const dir = await mkdtemp(join(tmpdir(), 'writing visual offline-'));
try {
  const source = join(dir, '中文例图.svg');
  const png = join(dir, '中文例图.png');
  await writeFile(source, '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#f5f1e8"/><text x="32" y="100" font-family="PingFang SC, sans-serif" font-size="42" fill="#172b4d">本地中文配图</text></svg>');
  const existing = Buffer.from('preserve the existing PNG exactly');
  await writeFile(png, existing);
  const collision = spawnSync(process.execPath, [renderer, source, png], { encoding: 'utf8' });
  assert.equal(collision.status, 1);
  assert.match(collision.stderr, /Output already exists; the original file was preserved/);
  assert.deepEqual(await readFile(png), existing);
  await unlink(png);
  const rendered = spawnSync(process.execPath, [renderer, source, png], { encoding: 'utf8' });
  assert.equal(rendered.status, 0, rendered.stderr);
  const bytes = await readFile(png);
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16), 640);
  assert.equal(bytes.readUInt32BE(20), 360);
  assert.ok((await stat(png)).size > 1000);

  const unsafe = join(dir, 'unsafe.svg');
  const unsafePng = join(dir, 'unsafe.png');
  await writeFile(unsafe, '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>fetch("https://example.invalid")</script></svg>');
  const rejected = spawnSync(process.execPath, [renderer, unsafe, unsafePng], { encoding: 'utf8' });
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /active content or an external reference/);
  const noChrome = spawnSync(process.execPath, [renderer, source, join(dir, 'no-chrome.png')], {
    encoding: 'utf8',
    env: { ...process.env, CHROME_PATH: join(dir, 'missing chrome') },
  });
  assert.equal(noChrome.status, 1);
  assert.match(noChrome.stderr, /Keep and deliver the SVG on its own/);
  console.log('Local illustration render passed: Chinese SVG -> 640×360 PNG; existing output is preserved; unsafe SVG is rejected.');
} finally {
  await rm(dir, { recursive: true, force: true });
}
