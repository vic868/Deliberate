/**
 * Python 3D 知识沙盘场景
 * 组织主线：一段代码的运行之旅 —— 源码 → 词法/语法分析 → 字节码 → PVM 解释器 → 对象/内存 → GIL → 标准库/扩展
 * 数据来源：17-FastAPI、6-ai 等 Python 相关笔记与通用运行机制
 */
export const PYTHON_SCENE = {
  meta: {
    id: 'python-core',
    title: 'Python 运行机制与数据科学',
    subtitle: '源码解析 / 字节码 / PVM / 对象模型 / 引用计数+GC / GIL / 装饰器·生成器',
  },
  zones: [
    { id: 'z_compile', name: '① 编译前端', x: -15.0, z: -2.4, w: 4.6, d: 8.4, color: '#4b8bbe' },
    { id: 'z_pvm', name: '② 解释执行层', x: -5.8, z: -3.0, w: 10.4, d: 9.2, color: '#38bdf8' },
    { id: 'z_obj', name: '③ 对象与内存层', x: 5.8, z: -3.0, w: 9.4, d: 9.2, color: '#22c55e' },
    { id: 'z_eco', name: '④ 并发与生态层', x: 0.0, z: 6.3, w: 18.0, d: 5.6, color: '#a855f7' },
  ],
  nodes: [
    {
      id: 'source', name: '源码 .py', zone: 'z_compile', pos: [-15.0, 1.0, -2.4],
      modelType: 'holo_screen', color: '#4b8bbe', protocol: 'CPython 编译流程',
      metaphor: '写好的剧本',
      role: 'Python 是解释型语言，但 CPython 执行前会先把源码编译成字节码。.py 文件运行时经历词法分析、语法分析生成 AST，再编译成字节码。',
      params: '.py · py_compile · __pycache__',
      pitfalls: '解释型不等于不编译，只是编译成字节码而非机器码；.pyc 缓存字节码加速启动。',
      voiceText: 'Python源码先被编译成字节码，再交给虚拟机执行。',
    },
    {
      id: 'parser', name: '词法/语法分析', zone: 'z_compile', pos: [-12.0, 1.0, -5.2],
      modelType: 'chip_router', color: '#3b82c4', protocol: 'tokenize → AST',
      metaphor: '把剧本拆成词句和情节树',
      role: '词法分析把源码切成 token，语法分析按语法规则构造 AST（抽象语法树）。语法错误在这一阶段被捕获。',
      params: 'tokenize · ast · compile()',
      pitfalls: '缩进是语法的一部分（用 INDENT/DEDENT token）；语法错误在执行前就能发现。',
      voiceText: '词法分析切token，语法分析构造AST。',
    },
    {
      id: 'bytecode', name: '字节码 Code Object', zone: 'z_compile', pos: [-8.0, 1.05, -5.2],
      modelType: 'disk_stack', color: '#0ea5e9', protocol: 'code object · co_code',
      metaphor: '给演员的台词提词卡',
      role: 'AST 被编译成 code object，包含字节码指令、常量表、变量名表。字节码是 Python 虚拟机能理解的指令序列，缓存在 __pycache__/.pyc。',
      params: 'dis 模块 · co_consts · co_names · .pyc',
      pitfalls: '可用 dis.dis() 查看字节码理解代码行为；.pyc 与 Python 版本相关，版本不符会重新编译。',
      voiceText: 'AST编译成code object，里面是虚拟机指令。',
      subModules: [
        { id: 'b-dis', name: 'dis 反汇编', role: '查看字节码', detail: 'dis 模块把 code object 反汇编成人类可读指令，是理解 Python 底层行为利器。', params: 'dis.dis(func)', color: '#7dd3fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'pvm', name: 'PVM 虚拟机', zone: 'z_pvm', pos: [-4.0, 1.05, -5.2],
      modelType: 'turbine_ring', color: '#38bdf8', protocol: '栈式虚拟机 · eval loop',
      metaphor: '按提词卡表演的演员',
      role: 'Python 虚拟机（PVM）是 CPython 的解释核心，它逐条执行字节码指令，用一个求值循环配合栈完成计算、跳转、函数调用。',
      params: 'ceval.c · eval loop · 指令指针',
      pitfalls: '纯 Python 循环慢是因为每条字节码都要解释；用内置函数/C 扩展可绕过解释开销。',
      voiceText: 'PVM用求值循环逐条执行字节码指令。',
    },
    {
      id: 'frame', name: '栈帧与命名空间', zone: 'z_pvm', pos: [-5.8, 1.0, -0.6],
      modelType: 'glass_pod', color: '#0ea5e9', protocol: 'frame · locals/globals',
      metaphor: '每次调用的临时工作台',
      role: '每次函数调用创建一个栈帧，存局部变量、值栈和指令指针。LEGB 规则决定变量查找顺序：Local→Enclosing→Global→Builtin。',
      params: 'frame · f_locals · f_globals · LEGB',
      pitfalls: '闭包变量在 enclosing 作用域查找；global 声明才能修改全局；可变默认参数会共享（经典坑）。',
      voiceText: '栈帧保存局部变量，变量按LEGB顺序查找。',
    },
    {
      id: 'object', name: '对象模型', zone: 'z_obj', pos: [4.0, 1.05, -5.2],
      modelType: 'crystal_core', color: '#22c55e', protocol: '一切皆对象 · PyTypeObject',
      metaphor: '万物皆有身份与类型',
      role: 'Python 中一切皆对象，每个对象有身份(id)、类型(type)、值。类型本身也是对象。对象分为可变（list/dict/set）与不可变（int/str/tuple）。',
      params: 'id() · type() · __dict__ · 可变/不可变',
      pitfalls: '可变对象作为默认参数会共享；is 比较身份、== 比较值；小整数与短字符串有缓存池。',
      voiceText: 'Python一切皆对象，有身份、类型和值，分可变与不可变。',
      subModules: [
        { id: 'o-mutable', name: '可变 vs 不可变', role: '是否可原地修改', detail: 'list/dict/set 可变，int/str/tuple 不可变；不可变对象运算会创建新对象。', params: 'hash()', color: '#86efac', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'refcount', name: '引用计数与 GC', zone: 'z_obj', pos: [8.6, 1.0, -5.2],
      modelType: 'disk_stack', color: '#16a34a', protocol: 'refcount + 分代 GC',
      metaphor: '按借还次数回收内存',
      role: 'CPython 主用引用计数管理内存，引用归零立即释放；辅以分代 GC 用标记-清除处理循环引用。sys.getrefcount 可查看引用数。',
      params: 'sys.getrefcount · gc 模块 · 分代阈值',
      pitfalls: '循环引用靠分代 GC 清理；__del__ 与循环引用组合复杂；引用计数有原子开销。',
      voiceText: '引用计数归零立即释放，分代GC处理循环引用。',
    },
    {
      id: 'gil', name: 'GIL 全局解释器锁', zone: 'z_obj', pos: [6.2, 1.0, -0.6],
      modelType: 'chip_router', color: '#f59e0b', protocol: 'Global Interpreter Lock',
      metaphor: '一次只允许一人改同一本账',
      role: 'GIL 保证同一时刻只有一个线程执行 Python 字节码，保护解释器内部状态。因此 CPU 密集型多线程无法利用多核，需多进程或 C 扩展释放 GIL。',
      params: 'GIL · threading · multiprocessing',
      pitfalls: 'IO 密集型多线程有效（等待时释放 GIL）；CPU 密集型用多进程；3.13 起有自由线程实验模式。',
      voiceText: 'GIL让同一时刻只有一个线程执行字节码，CPU密集用多进程。',
    },
    {
      id: 'decorator', name: '装饰器与生成器', zone: 'z_eco', pos: [-6.0, 1.0, 6.3],
      modelType: 'glass_pod', color: '#a855f7', protocol: '@decorator / yield',
      metaphor: '给函数加外挂 / 按需产出的流水线',
      role: '装饰器用闭包在不改原函数的前提下增强功能；生成器用 yield 惰性产出值，节省内存，是协程与迭代的基础。',
      params: '@wraps · yield · 迭代器协议',
      pitfalls: '装饰器要用 functools.wraps 保留元信息；生成器惰性求值，只在迭代时才执行。',
      voiceText: '装饰器增强函数，生成器惰性产出值节省内存。',
      subModules: [
        { id: 'd-wrap', name: 'functools.wraps', role: '保留元信息', detail: 'wraps 复制原函数的 __name__/__doc__，避免装饰器覆盖元信息。', params: '@wraps(func)', color: '#c084fc', offset: [-1.5, 2.3, -0.8] },
      ],
    },
    {
      id: 'async', name: 'asyncio 协程', zone: 'z_eco', pos: [-1.5, 1.0, 6.3],
      modelType: 'turbine_ring', color: '#c084fc', protocol: '事件循环 / await',
      metaphor: '一个人高效处理多件等待的事',
      role: 'asyncio 用单线程事件循环 + 协程实现并发，遇到 await 让出控制权，适合 IO 密集型高并发（如 FastAPI）。',
      params: 'async/await · event loop · Task',
      pitfalls: '协程里不能有阻塞操作，否则阻塞整个事件循环；CPU 密集任务丢到线程池。',
      voiceText: 'asyncio用事件循环加协程，适合IO密集型高并发。',
    },
    {
      id: 'ext', name: 'C 扩展与生态', zone: 'z_eco', pos: [4.5, 1.0, 6.3],
      modelType: 'disk_stack', color: '#818cf8', protocol: 'ctypes / Cython / NumPy',
      metaphor: '请外援干重活',
      role: 'Python 通过 C 扩展突破性能瓶颈：NumPy/Pandas 底层是 C，Cython 把 Python 编译成 C，ctypes 调用动态库。科学计算生态建立在此基础上。',
      params: 'NumPy · Pandas · Cython · C API',
      pitfalls: 'C 扩展与 Python 版本 ABI 相关；向量化运算比 Python 循环快几个数量级。',
      voiceText: 'C扩展和向量化让Python能干高性能计算的活。',
    },
  ],
  edges: [
    ['source', 'parser', '#4b8bbe'],
    ['parser', 'bytecode', '#0ea5e9'],
    ['bytecode', 'pvm', '#38bdf8'],
    ['pvm', 'frame', '#0ea5e9'],
    ['pvm', 'object', '#22c55e'],
    ['object', 'refcount', '#16a34a'],
    ['object', 'gil', '#f59e0b'],
    ['frame', 'decorator', '#a855f7'],
    ['decorator', 'async', '#c084fc'],
    ['async', 'ext', '#818cf8'],
  ],
  scenarios: [
    {
      id: 'py-v1', name: 'v1.0 一段代码的运行之旅',
      aiSummary: '演示源码经词法语法分析、编译成字节码、PVM 执行、对象创建与内存管理的完整过程。',
      steps: [
        { from: 'source', to: 'parser', badge: '① 解析', title: '1. 词法语法分析生成 AST', desc: '源码切成 token，按语法构造抽象语法树。', voice: '源码被解析成语法树。' },
        { from: 'parser', to: 'bytecode', badge: '② 编译', title: '2. 编译成字节码', desc: 'AST 编译成 code object，缓存为 .pyc 加速下次启动。', voice: 'AST被编译成字节码。' },
        { from: 'bytecode', to: 'pvm', badge: '③ 执行', title: '3. PVM 逐条执行字节码', desc: '求值循环配合栈逐条执行指令，函数调用创建栈帧。', voice: 'PVM逐条执行字节码。' },
        { from: 'pvm', to: 'object', badge: '④ 对象', title: '4. 创建对象并管理内存', desc: '执行中创建的对象由引用计数管理，循环引用交给分代 GC。', voice: '创建对象并由引用计数管理。' },
      ],
    },
    {
      id: 'py-v2', name: 'v2.0 GIL 与并发选择',
      aiSummary: '演示 GIL 对多线程的限制，以及如何按任务类型选择多线程、多进程或协程。',
      steps: [
        { from: 'pvm', to: 'gil', badge: '① 限制', title: '1. GIL 限制多核', desc: '同一时刻只有一个线程执行字节码，CPU 密集型多线程无法用多核。', voice: 'GIL限制同时只有一个线程执行。' },
        { from: 'gil', to: 'async', badge: '② IO 密集', title: '2. IO 密集用协程/线程', desc: 'await 或 IO 等待时释放 GIL，asyncio 单线程高效并发。', voice: 'IO密集用协程并发。' },
        { from: 'gil', to: 'ext', badge: '③ CPU 密集', title: '3. CPU 密集用多进程/扩展', desc: '多进程绕开 GIL，或用 NumPy/C 扩展释放 GIL 做重计算。', voice: 'CPU密集用多进程或C扩展。' },
      ],
    },
  ],
  cheatsheet: [
    { title: '并发方案选择', headers: ['场景', '方案', '原因'], rows: [
      ['IO 密集', 'asyncio / 多线程', '等待时释放 GIL'],
      ['CPU 密集', '多进程 / C 扩展', '绕开 GIL 用多核'],
      ['重计算', 'NumPy / Cython', '向量化 / 编译加速'],
    ] },
    { title: '对象与内存', headers: ['概念', '说明'], rows: [
      ['引用计数', '归零立即释放'],
      ['分代 GC', '标记-清除处理循环引用'],
      ['可变对象', 'list/dict/set'],
      ['不可变对象', 'int/str/tuple'],
    ] },
    { title: '易混概念', text: '解释型不等于不编译，CPython 会先编译成字节码。GIL 只让一个线程执行字节码，但 IO 等待会释放。is 比较身份、== 比较值。可变默认参数是经典陷阱。' },
  ],
  quizzes: [
    { q: '1. CPU 密集型任务在 Python 中应优先用？', opts: ['多线程', '多进程或 C 扩展'], ans: 1, highlightNodeId: 'gil', exp: 'GIL 限制多线程利用多核，CPU 密集用多进程或释放 GIL 的扩展。' },
    { q: '2. Python 字节码缓存在哪？', opts: ['__pycache__/.pyc', '内存中不落盘'], ans: 0, highlightNodeId: 'bytecode', exp: '字节码缓存为 .pyc 文件放在 __pycache__ 目录，加速启动。' },
    { q: '3. 循环引用靠什么回收？', opts: ['引用计数', '分代 GC 标记-清除'], ans: 1, highlightNodeId: 'refcount', exp: '引用计数无法处理循环引用，需分代 GC 的标记-清除。' },
    { q: '4. 装饰器要用 wraps 的原因是？', opts: ['让装饰器生效', '保留原函数元信息'], ans: 1, highlightNodeId: 'decorator', exp: 'functools.wraps 复制 __name__ 等元信息，避免被装饰器覆盖。' },
  ],
}

export default PYTHON_SCENE
