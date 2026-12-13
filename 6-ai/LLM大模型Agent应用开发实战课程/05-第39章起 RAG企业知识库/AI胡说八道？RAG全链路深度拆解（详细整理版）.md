---
title: "AI 胡说八道？RAG 全链路深度拆解（详细整理版）"
type: obsidian-note
chapter: "第 39～45 章｜RAG 企业知识库 · 补充视频"
source: "AI胡说八道？RAG全链路深度拆解.md"
created: 2026-12-10
status: 已完成
tags:
  - course/llm-agent
  - rag
  - retrieval
  - embedding
  - rerank
  - evaluation
  - 视频笔记
视频来源: "https://www.bilibili.com/video/BV1aQum6LEks/"
来源作者: onedayhigh
原视频日期: 2026-08-09
---

# 🔍 AI 胡说八道？RAG 全链路深度拆解（详细整理版）

> [!abstract] 本篇重点
> - ==RAG 不改模型，只改「回答前拿到的资料」== —— 开卷考试，先检索再生成。
> - ==离线链路决定数据质量：清洗 → 切块 → Embedding → 向量库/HNSW==，垃圾进一定垃圾出。
> - ==单路向量检索天花板很低==：语义歧义 + 专有名词抓瞎 → 工业级标配是「**混合召回 + RRF 融合 + Rerank 精排**」。
> - ==RAG 减少幻觉，不能根除==：`faithfulness` 衡量「答案里每条声明有没有文档撑着」。
> - ==复杂问题才升级形态==：多跳 → GraphRAG，自检 → Self-RAG，多轮规划 → Agentic RAG。
> - ==无评估不上线==：检索看 precision/recall，生成看 faithfulness/relevancy。

> [!note] 大白话
> **大模型像只读过公开书的图书管理员，公司产品手册它压根没见过，只能编。RAG 就是给它开卷考试：先去资料柜翻出相关几页，再照着这几页答题，还能标注答案出自哪一页。**

> [!info] 导航与来源
> - 原始字幕稿：[[AI胡说八道？RAG全链路深度拆解]]（语音转写，错别字较多，见 [附录 A](#附录-a语音转写asr勘误对照)）
> - 课程主线：[[第 39 章｜RAG 原理]] → [[第 40 章｜企业文档解析]] → [[第 41 章｜Chunk 文档切分]] → [[第 42 章｜Embedding 与 Vector Database]] → [[第 43 章｜高级 Retrieval]] → 「第 44 章 RAG Evaluation」
> - 已整理章节：[[第 27 章｜LangChain RAG-obisidian]]、[[第 28 章｜LangChain Agent + RAG-obisidian]]、[[第 43 章｜高级 Retrieval 实战：LangChain + LangGraph + Cohere Rerank 企业级检索优化]]
> - **定位**：本篇是「**全链路全景 + 技术选型地图**」，负责把各章节的零散组件串成一条线；具体代码与框架用法仍以各章讲义为准。

## 本篇导航

- [[#一、起点：智能客服为什么瞎编]]
- [[#二、RAG 是什么：一条链路，两个阶段]]
- [[#三、离线链路：文档怎么变成可检索的知识]]
- [[#四、在线检索：从单路向量到混合召回加重排]]
- [[#五、生成与可解释性：片段怎么变成人话]]
- [[#六、幻觉为什么还在：faithfulness 忠实度]]
- [[#七、多跳问题：GraphRAG]]
- [[#八、质量门禁：Self-RAG]]
- [[#九、Agentic RAG：把检索交给智能体]]
- [[#十、评估体系：怎么知道系统好不好]]
- [[#十一、RAG 形态演进与选型]]
- [[#十二、五句实战要点]]
- [[#十三、落地对照：和当前项目的关系]]
- [[#附录 A：语音转写（ASR）勘误对照]]

---

## 〇、一图看全链路

```mermaid
flowchart TB
    subgraph OFF["📦 离线：建库（Indexing）"]
        direction TB
        O1["原始文档<br/>PDF / Word / Markdown / 网页"] --> O2["① 清洗与解析<br/>OCR、表格、页眉页脚、去重"]
        O2 --> O3["② Chunk 切分<br/>固定 / 递归 / 语义分块"]
        O3 --> O4["③ Embedding<br/>文本 → 高维向量"]
        O4 --> O5["④ 写入向量库<br/>向量 + 原文 + metadata"]
        O5 --> O6["⑤ 建 ANN 索引<br/>HNSW / IVF"]
    end
    subgraph ON["⚡ 在线：问答（Query）"]
        direction TB
        Q1["用户提问"] --> Q2["① Query 处理<br/>改写 / 向量化"]
        Q2 --> Q3["② 双路召回<br/>向量检索 + BM25"]
        Q3 --> Q4["③ RRF 融合"]
        Q4 --> Q5["④ Rerank 精排<br/>Cross-Encoder 取 Top5"]
        Q5 --> Q6["⑤ 拼 Context + Prompt"]
        Q6 --> Q7["⑥ LLM 生成"]
        Q7 --> Q8["⑦ 带引用的答案"]
    end
    subgraph EVAL["📊 贯穿：评估与迭代"]
        E1["检索层：context precision / recall"]
        E2["生成层：faithfulness / answer relevancy"]
        E3["工具：RAGAS 离线 / DeepEval CI / 生产监控"]
    end
    O6 -.->|"供检索"| Q3
    Q8 -.->|"采样回流"| EVAL
    EVAL -.->|"调分块 / 调召回 / 调 Prompt"| OFF
    EVAL -.->|"调模型 / 调阈值"| ON
    classDef off fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef on fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef ev fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class O1,O2,O3,O4,O5,O6 off
    class Q1,Q2,Q3,Q4,Q5,Q6,Q7,Q8 on
    class E1,E2,E3 ev
```

> [!tip] 💡 大白话
> **左边是「闭馆时整理书架」，右边是「开馆后帮读者找书答题」，中间那圈评估是「定期复盘哪里找错了」——三个部分缺一不可。**

---

## 一、起点：智能客服为什么瞎编

> 视频开场："公司想做智能客服让大模型回答产品问题，测试时发现它**老是瞎编产品参数**……这就是大模型的**幻觉问题**。你看这座图书馆，大模型就像里面的管理员，他只读过 2024 年前的公开书籍，对公司内部的产品手册完全没看过，只能凭想象编答案。"

```mermaid
flowchart LR
    subgraph BAD["❌ 裸模型直接答"]
        U1["用户：XX 型号功率多少？"] --> M1["大模型<br/>只有预训练公开知识"]
        M1 --> A1["凭概率编一个看起来合理的参数<br/>⚠️ 事实性幻觉"]
    end
    subgraph GOOD["✅ 接了 RAG"]
        U2["同一个问题"] --> R2["先检索产品手册"]
        R2 --> M2["大模型 + 检索到的原文片段"]
        M2 --> A2["照资料作答，附出处"]
    end
    BAD -->|"加一层检索"| GOOD
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class U1,M1,A1 bad
    class U2,R2,M2,A2 ok
```

| 幻觉来源 | 说明 | RAG 能不能解决 |
|---|---|---|
| **私有知识缺失** ⭐ | 公司内部手册、产品库从没进过训练集 | ✅ **能，这正是 RAG 的主战场** |
| **知识过期** | 训练截止日之后的变化（价格、政策、人事） | ✅ 能，更新知识库即可，不用重训 |
| **语义歧义 / 检索噪声** | 检索回错误片段，模型被带偏 | ⚠️ 部分，靠混合检索 + 重排 + 忠实度约束 |
| **推理错误 / 计算错误** | 资料对了但模型算错、逻辑跳错 | ❌ 不能，需要 CoT、工具、结构化输出 |
| **指令误解 / 格式问题** | 没按要求输出 | ❌ 不能，属于 Prompt 与输出约束 |

> [!warning] 一处需要补精确的地方
> 视频把「瞎编产品参数」笼统叫幻觉，但 RAG **主要解决的是「事实性幻觉中的知识缺失/过期」**，不是所有幻觉。
> **把 RAG 当成「幻觉万能药」是项目里最常见的误判**——检索对了但模型仍可能算错、脑补、被噪声片段带跑（见 §6）。

> [!tip] 💡 大白话
> **不是模型变笨了，是它压根没那本书；与其逼它背下来，不如考试时把书摊开给它。**

---

## 二、RAG 是什么：一条链路，两个阶段

> 视频："RAG 全称 **Retrieval-Augmented Generation，检索增强生成**。它不改变大模型本身，而是在回答前先从外部知识库找资料，再基于资料生成答案，就像**开卷考试允许带参考书**。"

| 维度 | 说明 |
|---|---|
| **不改什么** | 不改模型权重、不微调、不重训 → **成本远低于微调、可随时更新知识** |
| **改什么** | 改「送进模型的上下文」——把检索到的片段拼进 Prompt |
| **两个动作** | **Retrieval（检索）** + **Generation（生成）**，中间靠 **Context 拼装**衔接 |
| **关键前提** | 答案所需的事实**必须真的被检索到**，否则后面再强也白搭 |

```mermaid
flowchart LR
    Q["用户问题"] --> R["<b>Retrieval 检索</b><br/>从知识库找相关片段"]
    KB["外部知识库<br/>（向量库 + 原文）"] -.->|"Top-K 片段"| R
    R --> C["<b>Context 拼装</b><br/>片段 + 指令 + 引用要求"]
    C --> G["<b>Generation 生成</b><br/>LLM 基于资料作答"]
    G --> A["带依据的答案"]
    A -.->|"⭐ 检索决定上限"| R
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class KB,R,G key
    class Q,C,A step
```

> [!important] 为什么「检索决定上限」
> **没被检索到的事实，生成阶段不可能凭空可靠地补出来**（硬补就是幻觉）。
> 所以优化 RAG 时，**优先砸资源在离线清洗/切块和召回质量上，而不是先换更贵的生成模型**。
> 这也是全篇最后那句「检索决定上限，生成决定下限，评估决定你能不能发现差距」的含义。

> [!tip] 💡 大白话
> **开卷考试也有前提：参考书里得真有那一页，而且你得翻到那一页。翻不到，再聪明的学生也只能编。**

> [!note] 与微调怎么选（视频没展开，常见追问）
> | | **RAG** | **Fine-tuning** |
> |---|---|---|
> | 解决 | **知识**：私有、时效、可溯源 | **行为**：风格、格式、任务范式、领域语感 |
> | 更新 | 改知识库，分钟级 | 重新训练，天级 |
> | 溯源 | ✅ 可标出处 | ❌ 无法定位来源 |
> | 成本 | 检索 + 更长 Prompt | 训练算力 + 数据标注 |
>
> **工程共识：先 RAG，再考虑微调；两者常叠加使用。** 详见 [[第 39 章｜RAG 原理]]。

---

## 三、离线链路：文档怎么变成可检索的知识

### 3.1 数据清洗：地基

> 视频结尾："**数据清洗是地基，垃圾进一定垃圾出**（Garbage In, Garbage Out）。"

| 清洗项 | 不处理会怎样 |
|---|---|
| OCR 错字、扫描件乱码 | 检索词命中不了，Embedding 语义被污染 |
| 页眉页脚、页码、水印 | 大量重复噪声 chunk，挤占 Top-K |
| 表格、图片、代码块 | 结构被压平，关键参数丢失 |
| 重复文档 / 多版本 | 答案自相矛盾，引用指向旧版本 |
| 缺 metadata（来源、页码、时间、权限） | **引用线做不出来**，也无法做过滤与权限隔离 |

> [!tip] 💡 大白话
> **书架上的书本身就是缺页、重页、串行的，再好的检索员也找不出正确答案。**

### 3.2 ⭐ Chunk 切分：为什么必须切小块

> 视频："直接把整份手册塞进去不行吗？……**模型一次能看的文字有限，叫上下文窗口**；切太大检索会不精准，切太小又丢上下文。你看固定分块一刀切下去，**把句子劈成两半，语义就断了**；递归分块会优先按段落、句子切；语义分块更智能，按意思边界切。"

```mermaid
flowchart TB
    D["原始文档"] --> Q{"怎么切？"}
    Q -->|"固定长度分块"| A["按字符数一刀切<br/>✅ 简单、快<br/>❌ 容易把句子/表格劈两半"]
    Q -->|"⭐ 递归字符分块"| B["按 段落 → 句子 → 词 逐级降级<br/>✅ 优先保住自然边界<br/>✅ 工程默认首选"]
    Q -->|"语义分块"| C["按相邻文本 embedding 相似度找断点<br/>✅ 语义最完整<br/>❌ 要多一次向量计算"]
    Q -->|"结构化 / 父子分块"| E["按标题章节切；小块检索、大块喂给模型<br/>✅ 兼顾精度与上下文"]
    A --> S["经验参数：chunk_size 约 300～800 token<br/>overlap 约 10～20%（避免边界丢信息）"]
    B --> S
    C --> S
    E --> S
    S --> W["⭐ 因文档而异：API 文档按小节、表格按行组<br/>合同按条款、FAQ 按问答对 —— 别一刀切"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class D,Q q
    class A,B,C,E,S mid
    class W key
```

| 切太大 | 切太小 |
|---|---|
| 一个 chunk 塞多个主题 → 向量被稀释，**检索不精准** | 语义不完整 → **丢了上下文**，模型看到半句话 |
| 占满上下文窗口、成本上升 | chunk 数量暴涨、索引与召回成本上升 |

> [!tip] 💡 大白话
> **切块像把长文章剪成资料卡片：一张卡片只讲一件事最理想；剪太大一张卡什么都沾点，剪太小一句话被剪成两半。**

> 框架用法见 [[第 41 章｜Chunk 文档切分]] 与 [[第 27 章补充｜chromadb、langchain-chroma、langchain-text-splitters 介绍与使用-obisidian]]。

### 3.3 Embedding：给每段文字发「语义身份证」

> 视频："这叫 **Embedding 嵌入**，模型会把文本变成一串高维数字向量，就像给每段文字发了一张语义身份证。**语义相近的文字在向量空间里距离也很近**，比如咖啡和茶就会挨在一起，而手机就离得很远。"

```mermaid
flowchart LR
    T1["文本：拿铁、美式"] --> EM["<b>Embedding 模型</b><br/>文本 → 高维向量"]
    T2["文本：红茶、绿茶"] --> EM
    T3["文本：手机参数"] --> EM
    EM --> V1["向量 A"]
    EM --> V2["向量 B"]
    EM --> V3["向量 C"]
    V1 -.->|"距离近<br/>语义相近"| V2
    V2 -.->|"距离远<br/>语义无关"| V3
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef near fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef far fill:#ffebee,stroke:#c62828,color:#b71c1c
    class T1,T2,T3,EM step
    class V1,V2 near
    class V3 far
```

| 要点 | 说明 |
|---|---|
| **本质** | 把语义压成向量；相似度常用**余弦相似度 / 点积 / 欧氏距离** |
| **关键依赖** | ⭐ **Embedding 模型的质量与领域适配**——通用模型对行业术语、型号缩写可能失效 |
| **必须一致** | 建库与查询**必须用同一个模型、同一套预处理**，否则向量空间不对齐 |
| **存什么** | 向量 + 原文 + metadata（source / page / chunk_id / 更新时间 / 权限） |

> [!tip] 💡 大白话
> **把每段话换算成一组坐标，意思相近的坐标就住得近；找资料时不用逐字比，只要看谁离问题最近。**

### 3.4 向量库与 ANN 索引：不遍历也能找得快

> 视频："检索就是找最像的向量，这叫**近似最近邻搜索（ANN）**，向量数据库里用 **HNSW 算法**构建索引，就像给向量空间画了张地图，不用遍历所有文档，就能快速找到最相关的几个。"

```mermaid
flowchart TB
    Q["Query → 同一个 Embedding 模型<br/>得到查询向量"] --> IDX["进入 ANN 索引"]
    IDX --> H{"用哪种索引？"}
    H -->|"HNSW ⭐"| H1["分层可导航小世界图<br/>从入口点逐层贪心跳转<br/>查询约 O(log n)"]
    H -->|"IVF / IVF-PQ"| H2["先聚类分桶，再桶内比对<br/>可用 PQ 压缩向量省内存"]
    H -->|"Flat 暴力"| H3["全量精确比对<br/>✅ 100% 准 ❌ 数据量大就慢"]
    H1 --> TOP["返回 Top-K 最相似片段"]
    H2 --> TOP
    H3 --> TOP
    TOP --> NOTE["⭐ 近似 = 用极小的精度损失<br/>换数量级的速度提升"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class Q,IDX,H q
    class H1,H2,H3 mid
    class TOP,NOTE key
```

> [!tip] 💡 大白话
> **给城市画好地铁线路图，找地方不用挨家挨户敲门，先坐到大致区域再步行细找——快很多，偶尔可能错过一条小巷。**

> 详见 [[第 42 章｜Embedding 与 Vector Database]]。

---

## 四、在线检索：从单路向量到混合召回加重排

### 4.1 纯向量检索的软肋

> 视频："我问的是**苹果公司 CEO**，他怎么给我找了一堆**水果的营养学资料**？这就是纯向量检索的软肋：**语义歧义**——苹果公司和苹果水果在向量空间里挨得太近；而且 **CEO 这种人名、产品型号这些专有名词，向量检索经常抓瞎**。"

```mermaid
flowchart TB
    Q["Query：苹果公司 CEO 是谁"] --> V["纯向量检索<br/>看语义相似度"]
    V --> N1["⚠️ 苹果 / 水果 / 营养学<br/>语义空间里靠得近"]
    V --> N2["⚠️ CEO、型号、编号等专名<br/>向量里几乎没有区分度"]
    N1 --> R["❌ 召回一堆看似相关<br/>实际答非所问的片段"]
    N2 --> R
    R --> C["⭐ 结论：单路向量检索天花板很低<br/>语义好 ≠ 精确匹配好"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class Q,V q
    class N1,N2,R bad
    class C key
```

### 4.2 ⭐ 双路召回 + RRF 融合

> 视频："**双路召回混合检索**：一路用向量检索抓语义，另一路用 **BM25 关键词检索**抓精确匹配；BM25 对专有名词特别准，苹果公司和 CEO 这种词一抓一个准；最后把两路结果用 **RRF 算法**融合重排，取长补短。"

```mermaid
flowchart TB
    Q["用户 Query"] --> QW["Query 处理<br/>可选：改写 / 扩写 / HyDE"]
    QW --> P1["<b>路径 A｜稠密检索 Dense</b><br/>向量相似度 / ANN<br/>抓<b>语义</b>：同义、 paraphrase、意图"]
    QW --> P2["<b>路径 B｜稀疏检索 Sparse</b><br/>BM25 关键词 / TF-IDF<br/>抓<b>精确</b>：人名、型号、编号、专名"]
    P1 --> L1["各自 Top-K 候选<br/>（宽召回，比如各 50～100）"]
    P2 --> L1
    L1 --> F["<b>RRF 倒数排名融合</b><br/>score(d) = Σ 1 / (k + rank_i(d))，k 常取 60"]
    F --> WHY["⭐ 只按<b>排名</b>融合，不用归一化分数<br/>两路量纲不同也能直接合并"]
    WHY --> OUT["统一候选集 → 交给精排"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class Q,QW q
    class P1,P2,L1,WHY mid
    class F,OUT key
```

| | **向量检索（Dense）** | **BM25（Sparse）** |
|---|---|---|
| 擅长 | 语义相近、同义改写、口语化提问 | **专有名词、型号、编号、罕见词精确命中** |
| 短板 | 语义歧义、专名无区分度 | 同义词、语序变化、上位概念抓不到 |
| 可预计算 | ✅ 文档向量离线建好 | ✅ 倒排索引 |
| 融合 | ⭐ **RRF 互补**，不是二选一 | |

> [!tip] 💡 大白话
> **一路「按意思找」，一路「按字面找」，两份名单按名次合起来——既不会把苹果公司找成水果，也不会因为用户换了个说法就漏掉。**

### 4.3 ⭐ Rerank 精排：宽召回 + 精排序

> 视频："混合检索后结果变多了，怎么知道哪个最靠谱？上 **Reranker 重排序**：**粗排召回 100 个，精排只取前 5**。**Cross-Encoder** 会把查询和每个片段一起喂给模型直接打分，相关性虽然慢一点，但精度高得多。这叫「**宽召回 + 精排序**」，是工业级 RAG 的标配。"

```mermaid
flowchart LR
    A["粗排候选<br/>100 个"] --> B["<b>Cross-Encoder</b><br/>把 Query 与每个片段<b>拼在一起</b><br/>进同一个模型直接打分"]
    B --> C["按相关性重新排序"]
    C --> D["精排 Top 5"]
    D --> E["送进 Prompt"]
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A,C mid
    class B key
    class D,E ok
```

> [!important] 为什么必须分「粗排 + 精排」两步
> | | **Bi-Encoder（双塔）** | **Cross-Encoder（交叉编码）** |
> |---|---|---|
> | 输入 | Query 和文档**分别**编码 | Query 和文档**拼在一起**进模型 |
> | 能否预计算 | ✅ 文档向量可离线存好 | ❌ 每次查询都要重算 |
> | 速度 | 快，可检索百万级 | 慢，只能处理几十～百级候选 |
> | 精度 | 一般 | ⭐ **高得多**（能看词级交互） |
>
> **所以：用便宜的方法把网撒大（Recall），用贵的方法只筛 Top-N（Precision）。**
> 这就是「宽召回 + 精排序」的经济学。

> [!tip] 💡 大白话
> **先用快速筛选把 100 份简历捞出来，再让资深面试官逐份细读挑出 5 个——总不能让面试官从十万人里一个个面。**

> 实战见 [[第 43 章｜高级 Retrieval]] 与 [[第 43 章｜高级 Retrieval 实战：LangChain + LangGraph + Cohere Rerank 企业级检索优化]]。

---

## 五、生成与可解释性：片段怎么变成人话

> 视频："把检索到的片段按顺序拼成上下文，塞进 Prompt 里，告诉大模型「**请基于以下资料回答**」；大模型就像个严谨的秘书，只许用提供的资料说话。你看这些**引用线**，每个事实都能追溯到原文，这叫**可解释性**。"

```mermaid
flowchart TB
    C["精排后的 Top 5 片段"] --> S["① 拼 Context<br/>带编号 / 来源 / 页码"]
    S --> P["② 组装 Prompt<br/>资料 + 问题 + 约束"]
    P --> RULE["约束示例<br/>「仅依据以下资料回答」<br/>「资料不足时回答：未找到依据」<br/>「每个结论标注片段编号」"]
    RULE --> L["③ LLM 生成 Grounded Answer"]
    L --> OUT["④ 答案 + 引用线<br/>claim → chunk_id → source/page"]
    OUT --> EX["⭐ 可解释性 / 可审计<br/>用户能点回原文核对"]
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class C,S,P,RULE,L mid
    class OUT,EX key
```

| 工程要点 | 说明 |
|---|---|
| **Prompt 里的硬约束** | 明确「只用资料」「无依据就拒答」「标出处」，比只说「请准确回答」有效得多 |
| **metadata 是引用的前提** | 没有 source / page / chunk_id，引用线就是装饰 → 回到 §3.1 清洗 |
| **片段顺序与去重** | 按相关性或原文顺序排，去掉重复片段，避免浪费窗口 |
| **上下文窗口预算** | Top-K × chunk_size 要留足输出空间，别把窗口塞满 |

> [!tip] 💡 大白话
> **秘书桌上只摆这几页资料，要求「照着说、说不出就说没有、每句话标明第几页」——这样老板一查就能核对。**

---

## 六、幻觉为什么还在：faithfulness 忠实度

> 视频："不是说 RAG 能消灭幻觉吗，这怎么还在瞎编？**RAG 能减少幻觉，但不能根除**。你看这个橙色片段是噪声，但大模型被它干扰了，还自己脑补了一段，这叫**忠实度缺失**。RAG 有个核心指标叫 **faithfulness**：答案里每个声明都得有文档支撑。这个答案 faithfulness 只有 60%，不合格。"

```mermaid
flowchart TB
    CTX["检索到的 5 个片段<br/>其中 1 个是噪声 / 无关"] --> ANS["模型生成的答案<br/>拆成 5 条声明"]
    ANS --> C1["声明 1 ✅ 片段 2 支持"]
    ANS --> C2["声明 2 ✅ 片段 2 支持"]
    ANS --> C3["声明 3 ✅ 片段 4 支持"]
    ANS --> C4["声明 4 ❌ 被噪声片段带偏"]
    ANS --> C5["声明 5 ❌ 模型自行脑补，无出处"]
    C1 --> F["<b>faithfulness = 3 / 5 = 60%</b><br/>⚠️ 不合格"]
    C2 --> F
    C3 --> F
    C4 --> F
    C5 --> F
    F --> FIX["改进方向<br/>① 提召回精度（混合召回 + Rerank）<br/>② Prompt 加拒答约束<br/>③ 生成后做声明级校验"]
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class CTX,ANS mid
    class C1,C2,C3 ok
    class C4,C5 bad
    class F,FIX key
```

> [!important] 三个概念别混
> | 指标 | 问的是 | 谁负责 |
> |---|---|---|
> | **faithfulness（忠实度）** | 答案里的声明**能否由检索到的上下文推出** | 生成层 + 检索噪声 |
> | **answer relevancy** | 答案**贴不贴题** | 生成层 |
> | **answer correctness** | 答案**和真实标准答案是否一致** | 端到端（需要 ground truth） |
>
> ⚠️ **faithfulness 高不代表答案对**——如果检索片段本身就是错的，模型「忠实于错误资料」照样 faithful。

> [!note] 关于「低于 90% 不能投产」
> 视频给的 **90% 是经验阈值，不是通用标准**。高风险场景（医疗、金融、法务）应更严，且要配合**拒答率、覆盖率、人工抽检**一起看；低风险内部问答可以适当放宽并配套用户反馈入口。

> [!tip] 💡 大白话
> **资料里混进一张假便签，秘书照着念了还自己补了一句——逐句数「有几句能在资料里找到出处」，就是忠实度。**

---

## 七、多跳问题：GraphRAG

> 视频："如果问题很复杂，比如**这家公司 CEO 的母校是哪个**，需要找好几个关联信息，这种**多跳问题**传统 RAG 很难搞……**GraphRAG** 先把文档抽成知识图谱，实体和关系显式建模：问 CEO 的母校，图谱上从公司找到 CEO，从人找到毕业关系，再找到学校，一步一步跳过去，像侦探破案。"

```mermaid
flowchart TB
    subgraph NAIVE["❌ 传统 RAG：一次检索"]
        NQ["问题：这家公司 CEO 的母校"] --> NS["向量检索<br/>「CEO / 母校」相关片段"]
        NS --> NR["⚠️ 公司名、CEO 姓名、毕业院校<br/>往往散落在不同文档<br/>一次 Top-K 凑不齐"]
    end
    subgraph GRAPH["✅ GraphRAG：沿关系多跳"]
        G0["文档 → 抽取实体与关系<br/>构建知识图谱"] --> G1["(公司)"]
        G1 -->|"关系：CEO"| G2["(人物：张某)"]
        G2 -->|"关系：毕业于"| G3["(学校：XX 大学)"]
        G3 --> GA["✅ 得到答案，路径可解释"]
    end
    NAIVE -->|"升级"| GRAPH
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class NQ,NS,NR bad
    class G0,G1,G2,G3,GA ok
```

| 维度 | 说明 |
|---|---|
| **适合** | 多跳问答、实体关系推理、跨文档关联、**全局性总结**（「这批文档总体讲了什么主题」） |
| **做法** | LLM 抽实体/关系 → 建图 → 社区摘要 → 检索时按子图/社区召回 |
| **代价** | ⚠️ 建图成本高（大量 LLM 调用）、增量更新复杂、图谱质量依赖抽取准确率 |
| **别用错** | 简单事实查询用混合检索 + Rerank 就够了，**上图谱属于过度设计** |

> [!tip] 💡 大白话
> **普通检索是「一次翻书找答案」，图谱是「先查人名 → 再顺着关系线查学校」，像侦探沿着线索一跳一跳摸过去。**

---

## 八、质量门禁：Self-RAG

> 视频："大模型自己怎么知道答案靠不靠谱？**让大模型在生成过程中不断自问三个问题：需要检索吗？检索回来的相关吗？我的回答有文档支撑吗？**他用**特殊 token 做自我判断**，不相关就重检索，没依据就拒答，相当于给 RAG 装了个**质量门禁**。"

> [!warning] ⭐ 重要勘误：字幕里的「CFG」应为 **Self-RAG**
> 「特殊 token 自评 + 决定是否检索 + 判断相关性 + 校验支撑 + 重检索/拒答」是 **Self-RAG（Self-Reflective RAG）** 的标志性机制，
> 它用的是 **reflection tokens**（如 `[Retrieve]` / `[ISREL]` / `[ISSUP]` / `[ISUSE]`），与 CFG（Classifier-Free Guidance，扩散模型引导技术）**完全无关**。
> 详见 [附录 A](#附录-a语音转写asr勘误对照)。

```mermaid
flowchart TB
    Q["问题"] --> J1{"① 需要检索吗？<br/>reflection token: Retrieve"}
    J1 -->|"否：常识 / 闲聊"| DIRECT["直接生成，省一次检索"]
    J1 -->|"是"| RET["检索 → 得到候选片段"]
    RET --> J2{"② 片段相关吗？<br/>ISREL"}
    J2 -->|"不相关"| RE["⭐ 改写 Query / 换策略<br/><b>重新检索</b>"]
    RE --> RET
    J2 -->|"相关"| GEN["生成候选答案"]
    GEN --> J3{"③ 回答有文档支撑吗？<br/>ISSUP / ISUSE"}
    J3 -->|"无支撑"| REFUSE["⭐ 拒答 / 标注不确定<br/>而不是硬编"]
    J3 -->|"有支撑"| OUT["输出答案 + 引用"]
    DIRECT --> OUT
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class Q,J1,J2,J3 q
    class RET,GEN,OUT key
    class RE,REFUSE,DIRECT warn
```

| 三个自问 | 对应能力 | 失败动作 |
|---|---|---|
| **需要检索吗** | 按需检索，简单问题不浪费 | 直接生成 |
| **检索相关吗** | 判断召回质量 | **重检索**（可换 Query / 换检索源） |
| **回答有支撑吗** | 生成后自检忠实度 | **拒答**，而不是编 |

> [!note] 相邻方案对照
> - **CRAG（Corrective RAG）**：侧重「检索结果不好时怎么补救」——评估置信度后触发 Web 搜索 / 知识精炼。
> - **Self-RAG**：侧重「模型用反思 token 自主控制整条链路」，通常需要训练或特定 Prompt 支持 reflection token。
> - 二者都体现同一趋势：**从「一次性流水线」走向「带反馈的循环」**。

> [!tip] 💡 大白话
> **答题前先问「要翻书吗」，翻完问「这页对吗」，写完再问「我这句有出处吗」——三道自检关卡，过不了就重来或干脆说不知道。**

---

## 九、Agentic RAG：把检索交给智能体

> 视频："如果问题超级复杂，要查好多地方怎么办？那就上 **Agentic RAG**——把 RAG 升级成智能体：自己决定要不要检索、检索什么、检索几次，还能调用不同工具（内部文档、实时搜索、数据库 API），复杂问题多次迭代，直到答案满意为止。"

```mermaid
flowchart TB
    Q["复杂问题"] --> AG["<b>Agent 规划</b><br/>拆子问题 / 决定下一步"]
    AG --> DEC{"需要更多信息？"}
    DEC -->|"是"| TOOL["选择工具"]
    TOOL --> T1["内部文档库<br/>（向量 + BM25）"]
    TOOL --> T2["实时 Web 搜索"]
    TOOL --> T3["数据库 / 业务 API"]
    T1 --> OBS["观察结果 → 反思<br/>信息够了吗？"]
    T2 --> OBS
    T3 --> OBS
    OBS --> AG
    DEC -->|"否：信息充分"| ANS["汇总生成答案 + 引用"]
    AG -.->|"⚠️ 必须设护栏"| GUARD["最大迭代次数 / token 预算<br/>超时 / 工具白名单 / 失败降级"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class Q,DEC,OBS q
    class AG,TOOL,T1,T2,T3 mid
    class ANS key
    class GUARD warn
```

| 对比 | **传统 RAG（一次性流水线）** | **Agentic RAG（循环）** |
|---|---|---|
| 检索次数 | 固定 1 次 | **按需多次** |
| 检索策略 | 写死 | Agent 自己选工具、改写 Query |
| 适合 | 事实型、单跳问答 | 跨源、多步、需计算/查库的复杂任务 |
| 成本 | 低、延迟稳定 | ⚠️ **token 与延迟可能爆炸**，必须设预算护栏 |

> [!warning] 视频说法的两点补充
> 1. 「2026 年最前沿」是相对表述：Agentic RAG 到当前已经是**常见工程形态之一**，但它**不是所有系统的升级终点**——简单问答上 Agent 只会徒增成本和不确定性。
> 2. 落地必须配 **最大迭代次数、token 预算、超时、工具白名单、失败降级**，否则容易出现循环检索或费用失控。

> [!tip] 💡 大白话
> **以前是「按固定流程跑一遍」，现在是「派个助理自己决定查几次、查哪儿、查到够为止」——能干复杂活，但得给他规定好预算和时间。**

> 相关：[[第 26 章｜LangChain Agent-obisidian]]、[[第 28 章｜LangChain Agent + RAG-obisidian]]。

---

## 十、评估体系：怎么知道系统好不好

> 视频："必须建评估体系：**检索层看 context precision 和 recall**（找的准不准、全不全），**生成层看 faithfulness 和 answer relevancy**（答的真不真、贴不贴题）；工具用 **RAGAS** 做离线评估，**DeepEval** 接 CI/CD，**生产监控**别忘了。记住：**检索决定上限，生成决定下限，评估决定你能不能发现差距**。"

```mermaid
flowchart TB
    subgraph L1["🔎 检索层：找得对不对"]
        A1["<b>context precision</b><br/>召回里相关内容排得靠不靠前"]
        A2["<b>context recall</b><br/>该找的都找全了吗"]
    end
    subgraph L2["✍️ 生成层：答得对不对"]
        B1["<b>faithfulness</b><br/>每条声明有没有文档支撑"]
        B2["<b>answer relevancy</b><br/>贴不贴题"]
        B3["<b>answer correctness</b><br/>和标准答案一致吗（需 ground truth）"]
    end
    subgraph TOOL["🧰 工具链"]
        C1["<b>RAGAS</b><br/>离线评估 / LLM-as-a-judge<br/>可生成合成测试集"]
        C2["<b>DeepEval</b><br/>pytest 风格，接 CI/CD 做回归门禁"]
        C3["<b>生产可观测</b><br/>TruLens / Langfuse / Phoenix / LangSmith<br/>记录每次检索与生成、线上反馈"]
    end
    L1 --> D["⭐ 定位瓶颈：<br/>检索差 → 调切块/召回/重排<br/>生成差 → 调 Prompt/模型/约束"]
    L2 --> D
    TOOL --> D
    classDef a fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef b fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef c fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef d fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    class A1,A2 a
    class B1,B2,B3 b
    class C1,C2,C3 c
    class D d
```

| 分层 | 指标 | 通俗问法 | 指标差了先查什么 |
|---|---|---|---|
| 检索 | `context precision` | 捞回来的**有多少是真相关** | 切块、混合召回、Rerank、Top-K |
| 检索 | `context recall` | **该找的是不是都找全了** | 切块粒度、Query 改写、召回路数 |
| 生成 | `faithfulness` | 每句话**有没有出处** | 噪声片段、Prompt 约束、拒答策略 |
| 生成 | `answer relevancy` | **答的是不是问的** | Query 理解、Prompt、模型 |
| 端到端 | `answer correctness` | 和**标准答案**对不对 | 全链路，需要标注集 |

> [!important] 「评估决定你能不能发现差距」
> **RAG 系统的优化不能靠「感觉好像变准了」。** 必须有一套固定的评测集 + 指标基线：
> 换分块策略、换 Embedding 模型、加 Rerank、改 Prompt——**每次只改一个变量，跑一遍评测，用数据判断是涨是跌**。
> 否则你不知道线上变好是改动生效还是问题变简单了。

> [!tip] 💡 大白话
> **先考「找书准不准全不全」，再考「答题真不真贴不贴题」，最后把这套考卷固定下来每次上线前都做一遍——没考卷就只能靠玄学调参。**

> [!note] 关于工具名（ASR 失真）
> 字幕中的「ROGAS」= **RAGAS**、「DP val」= **DeepEval**、「true lds 做生产监控」推测为 **TruLens**（也可能是 Langfuse / Arize Phoenix / LangSmith，ASR 无法确认）。
> 三者定位不同：**RAGAS 管离线打分、DeepEval 管 CI 门禁、可观测平台管线上追踪**，通常会组合使用。

---

## 十一、RAG 形态演进与选型

> 视频结尾："从 **Naive RAG** 到 **Agentic RAG**，每一步升级都要**匹配业务复杂度，别过度设计**。"

```mermaid
flowchart LR
    S0["<b>① Naive RAG</b><br/>切块 → 向量检索 → 生成<br/>✅ 半天能搭 ❌ 歧义/专名易翻车"] --> S1["<b>② Advanced RAG ⭐</b><br/>混合召回 + RRF + Rerank<br/>+ Query 改写 + metadata 过滤"]
    S1 --> S2{"问题类型？"}
    S2 -->|"多跳 / 关系推理"| S3["<b>③ GraphRAG</b><br/>实体关系图谱"]
    S2 -->|"需要自检 / 拒答"| S4["<b>③ Self-RAG</b><br/>reflection tokens 质量门禁"]
    S2 -->|"跨源 / 多步 / 要调工具"| S5["<b>④ Agentic RAG</b><br/>循环规划 + 多工具"]
    S3 --> COST["⚠️ 每一级都要付代价<br/>延迟 ↑ / token ↑ / 维护复杂度 ↑"]
    S4 --> COST
    S5 --> COST
    COST --> RULE["⭐ 选型原则：<br/><b>用能解决问题的最简单形态</b><br/>先用评估证明上一级真的不够"]
    classDef v fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class S0,S2,S3,S4,S5 v
    class S1,RULE key
    class COST warn
```

> [!tip] 💡 大白话
> **先用「单路向量」跑通，发现专有名词老找错再上混合召回；发现答非所问再上重排；真有多跳问题才上图谱；别一上来就造智能体。**

---

## 十二、五句实战要点

> 视频："如果让我总结 RAG 的实战要点，我会说五句话……"

```mermaid
flowchart TB
    P1["① 分块策略因文档而异<br/><b>别一刀切</b>"] --> G["⭐ 落地检查清单"]
    P2["② 数据清洗是地基<br/><b>垃圾进一定垃圾出</b>"] --> G
    P3["③ 检索必须<b>混合召回 + 重排序</b><br/>单路走不远"] --> G
    P4["④ <b>无评估不上线</b><br/>faithfulness 低于阈值不投产"] --> G
    P5["⑤ 盯住<b>成本和延迟</b><br/>升级形态要匹配业务复杂度"] --> G
    G --> H["能回答三个问题才算合格：<br/>答案对吗？出处在哪？这次花了多少钱和多少秒？"]
    classDef p fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class P1,P2,P3,P4,P5 p
    class G,H key
```

| # | 要点 | 落地动作 | 不做会怎样 |
|---|---|---|---|
| 1 | **分块因文档而异** | 按文档类型选策略 + 评测对比 | 表格/条款被劈断，召回永远不稳 |
| 2 | **数据清洗是地基** | OCR 校正、去页眉页脚、去重、保 metadata | 噪声 chunk 挤占 Top-K，引用做不出来 |
| 3 | **混合召回 + 重排序** | 向量 + BM25 → RRF → Cross-Encoder Top-N | 专名、歧义必翻车 |
| 4 | **无评估不上线** | 固定评测集 + 指标基线 + CI 门禁 | 改了不知道变好还是变坏 |
| 5 | **成本与延迟** | 记录 token / P95 延迟 / 迭代次数上限 | Agentic RAG 账单与超时失控 |

> [!success] 一句话总纲
> **检索决定上限，生成决定下限，评估决定你能不能发现差距。**

> [!tip] 💡 大白话
> **先把书整理干净、剪成合适的卡片，再两路找书、精挑几页，让模型照着答并标出处；上线前拿固定考卷打分，同时盯着账单和响应时间。**

---

## 十三、落地对照：和当前项目的关系

> [!info] 本节是根据你的项目现状做的**延伸对照，非视频内容**

| 视频知识点 | 当前项目状态 | 可对照检查 |
|---|---|---|
| 清洗 + metadata | 已支持 md/pdf/txt/doc/docx/xlsx/csv，单文件 20MB | ⭐ **xlsx/csv 的表格结构、页眉页脚、metadata（source/page/版本号）是否保留** |
| Chunk 因文档而异 | 待确认切分策略 | 是否已按文档类型区分；是否有 overlap；表格是否被压平 |
| Embedding 一致 | 已从 OpenAI 迁移到 **DashScope** | ⭐ **建库与查询必须用同一模型**；历史数据的旧向量需要重建或标记版本 |
| 向量库 | 规划接入 **Milvus** | HNSW / IVF 索引参数、metadata 过滤、混合检索能力 |
| 混合召回 | 尚未体现 | ⭐ 当前若只做向量检索，「产品型号 / 专名」类问题大概率翻车，建议补 BM25 + RRF |
| Rerank | 尚未体现 | 可先粗排 Top-50、精排 Top-5，成本可控收益明显 |
| 引用与可解释 | 尚未体现 | 生成答案时带 chunk_id / 文件名 / 页码，前端做引用跳转 |
| 评估 | 尚未体现 | 先攒一批「问题 + 标准出处」的小评测集，跑 RAGAS 基线 |
| 形态升级 | 目前是 Naive → Advanced 阶段 | ⭐ **先把混合召回 + 重排 + 评估做扎实，暂不上 GraphRAG / Agentic RAG** |

> [!tip] 💡 大白话
> **按视频这条链路看，你现在「能上传、能向量化、能存」已经走完离线前半段；最划算的下一步不是换模型，而是补上「清洗/metadata、混合召回、重排、引用、评测」这五件事。**

---

## 十四、面试 / 复盘速查

| 追问 | 答题要点 |
|---|---|
| **RAG 解决什么、不解决什么** | 解决**私有知识缺失 / 时效 / 可溯源**；不解决推理错误、格式问题，也不能根除幻觉 |
| **RAG vs 微调** | RAG 改上下文（知识，可更新可溯源）；微调改权重（行为、风格、范式）；先 RAG 后微调，常叠加 |
| **为什么要切 Chunk** | 上下文窗口有限；太大检索不精准、太小丢上下文；按段落/句子/语义边界切，留 overlap |
| **Embedding 本质** | 文本 → 高维向量，语义相近距离近；相似度用余弦；建库与查询必须同模型 |
| **HNSW 是什么** | ANN 索引，分层可导航小世界图，近似最近邻，约 O(log n)；还有 IVF/PQ/Flat |
| **纯向量检索的软肋** | 语义歧义（苹果公司/苹果水果）、专有名词与型号无区分度 |
| **混合检索怎么做** | 向量（Dense，抓语义）+ BM25（Sparse，抓精确）→ **RRF 倒数排名融合**（按名次融合，免归一化） |
| **为什么要 Rerank** | Bi-Encoder 快但精度有限，可预计算；Cross-Encoder 把 Query 与片段一起编码，准但慢，只能对少量候选打分 → **宽召回 + 精排序** |
| **faithfulness 怎么算** | 把答案拆成声明，逐条判断能否由检索上下文推出，算占比；⚠️ 高 faithfulness 不代表答案正确 |
| **RAG 为什么还有幻觉** | 噪声片段干扰、模型脑补、检索没覆盖；靠重排、Prompt 约束、拒答、Self-RAG 缓解 |
| **多跳问题怎么办** | GraphRAG：抽实体关系建图，沿关系跳转；代价是建图成本与更新复杂度 |
| **Self-RAG 核心机制** | reflection tokens 自评「要不要检索 / 相关吗 / 有支撑吗」，不相关重检索、无依据拒答 |
| **Agentic RAG 风险** | token 与延迟爆炸、循环检索 → 必须设迭代上限、预算、超时、降级 |
| **评估指标分层** | 检索层 context precision / recall；生成层 faithfulness / answer relevancy / correctness；RAGAS 离线、DeepEval 接 CI、生产可观测 |
| **优化顺序** | ⭐ 清洗/切块 → 混合召回 → 重排 → Prompt/拒答 → 生成模型 → 形态升级；每步用评测集验证 |

---

## 附录 A：语音转写（ASR）勘误对照

> 阅读 [[AI胡说八道？RAG全链路深度拆解]] 原始字幕时对照此表。**「羽翼 → 语义」是本篇最典型的错译**。

| 原稿（错） | 正确 | 出现位置 |
|---|---|---|
| **羽翼相近 / 抓羽翼 / 羽翼就断了** | ⭐ **语义** 相近 / 抓**语义** / **语义**就断了 | 全文多处（最高频） |
| **把锯子劈成两半** | 把**句子**劈成两半 | 固定分块段落 |
| **疑似能看的文字有限** | **一次**能看的文字有限（上下文窗口） | "为什么要切小块" |
| **N 数据库 / gas retrial** | **向量数据库** / **dense retrieval（稠密检索）** | "这叫向量检索或者……" |
| **纯向梁检索** | **纯向量检索** | 苹果公司 CEO 段落 |
| **B m25** | **BM25** | 双路召回 |
| **RRF 算法融合重台** | **RRF（Reciprocal Rank Fusion）融合重排** | 双路召回 |
| **粗牌召回 100 个金牌，只取前五个** | **粗排召回 100 个，精排只取前 5** | Rerank 段落 |
| **CROSSENCODER** | **Cross-Encoder** | 重排序 |
| **宽召回京排序** | **宽召回 + 精排序** | "工业级 RAG 标配" |
| **传统 rap** | **传统 RAG** | 多跳问题段落 |
| **德尚 graph rg** | **（那得）上 GraphRAG** | 多跳问题段落 |
| **向侦探破案** | **像**侦探破案 | GraphRAG |
| **CFG** | ⭐ **Self-RAG**（自我反思式 RAG，用 reflection tokens），**与 CFG 无关** | 质量门禁段落 |
| **agent tic rg** | **Agentic RAG** | 全文多处 |
| **ROGAS** | **RAGAS**（RAG 评估框架） | 评估体系 |
| **DP val** | **DeepEval**（接 CI/CD 的评测框架） | 评估体系 |
| **接 c i CD true lds 做生产监控** | **接入 CI/CD；生产监控工具推测为 TruLens**（也可能是 Langfuse / Phoenix / LangSmith，ASR 无法确认） | 评估体系 |
| **answer Releancy / 打的真不真** | **answer relevancy** / **答**的真不真 | 生成层指标 |
| **context precision 和 recall** | ✅ 正确 | 检索层指标 |
| **忠实度缺失 / faithfulness** | ✅ 正确 | 幻觉段落 |
| **BASEFULNESS 低于 90%** | **faithfulness** 低于 90%（且为经验阈值，非通用标准） | 第五句要点 |
| **无评估不上限** | **无评估不上线** | 第四句要点 |
| **NIURG** | **Naive RAG**（朴素 RAG） | 结尾 |
| **检索就是找最像的向量对** | 找最像的**向量**（"对"为语气词） | ANN 段落 |
| **语义身份证** | ✅ 正确（比喻） | Embedding 段落 |

---

## 附录 B：术语中英对照

| 中文 | 英文 / 缩写 | 一句话 |
|---|---|---|
| 检索增强生成 | RAG / Retrieval-Augmented Generation | 先检索再生成 |
| 嵌入 / 向量化 | Embedding | 文本转语义坐标 |
| 分块 | Chunk / Chunking | 把长文剪成资料卡片 |
| 倒排 / 关键词检索 | BM25 / Sparse Retrieval | 按字面精确命中 |
| 稠密检索 | Dense Retrieval | 按语义相似度命中 |
| 近似最近邻 | ANN | 用一点精度换速度 |
| 分层可导航小世界图 | HNSW | 给向量空间画地图 |
| 倒数排名融合 | RRF | 按名次合并两路结果 |
| 重排序 | Rerank / Cross-Encoder | 少量候选精挑 |
| 有依据的回答 | Grounded Answer | 每个结论有出处 |
| 忠实度 | Faithfulness | 声明能被资料支撑的比例 |
| 上下文精确率 / 召回率 | Context Precision / Recall | 找得准 / 找得全 |
| 知识图谱增强 | GraphRAG | 沿实体关系多跳 |
| 自我反思式 RAG | Self-RAG | 特殊 token 自评与拒答 |
| 智能体式 RAG | Agentic RAG | Agent 规划多轮检索 |

---

## 附录 C：30 秒速查

> [!abstract] 记住这 12 句
> 1. **RAG 不改模型，只改上下文**——开卷考试，先检索再作答。
> 2. 它主要治**知识缺失 / 过期 / 不可溯源**的幻觉，**治不了推理错误**，也不根除幻觉。
> 3. 离线五步：**清洗 → 切块 → Embedding → 向量库 → ANN 索引**；**垃圾进一定垃圾出**。
> 4. 切块太大检索糊、太小丢上下文；**递归 / 语义 / 结构化分块**优于固定一刀切。
> 5. **Embedding 建库与查询必须同模型**；向量 + 原文 + metadata 一起存，才有引用线。
> 6. **HNSW 是 ANN 索引**，不遍历全库也能快速找 Top-K。
> 7. 纯向量的两个软肋：**语义歧义、专有名词** → 必须上**向量 + BM25 双路召回**。
> 8. **RRF 按排名融合**（免归一化）；**宽召回 100 → Cross-Encoder 精排 Top5** 是工业标配。
> 9. **faithfulness = 有出处的声明占比**；高忠实度 ≠ 答案正确（资料本身可能就错）。
> 10. 多跳 → **GraphRAG**；自检拒答 → **Self-RAG**（reflection tokens）；跨源多步 → **Agentic RAG**（必须设预算护栏）。
> 11. 评估分层：检索 **precision/recall**，生成 **faithfulness/relevancy**；**RAGAS 离线 + DeepEval CI + 生产可观测**。
> 12. ⭐ **检索决定上限，生成决定下限，评估决定你能不能发现差距；别过度设计。**

> [!tip] 三个最容易被追问到底的点
> ① **为什么必须混合召回 + 重排**（说清 Dense/Sparse 互补、Bi/Cross-Encoder 的速度精度取舍）
> ② **RAG 为什么还有幻觉**（噪声 + 脑补 → faithfulness 怎么算 → 怎么改）
> ③ **什么时候该升级到 GraphRAG / Agentic RAG**（先有评测证明简单形态不够，再谈成本）

---

> 相关：[[第 39 章｜RAG 原理]] · [[第 40 章｜企业文档解析]] · [[第 41 章｜Chunk 文档切分]] · [[第 42 章｜Embedding 与 Vector Database]] · [[第 43 章｜高级 Retrieval]] · [[第 27 章｜LangChain RAG-obisidian]] · [[第 28 章｜LangChain Agent + RAG-obisidian]]
> 原始字幕稿：[[AI胡说八道？RAG全链路深度拆解]]
