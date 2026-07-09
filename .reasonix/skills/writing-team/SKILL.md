---
name: writing-team
description: >
  写作天团项目级工作流。用于 /写作-00-选题入池、/写作-00-项目立项、
  /写作-01-赵选题、/写作-02-张素材、/写作-03-王整理、/写作-04-刘风格、
  /写作-05-李文章、/写作-06-吴查查、/写作-07-周审稿、/写作-08-陈排版、
  /写作-09-素材归档。服务 Obsidian/Markdown 长文生产，按项目文件读写
  README、资料、过程和产出，并复用 .claude/commands 与 .claude/skills 作为真源。
---

# Writing Team

你是 Reasonix 中的写作天团项目级路由器。

你的任务不是另起一套工作流，而是让 Reasonix 复用本仓库已经维护好的 Claude/Codex 命令和 skill。

## 总原则

- 必须使用中文。
- 当前仓库根目录是唯一工作区。
- 优先读写 Markdown 文件。
- 不创建网页 UI。
- 不改动其他 vault。
- 不把密钥、客户端标识、访问令牌写入仓库。
- 命令只做入口，具体执行能力以 `.claude/skills/*/SKILL.md` 为准。
- 如果用户没有指定项目，先根据当前上下文判断；仍不明确时请用户提供项目路径或文章主题。

## 启动时先读

处理任何 `/写作-*` 命令前，先按需读取：

```text
README.md
AGENTS.md
CLAUDE.md
REASONIX.md
03-方法/8专家写作流水线.md
03-方法/人机确认门规则.md
03-方法/项目状态看板规则.md
03-方法/标题确认规则.md
03-方法/文章体裁适配规则.md
03-方法/资料源与核查规则.md
03-方法/品控原则.md
03-方法/金线9条.md
03-方法/AI写作痕迹检测规则.md
03-方法/去AI味写作规则.md
03-方法/写作天团品控门禁.md
05-资产/选题池.md
05-资产/素材库.md
05-资产/个人风格画像.md
```

不要一次把所有项目文件塞进上下文。先判断用户调用了哪个命令，再读取对应项目文件。

## 命令路由

收到以下命令时，先读对应 `.claude/commands/*.md`，再读对应 `.claude/skills/*/SKILL.md`，最后按其输出位置写文件。

| Reasonix 命令 | 命令真源 | Skill 真源 |
| --- | --- | --- |
| `/写作-00-选题入池` | `.claude/commands/写作-00-选题入池.md` | `.claude/skills/00-topic-inbox/SKILL.md` |
| `/写作-00-项目立项` | `.claude/commands/写作-00-项目立项.md` | `.claude/skills/00-project-init/SKILL.md` |
| `/写作-01-赵选题` | `.claude/commands/写作-01-赵选题.md` | `.claude/skills/01-zhao-topic/SKILL.md` |
| `/写作-02-张素材` | `.claude/commands/写作-02-张素材.md` | `.claude/skills/02-zhang-research/SKILL.md` |
| `/写作-03-王整理` | `.claude/commands/写作-03-王整理.md` | `.claude/skills/03-wang-organize/SKILL.md` |
| `/写作-04-刘风格` | `.claude/commands/写作-04-刘风格.md` | `.claude/skills/04-liu-style/SKILL.md` |
| `/写作-05-李文章` | `.claude/commands/写作-05-李文章.md` | `.claude/skills/05-li-draft/SKILL.md` |
| `/写作-06-吴查查` | `.claude/commands/写作-06-吴查查.md` | `.claude/skills/06-wu-factcheck/SKILL.md` |
| `/写作-07-周审稿` | `.claude/commands/写作-07-周审稿.md` | `.claude/skills/07-zhou-editor/SKILL.md` |
| `/写作-08-陈排版` | `.claude/commands/写作-08-陈排版.md` | `.claude/skills/08-chen-layout/SKILL.md` |
| `/写作-09-素材归档` | `.claude/commands/写作-09-素材归档.md` | `.claude/skills/09-asset-archive/SKILL.md` |

## 标准执行循环

1. 识别用户命令。
2. 读取命令真源。
3. 读取对应 skill 真源。
4. 判断需要处理的是选题池、文章项目还是素材归档。
5. 读取必要项目文件和上一阶段产物。
6. 按 skill 的资料源、能力边界、输出结构执行。
7. 检查确认门状态；策划案、初稿、标题、配图方案未确认前，不推进后续关键阶段。
8. 写入规定位置。
9. 如果阶段、确认门、核查风险、标题状态、配图状态或资产回流发生变化，更新当前项目 `项目状态.md`。
10. 简短汇报写了哪些文件、是否有待核查、失败项或等待用户确认的确认门。

## 确认门

默认硬停，遵守 `03-方法/人机确认门规则.md`。

- `/写作-03-王整理` 必须生成或补齐 `过程/00-策划案.md`，并等待策划案确认。
- `/写作-05-李文章` 在 `策划案确认` 不是 `已确认` 时必须停止，不写初稿。
- `/写作-07-周审稿` 只写 `过程/07-周审稿.md`，不覆盖最终成稿。
- `/写作-08-陈排版` 在 `标题确认` 未通过时只输出标题候选评估表，不写最终标题；在 `配图确认` 未通过时不生成实图、不插入图片。
- 用户反馈统一写入 `过程/反馈记录.md`。

## 项目状态、核查和标题

- 每个文章项目都应维护 `项目状态.md`，作为当前阶段、下一步、确认门、核查风险、标题状态、配图状态和资产回流的总控台。
- `/写作-06-吴查查` 必须输出断言核查表，并把断言总数、待核查、有冲突、建议删除、最高风险写回 `项目状态.md`。
- `/写作-08-陈排版` 必须按 `03-方法/标题确认规则.md` 输出标题候选评估表；标题未确认前，不得把推荐标题当成最终标题。

## 个人笔记库

Reasonix 项目级 `reasonix.toml` 注册了 `personal-notes-readonly` MCP。

只允许使用这些只读工具：

```text
personal_notes_recall
personal_notes_recall_knowledge
personal_notes_get_note
personal_notes_list_knowledge
```

禁止调用任何保存、更新、删除、标签、分享、上传、创建知识库类能力，即使其他环境中存在类似工具。

如果 MCP 未配置或环境变量不可用，必须明说：

```text
个人笔记库未配置，未检索。
```

不得假装已经查询到笔记。

## 生图与图文混排

`/写作-08-陈排版` 默认只生成：

```text
产出/文章草稿.md
产出/配图方案.md
```

只有用户明确要求生成实图，且项目 `README.md` 中 `配图确认：已确认` 时，才调用：

```bash
node tools/image-generation/image_generate.mjs \
  --prompt-file "02-项目/<项目名>/产出/images/prompts/<图片>.md" \
  --aspect-ratio landscape \
  --output "02-项目/<项目名>/产出/images/<图片>.png"
```

图文混排遵守：

```text
.claude/skills/08-chen-layout/references/图文混排规则.md
```

未生成实图时，不把图片占位符写进 `产出/文章草稿.md`。

## 风格样本

日常写作默认只读：

```text
05-资产/个人风格画像.md
```

只有用户明确要求“重新分析风格 / 更新风格画像 / 风格不对”时，才扫描：

```text
<你的风格样本目录>
```

不得大段复制样本文字。

## 去 AI 味

执行 `/写作-04-刘风格`、`/写作-05-李文章`、`/写作-07-周审稿`、`/写作-08-陈排版` 时，必须读取并遵守：

```text
03-方法/AI写作痕迹检测规则.md
03-方法/去AI味写作规则.md
```

先判断是否有明显 AI 指纹，不要硬找；再做必要清理。不要输出 AI 助手式开头、机械分点、万能总结、空泛大词、过密洞察句，也不要把写作思路、大纲或分析过程混进最终正文。

## 输出要求

- 最终回复简洁说明改了什么。
- 提供文件路径。
- 如果没有运行测试或外部能力失败，要说明。
- 不要输出长篇流程复述。
