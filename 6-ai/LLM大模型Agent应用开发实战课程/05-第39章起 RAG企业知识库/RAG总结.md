[chapter45_enterprise_ai_kb.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605920397-ace9d03b-6453-4379-8b25-7914c7d1409c.zip)包含第 39～45 章相关代码：文档解析、Chunk、Embedding、Vector Store、高级 Retrieval、RAG Evaluation、企业 AI 知识库项目。

[stage6_rag_knowledge_base.zip](https://www.yuque.com/attachments/yuque/0/2026/zip/207857/1789605920606-e8d12474-8d10-40d4-9610-8574fc6d841a.zip)

这个包单独突出第 45 章项目三，但为了下载后能直接运行，里面也保留了第 40～44 章必要依赖模块。



我已经本地跑通过核心脚本：

```plain
python scripts/test_kb45_06_full_flow.py
```

下载后运行方式：

```markdown
cd stage6_rag_knowledge_base
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/test_kb45_06_full_flow.py
```

启动接口：

```plain
uvicorn app.main:app --reload
```

然后打开：

```plain
http://127.0.0.1:8000/docs
```
