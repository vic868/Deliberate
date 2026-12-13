[stage9_multi_agent.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605907050-1842d02c-df03-44a5-9760-5b873176b245.zip)

包含第 56～59 章完整可运行代码：

```plain
第 56 章｜Multi-Agent 为什么出现
第 57 章｜Supervisor Agent
第 58 章｜Multi-Agent 协作模式
第 59 章｜项目六：AI 数据分析 Multi-Agent
```

我已经本地跑过：

```plain
python -m compileall app scripts
python scripts/test_stage9_all.py
python scripts/test_multi59_06_full_flow.py
```

下载后运行：

```plain
cd stage9_multi_agent
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_stage9_all.py
```

单独看第 59 章项目效果：

```plain
python scripts/test_multi59_06_full_flow.py
```

启动接口：

```plain
uvicorn app.main:app --reload
```

打开：

```plain
http://127.0.0.1:8000/docs
```

这个包默认不依赖真实 LLM API Key，也不依赖数据库，下载后可以直接运行看 Multi-Agent、Supervisor、协作模式和 AI 数据分析项目效果。
