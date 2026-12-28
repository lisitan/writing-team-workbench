import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = mkdtempSync(join(tmpdir(), "writing-team-image-bed-"));
const tool = resolve("tools/image-bed/upload_image.mjs");
const server = createServer((request, response) => {
  request.resume();
  request.on("end", () => {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ success: true, result: ["https://example.test/image.png"] }));
  });
});

try {
  await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const address = server.address();
  const base = `http://127.0.0.1:${address.port}`;
  const source = join(root, "source.png");
  writeFileSync(source, "fixture, not a real image");

  for (const legacy of [false, true]) {
    const project = join(root, legacy ? "02-项目" : "projects", legacy ? "旧项目 有空格" : "中文 项目");
    mkdirSync(project, { recursive: true });
    if (legacy) mkdirSync(join(project, "产出"));
    else writeFileSync(join(project, "项目.md"), "# 项目\n");

    const result = await runChild([
      tool, "--image", source, "--project", project, "--alt", "fixture", "--record", "--server", base,
    ]);
    assert.equal(result.status, 0, result.stderr || result.stdout);

    const image = join(project, legacy ? "产出" : "", "images", "source.png");
    assert.equal(readFileSync(image, "utf8"), "fixture, not a real image");
    const record = legacy ? join(project, "产出", "配图方案.md") : join(project, "项目.md");
    assert.match(readFileSync(record, "utf8"), /https:\/\/example\.test\/image\.png/);
  }

  // Only migrated roots exist, while callers still pass the old project and
  // asset prefixes. These must land under projects/ and assets/.
  const migratedRoot = join(root, "migrated");
  mkdirSync(join(migratedRoot, "projects", "迁移项目"), { recursive: true });
  mkdirSync(join(migratedRoot, "assets"), { recursive: true });
  const migratedSource = join(migratedRoot, "assets", "迁移图片.png");
  writeFileSync(migratedSource, "migrated fixture");
  const migrated = await runChild([
    tool, "--image", join(migratedRoot, "05-资产", "迁移图片.png"),
    "--project", join(migratedRoot, "02-项目", "迁移项目"),
    "--markdown", join(migratedRoot, "02-项目", "迁移项目", "正文.md"), "--mode", "append",
    "--alt", "migrated fixture", "--record", "--server", base,
  ], { cwd: root });
  assert.equal(migrated.status, 0, migrated.stderr || migrated.stdout);
  assert.equal(readFileSync(join(migratedRoot, "projects", "迁移项目", "images", "迁移图片.png"), "utf8"), "migrated fixture");
  assert.match(readFileSync(join(migratedRoot, "projects", "迁移项目", "正文.md"), "utf8"), /example\.test\/image\.png/);
  assert.match(readFileSync(join(migratedRoot, "projects", "迁移项目", "项目.md"), "utf8"), /example\.test\/image\.png/);
  assert.equal(existsSync(join(migratedRoot, "02-项目")), false);
  assert.equal(existsSync(join(migratedRoot, "05-资产")), false);

  console.log("PASS: image-bed supports new and legacy project paths with a local mock server");
} finally {
  server.closeAllConnections?.();
  await new Promise((resolveClose) => server.close(resolveClose));
  rmSync(root, { recursive: true, force: true });
}

function runChild(args, options = {}) {
  return new Promise((resolveChild, reject) => {
    const child = spawn(process.execPath, args, { ...options, encoding: "utf8" });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (status) => resolveChild({ status, stdout, stderr }));
  });
}
