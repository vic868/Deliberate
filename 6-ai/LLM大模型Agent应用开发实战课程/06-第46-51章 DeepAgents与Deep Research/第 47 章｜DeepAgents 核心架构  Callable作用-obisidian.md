---
title: "第 47 章补充｜Callable 到底是什么意思"
chapter: "47"
source: "第 47 章｜DeepAgents 核心架构  Callable作用.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - python
  - callable
  - 类型标注
---

# 第 47 章补充｜Callable 到底是什么意思

> [!tip] 设计理念版（新增）
> [[DeepAgents 设计理念｜总览]] — 从「为什么」的角度重读整个阶段；本页仍是讲义全文，未改动。

> [!abstract] 本章重点
>
> - ==Callable 表示「一个可以被调用的东西」== — 函数、实现 __call__ 的对象都算。
> - ==say_hello 和 say_hello() 完全不同== — 传函数本身才对，加括号就变成传它的返回值。
> - ==Callable[[int, int], int] 写清参数和返回值类型== — 方括号里是入参类型，后面是返回类型。
> - ==它只是类型提示，IDE 和静态检查器看得懂== — 运行时不会自动帮你校验。

> [!note] 大白话
>
> - **回调**：把一段逻辑当参数传进去，让别人在合适的时候调用它。

> [!info] 导航与来源
> - 原始讲义：[[第 47 章｜DeepAgents 核心架构  Callable作用|打开原始讲义]]
> - [[第 46 章｜为什么需要 DeepAgents|上一章｜第 46 章]]
> - [[第 48 章｜DeepAgents Planning|下一章｜第 48 章]]
> - 本章所有内容均保留，未删改原文。

简单理解：`Callable`通常用来标注函数参数、回调函数，以及作为参数传入的函数。

### 1. 最简单的例子
```python
from typing import Callable

def say_hello():
    print("你好，大伟！")

def execute(func: Callable):
    func()

execute(say_hello)
```

输出：

```text
你好，大伟！
```

这里的关键是：

+ `say_hello`是一个函数。
+ `func: Callable`表示 `func`预期接收一个可调用对象。
+ `execute(say_hello)`把函数传了进去。
+ `func()`才是真正执行这个函数。

注意：`say_hello`和 `say_hello()`不一样。

```python
execute(say_hello)    # 传递函数本身
execute(say_hello())  # 先执行函数，再把返回值传进去
```

第二种写法在这个例子中会出错，因为 `say_hello()`返回 `None`，而 `execute`里面又会执行 `func()`。

### 2. Callable 可以指定参数和返回值类型
实际开发中，我们通常不会只写 `Callable`，而是明确函数的参数和返回值。

语法：

```python
Callable[[参数类型1, 参数类型2], 返回值类型]
```

例如：

```python
from typing import Callable

def calculate(
    a: int,
    b: int,
    operation: Callable[[int, int], int],
) -> int:
    return operation(a, b)


def add(a: int, b: int) -> int:
    return a + b


def multiply(a: int, b: int) -> int:
    return a * b


print(calculate(3, 5, add))       # 8
print(calculate(3, 5, multiply))  # 15
```

这里的：

```python
Callable[[int, int], int]
```

表示一个函数：

+ 接收两个 `int`类型的参数。
+ 返回一个 `int`类型的结果。

这样就可以把不同的计算逻辑传入同一个函数中。

### 3. Callable 和普通函数参数有什么区别？
| 写法 | 含义 |
| --- | --- |
| `name: str` | 预期是字符串 |
| `age: int` | 预期是整数 |
| `items: list[str]` | 预期是字符串列表 |
| `func: Callable` | 预期是可调用对象 |
| `func: Callable[[int], str]` | 接收一个整数、返回字符串的可调用对象 |


`Callable`只是类型提示，通常由 IDE、静态类型检查工具等使用，不会自动校验传入的对象是否真的符合参数和返回值类型。

### 4. 在 AI Agent 项目中，Callable 有什么用？
你开发 LangChain、LangGraph 或数据分析 Agent 时，经常会遇到回调函数、工具函数和动态执行逻辑。

例如：

```python
from typing import Any, Callable

def run_agent(
    query: str,
    callback: Callable[[str], Any],
) -> None:
    result = f"分析问题：{query}"
    callback(result)


def print_result(result: str) -> None:
    print(result)


run_agent("分析本月销售额", print_result)
```

这里的 `callback`是一个回调函数。Agent 得到分析结果后，再调用它。

实际项目中，可以用这种方式处理：

+ 流式输出回调。
+ Agent 执行完成后的回调。
+ 工具执行成功或失败后的处理逻辑。
+ 把不同的分析策略作为函数传入统一执行器。

==另外，`Any`表示任意类型，因此：==

```python
from typing import Any, Callable
```

这行代码中，`Callable`用来描述可调用对象，`Any`用来描述不限定具体类型的值。

 `Callable`描述的是“能被调用的东西”，而 `Callable[[int, str], bool]`则进一步描述了它接收什么参数、返回什么类型。

---

> [!success] 一句话带走
> ==框架说「给我一个工具 / 一个函数」时，类型标注里写的就是 Callable。==

> [!quote] 关于本文档
> 由原始讲义 `第 47 章｜DeepAgents 核心架构  Callable作用.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
