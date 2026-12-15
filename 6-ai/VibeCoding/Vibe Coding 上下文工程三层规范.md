---
title: Vibe Coding 上下文工程三层规范
aliases:
  - AGENTS.md / CLAUDE.md / SKILL.md 写法
  - Context Engineering 分层
tags:
  - ai/vibecoding
  - ai/context-engineering
  - ai/agent-skills
date: 2026-12-13
source: 官方文档 + 2026 年社区实践整理
---

# Vibe Coding 上下文工程：AGENTS.md / CLAUDE.md / SKILL.md 怎么写

> [!abstract] 一句话结论
> **AGENTS.md 是给所有 AI 工具看的「项目新人手册」，CLAUDE.md 是 Claude Code 专属的补充便签，SKILL.md 是只在任务需要时才抽出来的一页「操作手册」。** 三者叠加使用，而不是三选一。
> 2026 年的核心共识不是「多写规则」，而是 ==渐进式披露（Progressive Disclosure）==：在对的时间、用对的量、为对的任务加载信息。

> [!tip] 大白话
> 上下文窗口就像工作台桌面，摊开的文件越多，越找不到真正要用的那张。常驻桌面只放最关键的几页（AGENTS.md + CLAUDE.md），专业手册放抽屉（skills/），干哪件活才抽哪本。

## 导航

- [[#一、三份文件到底谁是谁]]
- [[#二、为什么必须分层：2026 年的实证结论]]
- [[#三、AGENTS.md：跨工具的基础层]]
- [[#四、CLAUDE.md：工具专属的适配层]]
- [[#五、SKILL.md：按需加载的能力层（重点）]]
- [[#六、一条规则该放哪：决策流程]]
- [[#七、30 分钟落地清单]]
- [[#八、常见错误速查]]
- [[#九、工具与资料地图]]
- [[#十、参考来源]]

---

## 一、三份文件到底谁是谁

| 维度 | `AGENTS.md` | `CLAUDE.md` | `SKILL.md` |
|---|---|---|---|
| **用途** | 跨工具的项目 context | Claude Code 专属项目 context | 单一任务的能力/流程 |
| **加载时机** | 每次 session 常驻 | 每次 session 常驻 | ==仅当任务匹配 `description`== |
| **Scope** | 整个项目（可嵌套子目录） | 整个项目（可嵌套） | 单个任务 |
| **存放位置** | 项目根目录 / 各子目录 | `./CLAUDE.md` 或 `./.claude/CLAUDE.md` | `.claude/skills/<name>/SKILL.md`、`~/.claude/skills/<name>/SKILL.md` |
| **谁会读** | Codex CLI、Copilot CLI、Gemini CLI、Cursor、Claude Code、Aider、VS Code 等 | 仅 Claude Code | Claude Code、Codex、Gemini CLI、Cursor、Copilot、VS Code 等（开放标准） |
| **能带脚本** | 不行 | 不行 | ==可以（scripts/、references/、assets/）== |
| **自动触发** | 永远加载 | 永远加载 | 根据 description 匹配 |
| **建议体积** | < 100 行 | < 20 行（官方上限 200 行） | 每个 skill < 500 行 |

> [!abstract] 配套手绘图（可编辑）
> ![[Vibe Coding 三层规范.excalidraw|900]]

> [!important] 关键区别
> `CLAUDE.md` 和 `AGENTS.md` 做的是**同一件事**（持久项目 context），区别只在工具兼容性；`SKILL.md` 是**另一种东西**——条件式加载。这也是「不该把所有东西塞进 CLAUDE.md」的根本原因。

> [!tip] 大白话
> 前两个文件是「每天上班都带着的工牌」，SKILL.md 是「工具箱抽屉里的维修手册」，平时只露出抽屉标签（name + description）。

---

## 二、为什么必须分层：2026 年的实证结论

> [!warning] Context 不是免费的
> Chroma 的 **context rot** 研究测了 18 个前沿模型：随输入变长，每个模型表现都下降；号称 200K 窗口的模型在 50K 就明显退化，~113K token 的完整对话历史比 300 token 精简版准确率低约 30%。

> [!warning] ETH Zurich 首篇严格评估（2026-02，Gloaguen 等）
> *"Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?"*，AGENTbench 上 138 个真实 Python 任务、4 个 agent：
> - **LLM 自动生成**的 context 文件让任务成功率**降低约 3%**（比不给还差）
> - **人工撰写**的只提升约 **4%**，推理成本增加 **19–20%**
> - 原因：详尽的 codebase 概述与 agent 自己读代码能发现的内容高度重复，过度限制反而压缩解题能力

**结论：最小化、高信号、人工手写。** 每行通过一条测试——「拿掉这行，agent 会犯一个读代码也恢复不了的错误吗？」

社区常用的 **5% 法则**：常驻 context（AGENTS.md + CLAUDE.md）应低于有效窗口的 5%；超过 500 行是明确警讯。

> [!tip] 大白话
> 把整栋楼的图纸背在身上不会让人更会修水管，只会让人走不动。给「不能碰的红线 + 常用命令」就够了。

---

## 三、AGENTS.md：跨工具的基础层

**官方定义**（[agents.md](https://agents.md/)）：*A simple, open format for guiding coding agents*，把它当成 ==「给 agent 看的 README」==。README 面向人类，AGENTS.md 补充构建步骤、测试、约定等 agent 才需要的细节。目前已被 **6 万+ 开源项目**采用，由 Linux Foundation 下的 Agentic AI Foundation 托管。

### 该放的四类内容

1. **代码里看不到的架构决策**——为什么选 Fastify 而非 Express、为什么用 Result pattern 处理错误
2. **硬性红线**——绝不改 migration、绝不用 default export、新 endpoint 必须带集成测试
3. **Build / 测试命令**——`pnpm test`、`pnpm lint`、`pnpm build`，别让 agent 猜
4. **PR / 提交约定、安全注意事项、大坑**

### 不该放

- agent 从 `package.json`、`tsconfig.json`、代码本身能推断的信息
- 任务专属 workflow（→ Skill）
- linter 规则（交给确定性工具强制执行）
- 冗长参考文档（改放链接）

### 模板（控制在 100 行内，理想 30 行）

```markdown
# AGENTS.md

## Setup commands
- Install deps: `pnpm install`
- Start dev: `pnpm dev`
- Test: `pnpm test` / Lint: `pnpm lint`

## Architecture
- Node.js 22 + TypeScript strict, Fastify 5, PostgreSQL 16 (Drizzle)
- DB queries in src/repositories/, never in route handlers

## Conventions
- Error handling: Result<T, E> pattern
- All endpoints validated by Zod schemas in src/schemas/

## Hard Constraints
- Never modify src/db/migrations/
- All new endpoints need integration tests before merge

## PR instructions
- Title: [<project_name>] <Title>
```

> [!info] 嵌套与优先级
> monorepo 可在每个 `packages/<x>/` 下再放一份 `AGENTS.md`；agent 读取**目录树中最近的一份**，就近的优先。官方举例：OpenAI 主仓库有 88 个 AGENTS.md。Claude Code 的 `CLAUDE.md` 也支持目录层级，父目录→工作目录依次拼接（不是覆盖）。

> [!tip] 大白话
> 写一个「新人第一天会踩的坑」清单就够了，别写成项目百科全书；不同子项目有不同规矩，就在子目录各放一份。

---

## 四、CLAUDE.md：工具专属的适配层

### 层级（官方 memory 文档）

| 位置 | 用途 | 共享范围 |
|---|---|---|
| `~/.claude/CLAUDE.md` | 个人全局偏好 | 仅自己、所有项目 |
| `./CLAUDE.md` 或 `./.claude/CLAUDE.md` | 团队共享的项目架构、编码标准、工作流 | 纳入 git |
| `./CLAUDE.local.md` | 个人项目偏好（沙箱 URL 等） | 仅自己，加进 `.gitignore` |
| 工作目录**上方**的 `CLAUDE.md` | 启动时加载 | — |
| 子目录 `CLAUDE.md` | ==按需加载==（处理该目录文件时） | — |

Claude Code **同时读** `CLAUDE.md` 和 `AGENTS.md`；Codex CLI 只读后者。这个不对称构成了「AGENTS.md 作唯一真相来源」策略。

### 官方写法要点

- **指令要具体到可验证**：写 `Use 2-space indentation` 而非 `Format code properly`；写 `Run npm test before committing` 而非 `Test your changes`
- **体积**：官方建议每个文件 **< 200 行**；社区分层实践压到 **< 20 行**，长文件消耗 context 且降低依从度
- **结构**：用 markdown 标题 + 列表分组，比密集段落更易遵循
- **一致性**：两条指令互相矛盾时 Claude 可能任意挑一条；定期清理过期/冲突内容
- **CLAUDE.md 是 context 而非强制配置**，写得含糊就不会被可靠执行；真正 100% 必须执行的规则下沉到 Hooks / linter

### `@import` 语法

```markdown
# CLAUDE.md

See @README.md for project overview and @package.json for npm commands.
@AGENTS.md

## Claude Code-Specific
- When compacting, preserve the full list of modified files
- Prefer subagents for research tasks over inline exploration
```

> [!warning] 导入的坑
> - 相对路径相对于**包含导入的文件**解析，不是工作目录；递归最多 4 跳
> - 路径含空格要转义：`@Design\ Docs/api-conventions.md`；用引号包路径**根本不会导入**
> - 写在反引号里（`` `@README.md` ``）表示纯文本，不会导入
> - 导入会**一起加载进 context**，所以它只帮忙整理结构，==不减少 token 成本==
> - 指向工作目录外的外部导入会弹批准对话框

### 配套命令

- `/init`：自动分析代码库生成初始 CLAUDE.md；已存在时只提改进建议不覆盖。设 `CLAUDE_CODE_NEW_INIT=1` 变成交互式多阶段流程（可选 CLAUDE.md / skills / hooks）
- `/context all`：确认哪些 memory 文件真的被加载
- `/doctor prompt-audit`：**审计**过期、冲突、指向不存在文件的指令（需 v2.1.283+），默认覆盖 CLAUDE.md、AGENTS.md、rules、skills、commands

> [!tip] 大白话
> CLAUDE.md 只写「Claude Code 特有的习惯」，通用规矩写 `@AGENTS.md` 一行引用过去，避免两边各写一遍最后对不上。

---

## 五、SKILL.md：按需加载的能力层（重点）

### 5.1 开放标准与目录结构

Agent Skills 由 Anthropic 于 **2025-10-16** 发布，**2025-12-18** 作为跨平台开放标准发布于 [agentskills.io](https://agentskills.io/)。最小形态就是一个含 `SKILL.md` 的文件夹：

```text
my-skill/
├── SKILL.md       # 必填：YAML frontmatter + Markdown 指令
├── scripts/       # 可选：可执行代码
├── references/    # 可选：详细文档
└── assets/        # 可选：模板与资源
```

> [!info] 三阶段渐进式披露
> 1. **Discovery 发现**：启动时只加载所有 skill 的 `name` + `description`（约百来 token），知道「有哪些手册、各管什么」
> 2. **Activation 激活**：任务匹配 description 时，才读取完整 `SKILL.md` 进 context
> 3. **Execution 执行**：按指令执行，按需再读 `references/`、跑 `scripts/`
>
> 因此装 20–50 个 skill 也不会拖垮常驻 context；==只有 `description` 是触发器==。

### 5.2 Frontmatter 字段（全部可选，但 `description` 强烈建议填）

| 字段 | 作用 |
|---|---|
| `name` | 显示名 / `/` 命令名；省略则用目录名；小写字母、数字、连字符，≤ 64 字符 |
| `description` | ==**做什么 + 何时用**==，Claude 靠它判断是否触发；省略则取正文第一段；≤ 1024 字符 |
| `argument-hint` | 自动补全提示，如 `[issue-number]` |
| `disable-model-invocation` | `true` = 禁止模型自动触发，只能 `/name` 手动调用（适合有副作用的部署/提交流程） |
| `user-invocable` | `false` = 从 `/` 菜单隐藏，仅作背景知识自动加载 |
| `allowed-tools` | skill 激活时免询问即可用的工具，如 `Read, Grep, Glob` |
| `model` | 覆盖本次 skill 使用的模型 |
| `context: fork` / `agent` | 在独立子代理上下文中运行（配合 `Explore`/`Plan`/`general-purpose`） |
| `paths` | 用 glob 限制自动激活的文件范围 |

**触发控制矩阵**（很有用）：

| `disable-model-invocation` | `user-invocable` | 行为 |
|---|---|---|
| false（默认） | true（默认） | 自动触发 + 可用 `/` 命令 |
| true | true | ==只能 `/name` 手动调用== |
| false | false | 作为背景知识自动加载，不出现在菜单 |
| true | false | 实际禁用 |

**变量替换**：`$ARGUMENTS`（全部参数）、`$0`/`$1`（位置参数）、`${CLAUDE_SESSION_ID}`、`${CLAUDE_SKILL_DIR}`；`!\`command\`` 可在内容送入模型前执行 shell 命令注入动态上下文。

> [!warning] 两个真实的坑
> - `---` 必须在**文件第一行**才被识别为 frontmatter，否则整个文件（含 `---`）被当成正文；YAML 解析失败时 skill 仍会加载但字段全失效
> - 别用 YAML 多行标记（`>-`、`|`、`|-`）写 description，Claude Code 的索引器会把它读成字面量 `>-`；用单行或单引号字符串
> - 全部 skill 元数据总量超过约 15,000 字符会被截断，被截断的 skill 无法自动触发（可在 CLAUDE.md 里留 `/skill-name` 指针兜底）

### 5.3 `description` 怎么写（决定 skill 生死）

> [!important] 公式
> **做什么 + 什么时候用 + 用户会自然说出的关键词**，写得稍微「强势」一点，因为模型倾向于少触发而非多触发。

```yaml
---
name: database-migration
description: 'Create, modify, or review database migrations. Use when working with migration files, schema changes, Drizzle ORM, column additions/removals, or index changes.'
---
```

反面教材：`description: 数据库相关` —— 太泛，可能永远匹配不上，也可能到处乱触发。

### 5.4 正文怎么写

- **参考内容（Reference content）**：约定、模式、风格指南、领域知识，内联生效，与对话上下文融合
- **任务内容（Task content）**：部署/提交/生成等分步流程，通常配合 `disable-model-invocation: true` 由 `/name` 显式调用
- 官方要求 ==保持正文简洁==：skill 加载后会在各轮次之间常驻 context，每一行都是重复 token 开销；**说明要做什么，而不是叙述怎么做或为什么做**，简洁标准与 CLAUDE.md 一致
- **< 500 行**，详细资料移到 `references/` 再按名字引用
- 需要确定性步骤时附脚本让 agent 执行，别用 token 去「模拟」排序、填表这类事
- 用「问题优先」命名（`ai-sorting` 而不是 `dspy-classify`），并**测试两条调用路径**：自动触发 + `/skill-name` 手动

完整示例：

```markdown
---
name: database-migration
description: 'Create, modify, or review DB migrations. Use for schema changes, column additions, index changes, Drizzle ORM modifications.'
disable-model-invocation: true
allowed-tools: Read, Grep, Glob
---

## Database Migration Workflow

### Before
1. Read current schema in `src/db/schema.ts`
2. Check naming conventions in `src/db/migrations/`
3. Run `pnpm db:status` to confirm no pending migrations

### Create
1. Modify `src/db/schema.ts` first
2. Generate: `pnpm db:generate` — never hand-write migration SQL
3. Review generated SQL

### After
1. `pnpm db:migrate` on dev DB
2. `pnpm test:integration`
3. If tests fail: drop and regenerate, do NOT patch the migration

### Hard Rules
- Never modify a committed migration
- Naming: `NNNN_descriptive_name.sql`

### Additional resources
- For rollback procedures, see [references/rollback.md](references/rollback.md)
```

> [!tip] 大白话
> description 就是抽屉上的标签，写含糊了 agent 永远想不起打开；正文是手册正文，写太啰嗦等于每次干活都背着一本厚书。

### 5.5 与 CLAUDE.md 的协同

Skill 需要项目级信息时写「遵循 AGENTS.md 中的错误处理惯例」==而不是重述一遍==。单一真相来源，改一处即可。 slash command 与 skill 现已统一：`.claude/commands/review.md` 和 `.claude/skills/review/SKILL.md` 效果相同，官方推荐后者（支持附加文件与更多 frontmatter 选项）。

---

## 六、一条规则该放哪：决策流程

```mermaid
flowchart TD
    A[要写一条新指令] --> B{与项目的每个任务都相关?}
    B -->|是| C[AGENTS.md 或 CLAUDE.md]
    B -->|否| D{是多步骤的专业 workflow?}
    D -->|是| E[SKILL.md]
    D -->|否| F{需要执行脚本?}
    F -->|是| E
    F -->|否| G{必须 100% 强制执行?}
    G -->|是| H[Hooks / linter / 确定性工具]
    G -->|否| C
    C --> I{团队用多种 AI 工具?}
    I -->|是| J[通用放 AGENTS.md<br/>Claude 专属放 CLAUDE.md]
    I -->|否| K[CLAUDE.md 放项目 context]
```

> [!tip] 中间地带默认放 AGENTS.md
> 覆盖面最广；Claude Code 两个文件都读，把共享内容放 AGENTS.md 没有任何损失。

---

## 七、30 分钟落地清单

- [ ] **0–10 min｜写 AGENTS.md**：四块 `Architecture` / `Conventions` / `Constraints` / `Commands`，压到 30 行内，只写新人第一个 PR 会做错的事
- [ ] **10–15 min｜写 CLAUDE.md**：最简三行——引用 `@AGENTS.md`、compaction 行为、subagent 偏好，< 15 行
- [ ] **15–25 min｜建前两个 Skill**：挑每周至少做两次的任务，在 `.claude/skills/<name>/` 建 `SKILL.md`，写成逐步食谱 + anti-pattern 清单
- [ ] **25–30 min｜测试**：开新 session 跑一个 skill 覆盖的任务，观察是否每步都对、无需纠正；偏离就改 description / 措辞（==这就是集成测试==）
- [ ] 后续：跑 `/doctor prompt-audit` 定期清理过期与冲突指令
- [ ] 存量改造：`CLAUDE.md` > 200 行时，按「审计 → 提取通用 → 识别 skill 候选 → 建 skill → 消重 → 缩减 → 测试」七步拆分

> [!example] 拆分效果（社区案例）
> 2000 行巨型 CLAUDE.md → AGENTS.md 65 行 + CLAUDE.md 8 行 + 5 个 skill 共 820 行。
> 常驻 context 从 ~30,000 token 降到 ~1,200 token；code review 任务 193 行、deploy 任务 233 行，**单次 session 少用约 10 倍 context token**，指令遵循率明显提升。

---

## 八、常见错误速查

| # | 错误 | 后果 | 解法 |
|---|---|---|---|
| 1 | 把所有东西塞进 CLAUDE.md | 指令被选择性忽略，比没有还糟 | 无情精简，workflow 移到 skill |
| 2 | 完全不用 Skill | 机构知识留白，能力停在「知道架构」 | 从 2–3 个高频 workflow 开始 |
| 3 | 跨文件重复同一条规则 | 换框架时三处漏改一处，必然冲突 | 单一真相来源，其他只引用 |
| 4 | 让 LLM 生成 context 文件 | 冗长通用、重复代码可见信息，实测 -3% | 手写，可用模板但要改写 |
| 5 | 忽略跨工具兼容 | 换 agent 后规则全部失效 | 通用规则放 AGENTS.md |
| 6 | description 用 YAML 多行标记 | 索引器读成 `>-`，skill 永不触发 | 单行或单引号字符串 |
| 7 | 把 `@import` 当省 token 手段 | 导入文件一并加载，成本没变 | 只用于结构整理 |
| 8 | 把必须强制执行的规则写进 CLAUDE.md | 它是 context 不是强制配置 | 下沉到 Hooks / linter |

---

## 九、工具与资料地图

> [!info] 数据说明
> 以下来自 VibeCoding 技能包内置公开快照（`assets/repos.json`，283 个项目 / 12 分类 / 累计 8,426,726 Star，快照日期 **2026-09-10**），仅列与上下文工程强相关的 `context` 与 `learning` 分类高位项目。完整分类见 [[Vibe Coding 工具地图]]。

`context` 分类共 31 项，代表项目：

| 项目 | 说明 | Star |
|---|---|---|
| [mattpocock/skills](https://github.com/mattpocock/skills) | 面向工程师的 Skills 合集，来自作者 `.agents` 目录 | 257,876 |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | 单个 CLAUDE.md 改善 Claude Code 行为（源自 Karpathy 对 LLM 编码陷阱的观察） | 211,886 |
| [github/spec-kit](https://github.com/github/spec-kit) | GitHub 官方规范驱动开发（SDD）起步包 | 134,435 |
| [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | 跨会话持久记忆，压缩后回注未来 session | 93,581 |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | 生产级工程 skills | 93,232 |
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | Claude Skills 资源精选 | 74,763 |
| [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) | 面向 AI 编码助手的规范驱动开发 | 67,805 |
| [gsd-build/get-shit-done](https://github.com/gsd-build/get-shit-done) | 元提示 + 上下文工程 + SDD 轻量框架 | 64,567 |
| [VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills) | 1000+ Agent Skills 合集 | 33,992 |
| [OthmanAdi/planning-with-files](https://github.com/OthmanAdi/planning-with-files) | 基于文件的持久规划，抗 context rot | 26,751 |

`learning` 分类共 35 项，入门推荐：[datawhalechina/easy-vibe](https://github.com/datawhalechina/easy-vibe)（vibe coding 101，19,336★）、[liyupi/ai-guide](https://github.com/liyupi/ai-guide)（AI 资源大全 + 零基础教程，19,748★）、[shareAI-lab/learn-claude-code](https://github.com/shareAI-lab/learn-claude-code)（从零实现 agent harness，76,427★）、[hesreallyhim/awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code)（生态资源精选，53,780★）、[dair-ai/Prompt-Engineering-Guide](https://github.com/dair-ai/Prompt-Engineering-Guide)（含 context engineering / RAG / Agents，78,147★）。

---

## 十、参考来源

- [Agent Skills 开放标准](https://agentskills.io/) — 目录结构、渐进式披露三阶段
- [Claude Code 官方 Skills 文档](https://code.claude.com/docs/zh-CN/skills) — frontmatter 字段、内容类型、正文简洁性
- [Claude Code 官方 Memory 文档](https://code.claude.com/docs/zh-CN/memory) — 层级、`@import`、`/init`、`/doctor prompt-audit`、有效指令写法
- [AGENTS.md 官方站](https://agents.md/) — 定义、示例、嵌套优先级、支持的工具
- [用 Skill 做 Context Engineering：三层分层策略](https://termdock.com/zh/blog/context-engineering-skill-layering)（2026-03-17）— 三层预算、2000 行拆解案例、Token 数学
- [SKILL.md vs CLAUDE.md vs AGENTS.md](https://www.termdock.com/zh/blog/skill-md-vs-claude-md-vs-agents-md)（2026-03-16）— 对比总表、决策流程、五个常见错误、ETH Zurich 研究
- [Anthropic 工程博客：用 Agent Skills 让 Agent 具备真实世界的工作能力](https://www.anthropic.com/engineering/equipping-agents-with-skills) — 渐进式披露原理
- [上下文工程实战](https://apito.ai/zh/blog/dev-guides/context-engineering-agent-playbook-claudeapi) — 任务简报/项目规则/证据/工具契约/评测五层分离
- [Claude 蓝皮书 Ch.02 上下文经济学](https://github.com/aipmer/claude-blue-book/blob/main/claude/ch02_context_economics.md) — 黄金 150 行法则、口袋卡片隐喻
- [Claude Code Skills System 完整参考（2026-01）](https://github.com/David-Li0406/meta-skill-evloving/blob/main/skill-flow/data/skills-refined-36k/skillsmp/claude-skills-overview-2026/SKILL.md) — frontmatter 全字段、tokenomics、YAML 多行 bug

---

> [!note] 与 vault 的关联
> 这套「分层上下文」思路与 [[技术栈地图]]、[[01-学习路径总览]] 的规划方式一致：常驻的只留骨架，细节按需展开。RAG / 向量检索相关实践可对照本 vault 的 AI 学习笔记。
