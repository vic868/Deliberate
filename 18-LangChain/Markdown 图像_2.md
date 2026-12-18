#### 5. 认知架构与高层应用主包：`langchain`

- **定位**：预置高层认知模式与现成工作流。
    
- **为什么需要**：为开发者提供开箱即用的高层应用模板，无需从 core 重新造轮子。
    
- **核心内容**：
    
    - **内置 Chains**：`create_retrieval_chain`（RAG 链）、`create_history_aware_retriever`。
        
    - **标准 Agents**：`create_react_agent`、`create_tool_calling_agent`、旧版 `AgentExecutor`。
        
    - **Memory 管理**：对会话历史（`ChatMessageHistory`）的高层封装。