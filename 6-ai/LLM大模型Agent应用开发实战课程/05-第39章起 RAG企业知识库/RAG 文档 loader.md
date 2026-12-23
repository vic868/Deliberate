|**分类**|**格式 / 数据源**|**常用 Loader**|**核心特点与适用场景**|
|---|---|---|---|
|**PDF 文档**|常规文本 PDF|`PyMuPDFLoader`|解析速度快，保留较丰富的元数据（页码、坐标等），通用首选。|
||简单纯文本 PDF|`PyPDFLoader`|最基础轻量，按页切分，适合结构简单的纯文本 PDF。|
||含表格/复杂排版 PDF|`PDFPlumberLoader`|表格和排版还原能力较强，适合财报、合同、说明书。|
||复杂版面 / 混合 PDF|`UnstructuredPDFLoader`|按标题、段落、表格等元素拆解，支持开启 OCR 处理扫描件。|
||大批量常规 PDF|`PyPDFium2Loader`|速度极快、内存占用低，适合高吞吐离线批处理。|
||扫描件 / 纯图片 PDF|`RapidOCRPDFLoader`|结合 OCR 提取图片中的文字；极复杂文档（公式/双栏）生产环境常用 MinerU、Docling 或 LlamaParse 转 Markdown。|
|**文本与标记**|TXT / 纯文本|`TextLoader`|最基础轻量，直接读取本地纯文本文件（注意指定 `encoding="utf-8"`）。|
||Markdown (`.md`)|`UnstructuredMarkdownLoader`|支持按标题层级和段落结构解析。|
|**办公与结构化**|Word (`.docx`)|`Docx2txtLoader` / `UnstructuredWordDocumentLoader`|前者轻量快速；后者能保留更多文档层级结构。|
||PPT (`.pptx`)|`UnstructuredPowerPointLoader`|提取幻灯片文本与结构内容。|
||Excel (`.xlsx`)|`UnstructuredExcelLoader`|解析表格内容，支持提取单元格与工作表结构。|
||CSV (`.csv`)|`CSVLoader`|默认按行生成 Document，适合结构化数据检索。|
||JSON (`.json`)|`JSONLoader`|支持 `jq` 语法精准提取指定字段与元数据。|
|**批量加载**|本地文件夹|`DirectoryLoader`|包装器，支持通配符（如 `**/*.pdf`）、指定 `loader_cls` 及多线程加载。|
|**网页与在线**|静态 HTML 网页|`WebBaseLoader`|基于 `BeautifulSoup`，抓取速度快，适合无 JS 渲染的静态页。|
||动态渲染网页 (SPA)|`PlaywrightURLLoader` / `SeleniumURLLoader`|基于无头浏览器，适合需要执行 JavaScript 才能加载内容的页面。|
||多层级站点|`RecursiveUrlLoader` / `SitemapLoader`|前者按深度递归抓取子页面；后者直接解析 `sitemap.xml` 抓全站。|
||现代网页清洗|`FirecrawlLoader` / `JinaReader`|自动去除广告与导航栏，直接输出干净的 Markdown。|
|**平台与代码**|知识库平台|`NotionDBLoader` / `ConfluenceLoader` / `GoogleDriveLoader`|直接对接团队文档库（国内常用飞书、语雀等社区集成）。|
||代码仓库|`GitLoader` / `GithubFileLoader`|加载本地或远程 Git 仓库源码，支持按分支和文件后缀过滤。|
|**多媒体与库**|音视频 / 图片|`YoutubeLoader` / `UnstructuredImageLoader`|分别用于提取视频字幕和图片 OCR 文字。|
||关系型数据库|`SQLDatabaseLoader`|直接执行 SQL 将 MySQL/PostgreSQL 查询结果转为 Document。|