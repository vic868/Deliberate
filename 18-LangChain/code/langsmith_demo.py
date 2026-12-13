#!/usr/bin/env python3
"""LangSmith 接入可运行示例（对齐 LangChain 1.0 / 当前 langsmith SDK）。

一条最短路径：
    python3 langsmith_demo.py init          # 生成 .env 模板，填入 LANGSMITH_API_KEY
    python3 langsmith_demo.py check --ping # 自检 + 验证 LangSmith 连通
    python3 langsmith_demo.py chain        # LCEL 链 invoke / stream 零侵入上报
    python3 langsmith_demo.py verify       # 用 Client 把刚上报的 run 查回来

子命令：
    init       生成 .env 模板（已存在则不覆盖）
    check      打印版本、环境变量掩码、代理状态；--ping 时联网验证 LangSmith
    chain      LCEL 链：零侵入 tracing + RunnableConfig 定制 + wait_for_all_tracers
    traceable  @traceable / tracing_context / get_current_run_tree 与嵌套 run
    openai     wrap_openai 包装原生 OpenAI SDK（含 --stream 流式）
    verify     Client.list_runs 按项目查回最近 trace，确认真的上报成功

设计要点：第三方包一律在函数内部延迟导入，保证 .env 里设置的
LANGSMITH_TRACING / LANGSMITH_API_KEY 在 langchain_core、langsmith 被 import 之前生效。

依赖：
    pip install -U langsmith langchain-openai langchain-core openai
"""

from __future__ import annotations

import argparse
import importlib.metadata as md
import os
import sys
import uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
ENV_FILE = HERE / ".env"

DEFAULT_ENDPOINT = "https://api.smith.langchain.com"
DEFAULT_LLM_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1"
DEFAULT_LLM_MODEL = "qwen-plus"
WEB_UI = "https://smith.langchain.com"

ENV_TEMPLATE = """\
# ---- LangSmith（上报 trace 用；key 从 https://smith.langchain.com -> Settings -> API Keys 拿）----
LANGSMITH_TRACING=true
LANGSMITH_API_KEY=lsv2_paste_your_key_here
LANGSMITH_ENDPOINT=https://api.smith.langchain.com
LANGSMITH_PROJECT=langchain-v1-demo
# 组织级 key 关联多个 workspace 时才需要：
# LANGSMITH_WORKSPACE_ID=

# ---- 新版 agent addressing（可选，与 LANGSMITH_PROJECT 二选一）----
# LANGSMITH_AGENT_ID=
# LANGSMITH_AGENT_ENVIRONMENT=local

# ---- LLM 端点：ChatOpenAI 走 OpenAI 兼容协议 ----
LLM_API_KEY=sk-paste_your_dashscope_or_deepseek_key
LLM_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
LLM_MODEL=qwen-plus
# 换成 DeepSeek 官方端点：LLM_BASE_URL=https://api.deepseek.com/v1  LLM_MODEL=deepseek-chat

# ---- 国内网络：LangSmith 上报走 api.smith.langchain.com，必要时开代理 ----
# 本机 Clash Verge 端口为 7897；requests / httpx 都会自动读取该变量。
# HTTPS_PROXY=http://127.0.0.1:7897
# HTTP_PROXY=http://127.0.0.1:7897
# 若不想让国内 LLM 端点也走代理：
# NO_PROXY=dashscope.aliyuncs.com,api.deepseek.com,localhost,127.0.0.1

# 脚本进程短命、担心 trace 没发完时打开（也可在代码里 wait_for_all_tracers()）：
# LANGCHAIN_CALLBACKS_BACKGROUND=false
"""


# --------------------------------------------------------------------------- #
# 基础设施
# --------------------------------------------------------------------------- #
def load_dotenv() -> None:
    """标准库版 .env 加载：只补不覆盖，支持 # 注释与 export 前缀."""
    if not ENV_FILE.exists():
        return
    for raw in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].strip()
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        key, value = key.strip(), value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def mask(value: str | None) -> str:
    if not value:
        return "(未设置)"
    if len(value) <= 10:
        return value[:2] + "***"
    return f"{value[:6]}...{value[-4:]}  (len={len(value)})"


def rule(title: str) -> None:
    print()
    print("=" * 74)
    print(title)
    print("=" * 74)


def versions() -> None:
    print("[已安装版本]")
    for dist in ("langsmith", "langchain", "langchain-core", "langchain-openai", "openai"):
        try:
            print(f"  {dist:<20}{md.version(dist)}")
        except md.PackageNotFoundError:
            print(f"  {dist:<20}未安装  -> pip install -U {dist}")


def tracing_ready(exit_on_missing: bool = True) -> bool:
    """避免「跑完了但 LangSmith 里什么都没有」这种最难排查的情况."""
    tracing = os.getenv("LANGSMITH_TRACING", "").lower() in ("true", "1", "yes")
    key = os.getenv("LANGSMITH_API_KEY", "")
    ok = True
    if not tracing:
        print("  [X] LANGSMITH_TRACING 未置为 true -> export LANGSMITH_TRACING=true", file=sys.stderr)
        ok = False
    if not key or "paste_your" in key:
        print("  [X] LANGSMITH_API_KEY 未配置 -> 编辑 .env 填入真实 key", file=sys.stderr)
        ok = False
    if not ok and exit_on_missing:
        print("\n先执行: python3 langsmith_demo.py init  然后填 key、跑 check --ping", file=sys.stderr)
        sys.exit(2)
    return ok


def project_name() -> str:
    return os.getenv("LANGSMITH_PROJECT") or "default"


def llm_kwargs() -> dict:
    key = os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY") or ""
    if not key or "paste_your" in key:
        print("  [X] LLM_API_KEY 未配置 -> 编辑 .env 填入兼容端点的 key", file=sys.stderr)
        sys.exit(2)
    return {
        "model": os.getenv("LLM_MODEL", DEFAULT_LLM_MODEL),
        "api_key": key,
        "base_url": os.getenv("LLM_BASE_URL") or os.getenv("OPENAI_BASE_URL") or DEFAULT_LLM_BASE_URL,
        "temperature": 0,
    }


def flush_traces() -> None:
    """LangChain Python 默认后台线程上报，短命脚本需显式等待."""
    try:
        from langchain_core.tracers.langchain import wait_for_all_tracers
        wait_for_all_tracers()
        print("  wait_for_all_tracers() 已等待后台上报完成")
    except ImportError:
        pass


def run_url(client, run) -> str:
    fn = getattr(client, "get_run_url", None)
    if callable(fn):
        try:
            return fn(run)
        except Exception:  # noqa: BLE001 - 不同 SDK 版本签名可能不同
            pass
    return WEB_UI


# --------------------------------------------------------------------------- #
# 子命令
# --------------------------------------------------------------------------- #
def cmd_init() -> None:
    rule("0. 生成 .env 模板")
    if ENV_FILE.exists():
        print(f"已存在，不覆盖: {ENV_FILE}")
        print("如需重置请先手动删除该文件。")
        return
    ENV_FILE.write_text(ENV_TEMPLATE, encoding="utf-8")
    print(f"已生成: {ENV_FILE}")
    print("下一步：把 LANGSMITH_API_KEY 和 LLM_API_KEY 换成真实值，")
    print("       然后 python3 langsmith_demo.py check --ping")
    print("提示：把 .env 加进 .gitignore，不要把 key 写进源码或笔记。")


def cmd_check(ping: bool) -> None:
    rule("1. 环境自检")
    print(f"python     : {sys.version.split()[0]}")
    print(f"executable : {sys.executable}")
    print(f".env       : {ENV_FILE if ENV_FILE.exists() else '(不存在，先跑 init)'}")
    print()
    versions()
    print()
    print("[LangSmith 配置]")
    print(f"  LANGSMITH_TRACING     = {os.getenv('LANGSMITH_TRACING', '(未设置)')}")
    print(f"  LANGSMITH_API_KEY     = {mask(os.getenv('LANGSMITH_API_KEY'))}")
    print(f"  LANGSMITH_ENDPOINT    = {os.getenv('LANGSMITH_ENDPOINT') or DEFAULT_ENDPOINT}")
    print(f"  LANGSMITH_PROJECT     = {project_name()}")
    print(f"  LANGSMITH_WORKSPACE_ID= {mask(os.getenv('LANGSMITH_WORKSPACE_ID'))}")
    print()
    print("[LLM 端点]")
    print(f"  LLM_BASE_URL = {os.getenv('LLM_BASE_URL') or DEFAULT_LLM_BASE_URL}")
    print(f"  LLM_MODEL    = {os.getenv('LLM_MODEL') or DEFAULT_LLM_MODEL}")
    print(f"  LLM_API_KEY  = {mask(os.getenv('LLM_API_KEY'))}")
    print()
    print("[网络 / 代理]")
    print(f"  HTTPS_PROXY  = {os.getenv('HTTPS_PROXY') or os.getenv('https_proxy') or '(未设置)'}")
    print(f"  NO_PROXY     = {os.getenv('NO_PROXY') or '(未设置)'}")
    print("  说明: langsmith 内部用 requests.Session（trust_env 默认 True），")
    print("        v2 端点用 httpx 且会继承 session 的 trust_env / proxies，")
    print("        因此设置 HTTPS_PROXY 即可让上报走代理；国内直连失败时打开 .env 里的代理行。")
    print()
    tracing_ready(exit_on_missing=False)
    if not ping:
        print("（未联网验证；加 --ping 会真的请求一次 LangSmith API）")
        return

    rule("2. 联网验证: Client.list_runs")
    try:
        from langsmith import Client
        client = Client()
        print(f"  api_url  : {client.api_url}")
        first = next(iter(client.list_runs(project_name=project_name(), limit=1)), None)
        print("  [OK] API key / endpoint / 网络均可用")
        print(f"  项目 {project_name()!r} 最近一条 run: "
              f"{getattr(first, 'name', None) if first else '(项目暂无 run)'}")
    except Exception as exc:  # noqa: BLE001 - 自检要把真实原因完整暴露
        print(f"  [X] 连通失败: {type(exc).__name__}: {exc}")
        print("  排查顺序: key 是否有效 -> LANGSMITH_ENDPOINT 区域是否匹配")
        print("           -> 是否需 HTTPS_PROXY -> 多 workspace 时补 LANGSMITH_WORKSPACE_ID")
        sys.exit(1)


def build_chain():
    from langchain_core.output_parsers import StrOutputParser
    from langchain_core.prompts import ChatPromptTemplate
    from langchain_openai import ChatOpenAI

    params = llm_kwargs()
    model = ChatOpenAI(
        **params,
        # ls_model_name / ls_provider 用于 LangSmith 里覆盖展示名与成本归属
        metadata={"ls_model_name": params["model"], "ls_provider": "dashscope-compatible"},
    )
    prompt = ChatPromptTemplate.from_messages([
        ("system", "你是简洁的技术助手，只回答与问题直接相关的内容。"),
        ("user", "用一句话解释：{question}"),
    ])
    return prompt | model | StrOutputParser(), model


def cmd_chain() -> None:
    rule("3. LCEL 链：零侵入 tracing（invoke + stream）")
    tracing_ready()
    chain, model = build_chain()
    base = getattr(model, "openai_api_base", None) or os.getenv("LLM_BASE_URL") or DEFAULT_LLM_BASE_URL
    print(f"  model    : {getattr(model, 'model_name', '?')}  @ {base}")
    print(f"  project  : {project_name()}")
    print("  注意: 全程没有 import langsmith，也没有传 callbacks；")
    print("        LangChain 的 Runnable 从环境变量里自动挂 LangChainTracer。")

    try:
        from langchain_core.utils.uuid import uuid7
        rid = uuid7()
    except ImportError:
        rid = uuid.uuid4()

    cfg = {
        "run_name": "demo-lcel-invoke",
        "tags": ["demo", "lcel", "non-stream"],
        "metadata": {"scene": "source-code-study", "entry": "invoke"},
        "run_id": rid,
    }
    print("\n[非流式 invoke]")
    print(chain.invoke({"question": "Runnable 的 invoke 和 stream 有什么区别"}, config=cfg))
    print(f"  run_id / trace_id = {rid}（根 run 的 run_id 即 trace_id）")

    print("\n[流式 stream]")
    pieces = []
    for chunk in chain.stream(
        {"question": "为什么流式要处理 chunk 合并"},
        config={"run_name": "demo-lcel-stream", "tags": ["demo", "lcel", "stream"],
                "metadata": {"scene": "source-code-study", "entry": "stream"}},
    ):
        pieces.append(chunk)
        print(chunk, end="", flush=True)
    print(f"\n  共 {len(pieces)} 个 str chunk")
    flush_traces()
    print(f"\n去 {WEB_UI} 打开项目 {project_name()!r}，应能看到两条 trace，")
    print("每条内部嵌套 ChatPromptTemplate / ChatOpenAI / StrOutputParser 三个子 run。")


def cmd_traceable() -> None:
    rule("4. @traceable + tracing_context + 嵌套 run")
    tracing_ready()
    import langsmith as ls
    from langsmith import get_current_run_tree, traceable

    @traceable(name="demo-tool-lookup", run_type="tool", tags=["demo", "tool"])
    def lookup(keyword: str) -> dict:
        """普通 Python 函数也能变成 trace 里的一个 run."""
        return {"keyword": keyword, "hit": "Runnable 是 LangChain 的统一执行协议"}

    chain, _ = build_chain()

    @traceable(name="demo-pipeline", run_type="chain", tags=["demo"],
               metadata={"scene": "source-code-study"})
    def pipeline(question: str) -> str:
        rt = get_current_run_tree()
        if rt is not None:
            print(f"  当前 run_tree.id       = {getattr(rt, 'id', '?')}")
            print(f"  当前 run_tree.trace_id = {getattr(rt, 'trace_id', '?')}")
        info = lookup(question)
        # LangChain 对象在 traceable 函数内被调用时，自动成为它的子 run
        return chain.invoke({"question": info["keyword"]})

    print("[开启] with ls.tracing_context(enabled=True)")
    with ls.tracing_context(enabled=True, project_name=project_name(), tags=["context-tag"]):
        print("  结果:", pipeline("Runnable"))

    print("\n[关闭] with ls.tracing_context(enabled=False) -> 这次不上报")
    with ls.tracing_context(enabled=False):
        print("  结果:", pipeline("Runnable（本次不追踪）")[:40], "...")

    flush_traces()
    print("\nUI 里可见层级: demo-pipeline > (demo-tool-lookup, RunnableSequence > ChatOpenAI ...)")
    print("enabled=False 的第二次调用不会出现在 LangSmith。")


def cmd_openai(stream: bool) -> None:
    rule("5. wrap_openai：原生 OpenAI SDK 也纳入同一条 trace")
    tracing_ready()
    from langsmith import traceable
    from langsmith.wrappers import wrap_openai
    from openai import OpenAI

    params = llm_kwargs()
    client = wrap_openai(OpenAI(api_key=params["api_key"], base_url=params["base_url"]))

    @traceable(name="demo-wrap-openai", run_type="chain", tags=["demo", "wrap-openai"])
    def ask(question: str) -> str:
        resp = client.chat.completions.create(
            model=params["model"],
            messages=[{"role": "user", "content": f"一句话解释：{question}"}],
            stream=stream,
        )
        if not stream:
            return resp.choices[0].message.content or ""
        parts = []
        for chunk in resp:
            delta = chunk.choices[0].delta.content if chunk.choices else None
            if delta:
                parts.append(delta)
                print(delta, end="", flush=True)
        print()
        return "".join(parts)

    print(f"  stream = {stream}，包装后的 client: {type(client).__name__}")
    print("  输出:", ask("什么是 SSE") if not stream else "(见上方流式输出)")
    flush_traces()
    print("\nwrap_openai 会把 chat.completions.create 记成一个 llm run，")
    print("嵌套在 traceable 函数产生的 run 之下，无需手写 callback。")


def cmd_verify(limit: int) -> None:
    rule("6. 反查：Client.list_runs 确认 trace 已落库")
    tracing_ready()
    from langsmith import Client

    client = Client()
    print(f"  api_url = {client.api_url}   project = {project_name()!r}")
    print(f"  查询 execution_order=1（根 run），最多 {limit} 条\n")
    rows = list(client.list_runs(project_name=project_name(), execution_order=1, limit=limit))
    if not rows:
        print("  暂无 run。若刚跑完 chain，请确认: 1) wait_for_all_tracers 已调用")
        print("  2) 上报是否走代理  3) LANGSMITH_PROJECT 与 UI 里选的项目是否一致")
        return
    print(f"  {'name':<28}{'run_type':<12}{'status/err':<12}url")
    print("  " + "-" * 70)
    for run in rows:
        err = "error" if getattr(run, "error", None) else "ok"
        print(f"  {str(getattr(run, 'name', '?'))[:27]:<28}"
              f"{str(getattr(run, 'run_type', '?'))[:11]:<12}{err:<12}{run_url(client, run)}")
    print(f"\n  共 {len(rows)} 条；点击 url 可直接跳到对应 trace。")


# --------------------------------------------------------------------------- #
def main() -> None:
    load_dotenv()  # 必须在任何 langchain / langsmith import 之前
    parser = argparse.ArgumentParser(description="LangSmith 接入可运行示例")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("init", help="生成 .env 模板").set_defaults(func=lambda a: cmd_init())

    p = sub.add_parser("check", help="环境自检")
    p.add_argument("--ping", action="store_true", help="联网请求一次 LangSmith API")
    p.set_defaults(func=lambda a: cmd_check(a.ping))

    sub.add_parser("chain", help="LCEL invoke / stream 零侵入 tracing").set_defaults(
        func=lambda a: cmd_chain())
    sub.add_parser("traceable", help="@traceable 与 tracing_context").set_defaults(
        func=lambda a: cmd_traceable())

    p = sub.add_parser("openai", help="wrap_openai 原生 SDK")
    p.add_argument("--stream", action="store_true", help="改用流式响应")
    p.set_defaults(func=lambda a: cmd_openai(a.stream))

    p = sub.add_parser("verify", help="反查已上报的 run")
    p.add_argument("--limit", type=int, default=10)
    p.set_defaults(func=lambda a: cmd_verify(a.limit))

    args = parser.parse_args()
    try:
        args.func(args)
    except KeyboardInterrupt:
        print("\n已中断")
    except Exception as exc:  # noqa: BLE001 - 示例脚本需要把真实堆栈暴露出来便于排查
        print(f"\n[{type(exc).__name__}] {exc}", file=sys.stderr)
        print("排查: python3 langsmith_demo.py check --ping", file=sys.stderr)
        raise


if __name__ == "__main__":
    main()
