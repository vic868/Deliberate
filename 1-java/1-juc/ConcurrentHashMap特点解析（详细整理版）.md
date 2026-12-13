---
title: ConcurrentHashMap 特点解析（详细整理版）—— 从 CPU 100% 事故看懂并发容器设计
tags: [Java, 并发, ConcurrentHashMap, JUC, 集合, 视频笔记, CAS, 源码, 扩容]
status: 已完成
created: 2026-12-10
source: "https://www.bilibili.com/video/BV1t9VP6fECB/"
来源作者: onedayhigh
原视频日期: 2026-05-26
---

# 🔥 ConcurrentHashMap 特点解析（详细整理版）

> 本篇是对 [B 站视频《ConcurrentHashMap 特点解析》](https://www.bilibili.com/video/BV1t9VP6fECB/)（约 4 分 20 秒）的**逐段深度整理**。
> 视频从一次「**HashMap 并发导致线上 CPU 飙到 100%**」的事故切入，一路拆到 JDK 8 CHM 的源码级设计：
> **三把利剑 → sizeCtl → putVal 三条路径 → 无锁读 → 协作扩容 → 树化 → 分散计数 → 三个坑 → 选型**。
> 原稿是语音转写，错别字极多（**CAS → car / cow**、**ForwardingNode → SWD**、**Doug Lea → WBLEL** 等），见 [附录 A](#附录-a语音转写asr勘误对照)。
>
> **定位**：本篇负责「**事故驱动 + JDK 8 源码机制 + Mermaid 图解**」，重点在 `sizeCtl`、`helpTransfer`、`TreeBin.lockState`、`CounterCell` 这些偏底层的点。
> 姊妹篇分工：
> - [[了解一下：ConcurrentHashMap（详细整理版）]] = **智能仓库比喻 + 基础机制 + 三大坑的完整推导**（同主题入门篇，建议先读）
> - [[1-集合框架]] §三/§四 = **HashMap 底层**（hash 扰动、resize 高低位拆分、树化阈值推导）；§六 = **CHM 要点速查**
> - [[4-多线程与内存模型]] = **volatile / CAS 的 JMM 语义**
> - [[6-JUC并发工具]] = **LongAdder / Striped64 / AQS**
>
> 原始字幕稿：[[ConcurrentHashMap特点解析]]。相关：[[4-多线程与内存模型]]、[[6-JUC并发工具]]、[[0.1-JUC核心类结构总览图.md]]。

---

## 〇、一张图看懂全篇

```mermaid
flowchart TB
    subgraph ORIGIN["🔥 起点：一次线上事故"]
        A1["HashMap 并发写<br/>数据覆盖 / 1.7 头插成环"] --> A2["get 死循环 → CPU 100%"]
    end
    subgraph EVOLVE["🧬 解决思路：锁粒度不断缩小"]
        B1["Hashtable 全表锁"] --> B2["JDK7 Segment 分段锁"] --> B3["JDK8 桶级锁 + CAS"]
    end
    subgraph CORE["⚔️ JDK8 三把利剑"]
        C1["volatile<br/>读可见性"] 
        C2["CAS<br/>空桶乐观写入"]
        C3["synchronized<br/>只锁桶头节点"]
    end
    subgraph MECH["⚙️ 核心机制"]
        D1["sizeCtl<br/>初始化 / 阈值 / 扩容线程数"]
        D2["putVal 三条路径<br/>空桶 / 非空桶 / 协助扩容"]
        D3["get 全程无锁<br/>弱一致性"]
        D4["协作扩容<br/>FWD + helpTransfer + 高低位拆分"]
        D5["链表 ⇄ 红黑树<br/>8 上 / 6 下"]
        D6["CounterCell<br/>分散计数"]
    end
    subgraph COST["⚠️ 代价与边界"]
        E1["size 是近似值"]
        E2["复合操作不原子"]
        E3["迭代弱一致"]
        E4["不允许 null"]
    end
    subgraph PICK["✅ 选型"]
        F1["单线程 → HashMap"] 
        F2["并发 → CHM"]
        F3["要排序 → ConcurrentSkipListMap"]
    end
    A2 --> EVOLVE
    EVOLVE --> CORE
    CORE --> MECH
    MECH --> COST
    COST --> PICK
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef good fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class A1,A2 bad
    class B1,B2,B3,C1,C2,C3 mid
    class D1,D2,D3,D4,D5,D6 good
    class E1,E2,E3,E4 warn
    class F1,F2,F3 good
```

> [!tip] 💡 大白话
> **整个视频就一句话：把「一把大锁」拆碎，能不加锁就不加，非加不可就只锁一个桶，连扩容和计数都想办法让多线程一起干。**

> [!important] 全篇主线（先记住，后面每节都是它的注脚）
> 1. **能不加锁就不加** → 读用 volatile、空桶写用 CAS
> 2. **必须加锁时把锁做到最小** → synchronized 只锁桶头节点
> 3. **必须串行时想办法并行** → 协作扩容、分散计数

---

## 一、事故起点：HashMap 为什么能把 CPU 打满

> 视频开场："老马上次线上 CPU 飙到 100% 的故障，最后查出来就是 **HashMap 在多线程下出了问题**……JDK 1.7 甚至能让**链表成环**，导致死循环。"

### 1.1 两类并发问题

| 问题 | 表现 | 根因 |
|---|---|---|
| **数据覆盖丢失** | 两个线程同时 put 同一个桶，后写覆盖先写，`size` 也算错 | put / 扩容**完全没有任何同步保护** |
| **链表成环（1.7）** | `get` 遍历时 A→B、B→A 永远转不出去 → **CPU 100%** | 并发扩容用**头插法**迁移链表，会反转节点顺序，两个线程交错执行时可能互相指回去 |

```mermaid
flowchart TB
    subgraph NORMAL["✅ 正常：1.7 扩容头插迁移"]
        direction TB
        N1["旧桶：A → B → C"] --> N2["依次头插到新桶"]
        N2 --> N3["新桶：C → B → A<br/>（顺序反转，但仍是链）"]
    end
    subgraph BAD["❌ 并发：两个线程同时迁移同一个桶"]
        direction TB
        T1["线程 1：读到 e=A, next=B<br/>把 A 头插到新桶"] --> T2["线程 2：也读到 e=A, next=B"]
        T2 --> T3["线程 2 完成迁移<br/>新桶：B → A"]
        T3 --> T4["线程 1 恢复执行<br/>又按旧 next 指针接回 B"]
        T4 --> T5["⚠️ A.next = B 且 B.next = A<br/><b>成环</b>"]
        T5 --> T6["get 落到这个桶<br/>无限循环 → CPU 100%"]
    end
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    class N1,N2,N3 ok
    class T1,T2,T3,T4,T5,T6 bad
```

> [!tip] 💡 大白话
> **HashMap 不是「偶尔算错」，是会把数据结构本身搞坏**——像两个人同时把一根绳子两头打结，最后打成死结，谁也解不开。

> [!danger] 关键认知
> **CPU 100% 不是 GC，也不是死循环业务代码，而是 `get()` 卡在了一个自己指向自己的链表里。**
> JDK 8 的 HashMap 虽然改成了**尾插法**（不再成环），但**数据覆盖丢失依然存在**，所以**并发场景仍绝对不能用 HashMap**。
> 详见 [[1-集合框架]] §5.2。

---

## 二、锁粒度演进：从「锁整张表」到「锁一个桶」

> 视频："最直接的办法就是加锁……**Hashtable 是锁整个表，JDK 7 是锁一段数据，JDK 8 是锁一个桶**，锁的力度越来越细，并发度自然越来越高。"

```mermaid
flowchart LR
    subgraph H["❌ Hashtable / synchronizedMap"]
        direction TB
        HA["线程 A"] --> HL["一把全局锁"]
        HB["线程 B"] --> HL
        HC["线程 C"] --> HL
        HL --> HR["读读互斥 / 读写互斥<br/>并发度 = 1"]
    end
    subgraph J7["⚠️ JDK 1.7 CHM"]
        direction TB
        S1["Segment 0（锁）"] 
        S2["Segment 1（锁）"]
        S3["……默认共 16 段"]
        S1 --> JR["并发度上限 = 16<br/>段数固定，不能增长"]
        S2 --> JR
        S3 --> JR
    end
    subgraph J8["✅ JDK 1.8 CHM"]
        direction TB
        K1["桶 0"] 
        K2["桶 1"] 
        K3["桶 N"]
        K1 --> KR["只锁命中的那个桶<br/>并发度 ≈ 桶数量（可上千）"]
        K2 --> KR
        K3 --> KR
    end
    H -->|"锁粒度 1 张表"| J7 -->|"锁粒度 1/16 张表"| J8
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef mid fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class HA,HB,HC,HL,HR bad
    class S1,S2,S3,JR mid
    class K1,K2,K3,KR ok
```

| 版本 | 锁的对象 | 实现 | 并发度上限 | 空桶写入 |
|---|---|---|---|---|
| **Hashtable** | 整张表 | `synchronized` 方法 | **1** | 也要抢全局锁 |
| **JDK 1.7 CHM** | **Segment**（默认 16 段） | `Segment extends ReentrantLock` + `HashEntry[]` | **16**（固定） | 要抢段锁 |
| **⭐ JDK 1.8 CHM** | **单个桶的头节点** | `CAS` + `synchronized(f)` + `Node[]` | **桶数量级** | **CAS 无锁** |

> [!important] 视频那句「JDK 8 用 CAS + synchronized 替代了 1.7 的 ReentrantLock」怎么理解
> 1.7 的每个 **Segment 本身就是一把 ReentrantLock**，写操作要先 `lock()` 拿段锁；
> 1.8 直接**删掉 Segment 层**，改为对**桶头节点 `f`** 加 `synchronized`——锁对象从「16 个固定段」变成「每个桶各一把」。
> 同时 **空桶插入完全不走锁**，用一次 CAS 就够了。

> [!tip] 💡 大白话
> **以前整栋楼只有 16 把钥匙，现在每个房间各有自己的钥匙，你开你的门、我开我的门，互不等；甚至很多房间压根不用钥匙（CAS 直接推门进去）。**

---

## 三、JDK 8 的三把利剑：volatile / CAS / synchronized

> 视频："JDK 8 CHM 的并发安全就靠这三把利剑：**volatile 保证读的可见性，CAS 负责无锁的乐观写入（比如空桶插入），synchronized 负责有竞争时的悲观锁（比如非空桶插入），并且只锁头节点**。"

```mermaid
flowchart TB
    START["一次并发访问"] --> Q{"需要改结构吗？"}
    Q -->|"只是读 get"| V["<b>① volatile</b><br/>Node.val / Node.next<br/>+ tabAt 的 volatile 读<br/>✅ 完全不加锁"]
    Q -->|"写：桶是空的"| C["<b>② CAS 乐观写</b><br/>casTabAt(tab, i, null, newNode)<br/>✅ 成功即完成，失败自旋重试"]
    Q -->|"写：桶非空"| S["<b>③ synchronized(f)</b><br/>只锁桶头节点 f<br/>✅ 同一时刻只阻塞同桶写者"]
    Q -->|"写：桶头是 FWD"| H["<b>④ helpTransfer</b><br/>去帮忙扩容，而不是干等"]
    V --> PH["设计哲学：<br/>能无锁就无锁<br/>必须加锁就只锁一个桶"]
    C --> PH
    S --> PH
    H --> PH
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef mid fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class START,Q q
    class V,C,S,H key
    class PH mid
```

| 利剑 | 用在哪 | 保证什么 | 代价 |
|---|---|---|---|
| **volatile** | `Node.val`、`Node.next`、`table` 元素（`tabAt` 用 `Unsafe.getObjectVolatile`）、`sizeCtl`、`baseCount` | **可见性 + 禁止指令重排**：一个线程改了，别的线程立刻能看到 | 读到的**未必是「绝对最新」**，见 §6 |
| **CAS** | 空桶插入、`initTable`、`sizeCtl` 状态切换、`transferIndex` 认领、CounterCell 累加 | 无锁的**原子比较并交换** | 竞争激烈时自旋重试耗 CPU |
| **synchronized** | 非空桶的链表/树写入、删除 | 同一桶内**写者互斥**，保证结构不被改坏 | JDK 6 后锁升级优化，桶级粒度开销已很低 |

> [!tip] 💡 大白话
> **volatile 是「谁改了大家都看得见」，CAS 是「没人的位置我先占，占失败就再试」，synchronized 是「这个位置已经有人了，那就排队，但只在这个位置排」。**

> [!note] 为什么 1.8 敢重新用 `synchronized`
> JDK 6 之后 `synchronized` 有了**偏向锁 → 轻量级锁 → 重量级锁**的升级路径，无竞争时几乎零成本；
> 而 1.7 的 `ReentrantLock` 是显式对象，每个 Segment 都要额外内存。
> **锁粒度细到「一个桶」之后，绝大多数锁根本不会竞争**，用 `synchronized` 更省、更简洁。
> 相关：[[4-多线程与内存模型]]、[[6-JUC并发工具]]。

---

## 四、`sizeCtl`：一个变量当三个用

> 视频："CHM 的 table 是**懒初始化**的，第一次 put 才创建；**sizeCtl 变量就是整个初始化和扩容的控制中心**：-1 表示初始化中，正数是扩容阈值，负数还代表扩容线程数。一个变量这么忙。"

### 4.1 懒初始化

```mermaid
flowchart TB
    A["new ConcurrentHashMap()"] --> B["table = null<br/>⭐ 不分配数组，省内存"]
    B --> C["第一次 putVal()"]
    C --> D["initTable()<br/>CAS 把 sizeCtl 从 0 改成 -1<br/>抢到者才执行初始化"]
    D --> E["创建默认容量 16 的 Node 数组"]
    E --> F["sizeCtl = 16 × 0.75 = 12<br/>（新的扩容阈值）"]
    F --> G["✅ 后续 put 直接走正常流程"]
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A,B,C,E,G step
    class D,F key
```

> [!tip] 💡 大白话
> **数组不是 new 的时候建的，是第一次真往里放东西时才建**——没用过的 Map 不白占内存；抢不到初始化权的线程就 `Thread.yield()` 让一让，等别人建好直接用。

### 4.2 `sizeCtl` 状态机

```mermaid
stateDiagram-v2
    direction TB
    state "未初始化：sizeCtl = 0" as S0
    state "初始化中：sizeCtl = -1" as S1
    state "正常服务：sizeCtl = 阈值 = 0.75 × 容量" as S2
    state "扩容中：sizeCtl 为负数（扩容戳 + 线程数）" as S3
    [*] --> S0
    S0 --> S1 : 首次 put → CAS 抢到 -1
    S1 --> S2 : initTable 完成 → 写入阈值
    S2 --> S3 : 元素数超过阈值 → 首个扩容线程 CAS 置负数
    S3 --> S3 : 其他写线程 helpTransfer → 线程数 +1
    S3 --> S2 : 最后一个搬运者收尾 → 写入新阈值
```

| `sizeCtl` 取值 | 含义 | 谁在改 |
|---|---|---|
| **0** | table 未初始化，用默认容量 16 | 构造后 |
| **> 0（未初始化时）** | 构造传入的初始容量（临时存放） | 构造函数 |
| **> 0（已初始化）** | ⭐ **扩容阈值** = 容量 × 0.75 | initTable / 扩容收尾 |
| **= -1** | **正在初始化** table | initTable 抢到 CAS 的线程 |
| **< -1** | ⭐ **正在扩容**，且编码了「扩容戳 + 参与线程数」 | addCount / helpTransfer |

> [!important] ⭐ 比视频更精确的一层
> 负数不只是「线程数」。JDK 8 实际把 `sizeCtl` **当两个 16 位字段用**：
> - **高 16 位 = resizeStamp**（由旧容量算出的「扩容代次标识」，保证不同轮次的扩容不会互相认领）
> - **低 16 位 = 参与扩容的线程数 + 1**
>
> 所以 `sizeCtl < -1` 的完整含义是：**「第 N 轮扩容正在进行，当前有 M 个线程在搬」**。
> 这也是为什么 helpTransfer 里要先用 `resizeStamp(n) << RESIZE_STAMP_SHIFT` 校验代次，不匹配就不帮忙。

> [!tip] 💡 大白话
> **sizeCtl 就像工地门口的一块牌子：写着「还没开工 / 正在打地基 / 正常使用中，满 12 个就要扩建 / 扩建中，已有 3 个工人在搬」——一块牌子管全流程，不用额外加锁。**

---

## 五、⭐ `putVal`：三条路径，能无锁就无锁

> 视频："put 方法就这三种情况：**能无锁就无锁**，空桶 CAS，非空桶才加锁，遇到别人在扩容还会主动帮忙。"

```mermaid
flowchart TB
    START["putVal(key, value)<br/>key/value 为 null 直接 NPE"] --> LOOP["for 自旋<br/>tab = table"]
    LOOP --> INIT{"① table 为空？"}
    INIT -->|"是：懒初始化"| IT["initTable()<br/>CAS 抢 sizeCtl = -1"]
    IT --> LOOP
    INIT -->|"否"| IDX["② i = (n - 1) 与 hash<br/>f = tabAt(tab, i)"]
    IDX --> EMPTY{"f == null ？"}
    EMPTY -->|"✅ 空桶"| CAS["<b>路径 A：CAS 无锁写入</b><br/>casTabAt(tab, i, null, newNode)"]
    CAS --> CASOK{"成功？"}
    CASOK -->|"是"| BREAK["跳出循环"]
    CASOK -->|"否：被抢先"| LOOP
    EMPTY -->|"❌ 非空"| MOVED{"③ f.hash == MOVED ？<br/>（桶头是 ForwardingNode）"}
    MOVED -->|"是：正在扩容"| HELP["<b>路径 B：helpTransfer</b><br/>加入搬运行列，不干等"]
    HELP --> LOOP
    MOVED -->|"否"| LOCK["<b>路径 C：synchronized(f)</b><br/>⭐ 只锁这个桶的头节点"]
    LOCK --> CHECK{"双重检查<br/>tabAt(tab, i) 仍是 f ？"}
    CHECK -->|"否（结构已变）"| LOOP
    CHECK -->|"是"| WALK["遍历链表 / 红黑树<br/>key 相同则覆盖 val<br/>否则<b>尾插</b>新节点"]
    WALK --> CNT["binCount 计数<br/>达到 8 → 尝试树化"]
    CNT --> BREAK
    BREAK --> ADD["④ addCount(1L, binCount)<br/>分散计数 + 检查是否触发扩容"]
    ADD --> DONE["✅ 完成"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class START,LOOP,INIT,IDX,EMPTY,MOVED,CHECK q
    class CAS,HELP,LOCK,BREAK,ADD,DONE key
    class IT,CASOK,WALK,CNT warn
```

> [!important] ⭐ 三条路径的本质区别
> | 路径 | 条件 | 同步手段 | 为什么 |
> |---|---|---|---|
> | **A 空桶** | `tabAt(i) == null` | **CAS（无锁）** | 只有一个线程能成功写进去，天然互斥，不需要锁 |
> | **B 扩容中** | 桶头 `hash == MOVED` | **helpTransfer（协作）** | 与其阻塞等别人搬完，不如一起搬，整体更快 |
> | **C 非空桶** | 桶内有链表/树 | **synchronized(桶头 f)** | 要改 `next` 指针或树结构，必须互斥；**但只影响同桶写者** |
>
> **哈希分布良好时，大多数 put 都落在空桶 → 大多数写入完全无锁。**

**源码骨架**（完整版见 [[1-集合框架]] §6.1）：

```java
final V putVal(K key, V value, boolean onlyIfAbsent) {
    if (key == null || value == null) throw new NullPointerException();  // ① 不允许 null
    int hash = spread(key.hashCode());                                   // ② 扰动 + 高位参与
    for (Node<K,V>[] tab = table;;) {
        Node<K,V> f; int n, i, fh;
        if (tab == null || (n = tab.length) == 0)
            tab = initTable();                                           // ③ 懒初始化
        else if ((f = tabAt(tab, i = (n - 1) & hash)) == null) {
            if (casTabAt(tab, i, null, new Node<K,V>(hash, key, value, null)))
                break;                                                   // ④ 路径 A：空桶 CAS
        }
        else if ((fh = f.hash) == MOVED)
            tab = helpTransfer(tab, f);                                  // ⑤ 路径 B：协助扩容
        else {
            synchronized (f) { /* ⑥ 路径 C：遍历 / 覆盖 / 尾插 / 树化 */ }
        }
    }
    addCount(1L, binCount);                                              // ⑦ 分散计数 + 触发扩容
    return null;
}
```

### 5.1 尾插法：为什么 1.8 不会再成环

```mermaid
flowchart LR
    subgraph J7["❌ 1.7 头插法"]
        A1["新节点插到链头"] --> A2["扩容迁移会<b>反转</b>顺序"]
        A2 --> A3["并发时两个线程交错<br/>→ 可能互相指回 → 成环"]
    end
    subgraph J8["✅ 1.8 尾插法"]
        B1["新节点挂到链尾"] --> B2["迁移时用 loHead/loTail<br/>hiHead/hiTail 尾插重建两条链"]
        B2 --> B3["⭐ 相对顺序保持不变<br/>→ 结构上不可能成环"]
    end
    J7 -->|"修复"| J8
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A1,A2,A3 bad
    class B1,B2,B3 ok
```

> [!tip] 💡 大白话
> **头插是「每次都把新人塞到队首」，搬家的过程中队形会被翻过来，两个人一起翻就乱套；尾插是「老老实实排到队尾」，搬家时顺序原样复制，怎么搬都不会绕回去。**

> [!note] 尾插法还带来一个额外好处
> 扩容拆分链表时，**低位链 / 高位链都保持了原链表的相对顺序**（`lastRun` 优化也是基于这一点），
> 既避免成环，又让扩容后的数据分布可预期。HashMap 1.8 同样改成了尾插。

---

## 六、⭐ `get`：全程无锁，代价是「弱一致性」

> 视频："get 操作是 CHM 最优雅的地方，**全程无锁**，秘诀就在于 Node 的 val 和 next 都是 volatile 修饰的，一个线程修改其他线程立刻可见，这就是所谓的**弱一致性**：读性能极高，但不保证读到的是绝对最新。"

```mermaid
flowchart LR
    A["get(key)"] --> B["① spread(hashCode)<br/>i = (n-1) 与 hash"]
    B --> C["② tabAt(tab, i)<br/>Unsafe.getObjectVolatile<br/>读到最新桶头"]
    C --> D{"桶头 e"}
    D -->|"e.hash == h 且 key 相等"| R["✅ 直接返回 e.val"]
    D -->|"e.hash < 0"| F{"是哪种特殊节点？"}
    F -->|"ForwardingNode（MOVED = -1）"| G["转发到<br/><b>nextTable</b> 上查找"]
    F -->|"TreeBin（TREEBIN = -2）"| H["走树的 find<br/>配合 lockState 读写锁"]
    D -->|"普通链表"| I["沿 volatile next 遍历"]
    G --> R2["✅ 返回结果"]
    H --> R2
    I --> R2
    R --> LOCK["⭐ 全程<b>不加锁</b><br/>不阻塞任何写线程"]
    R2 --> LOCK
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    class A,B,C,G,H,I step
    class R,R2,LOCK key
    class D,F q
```

| 保证可见性的三层 | 具体 |
|---|---|
| **桶数组元素** | `tabAt()` → `Unsafe.getObjectVolatile`，看到最新桶头引用 |
| **节点值** | `Node.val` 是 `volatile` |
| **链表结构** | `Node.next` 是 `volatile` |

> [!warning] ⚠️ 视频这里有一处概念需要校正
> 字幕把「volatile 立刻可见」直接说成「**这就是所谓的弱一致性**」，其实两者**不是因果关系**：
> - **volatile 解决的是「可见性」**——写完后别人能看到，不会读到陈旧缓存。
> - **弱一致性来自「读不与写互斥」**——因为 get 完全不加锁，遍历期间别的线程可能正在插节点、正在扩容，所以读到的可能是**某一瞬间的中间状态**，也可能看不到刚写入的值。
>
> 正确表述：**「靠 volatile 拿到可见性，靠不加锁换性能；二者合起来导致读是弱一致的」**。

> [!warning] 另一处校正：get 遇到 ForwardingNode 会「顺便帮忙搬」吗？
> 字幕说"如果 get 请求碰到 SWD 就直接去新数组找，**还会顺便帮忙搬**"——**JDK 8 里 get 不会帮忙扩容**。
> `ForwardingNode.find()` 只做一件事：**把读请求转发到 `nextTable` 上重新查**。
> 真正触发 `helpTransfer` 的是**写操作**（`putVal` / `remove` / `compute` 等）。
>
> | 操作 | 遇到 ForwardingNode |
> |---|---|
> | **get / containsKey（读）** | **只转发查找，不阻塞，不帮忙** |
> | **put / remove / compute（写）** | **helpTransfer 加入搬迁** |
>
> 这正是设计意图：**读的路径要尽可能短，绝不让它承担写的工作。**

> [!tip] 💡 大白话
> **读的人不用敲门也不排队，隔着玻璃看货架；有人正在搬货架时，玻璃上贴了张纸条「货已搬到新仓库」，他照着纸条去新仓库看就行——但他不会放下自己的事去帮着搬。**

> [!success] 为什么读多写少场景吞吐量能甩 Hashtable 几条街
> Hashtable：**读也要抢那把全局锁**；CHM：**读零同步、纯内存访问**。
> 在缓存、配置表、元数据字典这类「读 99%、写 1%」的场景，差距是数量级的。

---

## 七、⭐ 扩容：蚂蚁搬家式的多线程协作

> 视频："当元素超过阈值就要扩容，CHM 的扩容是**蚂蚁搬家式**的，多个线程一起来各搬一段，互不干扰；每搬完一个桶就放个 **ForwardingNode 指示牌**，告诉别人已迁走、去新仓库找……这就是 **helpTransfer 机制**。"

### 7.1 协作搬迁全流程

```mermaid
sequenceDiagram
    participant T0 as 线程 A（首个发现超阈值）
    participant CTL as sizeCtl
    participant IDX as transferIndex（任务领取处）
    participant T1 as 线程 B（写操作撞上 FWD）
    participant OLD as 旧 table
    participant NEW as nextTable
    participant TR as get 读线程

    T0->>CTL: CAS 置为负数（扩容戳 + 线程数）
    T0->>NEW: 创建新数组，容量翻倍
    T0->>IDX: CAS 领取一段桶区间（stride，最小 16）
    T1->>OLD: put 命中桶 i，发现桶头是 FWD
    T1->>CTL: helpTransfer → 线程数 +1
    T1->>IDX: 领取另一段桶区间
    Note over T0,T1: ⭐ 各搬各的区间，互不干扰
    T0->>OLD: 搬完一段 → setTabAt(tab, i, fwd)
    T1->>OLD: 搬完一段 → setTabAt(tab, j, fwd)
    TR->>OLD: get 命中 FWD
    OLD-->>TR: 转发到 nextTable 查找（不阻塞、不帮忙）
    T1->>CTL: 搬完退出 → 线程数 -1
    T0->>CTL: 最后一个线程收尾
    T0->>OLD: table = nextTable；sizeCtl = 新阈值
    Note over CTL,NEW: ✅ 扩容完成，旧数组等待 GC
```

> [!tip] 💡 大白话
> **不是「停工半小时，一个搬运工把整仓库搬完」，而是「来一个工人就领 16 个货架，各搬各的，搬完插个牌子；谁路过看见牌子，就知道去新仓库找东西」。**

### 7.2 ForwardingNode：一个占位符解决读写两件事

```mermaid
flowchart TB
    FWD["<b>ForwardingNode</b><br/>hash = MOVED = -1<br/>持有 nextTable 引用"] --> A["① 标记<br/>这个桶已经搬完了"]
    FWD --> B["② 转发读<br/>get 遇到它 → find() 去 nextTable 查"]
    FWD --> C["③ 触发写协作<br/>put/remove 遇到它 → helpTransfer"]
    A --> R["⭐ 扩容期间<br/><b>读不阻塞、写不空等</b>"]
    B --> R
    C --> R
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class FWD key
    class A,B,C,R ok
```

### 7.3 为什么不重新计算 hash

> 视频："原来不是重新计算 hash，而是用 **hash 与 oldCap 判断去高位还是低位**，利用位运算效率太高了，而且拆分后链表的相对顺序不变。"

```mermaid
flowchart TB
    OLD["旧容量 n = 16<br/>索引 = hash 与 15（看低 4 位）"] --> NEW["新容量 32<br/>索引 = hash 与 31（看低 5 位）"]
    NEW --> DIFF["⭐ 差别只有 1 个 bit<br/>即第 5 位（值 = oldCap = 16）"]
    DIFF --> CALC["对每个节点算 runBit = hash 与 oldCap"]
    CALC --> Q{"runBit == 0 ？"}
    Q -->|"是（该位为 0）"| LO["<b>低位链 loHead/loTail</b><br/>放到 newTab 的 i（原位）"]
    Q -->|"否（该位为 1）"| HI["<b>高位链 hiHead/hiTail</b><br/>放到 newTab 的 i + oldCap"]
    LO --> KEEP["两条链都用<b>尾插</b>构建<br/>✅ 相对顺序不变"]
    HI --> KEEP
    KEEP --> FAST["✅ 不看新容量、不重算 hash<br/>✅ 只看一个 bit，O(n) 扫一遍即完成"]
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class OLD,NEW,DIFF,CALC step
    class Q q
    class LO,HI,KEEP,FAST key
```

**举例**（旧容量 16，节点 hash = 21 = `10101`）：

| 计算 | 结果 | 去向 |
|---|---|---|
| 旧索引 `21 & 15` | `5` | 旧桶 5 |
| `21 & 16` | `16 ≠ 0` | ⭐ **进高位链** |
| 新索引 | `5 + 16 = 21` | 新桶 21（恰好等于 `21 & 31`） |

> [!tip] 💡 大白话
> **容量翻倍就是「门牌号多读一位」，所以每个行李箱只看自己编号新多出来的那一位是 0 还是 1，就能决定留原地还是搬到 +16 的位置——完全不用重新算一遍号码。**

> [!important] 1.7 vs 1.8 扩容对照
> | | **JDK 1.7** | **JDK 1.8** |
> |---|---|---|
> | 谁搬 | **单线程**持段锁搬，其他线程阻塞 | ⭐ **多线程协作**，写线程路过就帮忙 |
> | 读请求 | 可能受影响 | ⭐ **FWD 转发，全程不阻塞** |
> | 链表迁移 | 头插、顺序反转、有成环风险 | ⭐ 尾插、顺序不变、不成环 |
> | 任务分配 | 无 | ⭐ `transferIndex` CAS 认领 stride 区间 |

---

## 八、链表 ⇄ 红黑树，与 TreeBin 的 lockState

> 视频："链表长到 8 就变树，短到 6 就变回链表，**8 和 6 之间留了缓冲，避免频繁转换**……**TreeBin 的 lockState 用一个 int 就实现了读写锁**，也是一个巧妙的点。"

### 8.1 状态转换

```mermaid
stateDiagram-v2
    direction LR
    state "链表（查询 O(n)）" as LIST
    state "TreeBin 红黑树（查询 O(log n)）" as TREE
    state "优先扩容（容量不足 64）" as RESIZE
    [*] --> LIST
    LIST --> TREE : 链表长度达到 8 且容量不小于 64
    LIST --> RESIZE : 长度达到 8 但容量不足 64
    RESIZE --> LIST : 桶变多，冲突自然缓解
    TREE --> LIST : 删除导致节点数降到 6 及以下
    TREE --> TREE : 节点数为 7 时保持不变（缓冲带）
```

| 阈值 | 值 | 作用 |
|---|---|---|
| `TREEIFY_THRESHOLD` | **8** | 链表长度达到 8 时调用 `treeifyBin` |
| `MIN_TREEIFY_CAPACITY` | **64** | 容量不足 64 时**优先扩容**，不树化 |
| `UNTREEIFY_THRESHOLD` | **6** | 树节点 ≤ 6 时退回链表 |

> [!important] 为什么 8 和 6 之间要留缓冲带
> 如果「降到 7 就退化」，那么 `8 → 树化 → 删一个 7 → 退化 → 加一个 8 → 又树化`，会在 7~8 之间**反复抖动**；树化和退化都要重建结构，不便宜。
> **留 1 个节点的中间地带 = 用一点空间换稳定**（典型的滞回设计）。
>
> 8 这个数来自**泊松分布**：理想哈希下链表长度达到 8 的概率约**亿分之六**，真发生说明哈希分布异常，用树兜底。完整推导见 [[了解一下：ConcurrentHashMap（详细整理版）]] §3.2 与 [[1-集合框架]] §3.1。

> [!note] 与姊妹篇的口径差异（别被 8 还是 9 绕进去）
> 姊妹篇写「链表长度 **> 8**」，本篇写「**达到 8**」——源码判断是 `binCount >= TREEIFY_THRESHOLD - 1`（`TREEIFY_THRESHOLD = 8`），`binCount` 是否计入新插入节点、不同 JDK 小版本表述略有出入。
> **面试按「阈值 8 + 容量至少 64」回答即可**，真正容易被追问的是「为什么还要 ≥64」（容量小时扩容比树化更根本），不是 8 与 9 的一字之差。

> [!tip] 💡 大白话
> **8 和 6 之间那段「谁都不动」的空隙，就像空调的温控回差——不然温度一到 26 度就开机、降 0.1 度又停机，一晚上能开关几百次。**

### 8.2 `TreeBin.lockState`：一个 int 当读写锁

```mermaid
flowchart TB
    TB["<b>TreeBin</b>（桶头节点）<br/>hash = TREEBIN = -2<br/>持有 root / first / waiter"] --> LS["volatile int <b>lockState</b><br/>用不同 bit 位同时表示 3 种状态"]
    LS --> W["WRITER 位<br/>有线程正在写树"]
    LS --> WA["WAITER 位<br/>有写者在等"]
    LS --> RD["READER 计数<br/>当前有多少线程在走树查找"]
    RD --> PATH{"读线程 find() 时<br/>lockState 里有 WRITER/WAITER 吗？"}
    W --> PATH
    WA --> PATH
    PATH -->|"没有（无写者）"| T["CAS 加 READER → 走<b>红黑树</b>查找<br/>O(log n)，结束后 CAS 减回"]
    PATH -->|"有（写正在进行）"| L["⭐ 改走 <b>first 双向链表</b>遍历<br/>不阻塞、不等待写锁"]
    T --> R["✅ 读几乎永远不因写而阻塞"]
    L --> R
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    class TB,LS,W,WA,RD key
    class PATH q
    class T,L,R ok
```

> [!important] 为什么树桶不直接 `synchronized(桶头)`
> 普通链表桶用 `synchronized(f)` 就够了；但**红黑树写操作可能触发旋转、重染色，耗时更长**，如果读也被同一把锁挡住，热点桶会迅速退化成串行。
> 所以 TreeBin 自己实现了一套 **CAS + volatile int 位状态的轻量读写锁**：
> - **读多**：CAS 加读计数走树；
> - **有写者**：读降级走 `first` 链表（线性但**不阻塞**）；
> - **写**：置 WRITER 位，等读计数归零后再改树。
>
> **一个 int = 一个读写锁，这是 CHM「能不阻塞就不阻塞」哲学的极致体现。**

> [!tip] 💡 大白话
> **普通桶是「有人改东西就锁门」，树桶更讲究：平时大家随便进（读），真有人要挪书架（写）时，后来的人不傻等，改走旁边的备用通道（链表）绕过去看。**

---

## 九、⭐ `size()`：分散计数与「近似快照」

> 视频："高并发下计数也是个瓶颈，CHM 借鉴了 LongAdder 的思路，用 **baseCount 加 CounterCell 数组**来分散竞争……就像超市人太多，开多个收银台，各排各的队，最后求和……虽然不精确，但性能极高。"
>
> ⚠️ 视频结尾那句「**size 方法返回的就是这样一个近似快照，不能用于精确的业务判断**」是本节最重要的结论。

```mermaid
flowchart TB
    A["addCount(delta)"] --> B{"counterCells 为空<br/>且 CAS baseCount 成功？"}
    B -->|"✅ 无竞争，快速路径"| C["baseCount += delta<br/>一次 CAS 搞定"]
    B -->|"❌ 有竞争"| D["启用 <b>CounterCell[]</b><br/>（@Contended 防伪共享）"]
    D --> E["按线程 probe 哈希<br/>选一个 cell 槽位"]
    E --> F["CAS 更新该 cell.value"]
    F --> G{"CAS 失败？"}
    G -->|"是"| H["换槽 / 扩容 cells / 再试<br/>（把热点摊开）"]
    H --> E
    G -->|"否"| I["✅ 完成"]
    C --> S["<b>sumCount()</b><br/>= baseCount + Σ cells[i].value"]
    I --> S
    S --> SZ["size() → (int) sumCount()<br/>⚠️ 可能溢出"]
    S --> MC["⭐ mappingCount() → long<br/>推荐，不会截断"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef fast fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef slow fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class A,B q
    class C,S,MC fast
    class D,E,F,G,H,I,SZ slow
```

| 要点 | 说明 |
|---|---|
| **为什么不用一个变量** | 所有线程争同一个 `size` 变量 → 避开「整表锁」却造出「**计数器锁**」，瓶颈只是换了个地方 |
| **解法** | `baseCount`（无竞争时）+ `CounterCell[]`（有竞争时按线程分散） |
| **`sumCount()` 的代价** | 遍历所有 cell 求和，**这个遍历不是原子的**——期间其他线程仍在改 |
| **`size()` 的语义** | ⚠️ **某一瞬间的近似值（estimate）**，不是精确快照 |
| **精确计数怎么办** | **不能靠 CHM 自身**；要么改用 `LongAdder` 自行维护并接受与 Map 的一致性缺口，要么引入外部同步 |

> [!note] 一处措辞校正：不是「CHM 借鉴 LongAdder」
> 两者都是 **JDK 8 由 Doug Lea 引入**，且**共同继承自 `Striped64`**（共享 `base + cells` 的分散竞争框架）。
> 更准确的说法是：**CHM 的 `addCount/sumCount` 与 `LongAdder` 是同一套思想的两种应用**。
> 详见 [[6-JUC并发工具]]。

> [!danger] ⚠️ 工程红线
> **`if (map.size() == 0) { ... }`、`size() > 阈值就限流`、用 `size()` 做分页总数——全是错的。**
> 并发下 `size()` 只能用于**监控、日志、估算**，**绝不能用于业务判断或控制流**。

> [!tip] 💡 大白话
> **超市开 10 个收银台，各收各的钱；店长想算今天营业额，得挨个数一遍——数的时候还有人在结账，所以这个总数只是「差不多」。**

---

## 十、三个坑与「12 字真言」

> 视频结尾："NO 值、复合操作不原子、迭代时数据变化，原来都是设计使然……**记住『不闹不精确，用原子方法不递归』，这 12 字真言能保你平安**。"
> （ASR 严重失真，按前文三个坑还原的推测口诀见 [附录 A](#附录-a语音转写asr勘误对照)。）

```mermaid
flowchart TB
    subgraph P["⚠️ 三个坑（都是性能的代价，不是 bug）"]
        P1["① 不允许 null<br/>key/value 为 null 直接 NPE"]
        P2["② 复合操作不原子<br/>containsKey + put 有竞态"]
        P3["③ 迭代弱一致<br/>遍历期间可能看到部分更新"]
    end
    subgraph W["✅ 正确做法"]
        W1["用 Optional / 哨兵值<br/>或 putIfAbsent 表达缺失"]
        W2["用原子复合方法<br/>computeIfAbsent / compute / merge<br/>putIfAbsent / replace"]
        W3["接受弱一致、不加锁、不抛 CME<br/>需要快照自行复制"]
    end
    P1 --> W1
    P2 --> W2
    P3 --> W3
    W1 --> M["<b>口诀（还原版）</b><br/>不 null · 不精确 · 用原子方法 · 不依赖迭代"]
    W2 --> M
    W3 --> M
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef key fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class P1,P2,P3 bad
    class W1,W2,W3 ok
    class M key
```

| 坑 | 症状 | 根因 | 正确做法 |
|---|---|---|---|
| **不允许 null** | `put(null, v)` / `put(k, null)` 抛 NPE | 并发下 `get` 返回 null 有**二义性**（不存在？还是值为 null？），而 `containsKey + get` **不是原子的**，无法可靠区分 | 用 `Optional`/哨兵值表达缺失；详见姊妹篇 §7.3 |
| **复合操作不原子** | `if (!containsKey(k)) put(k, v)` 中 `v` 被算两次、结果被覆盖 | ⭐ **CHM 只保证「单次方法调用」原子，不保证「多次调用组合」原子** | `computeIfAbsent` / `compute` / `merge` / `putIfAbsent` / `replace` |
| **迭代弱一致** | 遍历时数据变了，可能看到也可能看不到；**不抛 CME** | 迭代器沿当时的 `next` 指针走，没有快照、没有锁 | 直接遍历即可；需要稳定快照时自行 `new ArrayList<>(map.entrySet())` |

```java
// ❌ 经典 check-then-act 竞态
if (!map.containsKey(key)) {
    map.put(key, createValue());   // 两个线程可能都通过检查
}

// ✅ 原子复合操作
map.computeIfAbsent(key, k -> createValue());
```

> [!important] ⭐ 一句话记住
> **「坑」的另一面是「特性」**：正因为**读不加锁**才有弱一致，正因为**计数分散**才有 size 不精确，正因为**禁止 null** 才能给出可靠的 get 语义。
> **这些不是缺陷，是为了高吞吐主动付的代价**——理解原理后，就不会再误用。

> [!tip] 💡 大白话
> **CHM 保证「你每一次单独按按钮都安全」，但不保证「连按三个按钮中间没人插队」；想要连按的效果，就用一个自带连招的按钮（computeIfAbsent）。**

---

## 十一、怎么选：一句话决策树

```mermaid
flowchart TB
    Q0{"有并发写吗？"} 
    Q0 -->|"没有：单线程 / 线程封闭"| HM["✅ <b>HashMap</b><br/>最快、允许 null"]
    Q0 -->|"有"| Q1{"需要 key 有序 / 范围查询？"}
    Q1 -->|"是"| SKIP["✅ <b>ConcurrentSkipListMap</b><br/>跳表，O(log n)，并发有序"]
    Q1 -->|"否"| Q2{"读多写少？"}
    Q2 -->|"是（缓存 / 配置 / 元数据）"| CHM["⭐ <b>ConcurrentHashMap</b><br/>并发场景默认首选"]
    Q2 -->|"写极多 / 需要强一致"| Q3{"能接受读极多写极少吗？"}
    Q3 -->|"是"| COW["CopyOnWrite 系列<br/>或外部加锁"]
    Q3 -->|"否"| LOCK["重新评估：显式锁 / 分库分片 / 消息队列"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef warn fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class Q0,Q1,Q2,Q3 q
    class HM,SKIP,CHM,COW ok
    class LOCK warn
```

| 场景 | 选择 | 理由 |
|---|---|---|
| 单线程、局部变量 | `HashMap` | 无同步开销，语义最宽松（允许 null） |
| **并发、读多写少** | ⭐ **`ConcurrentHashMap`** | 读无锁、写桶级锁，吞吐最高 |
| 并发 + 需要排序/范围查询 | `ConcurrentSkipListMap` | 跳表保证有序，代价是 O(log n) |
| 全表锁的 `Hashtable` | ❌ 不要再用 | 读读都互斥，早已淘汰 |
| `Collections.synchronizedMap` | ⚠️ 谨慎 | 迭代仍要手动加锁，高并发下性能差 |

> [!tip] 💡 大白话
> **没人抢就用普通柜子（HashMap），很多人一起用就用带独立小锁的柜子（CHM），还要按编号排好顺序就用带索引的柜子（ConcurrentSkipListMap）。**

---

## 十二、设计动机总表 & 面试速查

```mermaid
flowchart LR
    A["<b>① 能不加锁就不加</b><br/>volatile 读 + CAS 空桶写"] --> B["<b>② 加锁也要最小</b><br/>synchronized 只锁桶头"]
    B --> C["<b>③ 串行也要变并行</b><br/>协作扩容 + 分散计数"]
    C --> D["⭐ 一句话：<br/><b>以最小的锁粒度<br/>换最大的并发性能</b>"]
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef goal fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class A,B,C step
    class D goal
```

| 机制 | 解决什么问题 | 手段 | 付出的代价 |
|---|---|---|---|
| **桶级锁 + CAS** | HashMap 无保护、Hashtable 太慢 | 空桶 CAS、非空桶锁头节点 | 热点桶仍竞争 |
| **`sizeCtl`** | 初始化与扩容需要全局协调 | 一个 volatile int 编码多种状态 | 实现复杂、难读 |
| **volatile 三件套** | 读也要加锁 | `val`/`next`/`tabAt` 可见性 | **弱一致性** |
| **尾插法** | 1.7 并发扩容成环 | 保持相对顺序 | —— |
| **FWD + helpTransfer** | 扩容期间吞吐骤降 | 多线程搬 + 读转发 | 实现复杂 |
| **`hash & oldCap`** | 重新哈希开销 | 只看 1 个 bit | —— |
| **8 / 6 缓冲带** | 树化/退化抖动 | 滞回区间 | —— |
| **TreeBin.lockState** | 树桶写锁阻塞读 | CAS 读写锁 + 链表降级读 | 实现最复杂的一处 |
| **CounterCell** | 单计数器成热点 | 分散 CAS + 求和 | **`size()` 近似、不精确** |
| **禁止 null** | get 二义性 | 直接 NPE | 使用不便 |

### 面试高频追问（按本篇重点排序）

| 追问 | 答题要点 |
|---|---|
| **CHM 怎么保证线程安全？** | 三把利剑：① 读无锁（volatile）② 空桶 CAS ③ 非空桶 `synchronized(桶头)`；再加 sizeCtl 协调初始化/扩容 |
| **1.7 和 1.8 最大区别？** | **锁粒度**：1.7 Segment（默认 16 段，ReentrantLock，并发上限 16）→ 1.8 单桶头节点 + CAS；且 1.8 支持协作扩容、树化 |
| **`sizeCtl` 有几种含义？** | 0 未初始化；>0 扩容阈值（0.75n）；-1 初始化中；<-1 扩容中（高 16 位扩容戳 + 低 16 位线程数） |
| **put 有哪几条路径？** | ① table 空 → initTable ② 空桶 → CAS ③ 桶头 MOVED → helpTransfer ④ 非空桶 → synchronized 尾插/覆盖；最后 addCount |
| **为什么 1.8 用尾插？** | 头插在并发扩容时会反转链表顺序导致成环 → get 死循环 CPU 100%；尾插保持相对顺序，结构上不可能成环 |
| **读为什么不加锁？** | `Node.val`/`next` volatile + `tabAt` 的 `getObjectVolatile` 保证可见性；不加锁的代价是**弱一致性** |
| **扩容时还能读吗？** | ✅ 能，且不阻塞。`ForwardingNode` 转发到 `nextTable`；**get 不会 helpTransfer，只有写操作才帮忙** |
| **扩容为什么不用重新 hash？** | 容量翻倍后新索引只多一个高位，`hash & oldCap` 为 0 留原位、非 0 去 `i + oldCap`，链表一分为二 |
| **树化条件？为什么退化是 6？** | 长度达 8 且容量 ≥ 64（不足 64 先扩容）；6 与 8 之间留缓冲带防抖动 |
| **TreeBin.lockState 是什么？** | TreeBin 用 `volatile int` 的位状态 + CAS 实现轻量读写锁；有写者时读降级走 `first` 链表，读几乎不因写阻塞 |
| **`size()` 精确吗？** | ❌ 近似值。`baseCount + CounterCell[]` 分散计数，求和期间仍在变；推荐 `mappingCount()`（long 不溢出） |
| **和 LongAdder 什么关系？** | 同源于 JDK 8 的 `Striped64`，共享 base + cells 思想（不是「CHM 借鉴 LongAdder」） |
| **CHM 完全线程安全吗？** | ⚠️ 只保证**单方法原子**；`containsKey + put` 有竞态 → 用 `computeIfAbsent` / `merge` |
| **为什么不允许 null？** | get 的二义性 + 并发下 `containsKey` 与 `get` 无法原子组合 |
| **什么时候不用 CHM？** | 单线程用 HashMap；要有序用 ConcurrentSkipListMap；需要强一致快照/精确计数要另设计 |

---

## 附录 A：语音转写（ASR）勘误对照

> 原稿错误集中在**技术名词的音译**上。阅读 [[ConcurrentHashMap特点解析]] 原始字幕时对照此表。

| 原稿（错） | 正确 | 出现位置 |
|---|---|---|
| **car / cow** | **CAS**（Compare And Swap） | "用 car 加 synchronized"、"cow 负责无锁的乐观写入" |
| **return block** | **ReentrantLock**（1.7 的 Segment 继承它） | "替代了 JDK7 的 return block" |
| **size，CTRL / CTRL 变量** | **`sizeCtl`** | "size，CTRL 变量就是控制中心" |
| **一是初始化** | **-1 表示初始化中** | "一是初始化正数是扩容阈值" |
| **SWD / SWD 指示牌** | **ForwardingNode**（FWD，`hash = MOVED = -1`） | "每搬完一个桶就放个 SWD 指示牌" |
| **新调查 / 新仓库** | **新数组 `nextTable`** | "去新仓库找"、"直接去新调查" |
| **help transfer / 顺便帮忙搬** | **helpTransfer**（且只有**写操作**才触发） | "这就是 help transfer 机制" |
| **old cap** | **`oldCap`（旧容量 n）** | "hash 与 old cap 判断" |
| **node 的 well 和 next** | **`Node.val` 和 `Node.next`**（均 volatile） | "node 的 well 和 next 都是 volatile" |
| **TRIBEAN / TRIBEAN 的 lock state** | **`TreeBin.lockState`** | "TRIBEAN 的 lock state 用一个 int 实现读写锁" |
| **长到八就变数** | **长度达到 8 就树化**（且容量 ≥ 64） | "链表长到八就变数" |
| **long adder** | **`LongAdder`**（更准确：共同继承 `Striped64`） | "CHM 借鉴了 long adder 的思路" |
| **base count / counter cell / sell** | **`baseCount` / `CounterCell` / cell** | "把每个收银台的钱加一起" |
| **NO 值** | **null 值**（CHM 不允许 null） | "NO 值复合操作不原子" |
| **不闹不精确，用原子方法不递归** | ⚠️ **推测还原**："**不 null、不精确、用原子方法、不依赖迭代**"（对应前文三坑），**非原话** | 结尾「12 字真言」 |
| **枷锁 / 加锁** | **加锁**（ASR 把"加"识别成"枷"） | "最直接的办法就是枷锁" |
| **hh map / HASHMAP** | **HashMap** | 全文多处 |
| **A 指向 B、B 又指向 a** | 描述 **1.7 头插并发扩容成环** | "这 A 指向 B、B 又指向 a，get 操作不就永远转不出去了吗" |
| **concurrensklist map** | **`ConcurrentSkipListMap`** | "要排序就 concurrensklist map" |
| **DOUGLA / WBLEL 大师** | **Doug Lea**（JSR-166 / JUC 主要设计者） | 结尾致谢 |
| **读吧性能极高** | **读吧 / 读的性能极高** | "读吧性能极高" |
| **NO 值复合操作** | **null 值**、复合操作不原子、迭代弱一致（三个坑并列） | 结尾 |

---

## 附录 B：30 秒速查

> [!abstract] 记住这 12 句
> 1. **HashMap 并发会把结构搞坏**——1.7 头插成环 → get 死循环 → **CPU 100%**；1.8 不成环但仍丢数据。
> 2. 锁粒度演进：**全表锁 → 16 段 Segment → 单个桶**；并发度从 1 → 16 → 桶数量级。
> 3. **三把利剑**：volatile 管可见性、CAS 管空桶写、synchronized 只锁桶头。
> 4. **table 懒初始化**；`sizeCtl` 一个变量管初始化、阈值、扩容线程数（高 16 位扩容戳 + 低 16 位线程数）。
> 5. **put 三条路径**：空桶 CAS / 非空桶锁桶头 / 遇 FWD 就 helpTransfer。
> 6. **尾插法**保持相对顺序，是「不再成环」和「扩容拆分不乱序」的共同前提。
> 7. **get 全程无锁**，靠三层 volatile；代价是**弱一致性**（可见性 ≠ 弱一致，别混为一谈）。
> 8. **扩容蚂蚁搬家**：stride 认领 + FWD 占位 + helpTransfer；**get 只转发不帮忙**。
> 9. **不重新 hash**：`hash & oldCap` 一个 bit 决定留原位还是 `+oldCap`。
> 10. **8 上树 / 6 下树**，中间留缓冲；容量 < 64 时优先扩容；TreeBin 用 `lockState` 实现轻量读写锁。
> 11. **`size()` 是近似值**（baseCount + CounterCell，同源于 `Striped64`），**不能用于业务判断**；用 `mappingCount()`。
> 12. ⭐ **只保证单方法原子**：复合操作用 `computeIfAbsent` / `merge`；**读多写少场景 CHM 是首选**。

> [!tip] 三个最容易被追问到底的点
> ① **`sizeCtl` 负数的完整编码**（多数人只答得出「线程数」）
> ② **get 遇到 FWD 到底帮不帮忙**（答「帮忙」就错了）
> ③ **尾插法为什么同时解决了成环和扩容顺序两个问题**

---

> 关联：[[了解一下：ConcurrentHashMap（详细整理版）]]（同主题入门篇）· [[1-集合框架]]（§三/§四 HashMap 机制、§六 CHM 要点）· [[4-多线程与内存模型]]（volatile / CAS 语义）· [[6-JUC并发工具]]（LongAdder / Striped64）
> 原始字幕稿：[[ConcurrentHashMap特点解析]]
> 返回 → [[0.1-JUC核心类结构总览图.md]]
