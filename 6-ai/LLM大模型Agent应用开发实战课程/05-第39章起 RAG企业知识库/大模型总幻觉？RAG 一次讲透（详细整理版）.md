---
title: "大模型总幻觉？RAG 一次讲透（详细整理版）"
type: obsidian-note
chapter: "第 39～45 章｜RAG 企业知识库 · 补充视频（二）"
source: "大模型总幻觉？RAG 一次讲透.md"
created: 2026-12-13
status: 已完成
tags:
  - course/llm-agent
  - rag
  - retrieval
  - chunking
  - embedding
  - rerank
  - hyde
  - ragas
  - 视频笔记
视频来源: "https://www.bilibili.com/video/BV1fZbi6gEwc/"
来源作者: onedayhigh
原视频日期: 2026-08-17
视频时长: "10:22"
---

# 🧭 大模型总幻觉？RAG 一次讲透（详细整理版）

> [!abstract] 本篇重点
> - ==LLM 的三块先天缺陷==：**会编（尤其具体数字）、知识有截止日、没读过你公司的文档和数据库**。不是它笨，是它没见过。
> - ==RAG = 检索 + 生成==，等于**只能翻公司内部资料的开卷考试**；**分两段解耦**：离线建库慢没关系，在线问答才要求快。
> - ==完整八步==：加载 → 切分 → Embedding → 入库 → 混合检索 → Rerank → 拼 Prompt → 生成带引用的答案。
> - ==工程参数是本篇最大价值==：`chunk_size` 200~800、`overlap` 10~20%、召回 20~50、精排 Top3~5、HyDE 延迟 +30~50%、多跳 ≤3、三指标 ≥0.8。
> - ==生产必上混合检索 + Rerank==：单路召回天花板太低；**召回与精排是两道闸，别省任何一道**。
> - ==Prompt 必须写「只用资料、无据可依就拒答」==，并要求输出来源编号回填原文做高亮。
> - ==无观测不上线==：埋点、答案质量、检索命中率、定期回归测试，否则质量温水煮青蛙式下滑。

> [!note] 大白话
> **大模型像一位没看过病人片子的医生，再厉害也不敢开刀。RAG 就是先把片子（公司文档）整理成一本带目录的册子，答题时先翻到相关那几页，再照着页面作答并标出页码。**

> [!info] 导航与来源
> - 原始字幕稿：[[大模型总幻觉？RAG 一次讲透]]（语音转写错漏极多，务必对照 [[#附录 A：语音转写（ASR）勘误对照|附录 A]]）
> - **姊妹篇**：[[AI胡说八道？RAG全链路深度拆解（详细整理版）]] —— 同一个 UP 主的上一期（BV1aQum6LEks，2026-08-09），讲「是什么、为什么」；本篇讲「**调多少、踩什么坑、怎么验收**」，两者互补不重复，对照见 [[#十一、与姊妹篇的分工：别重复学]]。
> - 课程主线：[[第 39 章｜RAG 原理-obisidian]] → [[第 40 章｜企业文档解析-obisidian]] → [[第 41 章｜Chunk 文档切分-obisidian]] → [[第 42 章｜Embedding 与 Vector Database-obisidian]] → [[第 43 章｜高级 Retrieval-obisidian]] → [[第 44 章｜RAG Evaluation-obisidian]] → [[第 45 章｜项目三：企业 AI 知识库-obisidian]]
> - 交叉参考：[[RAG总结-obisidian]]、[[第 44 章｜RAG Evaluation 实战：LangSmith + LangChain + LangGraph 企业级 RAG 评估-obisidian]]
> - **定位**：本篇是「**工程参数手册 + 避坑清单 + 形态演进地图**」；组件原理与代码细节仍以各章讲义为准。

## 本篇导航

- [[#一、病根：LLM 的三块先天缺陷]]
- [[#二、RAG 是什么：检索加生成，开卷考试]]
- [[#三、两段解耦：离线索引 vs 在线问答]]
- [[#四、完整八步：从硬盘 PDF 到带出处的答案]]
- [[#五、离线四站：加载、切分、Embedding、入库]]
- [[#六、在线四站：混合检索、Rerank、Prompt、生成]]
- [[#七、进阶一：HyDE 用假答案去检索]]
- [[#八、进阶二：多跳问题与两种拆解]]
- [[#九、验收：RAGAS 三指标与四种病]]
- [[#十、七条避坑清单 + 隐藏第八坑]]
- [[#十一、与姊妹篇的分工：别重复学]]
- [[#十二、形态演进：什么时候才升级]]
- [[#十三、落地对照：和当前项目的关系]]
- [[#十四、面试 / 复盘速查]]
- [[#附录 A：语音转写（ASR）勘误对照]]
- [[#附录 B：参数速查表（本篇核心）]]
- [[#附录 C：30 秒速查]]
- [[#附录 D：术语中英对照]]

---

## 一、病根：LLM 的三块先天缺陷

> 视频开场："这破 AI 又一本正经地胡说八道，**年假 30 天**，我们公司福利这么好吗？…… LLM 看似博学，其实有**三块先天缺陷**。"

| # | 缺陷 | 视频原话意思 | 典型翻车现场 | RAG 能否解决 |
|---|---|---|---|---|
| 1 | **幻觉：会编** | 尤其涉及==具体数字==，会生成看起来极合理的假值 | 「年假 30 天」、编造产品参数、编法条编号 | ⚠️ 缓解，靠 Prompt 约束 + 引用 + 拒答 |
| 2 | **知识截止** | 训练完那一刻起，之后新发生的事它都不知道 | 新政策、新价格、新人事任命 | ✅ 更新知识库即可，不用重训 |
| 3 | **私有数据缺失** ⭐ | ==没读过你公司内部文档、没碰过你的数据库== | 员工手册、合同、工单、订单表 | ✅ **这正是 RAG 的主战场** |

```mermaid
flowchart LR
    U["用户问：年假几天？"] --> M["裸 LLM<br/>只有预训练公开知识"]
    M --> H["⚠️ 按概率编一个<br/>「30 天」"]
    D["公司内部文档<br/>从没进过训练集"] -.->|"缺料"| M
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef src fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class U,M,H bad
    class D src
```

> [!quote] 视频金句
> 「**不是他笨，是他没见过。**」「缺料，医生再厉害，没看过病人的片子，也不敢开刀。」

> [!tip] 💡 大白话
> **它不是算错，是压根没拿到资料。让一个没读过员工手册的人回答年假天数，只能靠猜，猜得越流畅越危险。**

> [!warning] 口径校正
> RAG **不能根除幻觉**：资料本身错、检索回噪声片段、模型推理跳错，照样会编。RAG 主要治的是「**缺知识**」这一类，不是「**不会推理**」那一类。

---

## 二、RAG 是什么：检索加生成，开卷考试

> 视频："其实就是两个英文单词的组合：**retrieval（检索）加上 generation（生成）**。你把 RAG 想象成一个带图书馆导航的答主——用户提问时，AI 先去你专属的知识图书馆把相关资料搜出来，再带着这些资料去回答问题。"

| 词 | 含义 | 在链路里的位置 |
|---|---|---|
| **Retrieval 检索** | 从**你的**知识库里找出相关片段 | 在线链路前半段 |
| **Augmented 增强** | 把片段塞进上下文，而非改模型权重 | Prompt 组装 |
| **Generation 生成** | LLM 基于这些片段写出答案 | 在线链路末端 |

> [!important] ⭐ 一句话定性
> ==RAG 不改模型，只改「回答前拿到的资料」== —— **而且是只能翻公司内部资料的那种开卷考试**。

> [!tip] 💡 大白话
> **闭卷考试全靠背，开卷考试先翻书再答；RAG 就是把考卷旁边堆的参考书换成你公司的文件柜。**

---

## 三、两段解耦：离线索引 vs 在线问答

> 视频："是用户一问系统就现场建库吗？当然不是。RAG 系统其实**分两段**：上面这段叫**离线索引**，把文档提前建好、索引放好；下面这段叫**在线问答**，用户真问问题时才跑。**两段解耦，所以建库再慢也不影响用户问问题的速度。**"

```mermaid
flowchart TB
    subgraph OFF["📦 离线索引 Indexing（提前跑，慢无所谓）"]
        direction LR
        A1["原始文档"] --> A2["解析 / 清洗"] --> A3["切分"] --> A4["Embedding"] --> A5["向量库 + 索引"]
    end
    subgraph ON["⚡ 在线问答 Query（用户触发，必须快）"]
        direction LR
        B1["用户提问"] --> B2["检索"] --> B3["重排"] --> B4["拼 Prompt"] --> B5["生成答案"]
    end
    A5 -.->|"只读，不重建"| B2
    classDef off fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef on fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A1,A2,A3,A4,A5 off
    class B1,B2,B3,B4,B5 on
```

| 维度 | 离线索引 | 在线问答 |
|---|---|---|
| 触发时机 | 文档上传 / 定时重建 | 每次用户提问 |
| 关心指标 | 解析完整度、切分质量、入库一致性 | **P95 延迟**、命中率、答案质量 |
| 能否慢慢跑 | ✅ 可以，跑几分钟都行 | ❌ 用户在线等 |
| 更新成本 | 文档变更 / **换 Embedding 模型 → 整库重建** | 无需动代码，只读库 |

> [!tip] 💡 大白话
> **闭馆时慢慢整理书架、编目录；开馆后只负责按目录找书。整理花一晚上没关系，读者翻书必须几秒钟。**

---

## 四、完整八步：从硬盘 PDF 到带出处的答案

> 视频："这就是 RAG 的完整**八步**，从你硬盘上的 PDF 到 AI 给出的答案，中间经历的全过程。咱们先飞一遍，再逐站下车。"

```mermaid
flowchart LR
    subgraph L["离线 ① ~ ④"]
        direction TB
        S1["① 文档加载 Loader"] --> S2["② Chunk 切分"]
        S2 --> S3["③ Embedding 向量化"]
        S3 --> S4["④ 写入向量数据库"]
    end
    subgraph R["在线 ⑤ ~ ⑧"]
        direction TB
        S5["⑤ 混合检索 Hybrid"] --> S6["⑥ Rerank 精排"]
        S6 --> S7["⑦ 拼 Prompt"]
        S7 --> S8["⑧ LLM 生成 + 引用"]
    end
    S4 -.->|"预先建好的库"| S5
    classDef off fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef on fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class S1,S2,S3,S4 off
    class S5,S6,S7,S8 on
```

| 站 | 名称 | 一句话 | 关键产出 |
|---|---|---|---|
| ① | 文档加载 | 杂格式统一成 `Document` | 内容 + metadata |
| ② | Chunk 切分 | 按语义边界剪成资料卡 | 带 overlap 的片段 |
| ③ | Embedding | 文本 → 高维空间里的点 | 定长向量 |
| ④ | 向量入库 | 存向量 + 原文 + metadata | 可检索的知识库 |
| ⑤ | 混合检索 | BM25 + 向量双路召回后融合 | 候选 20~50 条 |
| ⑥ | Rerank | Cross-Encoder 精排 | Top3~5 片段 |
| ⑦ | 拼 Prompt | 资料 + 问题 + 格式要求 | 一个完整 Prompt |
| ⑧ | 生成 | 只用资料作答、带来源编号 | 可溯源答案 |

> [!info] 视频结尾的建议：「先跑通一个最小 RAG，实操代码胜过读十篇论文」
> 下面这段骨架把八步一一钉在代码位置上；`loader` / `embed` / `store` / `reranker` 由项目检索层提供。

```python
def build_index(files):
    docs = [loader.load(f) for f in files]                       # ① 加载 + 留 metadata
    chunks = split_by_semantic(docs, size=500, overlap=0.15)    # ② 按语义切分
    vectors = embed([c.text for c in chunks])                   # ③ 同一 Embedding 模型
    store.upsert(vectors, chunks)                               # ④ 向量 + 原文 + metadata
    return store

def answer(question, store):
    hits = hybrid_search(question, store, recall=50)            # ⑤ BM25 + 向量 → RRF
    top = reranker.rank(question, hits)[:5]                     # ⑥ Cross-Encoder 精排
    prompt = render(top, question, refuse_if_no_evidence=True)  # ⑦ 拼 Prompt + 拒答规则
    return llm.invoke(prompt), [c.id for c in top]              # ⑧ 答案 + 来源编号
```

> [!tip] 💡 大白话
> **前四站是「把文件变成能查的卡片柜」，后四站是「按问题挑卡片、照卡片写答案」，中间那道虚线就是离线与在线的分界。**

---

## 五、离线四站：加载、切分、Embedding、入库

### 5.1 ① 文档加载 Loader：格式翻译机

> 视频："文档格式特别杂，PDF、Word、Notion，还有数据库，这能行？这就是 **loader** 的活。**LlamaIndex、LangChain** 这些框架内置了几十种 loader：PDF 用 pypdf，Word 用 docx，网页用 BeautifulSoup，甭管你喂啥，吐出来的都是一个统一的 **Document 对象：内容 + 元数据**。"

```mermaid
flowchart LR
    P["PDF"] --> L["Loader 层<br/>LlamaIndex / LangChain"]
    W["Word / docx"] --> L
    N["Notion / 网页"] --> L
    D["数据库表"] --> L
    L --> O["统一 Document<br/>page_content + metadata<br/>source / page / 版本 / 权限"]
    classDef src fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef out fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class P,W,N,D src
    class L,O out
```

| 格式 | 常见 loader | 保留什么 |
|---|---|---|
| PDF | pypdf / PyMuPDF / OCR 类 | 页码、标题、表格 |
| Word | python-docx | 标题层级、表格 |
| 网页 / Notion | BeautifulSoup / 官方 API | URL、面包屑、更新时间 |
| 表格 xlsx / csv | 结构化 loader | **行列结构**、表头 |

> [!warning] ⭐ 视频第一个坑
> ==别图省事把所有文档全文直接丢进去==，后面切分和检索都会出问题。**能用结构化 loader 提取表格、标题层级，就别用无脑全文**。metadata（`source` / 页码 / 版本 / 权限标签）在这一步就要留好，否则第八步的引用和权限隔离都做不出来。

> [!tip] 💡 大白话
> **Loader 是格式翻译机：不管来的是 PDF、Word 还是网页，出来都长一个样，还顺手贴上「来自哪份文件第几页」的标签。**

### 5.2 ② Chunk 切分：最容易被低估的一站

> 视频："文档太长塞不进 LLM 吗？但切多细有什么讲究？讲究大了。最常见两个参数：**chunk_size** 是每块多少字，**overlap** 是块和块之间重叠多少。太小语义被切碎，太大检索时噪音多，一般 **200~800**，经验区间 **overlap 10%~20%**。"

| 参数 / 策略 | 视频口径 | 说明 |
|---|---|---|
| `chunk_size` | **200~800**（经验区间） | 太小 → 语义被切碎；太大 → 检索噪音多 |
| `overlap` | **10%~20%** | 相邻块重叠，防止边界处语义断裂 |
| 固定长度切分 | ⚠️ 不推荐无脑用 | 会把完整合同条款劈成两块 |
| `MarkdownHeaderTextSplitter` | ✅ 推荐 | 按标题层级切，保留章节语义 |
| 句子级 splitter | ✅ 推荐 | 按句子边界切 |
| 语义相似度切分 | ✅ 推荐 | 按语义拐点切，成本最高 |

```mermaid
flowchart TB
    X["固定长度一刀切"] --> X1["⚠️ 一条合同条款<br/>被劈进两个 chunk"]
    X1 --> X2["只召回半句话<br/>答案自然残缺"]
    Y["按语义 / 标题切"] --> Y1["✅ 一条条款完整落在一个 chunk"]
    Y1 --> Y2["召回即可完整作答"]
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class X,X1,X2 bad
    class Y,Y1,Y2 ok
```

> [!important] ⭐ 反直觉结论
> 视频明确否定「**切得越细越好**」：==切太细反而把完整的合同条款拆到两块，检索时只召回半句话==。真正的高手是**按语义切**，不是按字数一刀切。

> [!tip] 💡 大白话
> **切分像剪资料卡：卡片太小一句话被剪成两半，卡片太大一张纸上混了三件事。最理想是「一张卡正好讲完一件事」，还让相邻卡边缘重复一点点。**

### 5.3 ③ Embedding：文字怎么飞进高维空间

> 视频："把一段文字映射成高维空间里的一个点，**语义相近的文本在空间里就挨得近**。你看『年假』和『带薪休假』几乎是邻居，但『年假』和『报销流程』就离得远。"

```mermaid
flowchart LR
    T1["年假"] --> E["Embedding 模型"]
    T2["带薪休假"] --> E
    T3["报销流程"] --> E
    E --> V1["向量 A"]
    E --> V2["向量 B"]
    E --> V3["向量 C"]
    V1 ---|"挨得近 ✅"| V2
    V1 -.-|"离得远 ❌"| V3
    classDef near fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef far fill:#ffebee,stroke:#c62828,color:#b71c1c
    class V1,V2 near
    class V3 far
```

| 常见 Embedding 模型 | 备注 |
|---|---|
| OpenAI `text-embedding-3-*`（视频作 "text embedding 3"） | 闭源 API |
| **bge-m3**（视频作 "3b g e m3"） | 开源、支持多语言与长文本，中文场景常用 |

> [!warning] ⭐ 高频事故：换模型必须整库重建
> ==不同 Embedding 模型维度不一样、向量空间也不是同一个==，**混用会直接算错距离**。建库与查询必须用同一个模型；一旦切换模型，**整库重建**，不能只给新文档用新模型。

> [!tip] 💡 大白话
> **Embedding 给每段文字发一张「语义身份证」，意思相近的号码也相近。但换一家发证的机构，整套编号体系全变，旧证必须全部重办。**

### 5.4 ④ 向量数据库：按相似度找东西的仓库

> 视频："FAISS、Milvus、Chroma、Pinecone、Weaviate 都是常见选手。怎么算最近？**余弦相似度**，方向越一致、夹角越小越像；也有用欧式距离或点积的，看你 Embedding 模型怎么训的。"

| 选型 | 定位 | 生产可用吗 |
|---|---|---|
| **FAISS** | 内存中的向量检索**算法库** | ⚠️ 视频口径：别直接扛生产（见下方校正） |
| **Chroma** | 轻量本地库 | 原型 / 小项目 |
| **Milvus** | 分布式、持久化向量数据库 | ✅ 生产主力 |
| **Pinecone** | 全托管云服务 | ✅ 免运维，有数据出境考量 |
| **Weaviate** | 带对象/混合检索能力 | ✅ |

> [!warning] ⚠️ 口径校正：FAISS 那句话该怎么理解
> 视频说「FAISS 是内存库，进程一挂全没」，这是**便于理解的简化**。准确说法：**FAISS 是库（library）不是服务（service）**，本身不提供持久化、高可用、分布式、权限控制与增量管理；它支持把索引落盘，但这些工程能力都要你自己封装。所以结论不变 —— **生产用带持久化的 Milvus / Pinecone / pgvector 等**，但别记成「FAISS 完全没有落盘能力」。

> [!note] 🧩 课外补充
> 归一化后的向量，**余弦相似度与点积等价**；欧式距离关心绝对长度，余弦只关心方向。选哪个要看 Embedding 模型的训练目标，不能随手换。

> [!tip] 💡 大白话
> **向量库是「按意思找东西」的仓库，不是按关键词查字典。余弦相似度就是看两支箭头指的方向像不像，不管箭头长短。**

---

## 六、在线四站：混合检索、Rerank、Prompt、生成

### 6.1 ⑤ 混合检索：两条路并行再融合

> 视频："靠**混合检索**：传统 **BM25** 看关键词，召回率高但不懂语义；向量检索懂语义，但容易被长得像却无关的段落骗。所以工程上一般两条路并行，再合并取中。"

```mermaid
flowchart TB
    Q["用户 Query"] --> B["BM25 / Sparse<br/>关键词精确命中"]
    Q --> V["向量 / Dense<br/>语义相似命中"]
    B --> C["各自取 Top-K"]
    V --> C
    C --> F["融合：RRF 倒数排名融合<br/>或加权融合"]
    F --> R["候选片段 20~50 条"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef out fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class Q q
    class B,V,C,F mid
    class R out
```

| 路 | 擅长 | 软肋 |
|---|---|---|
| **BM25 / 稀疏检索** | 产品型号、人名、专有名词、精确关键词 | 不懂同义词，「年假」找不到「带薪休假」 |
| **向量 / 稠密检索** | 语义相近、换说法 | 容易被「长得像但无关」的段落骗 |

> [!important] ⭐ 视频立场
> ==生产环境几乎一定要上 Hybrid Search==，**单路召回的天花板太低**。合并后才能让「精准」和「语义」都被照顾到。

> [!tip] 💡 大白话
> **一路按字面查（认型号），一路按意思查（认同义词），两路人马各报一批线索，再按名次合并成一份候选名单。**

### 6.2 ⑥ Rerank 精排：召回和精排是两道闸

> 视频："已经检索出候选了，为啥还要再排一遍？因为**双塔（Bi-Encoder）模型召回时只算了粗粒度相似度**，它不知道段落是不是真回答了你的问题。**Cross-Encoder** 把问题和候选段拼一起再过一遍模型，算精确分，慢但准。"

```mermaid
flowchart TB
    A["双路融合<br/>召回 20~50 条"] --> B["Bi-Encoder 粗排<br/>快，可预计算，精度有限"]
    B --> C["Cross-Encoder 精排<br/>Query + 片段一起编码，慢但准"]
    C --> D["⭐ 留 Top3~5 进 Prompt"]
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A,B,C mid
    class D key
```

| 视频给的两条量化避坑 | 口径 |
|---|---|
| **坑一：召回越多越好？错** | 召回过多 → 重排变慢 + 引入噪音；**召回 20~50，重排留 Top3~5** |
| **坑二：重排模型越大越好？错** | 模型大小与延迟正相关；**bge-reranker-base 多数场景够用**，别上来就 large |

> [!tip] 💡 大白话
> **粗排像用关键词快速翻出一摞可能相关的纸，精排像把每页纸贴着问题逐字读一遍再打分。前者要快，后者要准，所以只让精排读少量纸。**

### 6.3 ⑦ 拼 Prompt：把「不许编」写进系统指令

> 视频："候选资料、用户问题、输出格式要求，被打包成一个完整 Prompt 喂给 LLM。Prompt 怎么写很关键。"

| # | 避坑点 | 必须写进 Prompt 的内容 |
|---|---|---|
| 1 | ⭐ **明示 Context 边界** | ==「只参考下面资料回答，不要编」==；再加「**如果资料里没有，请回答不知道**」 |
| 2 | ⭐ **要求输出来源编号** | 让 LLM 输出引用编号，再**回填到原 chunk 上做高亮**，既提高可信度又方便溯源 |

> [!quote] 视频金句
> 「相当于让 AI 考开卷，**还得标页码**。」

> [!tip] 💡 大白话
> **不光把参考书递过去，还要在考卷上印一行「只准抄书、书上没有就写不知道、每句话标页码」，否则它照样会凭记忆补一句。**

### 6.4 ⑧ 生成与引用回填

```mermaid
flowchart LR
    C["Top3~5 片段<br/>带 chunk_id"] --> P["Prompt<br/>资料 + 问题 + 拒答规则"]
    P --> L["LLM 生成"]
    L --> A["答案 + 来源编号 [1][3]"]
    A --> H["前端回填原 chunk<br/>高亮 / 跳转 / 溯源"]
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef out fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class C,P,L mid
    class A,H out
```

> [!note] 🧩 课外补充：为什么「编号」比「自由文本引用」好
> 让模型输出 `chunk_id` 列表（如 `[doc_12#p3]`），由**程序**去原库取原文做高亮，比让模型自己复述出处可靠得多 —— 后者本身就可能编造页码。

> [!tip] 💡 大白话
> **模型只负责报编号，展不展示原文由程序说了算，这样连「标页码」这一步都不会被它编错。**

### 6.5 一段可跑的混合检索 + RRF 骨架

> [!info] 代码为讲解用骨架（非视频逐字代码）。`rrf` 仅用标准库，整段可直接跑；`bm25_index` / `vector_index` / `reranker` 由项目里的检索层提供。

```python
from collections import defaultdict

def rrf(rankings, k=60):
    """Reciprocal Rank Fusion: 按名次融合，不需要归一化分数。"""
    scores = defaultdict(float)
    for ranking in rankings:          # 每路是一个 chunk_id 的有序列表
        for rank, chunk_id in enumerate(ranking, start=1):
            scores[chunk_id] += 1.0 / (k + rank)
    return sorted(scores, key=lambda c: scores[c], reverse=True)

def hybrid_search(query, bm25_index, vector_index, reranker, recall=50, keep=5):
    dense = vector_index.search(query, top_k=recall)   # 语义路
    sparse = bm25_index.search(query, top_k=recall)    # 关键词路
    merged = rrf([dense, sparse])[:recall]             # 融合后宽召回
    return reranker.rank(query, merged)[:keep]         # Cross-Encoder 精排

if __name__ == "__main__":
    # 只验证融合：两路都靠前的 c1 / c3 会被顶到前面
    print(rrf([["c1", "c2", "c3"], ["c3", "c1", "c4"]]))
```

---

## 七、进阶一：HyDE 用假答案去检索

> 视频："直接用原问题检索时，『年假』和『福利』老是被搞混……试试 **HyDE（Hypothetical Document Embedding）**：先让 LLM 凭空想象一段**假答案**，再拿这段假答案去检索。"

```mermaid
flowchart TB
    subgraph A["❌ 直接拿短问句检索"]
        Q1["问句：年假几天？<br/>向量太稀薄"] --> V1["容易命中「福利」「请假」等邻居"]
    end
    subgraph B["✅ HyDE"]
        Q2["同一个短问句"] --> G["LLM 先写一段假答案<br/>（允许是编的）"]
        G --> V2["假答案长、密、像真文档<br/>更贴近文档分布"]
        V2 --> R["命中真正的年假条款"]
    end
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class Q1,V1 bad
    class Q2,G,V2,R ok
```

| 维度 | 说明 |
|---|---|
| 为什么有效 | 用户短问句在向量空间里**太稀薄**；假答案长、密、语气像文档，更接近真实文档的分布 |
| 代价 | ⚠️ **多一次 LLM 调用**，视频给的经验值是**延迟增加 30%~50%** |
| 什么时候用 | ==只在问题太短、或检索质量差时才走 HyDE，别每条都跑== |
| 注意 | 假答案**只用于检索**，绝不进最终 Prompt 当资料，否则等于把幻觉喂回去 |

> [!tip] 💡 大白话
> **拿着「一句话问题」去书堆里比对不好找，先让模型把「答案大概长什么样」写一段，再拿这段去比对，书一下子就对上了——但这段只是搜索词，不能当答案抄。**

```python
def hyde_search(query, llm, vector_index, top_k=5):
    hypothetical = llm.invoke(
        f"请写一段关于「{query}」的简短说明文字，用于文档检索："
    ).content                                   # 只当检索向量用
    return vector_index.search(hypothetical, top_k=top_k)
```

---

## 八、进阶二：多跳问题与两种拆解

> 视频："如果用户问『竞争对手 A 的产品定价是多少』，答案分散在好几段文档里，单跳检索能搞定吗？搞不定。这就是**多跳问题**：第一跳查竞争对手、抽出公司名，第二跳以公司名查定价。"

```mermaid
flowchart TB
    Q["问题：竞争对手 A 的定价？"] --> H1["第一跳：查『竞争对手』文档"]
    H1 --> E["抽出实体：公司名 A"]
    subgraph S1["思路一：链式（串行）"]
        E --> H2["第二跳：以公司名查『定价』"] --> ANS["合并两跳证据作答"]
    end
    subgraph S2["思路二：并行（拆子问题）"]
        E --> P1["子问题 1：A 是谁"] 
        E --> P2["子问题 2：A 的定价"]
        P1 --> MERGE["一起查完再合并"]
        P2 --> MERGE
    end
    MERGE --> ANS
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class Q,H1,E q
    class H2,ANS,P1,P2,MERGE key
```

| 思路 | 做法 | 适合 |
|---|---|---|
| **链式** | 上一跳的结果驱动下一跳的 Query | 后一跳依赖前一跳才能确定（必须先知道公司名） |
| **并行** | 把问题拆成子问题一起查，再合并 | 子问题彼此独立，可压缩延迟 |

> [!warning] ⭐ 视频强调的代价
> ==多跳会把幻觉放大：任何一跳错了，下一跳全错==。生产里必须做**中间结果校验**或**限制最大跳数（一般 ≤3）**。视频提到 LangGraph 里的多跳 Agent 用的就是这两招。

> [!tip] 💡 大白话
> **要回答「对手公司卖多少钱」，得先查出对手叫啥，再拿名字查价格。两趟活儿，第一趟查错了第二趟就全跑偏，所以中间要核对、还要规定最多跑三趟。**

---

## 九、验收：RAGAS 三指标与四种病

> 视频："RAG 跑起来了，但效果怎么评估？业界最常用 **RAGAS 三件套**：**Context Precision**（检索准不准）、**Context Recall**（该有的有没有）、**Faithfulness**（答案忠不忠于上下文），**三个都上 0.8 才算可用**。"

| 指标 | 中文 | 看哪一层 | 低分意味着什么 |
|---|---|---|---|
| **Context Precision** | 上下文精确率 | 检索 | 召回了一堆无关片段，噪音多 |
| **Context Recall** | 上下文召回率 | 检索 | 该找的资料没找全 |
| **Faithfulness** | 忠实度 | 生成 | 答案里有声明**没有文档支撑**（脑补） |

> [!warning] 口径说明
> 「三项 ≥0.8 才算可用」是**视频给的经验门槛**，不是通用标准；业务场景、评测集难度都会改变阈值。另：RAGAS 常见指标还有 `answer relevancy` / `answer correctness`，视频只取了三件，别误以为只有三个。

### 四种病与对症下药

```mermaid
flowchart TB
    S["分数不行"] --> D1["① 召回率低<br/>该找的没找到"]
    S --> D2["② 召回了但答错<br/>资料没被遵守"]
    S --> D3["③ 答案胡编<br/>faithfulness 低"]
    S --> D4["④ 答非所问<br/>Query 没理解透"]
    D1 --> F1["调 chunk_size / 换 Embedding"]
    D2 --> F2["Prompt 强调「只用资料」"]
    D3 --> F3["加 faithfulness 检测 / 换更强 LLM"]
    D4 --> F4["加 Query 改写 / HyDE"]
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class S,D1,D2,D3,D4 bad
    class F1,F2,F3,F4 ok
```

| # | 症状 | 病根 | 药方 |
|---|---|---|---|
| 1 | **召回率低** | 切分 / 向量化不对 | 调 `chunk_size` 或换 Embedding 模型（**注意整库重建**） |
| 2 | **召回了但答错** | Prompt 没约束 | 系统指令强调「只用资料」+ 无据拒答 |
| 3 | **答案胡编** | 生成层失控 | 加 faithfulness 检测，或换更强 LLM |
| 4 | **答非所问** | Query 没被理解 | 加 Query 改写或 HyDE |

> [!important] ⭐ 别只盯着答案像不像
> ==一定要分指标看，不然你调半天不知道在调啥==。检索层的病用检索层的药，生成层的病用生成层的药。

> [!tip] 💡 大白话
> **考试没考好要分清楚：是书没翻到（召回）、翻到了没照着抄（Prompt）、自己添油加醋（忠实度），还是压根理解错了题目（Query）。四种病四种药。**

```python
# 示意：rag_pipeline / evaluate 由项目实现或包一层 ragas / deepeval
# 评测集：问题 + 标准出处，固定下来才能做回归
eval_set = [
    {"question": "年假几天？", "ground_truth": "15 天",
     "expected_source": "员工手册_v3.pdf#p7"},
]
# ragas / deepeval 等框架按上表三指标打分，接入 CI 做门禁
for case in eval_set:
    result = rag_pipeline(case["question"])
    score = evaluate(result, case)   # precision / recall / faithfulness
    assert min(score.values()) >= 0.8, f"未过基线: {score}"
```

---

## 十、七条避坑清单 + 隐藏第八坑

> [!abstract] ⭐ 视频原文「记住这七条」，全是血泪教训
> 1. **别全量入库**：建库先清洗、去重、过滤无意义内容。
> 2. **Chunk 别乱切**：按语义切，别固定长度一刀切。
> 3. **Embedding 模型一旦切换，整库重建**。
> 4. **生产别单路检索，上混合**。
> 5. **Rerank 别省**：召回和精排是两道闸。
> 6. **Prompt 一定要写「无据可依就拒答」**。
> 7. **敏感文档做权限隔离**：别让普通用户搜到机密。

| # | 坑 | 不做的后果 | 对应章节 |
|---|---|---|---|
| 1 | 全量入库、不清洗 | 噪声 chunk 挤占 Top-K | [[#5.1 ① 文档加载 Loader：格式翻译机|§5.1]] |
| 2 | 乱切 Chunk | 条款被劈断，只召回半句 | [[#5.2 ② Chunk 切分：最容易被低估的一站|§5.2]] |
| 3 | 换 Embedding 不重建 | 距离算错，检索全乱 | [[#5.3 ③ Embedding：文字怎么飞进高维空间|§5.3]] |
| 4 | 单路检索 | 专名 / 歧义必翻车 | [[#6.1 ⑤ 混合检索：两条路并行再融合|§6.1]] |
| 5 | 省掉 Rerank | 候选噪声直接进 Prompt | [[#6.2 ⑥ Rerank 精排：召回和精排是两道闸|§6.2]] |
| 6 | Prompt 不写拒答 | 资料没覆盖时照样编 | [[#6.3 ⑦ 拼 Prompt：把「不许编」写进系统指令|§6.3]] |
| 7 | 不做权限隔离 | ⚠️ **普通用户搜到机密文档** | 见下方补充 |

> [!danger] 隐藏第八坑：上线后没观测
> 视频最后一个坑：==RAG 不是上线即结束==。必须**埋点监控答案质量、检索命中率、定期回归测试**，否则质量会**温水煮青蛙式**往下掉。

> [!note] 🧩 课外补充：权限隔离该做在哪
> 应在**检索阶段**按用户身份过滤 `metadata`（部门 / 密级 / 租户），而不是等生成完再遮答案 —— 后者 LLM 已经看到了机密，日志、缓存、trace 里都可能留痕。结合上一篇的 LangSmith/langfuse 观测，还要注意 trace 里不要把敏感原文直接上报。

> [!tip] 💡 大白话
> **七条是「建库别偷懒、检索别只走一路、答题别让它瞎编、机密别让谁都能翻」；第八条是「上线不是终点，得持续量体温」。**

---

## 十一、与姊妹篇的分工：别重复学

> [!info] 本节是整理时的**导航提示**，非视频内容

| 维度 | [[AI胡说八道？RAG全链路深度拆解（详细整理版）]]（08-09） | **本篇**（08-17） |
|---|---|---|
| 回答的问题 | 是什么 / 为什么 / 组件怎么拼 | **调多少 / 踩什么坑 / 怎么验收** |
| 核心结构 | 全链路全景 + 技术选型地图 + 形态详解 | **八步逐站 + 参数表 + 七条避坑 + 三指标** |
| 指标口径 | faithfulness / relevancy / precision / recall 分层 | 视频版**三件套 ≥0.8** 与**四种病对症下药** |
| 独有内容 | HNSW / ANN、Self-RAG reflection tokens、CRAG、DeepEval CI | **具体参数区间、HyDE 延迟代价、多跳 ≤3、权限隔离、上线观测** |
| 建议读法 | 先读它建立全貌 | 再读本篇当**上线前 checklist** |

> [!tip] 💡 大白话
> **上一篇是「地图」，这一篇是「路书 + 保养手册」；两张都留着，别把同一段原理抄两遍。**

---

## 十二、形态演进：什么时候才升级

> 视频："基础 RAG 解决**能不能查得到**；GraphRAG 解决**实体关系能不能用**；Agentic RAG 解决**能不能自己决定查不查、查几遍**；Self-RAG 解决**能不能自己判断答案靠不靠谱**。每一个新方向都是一个新维度。"

```mermaid
flowchart LR
    A["Naive RAG<br/>查得到"] --> B["+ 混合检索 / Rerank<br/>查得准"]
    B --> C["GraphRAG<br/>实体关系、多跳"]
    B --> D["Agentic RAG<br/>自主决定查几次"]
    B --> E["Self-RAG<br/>自检答案靠不靠谱"]
    G["⭐ 前提：三指标都 ≥0.8<br/>先打地基，别急着追新"] -.->|"入门条件"| C
    G -.-> D
    G -.-> E
    classDef base fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef adv fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A,B base
    class C,D,E adv
    class G key
```

> [!quote] 视频给的下一步
> 「先去 **LlamaIndex 或 LangChain** 跑通一个最小 RAG，**实操代码胜过读十篇论文**；然后记得所有高级玩法都建立在基础 RAG 三指标都 0.8 以上这个地基上，**别急着追新，先把地基打牢**。」

> [!tip] 💡 大白话
> **先保证「找得到、找得准、不瞎编」，再谈图谱、智能体、自我反思。地基没打牢就盖高楼，塌得更快。**

---

## 十三、落地对照：和当前项目的关系

> [!info] 本节是根据你的项目现状做的**延伸对照，非视频内容**

| 视频知识点 | 当前项目状态 | 可对照检查 |
|---|---|---|
| Loader 保留 metadata | 已支持 md/pdf/txt/doc/docx/xlsx/csv，单文件 20MB | ⭐ **xlsx/csv 表格结构、PDF 页码、`source`/版本/密级是否落进 metadata** |
| 别全量入库 | 待确认清洗环节 | 去重、页眉页脚、无意义内容过滤是否做了 |
| `chunk_size` / `overlap` | 待确认切分策略 | 是否在 200~800 / 10~20% 区间；是否按标题层级而非固定长度 |
| Embedding 换模型整库重建 | 已从 OpenAI 迁移到 **DashScope** | ⭐ **旧向量是否已全量重建**；建库/查询是否锁定同一模型与维度 |
| 生产向量库 | 规划接入 **Milvus（192.168.0.106）** | 持久化、collection 版本、metadata 过滤、混合检索能力 |
| 混合检索 + RRF | 尚未体现 | ⭐ 当前若只做向量检索，产品型号 / 专名类问题大概率翻车 |
| Rerank | 尚未体现 | 先粗排 20~50、`bge-reranker-base` 精排 Top3~5 |
| Prompt 拒答 + 引用编号 | 尚未体现 | `SseEmitter` 流式返回时也要能带 `chunk_id`，前端做高亮 |
| 权限隔离 | 尚未体现 | ⭐ 按用户/部门在**检索前**过滤 metadata，别让机密进上下文与 trace |
| 评估与观测 | 尚未体现 | 攒「问题 + 标准出处」评测集跑 RAGAS 基线；LangSmith trace 做线上观测 |
| HyDE / 多跳 | 暂不需要 | 仅短问句检索差时按需开；多跳务必限制 ≤3 且校验中间结果 |

> [!tip] 💡 大白话
> **你现在「能上传、能解析、能向量化」已走完离线前半段；最划算的下一步不是换模型或上 Agent，而是补 metadata、混合召回、重排、引用、评测这五件事——正好是这篇视频的七条坑。**

---

## 十四、面试 / 复盘速查

| 追问 | 答题要点 |
|---|---|
| **LLM 为什么在公司场景会胡说** | 三块缺陷：会编（尤其数字）、知识截止、**没见过私有文档/数据库**；不是笨，是缺料 |
| **RAG 两段为什么要解耦** | 离线建库慢不影响在线延迟；在线只读预先建好的索引 |
| **八步是哪八步** | 加载 / 切分 / Embedding / 入库 / 混合检索 / Rerank / 拼 Prompt / 生成带引用 |
| **chunk_size 怎么定** | 经验 200~800、overlap 10~20%；**按语义/标题切优于固定长度**，用评测集调 |
| **为什么不能切太细** | 完整条款被劈成两块，只召回半句话 |
| **换 Embedding 模型要注意什么** | 维度与向量空间都变了，**必须整库重建**，不能新旧混用 |
| **余弦 / 欧式 / 点积怎么选** | 看模型训练目标；归一化后余弦与点积等价 |
| **为什么必须混合检索** | BM25 抓专名、向量抓语义，单路天花板低；两路 Top-K 后用 **RRF 按名次融合**（免归一化） |
| **为什么召回后还要 Rerank** | Bi-Encoder 只算粗粒度相似度；**Cross-Encoder 把 Query+片段一起编码**，准但慢 → 宽召回 20~50、精排 Top3~5 |
| **重排模型怎么选** | 大小与延迟正相关，`bge-reranker-base` 多数场景够，别上 large |
| **Prompt 两处关键约束** | ① 只用资料、无据答「不知道」② 输出来源编号，程序回填原文高亮 |
| **HyDE 为什么有效、什么时候别用** | 短问句向量稀薄，假答案更贴近文档分布；**多一次 LLM 调用、延迟 +30~50%**，只在短问句/检索差时开，且假答案绝不进 Prompt |
| **多跳怎么实现、风险** | 链式（上跳驱动下跳）/ 并行（拆子问题）；**一跳错全错 → 中间校验 + 最大跳数 ≤3** |
| **评估三指标** | Context Precision（找得准）/ Context Recall（找得全）/ Faithfulness（有出处），视频门槛 ≥0.8（经验值） |
| **四种病怎么对症** | 召回低→调 chunk/换 embedding；答错→Prompt 约束；胡编→faithfulness/换模型；答非所问→Query 改写/HyDE |
| **七条避坑 + 隐藏坑** | 清洗 / 语义切 / 换模重建 / 混合 / Rerank / 拒答 / 权限隔离；**第八是上线观测** |
| **什么时候上 GraphRAG / Agentic / Self-RAG** | 先证明基础三指标达标，再按「实体关系 / 自主多轮 / 自检」分别选 |

---

## 附录 A：语音转写（ASR）勘误对照

> [!warning] 阅读 [[大模型总幻觉？RAG 一次讲透]] 原始字幕时务必对照此表
> 本稿 ASR 错误密度比姊妹篇更高，⭐ 标记的几条**不改会直接理解错技术含义**。标注「推测」的条目按上下文与发音还原，无法 100% 确认。

| 原稿（错） | 正确 | 出现位置 |
|---|---|---|
| **这破 AA / 经典的 LOLM 幻觉 / LOLM 看似博学** | ⭐ **AI / LLM**（`LOLM` 全文多处） | 00:00～00:24、05:42、06:09 |
| **RC / rap / ride / RNG / rap3 / RAG 一次讲透** | ⭐ **RAG**（同一词被转写成六种样子） | 00:47、01:17、01:24、09:28、09:44、10:11 |
| **你把 red 想象成** | **RAG** 想象成 | 00:58 |
| **RAG 的完整八部** | 完整**八步** | 01:56 |
| **羽翼被切碎 / 精准和羽翼 / 羽翼相近** | ⭐ **语义**（本稿最高频错译，与姊妹篇同源） | 03:09、05:19 等 |
| **chunk 下划线 size / 调 chunk 下划线 size** | ⭐ `chunk_size`（下划线是 ASR 对 snake_case 的口语化） | 03:04、08:32 |
| **每块多少次 / 重叠多少次** | 每块多少**字 / token** | 03:04～03:06 |
| **一般 200~800 时** | 一般 **200~800**（经验区间） | 03:13 |
| **真正的高手是爱与一切** | **按语义切**（结合后文 splitter 推测） | 03:29～03:31 |
| **markdown header / Sentence SPLITTER** | `MarkdownHeaderTextSplitter` / 句子级 splitter | 03:31～03:33 |
| **OpenAI 的 text embedding 3 / 3b g e m3** | ⭐ `text-embedding-3-*` / **bge-m3** | 04:00～04:04 |
| **关键 B 坑 / B 坑 1 / B 坑 2 / 避坑** | ⭐ **避坑点**（「B 坑」是「避坑」的音译，全文多处） | 04:06、06:16、06:25、07:57、08:02 |
| **会用会直接算错距离** | **混用**会直接算错距离 | 04:09 |
| **Fais / milbas / Pankong / Vivid** | ⭐ **FAISS / Milvus / Pinecone / Weaviate**（后两个按常见选型列表推测） | 04:20～04:23 |
| **上 MAVERS 或潘孔** | 上 **Milvus** 或 **Pinecone**（推测） | 04:46 |
| **欧式距离或点击** | 欧式距离或**点积** | 04:32 |
| **别用 FS 直接抗生产** | 别用 **FAISS** 直接**扛**生产 | 04:40 |
| **双塔像梁模型 / 粗力度相似度** | **双塔（Bi-Encoder）模型** / **粗粒度**相似度 | 05:31～05:35 |
| **CROSSENCODER / 再过一遍 LOLM 算精确分** | **Cross-Encoder** / 再过一遍**模型**算精确分 | 05:38～05:42 |
| **BGE RRIANK BASE / 别上来就上 large** | ⭐ **bge-reranker-base** / 别上 large | 05:59～06:02 |
| **召回 20~50，重排流 top3 到五** | 召回 **20~50**，重排**留 Top3~5** | 05:53～05:57 |
| **打包成一个完整 prompt 位给 LOLM** | 打包成完整 Prompt **喂给 LLM** | 06:05～06:09 |
| **不要编 / 请回答不知道** | 不要**编造** / 请回答**「不知道」** | 06:20、06:24 |
| **回填到原唱 K 上做高亮** | ⭐ 回填到**原 chunk** 上做高亮 | 06:26 |
| **high hypothetical document embedding / 走害的** | ⭐ **HyDE**（Hypothetical Document Embeddings） | 06:48、07:20 |
| **年假和福利甲老是被搞混** | 年假和**福利**老是被搞混（「甲」为语气词） | 06:42 |
| **延迟增加 30% 到 50%** | ✅ 正确（视频经验值） | 07:14 |
| **以公司名茶定价** | 以公司名**查**定价 | 07:37 |
| **line graph 里的多跳 agent** | ⭐ **LangGraph** 里的多跳 Agent | 07:52 |
| **ROGINS 3 件套 / Facefulness** | ⭐ **RAGAS 三件套** / **Faithfulness** | 08:14～08:20 |
| **答案中部终于上下文** | 答案**忠实于**上下文 | 08:21 |
| **召回了但答错 prompt 没强调只用资料** | ✅ 语义正确，仅断句乱 | 08:35 |
| **答案湖边上 faithfulness 检测** | 答案**胡编** → 加 faithfulness 检测 | 08:39 |
| **加 query 改写或 head 避坑** | 加 Query 改写或 **HyDE** | 08:45 |
| **别全量入项 / 粮库先清洗** | ⭐ 别全量**入库** / **建库**先清洗 | 08:58～09:00 |
| **RERANK 别省，召回和京台是两道闸** | Rerank 别省，召回和**精排**是两道闸 | 09:11 |
| **无据可拒答** | **无据可依时拒答** | 09:16 |
| **买点监控** | ⭐ **埋点监控** | 09:32 |
| **基础 rag…graph，RNG 解决实体关系** | 基础 RAG…；**GraphRAG** 解决实体关系 | 09:44～09:47 |
| **agent tic RNG / self rag** | ⭐ **Agentic RAG** / **Self-RAG** | 09:49、09:53 |
| **law index 或 LUNCHAIN** | ⭐ **LlamaIndex** 或 **LangChain** | 10:03 |
| **实行代码胜过读十篇论文** | **实操代码**胜过读十篇论文 | 10:06 |
| **别急着追星** | 别急着**追新** | 10:14 |
| **工程师 rag 的精彩才刚刚开始** | 工程师**，RAG** 的精彩才刚刚开始（断句） | 10:22 |

---

## 附录 B：参数速查表（本篇核心）

> [!abstract] 视频里所有可量化口径集中在这里，均为**经验值**，需用评测集在自己的数据上复调

| 参数 / 门槛 | 视频值 | 所属环节 | 备注 |
|---|---|---|---|
| `chunk_size` | **200~800** | 切分 | 太小语义碎、太大噪音多 |
| `overlap` | **10%~20%** | 切分 | 防止边界断裂 |
| 混合检索召回量 | **20~50** | 召回 | 过多 → 重排慢 + 噪音 |
| Rerank 保留量 | **Top3~5** | 精排 | 进 Prompt 的最终片段数 |
| 重排模型 | **bge-reranker-base** | 精排 | 别上来就 large |
| HyDE 额外延迟 | **+30%~50%** | 检索增强 | 多一次 LLM 调用，按需开 |
| 多跳最大跳数 | **≤3** | 多跳 | 且要做中间结果校验 |
| RAGAS 三指标门槛 | **≥0.8** | 验收 | 视频经验值，非通用标准 |
| 单文件上限（本项目） | **20MB** | 加载 | 项目现状，非视频内容 |

---

## 附录 C：30 秒速查

> [!abstract] 记住这 12 句
> 1. LLM 三缺陷：**会编、有截止日、没见过私有数据** → 不是笨，是缺料。
> 2. RAG = **检索 + 生成**，只翻公司资料的开卷考试，**不改模型权重**。
> 3. **离线建库 / 在线问答两段解耦**，建库慢不影响问答速度。
> 4. 八步：**加载 → 切分 → Embedding → 入库 → 混合检索 → Rerank → Prompt → 生成**。
> 5. `chunk_size` **200~800**、`overlap` **10~20%**；==按语义切，别无脑固定长度==。
> 6. **换 Embedding 必须整库重建**；余弦/欧式/点积看模型训练目标。
> 7. **生产必上 BM25 + 向量混合召回**，用 **RRF 按名次融合**。
> 8. **召回 20~50 → Cross-Encoder 精排 Top3~5**，召回与精排是两道闸。
> 9. Prompt 必须写 **只用资料 / 无据拒答 / 输出来源编号**，程序回填原文高亮。
> 10. **HyDE** 拿假答案去检索（+30~50% 延迟，按需开）；**多跳**链式或并行，≤3 跳且校验中间结果。
> 11. 验收看 **Context Precision / Recall / Faithfulness**（视频门槛 ≥0.8），四种病分别对症下药。
> 12. ⭐ **七条避坑 + 第八坑「上线观测」**；地基三指标达标前，别急着追 GraphRAG / Agentic RAG。

> [!tip] 三个最容易被追问到底的点
> ① **为什么切太细反而更差**（完整条款被劈断 → 只召回半句）
> ② **为什么召回后还要重排**（Bi-Encoder 粗粒度 vs Cross-Encoder 精打分的速度/精度取舍）
> ③ **HyDE 的假答案为什么不会把幻觉带进结果**（只当检索向量，绝不进最终 Prompt）

---

## 附录 D：术语中英对照

| 中文 | 英文 / 缩写 | 一句话 |
|---|---|---|
| 检索增强生成 | RAG / Retrieval-Augmented Generation | 先检索再生成 |
| 离线索引 / 在线问答 | Indexing / Query | 提前建库 vs 用户触发 |
| 文档加载器 | Loader / Document | 杂格式统一成内容 + metadata |
| 分块 / 重叠 | Chunk / `chunk_size` / `overlap` | 剪成资料卡，边缘留一点重复 |
| 向量化 | Embedding | 文本 → 语义坐标 |
| 关键词检索 | BM25 / Sparse Retrieval | 按字面精确命中 |
| 稠密检索 | Dense Retrieval | 按语义相似度命中 |
| 混合检索 | Hybrid Search | 两路并行再融合 |
| 倒数排名融合 | RRF / Reciprocal Rank Fusion | 按名次合并，免归一化 |
| 双塔 / 交叉编码器 | Bi-Encoder / Cross-Encoder | 快而粗 / 慢而准 |
| 重排序 | Rerank | 少量候选精挑 |
| 假设文档嵌入 | HyDE | 先编一段假答案再去检索 |
| 多跳检索 | Multi-hop Retrieval | 上一跳结果驱动下一跳 |
| 上下文精确率 / 召回率 | Context Precision / Recall | 找得准 / 找得全 |
| 忠实度 | Faithfulness | 声明能被资料支撑的比例 |
| 评估框架 | RAGAS | 三件套打分离线评测 |
| 权限隔离 | ACL / metadata filtering | 在检索前按身份过滤 |

---

> 相关：[[AI胡说八道？RAG全链路深度拆解（详细整理版）]] · [[第 39 章｜RAG 原理-obisidian]] · [[第 41 章｜Chunk 文档切分-obisidian]] · [[第 42 章｜Embedding 与 Vector Database-obisidian]] · [[第 43 章｜高级 Retrieval-obisidian]] · [[第 44 章｜RAG Evaluation-obisidian]] · [[RAG总结-obisidian]]
> 原始字幕稿：[[大模型总幻觉？RAG 一次讲透]]（**未改动**）
