#### 2. 文本处理工具包：`langchain-text-splitters`

- **定位**：文本切分专用工具库（独立发包）。
    
- **为什么需要**：RAG（检索增强生成）离线切分是高频且独立的需求，剥离后无需安装庞大的 LangChain 即可在 ETL/数据流水线中独立复用。
    
- **核心内容**：
    
    - `RecursiveCharacterTextSplitter`（递归字符切分）
        
    - `TokenTextSplitter` / `MarkdownHeaderTextSplitter`（按 Token/标题切分）
        
    - `SemanticChunker`（基于语义嵌入切分）