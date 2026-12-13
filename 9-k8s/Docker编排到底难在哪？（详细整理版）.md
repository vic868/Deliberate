---
title: "Docker 编排到底难在哪？（详细整理版）"
type: obsidian-note
chapter: "9-k8s · Docker 基础与容器编排前传"
source: "Docker编排到底难在哪？ (1).md"
created: 2026-12-13
status: 已完成
tags:
  - docker
  - 容器
  - namespace
  - cgroups
  - dockerfile
  - docker-compose
  - k8s
  - 容器编排
  - hpa
  - 视频笔记
视频来源: "https://www.bilibili.com/video/BV1AZhF6pEzC/"
来源作者: onedayhigh
原视频日期: 2026-08-27
视频时长: "约 18 分 42 秒"
分镜数: "22 个分镜（视频自述）"
---

# 🐳 Docker 编排到底难在哪？（详细整理版）

> [!abstract] 本篇重点
> - ==痛点：「在我电脑能跑综合征」== —— PHP / Node / Redis 版本对不上，Docker 一句话让代码在哪都跑得一模一样。
> - ==容器 vs 虚拟机：合租 vs 整租== —— 容器共享宿主机内核，几百毫秒启动、几十兆内存；VM 要带完整 Guest OS，几十秒启动。
> - ==⭐ Linux 三大魔法==：`namespace`（隔离墙）/ `cgroups`（资源围栏）/ `UnionFS`（镜像分层，公共部分只存一份）。
> - ==Docker 三件套==：镜像（模具）→ 容器（成品）→ 仓库（放模具的库房）；`Dockerfile` 是设计模具的图纸。
> - ==镜像瘦身两招==：先 `COPY package.json` 再拷源码命中构建缓存；**多阶段构建** 1.38G → 49MB，体积降 96%。
> - ==网络两坑==：默认 bridge 没有 DNS、`localhost` 在容器里指自己；用**自定义网络**让服务名成为域名。三种模式 `bridge / host / overlay`。
> - ==数据一定要外挂==：`volume`（生产统一用）/ `bind mount`（仅本地开发）/ `tmpfs`（内存、重启就丢）。
> - ==⭐ 编排五大核心问题==：服务发现、负载均衡、自我修复、水平伸缩、滚动更新 —— 从「手动管一台机器」到「系统自动管一个集群」。
> - ==HPA + 三探针 + 配置密钥分离 + 八条血泪教训==，是本篇相对前三篇最值钱的生产补充。

> [!note] 大白话
> **Docker 解决的是「打包」，编排解决的是「管一堆打包好的东西」；本篇就是前三篇 K8s 笔记开场那句「Docker 基础是前置技能」的正片。**

> [!warning] ⚠️ 定位：这是**第四篇，也是前传**
> 同作者 onedayhigh、同为「老马」对话体，但**不是前三篇的重复上传**：前三篇是 2026-08-04 的两条视频（同一段 17 分钟口播的两个 BV + 一条 24 分钟进阶版），本篇是 **2026-08-27 的新视频**，自述「22 个分镜」，约 18:42 / 517 行字幕。
>
> | 项 | 本篇 | 前三篇 |
> |---|---|---|
> | BV / 日期 | **`BV1AZhF6pEzC` / 08-27 11:20:40** | `BV1qcuP6hEBV`、`BV1wWuF6FE8w`、`BV1EZuA6YEno` / 08-04 |
> | 开场 | 「老马我那个项目明天就要上线，运维说环境跟他那边对不上」 | 港口 / 单机 Compose 崩 / 手工码头 |
> | 上半场 | ==Docker 内核机制、Dockerfile、网络、存储、Compose== | 无（只在「学习路径第①步」提了一句 Docker 基础） |
> | 下半场 | 编排五大问题 + K8s 极简全景 + **HPA / 可逆性 / 八条血泪教训** | 架构、Pod、Deployment、Service、排障、生产化 |
> | 收尾 | 「先把今天的 22 个分镜打扎实」+ Helm / Operator / Service Mesh | 「祝你航行顺利」等 |
>
> 因此 **§一～§九 是全新内容，§十～§十五 与前三篇重叠处只做浓缩 + 差异补充**，避免第四份重复叙事；分工见 [[#附录 E：与三篇 K8s 笔记的分工与阅读顺序]]。

> [!info] 导航与来源
> - 原始字幕稿：[[Docker编排到底难在哪？ (1)]]（ASR 错漏极多，务必对照 [[#附录 A：语音转写（ASR）勘误对照]]）
> - **同系列三篇**：[[K8s避坑指南：从入门到生产实战（详细整理版）]]（叙事主线 + 五大故障分诊）、[[K8s从入门到实战：22个核心概念一次讲透（详细整理版）]]（概念字典）、[[K8s从入门到精通：港口隐喻全解（详细整理版）]]（架构进阶 + 生产化）
> - **本目录实测笔记**：[[2-系统架构总览]]、[[0-K8s网络请求全过程]]、[[3-入口层-Nginx-Ingress-Gateway]]、[[1-SpringBoot上K8s与入口证书管理]]、[[4-状态型中间件上不上K8s]]、[[5-106服务梳理与K8s迁移规划]]、[[6-实战-业务上k3s与对接Docker中间件]]
> - **定位**：==Docker 基础与容器编排前传==，负责「容器为什么能隔离、镜像为什么小、单机怎么编、为什么必须上编排」；K8s 细节以同系列三篇为准。
> - ⭐ **全面性审计**：[[#附录 F：超出视频的编排主题补全（覆盖度审计）]] —— 视频内容已全覆盖，但「Docker 编排」这个主题本身还有若干重要缺口，集中补在附录 F。

## 本篇导航

- [[#〇、一图看全貌：从「在我电脑能跑」到容器编排]]
- [[#一、痛点：在我电脑能跑综合征]]
- [[#二、容器 vs 虚拟机：整租与合租]]
- [[#三、⭐ Linux 三大魔法：namespace / cgroups / UnionFS]]
- [[#四、Docker 三件套与 Dockerfile]]
- [[#五、镜像瘦身：构建缓存与多阶段构建]]
- [[#六、实操两步：build 与 run，以及端口映射]]
- [[#七、Docker 网络：bridge / host / overlay 与容器间通信]]
- [[#八、数据持久化：volume / bind mount / tmpfs]]
- [[#九、健康检查与 Compose 单机编排]]
- [[#十、⭐ 百箱之乱与编排五大核心问题]]
- [[#十一、K8s 全景：智能城市、声明式与层层抽象]]
- [[#十二、Service / Ingress / 滚动更新与可逆性]]
- [[#十三、HPA：自动扩缩与优雅退出]]
- [[#十四、三探针、配置密钥分离与八条血泪教训]]
- [[#十五、三个进阶方向与学习收束]]
- [[#十六、落地对照：106 k3s 与已有三篇]]
- [[#十七、面试 / 复盘速查]]
- [[#附录 A：语音转写（ASR）勘误对照]]
- [[#附录 B：命令速查表]]
- [[#附录 C：30 秒速查与起飞前八项检查]]
- [[#附录 D：术语中英对照]]
- [[#附录 E：与三篇 K8s 笔记的分工与阅读顺序]]
- [[#附录 F：超出视频的编排主题补全（覆盖度审计）]]

---

## 〇、一图看全貌：从「在我电脑能跑」到容器编排

```mermaid
flowchart TB
  subgraph P1["上半场 Docker 打包与单机编排"]
    A1["环境不一致 在我电脑能跑"] --> A2["容器 vs VM 三大内核魔法"]
    A2 --> A3["镜像 容器 仓库 Dockerfile"]
    A3 --> A4["缓存 / 多阶段构建 瘦身"]
    A4 --> A5["网络 存储 健康检查"]
    A5 --> A6["Docker Compose 单机编排"]
  end
  subgraph P2["下半场 为什么必须上编排"]
    B1["百箱之乱 半夜三点 SSH 重启"] --> B2["五大核心问题"]
    B2 --> B3["K8s 智能城市 声明式"]
    B3 --> B4["Pod / Deployment / Service / Ingress"]
    B4 --> B5["HPA 三探针 配置分离 八条血泪"]
  end
  A6 -->|"单机扛不住几十台机器上百容器"| B1
  B5 -->|"三个进阶方向"| C["Helm / Operator / Service Mesh"]
```

> [!tip] 💡 大白话
> **上半场教你把货装进标准集装箱，下半场教你为什么货多到一定程度必须请一支调度团队。**

---

## 一、痛点：在我电脑能跑综合征

| 现场 | 还原 |
|---|---|
| 「运维说他们那边部署不了，说我环境跟他那边对不上」 | ==环境不一致==：开发机能跑、生产机跑不起来 |
| 「菲律宾比索版本、node 版本、REDIS 全都不一样」 | ⭐ **PHP 版本**（字幕把货币代码 `PHP` 直译成「菲律宾比索」）、**Node 版本**、**Redis** 全不一样 |
| 「在我电脑能跑综合征」 | 经典吐槽，本质是**运行环境没有被打包进交付物** |

> [!important] ⭐ Docker 一句话
> **让代码在哪都跑得一模一样**。把代码和它的依赖、运行时、环境一起打包，交付的不再是「一份源码 + 一份安装文档」。

> [!tip] 💡 大白话
> **以前交付源码，靠运维照着文档配环境；现在交付整个房间，家具摆设都固定，搬到哪都一样。**

---

## 二、容器 vs 虚拟机：整租与合租

```mermaid
flowchart TB
  subgraph VM["虚拟机 整租"]
    V1["App + 完整 Guest OS"] --> V2["Hypervisor"]
    V2 --> V3["宿主机硬件"]
  end
  subgraph CT["容器 合租"]
    C1["App A"] --> C4["宿主机内核 共用一套水电管线"]
    C2["App B"] --> C4
    C3["App C"] --> C4
    C4 --> C5["宿主机硬件"]
  end
```

| 维度 | 虚拟机（整租） | 容器（合租） |
|---|---|---|
| 隔离方式 | 每套房自带**独立水电系统 = 完整 Guest OS** | 共用**宿主机内核**，每个房间有自己的门锁和门牌号 |
| 搬家成本 | 得连地基一起搬，又重又慢 | 只搬家具和衣服 |
| 启动 | 几十秒 | **几百毫秒** |
| 内存 | 完整 OS 资源吃得多 | **几十兆就够** |
| 密度（视频经验值） | 一台 32 核机器约 **15 台**就满 | 同机器能跑 **200 多个** |

> [!note] 🧩 口径补充
> 「15 台 / 200 个」是**视频给的经验数字**，不是通用基准，实际密度取决于负载与配额。另：容器的隔离**弱于** VM（共享内核），所以多租户强隔离场景仍会用 VM / Kata / gVisor 等做加固。

> [!tip] 💡 大白话
> **虚拟机是整租一套房自带水电，容器是合租共用管线但各屋上锁 —— 后者轻，才谈得上一台机器跑几百个。**

---

## 三、⭐ Linux 三大魔法：namespace / cgroups / UnionFS

```mermaid
flowchart TB
  K["Linux 内核"] --> N["① namespace 命名空间 隔离墙"]
  K --> C["② cgroups 控制组 资源围栏"]
  K --> U["③ UnionFS 联合文件系统 镜像分层"]
  N --> N1["进程表 / 网络 / 文件系统 / 主机名 各自独立"]
  N1 --> N2["容器内进程以为自己就是 PID 1 宿主机上只是普通进程"]
  C --> C1["圈一个资源围栏 最多 2 核 CPU 1G 内存"]
  C1 --> C2["超了直接限流 甚至终止"]
  U --> U1["镜像像千层饼 分层存储 公共部分只存一份"]
```

| 魔法 | 解决什么 | 视频说法 |
|---|---|---|
| **namespace** | 看起来像独立机器 | 给每个容器拉一道隔离墙；**进程表、网络、文件系统、主机名**各自独立；容器里的进程以为自己就是 `PID 1`，其实宿主机上只是个普通进程 |
| **cgroups**（字幕 `TPS控制组`） | 防止资源恶霸 | 给每个容器圈一个**资源围栏**：「你最多用 2 核 CPU、1G 内存」，超了直接限流甚至终止 |
| **UnionFS** | 镜像又小又能共享底层 | 让镜像像**千层饼**一样分层存储，公共部分只存一份 |

> [!important] ⭐ 这三招正好对应前三篇的知识
> - `namespace` → [[K8s从入门到精通：港口隐喻全解（详细整理版）]] 里 Pod「共享 network namespace、localhost 通信」的底层机制；
> - `cgroups` → K8s 的 `requests/limits` 与 QoS、**CPU 超限限流、内存超限 OOMKilled** 最终都落到 cgroups；
> - `UnionFS` → 镜像层缓存、多阶段构建、`imagePullSecrets` 拉镜像为什么能复用层。

> [!tip] 💡 大白话
> **namespace 管「看不见别人」，cgroups 管「吃不过量」，UnionFS 管「相同的东西只存一份」。**

> [!note] 🧩 口径精修：UnionFS 是统称，`overlay2` 才是现在的实现
> 按 Docker 官方 `overlay2` 文档：镜像层是只读的 `lowerdir`，容器可写层是 `upperdir`，统一视图是 `merged`；首次改已有文件触发 `copy_up`（**文件级**复制，大文件改一小块也要整份拷），这正是「可写层一删就归零」的机制来源。前置条件：Linux 内核 ≥ 4.0（RHEL/CentOS 3.10.0-514+），xfs 需 `d_type=true`；`docker info` 看 `Storage Driver`。详见 [[#附录 F：超出视频的编排主题补全（覆盖度审计）]]。

---

## 四、Docker 三件套与 Dockerfile

```mermaid
flowchart LR
  DF["Dockerfile 设计模具的图纸"] -->|"docker build"| IMG["镜像 模具 只读分层"]
  IMG -->|"docker push"| REG["仓库 放模具的库房"]
  REG -->|"docker pull"| IMG
  IMG -->|"docker run 可实例化 N 次"| C1["容器 成品 1"]
  IMG --> C2["容器 成品 2"]
  IMG --> C3["容器 成品 N 互不干扰"]
```

**Dockerfile 逐行拆（视频列的五条指令）**

| 指令 | 视频说法 | 补一句 |
|---|---|---|
| `FROM` | 选个起点 = 基础镜像 | 决定底层分层，也决定镜像体积上限 |
| `WORKDIR` | 设工作目录（字幕作 `worker`） | 后续相对路径的基准 |
| `COPY` | 拷文件 | 顺序影响缓存命中，见 [[#五、镜像瘦身：构建缓存与多阶段构建]] |
| `RUN` | 跑命令、装依赖 | 每条 `RUN` 生成一层，应尽量合并 |
| `CMD` | 默认启动命令 | 与 `ENTRYPOINT` 区别：`CMD` 可被 `docker run` 参数覆盖 |

> [!important] ⭐ 一次构建，到处运行
> **`Dockerfile` 写好 → `build` 出镜像 → `push` 到仓库 → 任何机器 `pull` 下来 → `run` 就能跑。**

> [!tip] 💡 大白话
> **镜像是模具，容器是按模具做出来的成品，仓库是放模具的库房；一个模具能压出 N 个互不干扰的成品。**

---

## 五、镜像瘦身：构建缓存与多阶段构建

### 5.1 为什么先拷 `package.json` 再拷源码

> [!question] 视频里的「问到点子上了」
> **这样改代码不会重装依赖缓存，命中构建快十倍都不止。**
> Docker 按层缓存：只要 `package.json` 没变，`RUN npm install` 那一层就能复用；把源码 `COPY` 放在后面，改代码只会让最后一层重建。

### 5.2 多阶段构建

> [!warning] 症状
> 「我按教程写完镜像居然 **1.38 个 G**」—— 因为把**编译工具、源码、dev 依赖**全打包进去了，生产环境根本用不上。

```dockerfile
# 多阶段构建：把「造东西」和「用东西」分成两个阶段，中间只搬成品
FROM node:20 AS builder
WORKDIR /app
COPY package*.json ./          # 先拷依赖清单，命中缓存
RUN npm ci
COPY . .
RUN npm run build             # 产物：dist/

FROM node:20-alpine AS runtime
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY package*.json ./
RUN npm ci --omit=dev
USER node                     # 别以 root 运行（八条血泪之一）
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s \
  CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "dist/main.js"]
```

> [!success] ⭐ 视频给的量化结果
> **1.38G → 49MB，体积降 96%**；拉取快、**攻击面小**、部署嗖嗖的。（按 1024 换算 1.38G≈1413MB，49MB 约占 3.5%，与「降 96%」自洽。）

> [!warning] 🧩 让上面这份骨架真能跑，还差两件
> `COPY . .` 会把本机的 `node_modules` 覆盖掉已装好的依赖、也会把 `.git` 塞进构建上下文 —— 八项检查里的 `.dockerignore` 必须配套：
>
> ```text
> # .dockerignore
> node_modules
> .git
> dist
> *.log
> .env
> ```
>
> `USER node` 之后的 `COPY` 产物属主是 root（可读但不可写），需要写目录时用 `COPY --chown=node:node`。另外 `CMD ["node", ...]` 这种 **exec form** 才让 node 成为 PID 1、能直接收到 `SIGTERM`；写成 `CMD node dist/main.js` 的 shell form 会多一层 sh，信号转发是坑（见 [[#F.8 八项检查的落地补强]]）。

> [!tip] 💡 大白话
> **厨房里和面、烤制、切配的工具全留下太占地方；只把做好的成品端上桌，餐厅自然又小又干净。**

---

## 六、实操两步：build 与 run，以及端口映射

```bash
# 第一步：读取当前目录的 Dockerfile，一层层构建，打上标签 myapp:v1
docker build -t myapp:v1 .

# 第二步：从镜像实例化容器
# -d 后台运行；-p 8080:3000 把宿主机 8080 转发到容器内部 3000
docker run -d -p 8080:3000 myapp:v1
# 浏览器访问 localhost:8080，请求就进了容器
```

| 现象 | 解释 |
|---|---|
| 容器内部有自己独立的网络 | `namespace` 在**网络层面**的体现 |
| 外面要映射才能进来 | 默认是 **bridge 桥接网络**，容器有独立 IP、与宿主机隔离 |
| `-p 8080:3000` | 宿主机端口 : 容器端口，顺序别写反 |

> [!tip] 💡 大白话
> **容器是屋里独立的房间，门牌只在楼内有效；想从街上进来，得在楼门口挂个「8080 → 3000」的指路牌。**

---

## 七、Docker 网络：bridge / host / overlay 与容器间通信

```mermaid
flowchart TB
  subgraph BR["默认 bridge 没有 DNS"]
    W["web 容器"] -.->|"localhost 指的是我自己 连不到隔壁"| W
    W -.->|"❌"| D["db 容器"]
  end
  subgraph CUSTOM["自定义网络 Docker 自带 DNS"]
    W2["web"] -->|"服务名即域名 db:5432 一发即中"| D2["db"]
  end
  BR -->|"解法：创建自定义网络"| CUSTOM
```

### 7.1 ⭐ 经典坑：容器之间用 `localhost`

> [!danger] 「直接用 localhost 行不？」—— 经典坑
> **默认 bridge 网络里没有 DNS，`localhost` 在容器里指的是我自己，你连不到隔壁。**
> 解法：用**自定义网络**，Docker 自带 DNS，**服务名就是域名**，直接 `db:5432` 一发即中。

> [!warning] 🧩 口径精修：「没有 DNS」是视频的简化说法
> 按 Docker 官方 *Bridge network driver* 文档，准确表述是 **user-defined bridge 提供容器名自动 DNS 解析**；默认 bridge 上的容器**只能按 IP 互访**，除非用已过时的 `--link` 或手改 `/etc/hosts`。Docker 有内嵌 DNS（`127.0.0.11`），但它对默认 bridge 不提供名字解析；且自动服务发现**只解析自定义容器名，不解析自动生成的随机名**。
> 另外官方文档补了三条自定义网络的好处：**隔离性更好**（未指定 `--network` 的容器全挤在默认 bridge 上，不同业务栈能互相通信，是风险）、**运行中可 `docker network connect/disconnect` 动态接入**、**每个自定义网可单独配 MTU / iptables 规则**。`localhost` 那句依然成立：容器里 `localhost` 永远指自己（Pod 内多容器共享 network namespace 是另一回事）。

> [!note] 🧩 与 K8s 的呼应
> 这正是 K8s 里 **Service + CoreDNS / label selector** 要解决的问题：Pod IP 会漂移，靠服务名与稳定入口找后端。见 [[K8s从入门到精通：港口隐喻全解（详细整理版）]] 的网络三层模型；`db:5432` 是 PostgreSQL 默认端口（视频未指明数据库类型）。

### 7.2 三种常用网络模式

| 模式 | 特点 | 代价 / 用途 |
|---|---|---|
| `bridge` | **默认**，隔离、需要端口映射 | 单机默认选择 |
| `host` | 直接共享宿主机网络，**性能最高** | 端口一冲突就出问题 |
| `overlay` | ==跨主机通信，走 VXLAN 隧道== | **Swarm 和 K8s 多主机容器互联的基础** |

> [!important] ⭐ 生产环境还要分层
> 视频一句带过但很关键：**前端网 / 后端网 / db 网隔离，符合零信任原则**；「这块 compose 里我没细讲」。对应到 K8s 就是 **Namespace + NetworkPolicy**（见 [[K8s从入门到精通：港口隐喻全解（详细整理版）]]）。

> [!tip] 💡 大白话
> **默认桥接网里互相喊「我自己」没用，得给每张网配个通讯录；跨机器就再铺一层隧道。**

---

## 八、数据持久化：volume / bind mount / tmpfs

```mermaid
flowchart LR
  C["容器 临时工 可写层一删就归零"] -->|"必须外挂"| V["volume Docker 帮你管 生产统一用"]
  C --> B["bind mount 本地开发可以 生产别用"]
  C --> T["tmpfs 内存里 重启就丢"]
  V -->|"容器随便换 数据纹丝不动 迁移备份方便"| DATA["数据"]
  B -->|"权限 / 跨平台都是坑"| X["⚠️"]
  T -->|"适合敏感临时数据 不写磁盘"| M["内存"]
```

| 方式 | 视频结论 |
|---|---|
| **volume** | ⭐ **生产统一用**，Docker 帮你管，**容器随便换数据纹丝不动**，迁移备份都方便 |
| **bind mount** | 本地开发可以，**生产别用**：权限、跨平台都是坑 |
| **tmpfs** | 存在**内存里，重启就丢**，适合敏感临时数据、不写磁盘 |

> [!quote] 记住了
> **数据一定要外挂。** 容器本身是临时工，他的可写层一删就归零 —— 视频里的「两年的客户记录」就是这么没的。

> [!note] 🧩 与 K8s 的呼应
> 这正是 [[K8s避坑指南：从入门到生产实战（详细整理版）]] 的 **PV / PVC / StorageClass** 与 [[K8s从入门到精通：港口隐喻全解（详细整理版）]] 的 **StatefulSet 独立 PVC** 要解决的同一件事，只是换了集群级的抽象。

---

## 九、健康检查与 Compose 单机编排

### 9.1 ⭐ 进程活着 ≠ 应用活着

```mermaid
flowchart LR
  H["HEALTHCHECK 告诉 Docker 怎么探活"] --> CS["compose depends_on condition: service_healthy"]
  CS -->|"健康检查通过才轮到下一个"| APP["app 启动"]
  DEF["depends_on 默认只等容器启动 不等服务就绪"] -.->|"不配 condition"| RACE["❌ db 还没好 app 已经连了 经典启动竞态"]
```

- 「我的服务有时候进程还在，但其实已经卡死了，Docker 也看不出来」→ **加 `HEALTHCHECK`**。
- 再配合 Compose 的 `depends_on: condition: service_healthy`；**`depends_on` 默认只等容器启动，不等服务就绪**。
- ==这俩必须配对用==，否则出现「db 还没好，app 已经连了」的经典启动竞态。

### 9.2 Docker Compose

```yaml
# 一个文件描述整个应用栈，一条命令全拉起，按依赖顺序 + 健康检查
services:
  db:
    image: postgres:16
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s
      retries: 10
  app:
    build: .
    depends_on:
      db:
        condition: service_healthy   # 关键：不是只等容器启动
    ports: ["8080:3000"]
```

| 项 | 结论 |
|---|---|
| 是什么 | **一个文件描述整个应用栈，一条命令全拉起**（web + db + redis 不用每次 `docker run` 一堆参数） |
| 命令 | `docker compose up`，**按依赖顺序**起来，健康检查通过才轮到下一个 |
| 边界 | ==**Compose 是单机编排**==；多机器、几十上百个容器自动调度，就得请出 Kubernetes |

> [!note] 🧩 口径补充
> `depends_on` 的 `condition: service_healthy` 属于 **Compose Specification（Compose V2）** 支持的能力；早期 `docker-compose` v3 曾移除该写法，所以老教程常说「depends_on 不能等健康」，用新版 Compose 即可。

> [!tip] 💡 大白话
> **Compose 像一张演出流程表：先让后台布景（db）就绪，再让主角（app）上台；但它只管一个剧院，管不了一整条院线。**

---

## 十、⭐ 百箱之乱与编排五大核心问题

```mermaid
flowchart TB
  CHAOS["百箱之乱 半夜三点 3 号机器容器挂了"] --> P1["SSH 上去重启"]
  CHAOS --> P2["流量翻倍 手动在十台机器上各加几个容器"]
  CHAOS --> P3["发新版 一台台滚动替换 还不能停服"]
  P1 --> NEED["靠人根本扛不住 需要不知疲倦的总调度官"]
  P2 --> NEED
  P3 --> NEED
  NEED --> FIVE["容器编排 五大核心问题"]
  FIVE --> Q1["① 服务发现"]
  FIVE --> Q2["② 负载均衡"]
  FIVE --> Q3["③ 自我修复"]
  FIVE --> Q4["④ 水平伸缩"]
  FIVE --> Q5["⑤ 滚动更新"]
```

| # | 能力 | 视频说法 |
|---|---|---|
| ① | **服务发现** | 新容器起来，其他服务自动知道它的地址；容器挂了自动注销 |
| ② | **负载均衡** | 1000 个请求均匀分给 10 个容器，别让某一个被打死（像**银行叫号**，不会所有客户挤一个窗口） |
| ③ | **自我修复** | 容器挂了系统自动拉起新的，不需要你半夜爬起来 |
| ④ | **水平伸缩** | 流量大了自动加容器，流量小了自动减，省钱省资源 |
| ⑤ | **滚动更新** | 发布新版本时逐个替换旧容器，用户全程无感知 |

> [!important] ⭐ 一句话
> **这五个能力加在一起，就是从「手动管一台机器」进化到「系统自动管一个集群」**；行业答案就是 **Kubernetes 容器编排**。
> 前三篇讲的 `Service / Endpoints / ReplicaSet / Deployment / HPA / RollingUpdate` 正是这五条能力的落地件 —— 本篇给的是**为什么需要它们**。

> [!tip] 💡 大白话
> **一个人半夜爬起来挨个重启 100 个箱子会崩溃；换成一支不睡觉的调度团队，挂了补、多了缩、发新版慢慢换。**

---

## 十一、K8s 全景：智能城市、声明式与层层抽象

```mermaid
flowchart TB
  subgraph CP["市政中心 Control Plane 城市大脑"]
    API["API Server 市政大厅总机 唯一入口"]
    ETCD["etcd 档案馆 唯一真相来源"]
    SCH["Scheduler 交通指挥中心 看哪个城区有空位"]
    CM["Controller Manager 期望 3 实际 2 立刻补"]
    API --> ETCD
    SCH --> API
    CM --> API
  end
  subgraph WN["城区 Worker Node 真正跑容器"]
    KL["kubelet 区长 店长 跟 API Server 通信 管本机 Pod"]
    KP["kube-proxy 交通岗亭 门童 网络规则与流量转发"]
    CR["Container Runtime containerd / CRI-O 真正跑容器"]
    KL --> CR
  end
  API --> KL
  CR --> POD["Pod 最小调度单元 豌豆荚 公寓里的一间房"]
```

> [!warning] ⚠️ 口径校正：K8s 1.24 之后「不再用 Docker」到底指什么
> 视频原话「K8S 1.24 以后不再用 docker 当 runtime 了，改用 containerd 或 CRI-O，**但概念一样**」—— 这句是对的，但要说清：
> - 移除的是 **dockershim**（Docker Engine 与 kubelet 之间的 CRI 适配层），不是「Docker 不能用了」；
> - **Docker 构建的镜像完全可用**（OCI 标准兼容），开发机照常用 Docker / Compose；
> - 集群节点上的运行时走 **containerd / CRI-O** 等 CRI 实现。与 [[K8s避坑指南：从入门到生产实战（详细整理版）]] 的「Dockershim 1.20 弃用、1.24 移除」一致。
> - ⚠️ 但「能跑」≠「自动可见」：Docker 与 k3s 自带的 containerd **不共享本地镜像层**，镜像要经 registry 或手工导入才能被节点使用，落地做法见 [[#F.9 106 环境补一条：把 Docker 构建的镜像送进 k3s]]。

**声明式与层层抽象**

| 概念 | 视频说法 |
|---|---|
| 声明式 | ==你告诉他「我要什么」，他负责「怎么达到」==；持续保持期望状态 |
| Pod | **不直接创建容器**；Pod 是最小调度单元（豌豆荚 / 公寓楼里的一间房），里面可装一个或几个紧密协作的容器（主应用 + 日志收集 sidecar），共享网络与存储、`localhost` 通信 → 一人间 vs 多人间 |
| 别手动创建 Pod | Pod 是**临时工、IP 会变**，要靠 Deployment 这种控制器维持 N 个副本 |
| 层层抽象 | ==Deployment → ReplicaSet → Pod → 容器==，**每一层解决一个问题**；少一个就补一个 = 自愈 |

> [!tip] 💡 大白话
> **市政中心指挥各区执行，你只说「我要 3 个」，它负责凑齐并一直维持；容器只是最里层的住户。**

---

## 十二、Service / Ingress / 滚动更新与可逆性

| 概念 | 视频说法 |
|---|---|
| **Service** | 一组 Pod 的**固定门牌号**（像邮局地址，邮局负责找到实际收件人）；内部自动负载均衡，Pod 挂了自动从名单划掉、新 Pod 自动加入，**ClusterIP 永远不变** |
| **Ingress** | 集群的**城门**：按域名和 URL 路径把流量转发给不同 Service；后端 API 还能统一管 HTTPS 证书、在门口解密 = **SSL/TLS 终止**，减轻后端压力 |
| **Service 四类型** | `ClusterIP`（集群内默认）/ `NodePort`（节点端口对外）/ `LoadBalancer`（云 LB）/ `ExternalName`（映射外部域名）；**生产一般用 `ClusterIP + Ingress` 组合** |
| **滚动更新** | `RollingUpdate` 一次只换几个 Pod，慢慢切流量，无缝迁移 = 零停机发布 |
| **回滚** | `kubectl rollout undo` 一键回滚；**ReplicaSet 不会被删，K8s 保留历史版本**，回滚几乎及时 |

> [!important] ⭐ 可逆性（本篇相对前三篇的新角度）
> **「生产环境没有撤销键，等于在雷区裸奔；每一次发布都得想好怎么回。」** 前三篇把回滚当成一个命令，本篇把它上升到**发布设计的原则**。

> [!note] 🧩 口径补充
> `ExternalName` 是给外部 DNS 名做 **CNAME 别名**，**不提供代理或负载均衡**；`Ingress` 对象也需要 Ingress Controller 才生效（见 [[K8s避坑指南：从入门到生产实战（详细整理版）]]）。

---

## 十三、HPA：自动扩缩与优雅退出

```mermaid
flowchart LR
  MS["metrics-server 每 15 秒采一次数据"] --> HPA["HPA 默认 15 秒检查一次"]
  HPA -->|"超过目标 CPU 60% 自动加 Pod"| UP["扩容 min ~ max 副本"]
  HPA -->|"低于目标 自动减 Pod"| DOWN["缩容"]
  DOWN --> GRACE["terminationGracePeriodSeconds 先停新流量再回收"]
  GRACE --> COOL["冷却时间 防抖动 避免来回增减"]
  HPA -.->|"autoscaling/v2 自定义指标"| CUSTOM["内存 / QPS / 队列长度 / 外部指标"]
```

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: web }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: web }
  minReplicas: 2
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: { type: Utilization, averageUtilization: 60 }
```

| 追问 | 视频说法 | 口径补充 |
|---|---|---|
| 怎么配 | 设**最小/最大副本数 + 目标 CPU 利用率**（如 60%），K8s 自己算自己扩自己缩 | `autoscaling/v2`，`metrics-server` 是数据源 |
| 采样周期 | `metrics server` 每 15 秒采一次数据，**HPA 默认 15 秒检查一次** | 对应 `--horizontal-pod-autoscaler-sync-period`（默认 15s） |
| 缩容会误杀请求吗 | **不会**：K8s 等 Pod 优雅退出，`terminationGracePeriodSeconds` 先停新流量再回收 | 默认 30 秒；配合 preStop / readiness 摘流量 |
| 会不会来回抖 | 有**冷却时间防抖动**，避免流量忽高忽低时 Pod 来回增减 | 缩容稳定窗口默认 300s |
| 还能按什么扩 | **HPA v2** 支持自定义指标：内存、**QPS、队列长度**，甚至外部指标（消息队列积压数） | 正式名 `autoscaling/v2`，四类指标 Resource / Pods / Object / External |

> [!tip] 💡 大白话
> **像空调恒温：设个 60% 目标，热了加机器、凉了减机器，但减的时候先让手上的活干完，还带个防抖延时。**

---

## 十四、三探针、配置密钥分离与八条血泪教训

### 14.1 三种 Probe：医生的三道体检

| 探针 | 视频比喻 | 行为 |
|---|---|---|
| `startupProbe` | **入职体检**：Java 加载大量 bean，探测成功前 **liveness 不会启动**，避免误杀 | 超时宽裕，用 HTTP GET 或 TCP socket |
| `livenessProbe` | **心跳检查**：容器还活着吗 | 连续失败 kubelet **直接重启**这个容器；用 HTTP GET 检测核心接口 |
| `readinessProbe` | **工作能力检查**：容器能正常服务吗 | 失败**不重启**，而是从 Service 的 Endpoints 中摘除、不分流量；检测外部依赖（数据库 / 缓存） |

> [!example] ⭐ 视频给的最好例子
> **应用还在，但数据库连不上了** → `liveness` 通过（进程没死）、`readiness` 失败（无法服务）→ 流量**自动转给其他健康的 Pod**。这比前三篇「管重启 / 管流量」的口诀更具体。

### 14.2 代码 / 配置 / 密钥三者必须分离

```mermaid
flowchart LR
  IMG["镜像 啥配置都没有"] -->|"启动时按环境拉对应配置"| POD["Pod"]
  CM["ConfigMap 普通配置"] -->|"envFrom 环境变量 / volumeMount 文件挂载"| POD
  SEC["Secret 敏感信息"] -->|"同上"| POD
  SEC -.->|"不是加密 谁都能解"| RBAC["配合 RBAC + etcd 静态加密 + 外部 KMS Vault"]
  POD -->|"改 ConfigMap / Secret 就行 不用重新打镜像"| UPDATE["重新加载生效 部分场景需重启"]
```

> [!warning] ⚠️ 口径：热更新这句，本篇比进阶篇更准确
> 视频说「Pod 重新加载就生效，**部分场景需重启**」—— 正好印证 [[K8s从入门到精通：港口隐喻全解（详细整理版）]] 里的校正：**环境变量注入必须重建 Pod，volume 挂载才自动同步（subPath 除外）**。
> `Secret` ==不是加密，谁都能解（base64）== → 配合 **RBAC** 权限控制、在 **etcd 层面开启静态加密**，更安全用外部密钥管理服务（**Vault**）。字幕 `actor 层面` 是 etcd 的错译、`VT` 是 Vault。

### 14.3 ⭐ 起飞前必查的八项（八个血泪教训）

> [!warning] ⚠️ 字幕粘连严重，按上下文还原
> 视频口播「给你列八个血泪教训」，但第 ⑤⑥⑦ 几句 ASR 粘连（`吃光主机日志` / `别写文件丢失` / `sc term`），下表按 Docker 生产实践还原，标注推测项。

| # | 别犯的错 | 后果 / 护栏 |
|---|---|---|
| ① | **别用 `:latest`** | 版本失控（不可复现、无法回滚）→ 用固定 tag 或 digest |
| ② | **别以 root 运行** | 安全风险 → `USER node` / 非 root |
| ③ | **别忘 `HEALTHCHECK`** | 假活（进程在但卡死）→ 见 [[#九、健康检查与 Compose 单机编排]] |
| ④ | **别忘 `.dockerignore`**（字幕 `点DOREGULARY`） | 上下文爆炸，把 `node_modules`/`.git` 一起发给 daemon |
| ⑤ | **别忘资源限制** | 吃光主机 → `requests/limits`、Docker `--memory/--cpus` |
| ⑥ | **别让日志吃光主机磁盘**（推测） | 配日志轮转 / 集中日志 |
| ⑦ | **别在容器可写层写文件**（推测） | 数据丢失 → 外挂 volume；顺手**多阶段构建瘦身** |
| ⑧ | **处理 `SIGTERM` 优雅退出**（字幕 `sc term`） | 配合 `terminationGracePeriodSeconds`，先摘流量再退出 |

> [!danger] ⭐ 视频原话
> **「生产环境没有小坑，每一个都可能引发雪崩；每次写 Dockerfile 或部署 K8S 之前先扫一遍，这清单八项全过，你的应用才真正可以上生产。」**

---

## 十五、三个进阶方向与学习收束

| 方向 | 视频说法 |
|---|---|
| **Helm** | K8s 的包管理器，用 **chart 模板**管理复杂应用，「跟 npm 一样」 |
| **Operator** | ==把运维经验代码化==，自动管理数据库、消息队列 |
| **Service Mesh** | **Istio** 系，服务间通信的中间层，管**流量、可观测、安全**，微服务进阶必备 |

> [!quote] 视频收尾
> **「别贪多，先把今天的 22 个分镜打扎实。」** —— 学完云原生的大门才开了一条缝。

> [!note] 🧩 与前三篇接得上
> Helm 详见 [[K8s从入门到精通：港口隐喻全解（详细整理版）]] 的 chart 结构；Service Mesh 在其「进阶三件套」里也出现过；**Operator 是本篇独有的第三个方向**。

---

## 十六、落地对照：106 k3s 与已有三篇

> [!info] 依据 [[2-系统架构总览]]、[[6-实战-业务上k3s与对接Docker中间件]] 等做的**延伸对照，非视频内容**
> 环境：**106 单机 k3s v1.36.2 · 48G · i5-8000 系 · flannel vxlan · 业务进 K8s、中间件仍在宿主机 Docker**

| 本篇知识点 | 你的 106 现状 | 可对照检查 |
|---|---|---|
| **Docker 基础 / 镜像分层** | 中间件仍在宿主机 Docker、实战笔记提到「国内镜像」坑 | ⭐ 视频的「多阶段构建瘦身 + 别用 latest + .dockerignore」正好是补镜像规范 |
| **1.24 移除 dockershim** | k3s v1.36.2 用 containerd | 开发机 Docker 构建的镜像 OCI 兼容、照常能跑，但**本机镜像层不与 k3s containerd 共享**，需 push 到 registry 或手工导入（[[#F.9 106 环境补一条：把 Docker 构建的镜像送进 k3s]]） |
| **bridge / overlay / VXLAN** | flannel **vxlan**，[[0-K8s网络请求全过程]] 抓过包级流转 | ⭐ 视频「overlay 走 VXLAN 隧道，是 K8s 多主机互联基础」直接解释你笔记里的 flannel |
| **容器间 DNS / 服务名即域名** | [[6-实战-业务上k3s与对接Docker中间件]] 有 Service 排障 | 自定义网络 `db:5432` ↔ K8s `Service + CoreDNS` 是同一问题的两级解法 |
| **数据外挂 volume** | [[4-状态型中间件上不上K8s]] 结论单机先不上有状态 | 宿主机 Docker 的中间件数据是否已用 volume 而非可写层 |
| **健康检查 + depends_on** | [[1-SpringBoot上K8s与入口证书管理]] 的 Spring Boot 配置 | ⭐ 对应 K8s 的 startupProbe（Java 慢启动）+ readiness 检测数据库 |
| **HPA / 优雅退出** | 尚未体现 | 单机练不了扩缩，但 `terminationGracePeriodSeconds` + preStop 值得先加到 Deployment |
| **八项起飞前检查** | 实战笔记记过裸机装 ingress-nginx、国内镜像等坑 | 建议把八项做成部署前 checklist，与前两篇的「四件护栏」合并 |

> [!tip] 💡 大白话
> **你那套 106 环境是「业务进 K8s、中间件留在宿主机 Docker」的混合态，所以本篇上半场（Docker）和下半场（K8s）对你都有用；最划算的补法是把八项检查固化，再补 startupProbe + 优雅退出。**

---

## 十七、面试 / 复盘速查

| 追问 | 答题要点 |
|---|---|
| **容器和 VM 本质区别** | VM 带完整 Guest OS（整租），容器共享宿主机内核（合租）；启动几十秒 vs 几百毫秒，内存几十兆级 |
| **容器靠什么隔离** | ==namespace + cgroups + UnionFS==：隔离视图、限资源、分层存储 |
| **Docker 三件套** | 镜像（模具）/ 容器（成品）/ 仓库（库房）；Dockerfile 是图纸 |
| **Dockerfile 缓存为什么讲顺序** | 先 `COPY package.json` + `RUN npm ci`，再 `COPY .`，改代码只重建最后一层 |
| **镜像 1.38G 怎么瘦到 49MB** | **多阶段构建**只搬成品，不打包编译工具/源码/dev 依赖；降 96%，拉取快、攻击面小 |
| **`localhost` 连不到隔壁容器** | 默认 bridge 没有 DNS；用自定义网络让服务名成为域名（`db:5432`） |
| **三种网络模式** | bridge（默认/需端口映射）/ host（共享宿主网络、性能高但端口冲突）/ overlay（跨主机 VXLAN，Swarm/K8s 基础） |
| **三种数据挂载** | volume（生产统一用）/ bind mount（本地开发）/ tmpfs（内存、重启丢） |
| **`depends_on` 为什么不够** | 默认只等容器启动不等服务就绪；要配 `condition: service_healthy` + `HEALTHCHECK` |
| **Compose 边界** | 单机编排；多机调度要 K8s |
| **编排五大核心问题** | 服务发现 / 负载均衡 / 自我修复 / 水平伸缩 / 滚动更新 |
| **K8s 1.24 不用 Docker 了？** | 移除的是 **dockershim**，节点运行时改 containerd/CRI-O；**Docker 构建的镜像仍完全可用** |
| **层层抽象** | Deployment → ReplicaSet → Pod → 容器，每层解决一个问题 |
| **Service 四类型** | ClusterIP / NodePort / LoadBalancer / ExternalName；生产常用 ClusterIP + Ingress |
| **零停机与可逆性** | RollingUpdate 逐个替换；`rollout undo` 靠 ReplicaSet 历史版本；没有撤销键等于雷区裸奔 |
| **HPA 怎么工作** | metrics-server 15s 采集、HPA 15s 检查、目标 CPU 60%、min/max 副本；`autoscaling/v2` 支持自定义/外部指标；缩容优雅退出 + 稳定窗口防抖 |
| **三探针 + 一个例子** | startup 入职体检 / liveness 心跳重启 / readiness 工作能力摘流量；数据库连不上时 liveness 过、readiness 挂 |
| **Secret 安全吗** | 只是 base64；靠 RBAC + etcd 静态加密 + 外部 KMS；代码/配置/密钥三者分离 |
| **起飞前八项** | 别 latest / 别 root / HEALTHCHECK / .dockerignore / 资源限制 / 日志轮转 / 数据外挂 / SIGTERM 优雅退出 |

---

## 附录 A：语音转写（ASR）勘误对照

> [!warning] 阅读 [[Docker编排到底难在哪？ (1)]] 原始字幕时务必对照此表
> 同系列 K8s 三篇的勘误见 [[K8s避坑指南：从入门到生产实战（详细整理版）#附录 A：语音转写（ASR）勘误对照|避坑指南附录 A]]；本表只收**本篇**错译。标注「推测」的按上下文与发音还原。

| 原稿（错） | 正确 | 出现位置 |
|---|---|---|
| **菲律宾比索版本** | ⭐ **PHP 版本**（`PHP` 被当成菲律宾比索货币代码直译） | 00:06 |
| **REDIS / node版本** | **Redis** / **Node** 版本 | 00:07～00:08 |
| **docker1句话 / docker是这个领域的老大** | Docker 一句话；「目前最主流的**容器运行时之一**」 | 00:23、01:16 |
| **VM跑一层完整的guest os / 共享速主机内核几百毫秒救起来** | 完整 **Guest OS** / 共享**宿主机**内核、几百毫秒**就**起来 | 00:59、01:04 |
| **一台32核的机器 虚拟机在15台就满了 容器能跑200多个** | 视频经验值，非通用基准 | 01:08～01:11 |
| **靠LINUX内核的三大魔法 / name space命名空间** | **Linux** 内核三大魔法 / **namespace** | 01:30、01:32 |
| **以为自己就是PAIDE** | 以为自己就是 **PID 1**（推测） | 01:41 |
| **TPS控制组** | ⭐ **cgroups**（control groups 控制组） | 01:54 |
| **Union fs / 千层饼** | **UnionFS** 联合文件系统；分层比喻 | 02:04～02:05 |
| **三件套既牢就够** | 三件套**记牢就够** | 02:17 |
| **docker fill / docker fad / docker fail / darker怎么造** | ⭐ **Dockerfile** / **Docker** 怎么造 | 02:35、02:50、03:16、02:56 |
| **worker是设工作目录** | **`WORKDIR`** | 03:09 |
| **package点js on** | `package.json` | 03:16 |
| **DAVE依赖 / 装依赖缓存命中快十倍** | **dev 依赖** / 构建缓存 | 03:40、03:23 |
| **看1.38个G直接受到49兆 / 体积降96%** | 1.38G 直接**瘦到** 49MB | 03:58～04:01 |
| **拉取快攻击面小部署嗖嗖的** | 攻击**面**小 | 04:03 |
| **docker build的杠T / my app冒号V1点号** | ⭐ `docker build -t myapp:v1 .` | 04:16、04:17 |
| **杠D是后台运行杠P8080冒号3000** | `-d` 后台 / `-p 8080:3000` 端口映射 | 04:32、04:34 |
| **浏览器访问local host冒号8080** | `localhost:8080` | 04:41 |
| **默认是bridge桥接网络** | **bridge** 桥接网络 | 04:54 |
| **直接用local host行不经典坑 / 你连不到隔壁** | `localhost` 在容器里指自己 | 05:06～05:16 |
| **docker自带DNS服务名就是域名 / dB冒号五千四百三十二** | 服务名即域名 / **`db:5432`**（PostgreSQL 默认端口） | 05:21、05:26 |
| **对外host直接共享速主机网络 / 但端口一冲突** | `host` 模式共享宿主机网络 | 05:37～05:41 |
| **OVERLA跨主机通信 走VISTM隧道** | ⭐ **overlay** 跨主机 / **VXLAN** 隧道 | 05:42、05:43 |
| **前端网 后端网 dB网隔离 符合零信任原则** | 网络分层隔离 | 05:56～05:58 |
| **完蛋我那个数据库容器一删数据全没了 / 两年的客户记录** | 容器可写层一删就归零 | 06:01、06:05 |
| **那我的数据咋宝珠 / 用包永数据卷 / 生产统一用NVOLUDOCKER** | 数据怎么**保住** / **volume 数据卷** / 生产统一用 **volume，Docker 帮你管** | 06:14、06:18、06:33 |
| **数据纹丝不动 / TMPFS存 内存里重启就丢** | volume 容器随便换数据不动 / **tmpfs** | 06:21、06:37 |
| **health check进程 / 告诉DOKER怎么探活** | `HEALTHCHECK` / 告诉 **Docker** 怎么探活 | 06:54、07:03 |
| **compose depends on condition 冒号service healthy** | `depends_on: condition: service_healthy` | 07:05～07:07 |
| **经典启动静态** | 经典启动**竞态**（推测） | 07:20 |
| **一条命令全拉起 / 已发服务按依赖顺序起来** | **以**服务按依赖顺序起来 | 07:37、07:43 |
| **COBERNIS / 欢迎来到百香之乱** | **Kubernetes** / **百箱之乱**（推测） | 08:00、08:13 |
| **SSH上去重启 / 发板自动滚动替换** | `ssh` / **发版**自动滚动替换 | 08:18、08:42 |
| **不知疲倦的总调度关** | 总调度**官** | 08:36 |
| **容器编排 / CUBBERNIS容器编排** | 容器编排 / **Kubernetes** | 08:46 |
| **cooper Nates / COBERNATES想象成一座智能城市** | ⭐ **Kubernetes** | 09:40、09:43 |
| **城市的大脑 / 城区WORKNODE / 市政中心向中央政府** | Control Plane / **Worker Node** / 市政中心像中央政府 | 09:48～09:55 |
| **action是档案馆 / schedule是交通指挥中心 / 新炮的** | ⭐ **etcd** 档案馆 / **Scheduler** / 新 **Pod** | 10:07、10:11、10:14 |
| **每个城区有CUBT 区长店长 / cuba proxy 交通岗亭门童** | **kubelet** / **kube-proxy** | 10:30、10:33 |
| **改用container或CRI杠O / K8S1.24以后不再用docker当run time** | **containerd 或 CRI-O**；移除的是 **dockershim** | 10:41、10:45 |
| **豌豆荚或公寓楼里的一间房 / 日志收集scar** | Pod 比喻 / **sidecar** | 11:06、11:20 |
| **坏了自己重启版本 自己滚 / REPLICASET管pod** | 版本自己滚 / **ReplicaSet** | 11:44、11:56 |
| **向邮政局拟写邮局的地址 / 自动加入cluster** | 像邮局地址 / 自动加入 **ClusterIP** 的名单（推测） | 12:10、12:18 |
| **ingress集群的城门 / SSL终止** | **Ingress** / **TLS（SSL）终止** | 12:25、12:43 |
| **四种cluster IP集群内默认NO port / external name** | **ClusterIP** / **NodePort** / **ExternalName** | 12:50～12:57 |
| **Cooper cctl rolundo** | `kubectl rollout undo` | 13:26 |
| **秒回上一个版本跟没发过一样 / 回滚几乎是及时的** | 回滚几乎及时（依赖 ReplicaSet 历史） | 13:27、13:33 |
| **hpa horizontal pod autoscaler / 目标CPU利用率比如60%** | **HPA / HorizontalPodAutoscaler** | 13:56、14:08 |
| **matrix server每15秒采一次数据** | ⭐ **metrics-server** | 14:16 |
| **Termination Grace period Seconds / 先停息流量再回收** | `terminationGracePeriodSeconds` / 先停**新**流量 | 14:28～14:30 |
| **hp a v2 / 消息队列迹压数** | `autoscaling/v2` / 消息队列**积压数** | 14:43、14:48 |
| **自愈不只靠raid set / 三种pro就像医生的三道体检** | **ReplicaSet** / 三种 **Probe** | 14:53、14:57 |
| **java加载大量bean / LIVENESS / CUBERT直接重启** | **Java** 加载大量 Bean / `livenessProbe` / **kubelet** | 15:04、15:17、15:21 |
| **end points中摘除** | **Endpoints** | 15:27 |
| **不能用secret存敏感信息**（漏「写死」） | 应为「**绝对不能把密码写死在代码里**」，要用 Secret 存 | 16:04 |
| **config map存普通配置跟镜像彻底交 / 环境变量e mv from / volume mount** | 跟镜像彻底**解耦** / `envFrom` / `volumeMount` | 16:07、16:14 |
| **在actor层面开启加密 / 比如VT** | ⭐ **etcd** 层面静态加密 / **Vault** | 16:40、16:44 |
| **别用冒号latest / 别忘点DOREGULARY / 上下文爆炸** | 别用 `:latest` / `.dockerignore` | 17:08、17:13 |
| **吃光主机日志 / 别写文件丢失 / sc term优雅退出** | 日志吃光主机磁盘（推测）/ 别在可写层写文件（推测）/ **SIGTERM** 优雅退出 | 17:17～17:22 |
| **helm k8S的包管理器 / 跟NPM一样 / operator / service mesh s t o** | **Helm** / **npm** / **Operator** / **Istio**（推测） | 18:02～18:15 |
| **先把今天的22个分镜打扎实** | 视频自述共 **22 个分镜** | 18:29 |

---

## 附录 B：命令速查表

> [!info] 视频里出现/隐含的命令，均按标准语法还原（字幕写法见 [[#附录 A：语音转写（ASR）勘误对照]]）

```bash
# 镜像与容器
docker build -t myapp:v1 .
docker run -d -p 8080:3000 myapp:v1
docker push <registry>/myapp:v1
docker pull <registry>/myapp:v1

# 自定义网络：让服务名成为域名
docker network create appnet
docker run -d --name db --network appnet postgres:16
docker run -d --name web --network appnet -p 8080:3000 myapp:v1
# web 里直接连 db:5432

# 数据外挂
docker run -d -v appdata:/var/lib/postgresql/data postgres:16   # ✅ 生产用 volume
docker run -d -v /host/path:/app ...                            # ⚠️ bind mount 仅本地开发
docker run -d --tmpfs /run ...                                  # 内存，重启就丢

# Compose 单机编排
docker compose up -d
docker compose ps
docker compose logs -f

# K8s（视频提到的）
kubectl rollout undo deployment/<name>
kubectl get hpa
kubectl describe hpa <name>
```

---

## 附录 C：30 秒速查与起飞前八项检查

> [!abstract] 记住这 14 句
> 1. Docker 解决**环境不一致**：一次构建，到处运行。
> 2. 容器是**合租**（共享内核），VM 是**整租**（带完整 Guest OS）。
> 3. 三大魔法：**namespace 隔离 / cgroups 限额 / UnionFS 分层**。
> 4. 镜像=模具、容器=成品、仓库=库房、Dockerfile=图纸。
> 5. 先 `COPY package.json` 再 `COPY .` ==命中缓存==；多阶段构建 **1.38G → 49MB**。
> 6. `docker build -t` + `docker run -d -p 宿主:容器`。
> 7. 默认 bridge **没有 DNS**，`localhost` 指自己；自定义网络服务名即域名。
> 8. 三模式 **bridge / host / overlay（VXLAN）**；生产分前端/后端/db 网，零信任。
> 9. **数据一定要外挂**：volume 生产用、bind mount 本地用、tmpfs 内存临时。
> 10. `HEALTHCHECK` + `depends_on condition: service_healthy` 必须配对；**Compose 只管单机**。
> 11. 编排五件事：**服务发现 / 负载均衡 / 自愈 / 水平伸缩 / 滚动更新**。
> 12. K8s 声明式、层层抽象 `Deployment → ReplicaSet → Pod → 容器`；1.24 移除的是 **dockershim**。
> 13. `ClusterIP + Ingress` 是生产常用组合；**没有撤销键 = 雷区裸奔**。
> 14. HPA 15s 检查、目标 CPU 60%、优雅退出 + 防抖；三探针 = 入职体检/心跳/工作能力。

> [!danger] 起飞前八项检查
> **① 别用 `:latest` ② 别以 root 运行 ③ 别忘 `HEALTHCHECK` ④ 别忘 `.dockerignore` ⑤ 别忘资源限制 ⑥ 别让日志吃光磁盘 ⑦ 别在可写层写文件（外挂 volume）+ 多阶段瘦身 ⑧ 处理 `SIGTERM` 优雅退出**。

---

## 附录 D：术语中英对照

| 中文 | 英文 / 字段名 |
|---|---|
| 容器 / 虚拟机 | Container / VM（Guest OS、Hypervisor） |
| 命名空间 / 控制组 / 联合文件系统 | `namespace` / `cgroups` / `UnionFS` |
| 镜像 / 容器 / 仓库 | Image / Container / Registry |
| 图纸 | `Dockerfile`（`FROM` / `WORKDIR` / `COPY` / `RUN` / `CMD` / `ENTRYPOINT`） |
| 多阶段构建 / 忽略文件 | Multi-stage build / `.dockerignore` |
| 端口映射 / 后台运行 | `-p 8080:3000` / `-d` |
| 网络模式 | `bridge` / `host` / `overlay`（VXLAN） |
| 数据卷 / 绑定挂载 / 内存挂载 | `volume` / `bind mount` / `tmpfs` |
| 健康检查 / 依赖就绪 | `HEALTHCHECK` / `depends_on: condition: service_healthy` |
| 单机编排 / 跨机编排 | Docker Compose / Orchestration（Swarm、Kubernetes） |
| 五大能力 | Service Discovery / Load Balancing / Self-healing / Horizontal Scaling / Rolling Update |
| 控制面 / 工作节点 | Control Plane / Worker Node |
| 声明式 / 层层抽象 | Declarative / Deployment → ReplicaSet → Pod → Container |
| 服务四类型 | `ClusterIP` / `NodePort` / `LoadBalancer` / `ExternalName` |
| 滚动更新 / 回滚 | `RollingUpdate` / `kubectl rollout undo` |
| 自动扩缩 | HPA（`autoscaling/v2`、`metrics-server`、`terminationGracePeriodSeconds`） |
| 三种探针 | `startupProbe` / `livenessProbe` / `readinessProbe` |
| 配置 / 密钥 | ConfigMap（`envFrom` / `volumeMount`）/ Secret（base64、etcd 静态加密、Vault） |
| 进阶方向 | Helm（chart）/ Operator / Service Mesh（Istio） |

---

## 附录 E：与三篇 K8s 笔记的分工与阅读顺序

| | 本篇 | 避坑指南 | 22 概念 | 港口隐喻全解 |
|---|---|---|---|---|
| 视频 | **`BV1AZhF6pEzC` 08-27 约 18:42** | `BV1qcuP6hEBV` 08-04 | 同一视频另一上传 | `BV1EZuA6YEno` 08-04 约 24 分钟 |
| 主场 | ==Docker 基础 + 为什么需要编排== | K8s 叙事主线 + 故障分诊 | 22 张卡片 + 症状反查 | 架构进阶 + 生产化 |
| 独有 | 三大内核魔法、Dockerfile、网络/存储/Compose、五大核心问题、HPA、可逆性、八项检查 | 六步排障、五大故障、命令速查 | 三条主线、自测清单 | `apply` 全链路、网络三层、调度三步、StatefulSet、PDB、可观测性、Helm |
| 建议顺序 | ⭐ **① 先读本篇打 Docker 地基** | ② 叙事主线 | ③ 名词表速查 | ④ 进阶与生产化 |

> [!tip] 💡 大白话
> **本篇是「认识集装箱和单机码头」，后三篇是「认识智能港口」；前三篇学习路径第①步写的「Docker 基础是前置技能」，现在有正片了。**

---

## 附录 F：超出视频的编排主题补全（覆盖度审计）

> [!abstract] 结论先给
> **对视频本身：主线已 100% 覆盖**（517 行字幕的每个知识点 + 约 70 条 ASR 勘误 + 5 段配置/命令骨架 + 8 行 106 环境落地对照）。
> **对「Docker 编排」这个主题：约七成。** 缺的不是叙事，而是四类东西：==标准栈与接口分层==、==底层实现细节==、==被跳过的 Swarm 这一级==、==八项检查与 106 环境的落地手法==。本附录把这些缺口集中补齐，不改正文结构。
>
> 标注口径：✅ = 本轮按官方文档核实；🧩 = 工程常识/延伸检查项，落地前按本机发行版与版本复核；↗ = 已在同系列前三篇，不重复展开。

### F.1 覆盖度自评表

| 维度 | 状态 | 还缺什么 |
|---|---|---|
| 视频 22 分镜全部知识点 | ✅ 全覆盖 | 无 |
| 容器隔离三机制 | ⚠️ 概念讲了，机制没拆 | namespace 细分、`user namespace`/rootless、cgroups v1→v2、`overlay2` 与 `copy_up`（F.3、§三） |
| 镜像与构建 | ⚠️ 视频只给两招 | OCI 规范、digest 固定、BuildKit cache mount、distroless、镜像扫描/SBOM（F.2、F.5） |
| 网络 | ⚠️ 三种模式讲了，底层没讲 | veth / docker0 / iptables DNAT、端口发布与防火墙、内嵌 DNS 口径（F.4、§七） |
| 存储 | ⚠️ 三种挂载够了 | 与 `overlay2` CoW 的关系已补；PX/StorageClass ↗ 前三篇 |
| 单机编排 | ✅ Compose 边界清楚 | 缺 **Compose → Swarm → K8s** 三级阶梯（F.6） |
| 编排职责 | ⚠️ 只有「五大核心问题」 | 调度装箱、配置/密钥分发、存储编排、批处理、发布策略、故障域（F.7） |
| K8s 落地 | ↗ 分工给前三篇 | 缺 **CRI / CNI / CSI / OCI** 标准栈（F.2） |
| 生产护栏 | ⚠️ 八项是「别犯」清单 | 缺「怎么防」的具体配置（F.8） |
| 106 环境 | ⚠️ 只说镜像能用 | 缺镜像从 Docker 进 k3s containerd 的路径（F.9） |

### F.2 ✅ 标准栈：OCI / CRI / CNI / CSI 到底各管哪一段

```mermaid
flowchart TB
  IMG["Dockerfile → docker build"] -->|"OCI Image Spec 镜像格式"| REG["Registry 分发 / OCI Distribution Spec"]
  REG -->|"pull 同一份 OCI 镜像"| CRI["CRI 接口 kubelet ↔ 运行时"]
  CRI --> RT["containerd / CRI-O"]
  RT -->|"OCI Runtime Spec"| RUNC["runc 真正起进程 namespace + cgroups"]
  RUNC --> CNI["CNI 接口 配网络 flannel / Calico"]
  RUNC --> CSI["CSI 接口 挂存储 PV / PVC"]
  CNI --> POD["Pod"]
  CSI --> POD
```

| 接口 / 规范 | 管什么 | 代表实现 | 对应本篇 |
|---|---|---|---|
| **OCI Image / Runtime Spec** | 镜像长什么样、容器怎么被拉起 | `runc`、镜像 digest `sha256:...` | §四、[[#十一、K8s 全景：智能城市、声明式与层层抽象]] 的 1.24 校正 |
| **OCI Distribution Spec** | 镜像怎么推拉 | Registry（Harbor / Docker Hub） | §四「仓库」 |
| **CRI** | kubelet ↔ 容器运行时 | containerd、CRI-O | §十一、[[K8s避坑指南：从入门到生产实战（详细整理版）]] 的 dockershim |
| **CNI** | Pod 网络怎么配 | flannel（你 106 用的是 vxlan）、Calico、Cilium | [[#七、Docker 网络：bridge / host / overlay 与容器间通信]] 的 overlay |
| **CSI** | 存储卷怎么挂 | 各类云盘 / 本地卷插件 | [[#八、数据持久化：volume / bind mount / tmpfs]] |

> [!important] ⭐ 这才是「Docker 构建的镜像能在 containerd 里跑」的真正原因
> 抹掉 dockershim 只是换了**调用链**，镜像格式由 **OCI** 统一，节点上的 runc 依旧按同一套 namespace/cgroups 起进程。这也解释了 §十一 那句「概念一样」。

### F.3 🧩 namespace 细分、rootless 与 cgroups 版本

| namespace | 隔离什么 | 视频对应 |
|---|---|---|
| `pid` | 进程号（容器内自认 PID 1） | 「以为自己就是 PID 1」 |
| `net` | 网卡、端口、路由、iptables | 「独立的网络」、`bridge` |
| `mnt` | 挂载点 / 文件系统视图 | 镜像分层、volume |
| `uts` | 主机名与域名 | 「主机名各自独立」 |
| `ipc` | 信号量 / 共享内存 | 未提 |
| `user` | UID/GID 映射 | 「别以 root 运行」的**正解** |
| `cgroup` / `time` | cgroup 视图 / 时钟 | 未提 |

> [!tip] 💡 一句补上视频没说的
> **「别以 root 运行」有两层**：应用进程别用 root（`USER node` / `runAsNonRoot`），以及 `user namespace` 把容器内 root 映射到宿主机普通用户（rootless 容器 / `userns-remap`）。容器共享宿主内核决定了**隔离弱于 VM**，多租户强隔离仍要 VM 或 Kata / gVisor（[[#二、容器 vs 虚拟机：整租与合租]]）。
>
> 🧩 **cgroups v1 → v2**：新内核/新发行版普遍是 v2（统一层级），kubelet 与容器运行时的 `cgroupDriver` 需一致（常见 `systemd`），不一致时 kubelet 起不来 —— 属于环境检查项，本轮未核实到具体版本对应表，落地前按本机内核与 k3s 版本查文档，别照抄。

### F.4 🧩 网络底层：`-p` 到底做了什么

| 组件 | 作用 | 关联 |
|---|---|---|
| `veth pair` | 一头在容器内（`eth0`）、一头插到宿主机网桥，像一根虚拟网线 | `net` namespace 与外界的通道 |
| `docker0` / 自定义网桥 | 二层交换，同一网桥内容器互访 | 默认 bridge vs user-defined bridge |
| **iptables DNAT** | `-p 8080:3000` 本质是宿主机 8080 → 容器 IP:3000 的目标地址转换；出向还要 MASQUERADE | [[#六、实操两步：build 与 run，以及端口映射]] |
| **内嵌 DNS `127.0.0.11`** | 只在 user-defined 网络提供容器名/别名解析 | [[#七、Docker 网络：bridge / host / overlay 与容器间通信]] 的口径精修 |
| `overlay` / VXLAN | 跨主机把二层帧封进 UDP 隧道 | flannel vxlan、`KUBE-SVC-*` 规则见 [[0-K8s网络请求全过程]] |

> [!warning] 顺手补一个生产坑
> 发布端口靠 iptables 规则，**容易绕过云主机/宿主防火墙策略**（`-p 0.0.0.0:...` 等于对所有人开门）；要限制来源就显式绑 `127.0.0.1:8080:3000` 或加防火墙规则。视频「生产分前端/后端/db 网」是同一思路的 Compose 版。

### F.5 🧩 镜像与构建的「视频之外四件事」

1. **固定 digest 而非 tag**：`myapp:v1` 可复现但 tag 可被覆盖；生产用 `image@sha256:...` 才是不可变引用（呼应八项①「别用 `:latest`」）。
2. **BuildKit 缓存挂载**：`RUN --mount=type=cache,target=/root/.npm npm ci`，比「靠层顺序命中缓存」更进一步，缓存不进镜像层。
3. **更小的终点**：`node:20-alpine` → `distroless` / `scratch`（无 shell、攻击面更小，但调试与 `HEALTHCHECK` 要换 TCP/自包含探针）。
4. **供应链**：`docker history` 看层、`docker system df` 看磁盘、`docker image inspect` 看 digest；`trivy image` / SBOM 做漏洞与成分盘点。

### F.6 🧩 被跳过的中间一级：Compose → Swarm → K8s

> 视频只在 `overlay` 那句提了「Swarm 和 K8S 多主机容器互联的基础」，**没讲 Swarm 本身**；可标题叫「Docker 编排」，这一级值得补上，否则「为什么最后是 K8s」缺一环。

| 级别 | 范围 | 入口 | 能力 | 现状 |
|---|---|---|---|---|
| **Docker Compose** | 单机 | `docker compose up -d` | 应用栈声明、依赖顺序、健康检查 | 开发 / 单机够用（[[#九、健康检查与 Compose 单机编排]]） |
| **Docker Swarm** | 多主机（Docker 原生） | `docker swarm init`、`docker stack deploy -c compose.yml` | service / replica / routing mesh / overlay 网络 / secrets | 内置、轻量，但生态与功能已被 K8s 拉开差距 |
| **Kubernetes** | 集群（事实标准） | `kubectl apply -f` | 声明式控制器、CRI/CNI/CSI 插件生态、HPA / Operator / Helm | 本系列后三篇主场 |

> [!tip] 💡 大白话
> **Compose 管一个码头，Swarm 让几个码头联成小航线（同样用 Compose 文件写），K8s 则是整套智能港口体系。** 视频从「单机」直接跳到「智能城市」，中间这级是它真正的省略号。

### F.7 🧩 编排职责全景：五大核心问题之外

```mermaid
flowchart TB
  FIVE["视频版五大 服务发现 / 负载均衡 / 自愈 / 水平伸缩 / 滚动更新"] --> MORE["完整职责清单"]
  MORE --> M1["调度与装箱 哪个节点放得下 亲和 / 反亲和 / 污点容忍"]
  MORE --> M2["配置与密钥分发 ConfigMap / Secret / RBAC"]
  MORE --> M3["存储编排 PV / PVC / StorageClass / CSI"]
  MORE --> M4["批处理与定时任务 Job / CronJob"]
  MORE --> M5["发布策略 蓝绿 / 金丝雀 / 灰度 与可逆性"]
  MORE --> M6["故障域与可观测 拓扑分布 / PDB / 日志指标追踪"]
  M1 --> OBJ["对应 K8s 对象 Scheduler / Deployment / StatefulSet / HPA / PDB ↗ 港口隐喻全解"]
  M2 --> OBJ
  M3 --> OBJ
  M4 --> OBJ
  M5 --> OBJ
  M6 --> OBJ
```

> [!important] 别把「五大」当穷举
> 视频的五大是**入门视角的能力清单**，用来解释「为什么需要编排」很到位；真做生产，[[#十、⭐ 百箱之乱与编排五大核心问题]] 里没有的**调度、配置分发、存储编排、发布策略**才是日常工作量所在。这几项 ↗ [[K8s从入门到精通：港口隐喻全解（详细整理版）]] 已展开，本附录只补「它们属于编排职责」这个框架。

### F.8 八项检查的落地补强

| 八项 | 视频给的 | ⭐ 落地手法（本轮补） |
|---|---|---|
| ① 别 `:latest` | 版本失控 | 固定 tag → 更进一步用 **digest**；CI 打 `git sha` |
| ② 别 root | 安全风险 | `USER` / `runAsNonRoot` + `readOnlyRootFilesystem` + 去掉多余 capabilities（seccomp / AppArmor）+ `userns-remap` |
| ③ `HEALTHCHECK` | 假活 | Docker 用 `HEALTHCHECK`；K8s 用三探针，且 **liveness 别去查数据库**（依赖挂了会误杀，交给 readiness） |
| ④ `.dockerignore` | 上下文爆炸 | 见 [[#五、镜像瘦身：构建缓存与多阶段构建]] 补的片段 |
| ⑤ 资源限制 | 吃光主机 | Docker `--memory` / `--cpus`；K8s `requests/limits`；注意 cgroups v2 与 driver 一致 |
| ⑥ 日志吃光磁盘（推测） | 无 | `daemon.json` 配 `log-driver` / `log-opts`，或集中日志 + 轮转 |
| ⑦ 别在可写层写文件（推测） | 数据丢失 | volume + `readOnlyRootFilesystem`；临时文件走 `tmpfs` |
| ⑧ `SIGTERM` 优雅退出 | 无 | **exec form CMD 让应用成为 PID 1**；应用内注册 SIGTERM handler；K8s 配 `preStop` + `terminationGracePeriodSeconds`；需要收僵尸进程用 `tini` / `dumb-init` |

```json
// /etc/docker/daemon.json —— ⑥ 日志轮转的一种落法
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
```

> [!danger] ⭐ ⑧ 是八项里最容易「以为做了其实没做」的一条
> 应用收到 `SIGTERM` 只是开始：还要**先摘流量**（K8s 靠 readiness 失败 + Endpoints 摘除）、**停止接新请求**、**等存量请求处理完**，再退出。shell form 的 `CMD`、nginx/PHP-FPM 这类 master-worker 模型、以及 `terminationGracePeriodSeconds`（默认 30s）超时被 `SIGKILL`，是三个高频翻车点 —— 正好把 [[#十三、HPA：自动扩缩与优雅退出]] 和 [[#十四、三探针、配置密钥分离与八条血泪教训]] 串起来。

### F.9 106 环境补一条：把 Docker 构建的镜像送进 k3s

> 依据 k3s 官方 *Air-Gap Install* 文档，节点使用 **k3s 内置 containerd**，官方给了三种预置镜像方式：**Private Registry Method / Manually Deploy Images / Embedded Registry Mirror**。所以 §十一 那句「Docker 构建的镜像照常能跑」要补一个前提：**镜像得先进到节点看得见的地方**。

```bash
# 方式 A（官方 Private Registry Method）：本机加载 → 打 tag → push，节点侧配 registries.yaml
# 官方示例是 docker image load k3s-airgap-images-amd64.tar.zst（k3s 官方镜像包，换成自己的 tar 同理）
docker tag myapp:v1 <private-registry>/myapp:v1
docker push <private-registry>/myapp:v1
# 节点侧：/etc/rancher/k3s/registries.yaml 指向私服，见 k3s「Private Registry Configuration」

# 方式 B（官方 Manually Deploy Images）：把镜像 tar 放到节点目录，k3s 启动时自动导入
docker save myapp:v1 -o myapp-v1.tar
# 拷到节点：/var/lib/rancher/k3s/agent/images/myapp-v1.tar，然后重启 k3s
```

> [!note] 口径与边界
> `/var/lib/rancher/k3s/agent/images/`、`registries.yaml`、`docker image load` / `docker save` 均为官方文档或 Docker 标准命令；**社区常用的 `k3s ctr images import` 未出现在本轮核实的官方页面正文里，故不写成"官方做法"**。你 106 是单机 k3s v1.36.2，业务镜像如果一直靠本机 Docker build，最省事的是方式 B 或直接搭个私服（呼应 [[#十六、落地对照：106 k3s 与已有三篇]] 的「国内镜像」坑）。

### F.10 补充面试 / 复盘追问

| 追问 | 答题要点 |
|---|---|
| 「K8s 不用 Docker 了」到底不用什么？ | 去的是 **dockershim**（CRI 适配层），不是 Docker 镜像；镜像按 **OCI** 格式由 containerd/CRI-O → runc 拉起；Docker 与 k3s containerd 不共享本地层，需 registry 或导入 |
| 默认 bridge 为什么连不上隔壁容器名？ | 默认 bridge 只能按 IP 互访（`--link` 已过时），**user-defined bridge 才有容器名自动 DNS 解析**；`localhost` 在容器内永远指自己 |
| `-p` 背后是什么？ | veth pair + 网桥 + **iptables DNAT/MASQUERADE**；发布端口可能绕过防火墙，需显式绑定或加规则 |
| 「别以 root 运行」只有一句 `USER` 够吗？ | 还要 `user namespace`/rootless 映射、`runAsNonRoot`、只读根文件系统、capabilities/seccomp 收敛 |
| 处理了 SIGTERM 就算优雅退出吗？ | 还要 PID 1 是应用（exec form）、先摘流量（readiness/Endpoints）、等存量请求、必要时 `preStop` 与 `tini` |
| 编排只有「五大核心问题」吗？ | 那是入门视角；完整职责还含调度装箱、配置密钥分发、存储编排、批处理、发布策略、故障域与可观测 |

### F.11 边界：本附录**不补**什么

- `kubectl apply` 全链路、网络三层、调度三步、StatefulSet、PDB、可观测性三支柱、Helm chart 结构 → ↗ [[K8s从入门到精通：港口隐喻全解（详细整理版）]]
- 五大故障分诊、六步排障法、QoS/RBAC → ↗ [[K8s避坑指南：从入门到生产实战（详细整理版）]]；22 张概念卡与症状反查 → ↗ [[K8s从入门到实战：22个核心概念一次讲透（详细整理版）]]
- 具体内核版本 / 发行版默认值、CNI 插件参数、Registry 部署细节 → 属「按本机环境核实」类，不写死进笔记，避免把 🧩 项记成定论

> [!tip] 💡 大白话
> **视频把「集装箱 → 单机码头 → 智能港口」这条主线讲全了；本附录补的是水面下的桩：标准接口、内核机制、被跳过的一级台阶，以及八项检查到底怎么落地。**

---

> [!quote] 视频收尾
> **别贪多，先把今天的 22 个分镜打扎实；部署顺利，有坑再来找我。**
>
> 原始字幕：[[Docker编排到底难在哪？ (1)]] ｜ 基础叙事：[[K8s避坑指南：从入门到生产实战（详细整理版）]] ｜ 概念速查：[[K8s从入门到实战：22个核心概念一次讲透（详细整理版）]] ｜ 进阶篇：[[K8s从入门到精通：港口隐喻全解（详细整理版）]]
