---
title: "第 40 章｜企业文档解析"
chapter: "40"
source: "第 40 章｜企业文档解析.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - rag
  - document-loader
  - 解析
---

# 第 40 章｜企业文档解析

> [!abstract] 本章重点
>
> - ==不管什么格式，先统一成一份解析结构== — TXT / Markdown / PDF / DOCX 进同一个 Schema，后面才不用分支判断。
> - ==Cleaner 清洗 + Parser 基类 + 各格式实现== — 清洗和解析分开，新增格式只加一个 Parser。
> - ==元数据比正文更容易被忽略== — 来源文件、页码、标题层级决定后面能不能追溯、能不能过滤。
> - ==解析失败要可降级、可记录== — 企业文档格式脏是常态，静默丢内容最危险。

> [!note] 大白话
>
> - **Document Loader**：把各种文件读成统一格式的翻译器，只管读，不管切。
> - **Schema**：先约定好「解析结果长什么样」的一份数据结构。

> [!info] 导航与来源
> - 原始讲义：[[第 40 章｜企业文档解析|打开原始讲义]]
> - [[第 39 章｜RAG 原理|上一章｜第 39 章]]
> - [[第 41 章｜Chunk 文档切分|下一章｜第 41 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#企业文档解析]]
- [[#二、本章学习目标]]
- [[#三、本章先说结论]]
- [[#四、为什么企业文档解析很难]]
- [[#五、企业文档解析的目标]]
- [[#六、为什么要统一解析结构]]
- [[#七、本章技术选型]]
- [[#八、本章项目结构]]
- [[#九、创建目录和文件]]
- [[#十、定义解析 Schema]]
- [[#十一、实现文本清洗 Cleaner]]
- [[#十二、实现 Parser 基类和 TXT Parser]]
- [[#十三、实现 Markdown Parser]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```text
第 39 章｜RAG 原理
```

==第 39 章重点是把 RAG 的整体链路讲清楚：==

```text
文档解析
 ↓
文本清洗
 ↓
Chunk 切分
 ↓
Embedding
 ↓
Vector Database
 ↓
Retriever
 ↓
Prompt
 ↓
LLM Answer
```

这一章开始进入第一步：

## 企业文档解析
也就是：

```text
把各种格式的企业文档，解析成统一的文本结构。
```

比如企业里常见这些资料：

```text
PDF 制度文档
Word 合同模板
Markdown 技术文档
HTML 帮助中心页面
TXT FAQ
Excel 表格
PPT 培训材料
扫描版 PDF
```

这一章先做最核心的几种：

```text
TXT
Markdown
HTML
Word DOCX
PDF
```

Excel、PPT、扫描件 OCR 后面可以作为扩展。

---

## 二、本章学习目标

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

学完这一章以后，学员需要掌握：

```text
1. 企业文档解析解决什么问题
2. 为什么 RAG 的第一步不是向量库，而是文档解析
3. ParsedDocument 应该如何设计
4. ParsedElement 应该如何设计
5. metadata 应该保存哪些信息
6. TXT 如何解析
7. Markdown 如何解析
8. HTML 如何解析
9. Word DOCX 如何解析
10. PDF 如何解析
11. PDF 解析为什么容易出问题
12. 扫描版 PDF 为什么需要 OCR
13. 表格解析为什么要单独处理
14. 文档清洗如何做
15. 文档解析状态如何设计
16. 文件上传接口如何设计
17. 文档解析 Service 如何封装
18. 解析结果如何进入后续 Chunk 流程
19. 面试中如何讲企业文档解析
```

---

## 三、本章先说结论
企业 RAG 里，文档解析非常重要。

一句话：

```text
文档解析质量，直接决定后面 RAG 的上限。
```

如果解析阶段已经错了：

```text
标题丢了
表格乱了
页码没了
段落顺序乱了
正文乱码
扫描件没识别出来
页眉页脚重复
```

后面就算你用最好的 Embedding、最贵的向量库、最强的大模型，也很难得到稳定答案。

==所以企业知识库不能只讲：==

```text
切 chunk
存向量
查相似度
```

必须先讲：

```text
文档怎么解析。
```

---

## 四、为什么企业文档解析很难
企业文档复杂主要体现在：

```text
1. 格式多：PDF、Word、HTML、Markdown、Excel、PPT
2. 结构多：标题、段落、表格、页眉、页脚、图片、注释
3. 质量参差：有的文档排版规范，有的很乱
4. PDF 特殊：PDF 看起来像文档，本质更像页面布局
5. 扫描件特殊：扫描 PDF 里面可能没有可提取文本
6. 表格特殊：表格里的语义依赖行列结构
7. 权限复杂：不同部门、租户、用户能看的文档不同
8. 版本复杂：同一制度可能有新版和旧版
```

---

### 【重点内容】
大家一定要理解一点。

RAG 不是技术上接个向量库就完了。

企业项目里真正麻烦的，经常是前面的文档处理。

比如你解析一个 PDF，用户肉眼看着很清楚，但程序提取出来可能是：

```text
字
段
顺
序
全
乱
了
```

再比如一个制度文档里有表格：

```text
级别 | 年假天数 | 适用条件
```

如果解析成普通文本后行列关系丢了，后面模型就可能理解错。

==所以这一章我们要把文档解析模块做成一个工程组件，而不是随便写几行读取文件。==

---

## 五、企业文档解析的目标
一个合格的解析模块，至少要输出这些东西：

```text
1. 文档正文
2. 文档标题
3. 文件类型
4. 来源路径
5. 页码
6. 段落顺序
7. 表格内容
8. 元数据 metadata
9. 解析状态
10. 错误信息
```

最终统一成：

```text
ParsedDocument
 ├── document_id
 ├── title
 ├── source_path
 ├── file_type
 ├── text
 ├── elements
 ├── metadata
 ├── status
 └── errors
```

---

## 六、为什么要统一解析结构
不同文件格式解析出来不一样。

TXT：

```text
只有纯文本。
```

Markdown：

```text
有标题、列表、代码块。
```

HTML：

```text
有标签、链接、页面结构。
```

Word：

```text
有段落、标题、表格。
```

PDF：

```text
有页码、坐标、布局。
```

如果每种格式都直接输出不同结构，后面的 Chunk 模块会非常难写。

所以要先统一成：

```text
ParsedDocument
ParsedElement
```

后面的 Chunk 只关心统一结构，不关心原始文件是什么格式。

---

## 七、本章技术选型
本章使用这些库：

```bash
uv add pymupdf python-docx beautifulsoup4 lxml
```

说明：

```text
pymupdf：
解析 PDF 文本和页码。

python-docx：
解析 Word DOCX 段落和表格。

beautifulsoup4 + lxml：
解析 HTML，提取正文文本。

标准库 pathlib / mimetypes：
识别文件路径和后缀。
```

PyMuPDF 官方基础文档展示了通过 `pymupdf.open()` 打开 PDF，并对每一页调用 `page.get_text()` 提取文本；如果页面是图片型内容，则需要 OCR 才能继续提取文本。

python-docx 文档强调 Word 表格并不总是规则矩阵，合并单元格、缺失单元格等情况会让表格解析比普通二维数组更复杂。

Beautiful Soup 的 `get_text()` 可以提取 HTML 标签中的文本内容，适合把网页正文转成纯文本。

---

## 八、本章项目结构
新增目录：

```text
ai-agent-course/
├── app/
│   ├── document_parsing/
│   │   ├── __init__.py
│   │   ├── schemas.py
│   │   ├── cleaner.py
│   │   ├── parsers.py
│   │   ├── parser_factory.py
│   │   ├── service.py
│   │   ├── demo_01_parse_txt.py
│   │   ├── demo_02_parse_markdown.py
│   │   ├── demo_03_parse_html.py
│   │   ├── demo_04_parse_docx.py
│   │   ├── demo_05_parse_pdf.py
│   │   └── demo_06_parse_directory.py
│   │
│   ├── api/
│   │   └── v1/
│   │       └── document_parsing.py
│   │
│   └── ...
│
├── data/
│   └── sample_docs/
│       ├── after_sales.txt
│       ├── employee_handbook.md
│       ├── help_center.html
│       ├── contract_template.docx
│       └── refund_policy.pdf
│
├── scripts/
│   ├── test_doc40_01_parse_txt.py
│   ├── test_doc40_02_parse_markdown.py
│   ├── test_doc40_03_parse_html.py
│   ├── test_doc40_04_parse_docx.py
│   ├── test_doc40_05_parse_pdf.py
│   └── test_doc40_06_parse_directory.py
│
└── README.md
```

---

## 九、创建目录和文件
执行：

```bash
mkdir -p app/document_parsing
mkdir -p data/sample_docs

touch app/document_parsing/__init__.py
touch app/document_parsing/schemas.py
touch app/document_parsing/cleaner.py
touch app/document_parsing/parsers.py
touch app/document_parsing/parser_factory.py
touch app/document_parsing/service.py
touch app/document_parsing/demo_01_parse_txt.py
touch app/document_parsing/demo_02_parse_markdown.py
touch app/document_parsing/demo_03_parse_html.py
touch app/document_parsing/demo_04_parse_docx.py
touch app/document_parsing/demo_05_parse_pdf.py
touch app/document_parsing/demo_06_parse_directory.py

touch app/api/v1/document_parsing.py

touch scripts/test_doc40_01_parse_txt.py
touch scripts/test_doc40_02_parse_markdown.py
touch scripts/test_doc40_03_parse_html.py
touch scripts/test_doc40_04_parse_docx.py
touch scripts/test_doc40_05_parse_pdf.py
touch scripts/test_doc40_06_parse_directory.py
```

Windows PowerShell：

```powershell
mkdir app\document_parsing
mkdir data\sample_docs

New-Item app\document_parsing\__init__.py
New-Item app\document_parsing\schemas.py
New-Item app\document_parsing\cleaner.py
New-Item app\document_parsing\parsers.py
New-Item app\document_parsing\parser_factory.py
New-Item app\document_parsing\service.py
New-Item app\document_parsing\demo_01_parse_txt.py
New-Item app\document_parsing\demo_02_parse_markdown.py
New-Item app\document_parsing\demo_03_parse_html.py
New-Item app\document_parsing\demo_04_parse_docx.py
New-Item app\document_parsing\demo_05_parse_pdf.py
New-Item app\document_parsing\demo_06_parse_directory.py
```

---

## 十、定义解析 Schema
打开：

```text
app/document_parsing/schemas.py
```

写入：

```python
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import Any, Literal


class ParsedElementType(str, Enum):
    TITLE = "title"
    PARAGRAPH = "paragraph"
    TABLE = "table"
    LIST = "list"
    CODE = "code"
    PAGE_TEXT = "page_text"
    UNKNOWN = "unknown"


class ParseStatus(str, Enum):
    SUCCESS = "success"
    PARTIAL_SUCCESS = "partial_success"
    FAILED = "failed"
    NEED_OCR = "need_ocr"
    UNSUPPORTED = "unsupported"


@dataclass
class ParsedElement:
    element_id: str
    type: ParsedElementType
    content: str
    page_number: int | None = None
    order_index: int = 0
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class ParsedDocument:
    document_id: str
    title: str
    source_path: str
    file_name: str
    file_type: str
    text: str
    elements: list[ParsedElement]
    status: ParseStatus
    metadata: dict[str, Any] = field(default_factory=dict)
    errors: list[str] = field(default_factory=list)


@dataclass
class ParseRequest:
    file_path: str
    tenant_id: str = "tenant_001"
    created_by: str = "system"


@dataclass
class ParseDirectoryResult:
    total: int
    success: int
    failed: int
    documents: list[ParsedDocument]


SUPPORTED_FILE_TYPES: set[str] = {
    ".txt",
    ".md",
    ".markdown",
    ".html",
    ".htm",
    ".docx",
    ".pdf",
}


def get_file_type(file_path: str | Path) -> str:
    path = Path(file_path)
    return path.suffix.lower()
```

---

### 【重点内容】
==这里我们定义了三个核心对象。==

第一个是：

```text
ParsedElement
```

它表示文档里的一个结构单元。

比如：

```text
标题
段落
表格
代码块
某一页文本
```

第二个是：

```text
ParsedDocument
```

它表示完整解析结果。

第三个是：

```text
ParseStatus
```

用来标识解析状态。

比如：

```text
success：成功
partial_success：部分成功
failed：失败
need_ocr：需要 OCR
unsupported：不支持格式
```

这里重点是：

不要只返回字符串，要返回结构化解析结果。

---

## 十一、实现文本清洗 Cleaner
打开：

```text
app/document_parsing/cleaner.py
```

写入：

```python
import re


class TextCleaner:
    def clean_text(
        self,
        text: str,
    ) -> str:
        if not text:
            return ""

        text = text.replace("\r\n", "\n")
        text = text.replace("\r", "\n")

        # 去掉过多空格。
        text = re.sub(r"[ \t]+", " ", text)

        # 连续 3 个以上换行压缩成 2 个。
        text = re.sub(r"\n{3,}", "\n\n", text)

        # 去掉每行首尾空格。
        lines = [
            line.strip()
            for line in text.split("\n")
        ]

        text = "\n".join(lines)

        return text.strip()

    def remove_repeated_lines(
        self,
        text: str,
        min_repeat: int = 3,
    ) -> str:
        """
        简单去除重复页眉页脚。

        说明：
        如果同一行在文档中重复出现很多次，可能是页眉页脚。
        这里只做教学版规则，生产环境要谨慎。
        """
        lines = [
            line.strip()
            for line in text.split("\n")
            if line.strip()
        ]

        counter: dict[str, int] = {}

        for line in lines:
            counter[line] = counter.get(line, 0) + 1

        cleaned_lines = [
            line for line in lines
            if counter.get(line, 0) < min_repeat
        ]

        return "\n".join(cleaned_lines)
```

---

### 【重点内容】
清洗这一步不要小看。

很多 PDF 会有重复页眉页脚。

很多 Word 里会有奇怪空行。

HTML 里可能有导航、脚本、样式。

解析完直接切 chunk，效果通常不好。

所以我们先做基础清洗：

```text
统一换行
压缩空白
去掉多余空行
必要时去掉重复页眉页脚
```

但注意：

```text
清洗不能太猛。
```

如果规则太激进，可能把真正有用的信息删掉。

---

## 十二、实现 Parser 基类和 TXT Parser
打开：

```text
app/document_parsing/parsers.py
```

先写入基础代码：

```python
import hashlib
from abc import ABC, abstractmethod
from pathlib import Path

from app.document_parsing.cleaner import TextCleaner
from app.document_parsing.schemas import (
    ParsedDocument,
    ParsedElement,
    ParsedElementType,
    ParseStatus,
)


def build_document_id(
    file_path: str | Path,
) -> str:
    path = Path(file_path)

    raw = f"{path.name}:{path.stat().st_size}:{path.stat().st_mtime}"
    return hashlib.md5(raw.encode("utf-8")).hexdigest()


class BaseDocumentParser(ABC):
    def __init__(self):
        self.cleaner = TextCleaner()

    @abstractmethod
    def parse(
        self,
        file_path: str | Path,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
    ) -> ParsedDocument:
        raise NotImplementedError

    def build_base_metadata(
        self,
        file_path: str | Path,
        tenant_id: str,
        created_by: str,
    ) -> dict:
        path = Path(file_path)

        return {
            "tenant_id": tenant_id,
            "created_by": created_by,
            "file_name": path.name,
            "file_size": path.stat().st_size,
            "source_path": str(path),
        }


class TxtDocumentParser(BaseDocumentParser):
    def parse(
        self,
        file_path: str | Path,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
    ) -> ParsedDocument:
        path = Path(file_path)

        try:
            text = path.read_text(
                encoding="utf-8"
            )
        except UnicodeDecodeError:
            text = path.read_text(
                encoding="gbk",
                errors="ignore",
            )

        text = self.cleaner.clean_text(text)

        element = ParsedElement(
            element_id=f"{path.stem}_txt_0",
            type=ParsedElementType.PARAGRAPH,
            content=text,
            order_index=0,
            metadata={
                "parser": "TxtDocumentParser",
            },
        )

        return ParsedDocument(
            document_id=build_document_id(path),
            title=path.stem,
            source_path=str(path),
            file_name=path.name,
            file_type=path.suffix.lower(),
            text=text,
            elements=[element] if text else [],
            status=ParseStatus.SUCCESS if text else ParseStatus.FAILED,
            metadata=self.build_base_metadata(
                path,
                tenant_id,
                created_by,
            ),
            errors=[] if text else ["文本内容为空"],
        )
```

---

### 【重点内容】
TXT 最简单。

但是也要注意编码问题。

有些中文 TXT 是 UTF-8。

有些可能是 GBK。

==所以这里先尝试 UTF-8，失败再用 GBK。==

真实项目里可以用 `chardet` 或 `charset-normalizer` 做更稳的编码识别。

---

## 十三、实现 Markdown Parser
继续在：

```text
app/document_parsing/parsers.py
```

追加：

```python
class MarkdownDocumentParser(BaseDocumentParser):
    def parse(
        self,
        file_path: str | Path,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
    ) -> ParsedDocument:
        path = Path(file_path)
        raw_text = path.read_text(
            encoding="utf-8",
            errors="ignore",
        )

        elements: list[ParsedElement] = []
        current_code_lines: list[str] = []
        in_code_block = False

        lines = raw_text.splitlines()

        for index, line in enumerate(lines):
            stripped = line.strip()

            if stripped.startswith("```"):
                if not in_code_block:
                    in_code_block = True
                    current_code_lines = []
                else:
                    in_code_block = False
                    content = "\n".join(current_code_lines).strip()

                    if content:
                        elements.append(
                            ParsedElement(
                                element_id=f"{path.stem}_code_{index}",
                                type=ParsedElementType.CODE,
                                content=content,
                                order_index=len(elements),
                                metadata={
                                    "parser": "MarkdownDocumentParser",
                                },
                            )
                        )

                continue

            if in_code_block:
                current_code_lines.append(line)
                continue

            if not stripped:
                continue

            if stripped.startswith("#"):
                content = stripped.lstrip("#").strip()
                element_type = ParsedElementType.TITLE
            elif stripped.startswith(("-", "*", "+")):
                content = stripped
                element_type = ParsedElementType.LIST
            else:
                content = stripped
                element_type = ParsedElementType.PARAGRAPH

            elements.append(
                ParsedElement(
                    element_id=f"{path.stem}_md_{index}",
                    type=element_type,
                    content=content,
                    order_index=len(elements),
                    metadata={
                        "parser": "MarkdownDocumentParser",
                    },
                )
            )

        text = self.cleaner.clean_text(
            "\n\n".join(
                element.content
                for element in elements
            )
        )

        title = path.stem

        for element in elements:
            if element.type == ParsedElementType.TITLE:
                title = element.content
                break

        return ParsedDocument(
            document_id=build_document_id(path),
            title=title,
            source_path=str(path),
            file_name=path.name,
            file_type=path.suffix.lower(),
            text=text,
            elements=elements,
            status=ParseStatus.SUCCESS if elements else ParseStatus.FAILED,
            metadata=self.build_base_metadata(
                path,
                tenant_id,
                created_by,
            ),
            errors=[] if elements else ["Markdown 内容为空"],
        )
```

---

### 【重点内容】
Markdown 的价值在结构。

比如：

```markdown
# 标题
## 二级标题
- 列表
```
代码块
```text

这些结构对后面的 Chunk 很有用。

比如第 41 章讲 Chunk 时，我们可以按 Markdown Header 切分，而不是硬切字符。

LangChain 也提供了 `UnstructuredMarkdownLoader`，并且在 elements 模式下可以把 Markdown 拆成 Title、NarrativeText 等结构元素。

这一章我们先手写一个轻量版本，方便学员理解原理。

# 十四、实现 HTML Parser
继续在：

```
app/document_parsing/parsers.py
```text

追加：

```
from bs4 import BeautifulSoup


class HtmlDocumentParser(BaseDocumentParser):
    def parse(
        self,
        file_path: str | Path,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
    ) -> ParsedDocument:
        path = Path(file_path)

        html = path.read_text(
            encoding="utf-8",
            errors="ignore",
        )

        soup = BeautifulSoup(
            html,
            "lxml",
        )

        for tag in soup([
            "script",
            "style",
            "noscript",
            "svg",
        ]):
            tag.decompose()

        title = path.stem

        if soup.title and soup.title.string:
            title = soup.title.string.strip()

        elements: list[ParsedElement] = []

        for index, tag in enumerate(
            soup.find_all(["h1", "h2", "h3", "p", "li", "td", "th"])
        ):
            content = self.cleaner.clean_text(
                tag.get_text(" ", strip=True)
            )

            if not content:
                continue

            if tag.name in ["h1", "h2", "h3"]:
                element_type = ParsedElementType.TITLE
            elif tag.name == "li":
                element_type = ParsedElementType.LIST
            elif tag.name in ["td", "th"]:
                element_type = ParsedElementType.TABLE
            else:
                element_type = ParsedElementType.PARAGRAPH

            elements.append(
                ParsedElement(
                    element_id=f"{path.stem}_html_{index}",
                    type=element_type,
                    content=content,
                    order_index=len(elements),
                    metadata={
                        "parser": "HtmlDocumentParser",
                        "tag": tag.name,
                    },
                )
            )

        text = self.cleaner.clean_text(
            "\n\n".join(
                element.content
                for element in elements
            )
        )

        return ParsedDocument(
            document_id=build_document_id(path),
            title=title,
            source_path=str(path),
            file_name=path.name,
            file_type=path.suffix.lower(),
            text=text,
            elements=elements,
            status=ParseStatus.SUCCESS if elements else ParseStatus.FAILED,
            metadata={
                **self.build_base_metadata(
                    path,
                    tenant_id,
                    created_by,
                ),
                "html_title": title,
            },
            errors=[] if elements else ["HTML 未解析出有效正文"],
        )
```text

---

## 【重点内容】
HTML 解析要先去掉：

```
script
style
noscript
svg
```text

这些不是正文。

然后提取：

```
h1 / h2 / h3
p
li
td / th
```text

`BeautifulSoup.get_text()` 可以把 HTML 节点文本提取出来，`separator` 参数可以控制文本拼接方式。

真实项目里，HTML 解析还会更复杂。

比如：

```
只保留 article
去掉导航栏
去掉 footer
保留链接
保留表格结构
保留面包屑
```text

---

# 十五、实现 Word DOCX Parser
继续在：

```
app/document_parsing/parsers.py
```text

追加：

```
from docx import Document as DocxDocument


class DocxDocumentParser(BaseDocumentParser):
    def parse(
        self,
        file_path: str | Path,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
    ) -> ParsedDocument:
        path = Path(file_path)
        doc = DocxDocument(str(path))

        elements: list[ParsedElement] = []

        for index, paragraph in enumerate(doc.paragraphs):
            content = self.cleaner.clean_text(
                paragraph.text
            )

            if not content:
                continue

            style_name = (
                paragraph.style.name
                if paragraph.style
                else ""
            )

            if style_name.startswith("Heading"):
                element_type = ParsedElementType.TITLE
            else:
                element_type = ParsedElementType.PARAGRAPH

            elements.append(
                ParsedElement(
                    element_id=f"{path.stem}_docx_p_{index}",
                    type=element_type,
                    content=content,
                    order_index=len(elements),
                    metadata={
                        "parser": "DocxDocumentParser",
                        "style": style_name,
                    },
                )
            )

        for table_index, table in enumerate(doc.tables):
            rows: list[str] = []

            for row in table.rows:
                cells = [
                    self.cleaner.clean_text(cell.text)
                    for cell in row.cells
                ]

                rows.append(" | ".join(cells))

            table_text = "\n".join(rows).strip()

            if table_text:
                elements.append(
                    ParsedElement(
                        element_id=f"{path.stem}_docx_table_{table_index}",
                        type=ParsedElementType.TABLE,
                        content=table_text,
                        order_index=len(elements),
                        metadata={
                            "parser": "DocxDocumentParser",
                            "table_index": table_index,
                        },
                    )
                )

        text = self.cleaner.clean_text(
            "\n\n".join(
                element.content
                for element in elements
            )
        )

        title = path.stem

        for element in elements:
            if element.type == ParsedElementType.TITLE:
                title = element.content
                break

        return ParsedDocument(
            document_id=build_document_id(path),
            title=title,
            source_path=str(path),
            file_name=path.name,
            file_type=path.suffix.lower(),
            text=text,
            elements=elements,
            status=ParseStatus.SUCCESS if elements else ParseStatus.FAILED,
            metadata=self.build_base_metadata(
                path,
                tenant_id,
                created_by,
            ),
            errors=[] if elements else ["DOCX 未解析出有效正文"],
        )
```text

---

## 【重点内容】
Word 解析重点有两个：

```
段落
表格
```text

段落比较简单。

表格要注意，它不一定是规则二维表。

比如合并单元格、缺失单元格、嵌套表格，都会带来问题。python-docx 文档也明确说明，Word 表格不一定能自然映射成统一二维数组。

所以企业项目里，如果表格很多，建议单独设计 Table Parser。

不要把所有表格都简单拼成一段文本。

---

# 十六、实现 PDF Parser
继续在：

```
app/document_parsing/parsers.py
```text

追加：

```
import fitz


class PdfDocumentParser(BaseDocumentParser):
    def parse(
        self,
        file_path: str | Path,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
    ) -> ParsedDocument:
        path = Path(file_path)
        elements: list[ParsedElement] = []
        errors: list[str] = []

        try:
            pdf = fitz.open(str(path))
        except Exception as exc:
            return ParsedDocument(
                document_id=build_document_id(path),
                title=path.stem,
                source_path=str(path),
                file_name=path.name,
                file_type=path.suffix.lower(),
                text="",
                elements=[],
                status=ParseStatus.FAILED,
                metadata=self.build_base_metadata(
                    path,
                    tenant_id,
                    created_by,
                ),
                errors=[f"PDF 打开失败：{exc}"],
            )

        for page_index in range(len(pdf)):
            page = pdf[page_index]

            try:
                page_text = page.get_text("text")
            except Exception as exc:
                errors.append(
                    f"第 {page_index + 1} 页文本提取失败：{exc}"
                )
                continue

            page_text = self.cleaner.clean_text(page_text)

            if not page_text:
                errors.append(
                    f"第 {page_index + 1} 页未提取到文本，可能是扫描件或图片页"
                )
                continue

            elements.append(
                ParsedElement(
                    element_id=f"{path.stem}_pdf_page_{page_index + 1}",
                    type=ParsedElementType.PAGE_TEXT,
                    content=page_text,
                    page_number=page_index + 1,
                    order_index=len(elements),
                    metadata={
                        "parser": "PdfDocumentParser",
                        "page_number": page_index + 1,
                    },
                )
            )

        text = self.cleaner.clean_text(
            "\n\n".join(
                element.content
                for element in elements
            )
        )

        metadata = {
            **self.build_base_metadata(
                path,
                tenant_id,
                created_by,
            ),
            "page_count": len(pdf),
        }

        pdf.close()

        if elements and errors:
            status = ParseStatus.PARTIAL_SUCCESS
        elif elements:
            status = ParseStatus.SUCCESS
        elif errors:
            status = ParseStatus.NEED_OCR
        else:
            status = ParseStatus.FAILED

        return ParsedDocument(
            document_id=build_document_id(path),
            title=path.stem,
            source_path=str(path),
            file_name=path.name,
            file_type=path.suffix.lower(),
            text=text,
            elements=elements,
            status=status,
            metadata=metadata,
            errors=errors,
        )
```text

---

## 【重点内容】
PDF 是最容易出问题的格式。

因为 PDF 不是天然语义文档。

它更像一个页面布局文件。

你看到的是：

```
标题
正文
表格
页脚
```text

但程序看到的可能是：

```
一堆坐标上的文字块
```text

PyMuPDF 的 `page.get_text("text")` 可以提取页面纯文本，但顺序依赖 PDF 创建方式；如果是图片型文字内容，就需要 OCR。

所以本章的 PDF Parser 只做文本型 PDF。

如果解析不到文本，我们标记：

```
need_ocr
```text

后续可以接 OCR 模块。

---

# 十七、实现 Parser Factory
打开：

```
app/document_parsing/parser_factory.py
```text

写入：

```
from pathlib import Path

from app.document_parsing.parsers import (
    BaseDocumentParser,
    DocxDocumentParser,
    HtmlDocumentParser,
    MarkdownDocumentParser,
    PdfDocumentParser,
    TxtDocumentParser,
)


class DocumentParserFactory:
    def __init__(self):
        self.parsers: dict[str, BaseDocumentParser] = {
            ".txt": TxtDocumentParser(),
            ".md": MarkdownDocumentParser(),
            ".markdown": MarkdownDocumentParser(),
            ".html": HtmlDocumentParser(),
            ".htm": HtmlDocumentParser(),
            ".docx": DocxDocumentParser(),
            ".pdf": PdfDocumentParser(),
        }

    def get_parser(
        self,
        file_path: str | Path,
    ) -> BaseDocumentParser:
        suffix = Path(file_path).suffix.lower()

        parser = self.parsers.get(suffix)

        if not parser:
            raise ValueError(
                f"暂不支持该文件类型：{suffix}"
            )

        return parser
```text

---

## 【重点内容】
Factory 的作用是：

```
根据文件后缀选择对应 Parser。
```text

这样后续 Service 不需要关心具体文件类型。

它只需要：

```
parser = factory.get_parser(file_path)
result = parser.parse(file_path)
```text

这就是工程化封装。

---

# 十八、实现 Document Parsing Service
打开：

```
app/document_parsing/service.py
```text

写入：

```
from pathlib import Path

from app.document_parsing.parser_factory import DocumentParserFactory
from app.document_parsing.schemas import (
    ParsedDocument,
    ParseDirectoryResult,
    ParseStatus,
    SUPPORTED_FILE_TYPES,
)


class DocumentParsingService:
    def __init__(self):
        self.factory = DocumentParserFactory()

    def parse_file(
        self,
        file_path: str | Path,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
    ) -> ParsedDocument:
        path = Path(file_path)

        if not path.exists():
            return ParsedDocument(
                document_id="",
                title=path.stem,
                source_path=str(path),
                file_name=path.name,
                file_type=path.suffix.lower(),
                text="",
                elements=[],
                status=ParseStatus.FAILED,
                metadata={
                    "tenant_id": tenant_id,
                    "created_by": created_by,
                },
                errors=[f"文件不存在：{path}"],
            )

        if path.suffix.lower() not in SUPPORTED_FILE_TYPES:
            return ParsedDocument(
                document_id="",
                title=path.stem,
                source_path=str(path),
                file_name=path.name,
                file_type=path.suffix.lower(),
                text="",
                elements=[],
                status=ParseStatus.UNSUPPORTED,
                metadata={
                    "tenant_id": tenant_id,
                    "created_by": created_by,
                },
                errors=[f"暂不支持该文件类型：{path.suffix.lower()}"],
            )

        parser = self.factory.get_parser(path)

        return parser.parse(
            file_path=path,
            tenant_id=tenant_id,
            created_by=created_by,
        )

    def parse_directory(
        self,
        directory: str | Path,
        tenant_id: str = "tenant_001",
        created_by: str = "system",
    ) -> ParseDirectoryResult:
        directory_path = Path(directory)

        documents: list[ParsedDocument] = []

        if not directory_path.exists():
            return ParseDirectoryResult(
                total=0,
                success=0,
                failed=0,
                documents=[],
            )

        files = [
            path for path in directory_path.rglob("*")
            if path.is_file()
            and path.suffix.lower() in SUPPORTED_FILE_TYPES
        ]

        for file_path in files:
            documents.append(
                self.parse_file(
                    file_path=file_path,
                    tenant_id=tenant_id,
                    created_by=created_by,
                )
            )

        success_count = sum(
            1 for doc in documents
            if doc.status in [
                ParseStatus.SUCCESS,
                ParseStatus.PARTIAL_SUCCESS,
            ]
        )

        failed_count = len(documents) - success_count

        return ParseDirectoryResult(
            total=len(documents),
            success=success_count,
            failed=failed_count,
            documents=documents,
        )


document_parsing_service = DocumentParsingService()
```text

---

# 十九、准备样本文档
创建 TXT：

```
data/sample_docs/after_sales.txt
```text

写入：

```
电商售后规则

订单未发货时，用户可以申请取消订单并退款。
订单已发货后，用户需要收到商品后再申请退货退款。
如果商品存在质量问题，用户可以提交照片或视频凭证申请售后。
退款通常会在审核通过后 1 到 3 个工作日原路返回。
```text

创建 Markdown：

```
data/sample_docs/employee_handbook.md
```text

写入：

```
## 员工手册

### 考勤制度

员工需要按照公司规定时间打卡。

### 年假制度

员工入职满一年后，可以按照公司制度申请年假。

### 报销制度

差旅报销需要提交发票、行程单和审批记录。

```python
def example():
    return "这是代码块示例"
```
```text

创建 HTML：

```

data/sample_docs/help_center.html
```text

写入：

```
<!doctype html>
<html>
<head>
  <title>帮助中心</title>
  <style>
    body { font-size: 14px; }
  </style>
</head>
<body>
  <h1>帮助中心</h1>
  <p>用户可以在帮助中心查询订单、物流、退款和发票问题。</p>
  <h2>退款问题</h2>
  <p>订单未发货时，可以申请取消订单并退款。</p>
  <ul>
    <li>退款需要通过系统审核。</li>
    <li>审核通过后通常 1 到 3 个工作日到账。</li>
  </ul>
  <script>
    console.log("这段脚本不应该进入知识库");
  </script>
</body>
</html>
```text

---

# 二十、示例一：解析 TXT
打开：

```
app/document_parsing/demo_01_parse_txt.py
```text

写入：

```
from app.document_parsing.service import document_parsing_service


def main():
    result = document_parsing_service.parse_file(
        "data/sample_docs/after_sales.txt",
        tenant_id="tenant_001",
        created_by="u_10001",
    )

    print("status:", result.status)
    print("title:", result.title)
    print("file_type:", result.file_type)

    print("=" * 80)
    print("text:")
    print(result.text)

    print("=" * 80)
    print("elements:")
    for element in result.elements:
        print(element)


if __name__ == "__main__":
    main()
```text

创建脚本：

```
scripts/test_doc40_01_parse_txt.py
```text

写入：

```
from app.document_parsing.demo_01_parse_txt import main


if __name__ == "__main__":
    main()
```text

运行：

```
python scripts/test_doc40_01_parse_txt.py
```text

---

# 二十一、示例二：解析 Markdown
打开：

```
app/document_parsing/demo_02_parse_markdown.py
```text

写入：

```
from app.document_parsing.service import document_parsing_service


def main():
    result = document_parsing_service.parse_file(
        "data/sample_docs/employee_handbook.md",
        tenant_id="tenant_001",
        created_by="u_10001",
    )

    print("status:", result.status)
    print("title:", result.title)

    print("=" * 80)
    print("elements:")
    for element in result.elements:
        print(
            element.type,
            "=>",
            element.content[:80],
        )

    print("=" * 80)
    print("text:")
    print(result.text)


if __name__ == "__main__":
    main()
```text

创建脚本：

```
scripts/test_doc40_02_parse_markdown.py
```text

写入：

```
from app.document_parsing.demo_02_parse_markdown import main


if __name__ == "__main__":
    main()
```text

---

# 二十二、示例三：解析 HTML
打开：

```
app/document_parsing/demo_03_parse_html.py
```text

写入：

```
from app.document_parsing.service import document_parsing_service


def main():
    result = document_parsing_service.parse_file(
        "data/sample_docs/help_center.html",
        tenant_id="tenant_001",
        created_by="u_10001",
    )

    print("status:", result.status)
    print("title:", result.title)

    print("=" * 80)
    print("elements:")
    for element in result.elements:
        print(
            element.type,
            element.metadata,
            "=>",
            element.content,
        )

    print("=" * 80)
    print("text:")
    print(result.text)


if __name__ == "__main__":
    main()
```text

创建脚本：

```
scripts/test_doc40_03_parse_html.py
```text

写入：

```
from app.document_parsing.demo_03_parse_html import main


if __name__ == "__main__":
    main()
```text

---

# 二十三、示例四：生成并解析 DOCX
因为课程仓库里不一定自带 Word 文件，我们用代码生成一个。

打开：

```
app/document_parsing/demo_04_parse_docx.py
```text

写入：

```
from pathlib import Path

from docx import Document

from app.document_parsing.service import document_parsing_service


def create_sample_docx():
    output_path = Path("data/sample_docs/contract_template.docx")
    output_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    doc = Document()

    doc.add_heading(
        "合同模板",
        level=1,
    )

    doc.add_paragraph(
        "本合同模板用于企业采购场景。"
    )

    doc.add_heading(
        "付款条款",
        level=2,
    )

    doc.add_paragraph(
        "甲方应在收到发票后 30 个自然日内完成付款。"
    )

    table = doc.add_table(
        rows=2,
        cols=3,
    )

    table.cell(0, 0).text = "条款"
    table.cell(0, 1).text = "说明"
    table.cell(0, 2).text = "备注"

    table.cell(1, 0).text = "付款周期"
    table.cell(1, 1).text = "30 个自然日"
    table.cell(1, 2).text = "以合同约定为准"

    doc.save(output_path)

    return output_path


def main():
    file_path = create_sample_docx()

    result = document_parsing_service.parse_file(
        file_path,
        tenant_id="tenant_001",
        created_by="u_10001",
    )

    print("status:", result.status)
    print("title:", result.title)

    print("=" * 80)
    print("elements:")
    for element in result.elements:
        print(
            element.type,
            element.metadata,
            "=>",
            element.content,
        )

    print("=" * 80)
    print("text:")
    print(result.text)


if __name__ == "__main__":
    main()
```text

创建脚本：

```
scripts/test_doc40_04_parse_docx.py
```text

写入：

```
from app.document_parsing.demo_04_parse_docx import main


if __name__ == "__main__":
    main()
```text

---

# 二十四、示例五：生成并解析 PDF
为了让代码可运行，我们用 PyMuPDF 生成一个简单 PDF。

打开：

```
app/document_parsing/demo_05_parse_pdf.py
```text

写入：

```
from pathlib import Path

import fitz

from app.document_parsing.service import document_parsing_service


def create_sample_pdf():
    output_path = Path("data/sample_docs/refund_policy.pdf")
    output_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    doc = fitz.open()

    page = doc.new_page()
    page.insert_text(
        (72, 72),
        "Refund Policy",
        fontsize=18,
    )
    page.insert_text(
        (72, 120),
        "Orders that have not been shipped can be cancelled and refunded.",
        fontsize=12,
    )
    page.insert_text(
        (72, 150),
        "Refunds are usually returned within 1 to 3 business days after approval.",
        fontsize=12,
    )

    doc.save(output_path)
    doc.close()

    return output_path


def main():
    file_path = create_sample_pdf()

    result = document_parsing_service.parse_file(
        file_path,
        tenant_id="tenant_001",
        created_by="u_10001",
    )

    print("status:", result.status)
    print("title:", result.title)
    print("metadata:", result.metadata)

    print("=" * 80)
    print("elements:")
    for element in result.elements:
        print(
            element.type,
            "page:",
            element.page_number,
            "=>",
            element.content,
        )

    print("=" * 80)
    print("errors:")
    print(result.errors)


if __name__ == "__main__":
    main()
```text

创建脚本：

```
scripts/test_doc40_05_parse_pdf.py
```text

写入：

```
from app.document_parsing.demo_05_parse_pdf import main


if __name__ == "__main__":
    main()
```text

---

## 【重点内容】
这里我们自己生成 PDF，是为了保证课程环境能跑通。

真实项目里，PDF 来源可能非常复杂。

比如：

```
系统导出的 PDF
扫描件 PDF
合同 PDF
发票 PDF
说明书 PDF
论文 PDF
```text

不同 PDF 的解析效果差异很大。

所以生产环境要保留：

```
page_number
source_path
parse_status
errors
```text

方便后续排查。

---

# 二十五、示例六：解析整个目录
打开：

```
app/document_parsing/demo_06_parse_directory.py
```text

写入：

```
from app.document_parsing.service import document_parsing_service


def main():
    result = document_parsing_service.parse_directory(
        "data/sample_docs",
        tenant_id="tenant_001",
        created_by="u_10001",
    )

    print("total:", result.total)
    print("success:", result.success)
    print("failed:", result.failed)

    print("=" * 80)

    for document in result.documents:
        print("file:", document.file_name)
        print("status:", document.status)
        print("title:", document.title)
        print("elements:", len(document.elements))
        print("errors:", document.errors)
        print("-" * 80)


if __name__ == "__main__":
    main()
```text

创建脚本：

```
scripts/test_doc40_06_parse_directory.py
```text

写入：

```
from app.document_parsing.demo_06_parse_directory import main


if __name__ == "__main__":
    main()
```text

---

# 二十六、FastAPI 上传解析接口
打开：

```
app/api/v1/document_parsing.py
```text

写入：

```
import shutil
from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile
from pydantic import BaseModel

from app.dependencies.auth import get_current_user
from app.document_parsing.service import document_parsing_service
from app.schemas.response import ApiResponse
from app.schemas.user import CurrentUser


router = APIRouter()

UPLOAD_DIR = Path("data/uploaded_docs")
UPLOAD_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


class ParsedElementResponse(BaseModel):
    element_id: str
    type: str
    content: str
    page_number: int | None = None
    order_index: int
    metadata: dict


class ParsedDocumentResponse(BaseModel):
    document_id: str
    title: str
    source_path: str
    file_name: str
    file_type: str
    text: str
    status: str
    metadata: dict
    errors: list[str]
    elements: list[ParsedElementResponse]


@router.post(
    "/documents/parse",
    response_model=ApiResponse[ParsedDocumentResponse],
)
async def parse_document(
    file: UploadFile = File(...),
    tenant_id: str = "tenant_001",
    current_user: CurrentUser = Depends(get_current_user),
) -> ApiResponse[ParsedDocumentResponse]:
    safe_file_name = Path(file.filename or "uploaded_file").name
    target_path = UPLOAD_DIR / safe_file_name

    with target_path.open("wb") as buffer:
        shutil.copyfileobj(
            file.file,
            buffer,
        )

    result = document_parsing_service.parse_file(
        target_path,
        tenant_id=tenant_id,
        created_by=current_user.user_id,
    )

    response = ParsedDocumentResponse(
        document_id=result.document_id,
        title=result.title,
        source_path=result.source_path,
        file_name=result.file_name,
        file_type=result.file_type,
        text=result.text,
        status=result.status.value,
        metadata=result.metadata,
        errors=result.errors,
        elements=[
            ParsedElementResponse(
                element_id=element.element_id,
                type=element.type.value,
                content=element.content,
                page_number=element.page_number,
                order_index=element.order_index,
                metadata=element.metadata,
            )
            for element in result.elements
        ],
    )

    return ApiResponse[ParsedDocumentResponse](
        data=response
    )
```text

---

# 二十七、注册 Router
打开：

```
app/api/v1/api.py
```text

增加：

```
from app.api.v1.document_parsing import router as document_parsing_router
```text

注册：

```
api_router.include_router(
    document_parsing_router,
    tags=["Document Parsing"],
)
```text

---

# 二十八、测试上传接口
安装依赖：

```
uv add python-multipart
```text

启动服务：

```
uv run uvicorn app.main:app --reload
```text

测试 TXT：

```
curl -X POST "http://127.0.0.1:8000/api/v1/documents/parse" \
  -H "x-api-key: dev-api-key-123" \
  -H "x-user-id: u_10001" \
  -H "x-username: dawei" \
  -F "tenant_id=tenant_001" \
  -F "file=@data/sample_docs/after_sales.txt"
```text

测试 Markdown：

```
curl -X POST "http://127.0.0.1:8000/api/v1/documents/parse" \
  -H "x-api-key: dev-api-key-123" \
  -H "x-user-id: u_10001" \
  -H "x-username: dawei" \
  -F "tenant_id=tenant_001" \
  -F "file=@data/sample_docs/employee_handbook.md"
```text

测试 PDF：

```
curl -X POST "http://127.0.0.1:8000/api/v1/documents/parse" \
  -H "x-api-key: dev-api-key-123" \
  -H "x-user-id: u_10001" \
  -H "x-username: dawei" \
  -F "tenant_id=tenant_001" \
  -F "file=@data/sample_docs/refund_policy.pdf"
```text

---

# 二十九、解析结果如何进入 Chunk 流程
这一章输出的是：

```
ParsedDocument
```text

下一章第 41 章 Chunk 文档切分，会接收它：

```
parsed_document = document_parsing_service.parse_file(file_path)

chunks = chunk_service.split(
    parsed_document=parsed_document,
)
```text

也就是说：

```
第 40 章：
负责把文件解析成 ParsedDocument。

第 41 章：
负责把 ParsedDocument 切成 Chunk。

第 42 章：
负责把 Chunk 转成 Embedding 并写入向量数据库。
```text

---

# 三十、企业文档解析的数据库设计
项目三里可以设计这张表：

```
CREATE TABLE knowledge_documents (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    title VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(32) NOT NULL,
    source_path TEXT,
    status VARCHAR(32) NOT NULL,
    parse_status VARCHAR(32) NOT NULL,
    parse_error TEXT,
    metadata JSONB,
    created_by VARCHAR(128),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```text

解析元素表可以这样设计：

```
CREATE TABLE knowledge_document_elements (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL,
    document_id BIGINT NOT NULL,
    element_type VARCHAR(64) NOT NULL,
    content TEXT NOT NULL,
    page_number INT,
    order_index INT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```text

---

## 【重点内容】
为什么要存 elements？

因为后面你可能需要：

```
按页查看原文
按标题切 chunk
按表格单独处理
按段落顺序还原文档
Debug 某个答案来自哪一页
```text

如果你只存一坨 text，后面可追溯性会差很多。

---

# 三十一、文档解析状态设计
解析状态建议分成：

```
uploaded：已上传
parsing：解析中
parsed：解析成功
partial_parsed：部分成功
need_ocr：需要 OCR
failed：解析失败
indexed：已完成向量索引
disabled：禁用
```text

完整流程：

```
uploaded
 ↓
parsing
 ↓
parsed / partial_parsed / need_ocr / failed
 ↓
chunking
 ↓
embedding
 ↓
indexed
```text

---

# 三十二、为什么扫描 PDF 需要 OCR
扫描 PDF 本质上可能是一张图片。

你肉眼看到文字，但 PDF 内部没有文本层。

普通 `page.get_text()` 只能提取 PDF 里存在的文本层。

如果页面内容是图片，就需要 OCR。

PyMuPDF 文档也说明，图片型文本内容需要使用 OCR 后再进行文本提取；其 OCR 能力依赖 Tesseract。

---

## 【重点内容】
这里要讲清楚。

不是所有 PDF 都能直接解析。

如果用户上传扫描版合同，你用普通 PDF 文本提取可能什么都拿不到。

这不是你的代码一定错了。

而是 PDF 里面本身没有文本。

这时要走 OCR 流程。

本课程主线先不做 OCR，因为 OCR 牵涉：

```
图片预处理
语言模型
识别准确率
版面分析
表格识别
成本
性能
```text

后续企业级扩展可以接入 OCR。

---

# 三十三、表格解析为什么复杂
表格复杂点在：

```
1. 单元格合并
2. 跨页表格
3. 表头缺失
4. 多级表头
5. 表格里嵌套段落
6. PDF 表格没有真实行列结构
7. Word 表格结构和视觉展示可能不一致
```text

所以表格不要简单当普通段落处理。

更推荐把表格转成：

```
| 条款 | 说明 | 备注 |
|---|---|---|
| 付款周期 | 30 个自然日 | 以合同约定为准 |
```text

或者结构化 JSON：

```
{
  "headers": ["条款", "说明", "备注"],
  "rows": [
    ["付款周期", "30 个自然日", "以合同约定为准"]
  ]
}
```text

---

# 三十四、解析 metadata 应该保存什么
推荐 metadata：

```
tenant_id
created_by
file_name
file_type
file_size
source_path
document_title
page_count
page_number
element_type
order_index
doc_type
department
version
language
parse_time
parser_name
```text

---

## 【重点内容】
metadata 是后面 RAG 权限和过滤的基础。

比如用户只能看 HR 文档。

那 metadata 里必须有：

```
department=hr
```text

比如要过滤旧版本。

那 metadata 里必须有：

```
version=2026-08
```text

如果一开始不存，后面会很难补。

---

# 三十五、文档清洗规则建议
基础清洗：

```
1. 统一换行符
2. 去掉多余空白
3. 压缩连续空行
4. 去掉不可见字符
5. 去掉重复页眉页脚
6. 去掉 HTML script / style
7. 保留标题层级
8. 保留页码
9. 保留表格结构
```text

不建议过度清洗：

```
1. 不要随便删除短句
2. 不要删除数字编号
3. 不要删除表格分隔符
4. 不要删除合同条款序号
5. 不要把所有换行都变成空格
```text

---

# 三十六、生产环境扩展：LangChain Document Loaders
本章我们手写 Parser，是为了讲清楚原理。

生产环境可以结合 LangChain Document Loaders。

LangChain 官方文档列出了大量 document loaders，包括 PDF、Microsoft Word、Markdown、HTML、CSV、网页、云存储、Confluence、Notion、Google Drive 等来源。

示例：

```
from langchain_community.document_loaders import PyMuPDFLoader

loader = PyMuPDFLoader(
    file_path="data/sample_docs/refund_policy.pdf",
)

docs = loader.load()
```text

LangChain 的 PyMuPDFLoader 支持加载 PDF，并可 lazy load 或 async load 文档；参考文档中也展示了 `PyMuPDFLoader(file_path=..., mode="single")`、`loader.lazy_load()` 和 `loader.aload()` 等用法。

---

## 【重点内容】
这里要注意。

LangChain Loader 很方便。

但是企业项目不能只依赖 loader.load()。

你还要补：

```
上传记录
解析状态
权限 metadata
文档版本
错误日志
清洗规则
解析质量检测
```text

所以最佳实践是：

```
Loader 负责读取文件。
我们自己的 Service 负责工程化治理。
```text

---

# 三十七、生产环境扩展：Unstructured
Unstructured 可以处理多种非结构化文档，LangChain 也提供了对应 loader；其示例输出里包含 source、filename、filetype、page_number、category、element_id 等丰富 metadata。

适合场景：

```
复杂 PDF
Word
PPT
HTML
Markdown
表格和版面元素
```text

但要注意：

```
1. 部署依赖更重
2. 解析速度可能更慢
3. 某些格式需要额外系统依赖
4. 私有化部署要考虑资源成本
5. OCR 和表格解析仍然需要评估质量
```text

---

# 三十八、文档解析和权限控制
文档解析时就要带上权限信息。

比如：

```
{
  "tenant_id": "tenant_001",
  "department": "hr",
  "visibility": "internal",
  "allowed_roles": ["hr", "admin"],
  "version": "2026-08"
}
```text

后面检索时才能做：

```
metadata_filter = {
    "tenant_id": "tenant_001",
    "department": "hr",
}
```text

---

## 【重点内容】
权限不要等到向量检索时才想起来。

一开始解析文档时，就要把权限 metadata 带进去。

否则文档进了向量库，后面很难判断谁能看。

企业知识库里，权限是刚需。

---

# 三十九、文档版本管理
企业制度经常更新。

比如：

```
报销制度 v2025
报销制度 v2026
售后规则 v1
售后规则 v2
```text

metadata 里建议保存：

```
version
effective_date
expired_date
is_latest
```text

检索时优先过滤：

```
metadata_filter = {
    "is_latest": True
}
```text

---

# 四十、文档解析质量检查
解析完成后，不要直接入库。

建议做质量检查：

```
1. text 是否为空
2. elements 是否为空
3. PDF 页数和解析页数是否一致
4. 文本长度是否异常短
5. 是否包含大量乱码
6. 是否需要 OCR
7. 表格是否提取出来
8. 标题是否识别出来
```text

伪代码：

```
def validate_parsed_document(document):
    if not document.text:
        return "empty_text"

    if len(document.text) < 20:
        return "too_short"

    if document.status == "need_ocr":
        return "need_ocr"

    return "ok"
```text

---

# 四十一、文档解析和 Chunk 的衔接
不要直接对原始文件切 chunk。

正确流程：

```
原始文件
 ↓
ParsedDocument
 ↓
ParsedElement
 ↓
ChunkDocument
```text

Chunk 模块可以根据 element 做更好的切分：

```
标题 + 段落
标题 + 表格
按页切
按章节切
按 Markdown header 切
```text

---

# 四十二、文档解析常见错误一：只取纯文本，不保留 metadata
错误：

```
text = file.read()
```text

正确：

```
ParsedDocument(
    text=text,
    metadata={
        "tenant_id": "...",
        "source_path": "...",
        "file_type": "...",
        "version": "...",
    },
)
```text

---

# 四十三、常见错误二：PDF 解析不到文字就当作空文档
错误：

```
PDF 解析为空 -> 当成无内容
```text

正确：

```
PDF 解析为空 -> status=need_ocr
```text

因为它可能是扫描件。

---

# 四十四、常见错误三：表格直接丢弃
很多企业文档的关键信息就在表格里。

比如：

```
报销标准
价格表
SLA
权限矩阵
功能对比
```text

如果表格丢了，RAG 一定会答不准。

---

# 四十五、常见错误四：不存页码
没有页码，用户很难追溯来源。

PDF 解析时至少要保存：

```
page_number
```text

后面回答时才能说：

```
来源：售后规则.pdf，第 3 页
```text

---

# 四十六、常见错误五：上传接口不限制文件类型
上传接口要限制：

```
允许后缀
文件大小
MIME 类型
文件名安全
是否为空文件
```text

本章示例只做了基础版本。

生产环境必须加强。

---

# 四十七、常见错误六：解析过程阻塞请求太久
小文件可以同步解析。

大文件建议异步任务：

```
上传文件
 ↓
返回 document_id
 ↓
后台任务解析
 ↓
前端轮询解析状态
 ↓
解析完成后开始 chunk / embedding
```text

---

# 四十八、面试回答：企业文档解析怎么做
## 回答话术一：基础版
```
企业知识库里的文档解析，是 RAG 入库链路的第一步。

它的目标是把 PDF、Word、Markdown、HTML、TXT 等不同格式的文档，统一解析成标准结构，比如 ParsedDocument 和 ParsedElement。

ParsedDocument 保存文档标题、正文、文件类型、来源路径、metadata 和解析状态；ParsedElement 保存标题、段落、表格、页码和顺序。这样后面的 Chunk、Embedding 和检索模块就不用关心原始文件格式。
```text

---

## 回答话术二：项目版
```
在项目里，我会把文档解析单独封装成 DocumentParsingService。

它内部通过 ParserFactory 根据文件类型选择不同 Parser，比如 TxtParser、MarkdownParser、HtmlParser、DocxParser、PdfParser。

解析结果统一输出 ParsedDocument。PDF 会按页提取文本并保留 page_number；Word 会提取段落和表格；HTML 会去掉 script 和 style，只保留正文标签；Markdown 会保留标题、列表和代码块结构。

解析完成后不会直接入向量库，而是先做清洗和质量检查，再进入 Chunk 切分流程。
```text

---

## 回答话术三：工程版
```
工程上我比较关注几个点。

==第一，解析结果必须结构化，不能只是一段纯文本。==

第二，metadata 必须完整，比如 tenant_id、department、doc_type、version、source_path、page_number，否则后面做权限过滤和来源引用会很困难。

第三，PDF 解析要区分文本型 PDF 和扫描型 PDF。如果 page.get_text 提取不到内容，不能直接当空文档，而应该标记 need_ocr。

第四，表格要尽量保留结构，因为企业制度、价格表、SLA 这类信息经常在表格里。

第五，大文件解析最好异步化，上传接口只返回 document_id，后台任务处理解析、切分和入库。
```text

---

# 四十九、面试回答：PDF 解析为什么难
```
PDF 难点在于，它不是天然的语义文档，而更像页面布局。

同样一个 PDF，人看起来是标题、段落和表格，但程序拿到的是页面上的文字块、坐标和绘制顺序。所以提取出来的文本可能顺序混乱、表格结构丢失、页眉页脚重复。

另外，扫描版 PDF 里面可能根本没有文本层，只是一张图片。这种情况下普通文本提取拿不到内容，需要 OCR。

所以我会在解析结果里保留 page_number、parse_status、errors，如果发现页面没有文本，就标记 need_ocr，后续走 OCR 或人工处理流程。
```text

---

# 五十、面试回答：文档解析和 Chunk 的关系
```
文档解析和 Chunk 是上下游关系。

文档解析负责把原始文件转成统一结构，比如 ParsedDocument 和 ParsedElement。

Chunk 切分负责基于解析后的结构进行切分，比如按标题切、按段落切、按页切、按表格切。

如果解析阶段没有保留标题、页码、表格和段落顺序，Chunk 阶段就只能硬切文本，效果会差很多。

所以一个好的 RAG 系统，不是直接对原始文件切 chunk，而是先结构化解析，再根据结构切分。
```text

---

# 五十一、简历亮点怎么写
可以写成：

```
企业知识库文档解析模块：
负责设计并实现 RAG 入库链路中的文档解析模块，支持 TXT、Markdown、HTML、Word DOCX、PDF 等多格式解析。通过 ParserFactory + 多 Parser 策略，将不同格式文档统一转换为 ParsedDocument / ParsedElement 标准结构，保留标题、段落、表格、页码、来源路径、租户、版本等 metadata，为后续 Chunk 切分、Embedding 向量化、权限过滤和来源引用提供基础。

针对 PDF 文档，按页提取文本并保留 page_number，对扫描件或无文本层页面标记 need_ocr，避免空文档直接入库。针对 Word 文档，提取段落和表格内容；针对 HTML 文档，过滤 script / style 等噪声标签，保留正文结构。模块同时支持解析状态、错误信息和批量目录解析，提升知识库入库链路的稳定性和可观测性。
```text

---

# 五十二、本章知识点和后续章节对应表
| 本章知识点 | 后续章节用途 |
| --- | --- |
| ParsedDocument | 第 41 章 Chunk 输入 |
| ParsedElement | 按结构切分 Chunk |
| metadata | 第 43 章 Metadata Filter |
| page_number | 答案来源引用 |
| parse_status | 入库状态管理 |
| need_ocr | OCR 扩展 |
| table element | 表格切分和问答 |
| document_id | 文档版本和追踪 |
| ParserFactory | 多格式解析扩展 |
| DocumentParsingService | 项目三知识库服务 |


---

# 五十三、本章完整复习
这一章我们完成了：

```
1. 理解企业文档解析为什么重要
2. 理解 RAG 第一阶段是文档解析
3. 理解文档解析难点
4. 设计 ParsedDocument
5. 设计 ParsedElement
6. 设计 ParseStatus
7. 实现 TextCleaner
8. 实现 TxtDocumentParser
9. 实现 MarkdownDocumentParser
10. 实现 HtmlDocumentParser
11. 实现 DocxDocumentParser
12. 实现 PdfDocumentParser
13. 实现 ParserFactory
14. 实现 DocumentParsingService
15. 准备样本文档
16. 跑通 TXT 解析
17. 跑通 Markdown 解析
18. 跑通 HTML 解析
19. 跑通 Word DOCX 解析
20. 跑通 PDF 解析
21. 跑通目录批量解析
22. 创建 FastAPI 上传解析接口
23. 理解文档解析和 Chunk 的关系
24. 设计文档解析数据库表
25. 理解扫描 PDF 为什么需要 OCR
26. 理解表格解析为什么复杂
27. 总结 metadata 设计
28. 总结清洗规则
29. 理解 LangChain Document Loaders 的生产用法
30. 理解 Unstructured 的适用场景
31. 总结常见错误
32. 准备面试回答话术
33. 准备简历亮点描述
```text

---

# 五十四、课后任务一：跑通 TXT 解析
要求：

```
1. 创建 data/sample_docs/after_sales.txt
2. 运行 scripts/test_doc40_01_parse_txt.py
3. 查看 result.text
4. 查看 result.elements
5. 说明 TXT 解析为什么也要处理编码问题
```text

---

# 五十五、课后任务二：跑通 Markdown 解析
要求：

```
1. 创建 employee_handbook.md
2. 运行 scripts/test_doc40_02_parse_markdown.py
3. 查看标题、列表、代码块是否被识别
4. 思考 Markdown Header 对 Chunk 切分有什么帮助
```text

---

# 五十六、课后任务三：跑通 HTML 解析
要求：

```
1. 创建 help_center.html
2. 运行 scripts/test_doc40_03_parse_html.py
3. 查看 script / style 是否被过滤
4. 查看 h1 / p / li 是否进入 elements
```text

---

# 五十七、课后任务四：跑通 DOCX 解析
要求：

```
1. 运行 scripts/test_doc40_04_parse_docx.py
2. 查看段落是否被解析
3. 查看表格是否被解析
4. 思考合并单元格会带来什么问题
```text

---

# 五十八、课后任务五：跑通 PDF 解析
要求：

```
1. 运行 scripts/test_doc40_05_parse_pdf.py
2. 查看 page_number
3. 查看 elements
4. 思考扫描版 PDF 为什么会解析为空
```text

---

# 五十九、课后任务六：跑通目录批量解析
要求：

```
1. 运行 scripts/test_doc40_06_parse_directory.py
2. 查看 total / success / failed
3. 查看每个文档的 status
4. 增加一个不支持的文件类型再测试
```text

---

# 六十、课后任务七：扩展 CSV Parser
要求新增：

```
CsvDocumentParser
```text

要求：

```
1. 支持 .csv 文件
2. 每一行转成一个 ParsedElement
3. element_type 使用 table
4. metadata 里保存 row_index
5. 注册到 ParserFactory
```text

---

# 六十一、课后任务八：增加解析质量检查
要求实现：

```
validate_parsed_document(document: ParsedDocument) -> list[str]
```text

检查：

```
1. text 是否为空
2. elements 是否为空
3. text 长度是否过短
4. 是否有乱码
5. PDF 是否 need_ocr
```text

---

# 六十二、课后任务九：接入项目三数据库
要求：

```
1. 创建 knowledge_documents 表
2. 创建 knowledge_document_elements 表
3. 解析完成后写入 document 记录
4. elements 写入元素表
5. 保存 parse_status 和 errors
```text

---

# 六十三、课后任务十：设计异步解析流程
要求画出：

```
上传文件
 ↓
写入 knowledge_documents status=uploaded
 ↓
后台任务解析
 ↓
解析成功 status=parsed
 ↓
解析失败 status=failed
 ↓
需要 OCR status=need_ocr
```text

---

# 六十四、本章总结
## 【重点内容】
好了，到这里，第 40 章我们就讲完了。

这一章我们讲的是企业文档解析。

大家一定要记住：

```
RAG 的第一步不是向量数据库，
而是把企业文档稳定解析成结构化文本。
```text

这一章我们做了：

```
TXT 解析
Markdown 解析
HTML 解析
Word DOCX 解析
PDF 解析
目录批量解析
上传解析接口
```text

我们还设计了统一结构：

```
ParsedDocument
ParsedElement
ParseStatus
```text

这样后面的 Chunk、Embedding、Retriever 都可以基于统一结构继续处理。

最后再强调几个关键点：

```
1. PDF 不一定能直接解析，扫描件要 OCR
2. 表格不要轻易丢弃
3. metadata 一定要从解析阶段开始保存
4. 文档权限和版本要尽早进入 metadata
5. 解析失败不能静默吞掉，要有 status 和 errors
6. 大文件解析建议异步化
```text

文档解析做不好，后面 RAG 很难准。

文档解析做扎实，后面的 Chunk 和向量入库才有基础。

---

```

---

> [!success] 一句话带走
> ==文档解析的目标不是读出文字，而是读出「带元数据的、结构统一的文字」。==

> [!quote] 关于本文档
> 由原始讲义 `第 40 章｜企业文档解析.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
