- **切忌盲目 `import langchain`**
    
    - **现象**：在微服务中直接 `import langchain` 导致启动耗时飙升、引入大量不必要依赖。
        
    - **正确姿势**：如果是写通用工具或基础模型调用，只导入 `langchain-core` 和对应的 `langchain-openai`。
        
- **区分 `langchain` 与 `langgraph` 的适用边界**
    
    - **单向流程用 `langchain`**：如简单的 Prompt -> LLM -> OutputParser，或标准的串行 RAG。
        
    - **复杂循环、多 Agent 协作、人工确认必选 `langgraph`**：凡是涉及“反思重试”、“状态机条件跳转”、“多角色白板协作”的场景，不要用 Chain 硬写，直接上 `langgraph`。
        
- **警惕旧版 Chain 的废弃风险**
    
    - **老代码**：`from langchain.chains import LLMChain, RetrievalQA`（已逐步进入过时/deprecated 阶段）。
        
    - **新推荐**：使用 `langchain-core` 的 LCEL 管道符（`|`）或高层 `create_retrieval_chain`。
        
- **合理配置 `langsmith` Tracing 的生产采样率**
    
    - **现象**：全量上传 Trace 导致生产网络延迟和存储成本激增。
        
    - **实践**：在生产环境中设置 `LANGCHAIN_TRACING_V2=true` 时，配合采样率控制或仅在异步/离线任务中全量追踪，核心交易链路使用采样。