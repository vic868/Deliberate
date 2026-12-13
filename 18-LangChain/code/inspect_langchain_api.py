#!/usr/bin/env python3
"""LangChain 源码自查工具.

把「文档/笔记上的 API」对齐到「本机实际安装的源码」：
    env     列出已安装包版本与源码路径
    class   查看某个类的 MRO、方法签名、源码位置
    source  打印某个方法/类的真实源码（带行号）
    exports 列出某个模块的公开导出（__all__）
    tree    列出某个基类的子类树
    chain   定位 ChatOpenAI 关键方法分别定义在 MRO 的哪一层

依赖: 仅标准库 + 本机已安装的 langchain 系列包。

用法示例:
    python3 inspect_langchain_api.py env
    python3 inspect_langchain_api.py chain
    python3 inspect_langchain_api.py class langchain_openai.ChatOpenAI
    python3 inspect_langchain_api.py source langchain_openai.chat_models.base.BaseChatOpenAI._generate
    python3 inspect_langchain_api.py exports langchain_core.runnables
    python3 inspect_langchain_api.py tree langchain_core.runnables.base.Runnable --depth 2
"""

from __future__ import annotations

import argparse
import importlib
import importlib.metadata as metadata
import inspect
import sys
from pathlib import Path

PACKAGES = (
    "langchain",
    "langchain-core",
    "langchain-openai",
    "langchain-community",
    "langchain-deepseek",
    "langchain-text-splitters",
    "langchain-tests",
    "langgraph",
    "langserve",
)

CHAIN_METHODS = (
    "invoke", "ainvoke", "stream", "astream", "batch", "transform",
    "generate", "generate_prompt", "_convert_input", "_generate_with_cache",
    "_should_stream", "_generate", "_stream", "_agenerate", "_astream",
    "_get_request_payload", "_create_chat_result", "bind_tools",
    "with_structured_output",
)


def resolve(dotted: str):
    """解析 'pkg.mod.Class.method' 这类路径，返回 (模块名, 对象)."""
    parts = dotted.split(".")
    for i in range(len(parts), 0, -1):
        mod_name = ".".join(parts[:i])
        try:
            obj = importlib.import_module(mod_name)
        except ModuleNotFoundError:
            continue
        except Exception as exc:  # noqa: BLE001 - 导入第三方包时可能有各种副作用
            print(f"[跳过] 导入 {mod_name} 出错: {exc}", file=sys.stderr)
            continue
        for attr in parts[i:]:
            try:
                obj = getattr(obj, attr)
            except AttributeError as exc:
                raise RuntimeError(f"{mod_name} 中没有属性 {attr}") from exc
        return mod_name, obj
    raise RuntimeError(f"无法解析 {dotted}，请先确认对应包已安装")


def location(obj) -> str:
    """返回 file:line，定位不到时返回 '?'."""
    try:
        file = inspect.getsourcefile(obj)
        _, start = inspect.getsourcelines(obj)
    except (TypeError, OSError, ValueError):
        return "?"
    return f"{file}:{start}" if file else "?"


def rule(title: str) -> None:
    print()
    print("=" * 72)
    print(title)
    print("=" * 72)


def cmd_env() -> None:
    rule("0. 本机环境 = 唯一可信的源码版本")
    print(f"python     : {sys.version.split()[0]}")
    print(f"executable : {sys.executable}")
    print()
    print(f"{'包名':<28}{'版本':<14}源码目录")
    print("-" * 72)
    for dist in PACKAGES:
        try:
            version = metadata.version(dist)
        except metadata.PackageNotFoundError:
            continue
        import_name = dist.replace("-", "_")
        try:
            mod = importlib.import_module(import_name)
            path = str(Path(mod.__file__).parent) if mod.__file__ else "?"
        except Exception as exc:  # noqa: BLE001
            path = f"导入失败: {exc}"
        print(f"{dist:<28}{version:<14}{path}")
    print()
    print("提示: 用 PyCharm 把这个目录标记为 Sources Root，即可直接跳转/断点调试。")


def cmd_class(dotted: str) -> None:
    mod, obj = resolve(dotted)
    rule(f"1. 类结构: {dotted}  (来自 {mod})")
    if not isinstance(obj, type):
        print(f"不是类，实际类型: {type(obj)}")
        print(f"签名: {inspect.signature(obj)}")
        print(f"位置: {location(obj)}")
        return
    print("MRO (方法查找顺序，自上而下):")
    for cls in obj.__mro__:
        print(f"  {cls.__module__}.{cls.__qualname__:<38} {location(cls)}")
    abstract = sorted(getattr(obj, "__abstractmethods__", ()) or ())
    if abstract:
        print("\n必须实现的抽象方法:")
        for name in abstract:
            print(f"  {name}")
    print("\n本类自己定义的方法 (不含继承):")
    for name, member in sorted(vars(obj).items()):
        if name.startswith("__") and name.endswith("__"):
            continue
        if not (inspect.isfunction(member) or isinstance(member, (classmethod, staticmethod, property))):
            continue
        target = member.fget if isinstance(member, property) else (
            member.__func__ if isinstance(member, (classmethod, staticmethod)) else member
        )
        try:
            sig = str(inspect.signature(target))
        except (TypeError, ValueError):
            sig = "(...)"
        print(f"  {name:<30}{sig[:100]}")
    print("\n接口方法签名 (含继承，只看常用的):")
    for name in ("invoke", "ainvoke", "stream", "astream", "batch", "transform", "bind", "with_config"):
        if hasattr(obj, name):
            try:
                print(f"  {name:<30}{str(inspect.signature(getattr(obj, name)))[:100]}")
            except (TypeError, ValueError):
                pass


def cmd_source(dotted: str, max_lines: int) -> None:
    _, obj = resolve(dotted)
    rule(f"2. 源码: {dotted}  @ {location(obj)}")
    try:
        src = inspect.getsource(obj)
        _, start = inspect.getsourcelines(obj)
    except (TypeError, OSError) as exc:
        print(f"拿不到源码 (可能是 C 扩展或动态生成): {exc}")
        return
    lines = src.splitlines()
    for offset, text in enumerate(lines[:max_lines]):
        print(f"{start + offset:5}: {text}")
    if len(lines) > max_lines:
        print(f"... 还有 {len(lines) - max_lines} 行，用 --lines {len(lines)} 看全部")


def cmd_exports(pkg: str) -> None:
    mod = importlib.import_module(pkg)
    rule(f"3. 公开 API: {pkg}  @ {getattr(mod, '__file__', '?')}")
    names = getattr(mod, "__all__", None)
    if names is None:
        names = [n for n in dir(mod) if not n.startswith("_")]
        print("(该模块未定义 __all__，以下为 dir() 的非下划线名)")
    classes, funcs, others = [], [], []
    for name in sorted(names):
        try:
            obj = getattr(mod, name)
        except AttributeError:
            others.append(name)
            continue
        if inspect.isclass(obj):
            classes.append(name)
        elif inspect.isfunction(obj):
            funcs.append(name)
        else:
            others.append(name)
    for label, group in (("类", classes), ("函数", funcs), ("其他", others)):
        print(f"\n[{label}] {len(group)} 个")
        for name in group:
            try:
                print(f"  {name:<40}{location(getattr(mod, name))}")
            except AttributeError:
                print(f"  {name}")


def cmd_tree(dotted: str, depth: int) -> None:
    _, cls = resolve(dotted)
    rule(f"4. 子类树: {dotted} (深度 {depth})")
    if not isinstance(cls, type):
        print("不是类")
        return

    def walk(base, level):
        if level > depth:
            return
        for sub in base.__subclasses__():
            print(f"{'  ' * level}{sub.__module__}.{sub.__qualname__}")
            walk(sub, level + 1)

    walk(cls, 0)


def cmd_chain(dotted: str) -> None:
    try:
        _, cls = resolve(dotted)
    except RuntimeError as exc:
        print(exc)
        return
    rule(f"5. 调用链溯源: {dotted} 的关键方法定义在哪一层")
    print(f"{'方法':<28}{'定义类':<28}源码位置")
    print("-" * 72)
    for name in CHAIN_METHODS:
        for cls_in_mro in cls.__mro__:
            member = vars(cls_in_mro).get(name)
            if member is not None:
                print(f"{name:<28}{cls_in_mro.__name__:<28}{location(member)}")
                break
        else:
            print(f"{name:<28}{'(未找到)':<28}-")
    print()
    print("读法: 沿 MRO 自上而下 = 一次 invoke 从抽象接口走到厂商 HTTP 实现的层次顺序。")


def main() -> None:
    parser = argparse.ArgumentParser(description="LangChain 源码自查工具")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("env", help="列出已安装包版本与源码路径").set_defaults(func=lambda a: cmd_env())

    p = sub.add_parser("class", help="查看类的 MRO 与方法签名")
    p.add_argument("target", help="如 langchain_openai.ChatOpenAI")
    p.set_defaults(func=lambda a: cmd_class(a.target))

    p = sub.add_parser("source", help="打印方法/类源码（带行号）")
    p.add_argument("target", help="如 langchain_openai.chat_models.base.BaseChatOpenAI._generate")
    p.add_argument("--lines", type=int, default=120, help="最多打印多少行，默认 120")
    p.set_defaults(func=lambda a: cmd_source(a.target, a.lines))

    p = sub.add_parser("exports", help="列出模块公开导出")
    p.add_argument("package", help="如 langchain_core.runnables")
    p.set_defaults(func=lambda a: cmd_exports(a.package))

    p = sub.add_parser("tree", help="列出基类子类树")
    p.add_argument("target", help="如 langchain_core.runnables.base.Runnable")
    p.add_argument("--depth", type=int, default=2)
    p.set_defaults(func=lambda a: cmd_tree(a.target, a.depth))

    p = sub.add_parser("chain", help="定位 ChatOpenAI 关键方法在 MRO 哪一层")
    p.add_argument("--class", dest="target", default="langchain_openai.ChatOpenAI")
    p.set_defaults(func=lambda a: cmd_chain(a.target))

    args = parser.parse_args()
    try:
        args.func(args)
    except RuntimeError as exc:
        print(f"错误: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
