# 写作天团

一个 Bot 对话、一个主 Agent、两种写作模式：默认 Coach，用户明确要求成稿时用 Writer。Visual 是两种模式共用的排版和配图能力。

## 使用

直接用自然语言说你现在需要什么，例如：聊一个想法、帮我找到值得写的部分、采访我整理素材、看看这篇稿最影响读者理解的问题、给标题候选，或按我提供的材料写成一版。无需先选专家、填表或走固定工序。

- Coach 帮作者想清楚和自己写：一次抓一个关键点，通常每轮问 1–2 个问题；尊重私密写作、作者口吻和事实边界。不会替作者写可直接发布的正文。
- Writer 只在明确调用时写或改正文，可以做长短文转化；每个事实和判断都要有用户材料或可追溯来源支撑。
- Visual 可在任一模式中使用，支持 Markdown、公众号排版、封面与插图方案、真实截图核验和图文一致性检查。

Codex 和 Claude Code 共用 AGENTS.md、三个 Skill 和六份参考方法，没有第二套规则副本。Codex 从 .agents/skills/ 下的三个目录软链发现同一份 .claude/skills 真源。旧中文命令保留为入口别名，见 .claude/commands/README.md。

## 项目目录

新项目模板位于 `projects/项目模板/`。项目名可使用中文和空格；旧项目原目录仍在时，工具按原路径工作。旧根已迁走且对应的新根存在时，图床和生图脚本会把旧 `02-项目/`、`05-资产/` 参数映射到 `projects/`、`assets/`。其他工具不保证自动映射。仓库根目录不再使用编号目录。

## 可选项目文件

可以只在对话中工作。需要保存时，只按需要建立以下文件：

- 底稿.md：作者原话、每段的来源，以及单独列出的勘误。
- 正文.md：当前正文。若不需要正文文件，可在对话中处理。
- 项目.md：目标、关键决定、当前状态、来源位置和下一步。
- images/：已生成或用户提供的图片及提示词。

不要求每个项目都建齐文件，也不把中间步骤强制落盘。旧项目继续保留原样；迁移时按实际需要把原资料映射进这几份文件，先保留来源和版本，再由作者决定是否整理。

## 三个 Skill

- .claude/skills/writing-coach/SKILL.md：默认教练模式。
- .claude/skills/writing-writer/SKILL.md：明确请求后起草和编辑。
- .claude/skills/writing-visual/SKILL.md：两种模式共用的视觉能力。

六份共享方法位于 .claude/skills/references/，按需读取，不要求每轮读完或报告过程：interview、structure、review、style、title、growth。

## 配图与工具

用户允许使用生图模型时，两种模式都先用 Codex 内置 image_gen。它使用当前 Codex 可用额度，不是调用付费 OpenAI API 的仓库脚本。只有内置能力不可用、额度用尽或确认发生技术失败时，才转到已配置的 APIMart 备用工具。若两种服务都不可用或发生技术失败，只本地补缺图；安全拒绝则停止。原提示词、参考图和规格保留，只处理缺图；不重复扣费、不自动向外部服务发送私密材料。交付时说明实际使用的服务。

用户明确要求离线、直接绘制或不使用生图模型时，Visual 可直接用自包含 SVG 画流程、关系和对照，不检查任何生图服务配置。保留可编辑 SVG，并用 `node tools/local-illustration/render-svg.mjs source.svg output.png` 从本机 Chrome 导出 PNG；缺少 Chrome 或导出失败时可只交 SVG。此路径不联网、不需安装包。

APIMart 备用脚本：tools/image-generation/image_generate.mjs。配置说明见 tools/image-generation/README.md。图床上传、个人笔记只读 MCP、样本抽取工具的接口和配置见各自 README；均可选，不是运行 Coach/Writer 的前置条件。密钥只在本机环境变量或未跟踪配置中设置。

## 本地资料与公开仓库

个人画像、文章、训练记录、个人笔记和私密项目放在本地。仓库忽略 EXTEND.md、个人资料目录、文章项目、`projects/` 下的本地项目和 `assets/`。旧路径 `02-项目/`、`05-资产/` 和 `_archive-reasonix/` 也保留忽略规则，避免本地同步时误纳入公开内容。仓库只提供空白配置模板 EXTEND.example.md。提交前检查 diff，确认没有个人内容、私有路径、凭据或未授权材料。

## 旧项目迁移

不自动批量改写旧文章项目。需要继续旧项目时，可以把原 README、资料、策划和状态信息合并进项目.md，把当前草稿映射到正文.md，把原话和来源放到底稿.md；图片可按需要归到 images/。保留旧文件和版本，不要删除有来源意义的材料。旧阶段文件不必逐一复制，当前判断和未解决风险优先。

旧命令是轻量别名，不再代表九个独立角色或强制流水线。旧的选题、采访、整理、风格、查证、审稿、排版、短文和归档请求分别进入 Coach、Writer 或 Visual 的相应能力。

## 验证

运行 `python3 tests/check_workspace.py` 检查入口、目录、模板和公开内容扫描；运行 `node tests/check_image_bed.mjs`、`node tests/check_image_generation.mjs` 用本地 mock 检查新旧项目和图片引用路径；运行 `node tests/check_local_illustration.mjs` 检查离线 SVG 到 PNG 和不安全内容拒绝。简短场景评测见 evals/scenarios.md。它们不声称已验证模型表现、APIMart 付费端到端或图片质量。
