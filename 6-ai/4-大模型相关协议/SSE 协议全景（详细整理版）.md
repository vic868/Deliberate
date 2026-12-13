---
title: "SSE 协议全景（详细整理版）"
type: obsidian-note
chapter: "4-大模型相关协议｜SSE 与流式传输"
source: "第 16 章｜Streaming 流式输出-obisidian.md 等库内讲义"
created: 2026-12-11
status: 已完成
tags:
  - course/llm-agent
  - sse
  - 流式输出
  - 协议
  - fastapi
  - spring-ai
  - mcp
  - 协议笔记
---

# 🌊 SSE 协议全景（详细整理版）

> [!abstract] 本篇重点
> - ==SSE 不是新协议，是「不关门的 HTTP 响应」==：一个 `text/event-stream` 的长响应，服务端按帧往下写文本。
> - ==帧 = 字段行 + 空行==：`data` / `event` / `id` / `retry` / `:` 注释，**两个换行 `\n\n` 才算一帧结束**，少一个就卡住。
> - ==单向推送就够了==：AI Chat 是「客户端发一个问题、服务端持续吐回答」，WebSocket 的双向能力是多余的。
> - ==GET 用 EventSource，POST 只能用 fetch + ReadableStream==：浏览器原生 `EventSource` 不支持 POST / 自定义 header。
> - ==HTTP 状态码只能管到流开始之前==：流一旦开始就是 200，中途出错必须发 `event: error`。
> - ==最容易被忽略的是「缓冲」==：Nginx / GZip / 网关 / curl 都可能把流攒成一坨，`X-Accel-Buffering: no` + `proxy_buffering off` 才像打字机。
> - ==流结束后再一次性落库==：不要每个 chunk 写一次数据库；同时要用 `is_disconnected` 及时止损。
> - ==事件协议要可演进==：`start / message / done / error` 打底，给 RAG 的 `source`、Agent 的 `step / tool_call` 留位置。

> [!note] 大白话
> **SSE 就是服务员上菜时不上齐一桌再端来，而是炒好一盘端一盘：一条 HTTP 连接一直开着，服务器挤牙膏似的往外吐文本，浏览器收到一点就显示一点。协议本身只规定了「每盘菜怎么摆盘」（帧格式），大模型往里面装什么内容（delta、usage、引用来源）是各家自己约定的。**

> [!info] 导航与来源
> - 主要素材：[[第 16 章｜Streaming 流式输出-obisidian|第 16 章｜Streaming 流式输出（讲义原文）]]、[[第 16 章｜Streaming 流式输出]]
> - 上游链路：[[第 13 章｜大模型 API 原理-obisidian]]、[[第 14 章｜统一 LLM Provider 架构未命名-obisidian]]、[[第 19 章｜项目一：AI Chat 聊天系统-obisidian]]
> - 协议邻居：[[第 52 章｜MCP 到底解决什么问题-obisidian]]、[[第 53 章｜MCP Server 开发-obisidian]]、[[第 65 章｜AI 应用性能优化-obisidian]]
> - 工程对照：[[RuoYi-AI-技术栈全景]]、[[RuoYi-Spring-AI-面试题]]
> - 相关整理：[[别再死磕原生API了！LangChain+LangGraph 核心全解析，20分钟手搓智能Agent（详细整理版）]]、[[AI胡说八道？RAG全链路深度拆解（详细整理版）]]
> - **定位**：本篇负责「**SSE 协议本身 + 大模型流式工程全貌**」；逐行代码以第 16 章讲义为准，标注 `⚠️` 处为口径校正，`🧩` 处为库外补充。

## 本篇导航

- [[#〇、一图看全景]]
- [[#一、先问为什么：非流式 vs 流式]]
- [[#二、SSE 是什么：一个不关门的 HTTP 响应]]
- [[#三、⭐ 帧格式：五个字段与两个换行]]
- [[#四、一次完整交互的时序]]
- [[#五、断线重连：id、retry 与 Last-Event-ID]]
- [[#六、横向对比与选型决策]]
- [[#七、⭐ 大模型厂商怎么用 SSE]]
- [[#八、后端实现 A：FastAPI StreamingResponse]]
- [[#九、后端实现 B：Spring MVC SseEmitter 与 WebFlux]]
- [[#十、前端实现 A：EventSource]]
- [[#十一、⭐ 前端实现 B：POST SSE 用 fetch + ReadableStream]]
- [[#十二、事件协议设计：从纯文本到可演进协议]]
- [[#十三、错误处理：状态码只能管到流开始之前]]
- [[#十四、⭐ 工程坑全景]]
- [[#十五、生命周期：从请求到落库]]
- [[#十六、SSE 在大模型协议栈里的位置]]
- [[#十七、与当前项目的对照 🧩]]
- [[#十八、选型与总结]]
- [[#附录 A：帧字段 / 响应头 / 事件名速查表]]
- [[#附录 B：代码与命令速查]]
- [[#附录 C：故障排查表与面试追问]]
- [[#附录 D：口径校正与名词统一]]

---

## 〇、一图看全景

```mermaid
flowchart TB
    subgraph L1["📜 协议层：SSE 规范"]
        F1["Content-Type: text/event-stream"]
        F2["帧字段 data / event / id / retry / 注释"]
        F3["两个换行分隔事件"]
        F4["EventSource 自动重连 + Last-Event-ID"]
    end
    subgraph L2["🚚 传输层：HTTP 长响应"]
        T1["HTTP/1.1 chunked 或 HTTP/2 流"]
        T2["单向：服务端 → 客户端"]
        T3["纯文本 UTF-8"]
    end
    subgraph L3["⚙️ 后端层：把 chunk 变成帧"]
        B1["统一 Provider stream_chat"]
        B2["FastAPI StreamingResponse / yield"]
        B3["Spring MVC SseEmitter / WebFlux Flux"]
        B4["format_sse 格式化函数"]
    end
    subgraph L4["🖥️ 前端层：把帧变成字"]
        C1["GET → EventSource"]
        C2["POST → fetch + ReadableStream"]
        C3["TextDecoder + buffer 切帧"]
        C4["按 event 分发到 UI"]
    end
    subgraph L5["🛡️ 工程护栏"]
        G1["关代理缓冲 / 排除 GZip"]
        G2["心跳注释帧 + 超时"]
        G3["is_disconnected 止损"]
        G4["流结束后一次性落库"]
        G5["error 事件 + 状态机"]
    end
    L1 --> L2 --> L3 --> L4
    L5 -.->|"全程约束"| L2
    L5 -.-> L3
    L5 -.-> L4
    classDef p fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef t fill:#ede7f6,stroke:#5e35b1,color:#311b92
    classDef b fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef c fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef g fill:#fbe9e7,stroke:#d84315,color:#bf360c
    class F1,F2,F3,F4 p
    class T1,T2,T3 t
    class B1,B2,B3,B4 b
    class C1,C2,C3,C4 c
    class G1,G2,G3,G4,G5 g
```

---

## 一、先问为什么：非流式 vs 流式

| 维度 | 非流式 | 流式（SSE） |
| --- | --- | --- |
| 响应形态 | 一次返回完整 JSON `{"answer": "..."}` | 持续返回多个 `data:` 帧 |
| 首字延迟（TTFB 到首字） | 等模型全部生成完，几秒～几十秒 | 模型出第一个 token 就到前端 |
| 用户感受 | 页面空白、像卡死 | 打字机效果，可随时中断 |
| 中途失败 | 直接返回错误码 | 已 200，只能发 `error` 事件 |
| 落库时机 | 拿到完整答案后写一次 | **流结束后**把拼接结果写一次 |
| 调试难度 | Swagger / curl 直接看 | Swagger 看不到实时效果，要 `curl -N` |

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户/浏览器
    participant S as 应用后端
    participant M as 大模型 API
    Note over U,M: ① 非流式：用户盯着空白页等
    U->>S: POST /api/v1/chat
    S->>M: 请求完整回答
    M-->>S: 一次性返回全文
    S->>S: 落库
    S-->>U: 200 JSON 完整答案
    Note over U,M: ② 流式：边生成边显示
    U->>S: POST /api/v1/chat/stream
    S->>M: stream=true
    M-->>S: chunk 1
    S-->>U: data 帧 1
    M-->>S: chunk 2
    S-->>U: data 帧 2
    M-->>S: chunk n + finish_reason
    S-->>U: done 帧
    S->>S: 拼接后一次性落库
```

> [!tip] 💡 大白话
> 内容总量没变，变的是**到达顺序**：把「等全部做完再交卷」改成「写一行交一行」。

> [!important] 为什么这是 AI 产品必选项
> 大模型生成是**自回归**的：token 一个一个算出来，本来就天然分批可用。非流式等于人为把已经算出来的 token 全部憋住，白白牺牲首字延迟；流式不只是「好看」，它让用户能**提前判断方向不对就点停止**，直接省 token、省钱、省连接。

---

## 二、SSE 是什么：一个不关门的 HTTP 响应

**SSE = Server-Sent Events**。规范上它是 HTML Living Standard 里的一个「事件流格式」，跑在**普通 HTTP** 之上：

```http
POST /api/v1/chat/stream HTTP/1.1
Content-Type: application/json
Accept: text/event-stream

HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
X-Accel-Buffering: no

event: message
data: {"content": "AI"}

event: message
data: {"content": " Agent"}

event: done
data: {"finish_reason": "stop"}
```

```mermaid
flowchart LR
    subgraph N["普通响应：一次性关门"]
        A1["请求"] --> A2["状态码 + 响应头"]
        A2 --> A3["body 一次性写完"]
        A3 --> A4["Content-Length 已知 / 连接结束"]
    end
    subgraph S["SSE 响应：不关门"]
        B1["请求"] --> B2["状态码 + 响应头<br/>text/event-stream"]
        B2 --> B3["帧 1"]
        B3 --> B4["帧 2"]
        B4 --> B5["帧 n / done"]
        B5 --> B6["服务端关闭或客户端断开"]
    end
    N -->|"把 body 拆成多次写"| S
    classDef n fill:#eceff1,stroke:#546e7a,color:#263238
    classDef s fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class A1,A2,A3,A4 n
    class B1,B2,B3,B4,B5,B6 s
```

关键点：

1. **方向单一**：客户端只在建连时发一次请求，之后全靠服务端推；要「停止生成」只能**断开连接**（`AbortController`），不是在流里再发消息。
2. **纯文本**：`data` 里通常塞 JSON 字符串，但 SSE 本身只认 UTF-8 文本；**二进制不能直接发**（要 base64 或换成 WebSocket）。
3. **HTTP 兼容性好**：走 80/443，不需要 `Upgrade` 握手，代理、网关、鉴权中间件都按普通 HTTP 处理。
4. `Content-Type: text/event-stream` **必须写对**；`Cache-Control: no-cache` 避免中间层缓存整个流；`Connection: keep-alive` 保持长连接。

> [!tip] 💡 大白话
> 浏览器发了一次请求，服务器回了个「还没写完」的 200，然后一直往这个响应里追加文字，直到写 `done` 或把连接关掉。

> [!important] ⚠️ 口径校正：`text/event-stream` ≠ `Transfer-Encoding: chunked`
> chunked 是 **HTTP/1.1 的分块传输编码**（怎么把字节流分包），`text/event-stream` 是**内容类型与帧语义**（怎么把文本切成一条条事件）。两者常一起出现，但不是一回事：HTTP/2 下没有 chunked，SSE 照样能跑；反过来，chunked 也可以传 NDJSON、普通文本，跟 SSE 无关。

---

## 三、⭐ 帧格式：五个字段与两个换行

一条事件（frame）由若干**字段行**组成，以**一个空行**结束：

```text
id: 42
event: message
retry: 3000
: 这是心跳注释帧
data: {"content": "AI"}
data: 第二行 data 会被拼到同一事件

```

| 字段 | 作用 | 客户端行为 |
| --- | --- | --- |
| `data` | 事件负载，可多行 | 多行用 `\n` 拼接后交给回调 |
| `event` | 事件类型 | 触发同名监听器；缺省为 `message` |
| `id` | 事件唯一标识 | 写入浏览器内部 `lastEventId`，重连时带在 `Last-Event-ID` 头 |
| `retry` | 重连等待毫秒数 | 只影响 **EventSource 自动重连** 的间隔 |
| `:` 开头 | 注释 / 心跳帧 | 被忽略，常用来保活、穿透代理缓冲 |

```mermaid
flowchart TB
    EV["一条 SSE 事件"] --> L1["字段行：key: value"]
    EV --> L2["每行以 \n 结束"]
    EV --> L3["空行 \n 结束本事件"]
    L1 --> P1["data: 内容<br/>多行自动拼接"]
    L1 --> P2["event: 事件名<br/>缺省 message"]
    L1 --> P3["id: 断点编号"]
    L1 --> P4["retry: 毫秒数"]
    L1 --> P5[": 注释帧心跳"]
    L3 --> DISPATCH["浏览器 dispatchEvent<br/>按 event 分发"]
    P1 --> DISPATCH
    P2 --> DISPATCH
    P3 --> LAST["Last-Event-ID 重连"]
    P4 --> RECONN["重连间隔"]
    P5 --> KEEP["保活，不触发回调"]
    classDef e fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef f fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef o fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class EV,L1,L2,L3 e
    class P1,P2,P3,P4,P5 f
    class DISPATCH,LAST,RECONN,KEEP o
```

**所以格式化函数不是「随便拼字符串」**，而是把任意数据转成合法帧（第 16 章 `app/utils/sse.py`）：

```python
def format_sse(data, event=None, event_id=None, retry=None) -> str:
    lines = []
    if event_id is not None:
        lines.append(f"id: {event_id}")
    if event is not None:
        lines.append(f"event: {event}")
    if retry is not None:
        lines.append(f"retry: {retry}")
    payload = data if isinstance(data, str) else json.dumps(data, ensure_ascii=False)
    for line in payload.splitlines():       # 多行 data 必须每行都带 data:
        lines.append(f"data: {line}")
    return "\n".join(lines) + "\n\n"       # ⭐ 两个换行，缺一不可
```

> [!warning] 易错点：三个最高频的格式错误
> ① 结尾只有一个 `\n` → 浏览器认为事件没结束，**一直等，页面不动**；② `data` 里塞了真实换行却没拆成多行 `data:` → 后面的内容被当成新字段或丢弃；③ `media_type` 写成 `application/json` 或 `text/plain` → `EventSource` 直接拒绝连接。

> [!tip] 💡 大白话
> 每帧像一封短信：**一行行写内容，最后空一行表示「发完了」**；没那行空白，收件人就一直举着手机等。

---

## 四、一次完整交互的时序

```mermaid
sequenceDiagram
    autonumber
    participant UI as 前端
    participant GW as 网关/Nginx
    participant APP as 应用后端
    participant LLM as 大模型 API
    UI->>GW: POST /api/v1/chat/stream（带 messages / model）
    GW->>APP: 转发请求（proxy_buffering off）
    APP->>APP: 校验 / 渲染 Prompt / 限流
    APP->>LLM: stream=true
    APP-->>GW: 200 响应头 text/event-stream + X-Accel-Buffering: no
    GW-->>UI: 立即透传响应头（不缓冲）
    APP-->>UI: event: start
    loop 模型逐 chunk 生成
        LLM-->>APP: delta.content
        APP-->>UI: event: message / data: {"content": "..."}
        UI->>UI: 追加渲染（打字机）
    end
    APP-->>UI: event: done / data: {finish_reason, usage}
    APP->>APP: 拼接全文 → 一次性写库
    Note over UI,LLM: 用户点停止 → AbortController.abort() → 后端 is_disconnected 止损
```

> [!tip] 💡 大白话
> 全链路就一句话：**上游吐 chunk，后端包成帧，下游按帧拆开、追加显示**；中间任何一层把数据攒起来，打字机就变成一次性弹字。

---

## 五、断线重连：id、retry 与 Last-Event-ID

```mermaid
stateDiagram-v2
    state "连接中" as CONNECTING
    state "接收中" as RECEIVING
    state "等待重连" as WAITING
    [*] --> CONNECTING: new EventSource / fetch
    CONNECTING --> RECEIVING: 200 + text/event-stream
    RECEIVING --> RECEIVING: 收到帧，更新 lastEventId
    RECEIVING --> WAITING: 网络中断 / 服务端关闭
    WAITING --> CONNECTING: EventSource 自动重连<br/>带 Last-Event-ID
    WAITING --> [*]: 客户端主动 close / abort
    RECEIVING --> [*]: 收到 done 标记后主动关闭
    note right of WAITING
      retry 3000 指定间隔
      fetch + ReadableStream 无自动重连
      需自己写重试逻辑
    end note
```

规范给的**断点续传**能力很轻：服务端每帧带 `id`，浏览器重连时自动加 `Last-Event-ID: <最后一个 id>`，服务端据此决定从哪继续。

> [!important] ⚠️ 三条容易搞混的边界
> 1. **自动重连是 `EventSource` 的能力，不是 SSE 帧的能力**：用 `fetch + ReadableStream`（POST 场景）时，断了自己重连、自己带 `Last-Event-ID`，`retry:` 字段也不会自动生效。
> 2. **`[DONE]` 不是 SSE 规范字段**：它是 OpenAI / DeepSeek 等厂商用 `data: [DONE]` 表示的**应用层结束标记**；规范里结束一条事件靠空行，结束整个流靠关闭连接或 `event: done` 这类自定义事件。
> 3. **大模型流式基本不做「续传」**：token 生成是有状态的、不可回放的，断线后通常重新发起整轮请求，而不是靠 `Last-Event-ID` 补发后半段。`id` 在通知/日志流场景才真正发挥价值。

> [!tip] 💡 大白话
> 浏览器原生客户端自带「掉线自动重拨」并报上上次听到第几条；自己用 fetch 手搓时，这些都得自己写，而且大模型场景一般直接重问一遍更省事。

---

## 六、横向对比与选型决策

| 方案 | 方向 | 协议成本 | 断线重连 | 典型场景 |
| --- | --- | --- | --- | --- |
| 短轮询 | 客户端拉 | 最低 | 天然无状态 | 低频状态查询 |
| 长轮询 | 客户端拉 | 低 | 每次重发 | 老系统兼容 |
| **SSE** | **服务端 → 客户端** | **低（普通 HTTP）** | **EventSource 内置** | **模型流式输出、通知、进度** |
| WebSocket | 双向 | 中（Upgrade、心跳、网关配置） | 自己实现 | 实时协作、游戏、双向语音 |
| NDJSON / chunked | 服务端 → 客户端 | 极低 | 自己实现 | 内部服务、SDK 流式解析 |
| gRPC streaming | 双向 | 高（HTTP/2 + proto） | 框架级 | 内部微服务 |

```mermaid
flowchart TD
    Q1{"需要客户端在连接建立后<br/>持续发消息吗？"} -->|"是"| WS["WebSocket / gRPC 双向流"]
    Q1 -->|"否，只服务端推"| Q2{"需要传二进制或<br/>超低延迟双向？"}
    Q2 -->|"是"| WS
    Q2 -->|"否，纯文本增量"| Q3{"接收端是浏览器<br/>且可用 GET？"}
    Q3 -->|"是"| ES["EventSource<br/>自动重连，最省事"]
    Q3 -->|"否，POST / 自定义 header"| FETCH["fetch + ReadableStream<br/>自己切帧、自己重试"]
    Q3 -->|"内部服务，非浏览器"| ND["NDJSON / chunked<br/>逐行 JSON，最轻"]
    ES --> SSE["统一产出 text/event-stream"]
    FETCH --> SSE
    ND --> SSE
    classDef q fill:#ede7f6,stroke:#5e35b1,color:#311b92
    classDef a fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef s fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class Q1,Q2,Q3 q
    class WS,ES,FETCH,ND a
    class SSE s
```

> [!important] 为什么 AI Chat 首选 SSE（第 16 章原话）
> AI Chat 的流式回答本质是「**客户端发一个问题，服务端持续返回回答**」，单向推送足够；WebSocket 的双向能力、Upgrade 握手和网关改造都是净成本。而且 SSE 好调试——`curl -N` 就能看到原始帧。

> [!tip] 💡 大白话
> 只需要「我说一句、你一直说」就别上双向对讲机；单向广播 + 自动重连，够用且最不容易出事。

---

## 七、⭐ 大模型厂商怎么用 SSE

各家（OpenAI 兼容协议、DeepSeek、DashScope 兼容模式、Qwen）在 `stream=true` 时**都用 SSE 作为传输壳**，但**壳里装的是自己的 JSON chunk**：

```text
data: {"choices":[{"delta":{"content":"AI"},"finish_reason":null}],"usage":null}

data: {"choices":[{"delta":{"content":" Agent"},"finish_reason":null}],"usage":null}

data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":12,"completion_tokens":87}}

data: [DONE]
```

```mermaid
flowchart LR
    subgraph VENDOR["厂商 SSE 帧"]
        D1["delta.content<br/>文本增量"]
        D2["delta.tool_calls<br/>工具调用增量"]
        D3["finish_reason<br/>stop / length / tool_calls"]
        D4["usage<br/>token 统计"]
        D5["data: [DONE]<br/>厂商结束标记"]
    end
    subgraph ADAPTER["Provider 适配层"]
        A1["解析 JSON → LLMStreamChunk"]
        A2["拼接 tool_calls 的 index / id / arguments"]
        A3["收集 usage"]
    end
    subgraph OUT["自己的 SSE 事件协议"]
        O1["event: message"]
        O2["event: tool_call"]
        O3["event: done"]
        O4["event: error"]
    end
    D1 --> A1 --> O1
    D2 --> A2 --> O2
    D3 --> A3 --> O3
    D4 --> A3
    D5 --> O3
    classDef v fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef a fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef o fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class D1,D2,D3,D4,D5 v
    class A1,A2,A3 a
    class O1,O2,O3,O4 o
```

**四个必须知道的口径**：

1. **结束看两个信号**：`finish_reason` 非空 **和** `data: [DONE]`；只等其中一个，遇到厂商差异就会挂住。
2. **`usage` 常在最后一个 chunk 才给**（且前面的 chunk 里是 `null`）。OpenAI 兼容 / Qwen 需要 `stream_options={"include_usage": True}` 才在收尾 chunk 返回 usage；不打开就统计不到 token，计费和限流会失准。
3. **`tool_calls` 是分片拼出来的**：`index` 标识第几个调用，`id` 通常只在第一片给，函数参数的 JSON 字符串被切成 `arguments` 碎片，要自己累加后 `json.loads`。这是流式 Agent 最容易写错的地方。
4. **`data: [DONE]` 要自己翻译成应用层 `done` 事件**，别把厂商协议直接透给前端，否则换厂商就要改前端。

> [!tip] 💡 大白话
> 厂商规定了「每帧装什么零件」，你的 Provider 层负责**把零件装成整车**，再换成自己定义的事件发给前端——这样换模型厂商，前端一行不用改。

---

## 八、后端实现 A：FastAPI StreamingResponse

第 16 章的链路是「**Provider 层已经支持 `stream_chat()`，这一章只负责把它接到 `StreamingResponse`**」：

```mermaid
flowchart TB
    R["POST /api/v1/chat/stream"] --> RT["Chat Router"]
    RT --> SV["chat_stream_service.stream_chat_with_ai()"]
    SV --> PS["PromptService 渲染 Prompt"]
    PS --> PR["LLMProvider.stream_chat()<br/>AsyncGenerator"]
    PR --> API["DeepSeek / Qwen 流式 API"]
    API -->|"chunk by chunk"| FMT["format_sse() 包帧"]
    FMT --> Y["yield"]
    Y --> SR["StreamingResponse<br/>media_type=text/event-stream"]
    SR --> FE["前端 fetch 逐段接收"]
    classDef r fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef s fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef o fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class R,RT,SV,PS,PR,API r
    class FMT,Y,SR s
    class FE o
```

```python
@router.post("/chat/stream")
async def chat_stream(req: ChatRequest, request: Request):
    async def event_generator():
        try:
            yield format_sse({"message_id": mid, "model": req.model}, event="start")
            full = []
            async for chunk in provider.stream_chat(llm_req):
                if await request.is_disconnected():   # 用户关页面，及时止损
                    break
                full.append(chunk.content)
                yield format_sse({"content": chunk.content}, event="message")
            yield format_sse({"finish_reason": "stop"}, event="done")
            await save_message("".join(full))          # ⭐ 流结束后一次性落库
        except Exception as e:
            yield format_error_event(str(e))           # ⭐ 流中异常只能发 error 事件
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
```

> [!important] 分工边界
> `StreamingResponse` 把生成器产出的 chunk **原样发出，不会再尝试转 JSON**；所以「SSE 合法帧」的责任完全在 `format_sse()`。这也是为什么第 16 章先单独建 `utils/sse.py` 并写格式化测试——**统一格式化入口 = 全项目只有一处可能写错帧格式**。

> [!tip] 💡 大白话
> 后端就是一个「**边收边转发**」的翻译工：上游来一个 chunk，就 `yield` 一帧合法 SSE，中间不做任何等待。

---

## 九、后端实现 B：Spring MVC SseEmitter 与 WebFlux

```mermaid
flowchart TB
    subgraph MVC["Spring MVC（Servlet 栈）"]
        M1["Controller 返回 SseEmitter<br/>设置 timeout"]
        M2["异步线程池订阅 Flux"]
        M3["chunk → emitter.send(SseEmitter.event().data(...))"]
        M4["完成 → send([DONE]) + complete()"]
        M5["异常 → completeWithError()"]
        M1 --> M2 --> M3 --> M4
        M3 --> M5
    end
    subgraph WF["Spring WebFlux（响应式栈）"]
        W1["返回 Flux&lt;ServerSentEvent&gt;<br/>或 mediaType=TEXT_EVENT_STREAM"]
        W2["Reactor 背压 + 非阻塞 IO"]
    end
    MVC --> C["共同点：Content-Type text/event-stream"]
    WF --> C
    C --> P["⚠️ MVC 长连接占用线程资源<br/>必须线程池隔离，别混用 Tomcat 工作线程"]
    classDef m fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef w fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef p fill:#fbe9e7,stroke:#d84315,color:#bf360c
    class M1,M2,M3,M4,M5 m
    class W1,W2 w
    class C,P p
```

| 维度 | Spring MVC + `SseEmitter` | WebFlux + `Flux<ServerSentEvent>` |
| --- | --- | --- |
| 运行环境 | Servlet 容器（Tomcat） | Netty / 非阻塞栈 |
| 编程模型 | 命令式，手动 `send()` | 声明式，框架负责下发 |
| 资源特征 | **每个流占一条线程**，长连接易吃满线程池 | 少量线程支撑大量连接，有背压 |
| 适配成本 | 低，RuoYi 这类 MVC 项目直接可用 | 要整体换栈或显式引入 Reactor |
| 典型写法 | `emitter.send(SseEmitter.event().data(chunk))` | `.stream().content()` 直接返回 Flux |

`RuoYi-AI-技术栈全景` 里的「SSE + Flux 组合拳」是**两条栈混用**的典型：Spring AI `.stream()` 产出 `Flux<String>`（引入 Reactor），但对外仍用 `SseEmitter` 承载长连接，并用 `aiStreamExecutor` 线程池隔离：

```java
Flux<String> flux = chatService.sendMessage(chatMessage);
flux.subscribe(
    chunk -> emitter.send(SseEmitter.event().data(chunk)),        // 每个 token 一帧
    error -> emitter.completeWithError(error),
    ()    -> emitter.send(SseEmitter.event().data("[DONE]"))      // 结束标记
);
```

> [!warning] 易错点：`SseEmitter` 的四个必做项
> ① `new SseEmitter(timeout)` 设置合理超时，否则默认超时到了连接被容器掐断；② 注册 `onCompletion` / `onTimeout` / `onError` 清理资源；③ 用独立线程池（长连接几秒～几十秒，不能占 Tomcat 工作线程）；④ `send()` 可能抛 `IOException`（客户端已断开），必须捕获后停止上游订阅，否则继续烧 token。

> [!tip] 💡 大白话
> MVC 里一个流就得留一个人盯着（线程），所以要么专门安排一组人（线程池），要么换成不用一直盯着的响应式栈。

---

## 十、前端实现 A：EventSource

```javascript
const es = new EventSource('/api/v1/chat/stream?session_id=s1');
es.addEventListener('message', e => append(JSON.parse(e.data).content));
es.addEventListener('done',    e => stopLoading());
es.addEventListener('error',   e => showToast('流中断'));
es.close();   // 主动停止
```

```mermaid
stateDiagram-v2
    [*] --> CONNECTING: new EventSource(url)
    CONNECTING --> OPEN: 收到合法 text/event-stream
    OPEN --> OPEN: onmessage / 具名事件
    OPEN --> CONNECTING: 掉线，按 retry 自动重连<br/>带 Last-Event-ID
    OPEN --> CLOSED: es.close() / 收到 done 后主动关
    CONNECTING --> CLOSED: 主动 close
    note right of CONNECTING
      默认 readyState 0 → 1 → 2
      ⚠️ error 事件默认还会触发自动重连
      业务上「真的结束」要显式 close
    end note
```

**硬限制**（也是第 16 章「为什么不能直接用 EventSource 发 POST」的答案）：

- 只能 **GET**，不能带自定义 header（Bearer Token 只能放 URL 或 Cookie，有泄露与长度风险）；
- 不能传 request body，`messages / model / temperature / metadata` 塞进 query 不合适；
- 自动重连会把请求**原样再发一次**，对「提交一次问题」这种语义可能重复计费。

> [!tip] 💡 大白话
> `EventSource` 是浏览器送的傻瓜相机：**GET、自动重连、开箱即用**，但你想换镜头、传一堆参数，它不答应。

---

## 十一、⭐ 前端实现 B：POST SSE 用 fetch + ReadableStream

```javascript
const controller = new AbortController();
const resp = await fetch('/api/v1/chat/stream', {
  method: 'POST',
  headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer ...'},
  body: JSON.stringify({messages, model, temperature}),
  signal: controller.signal,                 // 「停止生成」按钮
});
const reader = resp.body.getReader();
const decoder = new TextDecoder();
let buffer = '';
while (true) {
  const {done, value} = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, {stream: true});
  const frames = buffer.split('\n\n');       // ⭐ 按空行切帧
  buffer = frames.pop();                      // 最后一段可能不完整，留到下次
  for (const frame of frames) {
    let eventName = 'message', dataText = '';
    for (const line of frame.split('\n')) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      else if (line.startsWith('data:')) dataText += line.slice(5).trim();
      // id: / retry: / ':' 注释帧按需处理
    }
    if (!dataText || dataText === '[DONE]') continue;
    const data = JSON.parse(dataText);
    if (eventName === 'message') append(data.content);
    if (eventName === 'done')    stopLoading();
    if (eventName === 'error')   showToast(data.message);
  }
}
// 停止生成：controller.abort() → 后端 is_disconnected() → 停止调模型
```

```mermaid
flowchart LR
    A["fetch POST"] --> B["response.body.getReader()"]
    B --> C["reader.read() → Uint8Array"]
    C --> D["TextDecoder.decode(value, stream:true)"]
    D --> E["追加到 buffer"]
    E --> F{"buffer 里有 \n\n 吗？"}
    F -->|"没有"| C
    F -->|"有"| G["split('\n\n')，最后一段留回 buffer"]
    G --> H["逐行解析 event: / data: / id:"]
    H --> I{"event 类型"}
    I -->|"message"| J["追加渲染"]
    I -->|"done"| K["停 loading + 落库完成态"]
    I -->|"error"| L["提示错误"]
    I -->|"[DONE]"| K
    classDef b fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef p fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef o fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A,B,C,D,E b
    class F,G,H,I p
    class J,K,L o
```

> [!warning] 易错点：手写解析器最容易漏的三件事
> ① **一个 TCP 分片不等于一帧**，也未必等于一个完整 UTF-8 字符 → 必须 `TextDecoder(..., {stream: true})` + `buffer` 残留；② 只切 `\n\n` 不处理 `\r\n\r\n`，遇到 Windows 风格换行就失效；③ `data:` 多行要拼接，不能只取第一行。生产上建议直接用 `@microsoft/fetch-event-source` 之类的库。

> [!tip] 💡 大白话
> 原生 `EventSource` 不会 POST，于是自己拿吸管（fetch 流）一口一口吸，再按「空行」把吸到的东西切成一帧帧。

---

## 十二、事件协议设计：从纯文本到可演进协议

**别只返回纯文本**，`format_sse` 的 `event` 字段就是给协议留的扩展位。第 16 章定义的统一响应协议（SSE Event Protocol）：

| event | 含义 | data 常见字段 | 用在 |
| --- | --- | --- | --- |
| `start` | 开始生成 | `message_id` / `session_id` / `model` | Chat |
| `message` | 文本增量 | `content` | Chat / RAG / Agent |
| `source` | 引用来源 | `document_id` / `title` / `score` | **RAG** |
| `step` | 中间状态 | `name` / `status` | **Agent** |
| `tool_call` | 工具调用 | `tool_name` / `arguments` | **Agent** |
| `tool_result` | 工具结果 | `tool_name` / `result` | **Agent** |
| `done` | 生成结束 | `finish_reason` / `usage` | 全部 |
| `error` | 生成失败 | `code` / `message` / `detail` | 全部 |

```mermaid
flowchart TB
    BASE["基础四件套<br/>start / message / done / error"] --> CHAT["Chat 流式：能用"]
    BASE --> RAG["RAG 流式：+ source"]
    RAG --> CITE["前端先显示「已检索到 3 篇文档」<br/>再显示回答"]
    BASE --> AGT["Agent 流式：+ step<br/>+ tool_call + tool_result"]
    AGT --> STEP["规划 → 调工具 → 拿结果 → 最终回答"]
    CHAT --> UNI["统一响应协议贯穿<br/>Chat / RAG / Agent"]
    CITE --> UNI
    STEP --> UNI
    UNI --> FUTURE["再加 reasoning / thinking<br/>前端只需加一个分支"]
    classDef b fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef e fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef u fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class BASE,CITE,STEP,FUTURE u
    class CHAT,RAG,AGT e
    class UNI b
```

> [!important] 设计原则
> 传输层（SSE 帧）只在乎 `event` 和 `data` 是合法文本；**业务语义全在你自己定的事件表里**。事件名一旦稳定，前端就是一个 `switch(eventName)`，加能力 = 加一个分支，而不是改协议。这也让 RAG 引用、Agent 工具轨迹、DeepSeek 的 reasoning 内容能共用一条连接。

> [!tip] 💡 大白话
> 别把一整碗汤倒进管子，给每个碎片贴个标签：**这是正文、这是引用、这是工具调用**，前端照标签摆盘，以后加新菜不用换管子。

---

## 十三、错误处理：状态码只能管到流开始之前

```mermaid
sequenceDiagram
    autonumber
    participant U as 前端
    participant S as 后端
    participant M as 模型
    Note over U,S: 阶段一：响应头之前 → 还能用 HTTP 状态码
    U->>S: POST /chat/stream
    S-->>U: 401 / 429 / 400（鉴权、限流、参数）
    Note over U,S: 阶段二：一旦 200 发出，状态码锁死
    S-->>U: 200 text/event-stream
    U->>S: 前端进入 streaming 状态
    M--xS: 模型超时 / 厂商 5xx / 解析失败
    S-->>U: event: error<br/>data: {"code":50002,"message":"大模型调用失败"}
    U->>U: state → error，停 loading，展示提示
    Note over U,S: ❌ 不能「再补一个 500」，也不能让页面卡住
```

前端状态机建议：`loading → streaming → done / error`，`start` 进 streaming、`message` 追加、`done` 收尾、`error` 收尾并提示。**只处理 `message` 不处理 `error`，是中途失败时页面假死的标准成因。**

> [!tip] 💡 大白话
> 菜已经端上桌了，就不能再说「这桌不做了」；只能**再上一张纸条**告诉客人后面没了、出了什么事。

---

## 十四、⭐ 工程坑全景

```mermaid
flowchart TB
    P["流式中途出问题"] --> B["📦 缓冲类"]
    P --> C["🔌 连接类"]
    P --> D["💾 数据类"]
    P --> E["🧪 调试类"]
    B --> B1["Nginx proxy_buffering off<br/>proxy_cache off"]
    B --> B2["响应头 X-Accel-Buffering: no"]
    B --> B3["GZip 排除 text/event-stream"]
    B --> B4["curl -N 关输出缓冲"]
    C --> C1["心跳注释帧 ': ping'<br/>防代理空闲超时"]
    C --> C2["is_disconnected / AbortController"]
    C --> C3["SseEmitter 线程池隔离"]
    C --> C4["CORS 配 allow_origins"]
    C --> C5["限流按并发流数而非 QPS"]
    D --> D1["流结束后一次性落库"]
    D --> D2["usage 收尾统计"]
    D --> D3["缓存命中要重放成帧"]
    E --> E1["Swagger 看不到实时流"]
    E --> E2["先单测 format_sse 再联调"]
    classDef p fill:#fbe9e7,stroke:#d84315,color:#bf360c
    classDef g fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef a fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class P p
    class B,C,D,E g
    class B1,B2,B3,B4,C1,C2,C3,C4,C5,D1,D2,D3,E1,E2 a
```

**最典型的现象与根因**：「后端明明 `yield` 了，前端还是等全部完成才一次性收到」——这是**代理缓冲**，不是代码逻辑错：

```nginx
location /api/ {
    proxy_pass http://backend;
    proxy_buffering off;     # 关键
    proxy_cache off;
    proxy_read_timeout 300s; # 长生成别被空闲超时掐断
}
```

```bash
curl -N -X POST http://localhost:8000/api/v1/chat/stream \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"user","content":"你好"}]}'
# -N = --no-buffer，否则 curl 自己也会攒着输出
```

| 坑 | 后果 | 对策 |
| --- | --- | --- |
| 少了结尾 `\n\n` | 前端收不到完整事件，页面不动 | `format_sse` 统一出口 + 单测 |
| `media_type` 写错 | `EventSource` 拒绝连接 | 固定 `text/event-stream` |
| 代理 / GZip 缓冲 | 打字机变「一次性弹字」 | `proxy_buffering off`、`X-Accel-Buffering: no`、排除压缩 |
| 每个 chunk 写库 | 数据库被打爆、消息表全是碎片 | 内存拼接，流结束后写一条 |
| 忘判用户断开 | 用户早关页面，后端还在烧 token | `is_disconnected()` / `completeWithError` / `AbortController` |
| 流中异常无提示 | 页面永久转圈 | 发 `event: error`，前端状态机兜底 |
| 用 Swagger 测流 | 看不到实时效果 | `curl -N` / Python 流式脚本 / 浏览器 Demo |
| 缓存命中直接返回 JSON | 前端解析流的代码崩掉 | 命中也要**重放成 SSE 帧序列** |

> [!tip] 💡 大白话
> 九成的「流式不流」都不是模型慢，而是**中间某一层好心帮你攒数据**；把每一层的缓冲关掉，字才会一个个蹦出来。

---

## 十五、生命周期：从请求到落库

```mermaid
sequenceDiagram
    autonumber
    participant U as 前端
    participant S as 后端
    participant DB as MySQL / Redis
    participant M as 模型
    U->>S: POST /chat/stream
    S->>S: 鉴权 / 限流 / 参数校验
    S->>DB: 写 user 消息（一条）
    S->>DB: 查缓存命中？
    alt 命中缓存
        DB-->>S: 完整答案
        S-->>U: 重放成 message 帧 + done 帧
    else 未命中
        S->>M: stream=true
        loop 生成中
            M-->>S: chunk
            S-->>U: message 帧
            S->>S: 内存 StringBuilder 拼接
        end
        S-->>U: done 帧（usage）
        S->>DB: 写 assistant 消息（一条）
        S->>DB: 写缓存 / 扣费 / 记 usage
    end
    Note over U,DB: 断开路径：abort → is_disconnected → 取消订阅 → 保存已生成部分或标记中断
```

> [!important] 三条边界
> ① **持久化边界**：流式期间只推给前端，结束才落库；异常/中断路径要单独决定「保存已生成部分」还是「标记失败」。② **缓存边界**：流式与整段缓存天然冲突，命中时必须把整段文本**伪装成流**重放，前端协议才统一。③ **计费边界**：usage 常在最后一个 chunk，限流与成本控制必须等收尾数据，见 [[第 62 章｜AI 应用限流与成本控制-obisidian]]。

> [!tip] 💡 大白话
> 边说边记在草稿纸上，说完再一次性抄进本子；中途被人打断，就决定草稿留不留。

---

## 十六、SSE 在大模型协议栈里的位置

```mermaid
flowchart TB
    APP["AI 应用层：Chat / RAG / Agent"] --> P1["模型调用协议<br/>OpenAI 兼容 chat.completions（stream=true）"]
    APP --> P2["工具/上下文协议<br/>MCP · JSON-RPC 2.0"]
    APP --> P3["Agent 交互协议<br/>AG-UI / A2A 🧩"]
    P1 --> T1["SSE 作为传输壳<br/>data 里装 delta JSON"]
    P2 --> T2["stdio（本地）"]
    P2 --> T3["Streamable HTTP（远程）"]
    T3 -.->|"可选：响应升级为 SSE 流"| T1
    P3 -.->|"常用 SSE 推事件"| T1
    T1 --> HTTP["HTTP/1.1 chunked 或 HTTP/2"]
    T2 --> PROC["进程 stdin/stdout"]
    T3 --> HTTP
    classDef a fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef p fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef t fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class APP a
    class P1,P2,P3 p
    class T1,T2,T3,HTTP,PROC t
```

**要分清「协议」和「传输」**：

- **MCP** 是应用层协议（JSON-RPC 2.0 消息 + 生命周期），**transport-agnostic**。早期版本有独立的「HTTP + SSE」传输（两条通道：POST 发请求、SSE 收消息），后来被 **Streamable HTTP** 取代——远程部署推荐 Streamable HTTP，本地工具用 stdio。Streamable HTTP 允许**把响应升级成 SSE 流**来推送多条消息，但那只是它的一种响应形态，不等于「MCP = SSE」。
- **模型 API 的 `stream=true`** 是厂商事实标准：SSE 是壳，`delta` JSON 是内容。
- **AG-UI / A2A** 一类 Agent 交互协议也常选 SSE 推事件 🧩（本篇补充，非库内讲义内容）。

> [!important] ⚠️ 别把三件事混成一个
> 「SSE 帧格式」= 传输格式；「`data` 里的 JSON」= 应用层消息；「MCP / AG-UI」= 更高层的协议语义。面试里说「MCP 用 SSE」没错但不完整，准确说法是「**旧版 MCP 有一种 SSE transport，现行推荐 Streamable HTTP，它可选地把响应用 SSE 流推送**」。

> [!tip] 💡 大白话
> SSE 是**运货的卡车**，MCP、模型 API、Agent 事件是**车上装的货**；换货不用换车，但别把卡车说成货物本身。

---

## 十七、与当前项目的对照 🧩

> [!info] 本节为非讲义内容
> 以下对照基于库内 [[RuoYi-AI-技术栈全景]] 与 `ruoyi-chat`（Spring Boot 3.2.4 + Spring MVC + DashScope 兼容 API）的现状，用于把协议知识落到自己的代码上。

| 协议要点 | 当前项目现状 | 建议补强 |
| --- | --- | --- |
| 传输载体 | `SseEmitter`（非 WebFlux） | 补 `onCompletion/onTimeout/onError` 与 `send()` 的 `IOException` 处理 |
| 上游流 | Spring AI `.stream()` → `Flux<String>` | Provider 层统一解析 `tool_calls` 分片与收尾 `usage` |
| 结束标记 | `data: [DONE]` 透传 | 换成自定义 `event: done`，前端别依赖厂商标记 |
| 事件协议 | 首帧注入 `#CONV_xxx#` 会话 ID 标记 | 升级为 `event: start / message / done / error` 结构化事件，会话 ID 放 `data` |
| 线程模型 | `aiStreamExecutor` 独立线程池 ✅ | 继续监控活跃流数，按并发流数限流 |
| 落库 | `ai_conversation` / `ai_message` 两表 ✅ | 明确「流结束一次性写一条 assistant」，中断路径单独设计 |
| 代理 | 本地直连为主 | 上 Nginx 时补 `proxy_buffering off` 与 `X-Accel-Buffering: no` |
| 工具调用 | `@Tool` 订单/课程查询 | 若要做流式工具轨迹，预留 `tool_call` / `tool_result` 事件 |

**最划算的下一步**：先把事件协议从「裸文本 + 魔法字符串」升级成结构化事件（改动集中在 `format` 与前端解析两处），再补断连止损和错误帧；这两步投入小，但直接决定 Agent/RAG 阶段能不能平滑加事件。

---

## 十八、选型与总结

```mermaid
flowchart TD
    S["要给用户实时看 AI 输出"] --> A{"双向实时？"}
    A -->|"是"| WS["WebSocket"]
    A -->|"否"| B{"浏览器 + GET + 无自定义 header？"}
    B -->|"是"| ES["EventSource"]
    B -->|"否"| FT["fetch + ReadableStream"]
    ES --> C["后端统一产 text/event-stream"]
    FT --> C
    C --> D["format_sse 统一格式化"]
    D --> E["结构化事件协议<br/>start/message/done/error"]
    E --> F["关缓冲 + 心跳 + 断连止损"]
    F --> G["流结束后落库 + usage 计费"]
    classDef q fill:#ede7f6,stroke:#5e35b1,color:#311b92
    classDef a fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef k fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class S,A,B q
    class WS,ES,FT a
    class C,D,E,F,G k
```

**五句话记住 SSE**：

1. ==它是不关门的 HTTP 响应==，`text/event-stream` + 单向纯文本，不是独立协议。
2. ==帧靠空行分隔==，`data/event/id/retry/:`，统一格式化函数兜住所有格式坑。
3. ==GET 用 EventSource（自带重连），POST 用 fetch（自己切帧自己重试）==。
4. ==状态码管不到流中途==，`event: error` + 前端状态机是唯一解。
5. ==流式不流，先查缓冲==，再查断连、落库时机和事件协议。

> [!tip] 💡 大白话
> 协议本身半小时能学完，真正的工作量全在**边缘**：缓冲、断开、错误、计费、事件扩展——这也是「能跑的 Demo」和「能上线的流式接口」的差距。

---

## 附录 A：帧字段 / 响应头 / 事件名速查表

| 类别 | 名称 | 值 / 含义 |
| --- | --- | --- |
| 响应头 | `Content-Type` | `text/event-stream`（必填） |
| 响应头 | `Cache-Control` | `no-cache` |
| 响应头 | `Connection` | `keep-alive` |
| 响应头 | `X-Accel-Buffering` | `no`（提示 Nginx 不缓冲） |
| 请求头 | `Accept` | `text/event-stream` |
| 请求头 | `Last-Event-ID` | 重连时由 EventSource 自动带上 |
| 帧字段 | `data` | 负载，多行拼接 |
| 帧字段 | `event` | 事件名，缺省 `message` |
| 帧字段 | `id` | 断点编号 |
| 帧字段 | `retry` | 重连毫秒数 |
| 帧字段 | `:` | 注释 / 心跳 |
| 分隔符 | `\n\n` | 事件结束 |
| 厂商标记 | `data: [DONE]` | OpenAI 兼容流结束标记（非规范） |
| 业务事件 | `start/message/done/error` | 基础四件套 |
| 业务事件 | `source/step/tool_call/tool_result` | RAG / Agent 扩展 |

## 附录 B：代码与命令速查

```python
# FastAPI：生成器 + 统一格式化
StreamingResponse(event_generator(), media_type="text/event-stream",
                  headers={"X-Accel-Buffering": "no"})
format_sse(data, event=None, event_id=None, retry=None)  # 结尾 "\n\n"
await request.is_disconnected()                          # 断连止损
```

```java
// Spring MVC
SseEmitter emitter = new SseEmitter(0L);                 // 或按业务设 timeout
emitter.send(SseEmitter.event().data(chunk));
emitter.send(SseEmitter.event().name("done").data("{}"));
emitter.complete();
emitter.completeWithError(e);
// 注册：emitter.onCompletion / onTimeout / onError
```

```javascript
// 浏览器
new EventSource(url)                       // GET only，自动重连
fetch(url, {signal}).body.getReader()      // POST SSE
new TextDecoder().decode(value, {stream: true})
buffer.split('\n\n')                       // 切帧
controller.abort()                         // 停止生成
```

```bash
curl -N ...                                # 关 curl 输出缓冲
```

```nginx
proxy_buffering off; proxy_cache off;      # 关代理缓冲
```

## 附录 C：故障排查表与面试追问

| 现象 | 最可能原因 | 定位方式 | 修复 |
| --- | --- | --- | --- |
| 前端一直不动、无报错 | 帧少 `\n\n` | `curl -N` 看原始字节 | 修 `format_sse` |
| 全部结束后一次性弹出 | 代理 / GZip / curl 缓冲 | 逐层 `curl -N` 对比 | 关缓冲 |
| `EventSource` 立刻 error | `media_type` 错 / CORS / 401 | 看 Network 响应头 | 修正头与 CORS |
| 中途异常页面转圈 | 没发 `error` 事件 | 复现模型超时 | 补 error 帧 + 前端状态机 |
| 用户关页面后端仍在烧钱 | 未判断开 | 观察模型调用日志 | `is_disconnected` / abort |
| 消息表一堆碎片 | 每 chunk 落库 | 查 `ai_message` 行数 | 流结束后写一条 |
| token 统计为 0 | `usage` 只在收尾 chunk | 打印末尾 chunk | `include_usage` + 收尾统计 |
| 工具调用参数解析失败 | `tool_calls` 分片未拼 | 打印每个 delta | 按 index 累加 arguments |
| 缓存命中时前端崩 | 直接返回 JSON | 看命中分支响应 | 重放成 SSE 帧 |

**面试追问速答**：
- SSE 和 WebSocket 怎么选？→ 单向文本增量选 SSE，双向/二进制选 WebSocket；SSE 走普通 HTTP、自带重连、改造成本低。
- SSE 与 chunked 什么关系？→ 内容类型/帧语义 vs HTTP/1.1 分块编码，HTTP/2 无 chunked 也能 SSE。
- 流中途出错怎么返回 500？→ 不能，200 已发；用 `event: error` + 前端状态机。
- POST 场景为什么不用 EventSource？→ 只支持 GET、不能自定义 header/body；改 fetch + ReadableStream。
- `Last-Event-ID` 在 AI 场景有用吗？→ 规范上有，但 token 生成不可回放，一般重发整轮请求；通知/日志流才是主战场。
- 怎么排查「流式不流」？→ 先 `curl -N` 区分后端还是中间层，再依次查 Nginx buffering、GZip、网关、前端解析 buffer。

## 附录 D：口径校正与名词统一

| 常见说法 | 准确说法 |
| --- | --- |
| 「SSE 是一种新协议 / 基于 WebSocket」 | 普通 HTTP 长响应 + `text/event-stream` 事件流格式，与 WebSocket 无关 |
| 「`data: [DONE]` 是 SSE 规定的结束符」 | 厂商应用层约定；规范靠空行结束**单帧**、靠关闭连接结束**流** |
| 「SSE 会自动断线重连」 | 仅 `EventSource` 会；fetch 手写解析需自行重试 |
| 「SSE 就是 chunked」 | chunked 是传输编码，SSE 是内容类型与帧语义 |
| 「MCP 用 SSE 传输」 | 旧版有 SSE transport，现行推荐 Streamable HTTP（可选 SSE 响应流），stdio 用于本地 |
| 「流式就是把完整答案切成几段发」 | 上游模型逐 token 生成，后端逐 chunk 转发，端到端都不等全量 |
| 「`usage` 每个 chunk 都有」 | 多数厂商只在最后一个 chunk 给，且常需 `include_usage` 打开 |
| 「HTTP 500 表示模型生成失败」 | 流开始后状态码锁死为 200，失败只能靠 `error` 事件 |

---

> [!quote] 一句话收尾
> **SSE 把「等答案」变成「看答案长出来」；协议只占一层纸，工程全在缓冲、断开、错误与事件扩展。**
