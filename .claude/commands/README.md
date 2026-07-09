# 写作天团命令

这里存放中文短命令。命令负责入口调用，具体能力沉淀在 `.claude/skills/`。

## 命令列表

- `/选题入池` → `../skills/00-topic-inbox/SKILL.md`
- `/项目立项` → `../skills/00-project-init/SKILL.md`
- `/赵选题` → `../skills/01-zhao-topic/SKILL.md`
- `/张素材` → `../skills/02-zhang-research/SKILL.md`
- `/王整理` → `../skills/03-wang-organize/SKILL.md`
- `/刘风格` → `../skills/04-liu-style/SKILL.md`
- `/李文章` → `../skills/05-li-draft/SKILL.md`
- `/吴查查` → `../skills/06-wu-factcheck/SKILL.md`
- `/周审稿` → `../skills/07-zhou-editor/SKILL.md`
- `/陈排版` → `../skills/08-chen-layout/SKILL.md`
- `/素材归档` → `../skills/09-asset-archive/SKILL.md`

## 通用规则

1. `/选题入池` 只处理灵感入池，不创建项目。
2. `/项目立项` 只创建项目结构，不写正文。
3. `/赵选题` 到 `/陈排版` 这 8 个专家命令优先处理用户指定的文章项目。
4. `/素材归档` 只从已完成项目回流本地素材库。
5. 如果用户没有指定项目或选题，先要求用户提供项目路径、选题池条目或文章主题。
6. 按对应 skill 的资料源、能力边界和输出结构执行。
7. 输出必须写到命令规定的位置。
8. `/陈排版` 需要写入 `产出/配图方案.md`；只有标题确认后，才写入最终 `产出/文章草稿.md`。
9. 不要越权执行其他命令的工序。
10. 默认采用硬停确认门：策划案、初稿、标题、配图方案未确认前，不推进后续关键阶段。
11. 用户反馈统一写入当前项目 `过程/反馈记录.md`。
