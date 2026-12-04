---
id: codewave
order: 1
name: CodeWave 智能研发平台
start: 2023-02
end: null
tagline: CodeWave 平台的 SDD Agent 编排，与服务端 / 制品体系。
stats:
  - { value: '12 万行', label: SDD 生成代码, note: 72 个 Spec · 零人工 }
  - { value: '10s → 4.7s', label: IDE 初始化 LCP p75, note: 内存异常 -50%+ }
  - { value: '23s → 4s', label: 100 页构建耗时, note: Vite → Rspack }
  - { value: '2.6MB → 881KB', label: 基础库产物体积, note: '-70%' }
highlights:
  - 规范驱动的 SDD Agent：EARS / Code2Spec 把需求与存量代码转成可校验 Spec，wave-agent 完成 12 万行代码、72 个 Spec、零人工
  - IDE 性能治理：初始化 10s → 4.7s、内存异常 -50%+、模拟操作时长 6h → 12h、告警 -40%+
  - Generator多种形态：平台node服务、CLI 本地命令行工具
  - 工程化：100 页构建 23s → 4s；基础库 2.6MB → 881KB（-70%）；本地 SDK 缓存命中 0.3s
---

# CodeWave 智能研发平台

CodeWave 是网易智企的低代码智能研发平台：以 NASL DSL 为核心，由可视化 IDE 编排页面、逻辑、数据与流程，经翻译器与生成器产出「制品」与「源码」两种交付形态。平台之上是 CodeWave SDD（低码）：把自然语言需求转成可执行、可验收的规范，再由 Agent 生成 NASL 应用。

## CodeWave SDD · 背景与挑战

- **AI Coding 的三重隐患**：代码质量不可控（风格 / 架构混乱，国外技术栈与国内企业环境不匹配）；代码不可维护（改一个 Bug 引入三个，Debug 依赖反复对话与人工回归）；业务理解泛而不精（提示词微小变化导致结果偏移）
- **SDD 本身也有边界**：自然语言 Spec 难统一、复杂 Spec 模型读不懂、编写成本高；Spec 规模膨胀后变成复杂长程任务，一个节点出错可能导致后续崩塌
- **企业存量与多端现实**：业务逻辑散落在需求 / 设计 / 接口文档和 Wiki，文档与代码常不一致；PC / H5 的端、菜单、路由容易在生成后结构漂移，新老应用都需要规范可复用、可校验

## CodeWave SDD · 亮点与成果

- **路径升级**：Prompt → Requirements → Design → Tasks → Code，替代 Vibe Coding 的 Prompt → Code；产品上落为「PRD 解析 → 规范需求拆解 → 技术设计 → 云端任务执行」四步，人机协同、步进确认
- **需求标准化 + 可控底座**：EARS 语法（前提 / 触发 / 系统 / 响应）消除模糊词、明确触发条件、拆分复合需求、量化非功能需求；Code2Spec 把存量代码逆向成标准 Spec；NASL 统一 DSL、技术栈与产物；wave-agent 以 SDD 完成 12 万行代码、72 个 Spec、零人工代码
- **harness工程**：围绕「规范、控制、验证」构建 Workflow + Skill / Sub Agent 的混合编排、原子任务管理、按需知识检索与轻量沙箱，让长程生成过程可干预、可恢复、可验证
- **PC / H5 双端一次对齐**：端、菜单、路由在规范阶段统一建模，减少生成后结构漂移；已有应用的菜单 / 路由约束在需求阶段注入

## CodeWave SDD · 技术方案

> SDD 把自然语言需求变成可执行、可校验的规范：澄清 → 规范需求 / 原型 → 技术设计 → 任务拆分 → 生码 → 验收；服务端由沙箱与 Speckit 编排层组成。

#### 技术架构

<!-- site:figure codewave-sdd-arch -->

```mermaid
flowchart TB
  subgraph Client["低码设计器"]
    Chat["对话 / 规格评审"]
    TaskView["任务视图 / Diff"]
    Snapshot["快照 / 回滚"]
    ClientSDK["会话 / 文件 / 快照客户端"]
  end

  subgraph Input["需求输入与标准化"]
    PRD["PRD / 设计稿 / 存量代码"]
    Parse["文档解析 / 多模态识别"]
    EARS["EARS 标准化 / Code2Spec"]
  end

  subgraph Sandbox["Wave Sandbox + Bubblewrap（SDD 执行沙箱）"]
    API["命令 / API 层"]
    subgraph Speckit["Speckit 编排层"]
      Stage["阶段配置<br/>specify / plan / tasks / build"]
      Design["技术设计 / API Contract / 依赖分析"]
      Executor["执行器<br/>串行 / 并行 / 重试"]
      Checker["Checker<br/>阶段校验 / NASL Checker"]
      TaskMgr["任务管理器<br/>原子任务"]
    end
    Agent["wave-agent 运行时<br/>Workflow / Sub Agent / 模型路由"]
    Validate["Validate_nasl / Hooks"]
    Runtime["沙箱运行时<br/>文件 / 命令 / 端口 / 预览"]
  end

  subgraph Platform["平台服务"]
    Storage["NASL Storage"]
    ModelGW["模型网关"]
    Knowledge["知识中心<br/>QueryKnowledge / Compound"]
    TestSvc["自动化测试 / 修复"]
    Benchmark["Benchmark / 模型评测"]
  end

  Chat --> ClientSDK
  TaskView --> ClientSDK
  Snapshot --> ClientSDK
  ClientSDK <-->|"WebSocket / HTTP"| API
  PRD --> Parse --> EARS --> Stage
  API --> Stage
  Stage --> Design --> Executor
  Executor --> Agent
  Executor --> Checker
  TaskMgr --> Executor
  Agent --> Runtime
  Agent <--> ModelGW
  Agent <--> Knowledge
  Runtime <--> Storage
  Runtime --> Validate
  Validate --> App["NASL 应用 / 预览"]
  Validate --> TestSvc
  TestSvc --> Agent
  TestSvc --> Benchmark
  TaskMgr <--> TestSvc
```

需求先经解析与 EARS / Code2Spec 标准化，再由 Speckit 编排、wave-agent 执行，最后用 Validate_nasl / NASL Checker 与 Benchmark 验证；平台服务提供存储、模型、知识与测试能力。

### 规范驱动的 Agent 编排

- **规范即契约**：需求、设计、任务分阶段落盘，下游只读上游产物，不依赖对话历史传递事实；每阶段有 checker，错误不向下游传播
- **阶段化、可恢复**：阶段 = 模板 + 脚本 + 校验；支持串行 / 并行调度、失败重试与状态恢复，产物可复现、可验收
- **确定性与模型分工**：建目录、状态推进、字段校验、任务图由平台脚本 / 服务执行；模型只负责需求理解、方案设计与代码生成，减少不确定性
- **沙箱与快照**：沙箱提供文件同步、命令执行、端口监听与预览 / 测试隔离；快照 / 回滚支撑「未确认变更」可撤销，失败可恢复
- **对话式设计器与澄清**：低码设计器承载对话、规格评审、任务视图、Diff 与快照回滚，文件 / 沙箱 / 会话状态统一管理；需求 / 选型通过选项式提问确认并落盘，避免模型臆测
- **按阶段路由模型**：设计、实现、通用阶段分别选模型，在质量、时延与成本之间取平衡

### harness 工程

- **需求标准化与解析**：EARS 把模糊需求转成可测试的规范表达（前提 / 触发 / 系统 / 响应）；Code2Spec 对存量代码做源码解读并生成标准 Spec，固化接口契约；上百页 PRD 先结构化解析与多模态识别，再用 Sub Agent 并发提取大纲、关联和术语，最后按模块展开细节
- **技术设计与契约**：自动完成应用架构、数据建模、组件匹配与 UI 规范；用 API Contract 固化接口定义，页面与逻辑按同一契约生成；模块依赖、共享实体、循环依赖统一分析后再 review
- **过程可控**：核心流程用 Workflow 保证稳定，每个 Skill 对应独立 Sub Agent 隔离上下文；任务管理器把生成拆成原子任务，独立上下文、可暂停、可重试、可人工干预；状态通过文件共享，失败可从断点恢复
- **知识工程**：QueryKnowledge 按需检索 NASL 私有知识，避免全量塞入上下文；Compound 以 Plan → Work → Review → Compound 循环把解决问题结构化沉淀，让 Agent 越跑越准
- **结果可验证**：NASL 生成后必须通过 Validate_nasl，Hooks 强制触发 NASL Checker；全流程 Benchmark 覆盖需求处理、技术设计、NASL 生成，Badcase 持续回流
- **安全执行**：基于 Linux Bubblewrap 的轻量沙箱，PID / Mount / Net 隔离，无需 root、毫秒级启动

### 低码关键设计

- **双端规范一次对齐**：PC / H5 的端、一级功能、路由 title 在同一套 levels 坐标下建模，已有应用的菜单 / 路由约束在需求阶段注入
- **阶段即配置**：specify / plan / tasks / implement 由模板 + 脚本 + 校验组成；阶段配置按版本 / 双端组合复用，避免为每个版本 fork 一套流程
- **规范可追溯**：frontends / menus / routes / requirements 作为阶段契约，逐阶段校验，错误不向下游传播
- **生成与验收闭环**：任务执行 → NASL 页面 / 逻辑 / 流程生成 → 自动化测试 + 修复闭环；阻塞用例修复后重测，问题收敛在交付前
- **存量与增量**：应用同步 / 合并 / 修改，规范与代码持续演进

## CodeWave SDD · 价值

- **从「生成快」到「交付稳」**：代码质量可控、可维护、业务理解对齐；企业级要的是「可预期的 80 分」，而不是「偶尔 100 分、偶尔 30 分」
- **降熵**：EARS、交互稿、代码约束逐层降低混乱度；Spec-Driven 负责「想清楚再做」，harness工程负责「做的过程中可控」，可视化平台负责「做完可管理、可协作、可持续」
- **效率可度量**：`E=(M-T)/M` 衡量「AI + 人」的组合效率
- **多端一致性**：PC / H5 的端、菜单、路由在规范阶段一次对齐，减少结构漂移与生成后联调

## CodeWave · 背景与挑战

- **大规模应用的性能瓶颈**：复杂应用达到 100+ 页面、2000+ 事件逻辑、500+ 接口、120+ 库表，NASL 节点 15w+；Web IDE 初始化 10s+、拖拽与属性面板卡顿、内存占用超过 4GB 导致浏览器崩溃、发布 / 导出 3min+
- **LS 是核心，也是负载大头**：NASL Server 内置在浏览器中，需要全量 NASL 数据支撑从 SQL → 服务端接口 → 页面 → 组件 → 数据源 → 子组件的全链路引用与类型推导；当前默认直接在 NASL 语法树上做增量类型检查（不再全量生成 TS），复杂应用要在客户端维持上万节点、数百 OQL 的关联检查，CPU / 内存开销极大；只有开启可选 tsserver 时才生成上千 TS File
- **内存热点**：Vue2 响应式的元数据开销、TS File / AST / SourceMap、前端翻译文本常驻内存，以及全局变量、闭包、定时器、事件监听、DOM 引用、循环引用等内存泄漏
- **耗时热点**：静态资源与依赖库加载、NASL 接口请求、发布上下文组装、服务端翻译、全量类型标注，都是长耗时环节

## CodeWave · 亮点与成果

- **性能治理方法**：把 IDE 初始化、编辑、发布 / 导出三条链路拆成内存与耗时明细，定位 Vue2 响应式、TS File / SourceMap、前端翻译、内存泄漏等热点，按网络 → 内存 → 架构 → 产品分层优化
- **内存优化**：IDE 内核升级 Vue3（Proxy）替换 Vue2 响应式；NASL 实例精简（concept 用类名、空属性不初始化）；SourceMap 只保留 offset、去掉节点级 code；治理 ElementPlus / Vue3 已知泄漏，Heap Snapshot + Performance 定位，并规划用 Composable 统一封装定时器与事件监听
- **耗时与架构优化**：CDN / Gzip / 缓存、请求合并、懒加载 / 拆包 / 虚拟滚动；时间分片从 requestAnimationFrame 演进到 Generator Function + 自定义帧同步；客户端缓存；跨端发布 / 导出（nasl-generator-fe 服务端）、快捷预览（按页拆包，秒级）、极速开发模式（LS 按需初始化，复杂度 -80%）
- **结果**：线上初始化内存异常 -50%+；模拟操作时长 6h → 12h（+100%）；初始化 LCP p75 10s → 4.7s（+100%）；异常告警 -40%+；大应用从卡顿 / 崩溃到稳定，快捷预览到秒级

## CodeWave · 技术方案

#### 技术架构

<!-- site:figure codewave-arch -->

```mermaid
flowchart TB
  subgraph IDE["IDE 层"]
    Designer["可视化 IDE<br/>页面 / 逻辑 / 数据 / 流程"]
    NASL["NASL SDK / Object Model"]
    LSP["Language Server"]
  end

  subgraph Gen["翻译 / 生成层"]
    Translator["前端翻译器"]
    Generator["统一生成器<br/>IR / 路由 / JSX / React"]
    Template["模板 / 依赖 / 版本"]
  end

  subgraph Artifact["运行时 / 制品层"]
    Runtime["运行时框架"]
    Components["PC / H5 组件库"]
    Build["构建产物<br/>Vue3 / Rspack / Vue2 Runtime"]
  end

  subgraph Delivery["交付服务"]
    Service["Generator 服务<br/>多版本 / Worker / 队列 / SDK"]
    CLI["CLI 本地编译"]
    Export["平台导出 / 源码发布"]
  end

  subgraph Infra["基础设施"]
    Storage["NASL Storage / 对象存储"]
    Deps["tarball 依赖 / lockfile"]
  end

  Designer <--> LSP
  Designer --> NASL
  NASL --> Translator --> Generator
  Generator --> Template
  Generator --> Build
  Runtime --> Build
  Components --> Build
  Service --> Generator
  Service --> CLI
  Service --> Mini
  Service --> Export
  Storage --> Service
  Deps --> Service
```

> 架构分四层：IDE 负责可视化编排与类型检查；翻译 / 生成层把 NASL 转成前端代码；运行时 / 制品层承载应用执行；交付服务统一支撑平台导出、CLI 与小程序；底层由 NASL Storage 与依赖体系支撑。

### NASL 与 IDE

- **NASL SDK / Object Model**：把 NASL 语法树封装成可增删改查的对象模型，提供编译、实体拖拽、树遍历等能力；IDE 与生成服务共用同一套模型
- **可视化 IDE**：页面、逻辑、数据、流程的统一编排入口；画布操作落到 NASL Object Model，支撑可视化搭建与源码导出
- **前端翻译器与统一生成器**：NASL → 前端应用代码；统一生成器按 IR、路由、JSX、React、微前端等插件分层，IDE 预览与源码导出复用同一条链路
- **Language Server（NASL Server）**：内置在浏览器中的 App 级 NASL 语言服务，默认直接在 NASL 语法树上做全链路类型推导、查找引用与批量修改（tsserver 为可选路径），覆盖实体 / 数据结构 / 枚举 → SQL → 服务端接口 → 页面 → 组件 → 数据源 → 子组件

### 性能与 LS 优化

- **内存治理**：IDE 内核升级 Vue3，用 Proxy 替代 Object.defineProperty，减少响应式元数据与深度劫持开销；NASL 实例 concept 用类名、空属性不初始化，测试总内存 1764 → 1533 MB；SourceMap 去掉行列号（44w 节点省约 40MB）、去掉节点级 code（26w 节点省约 200MB）
- **内存泄漏治理**：针对 ElementPlus < 2.8.0、Vue3 < 3.3.6 等已知泄漏，用 Heap Snapshot 查引用、Performance 看 GC 趋势；统一治理全局变量、闭包、定时器、事件监听、eventBus、DOM 引用、循环引用，并规划用 Composable 封装
- **耗时与调度**：CDN / Gzip / Cache-Control、请求合并、懒加载 / 8M 拆包 / 虚拟滚动；时间分片从 requestAnimationFrame（24ms 帧预算 + 滑动窗口）演进到 Generator Function + 自定义帧同步，避免长任务阻塞主线程；客户端按时间戳缓存全量 NASL
- **LS 与跨端**：语言服务默认在 NASL 语法树上做增量类型检查，按需把页面纳入检查范围；历史 tsserver 路径下 TS File 1384 → 1250、TS Node / NASL 关联处理降低约 80%；跨端发布 / 导出用 nasl-generator-fe 服务端承接，绕开浏览器 4GB 限制；快捷预览按页面拆包，仅改样式可做到秒级

### Generator 与制品 / 源码交付

- **一套核心，多种形态**：平台导出、CLI 本地编译，减少翻译器重复实现
- **多版本兼容**：覆盖 NASL 2.11 → 4.5，版本化依赖 + 升级脚本；升级器按旧 / 新节点版本分别处理，避免在主流程堆版本分支
- **私有化离线交付**：依赖预取 + tarball 固化，客户现场不依赖外网，install 秒级完成，减少交付阻塞与下游工单
- **长任务隔离**：代码生成 / 导出进 Worker，发布任务进队列；核心编译逻辑打成 SDK，通过 Unix socket 调用，命中缓存约 0.3s

### 运行时与工程化

- **运行时与组件库**：运行时框架承载 NASL 应用的页面 / 逻辑 / 流程执行；PC / H5 基础组件库同时服务可视化搭建与源码导出，组件配置类型化后接入 LSP
- **Vue3 + Rspack**：完成 Vue3 源码工程化落地，复用 Vue2 的 NASL 翻译能力（节点适配 ≤10%）；100 页构建 23s → 4s；页面 50 → 100 时 Vite +2s、Rspack +0.5s；单页快捷发布用增量构建 + SWC 按需引入，未变更页 hash 不变
- **Vue2 运行时模块化**：类 Webpack runtime，模块注册 / 缓存 / chunk 按需加载；页面按 chunkId + contentHash 拆包，单页增量发布只覆盖变更页；产物回到 `<script>` 标准加载，摆脱 fetch + new Function 的 CORS / CSP 限制
- **代码规范与翻译器插件**：内置 ESLint / Stylelint / Prettier 基线，自研 eslint-plugin-lcap / stylelint-config-lcap；翻译器插件机制（翻译钩子 + 文件生成钩子）覆盖约 55% 定制需求
- **依赖治理与基础库**：tarball + 对象存储替代 npm 包管理，lockfile 预固化 + 构建期 pnpm fetch，离线 install 秒级；PC / H5 基础库合并 Monorepo，产物 UMD / ESM / CJS，体积 2.6MB → 881KB（-70%）

### 设计取舍

- **一条生成流水线**：NASL 编译 → 前端模型 → 代码生成 → 模板处理 → 依赖安装 → lint / format → 打包 / 发布，每步输入输出明确
- **版本是一等公民**：按版本做依赖别名，旧版本通过 prepare / upgrade 脚本迁移
- **离线优先**：Docker 分阶段构建、按模板预取 pnpm 依赖，私有化环境不依赖外网

## CodeWave · 价值

- **产品体验**：性能是产品体验的一部分——从 10s+ 初始化、4GB 崩溃、3min 发布，做到 4.7s LCP、6h → 12h 操作时长、内存 -50%、告警 -40%；「好的性能是看不见的，但差的性能会让人离开」
- **规模化能力**：支撑 100+ 页面、2000+ 逻辑、500+ 接口、15w+ NASL 节点的企业级应用；在浏览器 4GB 限制下，通过跨端发布 / 导出、极速开发模式继续扩展边界；快捷预览做到秒级
- **工程方法**：以数据定位热点（三条链路的内存 / 耗时拆解），按网络 / 内存 / 架构 / 产品分层优化，性能测试 + 线上监控 + 告警形成闭环；为 Electron 客户端、自研 LS、精细化缓存、增量发布打底

## 技术关键词

Node.js、Koa、Worker Threads、Docker、Socket.IO、SDD / Speckit、Spec-Driven、Agent 编排、EARS、Code2Spec、wave-agent、Bubblewrap、Benchmark、OpenCode、Language Server、TypeScript、NASL、React、Vue3 / Vue2、Rspack、SWC、Webpack Runtime、Monorepo、pnpm、ESLint / Stylelint、对象存储、tarball
