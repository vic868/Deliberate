#### 6. 状态图多 Agent 编排：`langgraph`

- **定位**：面向复杂、循环、多 Agent 协作的状态机图引擎。
    
- **为什么需要**：传统的 LCEL 是单向无环图（DAG），无法优雅处理“循环（Loop）”、“自我反思（Reflection）”和“多 Agent 协作（Multi-Agent）”。LangGraph 提供图状计算、显式 State 和持久化机制。
    
- **核心内容**：
    
    - `StateGraph`（状态图）、`Nodes`（节点：执行函数 / Agent）、`Edges` / `Conditional Edges`（边与条件路由）。
        
    - `Checkpointer`（检查点机制，支持断点恢复、Human-in-the-loop 人工审批、时光倒流/Time Travel）。