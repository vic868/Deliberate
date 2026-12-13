[stage10_enterprise_ai_agent_ops.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605898069-3f5c6df9-6791-4963-84b5-ee4f7bfa848d.zip)

代码包包含第十阶段对应内容：

```markdown
第 60 章｜企业级 AI Agent 整体架构
第 61 章｜AI 应用权限体系
第 62 章｜AI 应用限流与成本控制
第 63 章｜AI Agent 安全
第 64 章｜AI 可观测性
第 65 章｜AI 应用性能优化
第 66 章｜Docker 化部署
第 67 章｜CI/CD 与生产部署
```

运行方式：

```bash
cd stage10_enterprise_ai_agent_ops
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_stage10_all.py
uvicorn app.main:app --reload
```

打开：

```plain
http://127.0.0.1:8000/docs
```

Docker 运行：

```plain
cp .env.example .env
docker compose up -d --build
```

打开：

```plain
http://127.0.0.1:8000/docs
http://127.0.0.1:8080/docs
```
