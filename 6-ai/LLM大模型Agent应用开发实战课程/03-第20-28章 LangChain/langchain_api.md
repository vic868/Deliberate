---
title: LangChain 生态包全景 API 树
aliases:
  - LangChain API 速查手册
  - LangChain Ecosystem API Tree
tags:
  - AI/LangChain
  - AI/LangGraph
  - AI/DeepAgents
  - Architecture/API-Tree
  - MOC
created: 2026-12-19
status: completed
---

# LangChain 生态包全景 API 树

> [!abstract] 文档定位与阅读图例
> 本文档按 **包 → 模块 → 类/函数 → 方法 → 入参/返回值** 严格展开，完整覆盖 [[LangChain]]、[[LangGraph]] 与 [[DeepAgents]] 生态的核心 API 契约。
> - 📥 **IN**：方法或函数的输入参数（含类型与中文说明）
> - 📤 **OUT**：方法或函数的返回值（含类型与中文说明）
> - 点击带有 `+` / `-` 的 Callout 标题栏可自由折叠或展开长参数区块。

> [!tip] 快速目录（Quick Jump）
> 1. [[#1. `langchain-core`（零厂商依赖的核心抽象层）|1. langchain-core（核心抽象层）]]
> 2. [[#2. `langchain-text-splitters`（RAG 文本切分独立包）|2. langchain-text-splitters（RAG 文本切分）]]
> 3. [[#3. Partner Packages & `langchain-community`（厂商独立包与社区集成）|3. Partner & Community（厂商与社区集成）]]
> 4. [[#4. `langchain`（高层应用与 Agent 主包）|4. langchain（高层应用与 Agent 主包）]]
> 5. [[#5. `langgraph` 生态（状态图、循环、持久化与多 Agent 运行时）|5. langgraph 生态（状态图与持久化运行时）]]
> 6. [[#6. `deepagents`（开箱即用的深层 Agent Harness 框架）|6. deepagents（深层 Agent Harness）]]

---

## 1. `langchain-core`（零厂商依赖的核心抽象层）

#LangChain/Core #LCEL

### `langchain_core.prompts`（提示词模板模块）

> [!info]+ `Class: PromptTemplate`（纯文本提示词模板类）
> - **`from_template()`**
>   - 📥 **IN**: `template: str`（含占位符的文本模板）
>   - 📤 **OUT**: `PromptTemplate`（模板实例）
> - **`invoke()`**
>   - 📥 **IN**: `input: dict`（模板变量字典）, `config?: RunnableConfig`（运行配置）
>   - 📤 **OUT**: `StringPromptValue`（渲染后的文本提示对象）

> [!info]+ `Class: ChatPromptTemplate`（多角色对话提示词模板类）
> - **`from_messages()`**
>   - 📥 **IN**: `messages: Sequence[MessageLike]`（角色与内容元组列表）
>   - 📤 **OUT**: `ChatPromptTemplate`（对话模板实例）
> - **`invoke()`**
>   - 📥 **IN**: `input: dict`（变量字典）, `config?: RunnableConfig`（运行配置）
>   - 📤 **OUT**: `ChatPromptValue`（渲染后的多角色消息列表）

### `langchain_core.runnables`（[[LCEL]] 管道核心模块）

> [!info]+ `Class: Runnable`（所有可编排组件的统一基类）
> - **`invoke()`**
>   - 📥 **IN**: `input: Input`（单条输入）, `config?: RunnableConfig`（回调/标签/元数据）
>   - 📤 **OUT**: `Output`（单次同步执行结果）
> - **`batch()`**
>   - 📥 **IN**: `inputs: list[Input]`（批量输入列表）, `config?: RunnableConfig`（可配最大并发）
>   - 📤 **OUT**: `list[Output]`（按序返回的结果列表）
> - **`stream()`**
>   - 📥 **IN**: `input: Input`（单条输入）, `config?: RunnableConfig`（运行配置）
>   - 📤 **OUT**: `Iterator[Output]`（流式增量输出迭代器）

### `langchain_core.messages`（消息协议模块）

- **`Class: System / Human / AI / ToolMessage`**（系统/用户/模型/工具消息类）
  - **`__init__()`**
    - 📥 **IN**: `content: str | list`（消息正文）, `tool_call_id?: str`（工具调用ID）
    - 📤 **OUT**: `BaseMessage` 子类实例（标准对话消息对象）

### `langchain_core.output_parsers`（输出解析模块）

- **`Class: BaseOutputParser`**（输出解析器基类）
  - **`parse()`**
    - 📥 **IN**: `text: str`（大模型输出的原始文本）
    - 📤 **OUT**: `T`（解析后的 `str` / `dict` / Pydantic 对象）

### `langchain_core.tools`（工具抽象模块）

- **`Function: @tool()`**
  - 📥 **IN**: `func: Callable`（Python函数）, `args_schema?: type[BaseModel]`（入参校验模型）
  - 📤 **OUT**: `StructuredTool / BaseTool`（可供模型调用的工具对象）

### `langchain_core.language_models`（模型抽象模块）

- **`Class: BaseChatModel`**（对话模型统一基类）
  - **`invoke()`**
    - 📥 **IN**: `input: str | list[BaseMessage] | PromptValue`（对话输入）
    - 📤 **OUT**: `AIMessage`（含回复正文、`tool_calls`、token用量）

---

## 2. `langchain-text-splitters`（[[RAG]] 文本切分独立包）

#LangChain/RAG

> [!info]+ `Class: RecursiveCharacterTextSplitter`（递归字符切分器）
> - **`__init__()`**
>   - 📥 **IN**（初始化参数）:
>
>     | 参数名 | 类型 | 中文说明 |
>     | :--- | :--- | :--- |
>     | `chunk_size` | `int` | 单个文本切片的最大长度 |
>     | `chunk_overlap` | `int` | 相邻切片重叠长度（防止断句丢失上下文） |
>     | `separators?` | `list[str]` | 递归切分分隔符优先级列表 |
>
>   - 📤 **OUT**: `RecursiveCharacterTextSplitter`（切分器实例）
> - **`split_text()`**
>   - 📥 **IN**: `text: str`（待切分的长字符串）
>   - 📤 **OUT**: `list[str]`（切分后的字符串切片列表）
> - **`split_documents()`**
>   - 📥 **IN**: `documents: Iterable[Document]`（待切分的文档列表）
>   - 📤 **OUT**: `list[Document]`（保留元数据的文档切片列表）

---

## 3. Partner Packages & `langchain-community`（厂商独立包与社区集成）

#LangChain/Integrations

### `langchain-openai`（OpenAI 协议官方独立包）

> [!info]+ `Class: ChatOpenAI`
> - **`__init__()`**
>   - 📥 **IN**（初始化参数）:
>
>     | 参数名 | 类型 | 中文说明 |
>     | :--- | :--- | :--- |
>     | `model` | `str` | 模型名称（如 `gpt-4o`） |
>     | `temperature?` | `float` | 采样温度（越低越稳定） |
>     | `api_key?` | `str` | 接口密钥 |
>     | `base_url?` | `str` | 自定义网关或兼容接口地址 |
>     | `timeout?` | `float` | 单次请求超时时间（秒） |
>
>   - 📤 **OUT**: `ChatOpenAI`（继承 `BaseChatModel` 的模型实例）
> - **`invoke()`**
>   - 📥 **IN**: `input: str | list[BaseMessage]`（对话消息）
>   - 📤 **OUT**: `AIMessage`（模型生成的回复消息）

### `langchain-anthropic` / `langchain-google-genai`（Claude / Gemini 官方独立包）

- **`Class: ChatAnthropic / ChatGoogleGenerativeAI`**
  - **`__init__()`**
    - 📥 **IN**: `model: str`（模型名）, `api_key?: str`（密钥）, `temperature?: float`
    - 📤 **OUT**: `BaseChatModel` 子类实例

### `langchain-community`（社区长尾集成包）

- **`Class: DocumentLoader / VectorStore`**（各类加载器与向量库）
  - **`load() / similarity_search()`**
    - 📥 **IN**: 文件路径/URL 或 `query: str, k: int`（召回条数）
    - 📤 **OUT**: `list[Document]`（加载或检索到的文档列表）

---

## 4. `langchain`（高层应用与 Agent 主包）

#LangChain/Agents

### `langchain.agents`（标准 Agent 构建模块）

> [!note]+ `Function: create_agent()`（14 个核心参数）
> 📥 **IN**:
>
> | 参数名 | 类型 | 中文说明 |
> | :--- | :--- | :--- |
> | `model` | `str \| BaseChatModel` | 模型标识（如 `'openai:...'`）或实例 |
> | `tools` | `Sequence[BaseTool \| Callable]` | Agent 可调用的工具列表 |
> | `system_prompt` | `str \| SystemMessage \| None` | 系统级角色指令 |
> | `middleware` | `Sequence[AgentMiddleware]` | 模型/工具调用拦截中间件 |
> | `response_format` | `ToolStrategy \| ProviderStrategy \| Pydantic类` | 强制结构化输出格式 |
> | `state_schema` | `type[AgentState] \| None` | 自定义 Agent 状态结构 |
> | `context_schema` | `type[ContextT] \| None` | 运行时只读上下文结构 |
> | `checkpointer` | `BaseCheckpointSaver \| None` | 单线程状态/记忆持久化 |
> | `store` | `BaseStore \| None` | 跨线程长期记忆存储 |
> | `interrupt_before` | `list[str] \| None` | 指定节点执行前中断（[[HITL|人工介入]]） |
> | `interrupt_after` | `list[str] \| None` | 指定节点执行后中断（[[HITL|人工介入]]） |
> | `debug` | `bool = False` | 是否开启详细调试日志 |
> | `name` | `str \| None` | 作为子图节点嵌入时的名称标识 |
> | `cache` | `BaseCache \| None` | 节点级计算结果缓存 |
>
> 📤 **OUT**: `CompiledStateGraph`（编译好的可执行 [[LangGraph]] 图，invoke 返回 `AgentState`）

- **`Decorators: @before_model / @after_model / @wrap_model_call / @wrap_tool_call`**
  - 📥 **IN**: `func: Callable`（拦截钩子函数，接收 `state`/`request`/`handler`）
  - 📤 **OUT**: `AgentMiddleware`（可传入 `create_agent` 的中间件对象）
- **`Class: ToolStrategy / ProviderStrategy / AutoStrategy`**（结构化输出策略类）
  - **`__init__()`**
    - 📥 **IN**: `schema: type[BaseModel] | dict`（目标输出结构定义）
    - 📤 **OUT**: `ResponseFormatStrategy`（传入 `response_format` 的策略实例）

### `langchain.chat_models`（跨厂商模型工厂模块）

- **`Function: init_chat_model()`**
  - 📥 **IN**: `model: str`（模型名）, `model_provider?: str`（厂商名）, `**kwargs`
  - 📤 **OUT**: `BaseChatModel`（自动路由初始化的统一模型实例）

### `langchain.mcp`（[[MCP]] 协议适配模块，`pip install langchain[mcp]`）

- **`Class: MCPAdapter`**
  - **`__init__()`**
    - 📥 **IN**: `config: dict`（MCP Server 传输协议与启动命令配置）
    - 📤 **OUT**: `MCPAdapter`（MCP 客户端适配器实例）
  - **`get_tools()`**
    - 📥 **IN**: 无 / `server_name?: str`（指定服务名）
    - 📤 **OUT**: `list[BaseTool]`（从 MCP Server 动态加载的工具列表）

---

## 5. `langgraph` 生态（状态图、循环、持久化与多 Agent 运行时）

#LangGraph/Runtime #LangGraph/Checkpoint

### `langgraph`（核心包）→ `langgraph.graph`

- **`Constants: START / END`** — 图的虚拟入口与终点标识

> [!note]+ `Class: StateGraph`（有状态图构建器）
> - **`__init__()`**
>   - 📥 **IN**（构造参数）:
>
>     | 参数名 | 类型 | 中文说明 |
>     | :--- | :--- | :--- |
>     | `state_schema` | `type[TypedDict]` | 图全局状态结构（可配 reducer 合并规则） |
>     | `context_schema?` | `type` | 运行时不可变上下文（替代旧 `config_schema`） |
>     | `input_schema?` | `type` | 限制图入口接受的字段结构 |
>     | `output_schema?` | `type` | 限制图出口返回的字段结构 |
>
>   - 📤 **OUT**: `StateGraph`（未编译的图构建器实例）
> - **`add_node()`**
>   - 📥 **IN**: `node: str`（节点名）, `action: Callable`（执行函数）, `destinations?`（潜在跳转目标）, `timeout?`（超时）
>   - 📤 **OUT**: `StateGraph`（返回自身支持链式调用）
> - **`add_edge() / add_conditional_edges() / add_sequence()`**
>   - 📥 **IN**: `start_key, end_key` / `source, path`（路由函数） / `nodes`（顺序节点列表）
>   - 📤 **OUT**: `StateGraph`（返回自身）
> - **`set_entry_point() / set_finish_point()`**
>   - 📥 **IN**: `key: str`（指定入口或出口节点名称）
>   - 📤 **OUT**: `StateGraph`（返回自身）
> - **`compile()`**
>   - 📥 **IN**: `checkpointer?: BaseCheckpointSaver`（检查点）, `store?: BaseStore`（跨线程存储）
>   - 📤 **OUT**: `CompiledStateGraph`（可运行的编译后状态图）

- **`Class: CompiledStateGraph`**（可执行状态图）
  - **`invoke() / astream()`**
    - 📥 **IN**: `input: InputState`（初始状态）, `config?: RunnableConfig`（含 `thread_id`）
    - 📤 **OUT**: `OutputState`（最终状态） / `AsyncIterator`（异步流式事件）

### `langgraph.types`（控制流指令模块）

- **`Class: Command / Send`**
  - **`__init__()`**
    - 📥 **IN**: `Command(update?: dict, goto?: str)` / `Send(node: str, arg: Any)`
    - 📤 **OUT**: 控制指令对象（驱动状态更新+动态跳转 / 扇出并发）

### `langgraph.checkpoint.memory`（内存检查点模块）

- **`Class: InMemorySaver / MemorySaver`**
  - **`__init__()`**
    - 📥 **IN**: 无（纯内存存储，仅限本地开发测试）
    - 📤 **OUT**: `InMemorySaver`（内存检查点实例）

### `langgraph-checkpoint`（检查点抽象基类与序列化包）

- **`Class: BaseCheckpointSaver`**
  - **`put() / get_tuple() / list() / put_writes() / delete_thread()`**
    - 📥 **IN**: `config: RunnableConfig`（含 `thread_id`）, `checkpoint?`, `metadata?`
    - 📤 **OUT**: `RunnableConfig` / `CheckpointTuple | None` / `Iterator`
- **`Class: JsonPlusSerializer / EncryptedSerializer`**
  - **`from_pycryptodome_aes()`**
    - 📥 **IN**: `encryption_key: bytes`（AES 加密密钥）
    - 📤 **OUT**: `EncryptedSerializer`（加密序列化器，默认无加密为 `JsonPlusSerializer`）

### `langgraph-checkpoint-sqlite / postgres`（关系型数据库持久化包）

> [!info]+ `Class: SqliteSaver / PostgresSaver`（及 Async 版）
> - **`from_conn_string()`**
>   - 📥 **IN**: `conn_string: str`（数据库连接串）, `serde?: EncryptedSerializer`（可选加密）
>   - 📤 **OUT**: `ContextManager[Saver]`（持久化检查点上下文管理器）
> - **`setup()`**
>   - 📥 **IN**: 无
>   - 📤 **OUT**: `None`（首次运行时自动创建检查点数据表）

### `langgraph-sdk`（远程 API 客户端包）

- **`Class: Assistants / Threads / Runs / Cron / StoreClient`**
  - **`create() / stream() / wait() / put_item()`**
    - 📥 **IN**: `thread_id`, `assistant_id`, `input`, `config?`, `context?`, `metadata?`
    - 📤 **OUT**: `Assistant` / `Thread` / `Run` / `AsyncIterator[StreamPart]` / `Item`

### `langgraph-cli`（本地开发服务命令行工具）

- **`CLI: langgraph dev`**
  - 📥 **IN**: `langgraph.json`（图入口与依赖配置文件）
  - 📤 **OUT**: 本地 Agent HTTP/SSE Server（默认监听 `localhost:8123`）

---

## 6. `deepagents`（开箱即用的深层 Agent Harness 框架）

#DeepAgents/Harness

### `deepagents.graph`（深层 Agent 构建模块）

> [!note]+ `Function: create_deep_agent()`（16 个核心参数）
> 📥 **IN**:
>
> | 参数名 | 类型 | 中文说明 |
> | :--- | :--- | :--- |
> | `model` | `str \| BaseChatModel` | 驱动模型（如 `'provider:model'`） |
> | `tools` | `Sequence` | 额外业务工具（与内置文件/execute/task工具叠加，不覆盖） |
> | `system_prompt` | `str \| SystemMessage \| None` | 系统指令（拼装顺序: `USER -> BASE -> SUFFIX`） |
> | `middleware` | `Sequence` | 中间件（默认含 `Filesystem`/`SubAgent`/`Summarization`/`PatchToolCalls`） |
> | `subagents` | `Sequence[SubAgent \| CompiledSubAgent \| AsyncSubAgent]` | 子代理委派列表 |
> | `skills` | `list[str]` | 技能目录路径列表（POSIX 风格路径） |
> | `memory` | `list[str]` | 长期记忆文件路径列表（如 `['./AGENTS.md']`） |
> | `permissions` | `list[FilesystemPermission]` | 文件读写权限规则（按声明顺序首条匹配） |
> | `interrupt_on` | `dict` | 人工审批中断配置（按工具名配置是否拦截） |
> | `backend` | `BackendProtocol \| Callable` | 可插拔文件存储后端实例或工厂函数 |
> | `checkpointer` | `BaseCheckpointSaver` | 状态持久化检查点 |
> | `store` | `BaseStore` | 跨会话长期记忆存储 |
> | `state_schema` | `type[DeepAgentState] \| None` | 自定义状态结构（保留 `DeltaChannel`） |
> | `context_schema` | `type` | 运行时只读上下文 schema |
> | `response_format` | `Any` | 强制结构化输出格式 |
> | `name` | `str` | Agent 名称标识 |
>
> 📤 **OUT**: `CompiledStateGraph`（内置 `ls`/`read`/`write`/`edit`/`glob`/`grep`/`execute`/`task` 的可执行深层 Agent 图）

### `deepagents.backends`（可插拔文件存储后端模块）

- **`Class: StateBackend / FilesystemBackend / CompositeBackend`**
  - **`__init__()`**
    - 📥 **IN**: `root_dir?: str`（本地根目录） / `routes?: dict`（路径前缀路由映射）
    - 📤 **OUT**: `BackendProtocol`（传入 `create_deep_agent` 的 `backend` 实例）

### `deepagents.profiles`（beta，配置档模块）

- **`Class: ProviderProfile / HarnessProfile`**
  - **`__init__()`**
    - 📥 **IN**: 建模型阶段参数（`ProviderProfile`） / 运行时阶段参数（`HarnessProfile`）
    - 📤 **OUT**: Profile 配置对象（标准化模型与运行时行为）