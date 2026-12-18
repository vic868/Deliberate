#### 1. 底层核心抽象层：`langchain-core`

- **定位**：整个生态的“基石”与“原子规范”。
    
- **为什么需要**：在重构前，任何模型、向量库的变动都会导致 LangChain 基础逻辑崩溃。`langchain-core` **零外部厂商依赖**，只定义通用接口与组合逻辑（LCEL）。
    
- **核心内容**：
    
    - **基本抽象 (Base Abstractions)**：`BaseChatModel`（聊天模型）、`BaseLLM`（文本模型）、`BasePromptTemplate`（提示词）、`BaseMessage`（消息体系：`HumanMessage`、`AIMessage`、`SystemMessage`、`ToolMessage`）、`BaseOutputParser`（输出解析）、`BaseTool`（工具）、`Document`（文档）、`BaseRetriever`（检索器）。
        
    - **LCEL (LangChain Expression Language)**：定义 `Runnable` 接口，提供 `|`（管道符）组合机制、`invoke`、`stream`、`batch`、`astream_events`（异步事件流）等统一生命周期。