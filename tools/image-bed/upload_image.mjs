#!/usr/bin/env node

import { access, copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import { existsSync } from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";

const args = parseArgs(process.argv.slice(2));

if (args.help || args.h) {
  printHelp();
  process.exit(0);
}

const server = normalizeServer(args.server || process.env.PICGO_SERVER_URL || "http://127.0.0.1:36677");

if (args.checkServer) {
  await checkServer(server);
  process.exit(0);
}

const sourceImage = args.image ? resolveMigratedPath(args.image) : "";
if (!sourceImage) fail("Missing --image.");
await assertReadableFile(sourceImage);

const projectDir = args.project ? resolveMigratedPath(args.project) : "";
const alt = args.alt || basename(sourceImage, extname(sourceImage));
const localImage = projectDir
  ? await copyIntoProject(sourceImage, projectDir, args.name)
  : sourceImage;

const remoteUrl = await uploadWithPicGo(server, localImage);
const markdownImage = `![${alt}](${remoteUrl})`;

const markdownPath = args.markdown
  ? resolveMigratedPath(resolveMaybeProjectPath(args.markdown, projectDir))
  : "";
const mode = args.mode || "none";

if (markdownPath) {
  if (mode === "append") {
    await appendMarkdown(markdownPath, markdownImage);
  } else if (mode === "replace") {
    if (!args.replace) fail("--mode replace requires --replace <old-link-or-path>.");
    await replaceMarkdown(markdownPath, args.replace, remoteUrl);
  } else if (mode !== "none") {
    fail(`Unsupported --mode '${mode}'. Use none, append, or replace.`);
  }
}

if (args.record || args.plan) {
  const planPath = args.plan
    ? resolveMigratedPath(resolveMaybeProjectPath(args.plan, projectDir))
    : projectDir
      ? await defaultProjectRecordPath(projectDir)
      : "";
  if (!planPath) fail("--record requires --project or --plan.");
  await appendPlanRecord(planPath, {
    alt,
    localImage,
    remoteUrl,
    markdownPath,
  });
}

console.log(JSON.stringify({
  success: true,
  picgo_server: server,
  local_path: localImage,
  remote_url: remoteUrl,
  markdown: markdownImage,
  markdown_file: markdownPath || null,
  markdown_mode: markdownPath ? mode : null,
}, null, 2));

function parseArgs(argv) {
  const parsed = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (["help", "h", "check-server", "record"].includes(arg.slice(2))) {
      parsed[key] = true;
    } else {
      parsed[key] = argv[i + 1];
      i += 1;
    }
  }
  return parsed;
}

function normalizeServer(value) {
  return String(value || "").replace(/\/$/, "");
}

// Old commands may still pass 02-项目/ or 05-资产/ paths after the
// numbered roots were moved. Keep a still-existing legacy root authoritative;
// otherwise redirect only when the matching migrated root exists.
function resolveMigratedPath(value) {
  const absolute = resolve(value);
  for (const [legacyName, currentName] of [["02-项目", "projects"], ["05-资产", "assets"]]) {
    const marker = `${sep}${legacyName}${sep}`;
    const index = absolute.indexOf(marker);
    if (index === -1) continue;
    const root = absolute.slice(0, index);
    const legacyRoot = join(root, legacyName);
    const currentRoot = join(root, currentName);
    if (existsSync(legacyRoot) || !existsSync(currentRoot)) return absolute;
    return join(currentRoot, absolute.slice(index + marker.length));
  }
  return absolute;
}

async function checkServer(base) {
  const url = `${base}/upload`;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ list: [] }),
    });
    console.log(JSON.stringify({
      success: true,
      reachable: true,
      picgo_server: base,
      upload_endpoint: url,
      http_status: response.status,
      note: "PicGo may return an error for an empty upload list; this command only checks that the local server is reachable.",
    }, null, 2));
  } catch (error) {
    fail(`PicGo server is not reachable at ${base}. Is PicGo running with server enabled? ${error.message}`);
  }
}

async function assertReadableFile(path) {
  await access(path, constants.R_OK).catch(() => fail(`Image is not readable: ${path}`));
  const info = await stat(path);
  if (!info.isFile()) fail(`Image path is not a file: ${path}`);
}

async function copyIntoProject(source, project, requestedName) {
  const legacyOutput = join(project, "产出");
  const hasLegacyOutput = await access(legacyOutput).then(() => true).catch(() => false);
  const imagesDir = join(project, hasLegacyOutput ? "产出/images" : "images");
  await mkdir(imagesDir, { recursive: true });
  const safeName = sanitizeFileName(requestedName || basename(source));
  const target = await nextAvailablePath(join(imagesDir, safeName), source);
  if (resolve(source) !== resolve(target)) {
    await copyFile(source, target);
  }
  return target;
}

async function nextAvailablePath(target, source) {
  try {
    const targetInfo = await stat(target);
    const sourceInfo = await stat(source);
    if (targetInfo.dev === sourceInfo.dev && targetInfo.ino === sourceInfo.ino) return target;
  } catch {
    return target;
  }

  const ext = extname(target);
  const stem = target.slice(0, -ext.length);
  for (let i = 1; i < 1000; i += 1) {
    const candidate = `${stem}-${i}${ext}`;
    try {
      await access(candidate, constants.F_OK);
    } catch {
      return candidate;
    }
  }
  fail(`Cannot find an available output filename near ${target}`);
}

function sanitizeFileName(name) {
  const ext = extname(name);
  const stem = basename(name, ext)
    .replace(/[\\/:*?"<>|#%{}^~[\]`]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    || "image";
  return `${stem}${ext || ".png"}`;
}

async function uploadWithPicGo(base, imagePath) {
  const response = await fetch(`${base}/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ list: [imagePath] }),
  }).catch((error) => {
    fail(`PicGo upload request failed: ${error.message}`);
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success === false) {
    fail(`PicGo upload failed: ${data?.message || data?.error || response.statusText}`);
  }

  const url = extractUrl(data);
  if (!url) fail(`PicGo upload returned no URL: ${JSON.stringify(data)}`);
  return url;
}

function extractUrl(data) {
  const result = data?.result;
  if (typeof result === "string" && result.startsWith("http")) return result;
  if (Array.isArray(result)) {
    for (const item of result) {
      if (typeof item === "string" && item.startsWith("http")) return item;
      if (typeof item?.imgUrl === "string" && item.imgUrl.startsWith("http")) return item.imgUrl;
      if (typeof item?.url === "string" && item.url.startsWith("http")) return item.url;
    }
  }
  const candidates = [data?.url, data?.imgUrl, data?.data?.url, data?.data?.imgUrl];
  return candidates.find((value) => typeof value === "string" && value.startsWith("http")) || "";
}

function resolveMaybeProjectPath(value, project) {
  if (isAbsolute(value)) return value;
  if (project) return resolve(project, value);
  return resolve(value);
}

async function defaultProjectRecordPath(project) {
  const legacyOutput = join(project, "产出");
  const hasLegacyOutput = await access(legacyOutput).then(() => true).catch(() => false);
  return hasLegacyOutput
    ? join(legacyOutput, "配图方案.md")
    : join(project, "项目.md");
}

async function appendMarkdown(file, snippet) {
  const current = await readFile(file, "utf8").catch(() => "");
  const next = `${current.replace(/\s*$/, "")}\n\n${snippet}\n`;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, next);
}

async function replaceMarkdown(file, oldValue, remoteUrl) {
  const current = await readFile(file, "utf8");
  if (!current.includes(oldValue)) fail(`Markdown file does not contain replace target: ${oldValue}`);
  await writeFile(file, current.split(oldValue).join(remoteUrl));
}

async function appendPlanRecord(file, record) {
  const fallback = basename(file) === "项目.md" ? "# 项目\n" : "# 配图方案\n";
  const current = await readFile(file, "utf8").catch(() => fallback);
  const localDisplay = relative(dirname(file), record.localImage).replace(/\\/g, "/");
  const markdownDisplay = record.markdownPath
    ? relative(dirname(file), record.markdownPath).replace(/\\/g, "/")
    : "";
  const entry = [
    "",
    "## 图床上传记录",
    "",
    `- 图片说明：${record.alt}`,
    `- 本地备份：${localDisplay}`,
    `- 图床链接：${record.remoteUrl}`,
    markdownDisplay ? `- 写入正文：${markdownDisplay}` : "- 写入正文：未自动写入",
    `- 上传时间：${new Date().toISOString()}`,
    "",
  ].join("\n");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${current.replace(/\s*$/, "")}\n${entry}`);
}

function fail(message) {
  console.error(JSON.stringify({ success: false, error: message }, null, 2));
  process.exit(1);
}

function printHelp() {
  console.log(`Usage:
  node tools/image-bed/upload_image.mjs --image IMAGE --project PROJECT [--alt ALT] [--record]
  node tools/image-bed/upload_image.mjs --image IMAGE --project PROJECT --markdown 正文.md --mode append --alt ALT --record
  node tools/image-bed/upload_image.mjs --image IMAGE --project OLD_PROJECT --markdown 产出/文章草稿.md --mode replace --replace images/old.png
  node tools/image-bed/upload_image.mjs --check-server

Options:
  --image          Source image path.
  --project        Project directory. New projects use PROJECT/images/; older projects with 产出/ keep PROJECT/产出/images/.
  --name           Optional local backup filename under the project's images folder.
  --alt            Markdown alt text.
  --markdown       Markdown file to update. Relative paths resolve from --project when provided.
  --mode           none | append | replace. Default: none.
  --replace        Existing Markdown link/path to replace when --mode replace is used.
  --record         Append a record to 项目.md or the legacy 产出/配图方案.md. Requires --project unless --plan is provided.
  --plan           Explicit 配图方案.md path for --record.
  --server         PicGo server URL. Default: PICGO_SERVER_URL or http://127.0.0.1:36677.
  --check-server   Check whether PicGo local server is reachable.
`);
}
