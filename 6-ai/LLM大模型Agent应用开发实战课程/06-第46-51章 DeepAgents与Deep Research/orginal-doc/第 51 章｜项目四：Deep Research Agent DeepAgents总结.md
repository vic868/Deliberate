[chapter51_deep_research_agent.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605914796-b2ec33d0-9e47-4d7b-881e-6a8d879217bf.zip)

单独包含第 51 章项目四，下载后可以直接运行看完整研究报告生成效果。



[stage7_deepagents_code.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605914941-00b68039-c93d-4a30-9358-f435deba633a.zip)包含第 46～51 章代码：DeepAgents Intro、核心架构、Planning、Sub-Agent、Context 管理、Deep Research Agent 项目。





已经本地跑过核心脚本和编译检查，两个包都能正常运行。

运行方式：

```bash
cd stage7_deepagents_code
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_deep51_deep_research.py
```

第七阶段完整测试：

```bash
python scripts/test_stage7_all.py
```

启动接口：

```bash
uvicorn app.main:app --reload
```

然后打开：

```plain
http://127.0.0.1:8000/docs
```

第 51 章单独包运行：

```bash
cd chapter51_deep_research_agent
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_deep51_deep_research.py
```

这个版本默认不依赖真实 LLM API Key，搜索、企业知识库、Sub-Agent、Context 管理都是本地教学版模拟实现，方便下载后直接跑效果。
