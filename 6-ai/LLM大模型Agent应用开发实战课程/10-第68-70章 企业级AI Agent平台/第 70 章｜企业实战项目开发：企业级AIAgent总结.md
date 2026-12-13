[chapter68_platform_requirements.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605894986-10f288fe-15f9-4984-9ae1-76af7b6c56e2.zip)

[chapter69_platform_architecture_design.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605895080-16e236b9-3e21-45b2-8d49-8240fbd1a396.zip)

[chapter70_enterprise_ai_agent_platform.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605895187-4860b28e-02b3-4d35-98c6-2f4df1c6bfeb.zip)

运行方式都一样：

```bash
unzip chapter68_platform_requirements.zip
cd chapter68_platform_requirements
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_all.py
uvicorn app.main:app --reload
```

Docker 运行：

```plain
cp .env.example .env
docker compose up -d --build
```

打开：

```plain
http://127.0.0.1:8000/docs
```

第 70 章包里可以直接测试毕业项目主流程：

```plain
python scripts/test_project_all.py
```

里面会跑通：

```plain
初始化 Demo 数据
查看客服 Agent
执行 Chat
RAG 来源
Tool 调用
MCP 调用
Trace Tree
Cost 统计
```
