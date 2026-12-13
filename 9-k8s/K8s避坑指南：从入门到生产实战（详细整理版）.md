---
title: "K8s 避坑指南：从入门到生产实战（详细整理版）"
type: obsidian-note
chapter: "9-k8s · 核心概念与生产排障"
source: "K8s避坑指南：从入门到生产实战.md"
created: 2026-12-13
status: 已完成
tags:
  - k8s
  - 云原生
  - pod
  - deployment
  - service
  - ingress
  - rbac
  - 排障
  - 视频笔记
视频来源: "https://www.bilibili.com/video/BV1qcuP6hEBV/"
来源作者: onedayhigh
原视频日期: 2026-08-04
视频时长: "约 17 分钟"
---

# ⚓ K8s 避坑指南：从入门到生产实战（详细整理版）

> [!abstract] 本篇重点
> - ==Docker 解决「怎么打包」，K8s 解决「怎么管一堆容器」==：调度、自愈、扩容、滚动更新。
> - ==声明式管理是全篇地基==：你说「我要 3 个副本」，控制器循环保证「始终有 3 个在跑」。
> - ==控制面四件套 + 工作节点三角色==：`API Server / etcd / Scheduler / Controller Manager` + `kubelet / Container Runtime / kube-proxy`。
> - ==Pod 才是最小部署单位，不是容器==；共享网络命名空间与存储卷，典型多容器场景是 sidecar。
> - ==三个探针不配就是生产事故高发区==：liveness 防假死、readiness 防 500、startup 防慢启动被误杀。
> - ==Deployment → ReplicaSet → Pod== 三级；滚动更新靠 `maxUnavailable` / `maxSurge`，回滚用 `kubectl rollout undo`。
> - ==Service 给稳定入口，Ingress 给外部城门==；label selector 对不上是排障高频问题。
> - ==requests 决定能不能调度，limits 决定最多能用多少==；不设 requests 就是 BestEffort，内存不够第一个被驱逐。
> - ==RBAC 最小权限是安全第一铁律==：别让生产应用用 default ServiceAccount + cluster-admin。
> - ==六步排障法==：`get → describe → logs → exec → top → events`，**Events 是金矿**。

> [!note] 大白话
> **K8s 像个超级智能的港口管理系统：容器是集装箱，你只管下订单（声明「我要运这些货」），它负责安排泊位、坏了换箱、货量大了加船，你不用自己一个个搬箱子。**

> [!info] 导航与来源
> - 原始字幕稿：[[K8s避坑指南：从入门到生产实战]]（语音转写错漏极多，`kubectl` 被识别成七八种样子，务必对照 [[#附录 A：语音转写（ASR）勘误对照|附录 A]]）
> - **本目录配套笔记**（按主题互链）：[[2-系统架构总览]]（六层架构）、[[0-K8s网络请求全过程]]（kube-proxy / iptables / flannel 包级流转）、[[3-入口层-Nginx-Ingress-Gateway]]（Ingress Controller）、[[1-SpringBoot上K8s与入口证书管理]]（TLS / cert-manager / 配置分层）、[[4-状态型中间件上不上K8s]]（有状态与 PV）、[[5-106服务梳理与K8s迁移规划]]、[[6-实战-业务上k3s与对接Docker中间件]]
> - 同系列整理版：[[2-单机被打爆后，我才读懂 Nginx（详细整理版）]]（接入层）、[[高并发系统设计（详细整理版）]]
> - ⭐ **前传 / Docker 基础篇**：[[Docker编排到底难在哪？（详细整理版）]]（BV1AZhF6pEzC，08-27，约 18:42）——补齐本篇学习路径第①步「Docker 基础」：三大内核魔法、Dockerfile、网络/存储/Compose、编排五大核心问题。
> - ⭐ **进阶篇（另一条视频）**：[[K8s从入门到精通：港口隐喻全解（详细整理版）]]（BV1EZuA6YEno，约 24 分钟，`apply` 全链路 / 网络三层 / 调度三步 / StatefulSet / PDB / 可观测性 / Helm）
> - ⭐ **配套概念字典**：[[K8s从入门到实战：22个核心概念一次讲透（详细整理版）]]——其原始字幕 [[K8s从入门到实战：22个核心概念一次讲透]] 与本篇字幕是**同一视频的两次上传、逐行相同的转写**（BV1wWuF6FE8w / BV1qcuP6hEBV，同为 onedayhigh 2026-08-04）；该篇按 22 张概念卡片 + 症状反查组织，与本篇叙事主线互补，不必重复学。
> - **定位**：本篇是 ==K8s 核心概念全景 + 生产事故分诊手册==，负责把「架构 → Pod → 工作负载 → 网络 → 配置存储 → 安全 → 排障」串成一条线；具体集群实测与命令细节以本目录各篇为准。

## 本篇导航

- [[#〇、一图看全貌：控制面、节点与请求链路]]
- [[#一、起点：单机 Docker Compose 为什么原地爆炸]]
- [[#二、K8s 是什么：港口系统与声明式管理]]
- [[#三、架构：控制面四件套 + 工作节点三角色]]
- [[#四、Pod：最小部署单位、生命周期与三个探针]]
- [[#五、Deployment：副本、滚动更新与一键回滚]]
- [[#六、Service 与 Ingress：内部通信与外部城门]]
- [[#七、配置与存储：ConfigMap / Secret / PV / PVC]]
- [[#八、生产事故高发区：五大典型故障分诊]]
- [[#九、资源与 QoS：requests 和 limits 到底管什么]]
- [[#十、安全护栏：RBAC 与最小权限]]
- [[#十一、六步排障法与全篇主线收束]]
- [[#十二、学习路径五步走]]
- [[#十三、落地对照：和 106 k3s 环境的关系]]
- [[#十四、面试 / 复盘速查]]
- [[#附录 A：语音转写（ASR）勘误对照]]
- [[#附录 B：命令速查表]]
- [[#附录 C：30 秒速查]]
- [[#附录 D：术语中英对照]]

---

## 〇、一图看全貌：控制面、节点与请求链路

```mermaid
flowchart TB
    U["用户 / kubectl / Dashboard"] --> API
    subgraph CP["🎛 控制面 Control Plane（指挥塔）"]
        direction TB
        API["<b>API Server</b><br/>集群唯一入口"]
        ETCD[("etcd<br/>唯一真相来源")]
        SCH["Scheduler<br/>给新 Pod 找家"]
        CM["Controller Manager<br/>一堆 24h 值班的监工"]
        API --- ETCD
        API --- SCH
        API --- CM
    end
    subgraph NODE["⚙ 工作节点 Worker Node（码头）"]
        direction TB
        KL["kubelet<br/>巡检员：盯容器状态"]
        CR["Container Runtime<br/>工人：拉镜像 / 启停容器"]
        KP["kube-proxy<br/>网络管家：维护转发规则"]
        P1["Pod A"] 
        P2["Pod B"]
        KL --> CR
        CR --> P1
        CR --> P2
        KP -.->|"Service 流量转发"| P1
        KP -.-> P2
    end
    API -->|"下发指令 / 收状态"| KL
    KL -.->|"上报状态"| API
    classDef cp fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef nd fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class U,API,ETCD,SCH,CM cp
    class KL,CR,KP,P1,P2 nd
```

> [!tip] 💡 大白话
> **指挥塔只下命令不搬货，码头只干活不做决策，两边全靠中间那个「总调度台」API Server 传话。每层只做一件事，组合起来威力巨大。**

---

## 一、起点：单机 Docker Compose 为什么原地爆炸

> 视频开场："我之前就是这么部署的：一台机器，Docker Compose 一把梭，刚开始三个容器各跑各的相安无事。可用户一多，容器越来越多，开始抢内存、抢 CPU，一个挂了也没人管，整台服务器直接给我表演了个原地爆炸。"

```mermaid
flowchart LR
    A["一台机器 + Compose"] --> B["容器变多"]
    B --> C["抢内存 / 抢 CPU"]
    B --> D["一个挂了没人管"]
    C --> E["💥 整机雪崩"]
    D --> E
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    class A,B,C,D,E bad
```

| Docker 解决了 | Docker 没解决（K8s 的主战场） |
|---|---|
| **怎么打包**：镜像、分层、一次构建到处跑 | **怎么调度**：谁来决定容器跑在哪台机器 |
| 单机多容器编排（Compose） | **怎么自愈**：挂了怎么恢复 |
| — | **怎么扩容**：货量大了怎么加船 |
| — | **怎么更新**：换版本时怎么不中断服务 |

> [!important] ⭐ 病根
> ==Docker 解决了「怎么打包」，但「怎么管一堆容器」才是真正的难题== —— 这就是 Kubernetes 的由来。

> [!tip] 💡 大白话
> **Compose 像一个人管三个箱子还行，箱子涨到几十个、还要抢电抢地方、坏一个没人换，就得上「港口调度系统」了。**

---

## 二、K8s 是什么：港口系统与声明式管理

> 视频："你把它想成一个**超级智能的港口管理系统**，每个容器就是一只集装箱，K8s 负责安排它们该停在哪个泊位、出了问题怎么替换、货量大了怎么加船。你要做的只是告诉他：我要运这些货。"

| 港口比喻 | K8s 概念 |
|---|---|
| 集装箱 | 容器 |
| 泊位 / 码头 | 工作节点 |
| 指挥塔 | 控制面 |
| 下订单「我要运这些货」 | **声明式 YAML** |
| 按订单自动调整、坏了换箱 | **控制器循环（Reconcile Loop）** |

> [!important] ⭐ 声明式管理
> ==你说「我要三个副本」，K8s 帮你保证始终有三个在跑==。不是你下发「启动三个」这种一次性命令，而是控制器**持续对比期望状态与实际状态**，发现不一致就修。这个概念后面会反复出现：探针、Deployment、ReplicaSet、HPA 全是它的实例。

> [!tip] 💡 大白话
> **命令式是「你去搬三个箱子」，声明式是「我要这里永远有三个箱子」——少一个系统自己补，多一个系统自己撤。**

---

## 三、架构：控制面四件套 + 工作节点三角色

> 视频："K8s 的整体架构分成两大块：上面是**控制面**，相当于港口的指挥塔；下面是**工作节点**，就是真正停船的码头。它们之间通过 API 沟通，所有指令都走统一的 API Server。"

### 3.1 控制面四件套

| 组件 | 视频比喻 | 职责 | 关键点 |
|---|---|---|---|
| **API Server** | 指挥塔里的总调度台 | **集群唯一入口** | 不管 `kubectl` 还是 Dashboard 点按钮，所有请求都先到这；谁都得通过它下指令、报状态 |
| **etcd** | 集群的数据库 | 存所有状态信息 | ⭐ **唯一的真相来源**（谁在哪跑着、配了什么） |
| **Scheduler** | 给新 Pod 找家 | 为新 Pod 选节点 | 例：这个 Pod 要 2 核 4G，哪个节点有空位就放哪 |
| **Controller Manager** | 一群 24 小时值班的监工 | 一堆控制器的合集 | 每个控制器盯一种资源的状态，**发现不对就自动修复** |

> [!example] 声明式怎么落地
> 你说要有 3 个副本 → **Deployment Controller** 一直盯着：==少了一个就自动拉起，多了一个就干掉==。

### 3.2 工作节点三角色

| 组件 | 视频比喻 | 职责 | 不管什么 |
|---|---|---|---|
| **kubelet** | 码头巡检员 | 不断检查容器是不是按计划运行，不对就上报控制面 | **不管网络** |
| **Container Runtime** | 装卸货物的工人 | 拉取镜像、启停容器 | — |
| **kube-proxy** | 网络管家 | 维护节点上的网络规则，让 Service 流量正确转发到 Pod | **不管容器启停** |

> [!warning] ⚠️ 口径校正 + 版本补充
> 视频说「K8s 早期只支持 Docker，现在默认用 containerd」 —— 方向正确，准确说法是：**K8s 从 1.20 起弃用 dockershim、1.24 正式移除**，现在通过 **CRI（Container Runtime Interface）** 对接 containerd / CRI-O 等运行时，Docker 不再是内置运行时（但 Docker 构建的镜像仍完全可用）。
> 另：字幕里的 `container cube proxy`、`Cube proxy`、`CUBATE` 是 **containerd / kube-proxy / kubelet** 三个词被 ASR 混成一团，见 [[#附录 A：语音转写（ASR）勘误对照|附录 A]]。

> [!tip] 💡 大白话
> **巡检员只盯箱子有没有在跑，网络管家只管把流量引进来，工人只管搬箱子——职责单一，谁也别抢谁的活。**

---

## 四、Pod：最小部署单位、生命周期与三个探针

### 4.1 最常见的误解：一个容器 ≠ 一个 Pod

> 视频："**Pod 是 K8s 的最小部署单位，不是容器**。一个 Pod 里可以跑一个容器，也可以跑多个，但通常建议一个 Pod 一个主容器。"

```mermaid
flowchart TB
    subgraph POD["Pod = 共享公寓（一套网络命名空间 + 共享存储卷）"]
        direction LR
        M["主容器<br/>业务进程"]
        S["sidecar 辅助容器<br/>日志收集 / 代理"]
        V[("共享 Volume")]
        M ---|"localhost 互相通信"| S
        M --- V
        S --- V
    end
    classDef key fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class M,S,V key
```

| 什么时候一个 Pod 放多个容器 | 共享什么 | 视频比喻 |
|---|---|---|
| 需要辅助容器配合主容器（**sidecar**：日志收集、代理） | **同一个网络命名空间**（可用 `localhost` 通信）、**共享存储卷** | 「住在一个套间里的室友」，Pod 是公寓、容器是住客 |

> [!tip] 💡 大白话
> **Pod 是一间合租公寓：里面的人共用一个门牌（IP）和客厅（Volume），互相喊一声 localhost 就能聊天；一般只住一个人，需要人帮忙收日志时才加个室友。**

### 4.2 Pod 生命周期的四个 phase

| Phase | 含义 | 常见原因 |
|---|---|---|
| **Pending** | 已创建但还没跑起来 | 调度没完成 / 镜像还在拉取 / 资源不足 / PVC 未绑定 |
| **Running** | 至少有一个容器在正常执行中 | — |
| **Succeeded** | 容器**正常退出** | Job 跑完了 |
| **Failed** | 异常退出 | 崩溃、OOMKilled、探针杀掉 |

> [!note] 🧩 课外补充：别把两个「状态」搞混
> 视频只讲了 4 个 phase，官方还有 **Unknown**（节点失联导致状态取不到）。另外 ==Pod phase ≠ 容器状态==：容器状态是 `Waiting / Running / Terminated`；平时 `kubectl get pods` 看到的 `CrashLoopBackOff`、`ImagePullBackOff` 其实是**容器 Waiting 的 reason**，不是 phase。

### 4.3 ⭐ 三个探针：生产事故高发区

> 视频："存活探针 **liveness**：容器还活着吗，不活就重启它；就绪探针 **readiness**：容器准备好接流量了吗，没好就从 Service 里摘掉；启动探针 **startup**：给慢启动应用一个缓冲期，避免存活探针太早判死刑。"

```mermaid
flowchart TB
    S["Pod 启动"] --> ST{"startupProbe<br/>启动完成了吗？"}
    ST -->|"未通过"| WAIT["缓冲期内<br/>⭐ liveness / readiness 都不生效"]
    WAIT --> ST
    ST -->|"通过"| L{"livenessProbe<br/>还活着吗？"}
    ST -->|"通过"| R{"readinessProbe<br/>能接流量吗？"}
    L -->|"否"| RESTART["重启容器"]
    R -->|"否"| REMOVE["从 Service Endpoints 摘掉"]
    R -->|"是"| ADD["加入 Endpoints，开始接流量"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class S,ST,L,R q
    class RESTART,REMOVE,WAIT bad
    class ADD ok
```

| 探针 | 判断 | 失败动作 | ⚠️ 不配的后果 |
|---|---|---|---|
| **livenessProbe** | 容器还活着吗 | **重启容器** | ==容器假死没人管==，进程还在但已不服务 |
| **readinessProbe** | 准备好接流量了吗 | **从 Service 摘掉** | ==没初始化完就开始接流量，用户看到全是 500== |
| **startupProbe** | 慢启动应用初始化完了吗 | 启动成功前**屏蔽另两个探针** | 应用要 30 秒启动、liveness 5 秒就查 → **被判不健康直接杀掉，无限重启** |

> [!important] ⭐ 视频反复强调
> 「这三个探针不配的话会怎样？」——==这就是生产事故高发区==。后面 §8.3 的 CrashLoopBackOff 坑、§8.5 的「Pod 之间突然不通」都跟它直接相关。

```yaml
# 三件套最小骨架：慢启动应用必备 startupProbe
livenessProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  periodSeconds: 10
readinessProbe:
  httpGet: { path: /actuator/health/readiness, port: 8080 }
  periodSeconds: 5
startupProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  periodSeconds: 5
  failureThreshold: 12      # 5s × 12 = 60s 缓冲，覆盖 30s 启动
```

> [!tip] 💡 大白话
> **liveness 是「还有气吗，没了就救活重启」，readiness 是「能上岗吗，没好先别派客」，startup 是「人家还在穿衣服，前两个先别急着检查」。**

---

## 五、Deployment：副本、滚动更新与一键回滚

> 视频："我们**不会直接创建 Pod**，而是通过 Deployment 来管理。Deployment 是最常用的工作负载，你告诉它我需要三个一模一样的 Pod，它就帮你保证始终有三个。"

### 5.1 三级关系：将军、连长、士兵

```mermaid
flowchart TB
    D["<b>Deployment</b>（将军）<br/>管版本与滚动更新"] --> RS["<b>ReplicaSet</b>（连长）<br/>管副本数"]
    RS --> P1["Pod（士兵）"]
    RS --> P2["Pod"]
    RS --> P3["Pod"]
    classDef d fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef rs fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef p fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class D d
    class RS rs
    class P1,P2,P3 p
```

> 视频原话："Deployment 管 ReplicaSet，ReplicaSet 管 Pod。==你只跟将军下命令，连长负责执行==。哪个 Pod 挂了，ReplicaSet 会立刻拉起一个新的，就像有个专门数数的人。"

### 5.2 滚动更新与回滚

```mermaid
flowchart LR
    V1["旧版本 3 个 Pod"] --> S1["新 Pod 启动 1 个"] --> S2["旧 Pod 才停 1 个"] --> S3["…像潮水更替"] --> V2["新版本 3 个 Pod"]
    V2 -.->|"发现 bug：kubectl rollout undo"| V1
    classDef old fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef new fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class V1 old
    class S1,S2,S3,V2 new
```

| 能力 | 机制 | 价值 |
|---|---|---|
| **滚动更新** | 新 Pod 启动一个、旧 Pod 才停一个 | ==始终有 Pod 在服务，不会瞬间全停== |
| **一键回滚** | `kubectl rollout undo deployment/<name>` | K8s 反向操作，把新 Pod 换成旧 Pod，**用户几乎无感知** |

> [!note] 🧩 课外补充
> 回滚依赖 Deployment 保留的 **revision 历史**（`.spec.revisionHistoryLimit`，默认 10）；设为 0 就没法 undo。可用 `kubectl rollout history` 看版本、`--to-revision` 指定回退到哪一版。

### 5.3 `maxUnavailable` 与 `maxSurge`

| 参数 | 控制 | 视频给的取值口径 |
|---|---|---|
| **`maxUnavailable`** | 最多允许多少 Pod 不可用 | ==设 0 就是「先拉新再停」，最安全== |
| **`maxSurge`** | 最多多跑几个 Pod | ==设 1 就是最多比期望多一个== |

> [!warning] ⚠️ 口径校正：两个参数不能同时为 0
> 视频只说「两者配合控制更新的步伐和成本」，但有个必须知道的约束：**`maxUnavailable` 与 `maxSurge` 不能同时为 0**，否则既不许少也不许多，滚动更新根本无法推进。两者都支持绝对值或百分比，**默认值均为 25%**。

```yaml
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0     # 先起新的
      maxSurge: 1            # 最多临时多 1 个
  selector:
    matchLabels: { app: demo-api }
  template:
    metadata:
      labels: { app: demo-api }   # ⭐ 必须与 Service selector 对得上
    spec:
      containers:
        - name: demo-api
          image: registry.example.com/demo-api:v2
          resources:
            requests: { cpu: "500m", memory: "512Mi" }
            limits:   { cpu: "1",    memory: "1Gi" }
```

> [!tip] 💡 大白话
> **换版本不是「全体下班再换一批人」，而是「来一个新人、走一个老人」；`maxUnavailable` 管最少留几个人值班，`maxSurge` 管最多允许临时多雇几个人。**

---

## 六、Service 与 Ingress：内部通信与外部城门

### 6.1 Service：给漂移的 Pod 一个稳定地址

> 视频："Pod 的 IP 一直在变，应用之间怎么互相找到对方？总不能硬编码 IP 吧……这就是 Service 的意义：它给**一组 Pod 提供一个稳定的虚拟 IP 和端口**，不管后面的 Pod 怎么变怎么飘，访问地址不变。"

```mermaid
flowchart LR
    C["调用方"] --> SVC["Service<br/>稳定 ClusterIP:Port"]
    SVC -->|"label selector 匹配<br/>app=demo-api"| E["Endpoints 列表"]
    E --> P1["Pod 10.42.0.7"]
    E --> P2["Pod 10.42.0.8"]
    E --> P3["Pod 10.42.0.9"]
    classDef svc fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef pod fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class C,SVC,E svc
    class P1,P2,P3 pod
```

| Service 类型 | 访问范围 | 视频口径 |
|---|---|---|
| **ClusterIP**（默认） | 只能集群内部访问 | 默认类型 |
| **NodePort** | 在节点上开一个端口，可从外部进 | ⚠️ 生产不推荐直用（端口范围有限、不支持域名路由） |
| **LoadBalancer** | 对接云厂商负载均衡 | 云上常用 |

> [!note] 🧩 课外补充
> 还有 **ExternalName**（把 Service 映射到外部 DNS 名，不走 selector）。另外 Service 的四层转发规则在节点上由 **kube-proxy** 维护 —— 你那篇 [[0-K8s网络请求全过程]] 里抓过 `KUBE-SERVICES` / `KUBE-SVC-*` / `KUBE-SEP-*` 的 iptables 实测规则，正好是这句「网络管家」的底层答案。

> [!warning] ⭐ 生产排障高频
> ==Pod 一定要打好标签，Service 也一定要配好选择器==。Service 通过 **label selector** 匹配 Pod 并在匹配到的 Pod 之间做负载均衡；`kubectl get endpoints <svc>` 列表为空，就是 selector 和 label 对不上（详见 §8.5）。

### 6.2 Ingress：集群的城门

```mermaid
flowchart LR
    U["外部用户<br/>HTTP / HTTPS"] --> ING["<b>Ingress</b>（城门）<br/>按域名 + 路径分发"]
    ING -->|"api.example.com"| S1["Service: api-svc"]
    ING -->|"example.com/web"| S2["Service: web-svc"]
    ING -.-> TLS["TLS 终止<br/>cert-manager 自动续期"]
    TLS -.-> ING
    classDef ing fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef svc fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class U,ING,TLS ing
    class S1,S2 svc
```

| 能力 | 说明 |
|---|---|
| 七层路由 | 根据**域名和路径**分发到不同 Service |
| **TLS 终止** | 统一在 Ingress 解密 HTTPS，**再以 HTTP 转发给后端 Service**，后端不用各自处理证书 |
| 证书自动化 | ⭐ 搭配 **cert-manager** 自动续期，==手动管理证书是运维噩梦== |

> [!warning] ⚠️ 口径补充：Ingress 对象 ≠ Ingress Controller
> 视频没点破这层：光写 Ingress YAML **不会生效**，集群里必须先装 **Ingress Controller**（ingress-nginx / Traefik 等）来「读规则、干实活」。你 [[1-SpringBoot上K8s与入口证书管理]] 里记的「106 无 Ingress Controller、无 cert-manager」和 [[6-实战-业务上k3s与对接Docker中间件]] 里「裸机 + 国内镜像两个坑」正是这一步，展开看 [[3-入口层-Nginx-Ingress-Gateway]]。

> [!tip] 💡 大白话
> **Service 是公司内部一个永远不变的分机号（背后谁坐这个位子随便换），Ingress 是大门口的前台：看域名和路径决定把访客接到哪个分机，还顺手帮所有人拆 HTTPS 信封。**

---

## 七、配置与存储：ConfigMap / Secret / PV / PVC

### 7.1 配置与镜像分离

> 视频："应用需要数据库地址和密码，总不能直接写死在镜像里吧？绝对不能。这就要用 **ConfigMap 和 Secret**。"

| 对象 | 存什么 | 注入方式 |
|---|---|---|
| **ConfigMap** | 普通配置：数据库地址、端口、功能开关 | 环境变量 或 文件挂载 |
| **Secret** | 敏感信息：密码、token、证书 | 环境变量 或 文件挂载 |

> [!danger] ⭐ Secret 三条红线
> 1. ==Secret 的内容是 **base64 编码，注意不是加密**== —— 解码即得明文。
> 2. 必须**配合 RBAC 做权限隔离**；需要更强安全性就启用 **etcd 静态加密**（EncryptionConfiguration）或 **Vault** 这类外部密钥管理系统。
> 3. ==千万别把 Secret 推到 git 仓库里，这是血泪教训==。

> [!success] 一次构建，多环境部署
> 配置和镜像分离后，==换环境只需要改 ConfigMap==：同一套镜像，开发 / 测试 / 生产各用不同的 ConfigMap。你 [[1-SpringBoot上K8s与入口证书管理]] 的「什么东西放哪里」表把这条讲得更细（含证书私钥永不进 Git、用 sealed-secrets 等）。

### 7.2 PV / PVC / StorageClass：租房三件套

```mermaid
flowchart LR
    POD["Pod"] --> PVC["<b>PVC</b><br/>租用申请：我要 10Gi、RWO"]
    PVC -->|"绑定"| PV["<b>PV</b><br/>真实存储：NFS / 云盘 / 本地磁盘"]
    SC["<b>StorageClass</b><br/>房产中介：定义类型 + 自动供给"] -.->|"动态创建"| PV
    classDef req fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef res fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef mid fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class POD,PVC req
    class PV res
    class SC mid
```

| 概念 | 视频比喻 | 说明 |
|---|---|---|
| **PV** | 房源 | 集群里的**真实存储资源**，NFS / 云盘 / 本地磁盘都算 |
| **PVC** | 租房需求 | Pod 发出的**租用申请**，声明容量与访问模式（如 `ReadWriteOnce`） |
| **StorageClass** | 房产中介 | 定义**什么类型的存储、怎么自动创建**；PVC 提交后自动供给，不用手动提前建 PV |

> [!warning] PVC 一直 Pending 的三个原因（视频原话）
> ① **PV 容量不够** ② **访问模式不匹配** ③ **StorageClass 不存在**。
> ==排查顺序：先 `kubectl describe pvc` 看 Events，再检查 StorageClass 和 PV 状态==。
> 🧩 补充常见第四因：`volumeBindingMode: WaitForFirstConsumer` 会等 Pod 调度后才绑定，看起来像 Pending；节点亲和性 / 可用区限制也会卡住。

> [!tip] 💡 大白话
> **Pod 重启就像搬家，屋里东西全没；PV 是房源、PVC 是租房需求、StorageClass 是中介自动帮你配房，签了合同数据才留得住。**

---

## 八、生产事故高发区：五大典型故障分诊

```mermaid
flowchart TB
    A["Pod 不正常"] --> B{"看状态 / Events"}
    B -->|"ImagePullBackOff"| F1["镜像拉不下来<br/>§8.1"]
    B -->|"CrashLoopBackOff"| F2["应用反复崩<br/>§8.2"]
    B -->|"慢启动被杀"| F3["缺 startupProbe<br/>§8.3"]
    B -->|"Pending / Insufficient CPU"| F4["requests 账本满了<br/>§8.4 / §9"]
    B -->|"Running 但不通"| F5["DNS / Endpoints / NetworkPolicy<br/>§8.5"]
    classDef q fill:#e8eaf6,stroke:#3949ab,color:#1a237e
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    class A,B q
    class F1,F2,F3,F4,F5 bad
```

### 8.1 ImagePullBackOff：镜像拉不下来

> 视频："我天天碰到，每次都要查半天……**三个字：先看日志**。`kubectl describe pod <名字>`，Events 里会告诉你具体原因。"

| # | 最常见原因 | 说明 |
|---|---|---|
| 1 | **镜像名或 tag 拼错** | 多一个空格、少一个字母 |
| 2 | **私有仓库没配 `imagePullSecrets`** | K8s 拉不了公司内部镜像 |
| 3 | **tag 不存在** | 引用了一个没推上去的版本 |

> [!success] ⭐ 快速排查路径（视频说覆盖 95%）
> `kubectl describe pod` 看 **Events** → 再用 `docker pull` 手动试能不能拉到 → ==手动能拉、K8s 拉不到，那就是 Secret 配置的问题==。

### 8.2 CrashLoopBackOff：无限重启

> 视频："容器启动后反复崩溃，K8s 反复拉起、拉起又崩，最终 back off 等待。==本质是你的应用本身有问题，不是 K8s 的锅==。"

```bash
kubectl logs <pod>                 # 当前日志
kubectl logs <pod> --previous      # ⭐ 容器重启过，当前日志是空的，要看上一次崩溃
```

| 报错线索 | 对症动作 |
|---|---|
| 代码 bug | 改代码 |
| 缺环境变量 | 补 ConfigMap / Secret |
| 依赖服务没起来 | 先拉起依赖 |

### 8.3 慢启动被探针误杀

> 视频："我踩过：应用启动需要 30 秒，但 K8s 的存活探针 5 秒就开始检查，判定不健康直接杀掉……**这就是为什么需要 startupProbe**。"
> ==startupProbe 通过之前，livenessProbe 和 readinessProbe 都不会生效==（回看 §4.3）。

### 8.4 Pending / Insufficient CPU：看的是账本不是用量

> 视频："Pod 一直 Pending，describe 说 `Insufficient CPU`，但 node 上明明还有空间啊？注意 **K8s 看的不是实际使用量，是你声明的 requests**。如果其他 Pod 的 requests 加起来已经把 node 的 CPU 占满了，新 Pod 就会 Pending，即使实际使用率才 10%。"

> [!tip] 💡 大白话
> **Scheduler 按「预订表」排座位，不按「实际坐了几个人」。大家把座位都订光了，哪怕全场空着，新客也进不来。**

### 8.5 Pod 之间突然不通：DNS → Endpoints → NetworkPolicy

> 视频："明明 Service 配得好好的，按这个顺序查。"

| 步 | 查什么 | 命令 / 判据 |
|---|---|---|
| ① | **DNS 解析** | `kubectl exec` 进 Pod，`nslookup <服务名>`；==CoreDNS 挂了或 Pod 的 `dnsPolicy` 配错都会导致不通== |
| ② | **Service 选择器** | `kubectl get endpoints <服务名>`；==列表为空 = label selector 与 Pod label 对不上== |
| ③ | **NetworkPolicy** | ⭐ ==默认放行，但一旦配了一条就变成白名单模式，没显式允许的全拒绝== |

> [!quote] 排查口诀
> **DNS → Endpoints → NetworkPolicy**，再加上 `kubectl exec` 进容器 `curl` 一下实测最直接。

> [!note] 🧩 口径补充
> 更精确地说：NetworkPolicy 只在**某条策略的 `podSelector` 选中该 Pod** 后才对该 Pod 生效，且**按方向**（ingress / egress）分别变成默认拒绝。所以「加了一条 policy 后所有流量都不通」通常是因为只写了 ingress 允许、没覆盖实际需要的方向或来源。

> [!tip] 💡 大白话
> **先问「名字查得到吗」，再问「分机表里挂了人吗」，最后问「保安是不是换了白名单」——三步走完基本就定位了。**

---

## 九、资源与 QoS：requests 和 limits 到底管什么

> 视频："那我是不是不设 requests 就好了？**千万别**。不设 requests 的 Pod 属于 BestEffort，node 内存不够时第一个被驱逐。生产环境一定要设 requests 和 limits。"

```mermaid
flowchart TB
    Q{"Pod 的 requests / limits"} --> G["<b>Guaranteed</b><br/>requests == limits（所有容器）"]
    Q --> B["<b>Burstable</b><br/>设了 requests，但不等于 limits"]
    Q --> E["<b>BestEffort</b><br/>都没设 → ⚠️ 内存不够第一个被驱逐"]
    classDef ok fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    classDef mid fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef bad fill:#ffebee,stroke:#c62828,color:#b71c1c
    class G ok
    class B mid
    class E bad
```

> [!important] ⭐ 口诀
> ==requests 保证「能拿到多少」，limits 保证「最多用多少」==。
> **requests 设太低** → 容器会被限流（CPU throttling）；**设太高** → node 利用率低、浪费钱。
> 视频建议：生产上让 Pod 属于 **Guaranteed**（requests == limits）或至少 **Burstable**。

> [!note] 🧩 课外补充：CPU 与内存超限的区别
> **CPU 是可压缩资源**，超过 limits 被限流（变慢但不死）；**内存不可压缩**，超过 limits 直接 **OOMKilled**。所以内存 limits 设得比应用峰值小，会表现为反复重启，而不是「慢一点」。

> [!tip] 💡 大白话
> **requests 是「订座保证有位」，limits 是「最多只能吃这么多」。连座都不订（BestEffort），店里一挤你第一个被请出去。**

---

## 十、安全护栏：RBAC 与最小权限

> 视频："安全话题虽然后面可以深入，但有一条底线你必须现在就知道：**RBAC 就是控制谁能做什么的那套机制**。"

```mermaid
flowchart LR
    SA["<b>ServiceAccount</b><br/>Pod 的身份证"] --> RB["<b>RoleBinding</b><br/>把身份证和权限绑在一起"]
    R["<b>Role / ClusterRole</b><br/>定义权限：能读 Pod 列表、能删 Deployment"] --> RB
    RB --> PERM["最终生效的权限"]
    classDef id fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    classDef perm fill:#e8f5e9,stroke:#388e3c,color:#1b5e20
    class SA,R,RB id
    class PERM perm
```

| 概念 | 作用 | 范围 |
|---|---|---|
| **Role / ClusterRole** | 定义**权限**（verbs + resources） | 命名空间内 / 全集群 |
| **ServiceAccount** | **Pod 的身份证** | 命名空间内 |
| **RoleBinding / ClusterRoleBinding** | 把**身份和权限绑在一起** | 命名空间内 / 全集群 |

> [!danger] ⭐ 最常见也最危险的错误
> ==生产应用使用 default ServiceAccount，且绑定了 cluster-admin 权限== —— 等于给了每个 Pod 集群管理员权限，**一旦应用被攻破，整个集群裸奔**。
> ✅ 正确做法：**每个应用创建独立的 ServiceAccount，只给最小权限**（应用只需要读 ConfigMap，就别给它删 Node 的权限）。
> ==最小权限原则，安全领域第一铁律==。

> [!tip] 💡 大白话
> **别给每个员工发一张万能门禁卡。一人一证、只开他要去的那几扇门，卡丢了也只丢一间屋。**

---

## 十一、六步排障法与全篇主线收束

> 视频："最后给你一套我用了好多年的排障流程，**六步走，覆盖 90% 的问题**。"

```mermaid
flowchart TB
    S1["① <b>get</b><br/>先看全局，哪个 Pod 不正常"] --> S2["② <b>describe</b><br/>看详细信息，⭐ Events 是金矿"]
    S2 --> S3["③ <b>logs</b><br/>看应用日志，--previous 看上次崩溃"]
    S3 --> S4["④ <b>exec</b><br/>进容器实测网络 / 文件 / 进程"]
    S4 --> S5["⑤ <b>top</b><br/>看资源用量，判断 OOM 或 CPU 打满"]
    S5 --> S6["⑥ <b>events</b><br/>集群级事件：调度失败 / 驱逐 / 镜像拉取"]
    classDef step fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class S1,S2,S3,S4,S5,S6 step
```

> [!quote] 六步口诀
> **Get → Describe → Logs → Exec → Top → Events**
> 再加一条：善用 `-o wide`、`-o yaml`、`--field-selector` 这些参数大幅缩小排查范围。==工具不在多，在于用熟==。

### 全篇主线收束（视频结尾）

> "信息量好大……正常，K8s 确实是个庞大的体系。但你回过头看，其实就几条主线：**架构是骨架，Pod 是细胞，Deployment 管生命周期，Service 管通信，配置和存储是基建，安全和网络是护栏**。"

| 主线 | 组件 | 一句话 |
|---|---|---|
| 骨架 | 架构（控制面 / 节点） | 指挥塔 + 码头 |
| 细胞 | **Pod** | 最小单位，其他对象都围绕它 |
| 生命周期 | Deployment / ReplicaSet / 探针 / 滚动更新 | 保证「始终有 3 个在跑」 |
| 通信 | Service / Ingress / kube-proxy | 稳定入口 + 外部城门 |
| 基建 | ConfigMap / Secret / PV / PVC | 配置与镜像分离、数据持久化 |
| 护栏 | RBAC / NetworkPolicy / resources | 谁能做什么、谁能连谁、能用多少 |

> [!important] ⭐ 视频最后一句方法论
> ==关键不是死记每个命令，而是理解它们之间的关系==：你理解了 Pod 是最小单位，就自然理解为什么 **Deployment 管 Pod、Service 选 Pod、存储挂 Pod** —— 它们是一个整体。

> [!tip] 💡 大白话
> **把 Pod 当成主角，其他全是围着它转的配角：有人管它生老病死，有人帮它被找到，有人给它递配置和硬盘，有人划红线不让它乱跑。**

---

## 十二、学习路径五步走

```mermaid
flowchart LR
    L1["① Docker 基础"] --> L2["② K8s 核心概念"] --> L3["③ 网络与存储"] --> L4["④ 安全与运维"] --> L5["⑤ 生产实战"]
    classDef s fill:#e3f2fd,stroke:#1976d2,color:#0d47a1
    class L1,L2,L3,L4,L5 s
```

| 步 | 学什么 | 动手指标 |
|---|---|---|
| ① **Docker 基础** | 会写 Dockerfile、理解镜像分层、会用 Docker Compose | ⭐ **前置技能**，K8s 管的是容器，部署一切白搭 |
| ② **核心概念** | 用 **minikube 或 kind** 打本地集群 | 把 Pod / Deployment / Service / ConfigMap 跑一遍，**每个都动手创建、删除、扩缩** |
| ③ **网络与存储** | Service 几种类型、Ingress、PV / PVC | ⭐ 推荐用**一个有状态应用（如 MySQL）**做实验 |
| ④ **安全与运维** | RBAC、NetworkPolicy、**HPA** 自动扩缩 | 搭一套 **Prometheus + Grafana** 监控 |
| ⑤ **生产实战** | **Helm** 包管理、CI/CD 集成（**ArgoCD 或 Tekton**）、多环境管理策略 | 到这一步能独当一面 |

> [!quote] 视频收尾
> 「K8s 的学习曲线陡，但有回报。**多动手、多排错、多看官方文档，这是唯一捷径。**」

> [!tip] 💡 大白话
> **先把箱子（Docker）玩明白，再在本地小集群把每个对象都手撕一遍，然后挑 MySQL 这种「搬家会丢数据」的应用练存储，最后才上权限、监控和发布流水线。**

---

## 十三、落地对照：和 106 k3s 环境的关系

> [!info] 本节是根据 [[2-系统架构总览]]、[[6-实战-业务上k3s与对接Docker中间件]] 等已有笔记做的**延伸对照，非视频内容**
> 环境：**106 单机 k3s v1.36.2 · 48G · i5-8400 · flannel vxlan · Pod CIDR 10.42.0.0/24 · 业务进 K8s、中间件仍在宿主机 Docker**

| 视频知识点 | 你的 106 现状 | 可对照检查 |
|---|---|---|
| 声明式 / 控制器循环 | k3s 自带完整控制面 | `kubectl get deploy,rs,pod` 可实地看「将军→连长→士兵」三层 |
| API Server / etcd | 单机 k3s 控制面与节点同机 | ⚠️ 单机没有高可用，**etcd 不是唯一真相来源的可靠备份**，别当生产练 |
| kube-proxy 网络管家 | [[0-K8s网络请求全过程]] 已抓 iptables 实测 | ⭐ 视频这句「维护节点网络规则」在你笔记里有 `KUBE-SVC-*` 的真实证据，两篇对照读 |
| Pod / sidecar | k8s-demo -minimal | 是否按「一 Pod 一主容器」；日志采集是否需要 sidecar |
| 三探针 | 尚未体现 | ⭐ Spring Boot 用 actuator 的 liveness/readiness；**启动慢必须加 startupProbe**，否则踩 §8.3 的坑 |
| requests / limits / QoS | 尚未体现 | 48G 单机更要设，避免 BestEffort 被驱逐与「Insufficient CPU」账本错觉 |
| Service selector | k8s-demo 已配 Service | `kubectl get endpoints` 验证 label 对得上，是 [[6-实战-业务上k3s与对接Docker中间件]] 排障第一步 |
| **Ingress + cert-manager** | [[1-SpringBoot上K8s与入口证书管理]] 记「无 Ingress Controller、无 cert-manager、registry 已停」；[[6-实战-业务上k3s与对接Docker中间件]] 已补装 ingress-nginx | ⭐ 视频说的「TLS 终止 + 自动续期」正是下一步；裸机 + 国内镜像两个坑已在实战笔记里填过 |
| ConfigMap / Secret | [[1-SpringBoot上K8s与入口证书管理]] 有「什么东西放哪里」五层表 | ==Secret 只是 base64==；证书私钥永不进 Git；换环境只改 ConfigMap |
| PV / PVC / StorageClass | 中间件仍在宿主机 Docker，[[4-状态型中间件上不上K8s]] 结论是单机学习先不上 | 真要有状态实验（视频第三步推荐 MySQL），再补 StorageClass 与 PVC Pending 排查 |
| `imagePullSecrets` | 实战笔记提到「国内镜像」坑 | §8.1 三原因里第 ② 条正是私有仓库认证，可直接套 describe → 手动 pull 的排查路径 |
| RBAC 最小权限 | 尚未体现 | 给每个应用独立 ServiceAccount，别用 default + cluster-admin |
| 六步排障法 | 实战笔记已有大量 `kubectl` 命令 | ⭐ 把已有的命令按 `get → describe → logs → exec → top → events` 归档成固定套路 |

> [!tip] 💡 大白话
> **你那套 106 单机 k3s 已经把视频前半段（架构、Pod、Service、Ingress 入门）都摸过一遍了；最划算的下一步是补「三探针 + requests/limits + RBAC + 六步排障」这四件生产护栏，正好是视频后半段的避坑清单。**

---

## 十四、面试 / 复盘速查

| 追问 | 答题要点 |
|---|---|
| **Docker 解决了什么、K8s 补了什么** | Docker 管打包；K8s 管调度、自愈、扩容、更新一堆容器 |
| **声明式管理本质** | 声明期望状态，控制器循环持续对比实际状态并修复；Deployment / ReplicaSet / 探针 / HPA 都是实例 |
| **控制面四组件** | API Server（唯一入口）/ etcd（唯一真相来源）/ Scheduler（选节点）/ Controller Manager（一堆控制器做自愈） |
| **节点三角色** | kubelet（盯容器、上报）/ Container Runtime（拉镜像启停）/ kube-proxy（网络规则转发）；**职责单一** |
| **Pod 与容器区别** | Pod 是最小部署单位，可含多容器，共享网络命名空间（localhost）与 Volume；sidecar 是典型场景 |
| **Pod phase 有哪些** | Pending / Running / Succeeded / Failed（+ Unknown）；⚠️ 容器状态是 Waiting/Running/Terminated，两者别混 |
| **三个探针区别** | liveness 失败重启、readiness 失败摘出 Endpoints、startup 成功前屏蔽另两个；不配分别导致假死 / 500 / 慢启动被杀 |
| **Deployment / ReplicaSet / Pod 关系** | Deployment 管版本与滚动更新 → ReplicaSet 管副本数 → Pod 是实例 |
| **滚动更新为什么不断服** | 新 Pod 起一个才停旧 Pod 一个；`maxUnavailable` / `maxSurge` 控制步伐，**不能同时为 0**，默认 25% |
| **怎么回滚** | `kubectl rollout undo deployment/<name>`，依赖 revisionHistoryLimit 保留的历史 |
| **Service 为什么必要** | Pod IP 会漂移，Service 给稳定虚拟 IP + 端口，靠 **label selector** 匹配 Endpoints 并负载均衡 |
| **Service 类型** | ClusterIP（默认，集群内）/ NodePort（端口范围有限、无域名路由，生产不推荐直用）/ LoadBalancer / ExternalName |
| **Ingress 与 Service 分工** | Ingress 是七层城门，按域名+路径分发、统一 TLS 终止；⚠️ 必须有 Ingress Controller 才生效；证书用 cert-manager |
| **Secret 安全吗** | ❌ 只是 base64 编码不是加密；靠 RBAC 隔离 + etcd 静态加密 / Vault；绝不进 Git |
| **PV / PVC / StorageClass** | 房源 / 租房需求 / 中介（动态供给）；**一次构建多环境部署**靠 ConfigMap 分离 |
| **PVC 一直 Pending 怎么查** | `describe pvc` 看 Events → 查 PV 容量、accessMode 匹配、StorageClass 是否存在（+ WaitForFirstConsumer） |
| **ImagePullBackOff 三原因** | 镜像名/tag 拼错、私有仓库缺 `imagePullSecrets`、tag 不存在；describe 看 Events + 手动 `docker pull` 对比 |
| **CrashLoopBackOff 怎么查** | 本质是应用问题不是 K8s 的锅；`kubectl logs --previous` 看上次崩溃，按报错改代码 / 补 ConfigMap / 先起依赖 |
| **Insufficient CPU 但节点很闲** | Scheduler 看的是 **requests 之和**，不是实际用量 |
| **QoS 三档** | Guaranteed（requests==limits）/ Burstable / BestEffort（内存不够第一个被驱逐）；CPU 超限被限流，内存超限 OOMKilled |
| **Pod 不通三步** | DNS（nslookup / CoreDNS / dnsPolicy）→ Endpoints（selector 是否对上）→ NetworkPolicy（白名单，未显式允许全拒绝） |
| **RBAC 三概念 + 最危险配置** | Role/ClusterRole 定权限、ServiceAccount 是身份、RoleBinding 绑定；⚠️ default SA + cluster-admin = 集群裸奔 |
| **六步排障法** | get → describe → logs（--previous）→ exec → top → events，**Events 是金矿** |

---

## 附录 A：语音转写（ASR）勘误对照

> [!warning] 阅读 [[K8s避坑指南：从入门到生产实战]] 原始字幕时务必对照此表
> 本稿最典型的错译是 **`kubectl` 被识别成七八种样子**（`Cooper cctl` / `cooper city l` / `Cooper Ctrl x ex` …），以及 **K8s 组件名被中文口语化**。标注「推测」的条目按上下文与发音还原。

| 原稿（错） | 正确 | 出现位置 |
|---|---|---|
| **cooper nates / K8S** | ⭐ **Kubernetes / K8s** | 00:38 起全文 |
| **q battle 指令 / Cooper cctl / cooper city l / Cooper Ctrl x ex / cooper Ctrl / Cooper cctl rolundo** | ⭐ **`kubectl`**（`rolundo` = `rollout undo`） | 01:45、06:01、10:15、11:11、12:45、12:57、13:29 |
| **右边是 act，集群的数据库** | ⭐ **etcd**（集群状态库、唯一真相来源） | 01:50 |
| **给新炮的找家 / 这个 pose 需要二和 4G** | 给新 **Pod** 找家 / 这个 **Pod 需要 2 核 4G** | 01:59～02:05 |
| **少了一个就自动垃圾** | 少了一个就自动**拉起** | 02:25 |
| **Cubert / CUBATE** | ⭐ **kubelet** | 02:34、03:02 |
| **现在默认用 container cube proxy** | ⭐ **containerd**（容器运行时）；与后面的 kube-proxy 是两个词 | 02:52 |
| **Cube proxy 是网络管家 / CUBATE 不管网络** | **kube-proxy** / **kubelet 不管网络** | 02:56、03:02 |
| **side car 代理 scar** | **sidecar** 代理 | 03:39 |
| **local host 的通信** | `localhost` 通信 | 03:44 |
| **port 更像是一个共享公寓** | ⭐ **Pod** 更像共享公寓 | 03:51 |
| **TOD 的生命周期 / pd 是士兵 / 把新 pad 换成旧 pad / pod 的 label** | **Pod**（`TOD` / `pad` 均为 Pod 的音译） | 03:58、05:33、06:05 |
| **泰有两种 succeeded / failed** | **还有两种**（终态） | 04:15 |
| **LIVENESS / readiness / startup** | `livenessProbe` / `readinessProbe` / `startupProbe` | 04:27～04:37 |
| **溶剂假死** | **容器**假死 | 04:50 |
| **不配就去探针** | 不配 **readiness** 探针 | 04:52 |
| **RAPISET / raid set / REPLICSET** | ⭐ **ReplicaSet** | 05:11、05:14、05:22 |
| **max unavailable 和 max search** | ⭐ `maxUnavailable` / **`maxSurge`** | 06:12 |
| **设灵就是先拉新再停 / 设移就是最多比期望多一个** | **设 0** / **设 1** | 06:21、06:26 |
| **控制更新的不符和成本** | 控制更新的**步伐**和成本（推测） | 06:28 |
| **NO port / NOTEPORT** | ⭐ **NodePort** | 06:54、07:23 |
| **low balancer** | **LoadBalancer** | 06:58 |
| **API 点 example** | `api.example.com` 之类域名 | 07:44 |
| **TRS 中职** | ⭐ **TLS 终止**（TLS termination） | 07:51 |
| **third manager** | ⭐ **cert-manager** | 08:05 |
| **启用 etc 加密** | **etcd** 静态加密 | 08:45 |
| **或用 volt 这类外部密钥管理系统** | **Vault** | 08:46 |
| **PVC 是 pd 发出的租用申请** | **Pod** 发出的租用申请 | 09:24 |
| **read write ones** | ⭐ **`ReadWriteOnce`（RWO）** 访问模式 | 09:26 |
| **storage class 是房产中介** | **StorageClass** | 09:35 |
| **Image pull back off** | `ImagePullBackOff` | 10:07 |
| **三个字：先看日志** | 断句应为「每次都要查半天。**三个字：先看日志**」→ 实为「先看 describe / Events」 | 10:10～10:15 |
| **三个 D1 镜像名或 tag 拼错 / 第 3 tag 不存在** | **第一**，镜像名或 tag 拼错 / **第三**，tag 不存在 | 10:20、10:31 |
| **image posecrets** | ⭐ **`imagePullSecrets`** | 10:25 |
| **在 docker po 手动试一下** | 用 **`docker pull`** 手动试（推测） | 10:41 |
| **Crash loop back off / 无线重启 / 拉起右崩** | `CrashLoopBackOff` / **无限**重启 / 拉起**又**崩 | 10:51～11:01 |
| **第一部 cooper city l lost pod 名字** | 第一步 **`kubectl logs <pod>`** | 11:11 |
| **改代码缺环境变量，补 config map** | 断句：代码 bug → **改代码**；缺环境变量 → **补 ConfigMap** | 11:19～11:23 |
| **一支 pending / insufficient CPU** | 一直 `Pending` / `Insufficient CPU` | 11:46、11:48 |
| **qs node 内存不够时 / first of all** | ⭐ **QoS**；**Burstable**（按 QoS 三档推测） | 12:13、12:24 |
| **让 pod 属于 guaranteed** | **Guaranteed**（requests == limits） | 12:20 |
| **用 SLUCA 服务名** | **`nslookup` 服务名**（推测） | 12:47 |
| **看能不能解析 CODNSS 挂了** | 看能不能解析；**CoreDNS** 挂了 | 12:48 |
| **cooper cctl get end points** | `kubectl get endpoints` | 12:58 |
| **没显示允许的全拒绝** | 没**显式**允许的全拒绝 | 13:14 |
| **roll 和 cluster roll / ROBINDING** | ⭐ **Role / ClusterRole** / **RoleBinding**（含 ClusterRoleBinding） | 13:43、13:51 |
| **Exact top events** | **exec, top, events**（六步口诀的后三步） | 14:58 |
| **善用 o wide OEM fd selector** | `-o wide`、`-o yaml`、`--field-selector`（推测） | 15:03 |
| **判断是不是 om 或 CPU 打满** | **OOM** 或 CPU 打满 | 14:45 |
| **架构是骨架，套的是细胞** | 架构是骨架，**Pod** 是细胞 | 15:19～15:21 |
| **mini cube 或 kind** | **minikube** 或 **kind** | 16:05 |
| **会写 docker fail** | 会写 **Dockerfile** | 15:56 |
| **my SQL / r b AC** | **MySQL** / **RBAC** | 16:23、16:27 |
| **带一套 PROMETHEUS 加 GRAPHANA 监控** | **搭一套 Prometheus + Grafana** | 16:32 |
| **学 ham 做包管理 / ARGOCD 或 TECTON / CICD 集成** | ⭐ **Helm** / **ArgoCD 或 Tekton** / **CI/CD** | 16:35～16:40 |

---

## 附录 B：命令速查表

> [!info] 视频里出现/隐含的命令整理，均按标准 `kubectl` 语法还原（字幕里的写法见 [[#附录 A：语音转写（ASR）勘误对照|附录 A]]）

| 场景 | 命令 |
|---|---|
| 看全局 | `kubectl get pods -o wide` |
| 看详情 / Events | `kubectl describe pod <pod>` |
| 看日志 / 上次崩溃 | `kubectl logs <pod>` / `kubectl logs <pod> --previous` |
| 进容器实测 | `kubectl exec -it <pod> -- sh`（再 `nslookup <svc>`、`curl <svc>:<port>`） |
| 看资源用量 | `kubectl top pod` / `kubectl top node` |
| 集群级事件 | `kubectl get events --sort-by=.lastTimestamp` |
| Service 是否挂上 Pod | ⭐ `kubectl get endpoints <svc>`（空 = selector 对不上） |
| 滚动更新状态 / 历史 / 回滚 | `kubectl rollout status deploy/<name>` / `rollout history` / **`rollout undo deploy/<name>`** |
| PVC Pending | `kubectl describe pvc <pvc>` → `kubectl get sc,pv` |
| 缩小范围 | `-o wide` / `-o yaml` / `--field-selector` |

```bash
# 六步排障法：把口诀落成一条固定路径
kubectl get pods -o wide                        # ① get
kubectl describe pod <pod>                      # ② describe（Events 是金矿）
kubectl logs <pod> --previous                  # ③ logs
kubectl exec -it <pod> -- sh                    # ④ exec（nslookup / curl 实测）
kubectl top pod                                # ⑤ top
kubectl get events --sort-by=.lastTimestamp    # ⑥ events
```

---

## 附录 C：30 秒速查

> [!abstract] 记住这 14 句
> 1. Docker 管**打包**，K8s 管**调度 / 自愈 / 扩容 / 更新**一堆容器。
> 2. ==声明式管理==：说「我要 3 个副本」，控制器循环保证「始终 3 个」。
> 3. 控制面四件套：**API Server（唯一入口）/ etcd（唯一真相来源）/ Scheduler / Controller Manager**。
> 4. 节点三角色：**kubelet（盯容器）/ Container Runtime（拉镜像启停）/ kube-proxy（网络规则）**，职责单一。
> 5. ==Pod 是最小部署单位==，不是容器；多容器共享网络命名空间与 Volume，典型是 sidecar。
> 6. 三探针：**liveness 防假死、readiness 防 500、startup 防慢启动被误杀**；startup 通过前另两个不生效。
> 7. **Deployment → ReplicaSet → Pod**；滚动更新「起一个新、停一个旧」，回滚 `kubectl rollout undo`。
> 8. `maxUnavailable` / `maxSurge` 控步伐，**不能同时为 0**（默认 25%）。
> 9. **Service 给稳定 IP**（label selector → Endpoints → 负载均衡）；**Ingress 是七层城门**（域名/路径 + TLS 终止 + cert-manager，且必须有 Ingress Controller）。
> 10. ==Secret 只是 base64，不是加密==；配 RBAC / etcd 加密 / Vault，绝不进 Git；一次构建多环境部署靠 ConfigMap。
> 11. **PV 房源 / PVC 需求 / StorageClass 中介**；PVC Pending 先 `describe` 看 Events。
> 12. 五大故障：**ImagePullBackOff**（名字/secret/tag）、**CrashLoopBackOff**（`logs --previous`）、**慢启动被杀**（startupProbe）、**Insufficient CPU**（看 requests 账本）、**Pod 不通**（DNS → Endpoints → NetworkPolicy）。
> 13. ==requests 保底、limits 封顶==；不设就是 BestEffort 第一个被驱逐；CPU 超限限流、内存超限 OOMKilled。
> 14. ⭐ **RBAC 最小权限**（别用 default SA + cluster-admin）+ **六步排障 get → describe → logs → exec → top → events**。

> [!tip] 三个最容易被追问到底的点
> ① **声明式怎么落地**（控制器循环 + Deployment/ReplicaSet/探针/HPA 都是它的实例）
> ② **三个探针各自失败动作**（重启 / 摘出 Endpoints / 屏蔽另两个，说清慢启动 30s vs 5s 的事故）
> ③ **Pod 不通的三步分诊与「NetworkPolicy 白名单」**（为什么加了一条策略后全不通）

---

## 附录 D：术语中英对照

| 中文 | 英文 / 缩写 | 一句话 |
|---|---|---|
| 容器编排 | Kubernetes / K8s | 管一堆容器的港口系统 |
| 声明式管理 | Declarative / Reconcile Loop | 声明期望，系统持续校正 |
| 控制面 / 工作节点 | Control Plane / Worker Node | 指挥塔 / 码头 |
| 集群入口 / 状态库 | API Server / etcd | 唯一入口 / 唯一真相来源 |
| 调度器 / 控制器管理器 | Scheduler / Controller Manager | 选节点 / 自愈监工 |
| 节点代理 / 代理规则 | kubelet / kube-proxy | 盯容器 / 维护转发规则 |
| 容器运行时 | Container Runtime（containerd / CRI-O） | 拉镜像启停容器 |
| 最小部署单位 | Pod | 共享网络与存储的「公寓」 |
| 边车容器 | sidecar | 日志收集 / 代理等辅助容器 |
| 存活 / 就绪 / 启动探针 | liveness / readiness / startup Probe | 重启 / 摘流量 / 缓冲期 |
| 工作负载 / 副本集 | Deployment / ReplicaSet | 管版本 / 管副本数 |
| 滚动更新 | RollingUpdate | 起一个新停一个旧 |
| 最大不可用 / 最大激增 | `maxUnavailable` / `maxSurge` | 更新步伐与成本 |
| 服务 / 端点 | Service / Endpoints | 稳定入口 / 实际 Pod 列表 |
| 标签选择器 | Label Selector | 靠 label 匹配 Pod |
| 入口路由 | Ingress / Ingress Controller | 七层城门 / 真正干活的实现 |
| 证书管理 | cert-manager / TLS termination | 自动续期 / 统一解密 |
| 配置 / 密钥 | ConfigMap / Secret | 明文配置 / base64 敏感信息 |
| 持久卷 / 申领 / 存储类 | PV / PVC / StorageClass | 房源 / 需求 / 中介 |
| 访问模式 | `ReadWriteOnce` (RWO) | 单节点读写 |
| 资源请求 / 上限 | requests / limits | 保底 / 封顶 |
| 服务质量等级 | QoS: Guaranteed / Burstable / BestEffort | 驱逐优先级 |
| 网络策略 | NetworkPolicy | 一旦生效即白名单 |
| 权限控制 | RBAC: Role / ClusterRole / RoleBinding / ServiceAccount | 谁能做什么 |
| 自动扩缩 | HPA | 按指标自动调副本 |
| 包管理 / 持续交付 | Helm / ArgoCD / Tekton | 生产实战工具链 |

---

> 相关：[[2-系统架构总览]] · [[0-K8s网络请求全过程]] · [[3-入口层-Nginx-Ingress-Gateway]] · [[1-SpringBoot上K8s与入口证书管理]] · [[4-状态型中间件上不上K8s]] · [[5-106服务梳理与K8s迁移规划]] · [[6-实战-业务上k3s与对接Docker中间件]] · [[2-单机被打爆后，我才读懂 Nginx（详细整理版）]]
> 原始字幕稿：[[K8s避坑指南：从入门到生产实战]]（**未改动**）
