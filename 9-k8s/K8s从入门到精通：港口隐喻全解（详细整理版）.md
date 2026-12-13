---
title: "K8s 从入门到精通：港口隐喻全解（详细整理版）"
type: obsidian-note
chapter: "9-k8s · 架构进阶与生产运维"
source: "K8s从入门到精通：港口隐喻全解.md"
created: 2026-12-13
status: 已完成
tags:
  - k8s
  - 云原生
  - 架构
  - 调度
  - 网络模型
  - statefulset
  - helm
  - 可观测性
  - 排障
  - 视频笔记
视频来源: "https://www.bilibili.com/video/BV1EZuA6YEno/"
来源作者: onedayhigh
原视频日期: 2026-08-04
视频时长: "约 24 分钟"
---

# 🚢 K8s 从入门到精通：港口隐喻全解（详细整理版）

> [!abstract] 本篇重点
> - ==规模变了，方法就得变==：3 个容器手工 `docker run` 一把梭，20 个就要 Compose，100 个跨机器 Swarm 力不从心 —— K8s 脱胎于 Google Borg 十几年、几十亿容器的管理经验，2014 年开源。
> - ==港口隐喻贯穿全篇==：调度塔（控制面）/ 泊位（节点）、门卫兼前台（API Server）、档案室（etcd）、调度员（Scheduler）、巡检员（Controller Manager）、管家（kubelet）、神经系统（kube-proxy）、手脚（containerd）。
> - ==⭐ 本篇最值钱的一段是 `kubectl apply` 全链路==：认证 → 鉴权 → 校验 YAML → 存 etcd → Scheduler 发现并选节点 → 写回 etcd → kubelet watch → 拉镜像 / 起容器 / 健康检查 / 上报状态；Controller Manager 在后台保证期望≈实际。
> - ==网络三层模型==：Pod 网络（每 Pod 一 IP，CNI 插件实现）/ Service 网络（ClusterIP 只存在于 iptables/IPVS 规则）/ Ingress（七层入口）；Namespace 默认**网络互通**，彻底隔离靠 NetworkPolicy。
> - ==Deployment 管版本、ReplicaSet 管数量==；无状态用 Deployment，**有状态用 StatefulSet**（稳定名称 + 独立 PVC）。
> - ==调度三步：过滤 → 打分 → 绑定==；Taint 是「推」、Affinity 是「拉」，toleration 是钥匙。
> - ==资源与护栏==：requests 最低保障 / limits 最高上限；Role/ClusterRole + RoleBinding/ClusterRoleBinding 是门禁系统，默认拒绝、最小权限。
> - ==三探针 + 避坑地图==：liveness 管重启、readiness 管流量、startup 管慢启动；`describe + logs + logs --previous` 三条命令覆盖 90% 问题。
> - ==生产化四条延伸==：六条调试命令、可观测性三支柱（Metrics/Logging/Tracing）、Helm chart、GitOps/HPA/服务网格。

> [!note] 大白话
> **K8s 不是搬箱子的，是指挥所有箱子该怎么搬、放哪、挂了怎么补的港口管理系统；你只说「我要 20 个这样的箱子」，剩下的它全包。学 K8s 本质上是在学 Google 的容器管理方法论。**

> [!warning] ⚠️ 先分清：这次是**另一个视频**，不是前两份的重复上传
> 前两份（`BV1qcuP6hEBV` / `BV1wWuF6FE8w`）是同一段 17 分钟口播的两次上传、逐行相同；**本篇是同作者同日发布的另一条、约 24 分钟的进阶版**，同为「老马」对话体与港口隐喻，但内容明显不同。
>
> | 项 | 前两稿（同一视频） | 本篇 |
> |---|---|---|
> | BV / 抓取时间 | `BV1qcuP6hEBV` 20:31:57 / `BV1wWuF6FE8w` 11:00:50 | **`BV1EZuA6YEno` 20:24:06** |
> | 时长 / 字幕行数 | 约 17 分钟 / 487 行 | **约 24 分钟 / 638 行** |
> | 开场 | 「哎我之前就是这么部署的一台机器，Docker compose 一把梭」 | 「老马我之前部署微服务，三个 docker 容器，手动 docker run 一把梭」 |
> | 结尾 | 「这是唯一捷径」 | 「祝你航行顺利」 |
> | 独有内容 | 五大故障分诊、六步排障法、22 概念清单 | **`apply` 全链路、网络三层、调度三步、Namespace、StatefulSet、PDB、可观测性、Helm/GitOps** |
>
> 所以本篇按**完整详细整理版**写，并在 [[#附录 E：三篇分工与阅读顺序]] 给出对照，避免和已有两篇重复学。

> [!info] 导航与来源
> - 原始字幕稿：[[K8s从入门到精通：港口隐喻全解]]（ASR 错漏极多，务必对照 [[#附录 A：语音转写（ASR）勘误对照]]）
> - **同系列前两篇**：[[K8s避坑指南：从入门到生产实战（详细整理版）]]（叙事主线 + 五大故障分诊）、[[K8s从入门到实战：22个核心概念一次讲透（详细整理版）]]（22 张概念卡片 + 症状反查）
> - ⭐ **前传 / Docker 基础篇**：[[Docker编排到底难在哪？（详细整理版）]]（BV1AZhF6pEzC，08-27）——解释本篇网络三层里 CNI/VXLAN、cgroups→requests/limits、volume→PV/PVC 的底层来路
> - **本目录实测笔记**：[[2-系统架构总览]]、[[0-K8s网络请求全过程]]、[[3-入口层-Nginx-Ingress-Gateway]]、[[1-SpringBoot上K8s与入口证书管理]]、[[4-状态型中间件上不上K8s]]、[[5-106服务梳理与K8s迁移规划]]、[[6-实战-业务上k3s与对接Docker中间件]]
> - **定位**：本篇是 ==架构进阶与生产运维篇==，负责「请求怎么流、网络怎么分层、怎么调度、怎么生产化」；基础概念与故障分诊以同系列两篇为准。

## 本篇导航

- [[#〇、一图看全貌：从手工码头到智能港口]]
- [[#一、起点：规模变了，以及 K8s 的出身]]
- [[#二、架构再讲一遍：调度塔与泊位]]
- [[#三、⭐ kubectl apply 全链路：跟着光球走一趟]]
- [[#四、Pod 与容器：为什么不是一个东西]]
- [[#五、Deployment 与 ReplicaSet：蓝图与复制机器]]
- [[#六、Service：稳定路牌、标签选择器与三种类型]]
- [[#七、Namespace：港区隔离与「默认互通」的真相]]
- [[#八、配置哲学：ConfigMap / Secret 与热更新口径]]
- [[#九、⭐ 网络三层模型：Pod 网络 / Service 网络 / Ingress]]
- [[#十、存储与有状态：PV / PVC / StorageClass / StatefulSet]]
- [[#十一、调度三步与 Taint / Toleration / Affinity]]
- [[#十二、资源、RBAC 门禁与三探针]]
- [[#十三、故障定位与生产避坑地图]]
- [[#十四、六条调试命令与可观测性三支柱]]
- [[#十五、完整部署演练与 Helm]]
- [[#十六、进阶三件套与学习路径]]
- [[#十七、落地对照：与 106 k3s 及已有笔记]]
- [[#十八、面试 / 复盘速查]]
- [[#附录 A：语音转写（ASR）勘误对照]]
- [[#附录 B：命令速查表]]
- [[#附录 C：30 秒速查与避坑地图]]
- [[#附录 D：术语中英对照]]
- [[#附录 E：三篇分工与阅读顺序]]

---

## 〇、一图看全貌：从手工码头到智能港口

```mermaid
flowchart TB
  subgraph ORIGIN["为什么需要 K8s"]
    O1["3 个容器 手工 docker run 一把梭"] --> O2["20 个 Compose 编排"]
    O2 --> O3["100 个跨机器 Swarm 力不从心"]
    O3 --> O4["Google Borg 十几年经验 2014 开源"]
  end
  subgraph PLAN["调度塔 控制面"]
    P1["API Server 门卫兼前台"] --> P2["etcd 档案室 集群记忆"]
    P3["Scheduler 调度员"] --> P1
    P4["Controller Manager 巡检员"] --> P1
  end
  subgraph DOCK["泊位 工作节点"]
    D1["kubelet 管家 大脑"] --> D2["containerd 手脚 拉镜像起进程"]
    D3["kube-proxy 神经系统 网络规则"] --> D2
  end
  subgraph OBJ["核心对象"]
    B1["Pod 最小调度单位"] --> B2["Deployment 蓝图"]
    B2 --> B3["ReplicaSet 复制机器"]
    B3 --> B1
    B1 --> B4["Service 稳定路牌"]
    B4 --> B5["Ingress 七层入口"]
  end
  O4 --> P1
  P1 --> D1
  D2 --> B1
  B1 -.->|"状态上报回流"| P1
```

> [!tip] 💡 大白话
> **调度塔负责决策，泊位负责干活；你只下订单，港口负责达到并维持。**

---

## 一、起点：规模变了，以及 K8s 的出身

```mermaid
flowchart LR
  S1["1 个容器 好管"] --> S2["10 个 Compose 编排"] --> S3["100 个跨机器 Swarm 力不从心"] --> S4["K8s 声明式 + 控制器循环"]
  G1["Google 内部 Borg 管了十几年 几十亿容器"] --> G2["2014 年开源 K8s"] --> G3["行业标准"]
  G3 --> S4
```

| 视频口播 | 还原 |
|---|---|
| `cooper nice` 是那个港口管理系统 | **Kubernetes**，它**不搬箱子**，指挥箱子怎么搬、放哪、挂了怎么补 |
| 「Google 内部的 bug 系统」 | ⭐ **Borg**（Google 内部集群管理系统），字幕把 Borg 听成了「bug」 |
| 「几 10 亿个容器」「2014 年开源」 | 几十亿容器 / 2014 年开源并成为行业标准 |
| 「学 K8s 本质是学 Google 的容器管理方法论」 | 全篇方法论基调：==经验浓缩成设计==，所以「先理解架构再记命令」 |

> [!important] ⭐ 病根
> **不是 Docker 变复杂了，是规模变了**：打包问题 Docker 已解决，跨机器的**调度、自愈、扩缩、网络、配置、观测**才是 K8s 要管的。

> [!tip] 💡 大白话
> **几个箱子你自己搬得动，100 箱就得请一整支港口团队。**

---

## 二、架构再讲一遍：调度塔与泊位

```mermaid
flowchart TB
  subgraph CP["调度塔 控制面 负责决策"]
    API["API Server 最大最中间的楼 唯一入口 门卫兼前台"]
    ETCD["etcd 档案室 集群记忆 谁在哪 谁有权 现在什么状态"]
    SCH["Scheduler 调度员 新箱子放哪个泊位"]
    CM["Controller Manager 巡检员 发现实际与计划不一致就修正"]
    API --> ETCD
    SCH --> API
    CM --> API
  end
  subgraph NODE["泊位 工作节点 负责干活"]
    KL["kubelet 管家 汇报现状 按指令起停装箱"]
    CR["containerd 真正搬箱子的手 拉镜像 建进程 管生命周期"]
    KP["kube-proxy 网络路由器 维护网络规则"]
    KL --> CR
    KP -.-> CR
  end
  API -->|"watch / 下发"| KL
  KL -->|"上报状态"| API
```

| 港口角色 | 组件 | 职责（视频原话） | 补一句准确口径 |
|---|---|---|---|
| 门卫兼前台 | **API Server** | 查信息、改配置、部署新集装箱，所有请求必须经它 | 认证 / 鉴权 / 校验 / 落库四件事（见 [[#三、⭐ kubectl apply 全链路：跟着光球走一趟]]） |
| 档案室 / 集群记忆 | **etcd** | 所有集装箱放哪、谁有权访问、现在什么状态 | 唯一真相来源，只由 API Server 读写 |
| 调度员 | **Scheduler** | 新来一个集装箱，决定放哪个泊位 | 评估资源、标签、亲和性；三步见 [[#十一、调度三步与 Taint / Toleration / Affinity]] |
| 巡检员 | **Controller Manager** | 不停巡查，实际跟计划不一致就修正 | 一堆独立控制器，不是单一大脑 |
| 管家 / 大脑 | **kubelet** | 跟调度塔汇报「我这现在什么情况」，按指令起停装箱 | ==「大脑」只是泊位内部的比喻==，全局决策仍在控制面 |
| 网络路由器 / 神经系统 | **kube-proxy** | 集装箱之间通信、外部访问都靠它维护网络规则 | 维护 iptables/IPVS 规则，见 [[#九、⭐ 网络三层模型：Pod 网络 / Service 网络 / Ingress]] |
| 手脚 | **containerd** | 真正拉镜像、创建进程、管理生命周期 | Dockershim 1.20 弃用、1.24 移除，现走 CRI |

> [!warning] ⚠️ 口径校正：三处「简化说法」
> 1. `CUBATE 是大脑` —— 视频是在**泊位内部**打比方；准确说 kubelet 是节点代理，决策权在控制面。
> 2. `container 就是真正跑容器的引擎` —— 这里指 **containerd / CRI 运行时**，不是「容器」本身。
> 3. `CUBERT 说启动一个容器，container 就负责拉镜像` —— 准确链路是 kubelet 通过 **CRI** 调 runtime，runtime 再调 OCI runtime 建进程。

> [!tip] 💡 大白话
> **调度塔四件套 + 泊位三角色，每层只做一件事：管家是大脑、kube-proxy 是神经系统、containerd 是手脚。**

---

## 三、⭐ kubectl apply 全链路：跟着光球走一趟

```mermaid
sequenceDiagram
  participant U as 你 / kubectl apply
  participant A as API Server
  participant E as etcd
  participant S as Scheduler
  participant K as kubelet
  participant R as containerd
  participant C as Controller Manager
  U->>A: 提交 YAML
  A->>A: 验证身份 检查权限 校验 YAML 格式
  A->>E: 写入期望状态 记录在案
  E-->>S: 发现新的 Deployment 要 3 个 Pod
  S->>S: 评估 node 资源 标签 亲和性 选出最合适 node
  S->>A: 回报调度决定
  A->>E: 写入目标 node
  E-->>K: watch 到有新活
  K->>R: 创建 Pod 拉镜像 启动容器
  R-->>K: 容器运行
  K->>K: 做健康检查
  K->>A: 上报状态
  C->>A: 后台持续比对期望与实际并修正
```

| 步 | 谁 | 做什么 | 回答的问题 |
|---|---|---|---|
| ① | API Server | ==验证身份、检查权限、校验 YAML 格式、存进 etcd== | 请求合不合法、能不能落库 |
| ② | Scheduler | etcd 一存好就注意到新 Deployment 要 3 个 Pod；评估每个 node 的**资源、标签、亲和性**，选最合适的 | 放哪 |
| ③ | API Server | 把调度决定**再写入 etcd** | 决定也要成为「记录在案」的状态 |
| ④ | kubelet | 一直在 `watch` API Server，发现新活 → 创建 Pod、拉镜像、启动容器、健康检查 | 谁来真正干 |
| ⑤ | kubelet | 容器跑起来后**上报状态** | 光球跑完全程 |
| ⑥ | Controller Manager | 后台默默看着，确保实际状态跟期望状态一致 | ==声明式的精髓== |

> [!important] ⭐ 视频原话
> **「你说要什么，K8s 负责怎么达到」** —— 声明式不是 `apply` 执行一次，而是 etcd 里有了一份期望，多个控制器循环不停把实际拉回期望。

> [!note] 🧩 课外补充（非视频内容）
> - ① 里「验证身份 / 检查权限 / 校验格式」对应 **Authentication → RBAC Authorization → Admission（校验 + Mutating/Validating Webhook）**；`--dry-run=client` 只做客户端校验，不覆盖服务端 admission。
> - ② 的 Scheduler 实际是 **Filter → Score → Bind** 三步，见 [[#十一、调度三步与 Taint / Toleration / Affinity]]。
> - 各组件都通过 **watch / list** 与 API Server 交互，不直接读 etcd；这是「唯一入口」在源码层面的含义。

> [!tip] 💡 大白话
> **你递一张订单，前台盖章存档，调度员挑泊位，管家领活、找手脚搬箱、验货、回报——巡检员一直在旁边盯着有没有跑偏。**

---

## 四、Pod 与容器：为什么不是一个东西

```mermaid
flowchart LR
  subgraph POD["Pod 最小调度单位 一个共享套间"]
    C1["主应用容器 一职责"] 
    C2["日志收集 agent sidecar 一职责"]
    NET["共享 network namespace 同一个 IP 可 localhost 互访"]
    VOL["共享 volume 同一个目录 两边都能读写"]
    C1 --- NET
    C2 --- NET
    C1 --- VOL
    C2 --- VOL
  end
  POD -->|"被调度到"| NODE["Node 泊位"]
```

| 追问 | 视频回答 |
|---|---|
| Pod 和容器什么关系 | ==Pod 是最小调度单位，容器是 Pod 里的运行单元==；一个 Pod 可装一个或多个容器 |
| 为什么要装多个 | 两个进程必须紧密协作，例如**主应用 + 日志收集 agent**；共享网络与存储，通信开销几乎为零 |
| 共享网络是什么 | 同一 Pod 内容器共享 **network namespace**、同一个 IP，可用 `localhost` 互访 |
| 共享存储是什么 | 共享 **volume**（字幕作 `win`），同一个目录两边都能读写 |
| 为什么不把两个进程塞一个容器 | ==容器最佳实践是一容器一职责==；分成两个容器可**独立升级、独立伸缩**，又通过 Pod 共享资源 |

> [!tip] 💡 大白话
> **Pod 是套间，容器是室友；室友共用一个门牌（IP）和一个书架（volume），但各干各的活、各自升级。**

---

## 五、Deployment 与 ReplicaSet：蓝图与复制机器

```mermaid
flowchart LR
  D["Deployment 蓝图 管数量 + 管版本"] --> RS1["ReplicaSet v1 旧复制机器"]
  D --> RS2["ReplicaSet v2 新复制机器"]
  RS1 --> P1["Pod v1"]
  RS1 --> P2["Pod v1"]
  RS2 --> P3["Pod v2"]
  RS2 --> P4["Pod v2"]
  D -.->|"滚动更新 逐步迁移"| RS2
  D -.->|"rollout undo 回滚"| RS1
  RS2 -.->|"期望 3 实际 2 立刻补一个"| P5["新 Pod"]
```

| 概念 | 港口/工厂比喻 | 职责 |
|---|---|---|
| **Deployment** | 蓝图 | 声明「我要 3 个一模一样的 Pod」，**还管版本** |
| **ReplicaSet** | 复制机器 | 负责**维持这个数量**；发现期望 3 实际 2，立刻创建一个新的补上 |
| **滚动更新** | 换机器 | Deployment 创建**新的 ReplicaSet v2**，逐步把 Pod 从旧 RS 迁到新 RS |
| **回滚** | 切回旧机器 | 视频说法「把 Deployment 指向旧的 ReplicaSet，秒级完成」；`revisionHistoryLimit` 默认保留 **10 个历史版本** |

> [!warning] ⚠️ 口径校正：回滚不是「改个指针」
> `kubectl rollout undo` 实际是把 Deployment 的 **PodTemplate 回退到某个历史 revision**，再由新/旧 ReplicaSet **缩扩容**完成替换；「指向旧 RS、秒级完成」是便于理解的简化，真实切换时间取决于 Pod 就绪速度与滚动策略。历史版本数由 `spec.revisionHistoryLimit` 控制（默认 10），视频说「默认保留十个」是对的。

> [!tip] 💡 大白话
> **Deployment 是蓝图，ReplicaSet 是照着蓝图开的复制机器；升级不是修机器，是开一条新产线再逐步搬过去。**

---

## 六、Service：稳定路牌、标签选择器与三种类型

```mermaid
flowchart LR
  CLI["客户端 只认稳定地址"] --> SVC["Service 固定虚拟 IP ClusterIP"]
  SVC -->|"label selector 匹配 app=myapp"| EP["Endpoints 列表 实时更新"]
  EP --> P1["健康 Pod A"]
  EP --> P2["健康 Pod B"]
  P3["未就绪 Pod C"] -.->|"readiness 失败被摘除"| EP
  SVC -.->|"负载均衡 默认轮询 视频说法"| EP
  EXT["集群外部"] -->|"NodePort / LoadBalancer"| SVC
```

| 追问 | 要点 |
|---|---|
| Pod IP 一直变，客户端访问谁 | Service 提供**固定虚拟 IP（ClusterIP）**，客户端只访问它 |
| 怎么知道后端有哪些 Pod | 在 Pod 上贴标签（如 `app=myapp`），Service 用**同样的 label selector** 匹配；匹配上的自动成为后端 |
| Pod 增减怎么办 | **Endpoints 列表实时更新**，不管 Pod 怎么漂移，稳定地址不变 —— 服务发现的核心 |
| 负载均衡呢 | Service 自带，视频说「默认轮询策略，均匀分给所有后端 Pod」 |
| 集群外部访问 | `ClusterIP` 只能集群内；`NodePort` 在每个 node 上开一个端口；`LoadBalancer` 再加一层云厂商外部负载均衡器 |

> [!warning] ⚠️ 口径校正：「默认轮询」要看 kube-proxy 模式
> kube-proxy 的 **iptables 模式**用 `statistic --mode random` 做**等概率随机**转发，并非严格 round-robin；**IPVS 模式**才显式支持 `rr`/`wrr` 等调度算法。视频的「默认轮询」是教学化说法。你在 [[0-K8s网络请求全过程]] 里抓过的 `KUBE-SVC-*` 规则正好能验证这一点。

> [!tip] 💡 大白话
> **Service 是港口里那块不换的路牌：箱子换了、泊位换了，路牌一直指得到正在干活的那批箱子。**

---

## 七、Namespace：港区隔离与「默认互通」的真相

```mermaid
flowchart TB
  subgraph CLUSTER["同一个集群 同一个港口"]
    subgraph NS1["dev 港区"]
      A1["Pod / Service / ConfigMap"]
    end
    subgraph NS2["staging 港区"]
      A2["Pod / Service / ConfigMap"]
    end
    subgraph NS3["production 港区"]
      A3["Pod / Service / ConfigMap"]
    end
  end
  A1 -.->|"网络默认互通"| A2
  A2 -.->|"网络默认互通"| A3
  NP["NetworkPolicy 微隔离"] -.->|"要彻底隔离必须加"| CLUSTER
```

- **是什么**：==虚拟分区==，可在同一集群创建 `dev` / `staging` / `production` 三个 namespace，像同一个港口划分不同港区。
- **隔离了什么**：**资源名称**和**大部分访问控制**（RBAC 的 Role/RoleBinding 就是 namespace 作用域）。
- **没隔离什么**：==网络上默认还是互通的==，要彻底隔离得加 **NetworkPolicy**（见 [[#九、⭐ 网络三层模型：Pod 网络 / Service 网络 / Ingress]]）。

> [!tip] 💡 大白话
> **Namespace 是港区划分：门牌和门禁分开了，但港区之间默认没有围墙，围墙要你自己砌（NetworkPolicy）。**

---

## 八、配置哲学：ConfigMap / Secret 与热更新口径

| 项 | ConfigMap | Secret |
|---|---|---|
| 存什么 | 普通配置：数据库地址、端口号 | 敏感信息：密码、证书、token |
| 怎么隔离 | — | 配合 **RBAC** 控制访问 |
| 为什么不用 YAML 写死 | ==写在 YAML 里，每次改配置都要重新构建镜像或改 Deployment 文件== | 同左 |

- **云原生配置哲学**：用 ConfigMap/Secret 后，**独立管理配置、独立更新**，换环境只换配置不改镜像（一次构建，多环境部署）。
- 与 [[#十五、完整部署演练与 Helm]] 的 `values-staging.yaml` / `values-prod.yaml` 是同一套思路的两层实现。

> [!warning] ⚠️ 口径校正：「pod 重启就能拿到新值」只是其中一条路径
> 视频原话「独立更新，pod 重启就能拿到新值」容易记成「改了配置必须重启 Pod」。准确行为分注入方式：
> - **环境变量 / `envFrom` 注入**：不会自动更新，==必须重建 Pod== 才生效；
> - **volume 文件挂载**：kubelet 会周期性同步**自动更新**（有延迟，通常分钟级），但用 `subPath` 挂载的**不会**自动更新；
> - 想让环境变量方式也「自动滚动」，实际靠 `rollout restart` 或给 Pod template 加配置 checksum annotation 触发更新。
>
> 另外 ==Secret 只是 base64 编码、不是加密==；更强安全要 etcd 静态加密或外部密钥管理，配合 [[#十二、资源、RBAC 门禁与三探针|RBAC]]，且绝不进 Git。

> [!tip] 💡 大白话
> **配置和镜像分开，就像货单和货分开：换目的地改货单就行，不用重新装箱。**

---

## 九、⭐ 网络三层模型：Pod 网络 / Service 网络 / Ingress

```mermaid
flowchart TB
  subgraph L3["最外层 Ingress 七层 HTTP 入口"]
    I1["按域名 + 路径路由 example.com 走前端 Service"]
  end
  subgraph L2["中间层 Service 网络 虚拟的"]
    S1["ClusterIP 不存在于任何网卡"]
    S2["只存在于 iptables 或 IPVS 规则里"]
    S3["kube-proxy 负责维护这些规则 把流量转到真实 Pod"]
    S1 --> S2 --> S3
  end
  subgraph L1["最底层 Pod 网络 扁平"]
    N1["每个 Pod 有自己的 IP"]
    N2["所有 Pod 之间可直接通信 不需要 NAT"]
    N3["K8s 只定义规范 实现靠 CNI 插件 Calico / Flannel / Cilium"]
    N1 --> N2 --> N3
  end
  L3 --> L2 --> L1
  FW["NetworkPolicy Pod 级防火墙 微隔离"] -.-> L1
```

| 层 | 关键点 | 视频原话 / 还原 |
|---|---|---|
| ① Pod 网络 | ==每个 Pod 有自己的 IP，所有 Pod 可直接通信，不需要 NAT== | K8s **只定义规范**，具体实现靠 **CNI 插件**（Calico / Flannel / Cilium）——「他们是网络工程师，负责在基础设施上铺出这个扁平网络」 |
| ② Service 网络 | **虚拟的**：ClusterIP 不存在于任何网卡，只存在于 **iptables 或 IPVS 规则**里 | kube-proxy 维护规则，把发往 ClusterIP 的流量转到真实 Pod |
| ③ Ingress | **七层 HTTP 流量入口**，可按域名和路径做路由 | 如 `example.com` 走前端 Service |
| 护栏 | **NetworkPolicy 是 Pod 级防火墙** | 默认 Pod 间网络全通；用它定义「谁可以访问谁」实现微隔离 |

> [!important] ⭐ 为什么这层最重要
> 前两篇只讲了「Service 给稳定地址、Ingress 是城门」，**本篇把它们归进一套三层模型，并点明「ClusterIP 不是真实网卡地址、只是规则」** —— 这是理解 [[0-K8s网络请求全过程]] 里 `KUBE-SVC-*` / `KUBE-SEP-*` 规则的上位框架。

> [!note] 🧩 课外补充
> - 「三层」是**教学分层**，不是 K8s 官方 API 分层；Ingress 是 HTTP 层资源，NetworkPolicy 的实现同样依赖 CNI 插件是否支持。
> - CNI 负责 Pod 网络；Service 转发由 kube-proxy（iptables / IPVS / eBPF 模式）；Ingress 需要独立的 **Ingress Controller**（见 [[3-入口层-Nginx-Ingress-Gateway]]）。

> [!tip] 💡 大白话
> **底层给每个箱子一个门牌，中层给一批箱子挂一块虚拟路牌（路牌只写在路由表上），外层是大门按域名指路；谁和谁能来往，再靠防火墙规则定。**

---

## 十、存储与有状态：PV / PVC / StorageClass / StatefulSet

```mermaid
flowchart LR
  POD["Pod"] -->|"PVC 存储需求 我要 20G ReadWriteOnce"| SC["StorageClass fast SSD 动态供应"]
  SC -->|"没有现成 PV 就调云厂商 API 建云盘"| PV["PV 实际存储 本地盘 / NFS / 云盘"]
  PV -->|"绑定"| POD
  subgraph STS["StatefulSet 有状态"]
    M0["mysql-0 稳定名称"] --> V0["独立 PVC 0"]
    M1["mysql-1 稳定名称"] --> V1["独立 PVC 1"]
  end
  POD -.->|"无状态改用 Deployment"| DEP["Deployment 副本可随意替换"]
```

| 概念 | 视频比喻 / 说法 | 准确要点 |
|---|---|---|
| **PV** | 实际存储资源，本地磁盘 / NFS / 云盘 | 集群级资源 |
| **PVC** | Pod 的存储需求（「我要 20G 的 ReadWriteOnce」），**Pod 不直接找存储** | 声明容量 + accessMode，系统自动匹配 |
| **StorageClass** | 定义如 `fast SSD`；没有现成 PV 时**自动调用云厂商 API 创建新云盘并绑定** | ==动态供应==，不用手动操作 |
| **StatefulSet** | MySQL 主从每实例数据不能混 | 保证每个 Pod 有**稳定名称**（mysql-0 / mysql-1）和**独立 PVC**；Pod 重建后重新绑定原 PVC，数据不丢也不混 |

> [!important] ⭐ 最核心的区分原则（视频原话）
> **无状态用 Deployment，有状态用 StatefulSet。** 可与 [[4-状态型中间件上不上K8s]] 的取舍一起读。

> [!tip] 💡 大白话
> **PVC 是租房需求、PV 是房源、StorageClass 是中介自动盖房；StatefulSet 则给每个租户固定门牌和固定储物柜，搬走再回来还是那一间。**

---

## 十一、调度三步与 Taint / Toleration / Affinity

```mermaid
flowchart LR
  F["① 过滤 Filter 排除不满足条件的 node"] --> S["② 打分 Score 在候选中选最优"] --> B["③ 绑定 Bind 把 Pod 绑到选中的 node"]
  RQ["资源检查 声明 requests node 剩余不够直接排除"] --> F
  TA["Taint NoSchedule 排斥标签 普通 Pod 过不去"] --> F
  AF["Affinity 偏好 吸引 Pod"] --> S
  TO["Toleration 钥匙 打开对应的锁"] -.-> TA
```

| 机制 | 方向 | 视频说法 | 补一句 |
|---|---|---|---|
| **requests 资源检查** | 过滤 | Pod 声明了 requests，node 剩余资源不够直接排除 | 看的是**声明的账本**不是实际用量（同前两篇的 `Insufficient CPU` 坑） |
| **Taint** | ==推（排斥）== | node 设排斥标签如 `NoSchedule`，「我不欢迎你」 | 常用于专用节点，如 GPU 节点只允许 GPU 任务 |
| **Toleration** | 配 Taint | 「给 Pod 加 toleration，就像一把钥匙能打开对应的锁」 | 容忍 ≠ 一定调度过去，只是不被排除 |
| **Affinity** | ==拉（吸引）== | 「我偏好这个 node」 | 一个推一个拉，方向不同但**互不冲突** |

> [!tip] 💡 大白话
> **先筛掉不合适的泊位，再给剩下的打分，最后把箱子绑到得分最高的那个；Taint 是门口「闲人免进」，Affinity 是「我更想停这儿」。**

---

## 十二、资源、RBAC 门禁与三探针

### 12.1 requests / limits

| 项 | 视频说法 | 准确口径 |
|---|---|---|
| `requests` | **最低保障**，node 上至少给你留这么多 | 决定能否被调度；不设就是 BestEffort |
| `limits` | **最高上限**，最多只能用这么多，超了被限流或杀掉 | ==CPU 超限是限流（throttle），内存超限是 OOMKilled== |
| 怎么定值 | [[#十三、故障定位与生产避坑地图\|OOMKilled 那节]]：测试环境跑一段，`kubectl top pod` 看实际内存，**limits 设为峰值 1.5～2 倍**，requests 设为平均使用量 | 太低被杀、太高浪费 |

### 12.2 RBAC：K8s 的门禁系统

```mermaid
flowchart LR
  SA["ServiceAccount / 用户 身份"] --> RB["RoleBinding 发卡动作 限定在某 namespace"]
  SA --> CRB["ClusterRoleBinding 全集群范围绑定"]
  R["Role 区域门禁卡 只在某 namespace 有效"] --> RB
  CR["ClusterRole 全局门禁卡 整个集群通行"] --> CRB
  RB --> API["API Server 默认拒绝 没声明就没权限"]
  CRB --> API
```

| 概念 | 视频比喻 | 例子 |
|---|---|---|
| `Role` | 区域门禁卡 | 只能看 `dev` 命名空间的 Pod |
| `ClusterRole` | 全局门禁卡 | 管理所有 Node |
| `RoleBinding` / `ClusterRoleBinding` | **发卡的动作** | 把权限绑给某用户或 ServiceAccount |

> [!danger] ⭐ 最小权限原则
> **「图省事直接 cluster-admin」= 把所有钥匙都给了别人**，一旦被攻破就是全面失控；按需分配、越细越好。视频举例：Pod 报 `Forbidden` 访问不了 Secret，大概率就是 RBAC 没声明权限（默认拒绝）。

### 12.3 ⭐ 三种健康检查探针

```mermaid
flowchart LR
  START["Pod 启动"] --> SUP["startupProbe 启动检查"]
  SUP -->|"通过之前 另两个不生效"| LIV["livenessProbe 还活着没"]
  SUP --> RD["readinessProbe 能不能接客"]
  LIV -->|"连续失败 kubelet 杀掉重启"| RESTART["重启 自愈基石"]
  RD -->|"失败 从 Endpoints 摘掉 不接收流量 但不重启"| EP["Service Endpoints"]
```

| 探针 | 解决哪个阶段 | 失败后果 | 视频细节 |
|---|---|---|---|
| `startupProbe` | 慢启动保护（Java 应用加载一大堆依赖） | ==通过之前 liveness / readiness 不会开始检查==，避免没启动完被误杀 | — |
| `livenessProbe` | 检查还活着没 | 连续几次失败 **kubelet 杀掉容器重启** | 例如 HTTP 返回 200 或 TCP 端口通；自愈能力的基石 |
| `readinessProbe` | 检查能不能接客 | ==从 Service 的 Endpoints 摘掉，不接收流量，但不会被重启== | 如正在加载缓存、预热连接池：活着但没准备好 |

> [!quote] 口诀
> **liveness 管重启，readiness 管流量，startup 管慢启动保护。**

> [!warning] ⚠️ 探针配置不当是生产事故高发区
> - `liveness` 太敏感 → 频繁重启，日志看着完全正常（排查最费时间）；
> - `readiness` 没配 → 流量打到未就绪的 Pod；
> - 调优：`failureThreshold` 设 **3 次以上**、`periodSeconds` 不要太短；若用 HTTP 接口，**probe 接口要足够轻量**（字幕作 `Mac 接口`，推测）。

> [!tip] 💡 大白话
> **startup 是「等我穿好工服」，liveness 是「人还在不在」，readiness 是「现在能不能接客」——三种检查分别决定「别杀我」「杀不杀」「给不给活」。**

---

## 十三、故障定位与生产避坑地图

### 13.1 万能公式：三条命令覆盖 90%

```mermaid
flowchart LR
  A["kubectl describe pod 看 events"] --> B["kubectl logs 看日志"] --> C["kubectl logs --previous 看上次崩溃日志"]
  A -.->|"任何问题的起点"| E["Events 是金矿"]
```

| 症状 | 根因 / 处理 |
|---|---|
| `CrashLoopBackOff` | 容器反复崩溃重启；根因很多：**启动命令错、依赖服务没起、配置文件路径不对、权限不足** → 先看日志里的错误信息，针对性解决 |
| `ImagePullBackOff` | 镜像拉不到三常见原因：镜像名/tag 拼错、私有仓库没配 `imagePullSecrets`、**网络不通**；第一件事先 `docker pull` 试试能不能拉到 |
| `OOMKilled` | 测试环境跑一段用 `kubectl top pod` 看实际内存，**limits 设为实际峰值 1.5～2 倍**，requests 设为平均使用量；太高浪费、太低被杀 |
| `Pending` | 通常资源不足或没有匹配的 node，**看 Scheduler events** 就知道 |

> [!note] 🧩 与前两篇的差异
> 前两篇把 `ImagePullBackOff` 第三原因写成「tag 不存在」，本篇写「网络不通」；两处都是视频口播，==实际排查应把「tag 不存在 / 网络不通 / 私有仓库认证」并列都试==。前两篇的六步排障法（`get → describe → logs → exec → top → events`）比本篇三条命令更完整，两者可叠用。

### 13.2 生产避坑地图

> [!warning] 视频说「标注了五个最常见的生产级问题」，逐句核对**实际展开四条**
> 本篇按口播原样整理四条，不硬凑第五条；`resource quota` 在 ① 和 ④ 各被提到一次，容易误数成两条。

| # | 坑 | 视频案例 | 护栏 |
|---|---|---|---|
| ① | **不设资源限制** | 一个 Java 服务内存泄漏把整个 node 资源吃光，其他服务全挂 | 必须设 `requests`/`limits`；更进一步每个 namespace 设 **ResourceQuota** |
| ② | **livenessProbe 太敏感** | Pod 不断重启但日志完全正常，排查好久 | `failureThreshold` ≥3、`periodSeconds` 别太短、HTTP probe 接口要轻量 |
| ③ | **没设 PDB** | `node drain` 可能同时干掉你所有副本，造成服务中断 | `PodDisruptionBudget` 声明**自愿中断**时至少保留多少 Pod 在线 |
| ④ | **ResourceQuota / LimitRange 缺失** | 实习生跑了个无限循环的 CronJob 把集群内存用完 | 每个 namespace 的 ResourceQuota 和 LimitRange 是**安全底线，不是可选项** |

> [!note] 🧩 口径补充
> - **PDB 只管「自愿中断」**（节点维护、升级、`kubectl drain`），节点宕机等非自愿中断它管不了。
> - **ResourceQuota 是 namespace 级总量上限**（总 CPU/内存/对象数），**LimitRange 是单个对象的默认值与上下限**，两者作用层级不同。
> - 与前两篇的「五大典型故障分诊」互补：那篇讲**单个 Pod 的病**，本篇讲**整个集群的护栏**。

> [!tip] 💡 大白话
> **三条命令管「看病」，四条护栏管「别让一个团队把整座港口拖垮」。**

---

## 十四、六条调试命令与可观测性三支柱

### 14.1 六个最常用命令（视频原话还原）

| # | 命令 | 用途 |
|---|---|---|
| ① | `kubectl describe <resource>` | 看资源详情和 **Events**，排查任何问题的起点 |
| ② | `kubectl logs -f --tail=100` | 实时跟踪日志只看最后 100 行，避免刷屏；多容器 Pod 加 `-c <容器名>` 指定容器 |
| ③ | `kubectl top` | 查看资源使用率，定位资源瓶颈 |
| ④ | `kubectl get -o wide` | 广视角查看资源列表，一眼看到状态异常的 Pod |
| ⑤ | `kubectl port-forward` | ==调试神器==：把集群里的 service 映射到本地端口，不用暴露公网就能测试开发环境 |
| ⑥ | `kubectl edit` | 直接在线修改资源配置，改完立刻生效 |

> [!warning] ⚠️ 口径校正：`kubectl edit` 别带进生产
> 视频说「调试时省去重新 apply」——**学习/调试环境可以**，生产环境应走 `apply` + 版本化的 YAML / GitOps，`edit` 没有审计与版本跟踪，容易形成「集群实际状态 ≠ 仓库声明」的漂移。

### 14.2 ⭐ 可观测性三大支柱

```mermaid
flowchart TB
  subgraph OBS["三大支柱 缺一不可"]
    M["Metrics 指标"] --> M1["Prometheus 采集 CPU 内存 Pod 数量 请求延迟"]
    M1 --> M2["Grafana 可视化 仪表盘"]
    L["Logging 日志"] --> L1["ELK Elasticsearch + Logstash + Kibana"]
    L --> L2["PLG Promtail + Loki + Grafana"]
    T["Tracing 链路追踪"] --> T1["Jaeger / Zipkin 追踪每个请求完整链路"]
  end
  M2 -.->|"指标异常跳到对应时间段日志"| L1
  L1 -.->|"再跳到慢请求链路"| T1
  M2 -.->|"Grafana 关联分析 统一面板互相跳转"| T1
```

| 支柱 | 工具链 | 解决什么 |
|---|---|---|
| **Metrics** | Prometheus（采集）+ Grafana（可视化） | 集群的**体检报告**，看 CPU/内存/Pod 数/请求延迟 |
| **Logging** | ELK 或 PLG（Promtail + Loki + Grafana） | 所有 Pod 日志集中收集索引，查问题比 `kubectl logs` 高效 |
| **Tracing** | Jaeger / Zipkin | 一个请求经过十几个服务，告诉**哪个环节慢了、哪个出错了**；排查跨服务问题不用大海捞针 |

> [!note] 🧩 课外补充
> 现代栈常把 Tracing 换成 **OpenTelemetry + Tempo/Jaeger**，Grafana 里 metrics ↔ logs ↔ traces 的互相跳转需要配置数据源关联（correlations / derived fields），不是开箱即有。

> [!tip] 💡 大白话
> **指标告诉你「哪不对」，日志告诉你「报了什么错」，链路告诉你「十几个服务里卡在哪一环」。**

---

## 十五、完整部署演练与 Helm

```mermaid
flowchart LR
  Y1["写 Deployment YAML 管副本与更新策略"] --> DR["kubectl apply --dry-run=client 校验语法"]
  Y2["写 Service YAML 管网络暴露"] --> DR
  DR --> AP["apply 正式部署"]
  AP --> V1["get pods 确认 Running 且 Ready"]
  V1 --> V2["logs 看应用日志有无报错"]
  V2 --> V3["port-forward 本地测试 或用外部 IP"]
  V3 --> EXP["选暴露方式 NodePort / LoadBalancer / Ingress+ClusterIP"]
  EXP --> HELM["Helm chart 打包 一键安装升级回滚"]
```

**部署三步验证 + 暴露方式选择**

| 场景 | 视频建议 |
|---|---|
| 开发测试 | `NodePort` 足够，直接 `node IP + 端口` 访问 |
| 生产有云厂商 LB | `LoadBalancer` 类型，自动创建外部负载均衡器 |
| 用 Ingress 统一入口 | Service 用 `ClusterIP` 就行 |
| YAML 组织 | ==建议 Deployment 与 Service 分开写==：职责清晰、维护方便 |
| 上线前 | 先 `kubectl apply --dry-run=client` 校验语法，再 apply，避免线上误操作 |

**Helm：K8s 的包管理器**

| 项 | 还原 |
|---|---|
| 定位 | 相当于「app store」，把一组相关 YAML 打包成一个 **chart**，一键安装、升级、回滚整个应用 |
| 目录结构 | `Chart.yaml`（元信息）、`values.yaml`（可配置参数）、`templates/`（模板化 YAML） |
| 参数化 | Go template 语法，如 `{{ .Values.replicaCount }}` |
| 多环境 | 同一个 chart 换 values 文件：`values-staging.yaml` 一个副本，`values-prod.yaml` 五个副本 + 资源限制 |

> [!note] 🧩 课外补充
> Helm v3 已移除 Tiller；`helm upgrade --install`、`helm rollback` 对应视频说的「一键升级回滚」，且 release 历史与 Deployment 的 `revisionHistoryLimit` 是两层不同机制。

> [!tip] 💡 大白话
> **手写 YAML 是照着单子一条条填，Helm 是把单子做成模板：换个 values 文件，同一套图纸盖出开发版和生产版。**

---

## 十六、进阶三件套与学习路径

| 优先级 | 方向 | 视频说法 |
|---|---|---|
| ① | **ArgoCD / Flux（GitOps）** | 「让 Git 仓库变成你的部署真相」 |
| ② | **HPA** | 基于 CPU、内存或自定义指标自动扩缩容 |
| ③ | **服务网格（Istio 系）** | 流量治理：熔断、限流、==mTLS 加密== |

> 视频原话：「这三个掌握好，你就从**会用 K8s** 进阶到**用好 K8s**。」

**学习路线（视频最后给的）**：==先理解架构 → 再学核心资源对象 → 然后深入网络 / 存储 / 安全 → 最后到生产实践==，每个环节都要动手，「光看不练等于没学」。

三个深入建议：① 用 **KillerKoda / Play with Kubernetes** 免费在线集群动手；② 考 **CKA** 倒逼系统掌握集群管理能力；③ 读**官方文档**（质量极高）。

> [!quote] 视频收尾
> **「K8s 不是目的，解决实际问题才是学以致用。」从手工码头到智能港口，边用边学，祝你航行顺利。**

---

## 十七、落地对照：与 106 k3s 及已有笔记

> [!info] 依据 [[2-系统架构总览]]、[[0-K8s网络请求全过程]]、[[6-实战-业务上k3s与对接Docker中间件]] 等做的**延伸对照，非视频内容**
> 环境：**106 单机 k3s v1.36.2 · 48G · i5-8400 · flannel vxlan · Pod CIDR 10.42.0.0/24 · 业务进 K8s、中间件仍在宿主机 Docker**

| 本篇知识点 | 你的 106 现状 / 已有笔记 | 可对照检查 |
|---|---|---|
| **`apply` 全链路** | [[2-系统架构总览]] 有六层架构 | 按「认证→鉴权→校验→etcd→Scheduler→kubelet→上报」逐步 `kubectl get --watch` 观察一次部署 |
| **网络三层：Pod 网络 / CNI** | flannel vxlan，[[0-K8s网络请求全过程]] 抓过包级流转 | ⭐ 视频「K8s 只定义规范，CNI 实现」正好解释你笔记里的 flannel 在干什么 |
| **Service 网络：ClusterIP 只在规则里** | 同篇抓过 `KUBE-SVC-*` / `KUBE-SEP-*` | ⭐ 直接验证「ClusterIP 不存在于任何网卡」；并对照 iptables 随机 vs IPVS rr 的口径 |
| **Ingress / cert-manager** | [[1-SpringBoot上K8s与入口证书管理]] 记「无 Controller、无 cert-manager」；[[6-实战-业务上k3s与对接Docker中间件]] 已补装 ingress-nginx；[[3-入口层-Nginx-Ingress-Gateway]] | 用本篇「七层入口」把三篇串起来 |
| **Namespace / NetworkPolicy** | 尚未体现 | 单机可先建 `dev`/`prod` 两个 ns 练 RBAC 与隔离；注意**网络默认互通** |
| **ConfigMap / Secret 热更新** | [[1-SpringBoot上K8s与入口证书管理]] 有配置分层五层表 | ⭐ Spring Boot 用环境变量注入 → 改 ConfigMap **必须重启 Pod**，别指望热更新 |
| **StatefulSet / PV / PVC** | 中间件仍在宿主机 Docker，[[4-状态型中间件上不上K8s]] 结论单机先不上有状态 | 若要练 MySQL 主从，正好按本篇的 StatefulSet + 独立 PVC 做 |
| **调度三步 / Taint** | 单机无多节点调度 | 概念可学，实测需多节点；`kubectl describe node` 看单机资源账本 |
| **requests / limits / ResourceQuota** | 尚未体现 | ⭐ 48G 单机更要设；与前两篇结论一致：四件护栏里它排第一 |
| **三探针** | 尚未体现 | Spring Boot actuator + `startupProbe`（Java 慢启动），`failureThreshold` ≥3、接口轻量 |
| **PDB / 可观测性三支柱** | 尚未体现 | 单机 `drain` 场景少，但 Prometheus+Grafana 值得先搭；后续接你的 LangSmith trace 思路看调用链 |
| **Helm / GitOps** | [[5-106服务梳理与K8s迁移规划]] 是迁移规划 | 规划落地时按本篇「Deployment/Service 分开写 + dry-run + 三步验证」固化流程 |

> [!tip] 💡 大白话
> **你已有的 7 篇笔记正好覆盖本篇的架构与网络两层，最划算的补法还是那四件护栏（三探针 + requests/limits + RBAC + 排障套路），再加一个「按 `--dry-run=client` → apply → 三步验证」的固定部署习惯。**

---

## 十八、面试 / 复盘速查

| 追问 | 答题要点 |
|---|---|
| **K8s 出身 / 为什么需要它** | 脱胎于 Google Borg 十几年、几十亿容器经验，2014 开源；规模从 3 → 20 → 100 跨机器，手工/Compose/Swarm 逐级力不从心 |
| **`kubectl apply` 之后发生了什么** | ⭐ API Server 认证/鉴权/校验 → 存 etcd → Scheduler 发现并选 node（资源/标签/亲和性）→ 回报 API Server 写回 etcd → kubelet watch → 拉镜像/起容器/健康检查 → 上报；Controller Manager 后台收敛 |
| **声明式管理精髓** | 你声明期望状态，控制器循环负责**达到并维持** |
| **Pod 和容器区别** | Pod 是最小调度单位，容器是运行单元；共享 network namespace 与 volume；一容器一职责，sidecar 典型 |
| **Deployment / ReplicaSet 分工** | Deployment 管数量**+版本**，ReplicaSet 维持数量；滚动更新=新建 RS v2 逐步迁移；回滚靠 `revisionHistoryLimit` 历史（默认 10） |
| **Service 怎么找到后端** | label selector 匹配 → Endpoints 实时更新；ClusterIP 稳定地址 + 负载均衡；⚠️ iptables 模式是随机不是严格轮询 |
| **Namespace 隔离了什么** | 资源名称 + 大部分访问控制；==网络默认互通==，彻底隔离要 NetworkPolicy |
| **ConfigMap 改了要不要重启 Pod** | 环境变量注入必须重建；volume 挂载自动同步（subPath 除外）；Secret 只是 base64 |
| **K8s 网络三层** | Pod 网络（每 Pod 一 IP、扁平、CNI 实现）/ Service 网络（ClusterIP 只在 iptables/IPVS 规则里）/ Ingress（七层域名路径路由） |
| **无状态 vs 有状态** | Deployment vs **StatefulSet**（稳定名称 mysql-0/1 + 独立 PVC，重建后重新绑定原 PVC） |
| **调度三步与 Taint/Affinity** | Filter → Score → Bind；Taint 排斥（推）+ Toleration 钥匙，Affinity 吸引（拉），互不冲突 |
| **三探针区别** | startup 通过前另两个不生效；liveness 失败重启，readiness 失败摘出 Endpoints 不重启 |
| **RBAC 四件套** | Role / ClusterRole 定权限，RoleBinding / ClusterRoleBinding 绑定；默认拒绝、最小权限，别 cluster-admin |
| **PDB / ResourceQuota / LimitRange** | PDB 管自愿中断最少在线副本；Quota 是 ns 级总量；LimitRange 是单对象默认值与上下限 |
| **三条万能命令** | `describe`（Events 金矿）→ `logs` → `logs --previous`，视频称覆盖 90% |
| **可观测性三支柱** | Metrics（Prometheus+Grafana）/ Logging（ELK 或 PLG）/ Tracing（Jaeger、Zipkin），Grafana 可关联跳转 |
| **Helm chart 结构** | `Chart.yaml` + `values.yaml` + `templates/`，Go template 参数化，换 values 文件切环境 |

---

## 附录 A：语音转写（ASR）勘误对照

> [!warning] 阅读 [[K8s从入门到精通：港口隐喻全解]] 原始字幕时务必对照此表
> 同系列前两篇的勘误在 [[K8s避坑指南：从入门到生产实战（详细整理版）#附录 A：语音转写（ASR）勘误对照|姊妹篇附录 A]]；本表只收**本篇独有/本篇高频**的错译。标注「推测」的按上下文与发音还原。

| 原稿（错） | 正确 | 出现位置 |
|---|---|---|
| **cooper nice / K8S** | ⭐ **Kubernetes / K8s** | 00:30 起全文 |
| **手动 docker run1把缩 / 几箱子或你自己搬得动100箱** | 手动 `docker run` **一把梭** / 几个箱子你自己搬得动，100 箱呢 | 00:13、00:23 |
| **放哪挂了怎么补 / 部位 / 泊位** | 放哪、**挂了怎么补**；`部位` 多为 **泊位** | 00:39、02:18、02:37 |
| **google内部的bug系统 / 几10亿个容器** | ⭐ **Borg**（Google 内部集群管理系统）/ **几十亿**个容器 | 01:03、01:07 |
| **compose编排100个跨机器的swarm** | Compose 编排；100 个跨机器 **Swarm** 力不从心 | 00:53 |
| **API server 是门卫兼前台 / 最大最中间的楼** | 唯一入口的比喻 | 01:49、01:53 |
| **act / ACTIK / act1存好 / 存进act** | ⭐ **etcd**（档案室、集群记忆、唯一入口的落库点） | 01:57、02:00、03:34、03:41 |
| **controler manager 是巡检员** | **Controller Manager** | 02:19 |
| **CUBT / CUBERT / CUBATE / CUBOT** | ⭐ **kubelet**（同一词四种错法） | 02:30、03:00、03:09、14:42 |
| **cube proxy / cuba proxy** | **kube-proxy** | 02:40、03:11 |
| **container 就是真正跑容器的引擎** | ⭐ **containerd / Container Runtime**（CRI） | 02:55、03:02 |
| **cooper cctl apply / cooper Ctrl API server act schedule** | ⭐ **`kubectl apply`** / 核心链路 `kubectl → API Server → etcd → Scheduler` | 03:18、04:16 |
| **跟着这个光球走一趟** | 动画里的指示光球，非术语 | 03:23 |
| **act cubate容器** | `etcd → kubelet → 容器` | 04:20 |
| **怎么答到** | 怎么**达到** | 04:33 |
| **network name space / local host / 共享 win** | `network namespace` / `localhost` / **volume**（推测） | 05:06、05:14、05:16 |
| **REPLICSET / raid set / REPLICASET / 新的raid set v2** | ⭐ **ReplicaSet** | 05:34、05:44、06:00、06:16 |
| **就replic set默认保留十个历史版本** | `revisionHistoryLimit` 默认 **10** | 06:16 |
| **健康的pad / 后端pod / pd** | **Pod** | 06:54 起多处 |
| **App my app service** | 标签 `app=myapp` 与同 selector | 07:06 |
| **end points 列表** | **Endpoints** | 07:13、14:59 |
| **NO port / load balancer / NOPORT / note port** | **NodePort** / **LoadBalancer** | 07:36、07:42、21:46、21:40 |
| **name space / NAMESPACE / dave staging production** | **Namespace**；`dev` / `staging` / `production`（`dave` 为 dev 推测） | 07:52、08:07、07:55 |
| **APPETLES 或 IP vs 规则** | ⭐ **iptables** 或 **IPVS** 规则 | 09:36 |
| **CELIUM / Calico / Flannel** | **Cilium**（另两个正确）——三者是 CNI 插件 | 09:20～09:21 |
| **不需要net / K8S只定义了规范** | 不需要 **NAT**；K8s 只定义 **CNI 规范** | 09:08、09:15 |
| **example点com走前端service** | `example.com` 走前端 Service | 10:00 |
| **read write ones** | **`ReadWriteOnce`（RWO）** | 10:35 |
| **storage class 比如fast SSD pvc** | **StorageClass** 动态供应 | 10:44～10:53 |
| **my SQL主从 / MYSQL0 / MYSQL1 / STATEFULSET** | **MySQL** 主从 / `mysql-0` / `mysql-1` / **StatefulSet** | 11:02～11:25 |
| **把pd放到哪个node / 哪些条件会过滤掉note / note drain** | **Pod** / **Node** / `kubectl drain node` | 11:31、11:46、17:53 |
| **tint / TT / 有TT的node** | ⭐ **Taint**（污点） | 11:55、12:03、12:12 |
| **NO schedule / toleration / affinity** | **`NoSchedule`** / Toleration / Affinity | 11:58、12:08、12:19 |
| **爆forbidden** | 报 `Forbidden`（RBAC 拒绝） | 12:49 |
| **roll 和 cluster roll / ROBINDING / cluster robinding / roll bending** | ⭐ **Role / ClusterRole / RoleBinding / ClusterRoleBinding** | 13:05～13:36 |
| **默认拒绝 / 直接cluster admin绝对正确** | 默认拒绝；「**不要**图省事直接 cluster-admin」——字幕把否定听丢了 | 13:05、13:43 |
| **Startup probe / LIVENUS / Readiness Probe / LIVENESS** | `startupProbe` / `livenessProbe` / `readinessProbe` | 14:07～15:06 |
| **CUBOT会杀掉容器重启 / Mac接口要足够轻量** | kubelet 杀掉容器重启；**probe 接口**要轻量（推测） | 14:42、17:37 |
| **崩为就绪的pod / 流量达到为就绪的pod** | 流量打到**未就绪**的 Pod | 15:22 |
| **Cooper cctl Describe pod / logs previous** | `kubectl describe pod` / `kubectl logs --previous` | 15:33、15:37 |
| **image po secrets / 先docker破试试 / o o m killed** | `imagePullSecrets` / `docker pull` / **OOMKilled** | 16:09、16:13、16:16 |
| **看schedule events / B坑地图 / 五个最常见的生产及问题** | 看 **Scheduler events** / **避坑地图** / 生产级问题 | 16:46、16:52、16:56 |
| **一个java服务内存泄漏 / resource qua / pop disruption budget / p dB** | Java 服务 / **ResourceQuota** / **PodDisruptionBudget（PDB）** | 17:02、17:13、17:41 |
| **Failure threshold / Period seconds / note drain** | `failureThreshold` / `periodSeconds` / `kubectl drain` | 17:31、17:33、17:53 |
| **无限循环的crown job / limit range** | **CronJob** / **LimitRange** | 18:00、18:06 |
| **cooper cctl logs f tale等于100 / 加C1加容器名 / get or wide** | ⭐ `kubectl logs -f --tail=100` / `-c <容器名>` / `get -o wide` | 18:31、18:44、18:51 |
| **多龙气pod / Cooper ctrl port forward / Cooper Ctrl edit** | 多容器 Pod / `kubectl port-forward` / `kubectl edit` | 18:39、19:02、19:11 |
| **Matrix / Login / Tracing** | ⭐ **Metrics / Logging / Tracing**（可观测性三支柱） | 19:25～19:26 |
| **PROMETHEUS加graph anna / promises us / graph fina / GRAPHA / GRAPANA** | **Prometheus + Grafana** | 19:30～20:33 |
| **elk / elastic search加LOGSTASH加KBA / pll g prom tale / loci** | **ELK** / Elasticsearch + Logstash + **Kibana** / **PLG（Promtail）** / **Loki** | 19:48～19:57 |
| **YAGGER或zip in** | **Jaeger** 或 **Zipkin** | 20:14 |
| **先写y a m l / DRUN等于client** | 写 YAML / `kubectl apply --dry-run=client` | 20:51、21:13 |
| **HM / HMK8S的包管理器 / 相当于app或样** | ⭐ **Helm**（K8s 包管理器，相当于 app store） | 22:05～22:07 |
| **chart e m l / values e m l / 花括号values replicaccount** | `Chart.yaml` / `values.yaml` / `{{ .Values.replicaCount }}` | 22:20、22:22、22:27 |
| **values steve eml / values prod eml / DAVE用** | `values-staging.yaml` / `values-prod.yaml` / dev 用 | 22:40～22:44 |
| **ARGOCD或flex直线githus get仓库便你的部署真相** | **ArgoCD 或 Flux（GitOps）**，让 Git 仓库成为部署真相（`githus get` 推测为 GitOps/Git） | 22:54 |
| **HPA / SDO服务网格 / NTLS加密** | HPA / **Istio 系服务网格**（推测）/ **mTLS** 加密 | 22:59、23:03、23:07 |
| **动手链kilo koda / play with k8S / 考KA认证** | **KillerKoda** / Play with Kubernetes / **CKA** 认证 | 23:33、23:35、23:38 |

---

## 附录 B：命令速查表

> [!info] 视频里出现/隐含的命令，均按标准 `kubectl` 语法还原（字幕写法见 [[#附录 A：语音转写（ASR）勘误对照]]）

```bash
# ① 上线前：先客户端校验，再正式 apply
kubectl apply --dry-run=client -f deployment.yaml
kubectl apply -f deployment.yaml -f service.yaml

# ② 部署三步验证
kubectl get pods -o wide              # 确认 Running 且 Ready
kubectl logs <pod> -f --tail=100       # 多容器加 -c <容器名>
kubectl port-forward service/<name> 8080:80

# ③ 万能三条命令（视频称覆盖 90%）
kubectl describe pod <pod>            # Events 是金矿
kubectl logs <pod>
kubectl logs <pod> --previous         # 上一次崩溃的日志

# ④ 六条调试必会命令
kubectl get -o wide
kubectl top pod / top node
kubectl edit <resource>               # ⚠️ 仅调试环境，生产走 apply/GitOps

# ⑤ 更新与回滚
kubectl rollout status deployment/<name>
kubectl rollout undo deployment/<name>
kubectl rollout history deployment/<name>

# ⑥ 排障常用
kubectl get endpoints <service>       # selector 对不对
kubectl get events --sort-by=.metadata.creationTimestamp
kubectl drain <node>                 # 受 PDB 约束
```

```yaml
# 三探针最小骨架（Spring Boot 慢启动推荐）
startupProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  failureThreshold: 30      # 给足启动窗口
  periodSeconds: 5
livenessProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  failureThreshold: 3       # 视频：设三次以上
  periodSeconds: 10          # 视频：不要太短
readinessProbe:
  httpGet: { path: /actuator/health/readiness, port: 8080 }
  periodSeconds: 5
resources:
  requests: { cpu: "200m", memory: "512Mi" }   # 平均使用量
  limits:   { cpu: "1",    memory: "1Gi" }     # 实测峰值 1.5~2 倍
```

---

## 附录 C：30 秒速查与避坑地图

> [!abstract] 记住这 14 句
> 1. K8s 脱胎于 **Borg**，2014 开源；学它= 学 Google 的容器管理方法论。
> 2. `apply` 链路：认证/鉴权/校验 → **etcd** → Scheduler 选 node → 写回 etcd → **kubelet watch** → 拉镜像/健康检查/上报。
> 3. **Pod 是最小调度单位**，容器是运行单元；共享 network namespace 与 volume。
> 4. **Deployment 管版本、ReplicaSet 管数量**；滚动更新=新建 RS v2 逐步迁移，历史默认 10 个。
> 5. Service 靠 **label selector → Endpoints** 找后端；ClusterIP 只存在于 **iptables/IPVS 规则**。
> 6. Namespace 隔离名称与访问控制，**网络默认互通**；要隔离加 NetworkPolicy。
> 7. ConfigMap 环境变量注入**要重启 Pod**，volume 挂载自动同步（subPath 除外）；Secret 只是 base64。
> 8. 网络三层：**Pod 网络（CNI）/ Service 网络（虚拟）/ Ingress（七层）**。
> 9. **无状态 Deployment，有状态 StatefulSet**（稳定名称 + 独立 PVC）。
> 10. 调度 **Filter → Score → Bind**；Taint 推、Affinity 拉、Toleration 是钥匙。
> 11. `requests` 最低保障、`limits` 最高上限；CPU 超限限流、内存超限 OOMKilled。
> 12. RBAC 默认拒绝、最小权限；**别直接 cluster-admin**。
> 13. **liveness 管重启、readiness 管流量、startup 管慢启动**。
> 14. 三条命令 `describe → logs → logs --previous`；三支柱 **Metrics / Logging / Tracing**。

> [!danger] 避坑地图（视频展开四条）
> **① 不设资源限制**（连带每个 ns 的 ResourceQuota）｜**② liveness 太敏感**（failureThreshold ≥3、轻量接口）｜**③ 没设 PDB**（drain 可能一次干掉所有副本）｜**④ ResourceQuota / LimitRange 缺失**（一个 CronJob 吃光集群内存）。

---

## 附录 D：术语中英对照

| 中文 | 英文 / 字段名 |
|---|---|
| 声明式管理 | Declarative Management / Reconciliation Loop |
| 控制面 / 工作节点 | Control Plane / Worker Node |
| 唯一入口 / 集群记忆 | API Server / etcd |
| 调度员 / 巡检员 | Scheduler / Controller Manager |
| 节点管家 / 网络管家 / 运行时 | kubelet / kube-proxy / containerd（CRI） |
| 最小调度单位 | Pod（network namespace / volume / sidecar） |
| 蓝图 / 复制机器 | Deployment / ReplicaSet（`revisionHistoryLimit`） |
| 稳定路牌 / 后端列表 | Service（ClusterIP / NodePort / LoadBalancer）/ Endpoints |
| 虚拟分区 | Namespace |
| 配置 / 敏感配置 | ConfigMap / Secret |
| 容器网络接口 / 插件 | CNI（Calico / Flannel / Cilium） |
| 转发规则 | iptables / IPVS |
| 七层入口 / Pod 级防火墙 | Ingress / NetworkPolicy |
| 持久卷 / 申领 / 动态供应 | PV / PVC / StorageClass（`ReadWriteOnce`） |
| 有状态工作负载 | StatefulSet |
| 过滤 / 打分 / 绑定 | Filter / Score / Bind |
| 污点 / 容忍 / 亲和性 | Taint（`NoSchedule`）/ Toleration / Affinity |
| 最低保障 / 最高上限 | `resources.requests` / `resources.limits`；QoS |
| 门禁系统 | RBAC（Role / ClusterRole / RoleBinding / ClusterRoleBinding / ServiceAccount） |
| 三种探针 | `startupProbe` / `livenessProbe` / `readinessProbe`（`failureThreshold` / `periodSeconds`） |
| 中断预算 / 配额 / 默认值 | PodDisruptionBudget / ResourceQuota / LimitRange |
| 可观测三支柱 | Metrics（Prometheus+Grafana）/ Logging（ELK、PLG）/ Tracing（Jaeger、Zipkin） |
| 包管理器 | Helm（Chart.yaml / values.yaml / templates、Go template） |
| 进阶三件套 | GitOps（ArgoCD / Flux）/ HPA / Service Mesh（Istio、mTLS） |

---

## 附录 E：三篇分工与阅读顺序

| | 避坑指南（详细整理版） | 22 概念（详细整理版） | **本篇** |
|---|---|---|---|
| 视频 | BV1qcuP6hEBV | 同一视频的另一上传 BV1wWuF6FE8w | **BV1EZuA6YEno（另一条，约 24 分钟）** |
| 形态 | 叙事主线 + 五大故障分诊 | 22 张卡片 + 症状反查 | **架构进阶 + 生产化全景** |
| 回答 | 事情怎么一步步发生 | 某个概念叫什么、和谁有关 | **请求怎么流、网络怎么分层、怎么调度、怎么上线运维** |
| 独有 | 六步排障法、ASR 全表、命令速查 | 三条主线、自测清单 | **`apply` 全链路、网络三层、调度三步、Namespace、StatefulSet、PDB、可观测性、Helm/GitOps** |
| 建议顺序 | ① 先建立基础叙事 | ② 当名词表速查 | ③ **进阶与生产化**，与 [[0-K8s网络请求全过程]] 等实测笔记对照读 |

> [!tip] 💡 大白话
> **前两篇是「认识港口」，本篇是「跟着一个订单走完整座港口，再学会给港口装监控和护栏」。**

---

> [!quote] 视频收尾
> **K8s 不是目的，解决实际问题才是学以致用；边用边学，祝你航行顺利。**
>
> 原始字幕：[[K8s从入门到精通：港口隐喻全解]] ｜ 基础叙事：[[K8s避坑指南：从入门到生产实战（详细整理版）]] ｜ 概念速查：[[K8s从入门到实战：22个核心概念一次讲透（详细整理版）]]
