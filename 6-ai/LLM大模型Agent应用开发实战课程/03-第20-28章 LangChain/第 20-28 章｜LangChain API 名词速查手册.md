---
title: "第 20-28 章｜LangChain API 名词速查手册"
chapter: "20-28"
type: obsidian-note
created: 2026-11-23
updated: 2026-11-24
status: 整理完成
tags:
  - course/llm-agent
  - langchain
  - api-reference
  - 速查手册
---

# 第 20-28 章｜LangChain API 名词速查手册

> [!abstract] 这份笔记解决三个问题
> 1. 这个英文名词**中文叫什么**？（如 `MessagesPlaceholder` = 消息占位符）
> 2. 某个**类叫什么、干什么、相关函数能传什么参数**？
> 3. ==`invoke` 为什么有的案例传数组、有的传对象？==（见 [[#三、专题｜invoke 到底该传什么]]）

> [!note] 大白话（先记住这一句）
> LangChain 把所有「能跑一下」的组件都叫 **Runnable（可运行组件）**；每个组件自己规定「吃什么输入、吐什么输出」，`invoke` 只是「喂一口输入、拿一个输出」这个动作，==喂什么由被喂的那个组件决定，不由 invoke 决定==。

> [!info] 版本口径与来源
> Python 3.12+ / Pydantic v2 / LangChain 1.3.x / langchain-core 1.5.x / langchain-openai 1.5.x / LangGraph 1.2.x（见 [[第 21 章｜LangChain 核心架构-obisidian|第 21 章｜核心架构]]）。
> 本手册内容全部来自 `03-第20-28章 LangChain` 目录下 20–28 章原始讲义；凡属**课程未展开、由官方文档补充**的内容，一律用 `> [!warning]` 单独标注。
> 中文叫法以通行译法为主；课程原文有明确译名的（如 `OutputParser` = 输出解析器、`RecursiveCharacterTextSplitter` = 递归字符文本切分器）沿用原文。

> [!info] 章节导航
> - [[第 20 章｜为什么需要 LangChain-obisidian|第 20 章｜为什么需要 LangChain]]
> - [[第 21 章｜LangChain 核心架构-obisidian|第 21 章｜核心架构]]
> - [[第 22 章｜LangChain Model 与 Message-obisidian|第 22 章｜Model 与 Message]]
> - [[第 23 章｜LangChain Prompt-obisidian|第 23 章｜Prompt]]
> - [[第 24 章｜LangChain Structured Output-obisidian|第 24 章｜Structured Output]]
> - [[第 25 章｜LangChain Tool-obisidian|第 25 章｜Tool]]
> - [[第 26 章｜LangChain Agent-obisidian|第 26 章｜Agent]]
> - [[第 27 章｜LangChain RAG-obisidian|第 27 章｜RAG]] · [[第 27 章补充｜chromadb、langchain-chroma、langchain-text-splitters 介绍与使用-obisidian|第 27 章补充｜三个库]]
> - [[第 28 章｜LangChain Agent + RAG-obisidian|第 28 章｜Agent + RAG]]

## 本篇导航

- [[#一、名词总表｜英文 → 中文 → 作用]]
- [[#二、核心类详解｜叫什么 · 干什么 · 能传什么参数]]
- [[#三、专题｜invoke 到底该传什么]]
  - [[#原理版｜为什么到处都是 invoke]]（统一协议 · Java 类比 · 组合模式 · 调用粒度）
- [[#四、按章速查索引]]
- [[#五、常见坑速查｜和参数类型有关的报错]]
- [[#六、课程未展开的官方口径补充]]

---

# 一、名词总表｜英文 → 中文 → 作用

> [!tip] 怎么读这张表
> 「作用」一列就是一句大白话。查不到类名时先在这里定位模块，再去 [[#二、核心类详解｜叫什么 · 干什么 · 能传什么参数]] 看参数。

## 1.1 包与架构层

| 英文 | 中文叫法 | 作用（大白话） | 出处 |
| --- | --- | --- | --- |
| `langchain` | 主包 | 放主要入口和 Agent 等高级能力 | [[第 21 章｜LangChain 核心架构-obisidian\|21 章]] |
| `langchain-core` / `langchain_core` | 核心包 | 放核心抽象：Message / Prompt / Runnable / Parser / Tool | 21 章 |
| `langchain-openai` / `langchain_openai` | OpenAI 集成包 | 接 OpenAI 及 OpenAI 兼容模型（DeepSeek、通义都靠它） | 21、22 章 |
| `langchain-community` | 社区集成包 | 第三方工具、向量库、文档加载器 | 21 章 |
| `langchain-text-splitters` | 文本切分包 | 把长文档切成一个个 chunk | 27 章补充 |
| `langchain-chroma` | Chroma 适配包 | 把 ChromaDB 包装成 LangChain 标准 VectorStore 接口 | 27 章补充 |
| `chromadb` | Chroma 原生 SDK | 真正负责存储和检索向量的数据库 | 27 章补充 |
| `LangGraph` | 状态图框架 | 复杂 Agent 的状态机 / 工作流图；v1 的 Agent 就建在它上面 | 21、26 章 |
| `ChatModel` | 聊天模型（统一接口） | 统一模型调用接口，负责把 messages 发给大模型 | 21 章 |
| `LCEL` / `LangChain Expression Language` | 表达式组合语法 | 用 `\|` 把多个组件串成链 | 21 章 |
| `Chain` | 链 | `prompt \| model \| parser` 这样的组合体 | 21 章 |
| `Agent` | 智能体 | 模型 + 工具 + 决策循环，一种流程而不是一个类 | 21、26 章 |
| `Retriever` | 检索器 | 给我一个 query，我返回相关 Document | 21、27 章 |
| `Callback` / `Tracing` / `LangSmith` | 回调 / 链路追踪 | 观察 LLM 应用运行过程 | 21 章 |

> [!note] 大白话
> `langchain-core` 定规矩，`langchain-openai` 接模型，`langchain-chroma` 接数据库；==主包只管把大家组织起来==，所以「装了 langchain 却 `ModuleNotFoundError: langchain_openai`」是常态。

## 1.2 Runnable / LCEL 层（最该先搞懂的一组）

| 英文 | 中文叫法 | 作用（大白话） | 出处 |
| --- | --- | --- | --- |
| `Runnable` | 可运行组件 / 统一可执行协议 | 所有能被「调用一下」的组件的统一接口 | 21 章 |
| `invoke` | 同步调用 | 喂一个输入 → 拿一个输出 | 21、22 章 |
| `ainvoke` | 异步调用 | `invoke` 的 async 版，FastAPI 里更常用 | 21、22 章 |
| `stream` / `astream` | 流式 / 异步流式调用 | 输出一块一块地吐，而不是等全部生成完 | 21、22 章 |
| `batch` / `abatch` | 批量调用 | 一次喂「一批输入」，并发跑出「一批输出」 | 21、22 章 |
| `RunnableLambda` | 函数包装器 | 把一个普通 Python 函数包成 Runnable，好塞进链里 | 21、27 章 |
| `RunnableSequence` | 顺序链 | 前一个的输出 = 后一个的输入，用 `\|` 构造 | 21 章（官方补充） |
| `\|` | 管道符 | 「把前一个组件的输出传给后一个组件」 | 20、21 章 |
| `PromptValue` | 提示词值（渲染产物） | 模板填完变量后的中间产物，还不能直接当字符串用 | 21、23 章 |
| `ChatPromptValue` | 聊天提示词值 | `ChatPromptTemplate.invoke()` 的具体返回类型 | 23 章 |

> [!note] 大白话
> `Runnable` 像「都有插头的一类电器」：`invoke` 是通电开关，==但每台电器插口形状（输入类型）不一样==——这就是传参不同的根源。

## 1.3 Message 层

| 英文 | 中文叫法 | 作用（大白话） | 出处 |
| --- | --- | --- | --- |
| `BaseMessage` | 消息基类 | 所有消息对象的父类 / 统一类型标注 | 22 章 |
| `SystemMessage` | 系统消息 | 放系统身份、规则、边界（对应 `role=system`） | 22 章 |
| `HumanMessage` | 用户消息 | 用户输入（对应 `role=user`） | 22 章 |
| `AIMessage` | 模型消息 | 模型回复；`model.invoke()` 的返回值就是它 | 22 章 |
| `ToolMessage` | 工具结果消息 | 把工具执行结果回传给模型，必须带 `tool_call_id` | 22、25 章 |
| `AIMessageChunk` | 模型消息块 | `stream` / `astream` 每次吐出的一小块 | 22 章 |
| `content` | 消息正文 | 消息里真正的文本 | 22 章 |
| `type` | 消息类型 | `system` / `human` / `ai` / `tool` 四选一 | 21、22 章 |
| `content_blocks` | 标准化内容块 | v1 新增，跨 provider 统一多模态 / reasoning / tool 内容格式 | 22 章 |
| `response_metadata` | 响应元数据 | 模型名、结束原因、token 用量等原始信息 | 22 章 |
| `usage_metadata` | 用量元数据 | 标准字段：`input_tokens` / `output_tokens` / `total_tokens` | 22 章 |
| `tool_calls` | 工具调用请求 | 模型说「我要调这个工具、参数是这些」，但**还没执行** | 22、25 章 |
| `tool_call_id` | 工具调用关联 ID | 让模型知道这条工具结果对应哪次调用 | 22、25 章 |
| `model_dump()` | 转字典 | 打印消息 / Pydantic 对象的完整结构 | 22 章 |

> [!note] 大白话
> 原生 API 里消息是 `{"role": "user", "content": "..."}` 这种 dict；==LangChain 把每种 role 变成了一个类==，所以传给模型的是「消息对象数组」，而不是一串字典。

## 1.4 Prompt 层

| 英文 | 中文叫法 | 作用（大白话） | 出处 |
| --- | --- | --- | --- |
| `PromptTemplate` | 字符串提示词模板 | 输出普通字符串，适合单段文本补全 | 20、23 章 |
| `ChatPromptTemplate` | 聊天提示词模板 | 输出多角色 messages，更贴近 Chat API | 20、23 章 |
| `from_messages` | 从消息列表构造 | 用 `(角色, 内容)` 元组列表造聊天模板 | 20、23 章 |
| `MessagesPlaceholder` | **消息占位符** | 给历史消息留一个位置，不负责查历史 | 23 章 |
| `variable_name` | 变量名 | 占位符要读哪个变量（课程一律用 `"history"`） | 23 章 |
| `optional` | 可选开关 | `True` 时没传 history 也不报错，返回空列表 | 23 章 |
| `n_messages` | 消息条数上限 | 最多插入几条历史消息，防止上下文爆掉 | 23 章 |
| `input_variables` | 输入变量列表 | 模板里 `{xxx}` 自动识别出来的变量 | 23 章 |
| `partial_variables` / `partial()` | 部分变量预填 | 提前固定某些变量（系统时间、租户、格式说明） | 20、23、24 章 |
| `metadata` / `tags` | 元数据 / 标签 | 给 tracing 和调试打标记 | 23 章 |

> [!note] 大白话
> `MessagesPlaceholder("history")` ==就像在模板里留了个空座位==，运行时把一堆历史消息对象整队塞进去；座位空着也行（`optional=True`），还能限定只坐最近 6 个人（`n_messages=6`）。

## 1.5 输出解析 / 结构化输出层

| 英文 | 中文叫法 | 作用（大白话） | 出处 |
| --- | --- | --- | --- |
| `OutputParser` | **输出解析器**（原文明确译名） | 把模型输出转成程序能用的数据类型 | 21、24 章 |
| `StrOutputParser` | 字符串解析器 | 把 `AIMessage` 转成普通 `str` | 21、24 章 |
| `JsonOutputParser` | JSON 解析器 | 把模型输出解析成 Python `dict` | 21、24 章 |
| `PydanticOutputParser` | Pydantic 解析器 | 把模型输出解析成经过校验的 Pydantic 对象 | 20、24 章 |
| `pydantic_object` | 目标模型类 | 告诉解析器「要解析成哪个类」 | 20、24 章 |
| `get_format_instructions()` | 格式说明生成 | 生成「请按这个 JSON 格式输出」的提示词片段 | 20、24 章 |
| `format_instructions` | 格式说明变量 | 上面那段文本在模板里的占位变量 | 23、24 章 |
| `with_structured_output` | 结构化输出包装 | 把模型包一层，调用后直接返回指定 schema 的对象 | 24 章 |
| `OutputParserException` | 解析异常 | 解析失败时抛出的异常，可用于修复重试 | 24 章 |
| `parse_with_repair` | 解析修复重试 | 解析失败 → 带上错误信息让模型改一次 | 24 章 |
| `BaseModel` / `Field` / `Literal` | Pydantic 建模三件套 | 定义字段、约束、枚举，作为 schema | 23、24、25 章 |

> [!note] 大白话
> 模型默认吐 `AIMessage`（一个对象，不是字符串）；==Parser 就是「翻译官」==：要文本给 `StrOutputParser`，要字典给 `JsonOutputParser`，要带校验的对象给 `PydanticOutputParser`。

## 1.6 Tool / Agent 层

| 英文 | 中文叫法 | 作用（大白话） | 出处 |
| --- | --- | --- | --- |
| `@tool` | 工具装饰器 | 把一个普通函数包成工具，函数名=工具名，docstring=描述 | 20、25 章 |
| `StructuredTool` | 结构化工具类 | 企业项目推荐：显式指定 name / description / args_schema | 25 章 |
| `from_function` | 从函数构造 | `StructuredTool` 的工厂方法 | 25、27 章 |
| `BaseTool` | 工具基类 | 工具统一类型（`dict[str, BaseTool]` 里用的就是它） | 25 章 |
| `args_schema` | 参数模式 | 用 Pydantic 类明确定义工具参数，别给模型万能 `dict` | 25 章 |
| `name` / `description` / `args` | 工具名 / 描述 / 参数 | 描述是写给**模型**看的，决定它选不选这个工具 | 25 章 |
| `bind_tools` | 绑定工具 | 把工具 schema 告诉模型；**不等于执行工具** | 22、25 章 |
| `tool_choice` | 工具选择策略 | `auto` / `none` / `required` / 指定工具名 | 25 章 |
| `model_with_tools` | 绑定后的模型 | `bind_tools()` 返回的 Runnable ChatModel | 25 章 |
| `create_agent` | 创建智能体 | LangChain v1 创建 Agent 的标准入口，返回 graph 风格对象 | 26、28 章 |
| `system_prompt` | Agent 系统提示词 | 整个 Agent 的行为规则，不能只写工具描述 | 26、28 章 |
| `stream_mode="updates"` | 按步骤流式 | 暴露 Agent 中间过程（模型步骤、工具调用、工具结果） | 26、28 章 |
| `tool_calls` / `ToolMessage` | 工具请求 / 工具结果 | 闭环里成对出现的两类消息 | 25、26 章 |

> [!note] 大白话
> `bind_tools` 只是把「工具说明书」递给模型；==模型只会回一句「请帮我调 query_order，参数 10001」==，真正查数据库的是你的后端，查完要用 `ToolMessage` 把结果送回去。

## 1.7 RAG / 向量库层

| 英文 | 中文叫法 | 作用（大白话） | 出处 |
| --- | --- | --- | --- |
| `Document` | 文档对象 | RAG 基础数据结构 = 正文 + 元数据，不是数据库表 | 27 章 |
| `page_content` | 文档正文 | 真正被检索、被拼进 Prompt 的文本 | 27 章 |
| `metadata` | 元数据 | 来源、文件名、页码、文档 ID；引用来源就靠它 | 27 章 |
| `Chunk` | 文本块 | 长文档切出来的小片段 | 27 章 |
| `RecursiveCharacterTextSplitter` | **递归字符文本切分器**（原文译名） | 按「段落 → 换行 → 空格 → 字符」逐级切 | 27 章补充 |
| `chunk_size` / `chunk_overlap` | 块大小 / 重叠量 | 每块多大字符、相邻块重复多少字符 | 27 章 |
| `separators` | 分隔符列表 | 递归切分时优先保留哪些结构 | 27 章 |
| `split_text` / `create_documents` / `split_documents` | 切字符串 / 造文档 / 切文档 | 分别产出 `list[str]` / `Document` / `list[Document]` | 27 章补充 |
| `Embeddings` | 嵌入模型接口 | 统一接口：`embed_documents(texts)` / `embed_query(text)` | 27 章 |
| `VectorStore` | 向量库 | 存「文本 + 向量」，提供增删查 | 27 章 |
| `Chroma` | Chroma 向量库类 | `langchain-chroma` 里的核心 VectorStore 实现 | 27 章 |
| `collection_name` | 集合名 | 可以理解成「知识库名称」 | 27 章补充 |
| `embedding_function` | 嵌入函数 | 文档和 query 用哪个模型转向量 | 27 章 |
| `persist_directory` | 持久化目录 | 数据存到本地哪个目录，重启后可复用 | 27 章 |
| `add_documents` | 写入文档 | 把 `list[Document]` 写进向量库 | 27 章 |
| `similarity_search` | 相似度搜索 | 直接按 query 找最相似的 k 个文档 | 27 章 |
| `as_retriever` | 转成检索器 | 把 VectorStore 包成标准 Retriever，方便接链 / Agent | 27 章 |
| `search_kwargs` | 检索参数 | 常传 `{"k": 4}`，也可带 `filter` 做权限过滤 | 27、28 章 |
| `BaseRetriever` | 检索器基类 | 输入字符串 query，输出 `list[Document]` | 27 章 |
| `Top K` | 取前 K 条 | 只把最相关的 k 个 chunk 放进 Prompt | 27 章 |
| `sources` / `citations` | 引用来源 | 从 `metadata` 里取，不该让模型自己编 | 27、28 章 |

> [!note] 大白话
> RAG 流水线：==切（splitter）→ 变向量（embedding）→ 存（Chroma）→ 查（Retriever）→ 拼进 Prompt → 生成答案==。`VectorStore` 管「怎么存怎么搜」，`Retriever` 只管「给个问题，还我几篇文档」。

---

# 二、核心类详解｜叫什么 · 干什么 · 能传什么参数

> [!warning] 口径说明
> 下面「构造参数 / 方法参数」全部来自课程原文示例；原文没写的参数不臆造，统一放到 [[#六、课程未展开的官方口径补充]]。表中「传参」一栏即用户关心的「这个函数可以传什么样的参数」。

## 2.1 `Runnable`（统一可执行协议）

> [!note] 大白话
> 它不是一个能 `new` 出来的类，而是一张「会员卡」：==只要是 Runnable，就保证有 invoke / ainvoke / stream / astream / batch==。

| 项目 | 内容 | 出处 |
| --- | --- | --- |
| 是什么 | 「LangChain 统一可执行协议」「所有可运行组件的统一接口」 | 21 章 |
| 哪些是 Runnable | `PromptTemplate`、`ChatModel`、`OutputParser`、`RunnableLambda`、`Retriever`、`Chain` | 21 章 |
| 标准方法 | `invoke()` / `ainvoke()` / `batch()` / `stream()` / `astream()`（`abatch` 仅列名） | 21、22 章 |
| 组合方式 | `chain = prompt \| model \| parser`；`\|` 表示前一个输出传给后一个 | 20、21 章 |
| 三问口诀 | 它是不是 Runnable？它输入什么？它输出什么？能不能和别的 Runnable 串起来？ | 21 章 |

**课程给出的输入输出契约表（21 章「常见错误四」原文）**：

| 组件 | 输入 | 输出 |
| --- | --- | --- |
| `prompt` | `dict` | `PromptValue` / `messages` |
| `model` | `messages` | `AIMessage` |
| `parser` | `AIMessage` | `str` / `dict` / Pydantic 对象 |

> [!important] 一句话
> ==「如果输入输出不匹配，chain 就会报错」==（21 章原文）。这是理解第三章 invoke 传参的钥匙。

## 2.2 `ChatOpenAI` / `ChatModel`（聊天模型）

> [!note] 大白话
> 它就是「会调大模型的那个对象」，喂消息数组进去，吐一个 `AIMessage` 出来。

| 项目 | 内容 | 出处 |
| --- | --- | --- |
| 导入 | `from langchain_openai import ChatOpenAI`（旧写法 `langchain.chat_models` 已不推荐） | 21、22 章 |
| 中文叫法 | 聊天模型集成入口 / 模型调用对象 | 21、22 章 |
| 作用 | 通过 `base_url` / `api_key` / `model` 接任意 OpenAI-compatible 模型（DeepSeek、通义） | 21、22 章 |

**构造参数（课程示例里出现过的）**：

| 参数 | 传什么 | 示例 |
| --- | --- | --- |
| `model` | 模型名字符串 | `"deepseek-chat"` / `"qwen-plus"` / `"gpt-4o-mini"` |
| `api_key` | 密钥字符串 | `"xxx"` / `settings.deepseek_api_key` |
| `base_url` | 服务地址字符串 | `"https://api.deepseek.com"` |
| `temperature` | 浮点，采样温度 | `0.7` / `0`（工具、意图识别用 0） |
| `streaming` | 布尔，是否流式 | `True` / `False` |

**常用方法（第一个位置参数就是「输入」）**：

| 方法 | 可传参数 | 返回 |
| --- | --- | --- |
| `invoke(input)` | `str` 或 `list[BaseMessage]`（课程统一用后者） | `AIMessage`，取 `.content` |
| `ainvoke(input)` | 同上 | `AIMessage` |
| `stream(input)` / `astream(input)` | 同上 | 迭代出 `AIMessageChunk`，取 `.content` |
| `batch(inputs)` | `list[str]`（一批独立输入，如 3 个问题） | `list[AIMessage]` |
| `bind_tools(tools)` | 见 2.9 | 绑定后的 Runnable ChatModel |
| `with_structured_output(schema)` | 见 2.7 | 包装后的 Runnable |

> [!example] 关键示例（22 章）
> ```python
> # 简写：字符串，LangChain 自动转成用户消息（适合 demo）
> response = model.invoke("请解释 LangChain。")
>
> # 课程推荐：显式写消息数组，才能控制 system / history / tool / assistant
> messages = [
>     SystemMessage(content="你是一个专业 AI 助手。"),
>     HumanMessage(content="请解释 LangChain。"),
> ]
> response = model.invoke(messages)
> print(response.content)          # 返回的是 AIMessage，不是字符串！
> ```
> 出处：[[第 22 章｜LangChain Model 与 Message-obisidian|第 22 章]]

## 2.3 四个 Message 类

> [!note] 大白话
> 就是给 `role` 换了身面向对象的衣服：`system`/`user`/`assistant`/`tool` 各自对应一个类。

| 类名 | 中文 | 对应 role | 构造参数（原文） | 关键字段 |
| --- | --- | --- | --- | --- |
| `SystemMessage` | 系统消息 | `system` | `content=` | `.type` / `.content` |
| `HumanMessage` | 用户消息 | `user` | `content=` | `.type` / `.content` |
| `AIMessage` | 模型消息 | `assistant` | `content=` | `.content` / `.tool_calls` / `.usage_metadata` / `.response_metadata` / `.id` |
| `ToolMessage` | 工具结果消息 | `tool` | `content=` + ==`tool_call_id=`（必填）== | `.content` / `.tool_call_id` |
| `AIMessageChunk` | 模型消息块 | — | 不由用户构造，`stream` 产出 | `.content` / `.id` |

> 通用：每个 Message 都有 `.type`、`.content`、`.model_dump()`；`type` 取值 `system / human / ai / tool`（22 章）。
> 出处：[[第 22 章｜LangChain Model 与 Message-obisidian|第 22 章]]

## 2.4 `ChatPromptTemplate` / `PromptTemplate` / `MessagesPlaceholder`

> [!note] 大白话
> `PromptTemplate` 吐字符串；`ChatPromptTemplate` 吐「多角色消息列表」；`MessagesPlaceholder` 是后者里专门给历史消息留的坑位。

### `ChatPromptTemplate`

| 项目 | 内容 | 出处 |
| --- | --- | --- |
| 导入 | `from langchain_core.prompts import ChatPromptTemplate` | 20、23 章 |
| 构造 | `from_messages([...])` | 20、23 章 |
| 消息列表元素写法（课程出现两种） | ① `(角色, 内容)` 元组，角色用 `"system"` / `"human"`，变量写 `{var}`；② `MessagesPlaceholder(...)` 对象直接作为元素 | 23 章 |
| 附加关键字参数 | `metadata=`（dict）、`tags=`（list） | 23 章 |

**常用方法**：

| 方法 | 可传参数 | 返回 |
| --- | --- | --- |
| `.invoke(variables)` | ==`dict`，键 = 模板变量名==（如 `{"role_name": ..., "question": ...}`） | `ChatPromptValue`（不是 list、不是 str），用 `.messages` 取消息 |
| `.partial(...)` | 关键字变量，如 `format_instructions=`、`role_name=`、`current_date=` | 新的 prompt，`input_variables` 变少 |
| `.input_variables` / `.optional_variables` / `.partial_variables` | 属性，只读 | 变量列表 |
| `.metadata` / `.tags` | 属性 | dict / list |

> [!example] 最小示例（23 章）
> ```python
> prompt = ChatPromptTemplate.from_messages([
>     ("system", "你是一个专业的 {role_name}。"),
>     ("human", "请回答：{question}"),
> ])
> prompt_value = prompt.invoke({"role_name": "课程助教", "question": "什么是 LangChain？"})
> print(prompt_value.messages)     # 这才是要喂给 ChatModel 的东西
> ```

### `MessagesPlaceholder`（消息占位符）

| 参数 | 传什么 | 作用 | 示例 |
| --- | --- | --- | --- |
| `variable_name` | 字符串 | 声明要读哪个变量 | `"history"` |
| `optional` | 布尔 | `True` = 没传历史也不报错，返回空列表（新会话必备） | `True` |
| `n_messages` | 整数 | 最多插入几条历史消息，防 token 爆炸 | `6` / `8` / `10` |

> [!warning] 它不负责查历史
> 「MessagesPlaceholder 不负责查历史。它只负责占位。历史消息从哪里来？由业务系统决定」（23 章）。
> `history` 变量的值必须是 ==`list[BaseMessage]` 或 LangChain 支持的 tuple 消息格式==，传字符串会报错或渲染异常（23 章「常见错误二」）。

> [!example] 正确用法（23 章）
> ```python
> prompt = ChatPromptTemplate.from_messages([
>     ("system", "你是一个专业 AI Agent 课程助教。"),
>     MessagesPlaceholder(variable_name="history", optional=True, n_messages=6),
>     ("human", "{user_question}"),
> ])
> prompt_value = prompt.invoke({
>     "history": [HumanMessage(content="什么是 AI Agent？"), AIMessage(content="...")],
>     "user_question": "那 LangChain 和 AI Agent 有什么关系？",
> })
> ```
> 出处：[[第 23 章｜LangChain Prompt-obisidian|第 23 章]]

## 2.5 三个 `OutputParser`（输出解析器）

> [!note] 大白话
> 模型回的是 `AIMessage` 对象；解析器决定最后你手里是字符串、字典还是校验过的对象。

| 类 | 中文 | 构造参数 | 入参 / 调用方式 | 返回 |
| --- | --- | --- | --- | --- |
| `StrOutputParser` | 字符串解析器 | `StrOutputParser()` 空构造 | 作为链的一环，上游给它 `AIMessage` | `str` |
| `JsonOutputParser` | JSON 解析器 | `JsonOutputParser()` 空构造 | 同上 | Python `dict` |
| `PydanticOutputParser` | Pydantic 解析器 | ==`pydantic_object=`==（Pydantic 类） | 链里接上游；也可 `parser.parse(raw_text)` 传 `str` | Pydantic 对象 |

| 方法 | 可传参数 | 说明 |
| --- | --- | --- |
| `get_format_instructions()` | 无参 | 生成 JSON 格式说明，常配 `.partial(format_instructions=...)` 固定进模板 |
| `parser.parse(raw_text)` | `str` | 直接解析，失败抛 `OutputParserException` |

> 出处：[[第 24 章｜LangChain Structured Output-obisidian|第 24 章]]（原文明确写「OutputParser 就是输出解析器」）。

## 2.6 `with_structured_output`

> [!note] 大白话
> 不用 Parser 拼链也能拿结构化对象：给模型套一层壳，直接吐 Pydantic 对象。

| 项目 | 内容 | 出处 |
| --- | --- | --- |
| 调用方式 | `structured_model = model.with_structured_output(IntentClassificationResult)` | 24 章 |
| `schema` 可传形式（原文） | Pydantic 类、TypedDict、JSON Schema、OpenAI function schema | 24 章 |
| 包装后调用 | `structured_model.invoke([...])` 传**消息数组** | 24 章 |
| 返回 | Pydantic 对象（`result.model_dump()` 查看） | 24 章 |
| 注意 | 不同 provider 支持程度不同；失败时 fallback 到 `PydanticOutputParser` | 24 章 |

## 2.7 `RunnableLambda`

> [!note] 大白话
> 想把自己写的普通函数塞进 `\|` 链里？先用它包一下。

| 项目 | 内容 | 出处 |
| --- | --- | --- |
| 构造 | `RunnableLambda(add_one)` / `RunnableLambda(retrieve_context)` | 21、27 章 |
| 输入 | ==由你那个函数决定==：课程里出现过 `chain.invoke(10)`（int）和 `chain.invoke({...})`（dict） | 21、27 章 |
| 输出 | 函数返回值；会成为链里下一环的输入 | 21 章 |

## 2.8 `@tool` / `StructuredTool` / `BaseTool`

> [!note] 大白话
> 把业务函数变成「模型能看懂、能点名调用」的工具；`StructuredTool` 是更严谨的版本，参数用 Pydantic 写死。

| 类 / 装饰器 | 中文 | 构造 / 参数 | 出处 |
| --- | --- | --- | --- |
| `@tool` | 工具装饰器 | 课程里全部是**无参写法**：函数名=工具名、docstring=描述、函数签名=参数 schema。原文提到可定制工具名、描述、参数 schema，但未给带参示例 | 20、25、26 章 |
| `StructuredTool.from_function` | 从函数构造结构化工具 | ==`coroutine=`==（异步函数）、`name=`（字符串）、`description=`（给模型看的多行说明）、`args_schema=`（Pydantic 类） | 25、27 章 |
| `BaseTool` | 工具基类 | 课程只用作类型标注 `dict[str, BaseTool]`，没有继承它写 `_run` | 25 章 |

**工具对象的方法与属性**：

| 成员 | 传参 | 返回 / 说明 |
| --- | --- | --- |
| `tool.ainvoke(args)` | ==`dict`，键 = 函数参数名==，如 `{"order_id": "10001"}` | 工具执行结果（课程里是字符串或 JSON 字符串） |
| `tool.invoke(args)` | `dict`，同上（20、21 章示例 `query_order.invoke({"order_id": "10001"})`） | 同上，同步版 |
| `.name` / `.description` / `.args` | 属性 | 工具名 / 描述 / 参数 schema |

> 出处：[[第 25 章｜LangChain Tool-obisidian|第 25 章]]

## 2.9 `bind_tools`

> [!note] 大白话
> 只递说明书，不动手干活。

| 项目 | 内容 | 出处 |
| --- | --- | --- |
| 调用 | `model_with_tools = model.bind_tools(tools)` | 22、25 章 |
| `tools` 可传类型（原文） | ==dict、Pydantic 类型、Python callable、BaseTool 序列==；课程实际传 `list[BaseTool]` | 25 章 |
| 其它参数 | `tool_choice=`：`auto` / `none` / `required` / 指定工具名（最常用 `auto`） | 25 章 |
| 返回 | 绑定工具后的 Runnable ChatModel，之后照样 `.invoke(messages)` | 25 章 |
| 结果读取 | `response.tool_calls` → `[{"name": ..., "args": {...}, "id": ..., "type": "tool_call"}]` | 25 章 |

## 2.10 `create_agent`

> [!note] 大白话
> v1 里造 Agent 的标准入口，返回的是「会自动循环调工具直到满意为止」的图对象。

| 参数 | 传什么 | 出处 |
| --- | --- | --- |
| `model` | 模型名字符串 或 `ChatModel` 实例（课程推荐传 `ChatOpenAI` 对象） | 26 章 |
| `tools` | 工具列表 `list[BaseTool]` | 26 章 |
| `system_prompt` | 字符串（Agent 行为规则） | 26 章 |
| `middleware` / `response_format` | 原文只列名，未展开 | 26 章 |

**调用方法**：

| 方法 | 传参 | 返回 |
| --- | --- | --- |
| `agent.invoke(state)` | ==`{"messages": [{"role": "user", "content": "..."}]}`== | dict，用 `result["messages"]` 取全过程消息 |
| `agent.ainvoke(state)` | 同上 | 同上 |
| `agent.stream(state, stream_mode="updates")` | 第一个参数同上 dict；额外关键字参数 `stream_mode` | 逐块输出中间步骤 |

> 出处：[[第 26 章｜LangChain Agent-obisidian|第 26 章]]、[[第 28 章｜LangChain Agent + RAG-obisidian|第 28 章]]

## 2.11 `Document` / `RecursiveCharacterTextSplitter` / `Chroma` / Retriever

> [!note] 大白话
> `Document` 是「一段正文 + 一张身份证」，splitter 负责切，Chroma 负责存，Retriever 负责查。

### `Document`

| 字段 | 传什么 | 作用 |
| --- | --- | --- |
| `page_content` | 字符串 | 正文 |
| `metadata` | dict | 来源 / 文件名 / 文档 ID / chunk_id / 权限等，引用来源从这里取 |

### `RecursiveCharacterTextSplitter`

| 参数 | 传什么 | 课程取值 |
| --- | --- | --- |
| `chunk_size` | 整数，每块最大字符数（**不是严格等于**） | `500`（教学案例 `80` / `300`） |
| `chunk_overlap` | 整数，相邻块重叠字符数 | `80`（补充章 `50` / `20`） |
| `separators` | 字符串列表，递归切分分隔符 | `["\n## ", "\n# ", "\n\n", "\n", "。", "，", " ", ""]` |

| 方法 | 传参 | 返回 |
| --- | --- | --- |
| `split_text(text)` | 单个 `str` | `list[str]` |
| `create_documents(texts)` | `list[str]`，如 `[text]` | `list[Document]` |
| `split_documents(documents)` | `list[Document]` | `list[Document]`（带 metadata） |

### `Chroma`（VectorStore）

| 构造参数 | 传什么 | 说明 |
| --- | --- | --- |
| `collection_name` | 字符串 | 知识库 / 集合名，如 `"ai_agent_course_kb"` |
| `embedding_function` | `Embeddings` 实例 | 文档和 query 用哪个模型转向量 |
| `persist_directory` | 路径字符串 | 本地持久化目录，重启后复用 |

| 方法 | 传参 | 返回 |
| --- | --- | --- |
| `add_documents(...)` | `documents=list[Document]`（+ `ids=list[str]`）；也可位置参数直接传 list | 写入 id 列表 |
| `similarity_search(query, k)` | `query=str`，`k=int`（默认 4） | `list[Document]` |
| `as_retriever(search_kwargs=...)` | `{"k": 4}`；权限场景可加 `filter` | `BaseRetriever` |

### `BaseRetriever`

| 方法 | 传参 | 返回 |
| --- | --- | --- |
| `retriever.invoke(query)` | ==`str`，一个查询字符串== | `list[Document]` |

> 「它不关心底层是向量库 / BM25 / 搜索引擎 / 数据库 / 外部 API / Graph RAG，它只关心：给我一个 query，我返回相关 documents」（27 章原文）。
> 出处：[[第 27 章｜LangChain RAG-obisidian|第 27 章]]、[[第 27 章补充｜chromadb、langchain-chroma、langchain-text-splitters 介绍与使用-obisidian|第 27 章补充]]

---

# 三、专题｜invoke 到底该传什么

> [!abstract] 这是本手册最想解决的一个困惑
> 「看了一些案例，发现有些传数组，有些传对象」——不是写错了，==也不是 `invoke` 有两种用法，而是你调用的是不同的组件==。

## 3.1 一句话答案

> [!important] 核心结论
> `invoke` 是 **Runnable 协议的方法**，不是全局函数。每个 Runnable 都有自己的 `Input`（输入类型）。
> **你调用谁，就按谁的口味传**：
> - 调 `prompt` / `agent` / `tool` / 以它们开头的 `chain` → 传 ==对象（dict）==
> - 调 `model`（含 `model_with_tools`、`structured_model`）→ 传 ==数组（消息列表）==，也允许传 `str`
> - 调 `retriever` → 传 ==字符串（query）==
> - 调 `batch` → 传 ==数组（一批独立输入）==
> - 调 `parser` → 传 ==`AIMessage`==
>
> 大白话：==同一个动词「喂」，喂猫给鱼、喂兔子给菜，不是动词有歧义，是对象不一样。==

### 原理版｜为什么到处都是 invoke

> [!note] 先给一句话定性
> `invoke` **不是「调用大模型」**，而是 ==让一个 Runnable 跑一次、拿回一个输出==。它到处出现，是因为 Prompt / Model / Parser / Retriever / Tool / Agent / Chain 全都是**同一个接口的实现**。

**Java 类比（多年 Java 经验可以直接套）**，官方 `Runnable` 大致长这样：

```java
// 这是类比示意，不是 LangChain 源码
public interface Runnable<I, O> {
    O invoke(I input, RunnableConfig config);   // 同步跑一次
    // 同一接口还统一规定了 ainvoke / stream / astream / batch / abatch
}
class ChatPromptTemplate implements Runnable<Map<String,Object>, ChatPromptValue> { ... }
class ChatModel          implements Runnable<List<BaseMessage>, AIMessage>      { ... }
class Retriever          implements Runnable<String, List<Document>>             { ... }
```

> [!tip] 大白话
> Java 里 `List.get()` / `Map.get()` / `Optional.get()` 都叫 `get`，方法名一样、参数和返回值各归各类——`invoke` 就是这种情况。Java 的 `I` 是编译期泛型参数；Python 没这层约束，改由每个实现自己声明 `InputType` / `input_schema`，==所以看不到 IDE 类型提示，只能靠记契约==，这才是「数组还是对象」困惑的真正来源。

**三层心智模型**（查表版见 [[#3.3 判定表｜看到 `.invoke(...)` 先问「谁在调」]]，这里是原理版）：

| 层次 | 要理解的事 | 解释的现象 |
| --- | --- | --- |
| 语法层 | `invoke` 是**接口方法**，不是全局函数；同名不同实现 | 为什么 LangChain、Agent、Retriever 里都有它 |
| 契约层 | `Runnable` 是泛型接口，每个实现自带一份 `Input → Output` 契约 | 为什么有的传 dict、有的传数组、有的传 str |
| 粒度层 | 一次 `invoke` = 被调对象「跑一次」，粒度由对象决定 | 为什么 `agent.invoke` 内部还会调很多次 `invoke` |

#### ① 统一协议：六份契约，一个方法名

| 组件 | 入 | 出 |
| --- | --- | --- |
| `ChatPromptTemplate` | `dict` 模板变量 | `ChatPromptValue` |
| `ChatModel` | 消息数组（或 `str` 简写） | `AIMessage` |
| `OutputParser` | `AIMessage` | `str` / Pydantic 对象 |
| `Retriever` | `str` 查询文本 | `list[Document]` |
| `Tool` | `dict` 工具参数名 | 工具结果 |
| `Agent` | `dict` 状态 | `dict` 状态 |

> 课程 21 章「常见错误四：不知道 chain 的输入输出」写的 `prompt 输入 dict → model 输入 messages → parser 输入 AIMessage`，说的就是这张契约表。==点号前面是谁，决定括号里传什么==。

#### ② 组合模式：为什么 `chain.invoke()` 也叫 invoke

`|` 把多个 Runnable 串成的 `RunnableSequence`，**自己仍然是 Runnable**（组合模式；类比 Servlet Filter 链、`CompletableFuture.thenApply()` 返回同类）。所以 `chain.invoke` 与 `prompt.invoke` 是同一个方法名，只是执行范围不同：

```mermaid
flowchart LR
    IN["chain.invoke(dict)"] --> SEQ["RunnableSequence 自身也是 Runnable"]
    SEQ --> P["prompt.invoke(dict)"]
    P --> M["model.invoke(messages)"]
    M --> PA["parser.invoke(AIMessage)"]
    PA --> OUT["str"]
```

> [!note] 大白话
> 你只写一次调用，框架在内部自动接力三次，==每一环的输出自动喂给下一环==；链首决定「入口吃什么」，链尾决定「出口吐什么」。所以链首是 `RunnableLambda(add_one)` 时就能 `chain.invoke(10)`（21 章真有这个例子）。

#### ③ 调用粒度：一次 invoke 不等于一次模型调用

| 被调对象 | 一次 `invoke` 实际做了什么 | 内部还有多少次 `invoke` |
| --- | --- | --- |
| `Tool` / `Retriever` | 一次函数调用 / 一次检索 | 0，原子操作 |
| `Chain` | 按顺序跑完链上每一环 | 环数 |
| `Agent` | 跑完一整轮：模型 → 工具 → `ToolMessage` 回灌 → 再调模型 | 3 ~ N，**会循环** |

> [!important] 大白话
> ==`invoke` 的「一次」是相对于被调对象而言的==：Retriever 是原子操作，Chain 是一条流水线，Agent 是一整轮循环。这也解释了为什么 `agent.invoke(...)` 明显比 `retriever.invoke(...)` 慢、且一次调用会产生多次模型请求。

> [!warning] 以下属官方口径，课程未展开
> - `invoke` 的**第二个参数**是 `config`（`RunnableConfig`），传 tags / metadata / callbacks / 超时等调用上下文，类似 Java 的 `RequestContext` / MDC；课程案例一律省略了它。
> - 官方 `Runnable` 是泛型 `ABCGeneric[Input, Output]`，带 `InputType` 与 `input_schema`，拿不准该传什么时可以在运行时查对象声明的输入 schema，比翻案例可靠。
> - 同族方法：`stream` 是分块版（对应 `SseEmitter` 场景）、`batch` 是批量版（==这里的数组是「多个独立输入」，不是多条消息==）、`ainvoke` / `astream` 是异步版。
> - 本机环境未安装 `langchain_core`，以上补充按官方 Reference 说明整理，**未实跑验证**，与讲义正文请分开看待。

## 3.2 底层原因：Runnable 的输入输出契约

课程 21 章给出的三问口诀和契约表（见 [[#2.1 `Runnable`（统一可执行协议）]]）已经点破了：

```plain
prompt 输入：dict            prompt 输出：PromptValue / messages
model  输入：messages        model  输出：AIMessage
parser 输入：AIMessage       parser 输出：str / dict / Pydantic 对象
```

而 `|` 组成的链，本质是逐个调用（21 章原文）：

```python
# chain = prompt | model | parser 展开后就是：
messages   = prompt.invoke(input)      # input 是 dict
ai_message = model.invoke(messages)    # 上一步输出变成这一步输入
result     = parser.invoke(ai_message) # 再变成下一步输入
```

> [!note] 大白话
> ==链首决定「入口吃什么」，链尾决定「出口吐什么」，中间每一环自动接力==。所以 `chain.invoke({...})` 传 dict，是因为链首是 prompt；如果链首是 `RunnableLambda(lambda x: x + 1)`，就能 `chain.invoke(10)`（21 章真有这个例子）。

## 3.3 判定表｜看到 `.invoke(...)` 先问「谁在调」

| 调用对象 | 该传什么 | 课程里的实际代码 | 为什么 |
| --- | --- | --- | --- |
| `prompt.invoke(...)` | **dict**：键 = 模板变量 | `prompt.invoke({"topic": "LangChain Prompt"})` | 模板要按名字填 `{topic}` 等变量 |
| `model.invoke(...)` | **list[BaseMessage]**（或 `str`） | `model.invoke(messages)` / `model.invoke("请解释 LangChain。")` | 聊天模型的输入就是一段对话消息序列 |
| `model_with_tools.invoke(...)` | **list[BaseMessage]** | `model_with_tools.invoke([SystemMessage(...), HumanMessage(...)])` | 它仍是 ChatModel，只是多了工具说明书 |
| `structured_model.invoke(...)` | **list[BaseMessage]** | `structured_model.invoke([SystemMessage(...), HumanMessage(...)])` | 同上，只是输出被包成 Pydantic 对象 |
| `chain.invoke(...)` | **看链首**：通常是 dict | `chain.invoke({"question": ...})` | 链首是 prompt → 要模板变量 |
| `chain.invoke(...)`（纯函数链） | **任意类型** | `chain.invoke(10)` | 链首是 `RunnableLambda(add_one)` → 要 int |
| `parser.parse(...)` | **str** | `parser.parse(raw_text)` | 解析器直接吃原始文本 |
| `tool.invoke/ainvoke(...)` | **dict**：键 = 工具参数名 | `query_order.invoke({"order_id": "10001"})` | 工具本质是「带名字参数的函数调用」 |
| `retriever.invoke(...)` | **str**：一个 query | `retriever.invoke("员工年假有几天？")` | Retriever 契约：字符串进、文档列表出 |
| `agent.invoke/ainvoke(...)` | **dict**：`{"messages": [...]}` | `agent.invoke({"messages": [{"role": "user", "content": "帮我查订单"}]})` | Agent 的输入是「状态对象」，`messages` 是状态里的键 |
| `agent.stream(...)` | 同上 dict + `stream_mode="updates"` | `agent.stream({"messages": [...]}, stream_mode="updates")` | 状态对象 + 额外关键字参数 |
| `model.batch(...)` | **list[str]**（一批输入） | `model.batch(questions)` | batch = 一次跑多个**独立**输入 |

> [!tip] 一眼判定口诀
> ==看到 `{}` 想「模板变量 / 状态 / 工具参数」；看到 `[]` 想「消息序列 或 一批输入」；看到 `"..."` 想「query 或 demo 简写」。==

## 3.4 「数组」其实有四种完全不同的语义

这是最容易混的地方——同样是中括号，含义不一样：

| 写法 | 数组里装什么 | 代表什么 | 出处 |
| --- | --- | --- | --- |
| `model.invoke([SystemMessage(...), HumanMessage(...)])` | 消息对象 | ==一轮对话的完整上下文==（一次调用） | 22 章 |
| `model.batch(["问题1", "问题2", "问题3"])` | 字符串 | ==三次独立调用==，返回 3 个结果 | 22 章 |
| `prompt.invoke({"history": [HumanMessage(...), AIMessage(...)]})` | 消息对象 | 历史消息，填给 `MessagesPlaceholder` 这个坑位 | 23 章 |
| `model.bind_tools([query_order, query_logistics])` | 工具对象 | 可用的工具清单 | 25 章 |
| `create_agent(tools=[...])` | 工具对象 | Agent 能用的工具清单 | 26 章 |
| `response.tool_calls` | dict | 模型一次可能请求**多个**工具，别只处理第一个 | 25 章 |

> [!note] 大白话
> `invoke` 里的数组通常是「==一条对话里的多条消息==」；`batch` 里的数组是「==多个各跑各的问题==」；`history` 的数组是「==以前聊过的话==」。三者长得像，别当一回事。

## 3.5 「对象（dict）」也有三种语义

| 写法 | dict 的键从哪来 | 出处 |
| --- | --- | --- |
| `prompt.invoke({"role_name": ..., "question": ...})` | 模板里的 `{role_name}` `{question}`；少传会报 `KeyError / missing variables` | 23 章 |
| `tool.ainvoke({"order_id": "10001"})` | 工具函数参数名 / `args_schema` 字段名 | 25 章 |
| `agent.invoke({"messages": [...]})` | Agent 状态固定键 `messages`，值是消息 dict 列表 | 26 章 |
| `chain.invoke({"question": ..., "context": ...})` | RAG Prompt 里的两个模板变量 | 27 章 |

> [!warning] 特别注意
> `agent.invoke` 的 dict 里 ==`messages` 的值又是数组==，数组元素还是 dict（`{"role": "user", "content": ...}`）。所以「对象和数组」经常是**嵌套**出现的，不是二选一。

## 3.6 决策图

```mermaid
flowchart TD
    A[看到 .invoke X] --> B{X 是谁?}
    B -->|prompt / 以 prompt 开头的 chain| C["传 dict：模板变量名 → 值"]
    B -->|model / model_with_tools<br/>structured_model| D["传 list 消息对象<br/>（或简写 str）"]
    B -->|tool| E["传 dict：工具参数名 → 值"]
    B -->|retriever| F["传 str：query"]
    B -->|agent| G["传 dict：{'messages': [...]}"]
    B -->|parser.parse| H["传 str：原始文本"]
    B -->|RunnableLambda 开头的 chain| I["传你函数要的类型<br/>（int / dict / ... 都行）"]
    C --> J[链首决定入参<br/>逐级自动接力]
    D --> J
    E --> J
    F --> J
    G --> J
    H --> J
    I --> J
    J --> K{"类型对不上?"}
    K -->|是| L["chain 报错 / KeyError<br/>检查变量与消息类型"]
    K -->|否| M[拿到输出：AIMessage / str / Document / Pydantic 对象]
```

## 3.7 常见报错对照

| 现象 | 原因 | 修法 |
| --- | --- | --- |
| `KeyError` / `missing variables` | `prompt.invoke` 少传了模板变量 | 补齐所有 `input_variables`，或用 `partial()` 预填 |
| `history` 传字符串导致渲染异常 | `MessagesPlaceholder` 只吃消息列表 | 传 `list[BaseMessage]` 或 tuple 消息列表 |
| 把 `response` 当字符串用 | `model.invoke()` 返回 `AIMessage` | 用 `response.content`，或链尾接 `StrOutputParser` |
| chain 报类型错 | 上下游输入输出不匹配（21 章） | 按契约表逐环检查，必要时插 `RunnableLambda` 转换 |
| async 函数里用 `invoke` 卡住 | 同步调用阻塞事件循环 | 换 `ainvoke` / `astream` / `abatch` |
| 模型不执行工具 | `bind_tools` 只是绑定 | 后端读 `tool_calls` → 执行 → 追加 `AIMessage` + `ToolMessage` → 再次调模型 |

## 3.8 速记卡

> [!quote] 三句话记住
> 1. ==`invoke` 是协议方法，输入类型由「被调用的 Runnable」声明，不由 invoke 决定。==
> 2. ==`dict` = 具名变量 / 状态 / 工具参数；`list` = 一条消息序列或一批输入；`str` = query 或偷懒简写。==
> 3. ==链 `A \| B \| C` 的入参 = A 的入参，中间类型必须逐级对齐，否则报错。==

---

# 四、按章速查索引

| 章节 | 本章引入的主要名词 | 笔记 |
| --- | --- | --- |
| 20 | `ChatOpenAI` `ChatPromptTemplate` `StrOutputParser` `PydanticOutputParser` `@tool` `Runnable` `LCEL` `\|` | [[第 20 章｜为什么需要 LangChain-obisidian\|打开]] |
| 21 | 包拆分、`ChatModel` `Message` `PromptTemplate` `OutputParser` `Runnable` `LCEL` `RunnableLambda` `Tool` `Agent` `Retriever` `Callback` | [[第 21 章｜LangChain 核心架构-obisidian\|打开]] |
| 22 | `SystemMessage` `HumanMessage` `AIMessage` `ToolMessage` `AIMessageChunk` `content_blocks` `usage_metadata` `tool_calls` `bind_tools` `invoke/ainvoke/stream/astream/batch` | [[第 22 章｜LangChain Model 与 Message-obisidian\|打开]] |
| 23 | `ChatPromptTemplate.from_messages` `MessagesPlaceholder` `variable_name` `optional` `n_messages` `PromptValue` `ChatPromptValue` `input_variables` `partial()` `metadata` `tags` | [[第 23 章｜LangChain Prompt-obisidian\|打开]] |
| 24 | `OutputParser` 三兄弟 `pydantic_object` `get_format_instructions()` `with_structured_output` `OutputParserException` `BaseModel` `Field` `Literal` | [[第 24 章｜LangChain Structured Output-obisidian\|打开]] |
| 25 | `@tool` `StructuredTool.from_function` `BaseTool` `args_schema` `bind_tools` `tool_choice` `AIMessage.tool_calls` `ToolMessage` `tool_call_id` | [[第 25 章｜LangChain Tool-obisidian\|打开]] |
| 26 | `create_agent` `model/tools/system_prompt` `{"messages": [...]}` `stream_mode="updates"` `LangGraph Graph API` | [[第 26 章｜LangChain Agent-obisidian\|打开]] |
| 27 | `Document` `page_content/metadata` `RecursiveCharacterTextSplitter` `Embeddings` `Chroma` `as_retriever` `similarity_search` `search_kwargs` | [[第 27 章｜LangChain RAG-obisidian\|打开]] |
| 27 补充 | `chromadb` `langchain-chroma` `langchain-text-splitters` `split_text` `create_documents` `split_documents` `collection.add/query` | [[第 27 章补充｜chromadb、langchain-chroma、langchain-text-splitters 介绍与使用-obisidian\|打开]] |
| 28 | `search_knowledge_base_tool` `Agent + RAG` `sources` `stream_mode` `ensure_rag_index` | [[第 28 章｜LangChain Agent + RAG-obisidian\|打开]] |

---

# 五、常见坑速查｜和参数类型有关的报错

> [!warning] 高频踩坑清单
> 1. **少传模板变量** → `KeyError / missing variables`（23 章）。
> 2. **`history` 传字符串** → 渲染异常；必须是消息列表（23 章）。
> 3. **Prompt 里写 JSON 没转义大括号** → 写成 `{{"intent": ...}}`，否则被当成变量（23 章）。
> 4. **把 `AIMessage` 当字符串** → 用 `.content` 或 `StrOutputParser`（22 章）。
> 5. **ToolMessage 缺 `tool_call_id`** → 多工具场景会乱（22、25 章）。
> 6. **工具调用闭环漏掉第一次 `AIMessage`** → `messages.append(first_response)` 后再 `extend(tool_messages)`（25 章）。
> 7. **工具参数写成 `data: dict`** → 模型乱猜参数；用 Pydantic `args_schema` 明确字段（25 章）。
> 8. **忘记 `format_instructions`** → Pydantic 解析失败；用 `.partial()` 固定进模板（24 章）。
> 9. **结构化输出盲目流式** → JSON 没生成完没法解析（24 章）。
> 10. **async 里用同步 `invoke`** → 阻塞事件循环（22 章）。
> 11. **旧导入路径** → `from langchain.chat_models import ChatOpenAI` / `from langchain.vectorstores import Chroma` 都是旧写法（21 章、27 补充）。
> 12. **版本不固定** → 包名 / 导入路径 / 推荐写法会变，锁 `>=1.3,<1.4` 并提交 `uv.lock`（21 章）。

---

# 六、课程未展开的官方口径补充

> [!warning] 以下内容**课程 20–28 章原文没有讲**，来自 LangChain 官方 Reference，用于把「为什么」补完整。课程笔记里请与原文口径区分。

## 6.1 `Runnable` 是泛型，输入类型是每个组件自己声明的

官方 Reference（`langchain_core.runnables.base.Runnable`）：

- 基类为 `ABCGeneric[Input, Output]`；
- 暴露 `InputType` / `OutputType` 属性，以及 `input_schema` / `output_schema`（Pydantic 模型），==用来声明这个 Runnable 接受什么输入、产出什么输出==；
- 关键方法职责：`invoke`/`ainvoke` 把**单个输入**变成输出；`batch`/`abatch` 把**多个输入**变成多个输出；`stream`/`astream` 把**单个输入**流式输出；
- 「All methods accept an optional `config` argument」，用于执行配置、tags、metadata、tracing；
- `RunnableSequence`：`A | B | C`，前者的输出即后者的输入；`RunnableParallel`：**同一个输入**分发给多个分支，输出一个 dict。

这从框架层面解释了第三章的结论：==不是 `invoke` 支持多种参数，而是每个 Runnable 的 `Input` 泛型不同==。

## 6.2 `invoke` 的第二参数 `config`

课程所有示例都只传了第一个位置参数。官方签名的语义是：

```python
runnable.invoke(input, config=None, **kwargs)
# config: RunnableConfig | None，可带 tags / metadata / callbacks / max_concurrency / run_name ...
```

> [!note] 大白话
> 第一个参数是「==喂什么数据==」，第二个参数是「==这次怎么跑==」（打标签、追踪、超时、并发、回调）。课程里的 `metadata` / `tags` 是加在 Prompt 模板上的，和这里的 `config` 不是同一层东西。

## 6.3 `BaseChatModel.invoke` 官方输入类型

官方 `BaseChatModel` 参考表给出的输入是：

```plain
str | list[dict | tuple | BaseMessage] | PromptValue   →   BaseMessage
batch 输入：list[上述类型]   →   list[BaseMessage]
```

也就是说课程的「传字符串」「传消息对象数组」都对，此外==消息还可以是 dict 或 tuple 形态==，`prompt.invoke()` 返回的 `PromptValue` 也能直接喂给模型（这正是 `prompt | model` 能成立的原因）。

## 6.4 其它课程未展开、但常见的名词

| 名词 | 说明 | 课程覆盖情况 |
| --- | --- | --- |
| `RunnableSequence` / `RunnableParallel` / `RunnablePassthrough` | 组合原语；课程只用 `\|` 和 `RunnableLambda` | 未展开 |
| `RunnableConfig` | `config` 参数的类型（TypedDict） | 原文 0 次 |
| `init_chat_model` | 按模型名统一初始化模型的便捷入口 | 原文 0 次，课程用 `ChatOpenAI` / 自建 `LangChainModelFactory` |
| `to_messages()` / `format_messages()` / `format_prompt()` | `PromptValue` / 模板的渲染方法 | 原文 0 次（只出现 `.messages` 与 `to_string()`） |
| `include_raw` / `strict` / `method` | `with_structured_output` 的其它参数 | 原文 0 次，只讲 schema 一个位置参数 |
| `@tool(name=..., description=..., args_schema=..., return_direct=...)` | 装饰器带参写法 | 原文只提到「可定制」，示例全是无参 |
| `BaseTool._run` / `_arun` | 自定义工具类覆写方法 | 原文 0 次，课程走 `StructuredTool` + `ainvoke` |
| `create_agent` 的 `checkpointer` / `state_schema` / `recursion_limit` | 持久化与步数限制 | 原文 0 次，课程用自定义 `AGENT_LIMITS` |
| `create_retriever_tool` / `Chroma.from_documents` / `PersistentClient` / `search_type` | RAG 常见 API | 原文 0 次，课程用 `StructuredTool.from_function` / `Chroma(...)` + `add_documents` / `chromadb.Client()` |
| `stream_events` / `astream_events` / `transform` / `batch_as_completed` | Runnable 其它方法 | 原文 0 次 |

---

> [!success] 一句话收尾
> 遇到陌生的 LangChain 名词，先问三件事：==它是不是 Runnable？它输入什么？它输出什么？==——这三问能解掉 80% 的「传参不知道该传啥」问题。
