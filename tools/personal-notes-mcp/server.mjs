#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const BASE_URL = process.env.PERSONAL_NOTES_BASE_URL;

const API_KEY = process.env.PERSONAL_NOTES_API_KEY;

const CLIENT_ID = process.env.PERSONAL_NOTES_CLIENT_ID;

const MAX_TOP_K = 10;
const DEFAULT_TOP_K = 3;

const server = new Server(
  {
    name: "personal-notes-readonly",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

const tools = [
  {
    name: "personal_notes_recall",
    description:
      "只读全局语义搜索：从个人笔记库中召回历史想法、案例、金句、旧文章片段。不会写入、更新或删除任何笔记。",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "搜索关键词或语义描述。",
        },
        top_k: {
          type: "number",
          description: "返回数量，默认 3，最大 10。",
          default: DEFAULT_TOP_K,
        },
      },
      required: ["query"],
    },
  },
  {
    name: "personal_notes_recall_knowledge",
    description:
      "只读知识库语义搜索：在指定知识库范围内召回案例、素材、金句和旧文章片段。不会写入、更新或删除任何笔记。",
    inputSchema: {
      type: "object",
      properties: {
        topic_id: {
          type: "string",
          description: "知识库 ID，来自 personal_notes_list_knowledge 的 id 字段。",
        },
        query: {
          type: "string",
          description: "搜索关键词或语义描述。",
        },
        top_k: {
          type: "number",
          description: "返回数量，默认 3，最大 10。",
          default: DEFAULT_TOP_K,
        },
      },
      required: ["topic_id", "query"],
    },
  },
  {
    name: "personal_notes_get_note",
    description:
      "只读笔记详情：读取指定笔记详情，用于补全召回片段上下文。不会写入、更新或删除任何笔记。",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "笔记 ID。大整数 ID 必须按字符串传入。",
        },
        image_quality: {
          type: "string",
          enum: ["original"],
          description: "可选。传 original 时请求原图链接。",
        },
      },
      required: ["id"],
    },
  },
  {
    name: "personal_notes_list_knowledge",
    description:
      "只读知识库列表：列出可检索的知识库，供写作天团指定素材范围。不会创建、更新或删除知识库。",
    inputSchema: {
      type: "object",
      properties: {
        page: {
          type: "number",
          description: "页码，默认 1。",
          default: 1,
        },
        size: {
          type: "number",
          description: "每页数量，默认 20，最大 50。",
          default: 20,
        },
      },
      required: [],
    },
  },
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  let result;

  switch (name) {
    case "personal_notes_recall":
      result = await apiRequest("POST", "/resource/recall", undefined, {
        query: requireString(args.query, "query"),
        top_k: clampTopK(args.top_k),
      });
      break;
    case "personal_notes_recall_knowledge":
      result = await apiRequest("POST", "/resource/recall/knowledge", undefined, {
        topic_id: requireString(args.topic_id, "topic_id"),
        query: requireString(args.query, "query"),
        top_k: clampTopK(args.top_k),
      });
      break;
    case "personal_notes_get_note":
      result = await apiRequest("GET", "/resource/note/detail", {
        id: requireString(args.id, "id"),
        ...(args.image_quality ? { image_quality: String(args.image_quality) } : {}),
      });
      break;
    case "personal_notes_list_knowledge":
      result = await apiRequest("GET", "/resource/knowledge/list", {
        page: positiveInt(args.page, 1),
        size: Math.min(positiveInt(args.size, 20), 50),
      });
      break;
    default:
      throw new Error(`Unknown tool: ${name}`);
  }

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
});

async function apiRequest(method, path, params, data) {
  if (!BASE_URL || !API_KEY || !CLIENT_ID) {
    throw new Error(
      "Personal notes API is not configured. Set PERSONAL_NOTES_BASE_URL, PERSONAL_NOTES_API_KEY, and PERSONAL_NOTES_CLIENT_ID.",
    );
  }

  const url = new URL(`${BASE_URL}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "X-Client-ID": CLIENT_ID,
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
  });

  const raw = await response.text();
  const parsed = parseJsonPreservingLargeIntegerStrings(raw);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${extractError(parsed) || raw}`);
  }
  if (parsed && parsed.success === false) {
    throw new Error(extractError(parsed) || "Personal notes API request failed");
  }
  return parsed?.data ?? parsed;
}

function parseJsonPreservingLargeIntegerStrings(raw) {
  if (!raw) return null;
  const safe = raw.replace(
    /"(note_id|next_cursor|cursor|id|parent_id|topic_id|since_id|share_id)"\s*:\s*(\d{16,})/g,
    '"$1":"$2"',
  );
  return JSON.parse(safe);
}

function extractError(body) {
  if (!body || typeof body !== "object") return "";
  if (body.error && typeof body.error === "object") {
    return [body.error.reason, body.error.message].filter(Boolean).join(": ");
  }
  if (typeof body.message === "string") return body.message;
  return "";
}

function requireString(value, name) {
  const text = String(value ?? "").trim();
  if (!text) throw new Error(`${name} is required`);
  return text;
}

function clampTopK(value) {
  return Math.min(positiveInt(value, DEFAULT_TOP_K), MAX_TOP_K);
}

function positiveInt(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.floor(num);
}

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("personal-notes-readonly MCP server started");
