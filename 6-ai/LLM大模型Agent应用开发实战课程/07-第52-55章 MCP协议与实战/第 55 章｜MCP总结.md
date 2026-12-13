[stage8_mcp_enterprise_agent.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605911115-a338aa85-c044-4f0c-9a4f-37c48547f772.zip)

包含第 52～55 章完整可运行代码：

```plain
第 52 章｜MCP 到底解决什么问题
第 53 章｜MCP Server 开发
第 54 章｜Agent + MCP
第 55 章｜项目五：企业 MCP Agent
```

我已经本地跑过：

```plain
python -m compileall app scripts
python scripts/test_stage8_all.py
```

也测试过 FastAPI 接口可以正常启动和调用。

下载后运行：

```plain
cd stage8_mcp_enterprise_agent
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_stage8_all.py
```

单独看第 55 章项目效果：

```plain
python scripts/test_mcp55_07_full_flow.py
```

启动接口：

```plain
uvicorn app.main:app --reload
```

打开：

```plain
http://127.0.0.1:8000/docs
```

这个包默认不依赖真实 LLM API Key，也不强依赖真实 MCP Server 进程，使用本地教学版 MCP Gateway 和 Mock 企业系统， 下载后直接跑效果。
