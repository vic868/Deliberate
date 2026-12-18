### 附：核心参数明细速查（方便和图中分组对照）

- **`langchain.agents.create_agent`（14 个参数）**：
    
    - `model` / `tools` / `system_prompt`
        
    - `middleware` / `response_format`
        
    - `state_schema` / `context_schema`
        
    - `checkpointer`（单线程记忆） / `store`（跨线程存储）
        
    - `interrupt_before` / `interrupt_after`
        
    - `debug` / `name` / `cache`
        
- **`deepagents.graph.create_deep_agent`（16 个参数）**：
    
    - `model` / `tools`（与内置工具叠加） / `system_prompt`（拼装顺序 `USER -> BASE -> SUFFIX`）
        
    - `middleware`（默认含 Filesystem / SubAgent / Summarization / PatchToolCalls 等） / `subagents`
        
    - `skills`（POSIX 目录路径） / `memory`（如 `./AGENTS.md`） / `permissions`（按声明顺序首条匹配）
        
    - `interrupt_on`（按工具名审批中断） / `backend`（文件后端）
        
    - `checkpointer` / `store`
        
    - `state_schema`（保留 `DeltaChannel`） / `context_schema` / `response_format` / `name`