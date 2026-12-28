import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = mkdtempSync(join(tmpdir(), "writing-team-image-generation-"));
const tool = resolve("tools/image-generation/image_generate.mjs");
const reference = Buffer.from("synthetic-reference-image");
const generated = Buffer.alloc(128, 17);
const requests = [];
const server = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  requests.push({ url: request.url, body: JSON.parse(Buffer.concat(chunks).toString("utf8")) });
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ data: [{ b64_json: generated.toString("base64") }] }));
});

try {
  const project = join(root, "projects", "中文 项目", "images", "prompts");
  mkdirSync(project, { recursive: true });
  mkdirSync(join(root, "assets"), { recursive: true });
  const referencePath = join(root, "assets", "参考 图.png");
  writeFileSync(referencePath, reference);
  await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const address = server.address();
  const emptyEnv = join(root, "empty.env");
  writeFileSync(emptyEnv, "");

  for (const [name, referenceName] of [
    ["new", "assets/参考 图.png"],
    ["legacy-reference", "05-资产/参考 图.png"],
  ]) {
    const promptFile = join(project, `${name}.md`);
    const output = join(root, "projects", "中文 项目", "images", `${name} 输出.png`);
    writeFileSync(promptFile, `---\nreference_image: ${referenceName}\n---\n保留原有规格。\n`);
    const result = await runChild([
      tool, "--prompt-file", promptFile, "--output", output, "--provider", "apimart",
    ], {
      PATH: process.env.PATH,
      HOME: root,
      WRITING_IMAGE_ENV_FILE: emptyEnv,
      APIMART_API_KEY: "synthetic-test-key",
      APIMART_BASE_URL: `http://127.0.0.1:${address.port}`,
    }, root);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.deepEqual(readFileSync(output), generated);
  }

  const migratedPrompt = join(root, "projects", "中文 项目", "images", "prompts", "migrated.md");
  const migratedOutput = join(root, "assets", "生成后.png");
  writeFileSync(migratedPrompt, "---\nreference_image: 05-资产/参考 图.png\n---\n迁移兼容检查。\n");
  const migrated = await runChild([
    tool, "--prompt-file", join(root, "02-项目", "中文 项目", "images", "prompts", "migrated.md"),
    "--output", join(root, "05-资产", "生成后.png"), "--provider", "apimart",
  ], {
    PATH: process.env.PATH,
    HOME: root,
    WRITING_IMAGE_ENV_FILE: emptyEnv,
    APIMART_API_KEY: "synthetic-test-key",
    APIMART_BASE_URL: `http://127.0.0.1:${address.port}`,
  }, root);
  assert.equal(migrated.status, 0, migrated.stderr || migrated.stdout);
  assert.deepEqual(readFileSync(migratedOutput), generated);
  assert.equal(existsSync(join(root, "02-项目")), false);
  assert.equal(existsSync(join(root, "05-资产")), false);

  assert.equal(requests.length, 3);
  for (const request of requests) {
    assert.equal(request.url, "/v1/images/generations");
    assert.deepEqual(request.body.image_urls, [`data:image/png;base64,${reference.toString("base64")}`]);
    if (requests.indexOf(request) < 2) assert.match(request.body.prompt, /保留原有规格。/);
  }
  assert.match(requests[2].body.prompt, /迁移兼容检查。/);
  console.log("PASS: image-generation mock resolves current and legacy asset refs with Chinese paths and spaces");
} finally {
  server.closeAllConnections?.();
  await new Promise((resolveClose) => server.close(resolveClose));
  rmSync(root, { recursive: true, force: true });
}

function runChild(args, env, cwd) {
  return new Promise((resolveChild, reject) => {
    const child = spawn(process.execPath, args, { cwd, env });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (status) => resolveChild({ status, stdout, stderr }));
  });
}
