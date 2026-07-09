#!/usr/bin/env node

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const dir = process.argv[2] || process.env.WRITING_STYLE_SAMPLE_DIR || "";
const limit = Number(process.argv[3] || 20);

if (!dir) {
  console.error("Missing style sample directory. Pass it as the first argument or set WRITING_STYLE_SAMPLE_DIR.");
  process.exit(1);
}

const files = (await readdir(dir))
  .filter((name) => name.toLowerCase().endsWith(".html"))
  .sort()
  .slice(0, limit);

const samples = [];
for (const file of files) {
  const raw = await readFile(join(dir, file), "utf8");
  const title = extractTitle(raw) || file.replace(/\.html$/i, "");
  const text = htmlToText(raw);
  samples.push({
    file,
    title,
    opening: excerpt(text, 0, 220),
    turning_points: findSentences(text, ["但是", "后来", "直到", "真正", "为什么"]).slice(0, 5),
    takeaway_sentences: findSentences(text, ["本质", "关键", "所以", "真正", "一定"]).slice(0, 5),
    ending: excerpt(text, Math.max(0, text.length - 260), 260),
  });
}

console.log(JSON.stringify({
  source_dir: dir,
  total_files_seen: files.length,
  samples,
}, null, 2));

function extractTitle(html) {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  return title ? decodeEntities(stripTags(title)).trim() : "";
}

function htmlToText(html) {
  return decodeEntities(
    stripTags(
      html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>|<\/div>|<\/h[1-6]>/gi, "\n"),
    ),
  )
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripTags(text) {
  return text.replace(/<[^>]+>/g, "");
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function findSentences(text, markers) {
  const parts = text
    .split(/(?<=[。！？!?])\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12 && s.length <= 120);
  return parts.filter((sentence) => markers.some((m) => sentence.includes(m)));
}

function excerpt(text, start, length) {
  return text.slice(start, start + length).trim();
}
