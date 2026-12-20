|**stream_mode**|**每次 yield 的结构**|**具体内容**|**典型用途**|
|---|---|---|---|
|**`"values"`**（默认）|`dict`|每走完一个节点后的**全量 State**|简单调试，不适合打字机|
|**`"updates"`**|`dict`|刚跑完节点的**增量输出**：`{"tools": {"messages": [...]}}` 或 `{"__interrupt__": (...) }`|监听节点流转、推送工具状态、捕获人工中断|
|**`"messages"`**|`(msg, metadata)`|`msg` 为 `AIMessageChunk`（逐字正文）或 `ToolMessage`（工具结果）；`metadata` 含 `langgraph_node` 等上下文|前端打字机逐 Token 输出|
|**`"custom"`**|`Any`|节点/工具内部调用 `get_stream_writer()` 主动推送的任意数据|自定义进度条（如“已检索 5 篇文档”）|
|**`["messages", "updates"]`**|`(mode, payload)`|同时订阅两种流，按 `mode` 字符串分流处理|**FastAPI 生产 SSE 首选**|