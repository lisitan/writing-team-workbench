#!/usr/bin/env node

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, extname, resolve } from "node:path";

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  printHelp();
  process.exit(0);
}

await loadLocalImageEnv();

if (args.checkConfig) {
  console.log(JSON.stringify({
    provider: args.provider || process.env.WRITING_IMAGE_PROVIDER || guessProvider(),
    configured: {
      apimart: Boolean(process.env.APIMART_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
      fal: Boolean(process.env.FAL_KEY || process.env.FAL_API_KEY),
    },
    credential_values_redacted: true,
  }, null, 2));
  process.exit(0);
}

const promptFile = args.promptFile || "";
const prompt = args.prompt || (promptFile ? await readFile(promptFile, "utf8") : "");
const aspectRatio = normalizeAspect(args.aspectRatio || args.aspect || "landscape");
const outputPath = args.outputPath || args.output || "";
const provider = (args.provider || process.env.WRITING_IMAGE_PROVIDER || guessProvider()).toLowerCase();
const explicitReferenceImage = args.referenceImage || args.image || "";
const frontmatterReferenceImage = extractFrontmatterValue(prompt, "reference_image");
const referenceImage = explicitReferenceImage
  ? resolveReferenceImage(explicitReferenceImage, "")
  : resolveReferenceImage(frontmatterReferenceImage, promptFile);

if (!prompt.trim()) fail("Missing prompt. Use --prompt or --prompt-file.");
if (!outputPath) fail("Missing output path. Use --output.");

await mkdir(dirname(resolve(outputPath)), { recursive: true });

let result;
if (provider === "openai") {
  result = await generateOpenAI(prompt.trim(), aspectRatio, referenceImage);
} else if (provider === "fal") {
  result = await generateFal(prompt.trim(), aspectRatio, referenceImage);
} else if (provider === "apimart") {
  result = await generateApiMart(prompt.trim(), aspectRatio, referenceImage);
} else {
  fail(`Unsupported provider '${provider}'. Use apimart, openai, or fal.`);
}

const imageBuffer = await materializeImage(result);
await writeFile(outputPath, imageBuffer);

console.log(JSON.stringify({
  success: true,
  provider,
  model: result.model,
  aspect_ratio: aspectRatio,
  reference_image: referenceImage ? resolve(referenceImage) : null,
  output_path: resolve(outputPath),
  source: result.source,
}, null, 2));

async function generateOpenAI(text, aspect, referenceImage) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) fail("OPENAI_API_KEY is not set.");

  const model = process.env.WRITING_IMAGE_OPENAI_MODEL || process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
  const size = {
    landscape: process.env.WRITING_IMAGE_OPENAI_LANDSCAPE_SIZE || "1536x1024",
    square: process.env.WRITING_IMAGE_OPENAI_SQUARE_SIZE || "1024x1024",
    portrait: process.env.WRITING_IMAGE_OPENAI_PORTRAIT_SIZE || "1024x1536",
  }[aspect];

  if (referenceImage) {
    return generateOpenAIEdit({ apiKey, model, text, size, referenceImage });
  }

  const body = {
    model,
    prompt: text,
    size,
    n: 1,
  };
  if (process.env.WRITING_IMAGE_OPENAI_QUALITY) {
    body.quality = process.env.WRITING_IMAGE_OPENAI_QUALITY;
  }

  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    fail(`OpenAI image generation failed: ${data?.error?.message || response.statusText}`);
  }

  const item = data?.data?.[0];
  if (!item?.b64_json && !item?.url) {
    fail("OpenAI image generation returned no image.");
  }
  return {
    model,
    source: item.b64_json ? "b64_json" : item.url,
    b64: item.b64_json,
    url: item.url,
  };
}

async function generateOpenAIEdit({ apiKey, model, text, size, referenceImage }) {
  const form = new FormData();
  form.append("model", model);
  form.append("prompt", text);
  form.append("size", size);
  form.append("n", "1");
  if (process.env.WRITING_IMAGE_OPENAI_QUALITY) {
    form.append("quality", process.env.WRITING_IMAGE_OPENAI_QUALITY);
  }
  if (process.env.WRITING_IMAGE_OPENAI_INPUT_FIDELITY) {
    form.append("input_fidelity", process.env.WRITING_IMAGE_OPENAI_INPUT_FIDELITY);
  }
  form.append("image[]", await fileBlob(referenceImage), basename(referenceImage));

  const response = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    fail(`OpenAI image edit failed: ${data?.error?.message || response.statusText}`);
  }

  const item = data?.data?.[0];
  if (!item?.b64_json && !item?.url) {
    fail("OpenAI image edit returned no image.");
  }
  return {
    model,
    source: item.b64_json ? "b64_json" : item.url,
    b64: item.b64_json,
    url: item.url,
  };
}

async function generateFal(text, aspect, referenceImage) {
  if (referenceImage) {
    fail("Reference images are not supported by the current FAL provider implementation. Use --provider apimart or --provider openai.");
  }
  const apiKey = process.env.FAL_KEY || process.env.FAL_API_KEY;
  if (!apiKey) fail("FAL_KEY is not set.");

  const requestedModel = process.env.WRITING_IMAGE_FAL_MODEL || process.env.FAL_IMAGE_MODEL || "fal-ai/flux-2/klein/9b";
  const model = FAL_MODEL_SPECS[requestedModel] ? requestedModel : "fal-ai/flux-2/klein/9b";
  const body = buildFalPayload(model, text, aspect);

  const response = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const submitted = await response.json().catch(() => ({}));
  if (!response.ok) {
    fail(`FAL image generation submit failed: ${submitted?.detail || response.statusText}`);
  }

  const responseUrl = submitted.response_url;
  const statusUrl = submitted.status_url;
  if (!responseUrl) {
    fail("FAL image generation returned no response_url.");
  }

  for (let i = 0; i < 60; i += 1) {
    if (statusUrl) {
      const status = await fetch(statusUrl, {
        headers: { Authorization: `Key ${apiKey}` },
      }).then((res) => res.json()).catch(() => ({}));
      if (status.status && !["COMPLETED", "IN_QUEUE", "IN_PROGRESS"].includes(status.status)) {
        fail(`FAL image generation failed: ${status.status}`);
      }
      if (status.status !== "COMPLETED") {
        await sleep(1000);
        continue;
      }
    } else {
      await sleep(1000);
    }

    const finalResponse = await fetch(responseUrl, {
      headers: { Authorization: `Key ${apiKey}` },
    });
    if (finalResponse.status === 202) {
      await sleep(1000);
      continue;
    }
    const finalData = await finalResponse.json().catch(() => ({}));
    if (!finalResponse.ok) {
      fail(`FAL image generation result failed: ${finalData?.detail || finalResponse.statusText}`);
    }
    const url = finalData?.images?.[0]?.url || finalData?.image?.url || finalData?.url;
    if (!url) fail("FAL image generation returned no image URL.");
    return { model, source: url, url };
  }

  fail("FAL image generation timed out.");
}

async function generateApiMart(text, aspect, referenceImage) {
  const apiKey = process.env.APIMART_API_KEY;
  if (!apiKey) fail("APIMART_API_KEY is not set.");

  const baseUrl = (process.env.APIMART_BASE_URL || "https://api.apimart.ai").replace(/\/$/, "");
  const model = process.env.WRITING_IMAGE_APIMART_MODEL || process.env.APIMART_IMAGE_MODEL || "gpt-image-2";
  const submitPath = process.env.WRITING_IMAGE_APIMART_GENERATE_PATH || "/v1/images/generations";
  const editPath = process.env.WRITING_IMAGE_APIMART_EDIT_PATH || "/v1/images/edits";
  const taskPathTemplate = process.env.WRITING_IMAGE_APIMART_TASK_PATH_TEMPLATE || "/v1/tasks/{task_id}";
  if (referenceImage) {
    // APIMart 的 gpt-image-2 图生图走 /v1/images/generations，参考图填 image_urls（OpenAI 标准字段），
    // 不支持 /v1/images/edits（edits 只对 Grok 图像模型开放）。
    // 文档：https://docs.apimart.ai/cn/api-reference/images/gpt-image-2/generation
    const refs = (Array.isArray(referenceImage) ? referenceImage : [referenceImage]);
    const imageUrls = [];
    for (const ref of refs) {
      imageUrls.push(await fileToDataUrl(ref));
    }
    const body = {
      model,
      prompt: text,
      size: {
        landscape: process.env.WRITING_IMAGE_APIMART_LANDSCAPE_SIZE || "16:9",
        square: process.env.WRITING_IMAGE_APIMART_SQUARE_SIZE || "1:1",
        portrait: process.env.WRITING_IMAGE_APIMART_PORTRAIT_SIZE || "9:16",
      }[aspect],
      n: Number(process.env.WRITING_IMAGE_APIMART_N || "1"),
      image_urls: imageUrls,
    };
    if (process.env.WRITING_IMAGE_APIMART_QUALITY) {
      body.quality = process.env.WRITING_IMAGE_APIMART_QUALITY;
    }
    if (process.env.WRITING_IMAGE_APIMART_RESOLUTION) {
      body.resolution = process.env.WRITING_IMAGE_APIMART_RESOLUTION;
    }

    const submitted = await apiMartRequest(`${baseUrl}${submitPath}`, apiKey, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return await resolveApiMartSubmitted({ submitted, model, baseUrl, taskPathTemplate, apiKey });
  }

  const body = {
    model,
    prompt: text,
    size: {
      landscape: process.env.WRITING_IMAGE_APIMART_LANDSCAPE_SIZE || "16:9",
      square: process.env.WRITING_IMAGE_APIMART_SQUARE_SIZE || "1:1",
      portrait: process.env.WRITING_IMAGE_APIMART_PORTRAIT_SIZE || "9:16",
    }[aspect],
    n: Number(process.env.WRITING_IMAGE_APIMART_N || "1"),
  };
  if (process.env.WRITING_IMAGE_APIMART_QUALITY) {
    body.quality = process.env.WRITING_IMAGE_APIMART_QUALITY;
  }
  if (process.env.WRITING_IMAGE_APIMART_RESOLUTION) {
    body.resolution = process.env.WRITING_IMAGE_APIMART_RESOLUTION;
  }

  const submitted = await apiMartRequest(`${baseUrl}${submitPath}`, apiKey, {
    method: "POST",
    body: JSON.stringify(body),
  });

  return await resolveApiMartSubmitted({ submitted, model, baseUrl, taskPathTemplate, apiKey });
}

async function resolveApiMartSubmitted({ submitted, model, baseUrl, taskPathTemplate, apiKey }) {
  const taskId =
    submitted?.task_id ||
    submitted?.id ||
    submitted?.data?.task_id ||
    submitted?.data?.id ||
    submitted?.data?.[0]?.task_id ||
    submitted?.data?.[0]?.id;
  if (!taskId) {
    const b64 = extractApiMartB64(submitted);
    if (b64) return { model, source: "b64_json", b64 };
    const url = extractApiMartImageUrl(submitted);
    if (url) return { model, source: url, url };
    fail("APIMart image generation returned no task_id or image URL.");
  }

  const taskUrl = `${baseUrl}${taskPathTemplate.replace("{task_id}", encodeURIComponent(String(taskId)))}`;
  for (let i = 0; i < 120; i += 1) {
    const task = await apiMartRequest(taskUrl, apiKey, { method: "GET" });
    const status = String(task?.status || task?.data?.status || "").toLowerCase();
    const b64 = extractApiMartB64(task);
    if (b64) return { model, source: "b64_json", b64 };
    const url = extractApiMartImageUrl(task);
    if (url) return { model, source: url, url };
    if (["failed", "failure", "error", "cancelled", "canceled"].includes(status)) {
      fail(`APIMart image generation failed: ${task?.error?.message || task?.message || status}`);
    }
    await sleep(2000);
  }

  fail("APIMart image generation timed out.");
}

async function apiMartRequest(url, apiKey, options) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    fail(`APIMart request network failed: ${error?.cause?.code || error?.code || error?.message || "unknown network error"}`);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    fail(`APIMart request failed: ${data?.error?.message || data?.message || response.statusText}`);
  }
  return data;
}

function extractApiMartB64(payload) {
  const candidates = [
    payload?.data?.[0]?.b64_json,
    payload?.data?.b64_json,
    payload?.b64_json,
    payload?.data?.result?.images?.[0]?.b64_json,
    payload?.result?.images?.[0]?.b64_json,
    payload?.images?.[0]?.b64_json,
  ];
  return candidates.find((value) => typeof value === "string" && value.length > 100) || "";
}

function extractApiMartImageUrl(payload) {
  const candidates = [
    payload?.data?.result?.images?.[0]?.url?.[0],
    payload?.data?.result?.images?.[0]?.url,
    payload?.result?.images?.[0]?.url?.[0],
    payload?.result?.images?.[0]?.url,
    payload?.data?.images?.[0]?.url?.[0],
    payload?.data?.images?.[0]?.url,
    payload?.images?.[0]?.url?.[0],
    payload?.images?.[0]?.url,
    payload?.data?.url,
    payload?.url,
  ];
  const found = candidates.find((value) => typeof value === "string" && value.startsWith("http"));
  return found || "";
}

async function materializeImage(result) {
  if (result.b64) {
    return Buffer.from(result.b64, "base64");
  }
  if (!result.url) fail("No image URL to download.");
  const response = await fetch(result.url);
  if (!response.ok) fail(`Image download failed: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

function guessProvider() {
  if (process.env.APIMART_API_KEY) return "apimart";
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.FAL_KEY || process.env.FAL_API_KEY) return "fal";
  return "openai";
}

const FAL_MODEL_SPECS = {
  "fal-ai/flux-2/klein/9b": {
    sizeStyle: "image_size",
    sizes: {
      landscape: "landscape_16_9",
      square: "square_hd",
      portrait: "portrait_16_9",
    },
    defaults: {
      num_inference_steps: 4,
      output_format: "png",
      enable_safety_checker: false,
      num_images: 1,
    },
    supports: new Set([
      "prompt",
      "image_size",
      "num_inference_steps",
      "seed",
      "output_format",
      "enable_safety_checker",
      "num_images",
    ]),
  },
  "fal-ai/flux-2-pro": {
    sizeStyle: "image_size",
    sizes: {
      landscape: "landscape_16_9",
      square: "square_hd",
      portrait: "portrait_16_9",
    },
    defaults: {
      num_inference_steps: 50,
      guidance_scale: 4.5,
      num_images: 1,
      output_format: "png",
      enable_safety_checker: false,
      safety_tolerance: "5",
    },
    supports: new Set([
      "prompt",
      "image_size",
      "num_inference_steps",
      "guidance_scale",
      "num_images",
      "output_format",
      "enable_safety_checker",
      "safety_tolerance",
      "seed",
    ]),
  },
  "fal-ai/nano-banana-pro": {
    sizeStyle: "aspect_ratio",
    sizes: {
      landscape: "16:9",
      square: "1:1",
      portrait: "9:16",
    },
    defaults: {
      num_images: 1,
      output_format: "png",
      safety_tolerance: "5",
      resolution: "1K",
    },
    supports: new Set([
      "prompt",
      "aspect_ratio",
      "num_images",
      "output_format",
      "safety_tolerance",
      "seed",
      "resolution",
    ]),
  },
  "fal-ai/gpt-image-2": {
    sizeStyle: "image_size",
    sizes: {
      landscape: "landscape_4_3",
      square: "square_hd",
      portrait: "portrait_4_3",
    },
    defaults: {
      quality: "medium",
      num_images: 1,
      output_format: "png",
    },
    supports: new Set([
      "prompt",
      "image_size",
      "quality",
      "num_images",
      "output_format",
    ]),
  },
};

function buildFalPayload(model, text, aspect) {
  const spec = FAL_MODEL_SPECS[model] || FAL_MODEL_SPECS["fal-ai/flux-2/klein/9b"];
  const payload = {
    ...spec.defaults,
    prompt: text,
  };
  if (spec.sizeStyle === "aspect_ratio") {
    payload.aspect_ratio = spec.sizes[aspect] || spec.sizes.landscape;
  } else {
    payload.image_size = spec.sizes[aspect] || spec.sizes.landscape;
  }

  const seed = Number(process.env.WRITING_IMAGE_SEED || "");
  if (Number.isInteger(seed)) payload.seed = seed;

  return Object.fromEntries(
    Object.entries(payload).filter(([key]) => spec.supports.has(key)),
  );
}

function normalizeAspect(value) {
  const v = String(value || "").toLowerCase();
  if (["landscape", "square", "portrait"].includes(v)) return v;
  if (v === "16:9") return "landscape";
  if (v === "1:1") return "square";
  if (v === "9:16") return "portrait";
  return "landscape";
}

function parseArgs(argv) {
  const parsed = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") parsed.help = true;
    else if (arg === "--check-config") parsed.checkConfig = true;
    else if (arg.startsWith("--")) {
      const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      parsed[key] = argv[i + 1];
      i += 1;
    }
  }
  return parsed;
}

function extractFrontmatterValue(text, key) {
  const match = String(text || "").match(/^---\n([\s\S]*?)\n---/);
  if (!match) return "";
  for (const line of match[1].split(/\r?\n/)) {
    const index = line.indexOf(":");
    if (index === -1) continue;
    const k = line.slice(0, index).trim();
    if (k !== key) continue;
    return line.slice(index + 1).trim().replace(/^["']|["']$/g, "");
  }
  return "";
}

function resolveReferenceImage(value, promptFile) {
  const raw = String(value || "").trim();
  if (!raw || raw.toLowerCase() === "none") return "";
  if (/^https?:\/\//i.test(raw) || /^data:/i.test(raw)) return raw;
  if (raw.startsWith("/")) return raw;
  const base = promptFile ? dirname(resolve(promptFile)) : process.cwd();
  const relativeToBase = resolve(base, raw);
  if (existsSync(relativeToBase)) return relativeToBase;
  const relativeToCwd = resolve(process.cwd(), raw);
  if (existsSync(relativeToCwd)) return relativeToCwd;
  const assetIndex = raw.indexOf("05-资产/");
  if (assetIndex !== -1) {
    const relativeToRepoAsset = resolve(process.cwd(), raw.slice(assetIndex));
    if (existsSync(relativeToRepoAsset)) return relativeToRepoAsset;
  }
  return relativeToBase;
}

async function fileToDataUrl(pathOrUrl) {
  // 参考图转 data URL，用于 APIMart /v1/images/generations 的 image_urls 字段
  if (/^data:/i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  let buffer;
  if (/^https?:\/\//i.test(pathOrUrl)) {
    const response = await fetch(pathOrUrl);
    if (!response.ok) fail(`Reference image download failed: HTTP ${response.status}`);
    buffer = Buffer.from(await response.arrayBuffer());
  } else {
    buffer = await readFile(pathOrUrl).catch((error) => {
      fail(`Reference image read failed: ${error.message}`);
    });
  }
  return `data:${mimeType(pathOrUrl)};base64,${buffer.toString("base64")}`;
}

async function fileBlob(pathOrUrl) {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    const response = await fetch(pathOrUrl);
    if (!response.ok) fail(`Reference image download failed: HTTP ${response.status}`);
    return new Blob([await response.arrayBuffer()], { type: response.headers.get("content-type") || "image/png" });
  }
  if (/^data:/i.test(pathOrUrl)) {
    const match = pathOrUrl.match(/^data:([^;,]+)?(;base64)?,(.*)$/);
    if (!match) fail("Invalid reference image data URL.");
    const type = match[1] || "image/png";
    const body = match[2] ? Buffer.from(match[3], "base64") : Buffer.from(decodeURIComponent(match[3]));
    return new Blob([body], { type });
  }
  const buffer = await readFile(pathOrUrl).catch((error) => {
    fail(`Reference image read failed: ${error.message}`);
  });
  return new Blob([buffer], { type: mimeType(pathOrUrl) });
}

function mimeType(file) {
  const ext = extname(file).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/png";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadLocalImageEnv() {
  const files = [
    process.env.WRITING_IMAGE_ENV_FILE,
    `${homedir()}/.hermes/.env`,
    `${homedir()}/.config/writing-team/image.env`,
  ].filter(Boolean);

  const allowed = new Set([
    "OPENAI_API_KEY",
    "OPENAI_IMAGE_MODEL",
    "FAL_KEY",
    "FAL_API_KEY",
    "FAL_IMAGE_MODEL",
    "WRITING_IMAGE_PROVIDER",
    "APIMART_API_KEY",
    "APIMART_BASE_URL",
    "APIMART_IMAGE_MODEL",
    "WRITING_IMAGE_APIMART_MODEL",
    "WRITING_IMAGE_APIMART_GENERATE_PATH",
    "WRITING_IMAGE_APIMART_EDIT_PATH",
    "WRITING_IMAGE_APIMART_TASK_PATH_TEMPLATE",
    "WRITING_IMAGE_APIMART_LANDSCAPE_SIZE",
    "WRITING_IMAGE_APIMART_SQUARE_SIZE",
    "WRITING_IMAGE_APIMART_PORTRAIT_SIZE",
    "WRITING_IMAGE_APIMART_QUALITY",
    "WRITING_IMAGE_APIMART_RESOLUTION",
    "WRITING_IMAGE_APIMART_INPUT_FIDELITY",
    "WRITING_IMAGE_APIMART_N",
    "WRITING_IMAGE_OPENAI_MODEL",
    "WRITING_IMAGE_OPENAI_QUALITY",
    "WRITING_IMAGE_OPENAI_INPUT_FIDELITY",
    "WRITING_IMAGE_OPENAI_LANDSCAPE_SIZE",
    "WRITING_IMAGE_OPENAI_SQUARE_SIZE",
    "WRITING_IMAGE_OPENAI_PORTRAIT_SIZE",
    "WRITING_IMAGE_FAL_MODEL",
    "WRITING_IMAGE_SEED",
  ]);

  for (const file of files) {
    let content = "";
    try {
      content = await readFile(file, "utf8");
    } catch {
      continue;
    }
    for (const line of content.split(/\r?\n/)) {
      const parsed = parseEnvLine(line);
      if (!parsed || !allowed.has(parsed.key)) continue;
      if (!process.env[parsed.key]) process.env[parsed.key] = parsed.value;
    }
  }

  if (!process.env.FAL_KEY && process.env.FAL_API_KEY) {
    process.env.FAL_KEY = process.env.FAL_API_KEY;
  }
}

function parseEnvLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) return null;
  const index = trimmed.indexOf("=");
  const key = trimmed.slice(0, index).trim();
  let value = trimmed.slice(index + 1).trim();
  if (!/^[A-Z0-9_]+$/.test(key)) return null;
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  return { key, value };
}

function fail(message) {
  console.error(JSON.stringify({ success: false, error: message }, null, 2));
  process.exit(1);
}

function printHelp() {
  console.log(`Usage:
  node tools/image-generation/image_generate.mjs --prompt-file PROMPT.md --aspect-ratio landscape --output image.png
  node tools/image-generation/image_generate.mjs --prompt-file PROMPT.md --reference-image reference.png --aspect-ratio landscape --output image.png
  node tools/image-generation/image_generate.mjs --prompt "..." --aspect-ratio square --output image.png --provider apimart
  node tools/image-generation/image_generate.mjs --check-config

Providers:
  apimart: requires APIMART_API_KEY
  openai: requires OPENAI_API_KEY
  fal:    requires FAL_KEY or FAL_API_KEY

Reference images:
  --reference-image path.png can be used with apimart or openai.
  Prompt files may also include front matter: reference_image: path.png
  The script fails instead of silently ignoring a reference image when the provider does not support it.

Local env loading:
  WRITING_IMAGE_ENV_FILE, ~/.hermes/.env, ~/.config/writing-team/image.env
`);
}
