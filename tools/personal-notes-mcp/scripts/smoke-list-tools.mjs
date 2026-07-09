#!/usr/bin/env node

import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const serverPath = join(here, "..", "server.mjs");

const child = spawn(process.execPath, [serverPath], {
  stdio: ["pipe", "pipe", "pipe"],
  env: process.env,
});

let nextId = 1;
let buffer = "";

child.stdout.setEncoding("utf8");
child.stdout.on("data", (chunk) => {
  buffer += chunk;
});

function send(method, params = {}) {
  child.stdin.write(JSON.stringify({
    jsonrpc: "2.0",
    id: nextId++,
    method,
    params,
  }) + "\n");
}

send("initialize", {
  protocolVersion: "2024-11-05",
  capabilities: {},
  clientInfo: { name: "smoke", version: "0.1.0" },
});
send("tools/list");

await new Promise((resolve) => setTimeout(resolve, 600));
child.kill();
await once(child, "exit");

if (!buffer.includes("personal_notes_recall") || buffer.includes("save_note")) {
  console.error(buffer);
  process.exit(1);
}
console.log("personal-notes-readonly tools/list smoke passed");
