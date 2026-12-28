#!/usr/bin/env node
import { access, copyFile, mkdtemp, readFile, rm, stat, constants } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [sourceArg, outputArg, ...extra] = process.argv.slice(2);
if (!sourceArg || !outputArg || extra.length || sourceArg === '--help') {
  console.log('Usage: node tools/local-illustration/render-svg.mjs <source.svg> <output.png>');
  console.log('Renders a self-contained SVG with local Chrome. No image service or network is used.');
  process.exit(sourceArg === '--help' ? 0 : 2);
}

const source = resolve(sourceArg);
const output = resolve(outputArg);
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

try {
  await access(chrome);
  const fileStat = await stat(source);
  if (fileStat.size > 20 * 1024 * 1024) throw new Error('SVG is over the 20 MiB local-render limit.');
  const svg = await readFile(source, 'utf8');
  const rootTag = svg.match(/<svg\b[^>]*xmlns=["']http:\/\/www\.w3\.org\/2000\/svg["'][^>]*>/i)?.[0];
  if (!rootTag) {
    throw new Error('Expected a standalone SVG root with the SVG namespace.');
  }
  const dimension = (name) => Number(rootTag.match(new RegExp(`\\b${name}=["']([0-9]+(?:\\.[0-9]+)?)(?:px)?["']`, 'i'))?.[1]);
  const width = dimension('width');
  const height = dimension('height');
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1 || width > 10000 || height > 10000) {
    throw new Error('Set explicit SVG width and height in pixels (1–10000) before rendering.');
  }
  const forbidden = [
    /<!doctype|<!entity/i,
    /<\s*(script|foreignObject)\b/i,
    /\son[a-z]+\s*=/i,
    /(?:href|src)\s*=\s*["']\s*(?!#)[^"']+/i,
    /url\s*\(\s*["']?\s*(?!#)/i,
    /@import|javascript\s*:/i,
  ];
  if (forbidden.some((pattern) => pattern.test(svg))) {
    throw new Error('SVG contains active content or an external reference; remove it before local rendering.');
  }

  const temporaryDir = await mkdtemp(join(dirname(output), '.render-svg-'));
  const temporaryPng = join(temporaryDir, 'render.png');
  try {
    await new Promise((resolvePromise, reject) => {
      const child = spawn(chrome, [
        '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--disable-background-networking',
        '--disable-sync', '--disable-extensions', '--no-first-run', '--no-default-browser-check',
        '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost', `--window-size=${width},${height}`,
        `--screenshot=${temporaryPng}`,
        pathToFileURL(source).href,
      ], { stdio: 'ignore' });
      child.once('error', reject);
      child.once('exit', (code) => code === 0 ? resolvePromise() : reject(new Error(`Chrome exited with status ${code}.`)));
    });
    const pngStat = await stat(temporaryPng);
    if (pngStat.size < 100) throw new Error('Chrome did not produce a valid PNG.');
    try {
      await copyFile(temporaryPng, output, constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code === 'EEXIST') {
        throw new Error('Output already exists; the original file was preserved. Choose a new output name.');
      }
      throw error;
    }
    console.log(`Rendered ${source} -> ${output} (${pngStat.size} bytes)`);
  } finally {
    await rm(temporaryDir, { recursive: true, force: true });
  }
} catch (error) {
  console.error(`Local SVG render failed: ${error.message}`);
  console.error('Keep and deliver the SVG on its own, or install/use a local Chrome-compatible renderer.');
  process.exitCode = 1;
}
