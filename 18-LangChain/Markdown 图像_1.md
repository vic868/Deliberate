#### 3. 官方伙伴独立包：`Partner Packages` (`langchain-openai`, `langchain-anthropic` 等)

- **定位**：官方与头部厂商联合维护的轻量级连接器。
    
- **为什么需要**：解决以前“安装 LangChain 必须装几百个无用依赖”的痛点。单独发包能让版本更新与对应厂商 API 同步。
    
- **典型包**：
    
    - `langchain-openai` (OpenAI / GPT)
        
    - `langchain-anthropic` (Claude)
        
    - `langchain-google-genai` (Gemini)
        
    - `langchain-groq` / `langchain-huggingface`
        
    - `langchain-chroma` / `langchain-pinecone`（核心向量库独立包）