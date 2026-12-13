---
title: Python 包管理与环境工具全景 · uv / conda / pip 选型与实操
tags: [Python, uv, conda, pip, pixi, Miniforge, venv, poetry, pyproject.toml, uv.lock, 依赖锁定, 工程化, 专题]
created: 2026-12-09
status: 整理完成
source: 按 2026-12-09 官方文档口径整理（Astral uv docs、PEP 751、Anaconda 服务条款公开说明、Miniforge/conda-forge 公开资料），补充国内镜像与混用坑的社区实践。命令与参数以官方为主，**未在本机逐条实测**，落地前请用 `uv --version` / `conda --version` 核对本机版本。
related:
  - "[[00-Python 学习计划总览]]"
  - "[[15-基础课14-15-异常与虚拟环境]]"
  - "[[17-专题-pyproject.toml 全景]]"
  - "[[20-专题-Python 包与 import 全景]]"
  - "[[02-阶段二-数据模型与工程化]]"
  - "[[05-阶段五-项目实战与验收]]"
  - "[[09-Python基础课-总索引]]"
  - "[[01-技术栈与工程结构]]"
  - "[[06-服务化部署 FastAPI 与 LangServe]]"
  - "[[企业向量数据库落地架构与 FastAPI 接入]]"
---

# Python 包管理与环境工具全景 · uv / conda / pip 选型与实操

> [!tldr] 一句话
> **uv 和 conda 不是竞品，是两层东西**：uv/pip 管 PyPI 上的 Python 包，conda 还能管解释器本身和 CUDA、MKL、GDAL 这类非 Python 二进制。
> 所以选型的第一个问题不是「哪个快」，而是 ==「我的依赖里有没有编译好的原生库」==。
> 没有 → 用 uv（`pyproject.toml` + `uv.lock`）；有 → 走 conda 生态（新项目 pixi，存量 Miniforge + conda-forge）。

> [!note] 定位：和库里已有笔记互补
> [[15-基础课14-15-异常与虚拟环境]] 讲的是 **pip + venv + requirements.txt 的入门五条命令**，[[17-专题-pyproject.toml 全景]] 讲的是 **一个文件里的四张表怎么填**，[[20-专题-Python 包与 import 全景]] 讲的是 **包怎么被 import 找到**。
> 这些都在回答「怎么写」，本篇回答的是 **「用哪套工具链、怎么把环境复现出来、怎么迁移」**：工具分层、uv 全流程、conda 许可边界、混用坑、迁移路径、CI 锁定姿势。

> [!warning] 事实口径
> - **官方口径**：uv 命令与能力来自 Astral 官方文档；PEP 751 来自 Python 官方 PEP；conda 许可来自 Anaconda 公开条款说明。
> - **社区经验**：国内镜像地址、`--no-sandbox` 类环境细节、混用导致的 ABI 冲突案例，来自公开技术文章，**不是官方文档结论**，文中已标注。
> - **未实测**：本篇是整理稿，没有在本机跑过这些命令；版本号、性能倍数均为公开资料口径，不要当成你机器上的实测结果。

---

## 全篇导航

```mermaid
flowchart TD
    A["包管理与环境工具"] --> B["① 四层分工<br/>为什么不能横向比"]
    A --> C["② 工具全景对比<br/>uv / pip / poetry / conda / pixi"]
    B --> D["③ uv 实操<br/>init → add → sync → run → CI"]
    B --> E["④ conda 实操<br/>环境 / 频道 / 许可"]
    C --> D
    C --> E
    D --> F["⑤ 混用与迁移<br/>三大坑 + 三条路径"]
    E --> F
    F --> G["⑥ 锁文件与标准<br/>uv.lock / pylock.toml"]
    A --> H["⑦ 落地 PyCharm / FastAPI / LangChain"]
    G --> I["⑧ 踩坑速查 · 决策卡"]
    H --> I
```

---

## 一、先分清四层：为什么工具不能横向比较

| 层 | 管的是什么 | 典型产物 | 谁负责 |
| --- | --- | --- | --- |
| L1 解释器 | Python 本体（3.10 / 3.12 / PyPy） | `python` 可执行文件 | pyenv / `uv python install` / conda |
| L2 原生二进制 | CUDA、MKL、OpenBLAS、GDAL、FFmpeg | `.so` / `.dylib` / `.dll` | **只有 conda 系（或系统包管理器）** |
| L3 Python 包 | PyPI 上的 wheel / sdist | `site-packages/` | pip / uv / poetry |
| L4 项目契约 | 声明、锁版本、可复现 | `pyproject.toml` + `uv.lock` | uv / poetry / pip-tools |

> [!tip] 大白话
> L1 是「装哪种 Python」，L2 是「装 Python 之外还要用的 C/C++ 库」，L3 是「装第三方包」，L4 是「把上面这些记下来让别人能原样复现」。pip 和 uv 只碰 L1/L3/L4，**碰不到 L2**；conda 四层全碰。

**这就是最关键的判断**：conda 管理的是「二进制环境」，uv 管理的是「纯 Python 分发」，两者作用域是正交的。把 `uv` 当成 `conda` 的平替，会在装 `cudatoolkit`、`ffmpeg`、GDAL 这类东西时立刻撞墙；反过来，纯 Web / FastAPI 项目上 conda，等于为永远用不到的能力背一条更重的工具链和求解器。

> [!important] 一句话记住
> ==PyPI 上每个依赖都有 wheel → uv；需要 conda 频道里的原生包 → conda 生态。==

---

## 二、工具全景对比

| 工具 | 语言/实现 | 管解释器 | 管原生二进制 | 锁文件 | 定位 | 什么时候用 |
| --- | --- | --- | --- | --- | --- | --- |
| `pip` + `venv` | Python / 标准库 | 否 | 否 | `requirements.txt`（手工 freeze） | 基线 | 维护老项目、最小依赖、教学演示 |
| **uv** | Rust / Astral | 是（`uv python`） | **否** | `uv.lock`（跨平台通用锁） | 现代默认 | 绝大多数纯 Python 项目：Web、AI 应用、脚本、库 |
| poetry | Python | 否 | 否 | `poetry.lock` | 上一代一体化 | 存量 poetry 项目；新项目一般可迁 uv |
| pipenv / pip-tools | Python | 否 | 否 | `Pipfile.lock` / 编译后的 txt | 过渡方案 | 老流水线，不建议新用 |
| conda（Anaconda/Miniconda） | Python | 是 | **是** | `environment.yml` | 科学计算底座 | 已有 conda 环境、需要 CUDA/MKL/GDAL |
| Miniforge | conda-forge 社区发行版 | 是 | 是 | `environment.yml` | 合规 + 轻量 | 企业里继续用 conda 的首选安装方式 |
| mamba | C++ 重写的 conda 求解器 | 是 | 是 | 同 conda | 加速 | 已并入 Miniforge；Mambaforge 已废弃，不要新装 |
| pixi | Rust / prefix.dev | 是 | 是 | `pixi.lock`（跨平台、多环境） | conda 生态的现代化 | 需要原生二进制 + 想要 uv 式体验的新项目 |
| pyenv / pipx | 单一职责 | 只管版本 / 只管 CLI 工具 | 否 | 无 | 被 uv 收敛 | 新装机器可以不用了 |

> [!tip] 大白话
> 可以把 uv 想成「把 pyenv、venv、pip、pip-tools、pipx、poetry、twine 七个工具合成一个」，把 pixi 想成「conda 生态里的 uv」。

### 2.1 uv 官方定位（原文口径）

Astral 官方文档写的是：一个工具替代 `pip`、`pip-tools`、`pipx`、`poetry`、`pyenv`、`twine`、`virtualenv` 等，比 pip 快 **10–100×**（官方口径，冷缓存与跨境网络下差异会缩小），并支持：

- 项目：`uv init` / `uv add` / `uv sync` / `uv lock` / 通用锁文件 / Cargo 风格 workspace
- 脚本：PEP 723 内联依赖声明，单文件也能自带环境
- 工具：`uvx`（= `uv tool run`）、`uv tool install`
- Python 版本：`uv python install` / `list` / `find` / `pin` / `uninstall`
- pip 兼容接口：`uv pip compile` / `uv pip sync` / `uv venv`，给遗留流程用
- 全局缓存去重、无需 Rust 或 Python 即可安装（standalone installer）

### 2.2 Anaconda / Miniconda / Miniforge 三者区别

| | 预装包 | 默认频道 | 商业授权风险 |
| --- | --- | --- | --- |
| **Anaconda Distribution** | 数百个 + 图形界面，体积数百 MB | `defaults`（Anaconda 托管） | 有 |
| **Miniconda** | 只有 conda + Python | **仍是 `defaults`** | 有（换个安装包不解决频道问题） |
| **Miniforge** | 最小化，自带 mamba | **`conda-forge`（社区）** | 无 |

> [!warning] 许可边界（2026 公开条款口径，非法律意见）
> - **conda 包管理器本身**和 **conda-forge 频道**始终免费，与组织规模无关。
> - `defaults` 频道与 Anaconda Distribution：个人非商业、员工与承包商总数 **< 200 人**的营利组织、学术/非营利教学等可免费；**≥ 200 人**的营利组织商业使用需要付费 Business Plan；镜像、分发、嵌入给第三方一律收费。
> - 关键点：**Miniconda 默认仍指向 `defaults`，所以「换成 Miniconda」不等于合规**；要真正避开，得用 Miniforge 或显式把 `defaults` 从频道里摘掉。
> - 自查两条：组织人数是否 ≥ 200；`~/.condarc` 里是否还有 `defaults`。

> [!tip] 大白话
> 收费的不是「conda 这个命令」，是「Anaconda 公司帮你维护的那个包仓库」。换仓库（conda-forge）就没事，只换安装包（Miniconda）不算。

---

## 三、uv 实操：从零到 CI

### 3.1 安装与升级（macOS / Linux）

```bash
# 官方 standalone 安装器：不需要机器上有 Python
curl -LsSf https://astral.sh/uv/install.sh | sh

# 或者 Homebrew
brew install uv

# 首次安装后可自升级
uv self update
uv --version
```

> [!tip] 大白话
> 装 uv 不依赖 Python，这点很关键——它反过来能帮你装 Python，所以新机器不用先去官网下 Python 包。

### 3.2 国内网络：镜像与代理二选一

用户在大陆网络下，冷启动慢**九成时间花在下载**，不是解析。两条路选一条，**不要同时叠**（走代理又走国内镜像常常更慢）：

```bash
# 方案 A：国内镜像（推荐，写进 ~/.zshrc）
export UV_DEFAULT_INDEX="https://pypi.tuna.tsinghua.edu.cn/simple"
# 解释器默认从 GitHub Releases 拉，国内慢；有可用镜像时单独配
export UV_PYTHON_INSTALL_MIRROR="<你的 python-build-standalone 镜像前缀>"
```

```toml
# 方案 A 的项目级写法：pyproject.toml（团队协作比环境变量可控）
[[tool.uv.index]]
url = "https://pypi.tuna.tsinghua.edu.cn/simple"
default = true
```

```bash
# 方案 B：走本机代理（本机 Clash Verge 端口 7897）
export HTTPS_PROXY="http://127.0.0.1:7897"
export HTTP_PROXY="http://127.0.0.1:7897"
```

> [!warning] 版本坑
> 老教程里的 `UV_INDEX_URL` 已被官方标记废弃，新配置一律写 `UV_DEFAULT_INDEX`（社区资料口径，旧变量目前仍能用但别再写进新配置）。常用镜像：清华、阿里云、腾讯云、中科大、华为。

> [!tip] 大白话
> `uv` 再快也快不过网速，先把下载这一环解决，才有「秒级安装」的体验。

### 3.3 项目标准流程（最常用的一条线）

```bash
# 1) 初始化（默认生成可打包项目 + src 布局）
uv init my-api --python 3.12
cd my-api

# 2) 声明依赖：自动改 pyproject.toml、更新 uv.lock、同步 .venv
uv add fastapi uvicorn
uv add --dev pytest ruff          # 开发依赖组，不进生产安装

# 3) 跑：uv run 会先确保环境已同步，不必手动 activate
uv run uvicorn main:app --reload
uv run pytest

# 4) 查看 / 移除 / 显式锁定
uv tree                           # 依赖树
uv remove requests
uv lock                           # 只更新锁文件
uv sync                           # 按锁文件同步环境

# 5) 打包发布
uv build                           # 产出 dist/*.whl + *.tar.gz
uv publish
```

生成的文件与**提交边界**：

| 文件 | 作用 | 进 Git？ |
| --- | --- | --- |
| `pyproject.toml` | 声明依赖**范围** + 项目元数据 + 工具配置 | 是 |
| `uv.lock` | 解析出的精确版本与制品，支持多平台 | 是 |
| `.python-version` | 本地要求的解释器版本 | 是 |
| `.venv/` | 实际装好的环境 | **否**，随时可由上面三个重建 |

> [!tip] 大白话
> `pyproject.toml` 写「我要 requests 2.x」，`uv.lock` 记「最后实际用了 2.31.0 这个 wheel」；`.venv` 是装好的结果，丢了重跑一遍 `uv sync` 就回来，所以不提交。

**版本相关**：`requires-python`（在 `pyproject.toml`）声明**支持的版本范围**，`uv python pin 3.12` 写 `.python-version` 声明**本地用哪个**，pin 不能超出 `requires-python` 的范围。`uv init --lib` 是库布局，`uv init --no-package` 是不打包的纯脚本项目（顶层 `main.py`，无 `src/`）。

### 3.4 三条「环境归谁管」的分支

这是 uv 最容易被用错的地方——同一台机器上，不同性质的代码应该落在不同环境里：

| 场景 | 依赖写在哪 | 命令 | 环境 |
| --- | --- | --- | --- |
| 应用 / 库项目 | `pyproject.toml` | `uv add` / `uv sync` / `uv run` | 项目 `.venv/` |
| 单文件脚本 | PEP 723 内联元数据 | `uv add --script` / `uv run demo.py` | 脚本专属临时环境 |
| 独立命令行工具 | 不写 | `uvx ruff` / `uv tool install ruff` | 工具环境，与项目隔离 |

```python
# demo.py —— PEP 723 内联依赖（单文件自带环境，适合 LangChain 试代码）
# /// script
# requires-python = ">=3.11"
# dependencies = ["langchain-openai", "python-dotenv"]
# ///
from dotenv import load_dotenv
load_dotenv()
print("ok")
```

```bash
uv add --script demo.py langchain-openai   # 自动维护上面那段注释块
uv run demo.py                             # 临时环境里跑，不污染项目
uvx pycowsay 'hello'                       # 一次性工具，跑完不留下
```

> [!warning] 判断标准
> 需要 `import` 项目里代码的（pytest、自研脚本）→ 用项目环境 `uv run`；只需要读源码文件的（ruff、black 这类格式化器）→ 用工具环境 `uvx`。

### 3.5 命令速查

| 分类 | 命令 | 作用 |
| --- | --- | --- |
| Python | `uv python install 3.10 3.11 3.12` | 装多版本解释器 |
| Python | `uv python list` / `uv python pin 3.12` | 查看 / 固定项目版本 |
| 项目 | `uv init` / `uv add` / `uv remove` | 建项目 / 增删依赖 |
| 项目 | `uv lock` / `uv sync` / `uv tree` | 锁定 / 同步 / 看依赖树 |
| 项目 | `uv run <cmd>` | 在项目环境执行命令（**不激活也能跑**） |
| 脚本 | `uv add --script f.py <pkg>` | 给单文件加内联依赖 |
| 工具 | `uvx <tool>` / `uv tool install <tool>` | 临时跑 / 全局装 CLI 工具 |
| 打包 | `uv build` / `uv publish` | 构建 / 发布 |
| pip 接口 | `uv venv` / `uv pip compile` / `uv pip sync` | 兼容遗留 requirements 流程 |

### 3.6 锁文件的三个开关（CI 必考）

| 参数 | 语义 | 用在哪 |
| --- | --- | --- |
| `uv sync --locked` | 校验 `uv.lock` 与 `pyproject.toml` 一致，**不一致直接失败**，不悄悄改锁 | CI / 部署，防止有人改了依赖忘了重新锁 |
| `uv sync --frozen` | 完全按锁文件装，**既不校验也不更新** | 追求确定性的离线/CI |
| 普通 `uv sync` / `uv run` | 需要时更新锁文件，但**优先沿用已锁定版本**，不会因为上游发了新版就全量升级 | 本地开发 |
| `uv sync --no-dev` | 不装开发依赖组 | 生产镜像 |

```bash
# 本地：日常开发
uv sync && uv run pytest

# CI：锁漂移当场失败，而不是悄悄装出另一套版本
uv sync --locked --no-dev
uv run pytest

# 显式升级某个包
uv lock --upgrade-package fastapi
```

> [!tip] 大白话
> `--locked` 是「先对一下账本，对不上就报警」，`--frozen` 是「账本写死了，照抄别问」。

### 3.7 CI / Docker 片段（社区常见写法，按本机版本 adjust）

```dockerfile
FROM ghcr.io/astral-sh/uv:latest AS builder
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

FROM python:3.12-slim
WORKDIR /app
COPY --from=builder /app/.venv /app/.venv
COPY app.py .
ENV PATH="/app/.venv/bin:$PATH"
CMD ["python", "app.py"]
```

---

## 四、conda 实操与合规

### 4.1 常用命令速查

```bash
# 环境
conda create -n ds python=3.12
conda activate ds
conda deactivate
conda env list

# 装包：显式指定 conda-forge，别依赖默认频道
conda install -c conda-forge numpy pandas
mamba install -c conda-forge pytorch      # Miniforge 自带，解析更快

# 导出 / 复现
conda env export --from-history > environment.yml   # 只导出你显式装过的，干净
conda env create -f environment.yml
conda env update -f environment.yml --prune

# 清理
conda clean -a
```

> [!warning] 为什么用 `--from-history`
> `conda env export` 会把平台相关的 build string、以及后来 pip 装进去的包全塞进去，换台机器常常复现失败。`--from-history` 只留你手动声明过的顶层依赖，可移植性好得多。

### 4.2 `.condarc`：摘掉 defaults + 换国内源

```yaml
# ~/.condarc
channels:
  - conda-forge
  - nodefaults          # 关键：彻底排除 defaults，既提速又规避授权
show_channel_urls: true
```

需要走清华镜像时（社区常见写法）：

```yaml
channels:
  - conda-forge
  - nodefaults
custom_channels:
  conda-forge: https://mirrors.tuna.tsinghua.edu.cn/anaconda/cloud
show_channel_urls: true
```

```bash
conda config --show channels        # 验证 defaults 确实不在列表里
```

### 4.3 mamba 与 pixi

- **mamba**：C++ 重写的 conda 求解器，命令语法与 conda 基本一致，并行下载 + 快速求解；**Mambaforge 已废弃并合并进 Miniforge**，不要再去下旧的 Mambaforge 安装包。
- **pixi**：Rust 写的、面向项目的 conda 生态管理器，`pixi.toml` + `pixi.lock`，支持多平台/多环境（dev、prod feature）与 `pixi add --pypi <pkg>`。适合「必须有 CUDA 等原生库，但想要 uv 式项目体验」的新项目。

```bash
curl -fsSL https://pixi.sh/install.sh | bash
pixi init ds-project && cd ds-project
pixi add python=3.12 numpy pandas
pixi run python main.py           # 不用手动 activate
pixi global install ruff
```

> [!tip] 大白话
> conda 慢在「解方程」（依赖求解），mamba/pixi 换了个更快的求解器；conda 的另一个麻烦是「换个操作系统环境就不一样了」，pixi 的跨平台锁文件就是来解决这个的。

---

## 五、混用与迁移：最容易翻车的地方

> [!danger] 结论先行
> **不要在同一个环境里既让 conda 管又让 uv 管**。conda 管的是二进制 ABI，uv 只认 PyPI wheel，两者互不校验，冲突往往在 `import` 时才炸，而不是安装时报错。

### 5.1 三个真实的坑

| 坑 | 现象 | 根因 |
| --- | --- | --- |
| **CONDA_PREFIX 抢环境** | 激活了 conda 环境后跑 `uv sync`，包装进了 conda 环境而不是项目 `.venv/` | uv 会优先使用 `CONDA_PREFIX` 而不是当前目录的 `.venv/`（Real Python 中文版明确提到）。跑 `uv pip sync` 前先激活目标 venv 或 `unset CONDA_PREFIX` |
| **ABI 冲突** | `ImportError: libopenblas.so.0`、找不到 `pydantic_core`、numpy 崩 | conda 装的 MKL 版 numpy 与 uv 装的 OpenBLAS wheel 混在一起；uv 不校验 conda 的 channel 优先级与底层库兼容性（社区案例） |
| **两套锁互不知情** | 本地能跑、CI 炸 | `environment.yml` 锁底座、`uv.lock` 锁 Python 层，改了一边忘了另一边 |

### 5.2 如果业务确实需要混：分层锁定

不是「替代关系」，而是**两层各管一段**：

```yaml
# environment.yml —— 底座：只放系统级/原生依赖
name: rag-base
channels:
  - conda-forge
  - nodefaults
dependencies:
  - python=3.12
  - cudatoolkit=12.1
  - ffmpeg
```

```bash
# CI 顺序：先建底座，再装 Python 层
conda env create -f environment.yml
conda activate rag-base
uv pip sync requirements.txt      # 或 uv sync（注意 CONDA_PREFIX 指向要正确）
```

原则：
- `environment.yml` 只放原生/系统级依赖，导出用 `--from-history`，别把 PyPI 包也塞进去。
- `pyproject.toml` + `uv.lock` 管 Python 层，照常提交 Git。
- 划一条硬边界：**原生库走 conda，纯 Python 包走 uv**，同一件事不要两边都做。

### 5.3 三条迁移路径

| 从 | 到 | 步骤 |
| --- | --- | --- |
| `requirements.txt` | uv 项目 | `uv init`（已有项目别覆盖）→ `uv add -r requirements.txt` → 校验 `uv tree` → 提交 `uv.lock` → 删旧 txt |
| `requirements.txt` | uv 的 pip 接口（最小改动） | `uv venv` → `uv pip compile requirements.in --universal -o requirements.txt` → `uv pip sync requirements.txt`；**不改项目结构**，适合遗留流水线先吃性能红利 |
| poetry / pipenv | uv | 读现有 `pyproject.toml` → `uv lock` 生成 `uv.lock` → `uv sync` → 确认 CI 换成 `uv sync --locked` → 再移除 `poetry.lock` |
| conda | uv | **先判断有没有 L2 原生依赖**：有 → 别硬迁，留 Miniforge 或换 pixi；没有 → 新建 uv 项目，把 `environment.yml` 里的 Python 包逐个 `uv add`，Python 版本用 `uv python pin` |

> [!tip] 大白话
> 迁移别一步到位：先让 uv 用 `uv pip` 接口跑老的 requirements 流程（几乎零改动），跑顺了再把项目结构升级到 `pyproject.toml + uv.lock`。

---

## 六、锁文件与标准速查

| 文件 | 谁生成 | 锁的是什么 | 跨平台 | 备注 |
| --- | --- | --- | --- | --- |
| `requirements.txt` | `pip freeze` / `uv pip compile` | 顶层或全量版本 | 弱 | 可加 `--generate-hashes` 提安全 |
| `uv.lock` | `uv lock` | 精确版本 + 制品 + 多平台解析 | **是** | uv 原生，提交 Git |
| `pylock.toml` | PEP 751 标准 | 工具无关的可复现安装清单 | 是 | 命名 `pylock.toml` 或 `pylock.<name>.toml` |
| `environment.yml` | `conda env export` | 含 Python + 原生包 + build string | 弱 | 用 `--from-history` 才干净 |
| `pixi.lock` | `pixi install` | conda + PyPI 混合、多平台 | **是** | conda 生态里的现代答案 |

> [!note] PEP 751 当前状态（别写成「已全面可用」）
> `pylock.toml` 是 Python 官方的可复现安装清单标准。截至整理时，**uv 对它的支持仍是实验性的**：可用 `uv pip sync pylock.toml --preview-features pylock` 从锁文件安装，但**不会更新你的 `pyproject.toml`，也不接入 uv 的项目管理模型**——适合「复现环境」，不适合「维护环境」。uv 自己的跨平台 `uv.lock` 仍是主力。

---

## 七、落到你自己的项目

### 7.1 PyCharm 指向 uv 环境

`Settings → Project → Python Interpreter → Add Interpreter → Add Local Interpreter → Existing`，路径选 `<项目>/.venv/bin/python`。之后 PyCharm 的 Run/Debug 与 `uv run` 用的是同一个解释器，不会出现「终端能跑、IDE 报红」。

### 7.2 FastAPI / RAG 服务

```bash
uv init --no-package rag-api --python 3.12
cd rag-api
uv add fastapi uvicorn sqlalchemy pymilvus dashscope
uv add --dev pytest ruff
uv run uvicorn main:app --reload
```

关联笔记：[[01-技术栈与工程结构]]、[[06-服务化部署 FastAPI 与 LangServe]]、[[企业向量数据库落地架构与 FastAPI 接入]]、[[17-专题-pyproject.toml 全景]]。

### 7.3 LangChain 学习项目：单文件试代码

学习/试验性质的脚本别急着建项目，用 PEP 723 内联依赖最省事（见 3.4），一个 `.py` 文件自带环境，换机器 `uv run` 就能跑。真要沉淀成工程时再 `uv init` 升级。

### 7.4 本机网络提醒

本机用 Clash Verge（HTTP 代理端口 **7897**）。`uv` 与 `conda` 都走标准 `HTTPS_PROXY` / `HTTP_PROXY`；**国内镜像和代理二选一**，同时叠加可能互相干扰。装 `uv python install` 时解释器包从 GitHub Releases 拉，这一步最容易卡，必要时配 `UV_PYTHON_INSTALL_MIRROR`。

---

## 八、踩坑速查表

| 症状 | 大概率根因 | 处理 |
| --- | --- | --- |
| `uv sync` 装进了 conda 环境 | `CONDA_PREFIX` 优先于 `.venv/` | `unset CONDA_PREFIX` 或显式 `uv venv --python <conda-python>` |
| `ImportError: libopenblas.so.0` / `pydantic_core` 找不到 | conda MKL 与 PyPI wheel ABI 冲突 | 二选一，不要混装；重建干净环境 |
| 终端能跑、PyCharm 报红 | IDE 解释器指向系统 Python | 指向项目 `.venv/bin/python` |
| CI 装出和本地不同的版本 | 用了普通 `uv sync`，锁被悄悄更新 | CI 改 `uv sync --locked` 或 `--frozen` |
| `environment.yml` 换机器复现失败 | 导出时带了 build string / pip 包 | 用 `conda env export --from-history` |
| `uv python pin 3.13` 后行为怪异 | pin 超出 `requires-python` 范围 | 先改 `requires-python` 再 pin |
| 冷启动还是慢 | 卡在下载不是解析 | 配 `UV_DEFAULT_INDEX` / 代理 / `UV_PYTHON_INSTALL_MIRROR` |
| 公司要求合规自查 | `.condarc` 里还留着 `defaults` | 换 Miniforge 或加 `nodefaults` |

---

## 九、决策卡与行动清单

> [!tldr] 三条决策
> 1. **纯 Python 依赖 → uv**：`pyproject.toml` + `uv.lock` 提交 Git，`.venv/` 不提交。
> 2. **需要 CUDA/MKL/GDAL 等原生库 → conda 生态**：新项目 pixi，存量 Miniforge + conda-forge + `nodefaults`。
> 3. **别混装**；非混不可就分层锁：`environment.yml` 锁底座，`uv.lock` 锁 Python 层。

| 优先级 | 动作 | 完成判定 |
| --- | --- | --- |
| P0 | 装 uv，配好国内镜像或代理，`uv --version` 通过 | `uv python install 3.12` 能拉下解释器 |
| P0 | 拿一个现有项目试 `uv init` / `uv add -r requirements.txt` / `uv run` | 终端与 PyCharm 指向同一 `.venv` |
| P1 | 提交 `pyproject.toml` + `uv.lock`，CI 改 `uv sync --locked` | 故意改依赖不重锁，CI 能当场失败 |
| P1 | 检查 `~/.condarc` 是否还有 `defaults` | 只剩 `conda-forge` + `nodefaults` |
| P2 | 评估存量 conda 环境里是否真有 L2 原生依赖 | 有 → 留 conda/转 pixi；无 → 迁 uv |

---

## 参考来源

**官方**
- Astral uv 文档（总览 / 功能 / 项目指南 / CLI 参考）：https://docs.astral.sh/uv/
- uv 中文文档（功能与项目指南）：https://docs.astral.org.cn/uv/
- PEP 751（pylock.toml 规范）：https://peps.python.org/pep-0751/
- Anaconda 服务条款与许可说明（经 DataCamp 中文整理）：https://www.datacamp.com/zh/blog/navigating-anaconda-licensing
- conda-forge / Miniforge 项目仓库：https://github.com/conda-forge/miniforge

**社区实践（非官方结论，按需核对）**
- uv / conda / pyenv 2026 对比与国内镜像变量：https://www.heyuan110.com/zh/posts/python/2026-07-27-uv-vs-conda-vs-pyenv
- PEP 751 与 uv 的实验性支持、CONDA_PREFIX 行为：https://realpython.com.cn/python-lock-file-pylock-toml
- conda 环境里 uv 的 ABI 冲突案例：https://ask.csdn.net/questions/10157743
- uv 与 conda 分层锁定工作流：https://www.php.cn/faq/3317165.html
- pixi / uv 国内镜像配置：https://mp.weixin.qq.com/s?__biz=MzAxMzIxMjM3Ng==&mid=2247486115&idx=1&sn=4d3b62c44c5d6b08366a2d1bab6e14a2
