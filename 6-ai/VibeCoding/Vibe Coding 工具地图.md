---
title: Vibe Coding 工具地图
aliases:
  - VibeCoding 工具清单
  - 选型看板数据快照
tags:
  - ai/vibecoding
  - ai/tools
  - ai/context-engineering
date: 2026-12-13
snapshot: 2026-09-10
---

# Vibe Coding 工具地图

> [!abstract] 数据说明
> 整理自 VibeCoding 技能包内置公开快照 `assets/repos.json`：==283 个项目、12 个分类、累计 8,426,726 Star==，快照日期 **2026-09-10**。源头为 [Awesome-VibeCoding](https://github.com/itgoyo/Awesome-VibeCoding) 通过 GitHub 公开接口汇总，收录门槛 Star ≥ 100 且与氛围编程强相关。
> Star 数为快照值，实时状态以各仓库为准。本页只做整理与选型参考。

> [!tip]- 大白话
> 这不是要你全装一遍，而是先看清赛道有哪些层，再从自己缺的那一层挑 1–2 个。写法与规范见 [[Vibe Coding 上下文工程三层规范]]。

## 一、12 个分类总览

| 分类 key | 分类 | 项目数 | 一句话定位 |
|---|---|---:|---|
| `assistant` | AI 编程助手 / IDE 插件 | 14 | 装进现有编辑器的结对程序员 |
| `ide` | AI IDE / 代码编辑器 | 10 | 以 AI 为核心重新设计的编辑器 |
| `cli` | 终端 / CLI 编码 Agent | 25 | 描述需求 → 看它干活 |
| `builder` | Prompt-to-App / 全栈生成 | 21 | 一句话生成网站、App、后端 |
| `agent` | Agent 框架 / 多智能体编排 | 24 | 从一个人写代码到指挥一支团队 |
| `mcp` | MCP 生态 | 29 | 给 Agent 装上手和眼睛 |
| `context` | ==上下文工程 / 规范驱动 / Skills / 记忆== | 31 | 决定 vibe coding 上限的一层 |
| `quality` | 代码审查 / 测试 / 安全 | 12 | AI 写的代码谁来把关 |
| `design` | AI 设计 / UI 生成 | 12 | 设计系统与界面生成 |
| `hardware` | 硬件 / 边缘 AI / 机器人 | 51 | 项目数最多的一类 |
| `local` | 本地模型 / 自托管 | 19 | 算力底座 |
| `learning` | 学习资源 / 教程 / 清单 | 35 | 教程、最佳实践与资源合集 |

> [!tip] 官方选择建议
> - **快速上手**：`assistant` + `ide`，挑一个装进现有编辑器
> - **终端工作流**：`cli`；**一句话生成应用**：`builder`
> - **构建复杂系统**：`agent` + `context` + `mcp`（编排 + 上下文 + 工具连接）
> - **关注质量**：`quality`；**边缘与硬件**：`hardware` + `local`

## 二、各分类高位项目（按快照 Star 降序，取前 3–5）

### `assistant` AI 编程助手 / IDE 插件
| 项目 | 说明 | Star |
|---|---|---:|
| [cline/cline](https://github.com/cline/cline) | 自主编码 Agent，可作 SDK / IDE 插件 / CLI | 67,748 |
| [continuedev/continue](https://github.com/continuedev/continue) | 开源编码 Agent，支持 VS Code / JetBrains，可接任意模型 | 35,851 |
| [TabbyML/tabby](https://github.com/TabbyML/tabby) | 可自托管，主打隐私与本地部署 | 33,874 |
| [VoltAgent/awesome-claude-code-subagents](https://github.com/VoltAgent/awesome-claude-code-subagents) | 100+ 专业 Claude Code 子代理合集 | 24,969 |

### `ide` AI IDE
| 项目 | 说明 | Star |
|---|---|---:|
| [zed-industries/zed](https://github.com/zed-industries/zed) | 高性能协作编辑器，原生集成 AI | 90,020 |
| [stablyai/orca](https://github.com/stablyai/orca) | 面向并行 Agent 舰队的 ADE | 65,153 |
| [can1357/oh-my-pi](https://github.com/can1357/oh-my-pi) | 把 IDE 直接接进来的编码 Agent | 30,387 |
| [voideditor/void](https://github.com/voideditor/void) | 开源 AI 编辑器，Cursor 的开源替代 | 28,801 |

### `cli` 终端编码 Agent
| 项目 | 说明 | Star |
|---|---|---:|
| [anomalyco/opencode](https://github.com/anomalyco/opencode) | 开源编码 Agent，主打终端体验 | 206,180 |
| [anthropics/claude-code](https://github.com/anthropics/claude-code) | Anthropic 官方终端 Agent | 144,577 |
| [farion1231/cc-switch](https://github.com/farion1231/cc-switch) | 跨平台切换 Claude Code / Codex 配置 | 131,969 |
| [openai/codex](https://github.com/openai/codex) | OpenAI 轻量级终端 Agent | 122,856 |
| [google-gemini/gemini-cli](https://github.com/google-gemini/gemini-cli) | Google 开源终端 Agent | 106,881 |

### `builder` Prompt-to-App
| 项目 | 说明 | Star |
|---|---|---:|
| [n8n-io/n8n](https://github.com/n8n-io/n8n) | 原生 AI 能力的可视化工作流自动化 | 203,882 |
| [langgenius/dify](https://github.com/langgenius/dify) | Agentic 工作流 + RAG 管道平台 | 155,250 |
| [abi/screenshot-to-code](https://github.com/abi/screenshot-to-code) | 截图转 HTML/Tailwind/React/Vue | 78,411 |
| [AntonOsika/gpt-engineer](https://github.com/AntonOsika/gpt-engineer) | 自然语言生成整个代码库 | 55,100 |
| [jeecgboot/JeecgBoot](https://github.com/jeecgboot/JeecgBoot) | 企业级 AI 低代码，含 AI Skills 生成流程 | 47,699 |

### `agent` Agent 框架 / 编排
| 项目 | 说明 | Star |
|---|---|---:|
| [langchain-ai/langchain](https://github.com/langchain-ai/langchain) | Agent 工程平台，事实标准之一 | 146,023 |
| [browser-use/browser-use](https://github.com/browser-use/browser-use) | 让 Agent 真正会用浏览器 | 113,961 |
| [bytedance/deer-flow](https://github.com/bytedance/deer-flow) | 长时程 SuperAgent harness | 82,144 |
| [ruvnet/ruflo](https://github.com/ruvnet/ruflo) | 多智能体蜂群元 harness | 71,818 |
| [FoundationAgents/MetaGPT](https://github.com/FoundationAgents/MetaGPT) | 多 Agent 框架，迈向「AI 软件公司」 | 70,287 |

### `mcp` MCP 生态
| 项目 | 说明 | Star |
|---|---|---:|
| [punkpeye/awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers) | 最全 MCP 服务器大全 | 94,712 |
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | MCP 官方服务器合集 | 90,191 |
| [upstash/context7](https://github.com/upstash/context7) | 给 LLM / AI 编辑器提供最新代码文档 | 61,817 |
| [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) | 给编码 Agent 用的 Chrome DevTools | 51,475 |
| [DeusData/codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp) | 代码库索引成持久知识图谱 | 42,784 |

### `context` 上下文工程 / 规范驱动 / Skills / 记忆 ⭐
| 项目 | 说明 | Star |
|---|---|---:|
| [mattpocock/skills](https://github.com/mattpocock/skills) | 面向工程师的 Skills 合集 | 257,876 |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | 单个 CLAUDE.md 改善 Claude Code 行为 | 211,886 |
| [microsoft/markitdown](https://github.com/microsoft/markitdown) | 各种文档转 Markdown 喂给 LLM | 182,189 |
| [github/spec-kit](https://github.com/github/spec-kit) | GitHub 官方规范驱动开发 (SDD) 工具包 | 134,435 |
| [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | 代码 + 文档 + SQL + PDF 变成可查询知识图谱 | 116,405 |
| [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | 跨会话持久记忆 | 93,581 |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | 生产级工程 skills | 93,232 |
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | Claude Skills 资源精选 | 74,763 |
| [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) | 面向 AI 编码助手的 SDD | 67,805 |
| [gsd-build/get-shit-done](https://github.com/gsd-build/get-shit-done) | 元提示 + 上下文工程 + SDD 框架 | 64,567 |
| [VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills) | 1000+ Agent Skills 合集 | 33,992 |
| [OthmanAdi/planning-with-files](https://github.com/OthmanAdi/planning-with-files) | 基于文件的持久规划，抗 context rot | 26,751 |

> [!important] 为什么这一类最值得看
> 工具会换、模型会升级，但 ==规则、技能、规范与记忆的写法是可迁移资产==。2026 年的分水岭正是从「比谁 prompt 长」转向「比谁 context 分层做得好」，详见 [[Vibe Coding 上下文工程三层规范]]。

### `quality` 审查 / 测试 / 安全
| 项目 | 说明 | Star |
|---|---|---:|
| [KeygraphHQ/shannon](https://github.com/KeygraphHQ/shannon) | Web/API 的 AI 渗透测试 | 47,885 |
| [mukul975/Anthropic-Cybersecurity-Skills](https://github.com/mukul975/Anthropic-Cybersecurity-Skills) | 817 个结构化安全技能，符合 agentskills.io 标准 | 32,514 |
| [alibaba/open-code-review](https://github.com/alibaba/open-code-review) | 确定性流水线 + LLM Agent 混合审查 | 22,155 |
| [NVIDIA/SkillSpector](https://github.com/NVIDIA/SkillSpector) | ==Agent 技能安全扫描器==，装 skill 前查恶意模式/提示注入 | 16,794 |

### `design` AI 设计 / UI 生成
| 项目 | 说明 | Star |
|---|---|---:|
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | 各品牌设计系统 `DESIGN.md` 分析合集 | 115,046 |
| [nexu-io/open-design](https://github.com/nexu-io/open-design) | 开源 Claude Design 替代方案 | 95,167 |
| [google-labs-code/design.md](https://github.com/google-labs-code/design.md) | 向编码 Agent 描述视觉标识的格式规范 | 27,812 |
| [onlook-dev/onlook](https://github.com/onlook-dev/onlook) | 设计师的 Cursor，可视化编辑 React | 26,696 |

### `local` 本地模型 / 自托管
| 项目 | 说明 | Star |
|---|---|---:|
| [ollama/ollama](https://github.com/ollama/ollama) | 一行命令本地跑开源大模型 | 180,534 |
| [open-webui/open-webui](https://github.com/open-webui/open-webui) | 自托管 AI 界面 | 151,478 |
| [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) | 纯 C/C++ LLM 推理，本地部署基石 | 127,659 |
| [vllm-project/vllm](https://github.com/vllm-project/vllm) | 高吞吐推理与服务引擎 | 91,368 |

### `learning` 学习资源
| 项目 | 说明 | Star |
|---|---|---:|
| [dair-ai/Prompt-Engineering-Guide](https://github.com/dair-ai/Prompt-Engineering-Guide) | 含 context engineering / RAG / Agents | 78,147 |
| [datawhalechina/hello-agents](https://github.com/datawhalechina/hello-agents) | 《从零开始构建智能体》 | 78,040 |
| [shareAI-lab/learn-claude-code](https://github.com/shareAI-lab/learn-claude-code) | 从零实现 nano claude code 式 harness | 76,427 |
| [microsoft/ai-agents-for-beginners](https://github.com/microsoft/ai-agents-for-beginners) | 18 节课入门 AI Agent | 74,292 |
| [hesreallyhim/awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) | Claude Code 生态资源精选 | 53,780 |
| [liyupi/ai-guide](https://github.com/liyupi/ai-guide) | 鱼皮 AI 资源大全 + Vibe Coding 零基础教程 | 19,748 |
| [datawhalechina/easy-vibe](https://github.com/datawhalechina/easy-vibe) | vibe coding 101 第一门课 | 19,336 |

> [!info] `hardware`（51 项）与其余分类
> 硬件 / 边缘 AI / 机器人是项目数最多的一类，与本 vault 主线关系较弱，此处不展开；可在交互看板中用 `--categories hardware` 单独查看。

## 三、生成可交互工作台（离线 HTML）

技能包支持按分类、语言、Star 门槛、关键词筛选，生成自包含单文件 HTML（可搜索、分类切换、排序、亮暗主题、本地收藏、导出当前视图，双击离线打开）。

```bash
cd /Users/vic/.workbuddy/skills/vibecoding

# 全量看板
bash scripts/run.sh --output workbench.html

# 只看上下文工程 + 学习资源，Star > 5000，每类取前 40
bash scripts/run.sh --categories context,learning --min-stars 5000 --top 40 \
  --title "我的上下文工程选型看板" --output context-board.html

# 打印分类清单
bash scripts/run.sh --list-categories

# 需要刷新 Star 等元数据时（网络失败自动降级保留快照）
python3 scripts/collect_data.py
```

常用参数：`--categories`（12 个 key，逗号分隔）、`--language`（精确匹配）、`--min-stars`、`--keyword`、`--top`（每类上限，1–200）、`--title`、`--theme light|dark`、`--output`。

> [!warning] 本次交付说明
> 当前会话没有命令执行通道，==技能引擎 `run.sh` 未能运行，因此没有生成 HTML 看板==。本页是依据包内同一份数据快照整理的静态地图；需要交互看板时，在终端执行上面的命令即可（引擎只依赖 Python 3 标准库）。

---

> [!note] 相关
> [[Vibe Coding 上下文工程三层规范]] · [[技术栈地图]] · [[01-学习路径总览]]
