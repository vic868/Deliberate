---
title: "第 01-12 章｜Python 手写能力诊断与 3 周提速计划"
chapter: "01-12"
type: obsidian-note
created: 2026-11-23
status: 整理完成
tags:
  - course/llm-agent
  - python
  - fastapi
  - java-to-python
  - 学习诊断
---

# 第 01-12 章｜Python 手写能力诊断与 3 周提速计划

> [!abstract] 一句话结论
> **是的，你写少了——但更准确地说：你「抄」了几千行，却几乎没有「独立产出」过一次。**
> 课程把「读 → 抄 → 跑 → 看懂」喂得很满，把「从需求到代码」这一步整个跳过了；而你的 Java 经验又让你「读得懂」变得太容易，反而掩盖了这个缺口。

> [!note] 大白话
> 看懂代码用的是「认脸」的能力，写代码用的是「画脸」的能力。==认得出一百张脸，不代表你能凭空画一张==。你现在缺的不是知识，是「手上的自动化」。

> [!info] 取证范围
> `01-第01-12章 Python与FastAPI基础` 目录下 17 篇**原版讲义**（另有成对 `-obisidian.md` 排版版，内容一致，未重复引用），约 4.6 万行。
> 统计口径：1007 个 Python 代码块、192 个 `class` 定义、456 个 `def` 定义、约 57 个课后任务。
> 数据全部来自讲义原文；**诊断推断与训练方案是给你的建议，不是课程原文**，文中已分开标注。

> [!info] 导航
> - [[第 01 章：为什么 Python 是 AI Agent 开发的核心语言-obisidian|第 01 章｜语言定位]]
> - [[第 03 章｜Python AI 开发快速入门-obisidian|第 03 章｜语法入门]] · [[第 04 章｜Python 类型系统与 Pydantic 深入-obisidian|第 04 章｜类型与 Pydantic]]
> - [[第 05 章｜Python 异步编程 async ｜ await-obisidian|第 05 章｜异步]] · [[第 06 章｜FastAPI 快速入门-obisidian|第 06 章｜FastAPI]] · [[第 07 章｜Pydantic 请求参数与响应模型-obisidian|第 07 章｜请求响应模型]]
> - [[第 08 章｜FastAPI Router 与项目工程化-obisidian|第 08 章｜工程化]] · [[第 09 章｜FastAPI Dependency Injection 依赖注入-obisidian|第 09 章｜依赖注入]] · [[第 10 章｜Middleware、异常处理与日志-obisidian|第 10 章｜中间件与日志]]
> - [[第 11 章｜PostgreSQL + SQLAlchemy 数据库开发-obisidian|第 11 章｜数据库]] · [[第 12 章｜Redis 在 AI 应用中的使用-obisidian|第 12 章｜Redis]]
> - 关联：[[第 20-28 章｜LangChain API 名词速查手册|LangChain API 名词速查手册]]

## 本篇导航

- [[#一、先澄清｜这里其实没有「LangChain 语法」]]
- [[#二、诊断｜你的问题到底在哪]]
- [[#三、为什么 Java 老兵偏偏「看得懂、写不出」]]
- [[#四、快速提高｜3 周提速方案]]
- [[#五、把课程的「参考答案」改造成练习题]]
- [[#六、Java 思维写 Python 的常见坑]]
- [[#七、附录｜取证数据明细]]

---

# 一、先澄清｜这里其实没有「LangChain 语法」

> [!note] 大白话
> 你以为自己看懂的是 LangChain，其实看懂的是「框架式 Python」——而它恰好就是 LangChain 的前置语法，所以这个感觉是对的。

我检索了这个目录里 `LangChain / langchain / LCEL / Runnable / MessagesPlaceholder` 的出现情况：**全目录仅 46 次，其中 26 次集中在第 01 章，作为「要学的生态名词」被提及**（例如「现在 Python 主要学习 pip/uv、FastAPI、Pydantic、LangChain、LangGraph」），并不是语法讲解。第 03–12 章几乎不出现。

你实际读懂的是这一类写法：

```python
@app.post("/chat", response_model=ChatResponse)          # 装饰器
async def chat(request: ChatRequest) -> ChatResponse:    # 类型注解 + async
    ...

class ChatRequest(BaseModel):                            # 类继承 + 类属性
    message: str = Field(..., min_length=1)               # 声明式校验

@field_validator("model")                                # 装饰器叠加
@classmethod
def validate_model(cls, value: str) -> str: ...
```

这套「**装饰器 + 类型注解 + 声明式模型 + async**」的组合，正是 [[第 20-28 章｜LangChain API 名词速查手册|LangChain 章节]] 里 `@tool`、`ChatPromptTemplate`、`create_agent`、`with_structured_output` 的同一套表达习惯。

> [!important] 这个澄清带来的好消息
> ==你卡的是 Python 的「表达层」，不是 AI 框架层==。框架概念、分层、DI、流式、工具调用，你用多年 Java 经验就能迁移；真正卡住的只是「把想法写成 Python 代码」这一瞬间。这是最好补的一环。

---

# 二、诊断｜你的问题到底在哪

## 2.1 直接回答「是不是写少了」

**是。但要看清「少」的是哪一种。**

| 维度 | 数据（全 17 篇原版讲义） | 你实际做的动作 |
| --- | --- | --- |
| 输入侧（读 / 抄） | 1007 个 Python 代码块、192 个类、456 个函数定义 | 看、复制、运行、核对输出 |
| 正文教学模板 | 「创建文件 → ==写入完整源码== → 运行 → 看输出 → 讲解」四段式 | 03/04 章约 **104 处**照抄式指令 |
| 课后任务 | 约 **57 个**（01/02 章 0 个，03–12 章每章 5–6 个） | 看「要求」→ 紧接看「参考答案」 |
| 附完整参考答案 | 前 7 章：25 题中约 23 题；08–12 章：30 题中 21 题附答案/提示，其中 12 题给完整可运行源码 | 答案就在题目下方 **2–4 行** |
| ==不带答案、需独立产出的题== | ==**0 个**== | — |
| 过渡练习（填空 / 改错 / 仿写 / 给签名补函数体 / 先写再对答案） | ==**0 个**==（全目录 Grep 无命中） | — |
| 画图题 | 08–12 章每章第 5 题，共 6 题，**链路答案直接画出** | 看答案 |
| 「常见错误」小节 | 35+ 个，但全是「导入 / 配置 / 注册 / 忘记 await / 循环依赖」这类**跑起来**的坑 | 没有一条是「自己写类」会踩的坑（缩进、`self`、`__init__` 签名、继承、`super()`） |

> [!important] 结论
> 你不是「敲得少」——你可能已经抄了几千行。你缺的是 ==**从零生成一次**==。
> **抄 1000 行 ≠ 写 1 行**：抄的时候，每一个决定（函数叫什么、参数几个、要不要 `self`、注解写什么、装饰器怎么叠）都由讲义替你做完了；写的时候，这些决定全要你自己做。你没练过「做决定」。

## 2.2 四层原因，从主到次

| # | 原因 | 证据 | 大白话 |
| --- | --- | --- | --- |
| 1 | **训练结构缺环：只练了识别，没练生成** | 0 个无答案独立产出、0 个过渡练习；第 05 章 5 道参考答案与正文示例近乎逐行重复 | 你一直在做「选择题」，考试考的是「填空题」 |
| 2 | **Java 经验造成「假懂」** | 课程 01 章明确说「Python 语法不是门槛，只是换写法」；映射表给得很足（见 [[#3.1 识别 ≠ 生成]]） | 靠概念脑补就能读懂，于是「懂了」的错觉来得太早 |
| 3 | **「怎么写一个方法/类」的决策过程没被教** | 课程讲了语法条目，但没讲函数签名怎么定、`self` 从哪来、类属性 vs 实例属性、装饰器为何叠加（见 [[#3.3 课程用到但没讲的语法盲区]]） | 给了你成品零件表，没教你组装顺序 |
| 4 | **第 08 章起「难度上台阶、训练量不上台阶」** | 08 章突然出现类继承、`super()`、泛型、DI/`yield` 依赖、ORM 声明式基类、异步上下文、应用工厂；但学员动作仍是「录入完整源码」 | 车突然换挡，你的练习强度还挂在一挡 |

> [!warning] 最容易误判的一点
> 别把「写不出」归因为「Python 还不熟，再看一遍语法」。==再看一遍只会让你更「看得懂」，不会让你更「写得出」==。这是两种不同的记忆通道。

## 2.3 这些不是你的问题（别补错方向）

| 你已经具备 | 证据 / 说明 |
| --- | --- |
| 工程分层（Controller / Service / Repository） | 第 08 章对照表里 Spring Boot 与 FastAPI 是一一对应的 |
| 依赖注入、AOP、全局异常处理的**概念** | 第 09 章明确写了 `Depends` ≈ Spring IoC、`@Autowired` ≈ 函数参数 `Depends` |
| DTO / 校验 / ORM / 迁移 / 缓存 | `Pydantic BaseModel` ≈ DTO + Bean Validation；SQLAlchemy ≈ ORM；Alembic ≈ 迁移 |
| HTTP、异步 IO、并发、错误处理 | 多年 Java 后端经验直接可迁移 |
| 架构判断、代码组织、可维护性 | 这是你相对初学者的最大优势 |

> [!tip] 定位
> ==你不缺「程序员能力」，只缺「Python 的书写自动化」==。所以提速方案不该是「重学 Python」，而是「把已有能力换一条输出通道」。

## 2.4 自测｜10 个信号，看你卡在哪一层

> [!question] 不查任何资料，凭空写；写不出来就打勾
> 1. ☐ 写一个带类型注解、默认值、返回类型的函数签名
> 2. ☐ 写一个类，`__init__` 里存两个实例属性，再写一个实例方法
> 3. ☐ 说清 `self` 是谁传的、调用时为什么不用传
> 4. ☐ 写一个继承 `BaseModel` 的请求模型，含 `Field(..., min_length=1)` 和 `default_factory=list`
> 5. ☐ 写 `@field_validator` + `@classmethod` 双层装饰器，并说清为什么是 `cls, value`
> 6. ☐ 写 `async def` + `await asyncio.gather(...)`，并说清 `asyncio.run` 该在哪调用
> 7. ☐ 写一个带 `@router.post(..., response_model=...)` 的路由函数，`Depends` 注入一个依赖
> 8. ☐ 写一个 `yield` 依赖，用 `async with` 管理资源并在 `finally` 释放
> 9. ☐ 不查资料说出 `str | None` 与 `= None` 的区别、`Optional` 为何「必传但可为 None」
> 10. ☐ 30 分钟内从零写出一个能跑通的接口：schema + router + service + 异常 + 统一响应

| 打勾情况 | 卡点 | 优先练 |
| --- | --- | --- |
| 1–3 勾 | **函数 / 类语法自动化** | [[#4.3 最小可写单元｜12 项闭卷清单]] 前 5 项 |
| 4–6 勾 | **声明式模型的书写套路** | 第 04 章闭卷复现 + 最小单元 6–9 |
| 7–9 勾 | **框架装配（装饰器 / DI / 异步）** | 第 06、09 章闭卷复现 |
| 10 勾不出来 | **从需求到代码的整链路生成** | [[#4.5 过关测试]] |
| 全都能写但慢 / 心虚 | 只是熟练度不够 | 直接进 [[#4.4 3 周计划表]] 第 2 周，加量 |

## 2.5 断点在哪

```mermaid
flowchart LR
    A[读讲义] --> B[复制完整源码] --> C[运行成功] --> D[看懂讲解]
    D --> E[看懂下一章]
    E --> A
    D -.->|课程到这里就停了| F["❌ 断点：从需求到代码"]
    F --> G["自己定函数签名"]
    F --> H["自己设计类字段"]
    F --> I["自己选装饰器/注解"]
    F --> J["自己调试到跑通"]
    G --> K[闭卷复现]
    H --> K
    I --> K
    J --> K
    K --> L[真正会写]
```

> [!note] 大白话
> 左边那条闭环你转了很多圈，越转越「懂」；==右边那条线一次没走过==。提速的全部工作，就是把右边补上。

---

# 三、为什么 Java 老兵偏偏「看得懂、写不出」

## 3.1 识别 ≠ 生成

课程第 01 章有一句判断，对你这类学员其实**只对了一半**：

> 「对于有开发经验的人来说，Python 语法根本不是转 AI 最大的门槛，真正的重点应该放在 AI 应用开发生态上。」（第 01 章三语言对比文 L202）

对「读代码 / 理解架构」而言，这句完全正确。但对「写代码」而言，它漏了一件事：

| | 读代码时 | 写代码时 |
| --- | --- | --- |
| 大脑做的事 | **识别**：把 Python 语法映射回已知的 Java 概念 | **生成**：在空白文件里凭空造出语法结构 |
| 能不能靠 Java 脑补 | 能，`@app.post` → `@PostMapping`，`BaseModel` → DTO，`Depends` → `@Autowired` | 不能，脑补不出 `def __init__(self, ...)` 这一行该敲什么 |
| 需要的记忆 | 识别记忆（认脸） | 生成记忆 + 手指自动化（画脸） |
| 课程训练量 | 极大（1007 个代码块） | 几乎为零（0 次独立产出） |

> [!important] 关键
> 你的 Java 经验 ==放大了「读」的优势，同时放大了「写」的落差==。初学者读不懂，会老实去练；你读得懂，就一路读下去了，直到被要求自己写才发现手不会动。

另一个不利因素：课程第 01 章给了完整的三语言对照表和 Spring Boot ↔ FastAPI 映射（第 06、08、09 章），但**进入 03/04 语法章后，实际代码对比 100% 用 TypeScript/JavaScript**，`Java` 只出现在「适用人群 / 命名风格」这类概述句里。==Java 迁移者只能借 TS/JS 间接迁移==，而 `this → self`、构造器 → `__init__` 这类最关键的类写法差异，只在第 01 章的对照表里出现了一次。

## 3.2 Java → Python 写代码时的高频卡壳点

> [!tip] 用法
> 写之前扫一眼；卡住时回来查。左边是「你脑子里想的事」，右边是「手上该敲的东西」。

| 你想做的事（Java 心智） | Python 该怎么写 | 最容易卡的点 |
| --- | --- | --- |
| 定义一个方法 | `def name(a: int, b: str = "x") -> bool:` | 冒号、缩进、`->` 返回类型、默认值位置 |
| 定义一个类 + 构造器 | `class X:` / `def __init__(self, ...):` / `self.x = x` | ==`self` 必须写在每个实例方法第一个参数==，但调用时不传 |
| 定义 DTO | `class X(BaseModel):` + 字段注解，不写 getter/setter/构造器 | Pydantic 自动生成 `__init__`；字段是**类属性**不是实例属性 |
| 字段校验 | `Field(..., min_length=1, ge=0, le=2)` | `...` 表示必填；`default_factory=list` 不能用 `= []` |
| 自定义校验 | `@field_validator("f")` + `@classmethod` + `(cls, value) -> str` + `raise ValueError` | 双层装饰器顺序、`cls` 而不是 `self`、必须 `return value` |
| 整模型校验 | `@model_validator(mode="after")` + `(self)` + `return self` | 和 `field_validator` 签名不一样，容易混 |
| 注解方法（AOP 感） | `@app.get(...)` / `@field_validator(...)` / `@classmethod` | 装饰器本质是「接收函数、返回函数」，不是 Java 注解元数据 |
| 注入一个 Service | 函数参数 `db: AsyncSession = Depends(get_db)` | ==`Depends(get_db)` 传函数对象，不能加括号== |
| 资源释放 | `async def get_db(): async with ... as s: yield s` + `finally` | `yield` 依赖：yield 前是获取，yield 后是释放 |
| 抛异常 | `raise HTTPException(status_code=400, detail="...")` | `raise` 不是 `throw`；`except` 不是 `catch` |
| 自定义异常 | `class AppException(Exception):` + `super().__init__(message)` | 自定义字段要先 `super().__init__`，再 `self.code = ...` |
| 并发调用 | `await asyncio.gather(f1(), f2())` | 传的是**协程对象**；`await` 只能在 `async def` 里 |
| 接口返回 | `-> ChatResponse` 或 `response_model=ChatResponse` | 两种写法等价，但返回对象必须真是该类型 |
| 泛型响应 | `T = TypeVar("T")` + `class ApiResponse(BaseModel, Generic[T])` | 和 Java `ApiResponse<T>` 很像，但 `T` 要先声明 |
| ORM 实体 | `class User(Base):` + `id: Mapped[int] = mapped_column(primary_key=True)` | 继承声明式基类，字段是类属性 + `Mapped[...]` |
| 可选字段 | `email: str \| None = None` | `str \| None` 只说「值可为 None」，==`= None` 才表示「可不传」== |

## 3.3 课程用到但没讲的语法盲区

> [!warning] 这些是「你以为自己学过、其实只见过」的部分
> 全部经全文检索核对；「0 命中」= 17 篇原版讲义里从未出现。

| 语法 / 机制 | 覆盖情况 | 为什么对你重要 |
| --- | --- | --- |
| 装饰器本质（高阶函数 / 函数一等对象 / 叠加顺序） | 只在第 06 章对比文出现一句「FastAPI 这种写法使用的是 Python 的装饰器」，==无原理讲解== | LangChain 的 `@tool`、`@field_validator`、`\|` 全建立在这上面 |
| `*args` / `**kwargs`（形参） | ==全目录 0 命中== | 读 LangChain / FastAPI 源码天天见 |
| `**dict` 解包（实参） | 第 04 章出现 3 次，**无解释** | `query_order(**tool_args)` 这类写法会看不懂 |
| `lambda` | 仅第 01 章对照表一个词条，无示例 | `RunnableLambda(lambda x: ...)` 直接用到 |
| `__call__` | ==0 命中== | 理解「类为什么能当函数被 `Depends` 调用」「Runnable 为什么能 invoke」 |
| 普通 `with` / `__enter__` / `__exit__` | ==0 命中==（只教了 `async with`） | 文件、锁、数据库连接的常规写法 |
| `@dataclass` | ==0 命中== | 写非 Pydantic 的普通类时最省事的工具 |
| `model_validate()` / 反序列化 | ==0 命中==（只教 `model_dump()`） | 从 dict/JSON 还原模型是高频操作 |
| `self` / 类属性 vs 实例属性 / MRO / 方法重写 | 出现但**无系统讲解** | 「写类困难」的核心盲区 |
| `super()` | 第 10 章出现 1 次，无讲解 | 自定义异常、继承 ORM 模型都要用 |
| 类型注解运行时不校验 | 第 03/04 章专节讲过，但 05–07 章未再提 | 容易误以为写了 `: int` 就有校验 |
| 可变默认参数陷阱（普通函数 `def f(x=[])`） | 未讲（只讲了 Pydantic 字段 `default_factory`） | 最经典的 Python 坑之一 |
| `if __name__ == "__main__"` | 第 01 章说「后面详细讲」，**后面再未出现** | 脚本入口 |
| `__init__.py` / 包机制 / `python -m` 原理 | 只给命令，未解释 | 第 08 章起项目分层全靠它 |
| `yield` 生成器机制 | 有行为级讲解，无原理 | `yield` 依赖、流式输出、异步生成器 |
| `TaskGroup` / `lifespan` / `@staticmethod` / `Protocol` / `ABC` | 0 命中或仅词条 | 进阶时补 |

> [!note] 大白话
> 这些不是「你笨没学会」，是 ==**课程根本没教**==。你读代码时能靠上下文猜过去，一落到自己写，就会在「这个参数该不该加 `self`」「这里要不要 `@classmethod`」上卡住——因为没有任何一次练习迫使你弄清它。

---

# 四、快速提高｜3 周提速方案

> [!abstract] 总原则（只有三条）
> 1. ==**停止再读一遍**==。剩下的时间全部用于「闭卷写」。
> 2. ==**用 Java 当跳板，不要丢掉它**==。每学一个 Python 写法，立刻挂到你已经会的 Java 概念上。
> 3. ==**只补生成，不补知识**==。目标不是「懂更多语法」，是「30 分钟能凭空写出一个能跑的接口」。

## 4.1 三条训练线（每天 45–60 分钟）

| 线 | 做法 | 补什么 | 时间占比 |
| --- | --- | --- | --- |
| **A. 闭卷复现** | 挑一个课后任务，**只看「要求」，把「参考答案」盖住**，自己在空白文件里写；跑通后再对答案，逐行标差异 | 从需求到代码的生成能力（最核心） | 60% |
| **B. Java → Python 对照改写** | 挑一个你写过的 Java 类（DTO / Service / Repository / 全局异常 / 拦截器），翻成 Python；写完对照 [[#3.2 Java → Python 写代码时的高频卡壳点]] 检查 | 把已有能力迁到新语法，建立映射自动化 | 25% |
| **C. 改错训练** | 用课程自带的 35+ 个「常见错误」小节，或让 AI 生成一段带 bug 的 Python，你来定位并修 | 调试能力 + 语法细节 | 15% |

> [!warning] 闭卷复现的三个规矩
> 1. ==先写满 10 分钟再看答案==，哪怕只写出函数签名和一个 `pass`。
> 2. 对答案时用**三色标记**：🟢 写对了 / 🟡 写对但不确定 / 🔴 完全没想到。只重练 🔴。
> 3. 同一题隔 2 天**再闭卷写一次**（间隔重复比一次写十遍有效）。

## 4.2 关于「写少了」的补偿剂量

| 现状 | 目标（3 周） |
| --- | --- |
| 独立产出 ≈ 0 次 | ==≥ 30 次闭卷产出==（函数/类/接口各 10 次以上） |
| 抄 1000+ 行 | 自己写 ≥ 800 行可运行代码 |
| 0 次调试自己写的代码 | ≥ 20 次「自己写的报错 → 自己修好」 |
| 看懂 192 个类 | 能独立设计 10 个类（schema / service / repository / 异常 / 依赖 / 配置） |

## 4.3 最小可写单元｜12 项闭卷清单

> [!tip] 判定标准
> 每项**不查资料、3 分钟内写出且能跑通**才算过。这 12 项覆盖了课程 03–12 章以及 LangChain 章节 90% 的代码形态。

| # | 单元 | 必须写对的关键点 | 对应章 |
| --- | --- | --- | --- |
| 1 | 带注解的函数 | `def f(a: int, b: str = "x") -> bool:` + 缩进 + `return` | 03 |
| 2 | 普通类 + 实例方法 | `class X:` / `__init__(self, ...)` / `self.x` / 调用不传 self | 03 |
| 3 | 继承 + `super()` | `class B(A):` / `super().__init__(...)` / 方法重写 | 03、10 |
| 4 | 异常 | `try/except/finally` + `raise` + 自定义异常类 | 03、10 |
| 5 | 推导式 + 解包 | `[f(x) for x in xs]` / `a, b = pair` / `*items` / `**d` | 03、05 |
| 6 | Pydantic 模型 | `BaseModel` + `Field(...)` + `default_factory` + `model_dump()` | 04 |
| 7 | 自定义校验 | `@field_validator` + `@classmethod` + `raise ValueError` + `return value` | 04、07 |
| 8 | 枚举 / 别名 / 泛型 | `class R(str, Enum)` / `Field(alias=...)` + `ConfigDict` / `Generic[T]` | 04、07、10 |
| 9 | 异步三件套 | `async def` + `await asyncio.gather(...)` + `asyncio.run(main())` | 05 |
| 10 | 路由 + 依赖 | `@router.post(..., response_model=...)` + `Depends(get_db)`（不加括号） | 06、09 |
| 11 | Service 类 + `yield` 依赖 | 类里 `async def` 方法 + `async with ...: yield ...` + `finally` | 08、09、11 |
| 12 | 完整接口 | schema + router + service + 异常 + 统一响应，一条链跑通 | 06–12 |

**参考骨架（闭卷时按这个顺序默写，不要背代码，背「结构和顺序」）**：

```python
# 1) schema：声明式模型（≈ Java DTO + Bean Validation）
from pydantic import BaseModel, Field

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    model: str = "deepseek-chat"
    temperature: float = Field(default=0.7, ge=0, le=2)

# 2) service：普通类或普通函数（≈ @Service）
class ChatService:
    def __init__(self, model: str) -> None:
        self.model = model                      # self 显式，Java 的 this 是隐式的

    async def chat(self, request: ChatRequest) -> str:
        return f"[{self.model}] {request.message}"

# 3) 依赖：函数即对象（≈ @Autowired + 参数解析器）
def get_chat_service() -> ChatService:
    return ChatService(model="deepseek-chat")

# 4) router：装饰器注册路由（≈ @RestController）
from fastapi import APIRouter, Depends
router = APIRouter(prefix="/api/v1", tags=["Chat"])

@router.post("/chat")
async def chat(
    request: ChatRequest,
    service: ChatService = Depends(get_chat_service),   # 注意：不写括号
) -> dict:
    return {"answer": await service.chat(request)}
```

> [!note] 大白话
> 别背这段代码。==背「四层顺序：schema → service → 依赖 → router」==，以及每层第一行长什么样。写类困难的人，通常不是不会写方法体，是不知道第一行的签名该怎么起。

## 4.4 3 周计划表

| 周 | 主题 | 每天动作（45–60 min） | 对应章节 | 周末验收 |
| --- | --- | --- | --- | --- |
| **第 1 周** | 函数与类脱盲 | ① 闭卷复现第 03 章任务二/三/四/五（User 模型、订单 Tool、异步版、Agent 调用）② 闭卷复现第 04 章 5 个任务（清一色「定义模型类」，正好练写类）③ 最小单元 1–8 每天过 2 项 | [[第 03 章｜Python AI 开发快速入门-obisidian\|03]] · [[第 04 章｜Python 类型系统与 Pydantic 深入-obisidian\|04]] | 不查资料写出 5 个不同的 Pydantic 模型类（含枚举、嵌套、`Field`、validator） |
| **第 2 周** | 框架装配 | ① 闭卷复现第 06 章任务一/二/四（新增 Router、Query 参数、加 `session_id`）② 第 07 章任务一/二/三/四（新增响应字段、ModelListResponse、AgentRunRequest/Response）③ 第 09 章任务一/三/四（Workspace 依赖、`require_active_user`、`CostContext` 类）④ 最小单元 9–12 | [[第 06 章｜FastAPI 快速入门-obisidian\|06]] · [[第 07 章｜Pydantic 请求参数与响应模型-obisidian\|07]] · [[第 09 章｜FastAPI Dependency Injection 依赖注入-obisidian\|09]] | 45 分钟写出 [[#4.5 过关测试]] 的完整接口 |
| **第 3 周** | 工程化 + 迁移实战 | ① 用 Java→Python 改写：把一个你熟悉的 Spring Boot `Controller + Service + Repository + 全局异常` 翻成 FastAPI 版 ② 第 08 章任务三（AgentService）、第 10 章任务四（自定义异常）、第 11 章任务三（UserRepository）③ 改错训练：从 35 个常见错误里每天挑 3 个复现并修复 | [[第 08 章｜FastAPI Router 与项目工程化-obisidian\|08]] · [[第 10 章｜Middleware、异常处理与日志-obisidian\|10]] · [[第 11 章｜PostgreSQL + SQLAlchemy 数据库开发-obisidian\|11]] | 独立写出一个带 DI + 数据库 + 统一异常 + 日志的小模块，并给别人讲清每行 |

> [!tip] 结合你手上的项目，性价比最高的练习
> 你在做的 `ruoyi-chat`（Spring AI + `@Tool` 订单/课程查询、SSE 流式、对话持久化）和 LangChain 学习项目，本身就是**现成的 Java→Python 对照素材**：
> - 把 Java 里的 `queryOrderStatus` Service 翻成 Python 的 `ChatService` / `StructuredTool.from_function(...)`；
> - 把 [[第 20-28 章｜LangChain API 名词速查手册|LangChain 章节]] 的 `ChatPromptTemplate.from_messages(...)`、`create_agent(...)`、`bind_tools(...)` 当成**仿写模板**：先闭卷写，再对笔记；
> - 同一个业务，用 Java 和 Python 各写一遍，差异记得最牢。

## 4.5 过关测试

> [!success] 达到这条，就说明「写不出」的问题解决了
> **45 分钟内，不看任何笔记，从空文件写出并跑通：**
> 1. 一个 `ChatRequest(BaseModel)`（含 `Field` 校验 + 一个 `field_validator`）
> 2. 一个 `ChatResponse(BaseModel)` + 统一响应 `ApiResponse[T]`
> 3. 一个 `ChatService` 类（含 `__init__` 和一个 `async def` 方法）
> 4. 一个 `Depends` 注入的函数（含 `yield` 版资源管理）
> 5. 一个 `@router.post` 路由（含 `response_model`、异常处理）
> 6. 用 `pytest` 或 `curl` 验证：正常请求 200、非法字段 422、业务异常走统一响应
>
> 附加要求：==能逐行说出每个 `self`、每个装饰器、每个类型注解为什么在那里==。说不清的地方就是下一轮要补的 🔴。

---

# 五、把课程的「参考答案」改造成练习题

> [!abstract] 不用另找习题集
> 课程自带的 ~57 个课后任务和 1007 个代码块，就是最好的题库——==只要把「答案」盖住，它就自动变成生成练习==。

## 5.1 四个改造动作（按难度递增）

| 动作 | 怎么做 | 练什么 |
| --- | --- | --- |
| ① **盖答案** | 只读「要求」清单，自己写完整代码，写完再对 | 从规格到代码（最基础） |
| ② **给签名补体** | 只保留 `def xxx(...)` / `class X(BaseModel):` 这一行，函数体/字段全删，自己补 | 方法体 / 类字段的设计 |
| ③ **变式** | 把题目里的字段、约束、返回类型改掉（如 `age 0-120` 改成 `score 0-1`、`list` 改成 `dict`），重写一版 | 脱离记忆、真正理解 |
| ④ **改错** | 把参考答案故意改坏（漏 `self`、漏 `await`、`Depends(get_db())` 加括号、`= []` 代替 `default_factory`），第二天再来修 | 调试 + 语法细节 |

> [!note] 大白话
> 课程给的是「成品」，你只要 ==**把成品倒推成半成品**==，练习就出来了。这也是成本最低的提速方式。

## 5.2 推荐题单（按「练写方法/类」的优先级排序）

| 优先级 | 题目 | 为什么推荐 |
| --- | --- | --- |
| ★★★ | 第 04 章课后任务一~五（全部） | 5 题全是「从零定义模型类 / 枚举 / validator」，正好对准你的痛点，且代码短、反馈快 |
| ★★★ | 第 03 章任务二（User 模型）、任务三（`query_order` 函数）、任务四（改异步） | 最小粒度：一个类、一个函数、一次改写 |
| ★★★ | 第 09 章任务四（`CostContext` 类 + `__init__` + 依赖函数） | 少见的「自己写一个真正的类」的题 |
| ★★☆ | 第 07 章任务一~四（新增响应字段、ModelListResponse、AgentRunRequest/Response） | 练「在已有类上加字段」，工程中最常见 |
| ★★☆ | 第 08 章任务三（AgentService）、第 11 章任务三（UserRepository） | 练 Service / Repository 类的方法签名 |
| ★★☆ | 第 06 章任务一/二（新增 Router、Query 参数校验） | 练装饰器 + 参数声明 |
| ★☆☆ | 第 05 章任务一~五（异步） | 异步语法自动化；注意参考答案与正文几乎重复，适合做「变式」而不是复现 |
| ★☆☆ | 第 10 章任务四（自定义异常）、第 12 章任务四（0 答案的纯编码题） | 第 12 章任务四是全书唯一「0 参考 0 提示」的题，留到最后做 |

## 5.3 现成的改错题库

课程 03–12 章有 **35+ 个「常见错误」小节**，直接拿来当改错素材。与「写方法/类」最相关的一批：

| 报错 / 现象 | 出处 | 改错时练什么 |
| --- | --- | --- |
| `IndentationError` | 03 章 | 冒号 + 缩进代码块 |
| `NameError: name 'true' is not defined` | 03 章 | `True/False/None` 大小写 |
| `SyntaxError: 'await' outside async function` | 03、05 章 | `async def` 边界 |
| `RuntimeWarning: coroutine ... was never awaited` | 05、06 章 | 忘记 `await` |
| `str \| None` 以为可不传 → 422 | 04 章 | 可选字段语义 |
| `messages: list[str] = []` 共享陷阱 | 04 章 | `default_factory` |
| `Depends(get_current_user())` | 09 章 | 传函数对象，不加括号 |
| `NameError: name 'Depends' is not defined` | 09 章 | 导入 |
| `ModuleNotFoundError: No module named 'app'` | 06、08 章 | 包 / `__init__.py` / 启动目录 |
| `response_model` 与实际返回不一致 | 07 章 | 类型契约 |
| `db.commit()` 忘记 await | 11 章 | 异步 ORM |
| 异常处理器 / Middleware 没注册 | 10 章 | 装配而非定义 |

> [!warning] 注意
> 这些坑全是「**把抄来的代码跑起来**」时会遇到的，==没有一条是「自己写类」会踩的==（漏 `self`、`__init__` 签名写错、继承忘了 `super()`）。后者要你自己制造：故意漏一次 `self`，看报错长什么样，比看十遍讲解有用。

---

# 六、Java 思维写 Python 的常见坑

| 坑 | Java 习惯 | Python 正确写法 | 出处 |
| --- | --- | --- | --- |
| 大小写 | `true / false / null` | `True / False / None` | 03 章 |
| 分支 | `else if` | `elif` | 03 章 |
| 逻辑运算 | `&& \|\| !` | `and / or / not` | 03 章 |
| 长度 / 追加 | `.length` / `.push()` | `len()` / `.append()` | 03 章 |
| 取 dict 字段 | `user.name` | `user["name"]` | 03 章 |
| 异常 | `try/catch` + `throw` | `try/except` + `raise` | 03 章 |
| 命名 | `camelCase` | `snake_case` | 03、07 章 |
| 类型 | 编译期强校验 | ==Type Hint 只是提示；Pydantic 才在运行时校验== | 03、04 章 |
| 字符串拼接 | `"年龄：" + age`（JS 会自动转） | `f"年龄：{age}"` 或 `str(age)` | 03 章 |
| 构造器 | `ClassName(...)` | `def __init__(self, ...)` | 01、03 章 |
| 当前对象 | `this`（隐式） | ==`self`（必须显式写在形参第一位）== | 01、03 章 |
| 接口 / 泛型 | `interface` / `<T>` | `Protocol` / `Generic[T]` + `TypeVar` | 01、07、10 章 |
| 可变默认值 | 天然每个实例独立 | ==`def f(x=[])` 会共享；用 `None` 或 `default_factory`== | 04 章 |
| 异步 | 线程池 / `CompletableFuture` | 事件循环 + `async/await`；==`time.sleep` 会阻塞整个循环== | 05 章 |
| DI | IoC 容器 + `@Autowired` | 函数参数 `Depends(...)`，没有容器 | 09 章 |
| AOP | 注解 + 代理 | 装饰器 / 中间件，本质是函数包装 | 06、10 章 |
| 校验 | `@Valid` + `@NotNull` | `Field(...)` + `field_validator` | 07 章 |
| 迁移 | Flyway / Liquibase | Alembic `upgrade()/downgrade()` | 11 章补充 |
| 全局异常 | `@ControllerAdvice` | `@app.exception_handler(...)` + 注册 | 10 章 |

---

# 七、附录｜取证数据明细

> [!info] 说明
> 以下为对 17 篇原版讲义的机械统计，用于支撑第二章的诊断；「任务」按标题计数，「答案块」按 `参考答案 / 参考：` 标记计数（部分答案无标签直接给出，故数字偏保守）。

| 章节 | 行数 | Python 代码块 | class 定义 | def 定义 | 课后任务 | 附答案情况 |
| --- | --- | --- | --- | --- | --- | --- |
| 01 章 | 1651 | 2 | 0 | 6 | 0 | 2 个照抄 Demo |
| 01 章三语言对比 | 204 | 4 | 3 | 3 | 0 | 纯对照表 |
| 02 章 | 2375 | 3 | 1 | 12 | 0 | 环境操作 |
| 02 章 uv 教程 | 1649 | 3 | 0 | 1 | 0 | 命令 |
| 03 章 | 3694 | 149 | 24 | 55 | 5 | 4 题附完整答案 |
| 04 章 | 3393 | 128 | 64 | 20 | 5 | 5 题附完整答案 |
| 05 章 | 3586 | 131 | 4 | 104 | 5 | 5 题附完整答案 |
| 06 章 | 2967 | 85 | 10 | 38 | 5 | 4 题附完整答案 |
| 06 章对比文 | 515 | 5 | 3 | 5 | 0 | 纯对照 |
| 07 章 | 3248 | 85 | 40 | 23 | 5 | 4 题附完整答案 |
| 08 章 | 3571 | 79 | 16 | 38 | 5 | 3 标签 + 1 直接给代码 + 画图题给答案 |
| 09 章 | 3227 | 104 | 10 | 45 | 6 | 4 题附答案 + 画图题给答案 |
| 10 章 | 3188 | 67 | 7 | 31 | 5 | 4 题参考代码 + 画图题给答案 |
| 11 章 | 3312 | 64 | 8 | 17 | 5 | 2 完整 + 1 片段 + 1 仅提示 + 画图题 |
| 11 章补充 | 2294 | 42 | 1 | 21 | 5 | 2 片段 + 1 完整 + 1 命令 + 画图题 |
| 12 章 | 3164 | 56 | 1 | 37 | 6 | 3 片段 + 1 题 0 答案 + 画图题 |
| **合计** | **约 4.6 万** | **1007** | **192** | **456** | **约 57** | **0 个无答案独立产出** |

**关键数字复核**：

| 指标 | 数值 |
| --- | --- |
| 03/04 章照抄式写入指令 | 约 104 处（03 章 54 / 04 章 50） |
| 前 7 章写代码型课后任务附完整参考答案 | 约 23 / 25（≈ 92%） |
| 08–12 章 30 题中附答案/提示 | 21 题（70%），其中 12 题给完整可运行源码 |
| 08–12 章画图题答案直接给出 | 6 / 6 |
| 全目录过渡练习（填空/改错/仿写/先写再对答案/给签名补体） | **0** |
| 全目录 `*args` / `**kwargs`（形参）、`@dataclass`、`__call__`、`model_validate`、普通 `with` | **0 命中** |
| 「LangChain 语法」实际出现 | 46 次提及，集中在 01 章作生态名词 |

> [!success] 最后一句
> 你不是「两周学不会 Python」，是 ==**两周里一次都没被要求自己写**==。把「读」的时间砍一半给「闭卷写」，三周内这个感觉会明显变。你缺的从来不是能力，是练习结构。
