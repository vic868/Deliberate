- **铁律：单向依赖**
    
    - 底层 `langchain-core` **绝不**依赖任何上层包，也不依赖外部模型 SDK。
        
    - 开发者在写自定义组件时，只需继承 `langchain-core` 中的基类，即可无缝插入 `langchain` 或 `langgraph`。