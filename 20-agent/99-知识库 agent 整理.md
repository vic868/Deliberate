---
title: 知识库 Agent · 整理方案（多级目录 + 3D 入口 + 笔记超链接）
tags:
  - ai-agent
  - 知识库
  - 3d-知识沙盘
  - obsidian
  - 架构设计
  - 索引
created: 2026-12-29
updated: 2026-12-29
status: 设计中
related:
  - "[[00-AI Agent 知识点总览]]"
  - "[[03-企业级 AI 架构方法论]]"
  - "[[16-MCP、Function Calling 与 Agent 关系及生命周期]]"
---

# 知识库 Agent · 整理方案

> [!tldr] 一句话
> ==把整个 Obsidian 知识库交给一个「整理 Agent」：它自动扫描笔记、归类生成多级目录，为每个目录生成一个 3D 知识全景作为首个菜单入口，并让 3D 里的每个节点都能一键跳到对应的 Markdown 笔记==。

> [!tip] 通俗解释
> 现在的知识库像一间书堆满地、没有目录的房间：想找东西得靠翻。这个 Agent 就是「图书管理员 + 导览机器人」——先给书分架、贴标签、做索引（多级菜单），再在大厅立一块 3D 立体地图（首个菜单的 3D 页面），地图上每本书的位置都能点开直达原文（超链接）。

返回 [[00-AI Agent 知识点总览]] · 上一篇 [[19-A2A 协议与 MCP 协同架构]]

---

## 〇、原始想法（原稿补全）

原稿记录的三条核心诉求，补全其中未写完的一句：

| # | 原稿条目 | 补全后的完整表述 |
|---|---|---|
| 1 | 目标：整理成一个可以包含整理知识的 AI agent | 构建一个**能自主整理知识、并以知识库为自身内容**的 Agent：既管「整理动作」，也承载「整理结果」 |
| 2 | 菜单栏：支持多级目录和菜单展示；目录下首个菜单展示当前知识库的 3D 前端页面，可以… | 目录下**首个菜单固定为该目录的 3D 知识全景入口**，可以先从立体视角纵览本目录的知识结构，再逐层下钻 |
| 3 | 内容展示：3D 前端需要支持超链接，可以快速引导至知识内容页 | 3D 场景中的**节点 / 子模块即超链接**，点击后直接打开对应的笔记正文（Obsidian 笔记页或前端内容页） |

> [!note] 定位
> 这三点是**「导航形态」**的定义，不是单纯的目录重排：==目录负责「找得到」，3D 负责「看得懂结构」，超链接负责「跳得进去」，Agent 负责「自动维护这三者」==。

---

## 一、目标与验收口径

| 维度 | 目标 | 可验收标准 |
|---|---|---|
| 自动整理 | Agent 扫描 vault 目录与笔记，输出分类、标签、索引、反向链接 | 新增一篇笔记后运行 Agent，能被归入正确目录并出现在对应菜单 |
| 多级菜单 | 支持「分组 → 子目录 → 条目」三级以上展开/折叠 | 侧边栏可展开二级、三级目录，路径与 vault 目录一一对应 |
| 3D 入口 | 每个目录下第一个菜单是 3D 知识全景页 | 点任意目录首项，进入该目录的 3D 沙盘，无需先点进普通列表 |
| 节点超链 | 3D 节点可跳转至知识内容页 | 点击任一节点，详情面板出现「打开笔记」并正确落到原文 |
| 可持续 | 增量更新、不破坏人工撰写内容 | 重跑 Agent 只改配置与索引文件，正文零改动，变更可 diff 预览 |

---

## 二、整体架构

```mermaid
flowchart TB
    subgraph V["① 数据层 · Obsidian Vault"]
        MD["Markdown 笔记<br/>1-java / 18-LangChain / 20-agent ..."]
        META["frontmatter · 目录树 · wikilinks"]
    end

    subgraph A["② 整理 Agent · Plan-and-Execute + ReAct"]
        SCAN["scan_vault<br/>盘点目录与笔记"]
        CLS["classify & link<br/>归类 · 打标 · 建图"]
        GEN["generate<br/>menu.yaml / scene.json / 索引"]
        CHK["validate<br/>链接校验 · diff 预览"]
        SCAN --> CLS --> GEN --> CHK
    end

    subgraph F["③ 展示层 · deliberate-vue"]
        MENU["多级菜单栏<br/>目录下首项 = 3D 入口"]
        ENGINE["通用 3D 引擎<br/>节点即超链接"]
        PAGE["知识内容页<br/>笔记正文 / 分类页"]
    end

    MD --> META --> SCAN
    CHK -->|人工确认后写入| MENU
    CHK -->|人工确认后写入| ENGINE
    MENU -->|点击首菜单| ENGINE
    ENGINE -->|postMessage / obsidian://| PAGE
    PAGE -.->|阅读与反馈| MD
```

> [!tip] 通俗解释
> Agent 是「加工车间」，vault 里的 Markdown 是「原料」，产出的是三样东西：目录表（菜单）、立体地图（3D 场景）、路标（超链接）。前端只管把这三样东西展示出来，读者从地图点一下就能落到原料本身。

---

## 三、菜单栏：多级目录与「首个菜单 = 3D 入口」

### 3.1 层级约定

| 层级 | 对应 vault 结构 | 菜单表现 | 默认入口 |
|---|---|---|---|
| L1 分组 | 顶层数字目录（如 `18-LangChain`、`20-agent`） | 可折叠分组标题 | — |
| L2 目录 | 分组下的子目录或主题分类 | 展开后第一项固定为 `3D 全景` | `3D 沙盘` |
| L3 条目 | 具体笔记 / 子专题 | 点击进入知识内容页 | 笔记正文 |

> [!important] 核心约定
> ==每个目录的首个菜单项必须是该目录的 3D 全景页==，命名建议统一为 `<目录名> · 3D 全景`，`entry: true`。这样用户的动线永远是「先立体总览 → 再点节点进正文」，而不是先看到一列平铺的文件名。

### 3.2 菜单数据契约（在现有 `menu.yaml` 上扩展）

现有 `deliberate-vue/src/data/menu.yaml` 只有 `groups → items` 两层，字段为 `id / name / en / icon / color / path / count / desc / ready`。为支持多级与 3D 入口，向后兼容地增加：

| 字段 | 类型 | 说明 |
|---|---|---|
| `entry` | boolean | `true` 表示「目录 3D 入口」，自动排在该目录首位 |
| `type` | enum | `sandbox` / `category` / `note` / `group`，决定渲染形态 |
| `scene` | string | 关联的 3D 场景 id，对应 `sceneRegistry.ts` 的注册项 |
| `children` | list | 子菜单（递归），支持三级及以上目录 |
| `source` | string | 对应的 vault 相对路径，用于回写与超链接定位 |
| `count` | number | 该目录递归笔记数，由 Agent 自动统计 |

示例（以 `20-agent` 为例）：

```yaml
- id: 'agent'
  name: 'AI Agent'
  en: 'AI AGENT'
  icon: '✧'
  color: '#c084fc'
  type: 'group'
  count: 21
  children:
    - id: 'agent-3d'
      name: 'AI Agent · 3D 全景'
      type: 'sandbox'
      scene: 'ai-agent'
      entry: true          # ← 目录首个菜单，强制置顶
      ready: true
    - id: 'agent-theory'
      name: '基础概念'
      type: 'group'
      children:
        - id: 'agent-00'
          name: 'AI Agent 知识点总览'
          type: 'note'
          source: '20-agent/00-AI Agent 知识点总览.md'
```

> [!tip] 通俗解释
> `entry: true` 就像给每栋楼固定安排了一个「一楼大厅导览台」，不管楼里有多少层、多少房间，进楼第一眼先是大厅的立体模型。

### 3.3 与现有代码的衔接点

- `src/data/knowledge.ts` 是 `menu.yaml` 的轻量解析层，扩展 `children` 后需同步支持**递归解析**与 `allTechItems` 扁平化。
- `src/router/index.ts` 已能从 `allTechItems` 自动生成分类路由；3D 入口沿用 `SceneSandboxView.vue`，按 `scene` 加载 `/{id}-sandbox.html`。
- 多级目录在侧边栏组件中递归渲染，`entry: true` 的项在渲染前排序置顶，避免依赖人工书写顺序。

---

## 四、3D 前端：节点即超链接（核心）

### 4.1 跳转目标与协议

| 目标类型 | 链接形式 | 适用场景 |
|---|---|---|
| Obsidian 笔记 | `obsidian://open?vault=Deliberate&file=<URL编码路径>` | 在 Obsidian 客户端打开原文，可继续用 wikilink 浏览 |
| 前端内容页 | 站内路由 `/note/<id>` 或 `/<category>` | 在 `deliberate-vue` 内阅读，不跳出浏览器 |
| 外部资料 | `https://...` | 论文、官方文档、课程链接 |

> [!warning] 浏览器行为
> `obsidian://` 属于自定义协议，必须由**用户点击手势直接触发**（`window.open` / `<a>`），不能在 `postMessage` 回调里异步跳转，否则会被浏览器拦截。稳妥做法：iframe 内只渲染 `<a href="obsidian://...">` 按钮，让用户亲自点一下。

### 4.2 场景 Schema 扩展

现有场景对象（`src/data/scenes/*.ts`）已有 `meta / zones / nodes / subModules / steps`，节点字段包含 `name / role / metaphor / params / pitfalls / voiceText`。只需**追加链接字段**，不动原有渲染逻辑：

```ts
{
  id: 'planner',
  name: '规划器 Planner',
  // ...原有字段保持不变
  note: '20-agent/12-Plan-and-Execute 与混合策略.md',   // ← vault 相对路径
  href: 'obsidian://open?vault=Deliberate&file=20-agent%2F12-Plan-and-Execute...md',
  tags: ['ReAct', 'Plan-and-Execute'],
  subModules: [
    {
      id: 'p-react',
      name: 'ReAct 范式',
      note: '20-agent/10-ReAct 论文与核心原理.md',       // ← 子模块也支持
    },
  ],
}
```

- `note` 是**唯一数据源**，`href` 由 Agent 生成并校验；路径不存在时降级为「暂无对应笔记」。
- 一个节点可挂 `notes: string[]` 支持「一节点多笔记」，详情面板以列表展示。

### 4.3 引擎改造点（基于现有资产）

现有通用引擎 `0-universal-3d-knowledge-engine.html` 已有右侧「组件详情」面板（`renderNodeDetail` → `#rpanel-detail`），改造量很小：

1. 在 `rpanel-detail` 的模板里追加一段条件渲染：有 `n.note` 时显示「📄 打开笔记」链接按钮，有 `n.subModules` 时每个子模块同样追加。
2. 在 `renderSubModuleDetail` 中做同样处理。
3. 点击 3D 节点时，通过 `postMessage` 把 `{ type: 'KB_NODE_SELECT', nodeId, note, href }` 发给父页面 `SceneSandboxView.vue`，由父页面提供「💡 在知识库中查看」入口。
4. 现有的 `vite.config.ts` 注入锚点 `const loadedThemes = [...BUILTIN_SCENES];` **无需改动**，场景 JSON 多带几个字段即可自动生效。

```js
// 引擎内：rpanel-detail 追加（示意）
${n.note ? `<a class="kb-note-link" href="${n.href || buildObsidianUri(n.note)}"
   target="_blank" rel="noopener">📄 打开笔记：${n.name}</a>` : ""}
```

```ts
// SceneSandboxView.vue 内：监听 iframe 选中事件
window.addEventListener('message', (e) => {
  if (e.data?.type === 'KB_NODE_SELECT' && e.data.note) {
    selectedNote.value = e.data.note   // 显示「打开笔记」浮动卡
  }
})
```

> [!tip] 通俗解释
> 3D 场景本来点一下只会弹出「这个组件是干什么的」文字说明；加一个字段和一个按钮，就相当于在说明卡上贴了张直达原书的门牌，==从「看概念」升级成「看概念 + 读原文」==。

---

## 五、整理 Agent 的能力设计

### 5.1 角色与边界

| Agent 负责 | Agent 不负责 |
|---|---|
| 扫描目录与 frontmatter，生成/更新菜单配置 | 改写用户手写笔记正文 |
| 按主题聚类、生成标签与目录索引 | 自行删除或移动原始文件 |
| 为每个目录生成/刷新 3D 场景节点与 `note` 映射 | 未经确认覆盖已有 3D 场景布局 |
| 校验 `[[wikilink]]` 与 `note` 路径有效性 | 擅自决定对外发布或分享 |

### 5.2 工具集（Function Calling / MCP）

| 工具名 | 输入 | 输出 | 风险等级 |
|---|---|---|---|
| `scan_vault` | vault 根目录、排除规则 | 目录树 + 笔记清单 + frontmatter | 只读 |
| `classify_note` | 笔记路径与正文摘要 | 建议分类、标签、关联主题 | 只读 |
| `build_menu` | 分类结果 + 现有 `menu.yaml` | 多级菜单 YAML（含 `entry: true`） | 写配置 |
| `build_scene` | 某目录笔记集合 + 已有场景 JSON | 增补 `nodes[].note` / 新场景草案 | 写配置 |
| `check_links` | 全库 `note` 与 `[[wikilink]]` | 断链清单与建议修复 | 只读 |
| `write_index` | 分类与链接结果 | 目录 `README.md` / 总览页 | 写索引 |
| `preview_diff` | 待写入内容 | 变更 diff 供人工确认 | 只读 |

> [!info] 为什么用工具而不是让模型直接改文件
> 让 LLM 自由读写整个 vault 风险太高；把「扫描、分类、生成、校验」拆成结构化工具，Agent 只负责规划调用顺序，==写入动作经过 diff 预览和人工确认==，符合 [[03-企业级 AI 架构方法论]] 里的 Harness 与 Sandbox 思路。

### 5.3 执行循环（Plan-and-Execute + 局部 ReAct）

```mermaid
flowchart LR
    P1["① 盘点<br/>scan_vault"] --> P2["② 规划归类<br/>classify_note"]
    P2 --> P3["③ 生成配置<br/>build_menu / build_scene"]
    P3 --> P4["④ 校验<br/>check_links / preview_diff"]
    P4 -->|发现断链或错分| P2
    P4 -->|人工确认| DONE["写入 menu.yaml / 场景 JSON / 索引"]
```

- 主流程用 **Plan-and-Execute**：先出整体整理计划，再逐目录执行，避免长任务跑偏（见 [[12-Plan-and-Execute 与混合策略]]）。
- 遇到单个节点映射不确定时，局部切换到 **ReAct**：读笔记 → 比对相邻主题 → 决定归属（见 [[11-ReAct 工程实战 LangChain]]）。

> [!tip] 通俗解释
> 大扫除不会一边擦桌子一边临时决定下一间扫哪：先列清单（Plan），再一间间执行；只有遇到「这本书到底放哪」这种拿不准的小事，才现场翻一翻再定（ReAct）。

---

## 六、与现有工程资产的对齐

| 已有资产 | 位置 | 复用方式 |
|---|---|---|
| 菜单唯一数据源 | `deliberate-vue/src/data/menu.yaml` | 扩展 `children / entry / source`，不改现有字段 |
| 菜单解析层 | `deliberate-vue/src/data/knowledge.ts` | 增加递归解析，保持零第三方依赖 |
| 自动路由 | `deliberate-vue/src/router/index.ts` | 继续按 `allTechItems` 自动生成，新增 `note` 路由 |
| 场景注册表 | `deliberate-vue/src/data/sceneRegistry.ts` | 每个目录首菜单对应一个注册场景 |
| 通用 3D 引擎 | `0-universal-3d-knowledge-engine.html` | 仅扩展详情面板的超链接渲染 |
| 沙盘容器 | `deliberate-vue/src/views/SceneSandboxView.vue` | 增加 `postMessage` 监听与「打开笔记」浮层 |
| 场景注入插件 | `deliberate-vue/vite.config.ts` | 锚点不变，场景 JSON 自然携带链接字段 |

> [!success] 现状优势
> 不需要从零搭前端：==多级菜单、3D 引擎、场景注入、通用沙盘路由都已跑通==，本方案主要补「多级递归 + 3D 超链接 + 自动整理 Agent」三块。

---

## 七、分阶段落地路线

| 阶段 | 范围 | 交付物 | 验收标准 |
|---|---|---|---|
| **P0 · 打通单条链路** | 选 `20-agent` 一个目录 | 场景 `aiAgentScene.ts` 补 `note` 字段；引擎详情面板加「打开笔记」按钮 | 点击 3D 节点能打开 `20-agent` 下对应 md |
| **P1 · 菜单多级化** | `menu.yaml` + `knowledge.ts` + 侧边栏 | 递归菜单、`entry: true` 置顶规则 | 展开二级目录后首项为 3D 全景页 |
| **P2 · Agent 自动化** | 整理 Agent 工具集与 Loop | `scan_vault` / `classify_note` / `build_menu` / `check_links` | 新增笔记后自动给出可 diff 的菜单与映射建议 |
| **P3 · 全库铺开** | 其余目录逐个接入 | 全库 3D 入口 + 断链报告 + 目录索引 | 断链数为 0，所有目录首菜单均为 3D 页 |

---

## 八、风险与约束

| 风险 | 说明 | 对策 |
|---|---|---|
| 中文路径编码 | `obsidian://` 的 `file` 参数含中文与空格 | 统一 `encodeURIComponent`，相对 vault 根目录 |
| iframe 协议拦截 | 自定义协议不能在异步回调中触发 | 在 iframe 内用 `<a href>` 由用户手势直接点击 |
| 同名笔记歧义 | 不同目录存在同名 md | 一律使用**相对 vault 的完整路径**而非文件名 |
| Agent 误改正文 | 生成式写入风险 | 白名单仅允许写配置/索引文件，正文只读 |
| 节点与笔记失配 | 分类建议不准 | `preview_diff` + 人工确认；保留手工覆盖字段 |
| 大库性能 | 一次性生成所有场景成本高 | 按目录懒生成、增量更新，优先复用现有场景 |

---

## 九、验收清单

- [ ] 3D 详情面板出现「📄 打开笔记」按钮，点击可打开对应 Markdown
- [ ] 子模块同样支持跳转，且路径指向正确笔记
- [ ] 每个目录首个菜单为 3D 全景页，且自动置顶
- [ ] 侧边栏支持二级及以上目录展开/折叠
- [ ] 断链校验报告可运行，输出路径不存在的节点清单
- [ ] Agent 重跑后手写笔记正文 diff 为空
- [ ] 所有变更先经 `preview_diff` 预览，再确认写入

---

## 十、相关笔记

- 总览与导航：[[00-AI Agent 知识点总览]]
- 架构与治理：[[03-企业级 AI 架构方法论]] · [[17-MCP 生态与企业落地前置检查清单]]
- 执行范式：[[09-Agent Loop 底层机制与实例化]] · [[11-ReAct 工程实战 LangChain]] · [[12-Plan-and-Execute 与混合策略]]
- 工具与协议：[[06-Function Calling 深度解析]] · [[15-MCP 定位、架构与核心组件]]
- 知识底座：[[07-本体论与 AI 中的本体论]]
