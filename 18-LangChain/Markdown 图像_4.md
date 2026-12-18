#### 7. 生产部署与观测层：`langserve` & `langsmith`

- **`langserve`**：
    
    - **定位**：将任何 LCEL 链/图一键转化为 REST API 的服务化框架。
        
    - **原理**：基于 FastAPI，自动为 Runnable 生成 `/invoke`、`/stream`、`/batch` 等端点，并自带 Swagger 文档与 Playground 交互界面。
        
- **`langsmith`**：
    
    - **定位**：企业级全链路可观测、调试与评测平台。
        
    - **原理**：记录每一次 LLM 调用、工具执行、RAG 检索的 Trace（调用链），提供时延、Token 成本、Prompt 版本管理与自动化回归评测集。