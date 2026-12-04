# CodeWave 低码平台全链路

> 面试准备材料 · 平台篇
> 代码基线：`lcap-ide@4.5.2` / `@lcap/ide-essential@4.5.0` / `@lcap/nasl@4.5.0-beta.7`、`nasl-generator-fe` 主线、`wave-sandbox@4.5.11`。
> 说明：本文把「平台」拆成 **IDE、NASL、语言服务、生成器、生成服务、运行时、存储与发布** 七段来讲。绝大部分机制能在三个仓库里找到对应实现；运行时/组件库部分按项目资料整理，关键处标注了文件位置，方便面试前快速回看。
> 度量口径见《04-指标、演进与复盘》，本文只在必要处引用，并区分「代码可验证」与「项目度量」。
> 版本：2026-12-04（v2：修正语言服务描述——默认 NASL 原生 typer/checker，tsserver 为可选路径）

---

## 目录

- [0. 先记住这一页](#0-先记住这一页)
- [1. 平台定位：卖什么、给谁、凭什么](#1-平台定位卖什么给谁凭什么)
- [2. 产品与技术全景](#2-产品与技术全景)
- [3. 端到端主链路](#3-端到端主链路)
- [4. NASL：平台的「源代码」](#4-nasl平台的源代码)
- [5. Web IDE 架构](#5-web-ide-架构)
- [6. 语言服务：NASL 原生类型检查器（tsserver 为可选路径）](#6-语言服务nasl-原生类型检查器tsserver-为可选路径)
- [7. 翻译器与生成器：NASL → 前端工程](#7-翻译器与生成器nasl--前端工程)
- [8. 生成服务：nasl-generator-fe](#8-生成服务nasl-generator-fe)
- [9. 运行时与制品](#9-运行时与制品)
- [10. 存储、分支与协同：NASL Storage](#10-存储分支与协同nasl-storage)
- [11. 发布与部署](#11-发布与部署)
- [12. 性能与稳定性：一条贯穿全链路的工程线](#12-性能与稳定性一条贯穿全链路的工程线)
- [13. 工程化与协作](#13-工程化与协作)
- [14. 设计取舍与边界](#14-设计取舍与边界)
- [15. 面试讲述脚本](#15-面试讲述脚本)
- [16. 附录](#16-附录)

> 只剩 30 分钟：先看 §0、§3.1 时序图、§14 取舍表、§15.1 三分钟脚本。

---

## 0. 先记住这一页

### 0.1 一句话版本

**CodeWave 是网易智企的企业级低代码平台：用自研 DSL（NASL）作为唯一应用模型，向上支撑可视化 IDE 与 AI 生成，向下通过翻译器/生成器产出可部署的制品或可二次开发的源码。**

如果只能讲三句：

1. **一份模型**：页面、逻辑、数据、流程、接口、连接器全部落在一棵 NASL 概念树上，IDE、语言服务、生成器、AI 共用同一份模型。
2. **两种交付**：既可一键发布成 SaaS/私有化制品（平台托管运行时），也可导出前后端源码（客户自己接管），同一套生成链路保证两端一致。
3. **一条工具链**：IDE（编辑/校验）→ NASL Storage（存储/分支/快照）→ Generator（翻译/生成/构建）→ Runtime（运行）→ Deployment（发布）。

### 0.2 三分钟版本（面试开场可直接用）

> CodeWave 的核心不是「拖拽」，而是把企业应用的**结构化知识**沉淀成一种可编译、可校验、可版本化的 DSL。我们自研了 NASL：它的权威模型是一套 200 多个 concept 的元模型，用来描述页面、逻辑、数据、流程和集成；Natural TS 是 SDD 生码的源码表示（LLM 生成 → parser → NASL），借用 TypeScript 语法方便生成、评审与 diff。IDE 负责可视化编辑和类型检查，语言服务直接在 NASL AST 上做类型推导、引用与校验（tsserver 作为可选路径保留）；生成器把 NASL 翻译成 React/Vue 工程；生成服务负责多版本、多端、离线和私有化交付。
>
> 我在里面主要做两块：一是平台的**全链路工程化与性能治理**（IDE 启动、语言服务、生成与发布链路）；二是 **CodeWave SDD**，把自然语言需求变成可校验的 Spec，再由 Agent 生成 NASL 应用。这两块共用同一条底层链路，所以我能从「需求怎么变成 Spec」一路讲到「代码怎么变成可部署的制品」。

### 0.3 材料地图

| 文档 | 回答什么问题 |
| --- | --- |
| 01（本文） | 低码平台是什么、怎么运转、每一层的关键设计与取舍 |
| 02 | CodeWave SDD 是什么、Spec 怎么生产、Agent 怎么编排、怎么验收 |
| 03 | 面试官可能怎么问、怎么答、追问怎么接 |
| 04 | 指标口径、演进史、可复盘的工程故事 |

---

## 1. 平台定位：卖什么、给谁、凭什么

### 1.1 产品定位

CodeWave 面向**企业级应用研发**：客户是要在私有化/混合云环境里，快速构建并长期维护大量业务系统的中大型企业。它解决的不是「做一个活动页」，而是「几十个到上百个页面、上千条逻辑、几百个接口、上百张表」的**企业应用交付问题**。

三个产品特征决定了技术形态：

| 产品特征 | 技术后果 |
| --- | --- |
| 企业应用复杂度高、生命周期长 | 必须有**源码可读、可 diff、可导出**的模型，不能是黑盒配置 |
| 私有化/信创交付 | 必须**离线可构建**：依赖预取、tarball、镜像分层、无外网安装 |
| 多端（PC / H5 / 小程序） | 同一份模型要能按端生成，端、菜单、路由要统一建模 |
| 业务人员 + 专业开发者混合 | 可视化编辑 + SDD/源码工程（Natural TS）双形态 |
| AI 辅助研发 | 模型必须结构化、可校验，Agent 才能稳定生成与验收 |

### 1.2 三条产品线（面试时建议这样区分）

1. **CodeWave 低码平台**：可视化 IDE + NASL + 生成/运行时 + 发布。
2. **CodeWave SDD（低码）**：面向 NASL 应用的规范驱动研发 Agent，从需求/设计出发生成应用（详见 02）。
3. **平台开放能力**：OpenAPI、CLI、Connector/集成中心、源码导出、私有化交付。

> 这三条线共用 NASL 与生成链路：SDD 生成的是 NASL，低码 IDE 编辑的也是 NASL，导出/发布走的是同一套 Generator。**这是回答「系统边界」类问题的关键**。

### 1.3 与常见低码/无码的差异

| 维度 | 表单/无码平台 | 通用代码生成器 | CodeWave |
| --- | --- | --- | --- |
| 应用模型 | 配置项 | 模板变量 | **DSL + 元模型**（可表达页面/逻辑/数据/流程/集成） |
| 复杂逻辑 | 受限 | 弱 | 逻辑编排 + SDD 生码（Natural TS → NASL），可写表达式、服务端逻辑 |
| 源码 | 不可见 | 一次性生成 | **可导出、可回写、可 diff** |
| 多端 | 单一 | 需多套模板 | 同一模型多端生成 |
| AI | 辅助填表 | 生成片段 | **Spec 驱动 + Agent 编排 + 可验收** |

---

## 2. 产品与技术全景

### 2.1 一张图

```mermaid
flowchart TB
  subgraph Client["设计态"]
    IDE["Web IDE<br/>页面 / 逻辑 / 数据 / 流程 / 集成 / 主题"]
    LS["语言服务 NaslServer<br/>类型推导 / 引用 / 诊断"]
    Spec["SDD 设计器<br/>对话 / Spec / 任务 / Diff"]
  end

  subgraph Model["模型层"]
    NASL["NASL 概念树<br/>App / Frontend / View / Logic / Entity / Process"]
    NTS["Natural TS<br/>SDD 生码 / 可读可 diff"]
    ETS["Embedded TS<br/>可选：tsserver / 生成器标注"]
  end

  subgraph Storage["存储与协同"]
    Store["NASL Storage<br/>app / branch / workingcopy / snapshot"]
  end

  subgraph Build["生成与构建"]
    Gen["统一生成器<br/>IR / 插件 / 模板"]
    Svc["生成服务 nasl-generator-fe<br/>多版本 / Worker / 队列 / SDK"]
    Deps["依赖与模板<br/>tarball / lockfile / 对象存储"]
  end

  subgraph Run["运行与交付"]
    RT["运行时框架<br/>Vue2 / Vue3 / React"]
    Pub["发布 / 部署<br/>制品 + 静态资源"]
    Exp["源码导出<br/>前后端源码 / 镜像 / GitLab"]
  end

  IDE --> NASL
  LS --> NASL
  Spec --> NASL
  NASL <--> NTS
  NASL --> ETS
  NASL <--> Store
  NASL --> Gen
  Gen --> Svc
  Svc --> Deps
  Gen --> RT
  RT --> Pub
  Gen --> Exp
  Store --> Svc
```

### 2.2 七个子系统

| 子系统 | 职责 | 关键实现 | 典型问题 |
| --- | --- | --- | --- |
| Web IDE | 可视化编排、属性面板、画布、撤销重做 | `ide-essential`（Vue3 + Pinia + ElementPlus） | 大应用卡顿、内存、撤销一致性 |
| NASL | 应用模型、四套代码生成、双向转换 | `nasl-concepts`（222 concept） | 模型演进、向后兼容 |
| 语言服务 | 类型推导、引用、诊断、补全 | `nasl` + `nasl-language-server-core`（默认）；tsserver 可选 | 自研 typer 主线程、增量成本 |
| 生成器 | NASL → 前端工程 | `nasl-generator`（IR + 插件 + 模板） | 多框架、多端、定制 |
| 生成服务 | 平台化生成/导出/发布 | `nasl-generator-fe`（Koa + Worker + SDK） | 多版本、离线、内存 |
| 运行时/制品 | 应用执行、组件库、构建 | Vue2 runtime、Vue3/React 模板 | 增量发布、产物体积 |
| 存储/协同 | 文档存储、分支、快照、冲突 | NASL Storage（`/storage/*`、`/branch/*`） | 多 Tab、合并、一致性 |

### 2.3 版本与制品

- **IDE 外壳** 4.5.x（`lcap-ide` 4.5.2、`ide-essential` 4.5.0）。
- **NASL 体系** 4.5.0-beta.x；同时**长期并存 2.11 → 4.5 的 35 个版本别名**（`@lcap/nasl-2.11` … `@lcap/nasl-4.5`），这是平台兼容老应用的核心手段。
- **生成服务** 独立部署（Koa），同时提供 SDK/CLI 形态，供平台、CI、本地导出复用。
- **沙箱** `wave-sandbox@4.5.11`，SDD 的执行面（详见 02）。

> 面试点：**「一个平台要兼容 10+ 个 DSL 版本，怎么做到不炸？」** 答案不是 if/else，而是「版本化依赖 + 版本化模板 + 升级器 + 就近取包」，见 §7.5。

### 2.4 能力地图（按产品能力，不按代码模块）

企业客户买的不是「一个 IDE」，而是一组能力。面试时如果对方问「你们平台能做什么」，按这张表讲比背功能清单更有结构：

| 能力 | 用户看到什么 | 模型层 | 生成/运行时 | 关键设计点 |
| --- | --- | --- | --- | --- |
| 页面搭建 | 拖拽、属性面板、大纲树 | `Frontend → View → ViewElement` | React/Vue 组件 + 路由 | 拖拽落点、撤销、增量保存 |
| 逻辑编排 | 节点/分支/表达式、服务端逻辑 | `Logic` / `Module` | `apis.tsx` / 服务端接口 | 前后端逻辑同模型、类型推导 |
| 数据建模 | 实体、字段、外键、索引、ER 图 | `DataSource → Entity → EntityProperty` | SQL / ORM / 表单 | 实体变更影响面、存量字段不可变 |
| 枚举/结构体 | 枚举值、结构体字段 | `Enum` / `Structure` | TS 类型 + 字典 | 跨域引用、枚举闭合 |
| 流程/审批 | 流程设计、审批节点、待办 | `Process` / `ProcessV2` | 流程引擎 + 页面 | 流程 SDD 四阶段、绑定实体 |
| 接口/服务 | Interface / Auth / Microservice / Gateway / MCP | `AbstractInterface` | OpenAPI / MCP 导出 | 契约、鉴权、Mock |
| 集成/连接器 | Connector / Integration / Connection | `Connector` / `Integration` | 连接器运行时 | 编排 pipeline、远端连接器 |
| 主题/i18n | 主题 token、多语言 | `Theme` / 前端配置 | CSS 变量 / messages | 按框架出 token |
| 权限 | 角色、菜单权限、按钮权限、数据权限 | `Role` / 内置权限中心 | 路由守卫 / 按钮级指令 | 内置 `LcapUser/Role/Department` |
| 多端 | PC / H5 / 小程序 | `FrontendType → Frontend` | 多模板 + 多构建 | 端坐标、结构漂移 |
| 发布 | 一键发布、环境、域名、二维码 | 部署配置 | 制品 + 静态资源 | 前后端并行、状态机 |
| 源码导出 | 源码 zip / 镜像 / GitLab | — | 同一生成链路 | 可读性、离线依赖 |
| AI/SDD | 对话、Spec、任务、Diff | Spec 文件 + NASL | Agent + 沙箱 | 可校验、可回滚 |

> 一句话：**能力地图是「卖点 → 模型 → 生成 → 设计点」的映射**。面试时先给这张表，再挑一个能力往下钻，节奏会很好。

---

## 3. 端到端主链路

这是「全链路」问题的主干，建议按 **创建 → 编辑 → 保存 → 预览 → 发布/导出** 五段背下来。

### 3.1 总览时序

```mermaid
sequenceDiagram
  participant U as 用户
  participant H as 宿主/应用中心
  participant IDE as Web IDE
  participant LS as 语言服务
  participant S as NASL Storage
  participant G as 生成服务
  participant D as 部署/CI

  U->>H: 打开应用
  H->>IDE: 注入 mdd-ide.entry.js（js/css 清单）
  IDE->>H: 并行拉应用元数据/环境/租户/分支/版本
  IDE->>S: batchQuery(app 元信息) + incrQuery(增量节点)
  S-->>IDE: appTree + incrNasls / fullNasl
  IDE->>LS: openApp(app) → NASL 类型检查（可选 tsserver）
  U->>IDE: 拖拽/改属性/写逻辑
  IDE->>IDE: originEvent → collect → TaskQueue
  IDE->>S: batchInstruct（增量 + tabTimestamp）
  S-->>IDE: globalChangedTime / 冲突码
  U->>IDE: 预览
  IDE->>G: compileNaslToDist（NASL + 配置）
  G->>G: 翻译 → 安装依赖 → 构建
  G-->>IDE: dist 文件字典 / 预览地址
  U->>IDE: 发布
  IDE->>H: prepareContext → deployments
  H->>D: CI/CD → 制品 + 静态资源
  U->>IDE: 导出源码
  IDE->>G: appExport/exportCode
  G-->>U: 源码 zip / 对象存储 URL
```

### 3.2 创建与打开：IDE 冷启动

IDE 不是独立站点，而是宿主（应用中心）里的**子应用**：构建期生成 `mdd-ide.entry.js`，内容只是 `window.loadIdeEntry({js:[...], css:[...]})`，由宿主决定何时注入。这一点决定了「首屏优化」的主战场不在路由，而在**资源清单 + 启动并行度**。

启动链路（简化）：

1. 骨架屏先渲染，`window.__LCAP_SKELETON__` 打点；`console.time('all')`。
2. `main.ts`：创建 Vue app → Sentry → ElementPlus → Pinia/Router → mount → 启动插件内核。
3. `App.vue`：`initConfig()` → `loadConfig()`（dev 下 8 个请求并行：品牌、环境、租户、资源、业务版本、业务配置、埋点配置等）→ `loadAppDetail()`（应用详情、分支、版本）→ `initApp()`。
4. `initApp()`：`nasl.setStore` → 语言服务/运行时监控启动 → 若快照/回放则直接构造；否则检查合并态 → 初始化 IndexedDB → `nasl.loadApp(appId)`。
5. `loadApp`：`getBatchAdditionalData`（只查 `globalChangedTime`，带 `checkTabOpenTime` 拿 `tabtimestamp`）→ 读 IndexedDB 全量节点 → `incrQuery` 拿增量 → 合并/排序 → `new App(json)`。
6. 语言服务在 `app-view` 才真正起：`new NaslServer(...).start()` → `openApp(app)` → 构建 `SemEnv` / `ReferenceManager` / `checker` → 首屏类型检查；只有开启 `tss-enabled` 时才生成 Embedded TS 并启动 tsserver。
7. 首屏外的数据（AI 资源、部署实体、多环境、小程序配置、文件存储、升级状态、插件）并行拉取，失败只 toast，不阻塞编辑。

**设计要点**：

- **缓存优先 + 增量兜底**：本地 IndexedDB 按 `nodePath` 存节点 JSON 和 `_changedTime`；服务端只回传变化的节点；只有服务端判定不一致（`fullNasl`）才清缓存走全量。这是大应用 4GB 内存/10s 启动问题的主要解法之一。
- **可编辑与可发布解耦**：`isReleaseReady` 把「能否发布」显式建模成状态位，语言服务首屏检查未完成时允许先编辑，但发布按钮受控。
- **只读态统一收敛**：快照、回放、Spec 快照、合并中、增量推送中，全部通过 `setActionable(false)` 一个开关控制，所有写操作入口统一拦截。

### 3.3 编辑与保存：从一次点击到一次增量提交

这是平台最值得讲的一条链路，因为它同时涉及**模型、撤销、增量、并发、冲突**。

```mermaid
flowchart LR
  A["用户操作<br/>拖拽/改属性/写逻辑"] --> B["BaseNode.create/update/delete"]
  B --> C["originEvent<br/>{path, action, object, oldObject}"]
  C --> D{"是否在 collect 区间"}
  D -->|是| E["_collectingList"]
  D -->|否| F["doAction([event])"]
  E --> G["collect:end<br/>2500ms 超时保护"]
  G --> H["embeddedTS 增量更新"]
  H --> I["TaskQueue.addTask"]
  F --> I
  I --> J{"队列长度 >= 10"}
  J -->|是| K["ExceedMaxTaskCount<br/>去抖 1s 落 IndexedDB"]
  J -->|否| L["串行消费：合并 instruct/operation"]
  L --> M["batchInstruct<br/>appId + ChangedNASLType + tabTimestamp"]
  M --> N{"成功?"}
  N -->|是| O["回写 globalChangedTime<br/>更新节点 _changedTime"]
  N -->|网络/超时| P["Retrying → 重试 lastQueue"]
  N -->|500502/500505| Q["多 Tab 冲突：停止并提示"]
  N -->|其他| R["备份到 saveFrontendNasl → 刷新 App"]
```

关键机制：

- **事件溯源而不是快照 diff**：每次写操作产生 `originEvent`，撤销是「逆运算」（create→delete、delete→create、update→回滚旧值），不是整棵树快照。代价是复杂操作要打补丁字段（`isCustomDesigner`、`undoDisabled` 等），收益是大应用下内存可控。
- **collect 区间**：复合操作（拖入组件 + 改属性 + 绑事件）用 `collect:start/end` 包成一次提交；`collect:start` 挂 **2500ms 超时定时器**，超时即上报「收集超时」，避免漏提交。
- **TaskQueue 限流**：最多 10 个 task；溢出时把 `app.toJSON()` + 队列写入 IndexedDB，并提示「网络信号弱」，恢复后重放。这是弱网/大应用下的保命设计。
- **保存是增量提交**：`batchInstruct` 带 `ChangedNASLType`（web/backend/both），服务端据此只重生成前/后端；带 `tabTimestamp` 做多 Tab 检测；返回冲突码（500502 新 Tab、500505 需刷新）时停止并提示，不盲目覆盖。
- **失败兜底**：其他错误先把 `app.toJSON()` + 失败队列备份到 `saveFrontendNasl`，再刷新 App，保证「不丢用户编辑」。

> 面试官常追问「多个人同时编辑怎么办」：当前是**分支 + 工作副本 + 快照**模型，不是 OT/CRDT。同一分支的多 Tab 用 `tabTimestamp` 做乐观锁；跨人协作用分支/合并/增量推送；合并冲突进工作副本状态（`conflict` / `incrPush`），编辑被禁用。这个取舍要主动讲清楚：**企业应用的协作频次远低于互联网文档，强一致 + 显式合并比实时协同更可控**。

### 3.4 预览：服务端编译 + 构建

预览不是浏览器里跑一遍翻译器，而是把 NASL + 配置发到生成服务：

- IDE 调 `compileNaslToDist`（`/api/v1/app/compileNaslToDist`）。
- 生成服务：反序列化 App（保留类型标注）→ 设 `curDeployEnv` → 取组件声明 → `genMetaData` → 临时注入 `allNodesAPI` → `compileAsProject` → 写盘 → **`pnpm install` → `pnpm run build`** → 读 `dist` → 返回文件字典。
- IDE 用文件字典做「快捷预览」：按页拆包，只改样式时可做到秒级刷新。

> 关键取舍：**编译放服务端**，绕开浏览器 4GB 内存与 CPU 限制；代价是网络往返与依赖安装耗时。为此才有「按页拆包」「本地 SDK 缓存」「极速开发模式（打开页面时再把该页纳入语言服务）」这些优化。

### 3.5 发布与导出：两种交付形态

**形态 A：制品发布（平台托管）**

1. IDE 组装发布上下文（`prepareContext`）：应用信息、环境、依赖、组件声明、页面配置。
2. 调 `/api/v1/app/deployments` 创建部署任务。
3. 平台 CI/CD：拉 NASL → 后端生成（Java/数据库）→ 前端生成（NASL → 前端工程）→ 构建镜像/静态资源 → 部署到 K8s。
4. 前端资源可由生成服务的 `completeFrontendDeploy` 直接编译并推送 `deployments/page/config`，或由平台 `appExport` 统一编排。
5. 部署状态通过 `/deployments/status`、`/deployments/event`、`/deployments/log` 回传，IDE 轮询展示。

**形态 B：源码导出（客户接管）**

- IDE/平台调 `appExport`，生成服务 `export-code` 支持 4 种方式、5 种导出类型：
  - `method`：1 源码 / 2 Docker 镜像 / 4 编译后源码；
  - `exportKindSrc`：仅前端 / 仅后端 / 前后端制品 / 前后端源码 / 源码进 GitLab。
- 生成服务负责前端部分（翻译 + 打包 + 组装表单），后端部分由平台 Java 生成链路补齐；最终上传对象存储返回下载 URL，或直接推 GitLab。
- 「极速导出」用 `jobId` 异步任务 + 进度上报（`/api/v1/job/*`），避免长请求超时。

### 3.6 数据在链路中的四次形态变化

| 阶段 | 形态 | 载体 | 谁消费 |
| --- | --- | --- | --- |
| 编辑/存储 | NASL JSON 树 | `App` 对象 / `batchInstruct` | IDE、存储、生成器 |
| SDD 生码/评审/LLM | Natural TS | `.ts` / `.tsx` 文件 | LLM 生成、parser、Code2Spec |
| 类型检查 | NASL 原生类型 | 自研 typer/checker + stdlib `.d.ts` | 语言服务（默认）；tsserver 可选 |
| 交付 | 前端工程 | React/Vue 源码 / dist / 镜像 | 构建、部署、客户 |

> 注意：这几态**不是并列的一等公民**。概念树是权威模型；Natural TS 是 SDD 生码的源码表示；Embedded TS 是可选的 tsserver/标注路径。面试时能把「谁是权威、谁只是文本表示、谁已经不再是默认路径」讲清楚，才算真懂。

### 3.7 案例：一个「图书借阅」应用走完全链路

用一个具体例子把前面的链路串起来（仓库里的 `template/specs/001-spec` 就是这个例子）。

**① 需求输入**

- 一份 PRD：PC 管理端（图书管理、借阅记录、用户管理、角色管理）+ H5 借阅端（首页、图书详情、借阅记录、我的）；
- 解析成 `inputs/spec.txt`，保留原文行号。

**② 规范（requirements）**

- `records/frontends.json`：`pc`（path `/`）、`m`（path `/m`）；
- `records/routes.json`：每条路由带 `levels`（层级）、`frontend`、`type`（crud/detail/layout/login）、`action`（create/update/ignore）；
- `menus.json`：一级是端 title（桌面端/移动端），二级是功能模块；
- `point-*.md`：每个功能模块的需求要点，每条带 `L12,18` 行号引用；
- `checklist-module-*.md`：按 EARS 句式写的验收规则（创建/修改/查询/权限/异常）；
- `standard/terms.md`：统一「图书」「借阅记录」「读者」等术语。

**③ 设计（plan）**

- baseline：4 个全局切片（角色权限矩阵、借阅状态机、跨域契约、非功能）+ 页面切片；
- 数据模型：`Book`、`BorrowRecord`、`User`、`Role`、`Category` 等实体，FK、唯一键、枚举（借阅状态）；
- 前端：每个页面一份 `view-*.md`（路由、依赖逻辑、特殊组件、验收）；
- 后端：`logic-*.md`（查询图书、创建借阅、归还、权限校验）；
- ER 图与总览。

**④ 任务（tasks）**

- 数据建模（实体/枚举）；
- 主题与布局；
- 每个页面一个任务组（含依赖的服务端逻辑/特殊组件）；
- 权限模块 + 一致性校验任务。

**⑤ 生成（code）**

- 实体/枚举 → `src/app.dataSources.defaultDS.entities.*.ts`、`src/app.enums.*.ts`；
- 页面 → `src/app.frontendTypes.pc.frontends.pc.views.*`；
- 逻辑 → `src/app.logics.*`；
- 主题 → `theme.css`；
- 每步 `nasl check` + checker。

**⑥ 发布/验收**

- 预览：按页编译 + 构建；
- 发布：制品部署到 dev/online；
- 验证：登录、打开页面、走「借书 → 还书 → 查记录」主链路；
- 失败：heal loop 修复 → 重测。

**同一条链路的手动版**：在设计器里新建应用 → 拖页面/组件 → 绑数据源/逻辑 → 预览 → 发布。SDD 只是把「人点」换成「Agent 按 Spec 生成」，底层 NASL、生成器、发布完全一样。

> 面试用法：被问「你们平台到底怎么用」时，用这个案例讲 2 分钟，比讲功能清单有效得多。

---

## 4. NASL：平台的「源代码」

### 4.1 元模型：222 个 concept 构成应用

一个应用是一棵 `App` 树：

```
App
├── FrontendType (pc / h5 / mini)
│   └── Frontend
│       ├── View (页面) → ViewElement (组件) / BindEvent / 数据绑定
│       ├── FrontendVariable / Theme / i18n
│       └── ...
├── DataSource → Entity → EntityProperty
├── Structure / Enum / MetadataType
├── Module (逻辑模块) → Logic (服务端/前端逻辑)
├── Process / ProcessV2 (流程)
├── AbstractInterface (Interface / Auth / Microservice / Gateway / MCP)
├── Connector / Integration / Connection
├── Role / Permission
└── Configuration
```

概念类通过装饰器声明元信息：

- `@concept('页面')` 注册中文名与类映射；
- `@property({ objectRef: 'ViewElement', isArray: true })` 声明子节点；
- `@whiteProperty` 声明可实例化白名单；
- `@excludedInJSON` 排除运行时字段（如 `_mutable`、`__TypeAnnotation`）。

**一份声明同时驱动四件事**：实例化（`from()`）、遍历/树、JSON 序列化、面板/类型生成。这是「元数据驱动」的核心，也是新增一个属性就能自动出现在属性面板的原因。

规模：`nasl-concepts` 十余万行、222 个 concept（217 个带 `@concept`、1246 个 `@property`）；`App__` 单文件 6146 行、`ViewElement__` 4458 行——这也解释了为什么「模型层」是性能与兼容性的主战场。

### 4.2 模型的表示：权威模型 + 按场景的文本表示

| 表示 | 角色 | 谁用 | 说明 |
| --- | --- | --- | --- |
| 概念树（JSON） | **权威模型** | IDE / 语言服务 / 生成器 / 存储 | 唯一事实源；IDE 编辑、LS 检查、生成器消费都以它为准 |
| Natural TS | **SDD 生码的源码表示** | LLM 生成 → parser/CLI → NASL；Code2Spec 读源码 | 借用 TS/TSX 语法，可读、可 diff；**不是 IDE 的日常编辑格式** |
| Embedded TS | 历史 / 可选 | 可选 tsserver、生成器标注 | **不是语言服务的宿主语言**；默认不全量生成 |
| Textual NASL | 文本化 | OQL / 存档 / 比对 | 使用面窄 |

> OQL 还有一类**局部 TS 类型片段**（后端 `typescriptBatch` 返回、前端 `ts-parser` 解析），它既不是 Embedded TS，也不是宿主语言，只是 OQL 检查的类型载体。
>
> 关键纠正：**Natural TS 不是「第二套一等公民模型」**。它的主要角色是 SDD 生码：LLM 生成 Natural TS/TSX → parser 解析成 NASL AST；IDE 里编辑的始终是概念树。`parseNaturalTS` / `toNaturalTS` 的双向能力服务于 SDD 生码与源码导入，不是「用户在 IDE 里用 TS 写应用」。

**为什么让 LLM 写 Natural TS 而不是直接写 NASL JSON？**

- LLM 的训练数据里 TS/TSX 极其丰富，生成质量更稳；
- 文本可读、可 diff、可 review，便于人工确认与 badcase 回流；
- 解析器负责把 TS 语法收敛到 NASL 语义，模型不需要理解 NASL 的 JSON 结构；
- 代价是「生成形态 / 解析形态」必须保持一致（openspec 规范就是为此写的）。

> 设计取舍：**用 LLM 擅长的文本格式生成，用 parser 保证语义**。NASL AST 是权威，Natural TS 只是 SDD 的源码表示。

### 4.3 类型系统与库

- NASL 的文本表示（Natural TS）借用 TypeScript 语法，但**类型系统是自建的**：`String / Integer(Long) / Decimal / Boolean / Date / Time / DateTime`、`List<T> / Map<K,V>`，底层用 `nasl.core.*` 的类表达（`Long`、`Decimal` 等）。
- 标准库（`nasl.core`、`nasl.util`、`nasl.ui`）以 `.d.ts` 解析成 QName 类型定义（默认路径）；开启 tsserver 时也作为 lib 注入；组件库声明按依赖动态拉取。
- OQL（对象查询语言）在 NASL 里有专门节点与编译：`sql\`...\`` → OQL AST → 类型检查 → SQL。

### 4.4 版本兼容：2.11 → 4.5

平台要同时打开几年前的应用，所以：

1. **依赖别名**：生成服务 `package.json` 里同时装 35 个 `@lcap/nasl-x.y`（`npm:@lcap/nasl@x.y`），按应用 `ideVersion` 选「不超过它的最高版本」。
2. **版本化模板**：模板包与 IDE 版本一一对应，模板里的构建配置（如 `rspack.config.js`）靠文本占位符参数化；模板改一行就可能静默失效，所以必须版本锁定。
3. **升级器**：`services/nasl/` 下 31 个升级脚本，按版本逐级迁移 AST；升级不是「重写」，而是「在旧树上做结构化变换」。
4. **兼容层**：`getLastNASL` 就近取包，允许某些版本无结构变更时跳过（如 2.13）。

> 面试点：**「为什么不用一套最新解析器兼容所有版本？」** 因为 DSL 的语义在演进，新解析器读旧 AST 会产生歧义；版本化依赖把「兼容」变成「隔离」，代价是包体积与维护成本。这是典型的「用工程隔离换语义确定性」。

---

## 5. Web IDE 架构

### 5.1 形态：宿主里的子应用

IDE 不是独立站点，而是**宿主（应用中心）按需加载的子应用**：

- 构建期产出 `mdd-ide.entry.js`，内容只有 `window.loadIdeEntry({ js, css })`，由宿主决定注入时机与顺序；
- 前端只有一个真正的页面容器：`createWebHistory('/designer')`，`/` → `/app`、`/uidev`；所谓「designer / view / logic / data / process / theme / deploy」都不是路由，而是 `App.vue` 内部的设计器 Tab 与侧边栏状态；
- 与运行时同源但**跨 iframe/沙箱边界**：老画布用 `<iframe src="/kaiwu2?mode=designer">` 承载真实渲染，父窗口直接读写 DOM、下发命令、换算坐标；新画布用 sandbox + 浏览器端打包（rspack-wasm）。

这个形态带来两个直接后果：

1. **首屏优化的主战场不是路由懒加载，而是入口清单 + 启动并行度 + 本地缓存**；
2. **IDE 不持有后端逻辑**：所有 NASL 读写只认 NASL Storage 一个后端，生成/发布全部走服务端。

### 5.2 技术栈与包边界

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 框架 | Vue 3.4 + Pinia 2.1 | IDE 自身已是 Vue3（Proxy），与「生成物支持 Vue2/Vue3/React」是两件事，面试时务必区分 |
| UI | Element Plus 2.6（私有 tgz） | 版本固定，避免与插件宿主冲突 |
| 构建 | Webpack 5.90 | `splitChunks maxSize 8MB`、contenthash、入口拆 7 个 `app-*.js` |
| 语言 | TypeScript 5.4 | 模型/生成器/语言服务共享类型 |
| 编辑器 | Monaco 0.20 + 自研画布/逻辑编排器 | 逻辑用 jflow，流程 V1/V2 两代 |

Monorepo 包边界（与平台链路直接相关）：

- `@lcap/nasl`：文档模型门面（concepts、loadApp、保存队列、LS、生成器入口、时间分片）；
- `@lcap/nasl-concepts`：222 个 concept 类 + 装饰器 + 语义；
- `@lcap/nasl-language-server-core`：真正的 LS 内核（typer/checker/reference/symbol）；
- `@lcap/nasl-generator`：统一前端生成器；
- `@lcap/nasl-translator`：编译状态机、sourceMap、代码生成原语；
- `@lcap/nasl-utils`：时间分片、批处理；
- `@lcap/ide-essential`：IDE 外壳；
- `@lcap/ide-snippets`：运行时插件（表单设计器、流程 V2、Spec、D2C 等），UMD 从 CDN 加载；
- `@lcap/spec-ui` / `@lcap/spec-client-store`：SDD 设计器 UI 与状态（详见 02）。

> 设计取舍：**IDE 与生成器共用 NASL 模型与生成器包**。好处是「面板能配的，生成器一定认」；代价是模型任何变更要同步 IDE/生成器/语言服务三方，只能靠 monorepo + beta 版本节奏兜底。

### 5.3 文档状态与 UI 状态：为什么要分开

这是 IDE 架构最值得讲的一点。

- **文档状态** = NASL 对象图，挂在 `useAppStore().app`，但**没有整棵树丢进 Vue 的 deep reactive**。节点内部只对少量高频字段（`tsErrorDetail`、`__TypeAnnotation`）用 `ref` 包裹；并用 `appReactive` 补一层「更新后重放代理」，规避 `delete` 后重新赋值导致的 Proxy 断链。
- **UI 状态** = Pinia：`designers / activeDesigner / selectedNode / activeAttrDesigner / rightSelectedPanel / saving / hasTreeNodeEding` 等。
- **折中**：`expanded / hidden / isLeaf / editable / removable / loading` 这类与节点强绑定的 UI 状态，用 **4 字节位域** 挂在节点上（`UI_FLAGS`），但 `@excludedInJSON`，不进 diff、不进保存、不进撤销栈。

为什么必须分开：

1. 保存管线按 `originEvent` 生成增量，UI 字段进 JSON 会污染 diff 与后端存储；
2. 撤销栈存的是「文档事件」，UI 状态进栈会导致 undo 把面板折叠也回滚；
3. 万级节点下 deep reactive 的 Proxy 内存与首次遍历成本不可接受，而 UI 状态数量可控。

> 面试话术：**「我们不是把整棵树变成响应式，而是把『变化』变成事件。」** 这句话能直接引出事件溯源、增量保存、撤销重做三条设计。

### 5.4 编辑器矩阵

| 编辑器 | 实现 | 关键点 |
| --- | --- | --- |
| 页面 | 老画布（iframe + 高亮器） / 新画布（sandpack + runtime） | 按 `FrontendType.frameworkKind` 选；新画布在 runtime 内做交互 |
| 逻辑 | jflow（节点/分支/表达式），Java 逻辑单独渲染 | 支持二阶编辑（`v-if`、属性表达式）、`SubLogic` 内嵌 |
| 数据 | 实体/结构体/枚举/元数据/ER 图 | 实体属性表、外键、索引；ER 图用 jflow |
| 流程 | V1（bpmn 风格）/ V2（插件槽） | V2 的 UI 完全由 `ide-snippets` 插件实现 |
| 接口 | Interface / Auth / Microservice / Gateway / MCP | 含 MCP 导出 |
| 集成/连接器 | Connector / Integration / Connection | 连接器编排 pipeline |
| 主题 | 画布式主题 + 骨架槽式主题 | 按框架出 token（antd/element） |
| 发布 | 发布面板、提交确认、访问信息、数据库配置 | 与平台 deployments 对接 |
| 协同 | 分支、对比、增量推送、工作副本 | 见 §10 |
| AI/Spec | 对话助手 / Spec 中心 | 见 02 |

### 5.5 画布：两代实现与坐标系统

**老画布（Vue2/Vue3 的一部分端）**

- `<iframe src="/kaiwu2?mode=designer">` 直接跑生产 runtime，保证所见即所得；
- 父窗口通过 `iframe.contentWindow` 读写 DOM、下发命令；
- 高亮框/参考线画在父文档，按 `scale` 反向缩放；iframe 内鼠标事件用 `clientX * scale + rect.left` 换算后冒泡到父窗口；
- 依赖同源，跨域就退化为 postMessage。

**新画布（React/Vue3 新端）**

- sandpack iframe + `@rspack/browser`（rspack-wasm + memfs）在浏览器内打包；
- 交互（选中、拖拽、高亮）在 runtime 内部实现，IDE 只发命令、读 `currentRuntime`；
- 好处是摆脱同源限制、产物更接近真实构建；代价是 25MB wasm 与两套实现并存。

**拖拽落点计算（新画布）**

1. 命中测试：容器 box 内缩 **10px** 判「放入内部」；
2. 插入位置：容器四边转线段，算鼠标到线段的平方距离，取 `<10` 的最近段，映射成 `PRE / AFTER`，高亮段沿法线偏移 1.5px；
3. 策略：`chooseStrategy` 按 `notAllowed / inIDE / inFrame` × `isEmptySlot / isFeedback / isBoard / root / container` 选 `NotAllowed / EmptySlot / ViewRoot / Container / Board / Structure / Feedback` 策略；
4. 自由布局：按鼠标坐标写 `left/top`，并算 `--constraint-x/y`（左右距离差 <3px 视为居中）。

**诚实边界**：平台**没有磁吸式吸附，也没有画布标尺**；只有约束基准、插入点阈值、运行时对齐/间距参考线。这个「没有」在面试里反而能讲出取舍：企业表单/列表以流式布局为主，自由布局是少数场景，做标尺的投入产出比低。

### 5.6 撤销重做：事件逆运算

- 每个 App 上挂 `_historyList: Array<{ actionMsg, extra, list: OriginEvent[] }>`、`_historyIndex`；
- undo = 逆序把 `create / delete / update` 反做，整段包在 `collect:start/end` 里，避免每步都触发保存；
- 不是 snapshot undo，而是**事件逆运算**：万级节点下不需要每次操作复制整棵树，undo 粒度精确到字段；
- 代价：复杂操作要打补丁字段（`isCustomDesigner`、`undoDisabled`、`disablePositionOnUndo`），且必须严格配对 `collect`；
- **双历史栈**：打开表单/表格局部设计器时切到 `customDesigner` 栈，局部编辑的撤销不会污染整页历史。

### 5.7 复制粘贴、多选、快捷键

- 复制/粘贴走系统剪贴板事件；内容带 `ContentInfo`（IDE 版本、租户、frameworkKind），跨租户/跨版本粘贴会被拦截；
- 粘贴保留 `__offset`、`__originParent`，实现「相对位置保持」；
- 多选只允许 `ViewElement`，且父子不能同时选中、自由布局内外不能混选、反馈类组件不可多选；
- 快捷键是「手写 if 链 + 各编辑器自注册」，不是统一配置表；输入框内不触发 undo/redo。

### 5.8 多端与多框架

- 一个 App 可以有多个 `FrontendType`（pc/h5/mini），每个 `FrontendType` 可以有多个 `Frontend`；
- `frameworkKind ∈ {vue2, vue3, react}`；
- 六套环境档案（ReactCW、CloudUI、VantUI、Element、ElementPlus、VantUI-Vue3）声明：设计器用新/老、隐藏哪些能力、支持哪些事件；
- 因此「多端」不是两套 IDE 代码，而是**同一份 NASL 按端/框架分组渲染**。

### 5.9 性能治理（IDE 侧）

按「首屏 → 交互 → 大计算 → 产物 → 观测」五层：

| 层 | 问题 | 手段 |
| --- | --- | --- |
| L1 首屏 | 白屏、串行等待 | 骨架屏 + 入口拆包 + 关键请求并行 + IndexedDB 增量 + 性能模式先可编辑 |
| L2 交互 | 高频选中/保存风暴 | 选中 50ms 去抖、Tab 切换 100ms 去抖、`collect` 事务合并、TaskQueue 串行 + 队列上限 10 |
| L3 大计算 | 生成器遍历/语义更新占主线程 | 时间分片：帧预算 50ms、空闲阈值 2ms、上限系数 0.4、按平均任务耗时自适应任务数；页面不可见时全速跑；大树虚拟滚动（50ms 节流） |
| L4 产物 | 498 chunk / 25MB wasm | `splitChunks` 8MB/0.5MB、contenthash、按需 `import()`、sprite 独立脚本 |
| L5 观测 | 帧率/内存/卡死不可见 | Sentry traces 1.0、replay 0.1、三类交互采样；Worker 心跳每 500ms 写 IndexedDB，主线程 >2s 未清除即上报「coma」，附最近 5 条操作；每 3 分钟内存事务 |

> 关键洞察：IDE 卡顿不是「某个组件慢」，而是**主线程被长任务切碎**。所以团队自研了时间分片调度器（从 `requestAnimationFrame` 演进到 generator function + 自定义帧同步），并把「页面不可见时全速跑、可见时按帧预算让出」做成默认策略。这个点非常适合展开讲。

---

## 6. 语言服务：NASL 原生类型检查器（tsserver 为可选路径）

### 6.1 先纠正一个常见误解

很多早期资料（包括一些旧文档）会说「语言服务把 NASL 编译成 TS，再复用 tsserver」。**当前 IDE 默认已经不是这样了。**

- **TS 不是宿主语言**：语言服务不把 NASL 程序翻译成 TS；NASL AST 就是它直接消费的模型。
- **IDE 默认路径**：NASL AST 直接做类型推导、引用、校验；**不生成全量 Embedded TS，也不启动 tsserver**。
- **开关**：`useNaslServerFlags()` 从 URL `?tss-enabled=true` 或用户偏好 `tssEnabled` 读取，IDE 里默认 `false`（`stores/app.ts` 的默认偏好也是 false）。
- **tsserver 路径**：只有显式开启时才走「全量生成 Embedded TS → ts-worker 里跑 tsserver → 诊断/补全/quickInfo」；它现在是**可选的兼容/增强路径**，不是主路径。生成器侧的 annotation 模式是另一条链路，不在 IDE 语言服务默认路径里。
- **OQL 是局部例外**：OQL 仍会调用后端 `querydebug/generate/typescriptBatch` 拿类型片段，前端 `ts-parser` 解析成类型定义供 OQL 检查；这是**局部类型片段**，不是程序宿主语言，也不是全量应用 TS。

代码证据：

- `naslServer.ts` 的 `flags.tssEnabled` 注释写「默认关闭，使用 NASL 的 OQL 类型检查器，可以通过在 url 中添加 `tss-enabled=true` 来开启 tss」；
- 注意：`NaslServer` 类字段本身写的是 `tssEnabled: true`，但 IDE 每次实例化都会传 `useNaslServerFlags()`，其值为 `false`（`app-view.vue` → `openApp(..., flags)`）。**判断实际默认值要看调用方，不要只看类字段。**
- `getDiagnosticRecordsAndPushAll` 在 `!tssEnabled` 时直接调 `handlePublishDiagnostics({records: []})`，绕过 tsserver；
- `languageServerInitiate` 构建 `ReferenceManager` / `SemEnv` / `checker.createErrorDiagnoser`，再跑 `firstScreenCheckAndCompare`；
- `useNaslServerFlags.ts` 默认返回 `false`。

> 面试时如果对方按旧资料问「NASL 怎么转 TS」，正确答法是：**「早期是 NASL → TS → tsserver；现在默认是 NASL 原生类型检查器，tsserver 作为可选路径保留，OQL 仍局部走 TS。」** 这句话能直接体现你了解演进，而不是背旧文档。

### 6.2 默认架构

```
App（NASL AST）
  ├─ SemanticData / ReferenceManager   // 语义上下文、QName 定义、引用
  ├─ SemEnv                            // 类型环境：Unifier / Solver / Subster
  ├─ typer（dispatch-all）              // 语句/表达式/页面/流程/组件类型推导
  ├─ checker（createErrorDiagnoser）    // 约 120 个 case、160+ 处 error
  └─ DiagnosticManager                 // 诊断记录 → 节点 range
```

- **`.d.ts` 只是声明格式**：`nasl.core/util/ui/...` 的声明通过 `buildTsQNameDefs` 解析成 QName 定义，供 typer 使用；这不等于「以 TS 为宿主语言」——NASL 程序本身始终是概念树，也不生成应用级 TS 文件。
- **OQL**：`waitOqlQueryComponentChildrenFinish` 先请求 OQL2TS，`oql-cache` 做 localforage 缓存；`enableCheckOQL()` 打开 OQL 检查；`ts-parser` 把返回的 TS 片段转成类型定义。
- **可选 tsserver**：开启后 `toEmbeddedTSFile()` 全量生成、`ts-worker` 启动、诊断通过 `_fastFindMinRange` 映射回 NASL 节点，补全/quickInfo 走 TS。

### 6.3 为什么默认不再全量转 TS

| 原因 | 说明 |
| --- | --- |
| 成本 | 全量生成 + 解析 + Program 构建，在大应用上 CPU/内存都高；TS 文件数与节点数正相关 |
| 语义 | 组件 props、数据源绑定、流程、权限这些 NASL 语义，投影到 TS 需要大量生成代码，错误信息也会「绕一层」 |
| 增量 | 自研 typer 可以按节点/文件做增量，TS Program 的增量更重 |
| 可控 | 错误码、错误文案、修复建议可以面向 NASL 概念定制 |
| 代价 | 通用 IDE 能力（跨语言补全、quickInfo、TS 生态）弱；需要自己实现，或用可选的 tsserver 兜底 |

> 一句话：**把「类型系统」掌握在自己手里，用 TS 只做声明格式和可选后端。** 这是从「借 tsserver」到「自研类型检查器」的架构转变。

### 6.4 类型推导与校验

- **SemEnv**：类型环境，包含 `Unifier`（合一）、`Solver`（约束求解）、`Subster`（类型替换）、`idToVar`（标识符到变量/参数/返回值）、`errorDiagnoser`。
- **typer**：`dispatch-all` 按节点类型分派，覆盖语句、表达式、页面、流程、组件；泛型组件用 `ComponentDefManager` + 类型参数 role 识别，结果写 `__ViewElementTV`。
- **checker**：`createErrorDiagnoser` 按 concept 分派，约 120 个 case、160+ 处 `error()`；包括类型、引用、权限、流程、OQL 等规则。
- **诊断**：直接产出 NASL 节点的 range，不需要 TS sourceMap 反查；`DiagnosticManager` 批量推送（时间分片）。
- **可选 tsserver**：TS 诊断用 `_fastFindMinRange`（包含且最短）映射回节点；这是兼容路径的能力。

### 6.5 引用与「全链路」

默认路径的引用不是 TS 的 `findReferences`，而是自研的 **QName 符号图**：

- `ReferenceManager.buildQNameDefsForApp(rawApp)`：从 NASL AST 建立全局/局部定义；
- `buildTsQNameDefs`：把 stdlib `.d.ts`、组件库声明解析成 QName 定义；
- `findReferenceAndRender`：按 QName 找引用并渲染；
- 跨层链路：SQL 字段 → 实体属性 → 接口返回类型 → 页面绑定 → 组件 props，全部在同一套 QName/类型环境里完成。

所以「全链路引用」仍然成立，只是**符号图建在 NASL 上，不是建在 TS AST 上**。

### 6.6 增量与性能

- **增量**：`flushChangesForTypeChecking` 串行锁 + `incremental-update` 四阶段；只重算受影响节点/文件；
- **OQL**：OQL2TS 结果缓存，避免重复请求；
- **调度**：类型检查/语义更新用 generator + 时间分片（50ms 帧预算、2ms 空闲、0.4 系数），避免长任务阻塞；
- **瓶颈**：自研 typer 仍在主线程（这是当前最大的架构遗留）；大应用节点多、OQL 多时，主线程会被切碎；
- **可选 tsserver**：TS Program/Worker 的成本只在开启时发生，默认不背这个包袱。

> 面试时不要再说「1384 个 TS File」作为当前默认指标；那是 tsserver 路径/历史优化口径。当前默认要讲「节点数、类型检查范围、OQL 数量、主线程分片」。

### 6.7 设计取舍

| 方案 | 优点 | 缺点 |
| --- | --- | --- |
| 默认：NASL 原生 typer/checker | 启动快、增量细、错误面向 NASL、内存可控 | 通用 IDE 能力弱、自研成本高 |
| 可选：tsserver | 补全/quickInfo/TS 生态强 | 全量 TS 生成、Program 重、内存高 |
| OQL 局部 TS | 复用后端 SQL 类型能力 | 多一次网络/缓存、TS 片段解析成本 |

> 一句话：**默认自研、可选 TS、OQL 混合**——这是当前语言服务的真实形态。

---

## 7. 翻译器与生成器：NASL → 前端工程

### 7.1 先分清三条生成通路

这是面试最容易讲错的地方。平台并不是「一条生成链路」，而是**三条并存**：

| 通路 | 入口 | 目标 | 特点 |
| --- | --- | --- | --- |
| A. 统一生成器 | `compileAsProject` → `translateNASLToApp` | React / Vue3 | IR + 插件 + memfs，主流新应用 |
| B. Vue2 手写通路 | `newFrontend.generateFrontend`（约 960 行字符串拼接） | Vue2 | 历史包袱，模板拷贝 + `view.toVue()` |
| C. 老模板通路 | `old.ts` / `new.ts` | 老版本工程 | 兼容存量 |

另有两条「服务端包裹」：

- `compileNaslToDist`：预览/构建，返回 dist 文件字典；
- `getBundleFiles`：按页拆包的快捷预览。

> 面试时先讲「三条通路 + 两条服务端包裹」，再讲统一生成器内部，层次会非常清楚。

### 7.2 统一生成器的分层

```
concepts App
  → IR（NASLAppIR：views / bizComponents / apis / packages / baseCtx / configs）
  → ReactFileDescription（文件级：imports / body / exports / serialize）
  → ProjectOrganizer（路径级：__views__ → pages、__bizComponents__ → components）
  → memfs → 真实磁盘
```

关键设计：

1. **IR 是「与框架无关」的语义层**：组件 IR 三态（library / biz-component / sub-component）、属性绑定三态（validation-rules / expr / render）、指令只有 `if`（`v-for` 由 list 概念表达）、事件带 `handlerName`。
2. **`ImportIR` 延迟解析**：文件先生成，等 `ProjectOrganizer` 把所有文件移动到最终目录后，再重算相对路径。这是「生成顺序与目录结构解耦」的核心技巧。
3. **`ReactFileDescription.serialize`**：去重 import/export；`.tsx` 一律加 `//@ts-nocheck`（生成的 JSX 大量动态语义，TS 收敛不了），`.ts` 不加。
4. **格式化被移出生成器**：`serialize()` 里的 `codeFormatPlugin.format` 已注释，改由服务端 `npx prettier --write src/` 统一处理——这是明确的性能取舍（生成器内格式化会放大 CPU 与内存）。

### 7.3 插件机制：inversify 子容器

- 依赖 `inversify@6` + `@abraham/reflection`；
- 每个 Preset（React/Vue3）的 `install()` 做 `container.createChild()`，然后 `bind(ServiceMetaKind.*)` 注册 31 个能力；
- 服务端插件拿到的 container 已是 child，再 `createChild` 叠加自身绑定，因此可以**覆盖任意 token**（同 token 后绑定生效），不改生成器源码；
- 真正可扩展的钩子只有 3+1 个：IR 前处理、IR 后处理、文件生成后、能力替换；
- 服务端插件协议：`containerMaker`（旧，整体替换，只允许 1 个）/ `applyCustomization`（新，串行叠加，允许多个）。

**Vue2 的适配器**：因为 Vue2 通路是手写字符串拼接、没有 memfs，插件只能做「磁盘 → memfs → 跑钩子 → 写回磁盘」的 5 步反向适配，代价是 IO 放大，且**不能替换代码生成器**。这是通路 B 的结构性债务。

> 面试点：**「插件系统的本质是什么？」** 不是「事件总线」，而是「DI 容器的同 token 覆盖 + 生命周期钩子」。前者解决「换实现」，后者解决「改产物」。

### 7.4 模板与多端

- 模板由物料清单（`material.config.js`）声明，按 `tags`（template + pc/h5 + frameworkKind）选出；
- 统一生成器：从 `${STATIC_URL}/packages/<name>@<ver>/sandbox-template.json` 拉全量模板文件进 memfs；
- Vue2：直接拷贝 `<template>/source` + `/src`；
- **模板参数化靠字符串替换**：`rspack.config.js` 里 `replace('const backendUrl = \'\'')` 等 7 处；模板改一行就可能静默失效，所以「模板版本必须与 IDE 版本一一对应」；
- 多端差异：PC/H5 的组件库、主题、路由、平台配置不同；小程序走单独通路（mini）；
- React 与 Vue2/Vue3 的差异主要在：JSX vs template、路由实现、状态管理、样式方案。

### 7.5 版本选择与升级器

**版本选择算法（`getLastNASL`）**：

1. 扫描 `dependencies` + `lcap_modules` 里的 35 个 `@lcap/nasl-x.y` 别名；
2. 取「不超过应用 `ideVersion` 的最高版本」；
3. `creator-*` 单独成组（给创建器用）；
4. 4.5 不在 deps 里时走本地 `lcap_modules/@lcap/nasl@4.5.0/zip.tgz`；
5. 找不到时**静默降级**到最近版本（有日志，但不阻断）。

**升级器**：`services/nasl/` 下 31 个脚本，按版本逐级迁移 AST；升级不是重写，而是「在旧树上做结构化变换」；某些版本无结构变更可跳版（如 2.13）。

**设计取舍**：

| 方案 | 优点 | 缺点 |
| --- | --- | --- |
| 单解析器向前兼容 | 维护一份 | 语义演进会歧义，旧 AST 可能被误读 |
| 版本化依赖（现方案） | 语义隔离、可回滚 | 包体积大、维护 35 个别名 |
| 一次性迁移到最新 | 干净 | 客户不接受、风险高 |

### 7.6 生成器的边界（面试要主动说）

- 生成器**不负责**依赖安装、构建、发布——这些在生成服务/平台；
- 生成器**不保证**产物可读性优先，`//@ts-nocheck` 是刻意选择；
- IR **不是对外 ABI**，`ir.ts` 里大量 `@deprecated` 字段说明它随版本演进；
- 插件能改产物，但**不能保证跨版本稳定**，所以插件要声明 `ideVersion`。

> 一句话总结生成器：**「用 IR 把语义稳定下来，用 DI 容器把差异插件化，用模板把工程约定外置。」**

---

## 8. 生成服务：nasl-generator-fe

### 8.1 它是什么

`nasl-generator-fe` 是「LowCode 前端生成服务 + NASL Upgrader」，一个独立的 Koa 服务，同时以三种形态存在：

1. **平台服务**：接收 IDE/平台的生成、预览、发布、导出请求；
2. **本地 SDK/CLI**：`src/sdk` + Unix socket daemon，供 CI、本地导出、私有化工具复用同一套逻辑；
3. **升级器**：31 个 NASL 版本升级脚本 + 模板导入导出。

它**不负责**：应用元数据管理、租户计费、后端 Java 生成、K8s 编排（这些在平台侧）。

### 8.2 服务架构

```
HTTP → cors → tryCatch（统一错误）→ requestId(uuid) → koaLogger
     → bodyParser(500MB) → router → controller → service → worker
```

- **无全局鉴权**：靠透传 `appId` / `cookie` / `x-authUser`，由下游平台校验；个别内部接口用 HMAC。
- **响应统一包装**：`{ code, msg, result, success }`；注意 `ctx.error` 不改 HTTP status，统一 200 + body.code，这是历史约定，排障时要看 body。
- **路由规模**：约 103 条注册；其中 38 条 NASL 能力路由同时挂 `/api/v1` 与 `/openapi/v3`；`context/queue/worker` 不是 controller，是内部机制。
- **超时**：HTTP server 1 小时；发布/导出是长任务，靠 Worker + 队列 + jobId 进度上报。

### 8.3 接口族（按职责记，不要背全量）

| 族 | 代表接口 | 作用 |
| --- | --- | --- |
| 生成 | `POST /api/v1/app/exportCode` | NASL → 前端源码 zip（流式返回） |
| 预览编译 | `POST /api/v1/app/compileNaslToDist` | 编译 + 安装 + 构建 → dist 文件字典 |
| 服务端发布 | `POST /api/v1/app/completeFrontendDeploy` | 编译前端资源并推 `deployments/page/config` |
| 发布 | `POST /api/v1/app/deployments`、`/release*` | 合并发布数据 → 创建部署 |
| 源码导出 | `POST /api/v1/appExport/export` | 4 种方式 / 5 种类型 / jobId 极速导出 |
| NASL 能力 | `/api/v1/nasl/*`、`/openapi/v3/nasl/*` | 解析、校验、升级、diff、模板 |
| 小程序 | `/api/v1/mini/*` | 小程序构建/上传 |
| 运营 | `/api/v1/analyze/*` | 内部统计分析（HMAC） |
| 诊断 | `/api/v1/admin/diagnostics/*` | 条件注册，排障用 |

### 8.4 生成主链路（exportCode）

```mermaid
flowchart LR
  A["请求<br/>appId + NASL + extraConfig"] --> B["进程内按 appId 去重"]
  B --> C{"Worker 开关"}
  C -->|开| D["一次性 Worker"]
  C -->|关| E["主线程"]
  D --> F["common()"]
  E --> F
  F --> F1["建临时目录"]
  F1 --> F2["归一 extraConfig<br/>v0/v1/v2"]
  F2 --> F3["getLastNASL(ideVersion)"]
  F3 --> F4["new App + 类型标注"]
  F4 --> F5["拉组件库声明"]
  F5 --> F6["下载/复用模板包"]
  F6 --> G["genClientCode"]
  G --> G1["React/Vue3：compileAsProject"]
  G --> G2["Vue2：模板拷贝 + toVue"]
  G1 --> H["prettier --write"]
  G2 --> H
  H --> I["eslint --fix"]
  I --> J["archiver 打 zip"]
```

细节与取舍：

- **进程内去重**：同一 `appId` 并发请求只跑一个，其余等待；好处是省内存，坏处是**多实例部署时失效**（pm2 cluster 下每个进程各有一份）。
- **Worker 默认关闭**：`USE_WORKER_FOR_CODE_GEN=false`，超时 30 分钟，完成后强制 `terminate()` 释放内存。Worker 是「隔离内存」的手段，不是「提速」手段；是否开启要看环境稳定性。
- **模板缓存优先**：`packages-cache` 命中直接复用；未命中走 `wget` 下 tgz 或 `npm install` 后搬目录；下载与声明拉取并行，但生成必须等两者。
- **声明缺失不阻断**：组件库声明拉取失败只 warn，继续用已有声明生成——这是「可用性优先」的取舍，代价是产物可能缺类型。
- **格式化/lint 失败不抛出**：只记录日志；生成服务宁可产出「格式不完美但能跑」的代码，也不让整次导出失败。
- **exportCode 只回 zip**：不写对象存储、不返回 URL；需要 URL 的是平台 `appExport`。
- **install/build 在另一条链路**：`compileNaslToDist` 才做 `pnpm install --frozen-lockfile` + `pnpm run build`，并返回 dist 文件字典；失败时把最后 100 行日志带回。

### 8.5 发布与导出

**发布数据组装的唯一入口：`mergeReleaseData`**

1. 三选一取 AST：`naslJsonStr` > 入参 `naslData` > `fetchAppNasl(storage)`；
2. 版本闸门：`bigThan36 && ideVersion < 3.6` 直接拒绝；
3. `getLastNASL` 取包 → `new App` → `new NaslServer`（≥3.14 关闭 annotation 模式，必须 `getDiagnosticRecordsAndPushAll` + `lsRunEnd` 才能触发新 LS）；
4. `createUiTs` 生成组件类型；
5. `getReleaseData`：>3.11 且 <3.14 用 5 参旧签名，否则 4 参——典型的跨版本 API 兼容分支。

**发布（release-with-deployments）**

- `prepareContext` 校验 appId → 解析 config → 建 axios/logger；
- `getDevConfig`：dev 只发布部分端时，从 `deployments/page/config` 取已下发路由，与本次路由合并，避免覆盖其它端；
- `releaseWithDeployments`：`mergeReleaseData` → `getReleaseFormData` → append `deploymentId/changeDate` → POST `/api/v1/app/deployments`；
- 外层 Worker + 进程内串行队列；排队时每 20s 上报「还有 N 个发布任务」。

**源码导出（export-code）**

- `method`：1 源码 / 2 Docker 镜像 / 4 编译后源码；
- `exportKindSrc`：1 仅前端 / 2 仅后端 / 3 前后端制品 / 4 前后端源码 / 5 源码进 GitLab；
- `jobId` 存在时走极速导出：进度 PUT `/api/v1/job/<jobId>`，失败写 `FAILED`；
- 组装参数：`type/subType/includeJar/backupSwitch/frontendResource/frontCodeExtraConfig/appBuildTool`（≥3.8 才加）；
- 最终 POST `/api/v1/appExport/export`（multipart），失败统一 `code=400000`。

### 8.6 本地 SDK / CLI

- **单一 dispatch 表**：`sdk/index.ts` 用 15 个接口名映射到 handler，URL → handler 一一对应，服务端与本地共用；
- **daemon**：Unix socket + ndjson，10 分钟空闲退出；
- **本地缓存**：模板/NASL 包/依赖缓存命中约 0.3s（项目度量），避免每次导出都下载；
- **一致性**：SDK 与 HTTP 服务复用同一套 `services/`，差异只在「传输层」。

> 面试点：**「为什么要有本地 SDK？」** 三个原因：① 私有化客户不能把源码传到云端；② CI 里要批量导出/构建；③ 平台服务与本地共用逻辑，减少「线上能导、本地不能导」的漂移。代价是 Unix socket/daemon 的运维复杂度。

### 8.7 离线与私有化交付

- **依赖预取 + tarball 固化**：模板、NASL 包、组件库都打成 tgz 放对象存储/本地缓存；
- **lockfile 预固化 + 构建期 pnpm fetch**：离线 `pnpm install --offline --frozen-lockfile`；
- **Docker 分阶段构建**：基础镜像预装 pnpm/依赖，业务层只拷贝产物；
- **对象存储替代 npm**：私有化环境不依赖外网 registry；
- **结果**：客户现场 install 秒级完成，减少「网络不通导致交付阻塞」的工单。

---

## 9. 运行时与制品

> 运行时/组件库的代码不在本次三个仓库内（在模板包与 `@lcap/*-ui` 中），这里只讲**与生成/交付链路相关**的部分；涉及项目度量的地方标注口径。

### 9.1 运行时是什么

生成出来的前端工程依赖一套运行时框架：

- **页面/组件渲染**：把 NASL 生成的 JSX/template 挂到运行时；
- **数据源与逻辑调用**：`apis.tsx` 里的 `servicesMap/logicsMap` → HTTP 请求；
- **路由与权限**：路由表、菜单、按钮权限；
- **主题与国际化**：CSS 变量/token、messages；
- **平台能力**：埋点、错误上报、微前端挂载。

React/Vue3 走「标准工程 + 模板」；Vue2 走「模板 + 手写生成 + 运行时模块化」。

### 9.2 多框架产物

| 目标 | 模板 | 生成方式 | 构建 |
| --- | --- | --- | --- |
| React | `lcap-pc-template`（react） | 统一生成器（JSX + TS） | 模板自带 rspack/webpack 配置 |
| Vue3 | `lcap-pc-template`（vue3） | 统一生成器（template/TS） | rspack |
| Vue2 | 老模板 | 手写字符串拼接 + `view.toVue()` | webpack |
| 小程序 | mini 模板 | 单独通路 | 小程序构建 |

### 9.3 Vue3 + Rspack 的工程化（项目工作）

> 以下是项目里落地的工程化改造，代码在模板/基础库仓库；本文只保留可讲的结构与数字口径。

- **复用 Vue2 的 NASL 翻译能力**：节点适配层 ≤10%，避免重写翻译器；
- **构建切换 Rspack**：100 页应用构建 23s → 4s；页面 50 → 100 时 Vite +2s、Rspack +0.5s（项目度量）；
- **单页快捷发布**：增量构建 + SWC 按需引入，未变更页 hash 不变，只覆盖变更页；
- **产物形态**：UMD/ESM/CJS 多形态，基础库 2.6MB → 881KB（-70%，项目度量）。

### 9.4 Vue2 运行时模块化（项目工作）

- 类 Webpack runtime：模块注册/缓存/chunk 按需加载；
- 页面按 `chunkId + contentHash` 拆包，单页增量发布只覆盖变更页；
- 产物回到 `<script>` 标准加载，摆脱 `fetch + new Function` 的 CORS/CSP 限制；
- 代价：运行时自己实现模块系统，调试与 sourcemap 更复杂。

### 9.5 增量发布与快捷预览

- **全量 dev 发布**产出 `chunkMap`；
- 之后改单页：只生成该页文件 + 覆盖 `pageConfig`，复用上次 chunk 结构 → 秒级预览；
- **快捷预览**按页拆包，只改样式时可做到秒级；
- 约束：`liveStatus=false` 时必须先做全量 dev 发布，否则快捷预览不可用；页面间共享 chunk 的失效判断不在 IDE 侧。

> 取舍：**用「复用上次产物」换速度**，代价是强耦合上一次发布的 chunk 结构。这是典型的「预览体验优先」决策。

---

## 10. 存储、分支与协同：NASL Storage

### 10.1 为什么需要一个专用存储

NASL 不是文件，而是一棵**按 nodePath 寻址的树**。用 Git/对象存储直接存 JSON 会有三个问题：

1. 每次保存都是全量，大应用几十 MB；
2. 无法做节点级并发合并；
3. 分支/快照/工作副本无法复用 Git 语义（树不是文件）。

所以平台自研了 NASL Storage，把「应用文档」当成**可按路径增删改的 KV 树**。

### 10.2 数据模型与接口

| 概念 | 含义 | 典型接口 |
| --- | --- | --- |
| app | 应用根 | `batchQuery` / `incrQuery` / `batchAction` |
| branch | 分支 | `/branch/add`、`/branch/get`、`push`、`align/pull` |
| working copy | 工作副本（当前编辑态） | `/workingcopy/status`、`/incr-push`、`/preCheckout` |
| snapshot | 快照 | `/snapshot/{id}`、`/snapshot/diff`、`/snapshot/rollback` |
| spec-driven file | SDD 的规范文件 | `/spec-driven/file/query`、`/write`、`/file_hashes` |

关键机制：

- **增量查询**：客户端上传 `pathTimestampMap`，服务端只回变化的节点 + `appTree`；客户端按 `appTree` 排序合并；
- **幂等**：写入带 `uuid`，重复请求返回 204；
- **版本冲突**：返回 400101（客户端 DSL 版本与服务端不一致），前端提示刷新；
- **多 Tab**：`tabTimestamp` 随写入上报，冲突返回 500502/500505；
- **树哈希**：`file_hashes` 返回每个文件的 crc32，用于版本校验与增量判断。

### 10.3 分支、快照、回滚

- **分支**：从当前工作副本创建；切换前 `preCheckout` 检查；支持 push/pull/align、push 记录与备注；
- **快照**：对某个版本拍快照，支持 diff、回滚、取消；
- **工作副本**：编辑态与分支解耦，合并冲突时进入 `merge_conflict` 区域，编辑被禁用；
- **增量推送**：`incr-push/view` 预览、`incr-push` 提交、`incr-push/cancel` 取消。

> 设计取舍：**没有做实时协同（OT/CRDT）**。企业应用的协作频次低、冲突代价高，用「分支 + 工作副本 + 快照 + 显式合并」更可控；代价是多人同时编辑同一分支体验差，需要靠流程约束。

### 10.4 SDD 与低码共用存储

SDD 的规范文件也走 NASL Storage 的 `spec-driven` 接口：

- `GET /api/v1/spec-driven/file/query?path=` 读文件；
- `POST /api/v1/spec-driven/file/write` 写文件（`uuid` 幂等、`force` 强制、`actions` 增删改）；
- 因此「Spec 文件」和「NASL 文档」在同一套存储/权限/版本体系里，设计器可以同时展示两者。

---

## 11. 发布与部署

### 11.1 发布编排

```mermaid
sequenceDiagram
  participant IDE
  participant Plat as 平台应用服务
  participant Gen as 生成服务
  participant CI as CI/CD
  participant K8s

  IDE->>Plat: prepareContext（应用/环境/依赖/页面配置）
  Plat-->>IDE: context
  IDE->>Plat: POST /deployments
  Plat->>Gen: 前端生成/编译（可并行）
  Plat->>CI: 后端生成 + 构建镜像
  CI->>K8s: 部署
  IDE->>Plat: 轮询 status/event/log
  Plat-->>IDE: 成功/失败/访问地址
```

- **前后端并行**：`ignoreFiles=true` 时前端编译跳过，后端翻译与前端生成同时进行；前端进度用「节点数 × 经验系数」估算假进度（`totalTime = 27 + naslNodesW` 或 `naslNodesW * 0.5`），用体验换准确度；
- **发布状态机**：`SUCCEED / CODE_FAILED / DDL_FAILED / CICD_FAILED / DML_FAILED / FRONT_CODE_FAILED / GRAPH_DATA_FAILED / PREPARE_CONTEXT_FAILED / API_GATEWAY_PUBLISH_FAILED / TERMINATED`，以及任意 `*_TIMEOUT`；
- **多环境**：`dev` / `online`，`envList` 从平台拉；dev 成功后回填访问地址与账号；
- **灰度**：IDE 版本侧有 `grayStatus` 字段，灰度分流在 IDE 版本管理，不在生成服务。

### 11.2 私有化交付

- **镜像分层**：基础镜像（Node/pnpm/系统依赖）→ 运行时依赖 → 应用产物；
- **离线依赖**：tarball + 本地 registry + `pnpm fetch`；
- **交付物**：Docker 镜像 / 源码包 / 数据库脚本 / 配置文件；
- **约束**：客户现场可能无外网、无 root、CPU 架构不同（x86/ARM），所以构建必须可复现、依赖必须固化。

### 11.3 源码导出

四种方式、五种类型，覆盖「客户只想看前端」「要全栈源码」「要镜像」「要进 GitLab」四类诉求。核心是**同一套生成逻辑 + 不同的打包/上传策略**，避免「导出源码」和「平台发布」两套代码漂移。

> 面试点：**「为什么源码导出这么重要？」** 企业客户采购低码平台时最大的顾虑是「被锁定」。可导出、可回写、可 diff 是商业上的信任基础，也是技术上的约束：模型必须可逆、生成物必须可读、依赖必须可离线。

---

## 12. 性能与稳定性：一条贯穿全链路的工程线

> 这一节回答面试里最常见的问题：「你做过什么优化？怎么定位？数字怎么来的？」
> 建议按「**三条链路 × 五层手段 × 一个闭环**」讲。

### 12.1 三条链路的度量方法

平台的性能问题不能只看一个指标，要拆成三条链路：

| 链路 | 关键指标 | 分段打点 | 主要瓶颈 |
| --- | --- | --- | --- |
| 初始化 | LCP / 可编辑时间 / 内存 | 骨架屏 → 配置请求 → 应用详情 → 增量拉取 → new App → LS 就绪 | 网络串行、类型检查、NASL 反序列化 |
| 编辑 | 帧率 / 长任务 / 保存耗时 | 选中 → 渲染 → collect → batchInstruct | deep reactive、大树渲染、保存风暴 |
| 发布/导出 | 端到端耗时 / 失败率 | 上下文组装 → NASL 编译 → 生成 → 安装 → 构建 → 上传 | 全量编译、依赖安装、内存峰值 |

做法：

- 关键路径埋 `console.time/timeEnd`（`all`、`batchQuery`、`new App`、`读取本地nasl数据库`、`completeFrontendDeploy submit`）；
- Sentry 事务 + 自定义 span；交互按类型采样（drag 0.25 / click 0.04 / input 0.01）；
- Worker 心跳检测主线程卡死（500ms 写 IndexedDB，>2s 未清除即上报 coma，附最近 5 条操作）；
- 发布/导出侧用 Worker 内存前后对比 + 超时/失败日志。

### 12.2 内存：四个热点与对应手段

| 热点 | 机制 | 手段 |
| --- | --- | --- |
| Vue2 响应式元数据 | `defineProperty` 深度劫持，每个节点都建 descriptor | IDE 内核升级 Vue3（Proxy）；文档树不做 deep reactive，只对高频字段 `ref` |
| tsserver（可选）的 TS File / AST / SourceMap | 开启后可达上千文件 | SourceMap 只留 offset、去掉节点级 code；按需初始化；Worker 隔离 |
| 概念实例 | 空属性也初始化、字符串常驻 | concept 用类名、空属性不初始化；`UI_FLAGS` 位域 |
| 泄漏 | 全局变量、闭包、定时器、事件监听、eventBus、DOM 引用、循环引用 | Heap Snapshot + Performance 定位；统一 Composable 封装定时器/监听（规划/部分落地） |

> 面试口径：**「内存优化不是一招，而是把『谁在持有谁』画出来。」** 先按 Heap Snapshot 找 retained size 最大的对象，再区分「合理常驻」与「泄漏」，最后才谈手段。

### 12.3 耗时：从「加缓存」到「改架构」

按投入产出排序：

1. **网络层**：CDN、Gzip、Cache-Control、请求合并、HTTP/2；
2. **加载层**：路由懒加载、按端/按页拆包、虚拟滚动、`import()` 按需加载 wasm；
3. **调度层**：时间分片（50ms 帧预算、0.4 系数、页面不可见全速）、去抖/节流、Worker；
4. **架构层**：LS 按需初始化、极速开发模式、跨端发布/导出搬到服务端、快捷预览按页拆包；
5. **产品层**：性能模式（先可编辑、语言服务首屏检查后再放开预览/发布）、骨架屏、进度反馈、失败降级。

### 12.4 稳定性：降级、隔离、可恢复

| 风险 | 手段 |
| --- | --- |
| 生成失败 | 声明缺失只 warn；格式化/lint 失败不抛出；Worker 超时终止；失败返回日志 |
| 发布失败 | 状态机 + 失败阶段事件；dev 发布失败可回滚；release 队列串行避免雪崩 |
| 保存冲突 | tabTimestamp 乐观锁；冲突码分流；失败先备份再刷新 |
| 长任务 | Worker + 队列 + jobId 进度；HTTP 1h 超时 |
| 内存溢出 | 一次性 Worker + terminate；大应用分页/拆包；服务端承接 |
| 灰度/回滚 | 版本化模板 + 快照 + 部署回滚 |

### 12.5 指标口径（重要）

面试里数字必须能解释「怎么测的」。建议把指标分三类：

| 类型 | 例子 | 讲法 |
| --- | --- | --- |
| 代码可验证 | 222 concept、35 个 NASL 版本别名、31 个升级脚本、103 条路由、队列上限 10、帧预算 50ms、splitChunks 8MB | 直接说「代码里是 X」，可信度最高 |
| 项目度量（需说明口径） | IDE 初始化 LCP p75 10s → 4.7s、内存异常 -50%、模拟操作 6h → 12h、告警 -40%、100 页构建 23s → 4s、基础库 2.6MB → 881KB | 说清「测的是什么、样本多大、p75 还是均值、对比基线是谁」；详见 04 |
| 业务/组织指标 | 12 万行 SDD 生成代码、72 个 Spec、零人工 | 说清统计范围与时间窗；无法自证时主动降级为「项目统计」 |

> **诚实是最好的面试策略**：如果某个数字你记不清口径，就说「大致量级是 X，具体口径要看当时的看板」。面试官更在意你是否知道「怎么测」，而不是小数点。

---

## 13. 工程化与协作

### 13.1 Monorepo 与多版本

- pnpm workspace：`packages/*` + `tools/*`，部分包（breakpoint-client、collection-client）显式排除、独立发布；
- 两套版本语义：IDE 外壳 4.5.x、NASL 体系 4.5.0-beta.x；
- 本地联调用 `yalc publish --push`，避免每次发 npm；
- 依赖治理：tarball + 对象存储替代 npm 包管理，lockfile 预固化 + 构建期 `pnpm fetch`；
- 基础库合并 Monorepo，产物 UMD/ESM/CJS。

**代价**：模型变更要同步 IDE/生成器/语言服务三方；靠 monorepo + beta 版本节奏 + 契约测试兜底。

### 13.2 测试与 CI

- `nasl` 体系有单测（`pnpm test`，按包并行）；
- 生成服务有 `test/export*`、`test/upgrade`、`ts-mocha` 单测；
- 生成器有 golden test / 快照测试（export/export-new/export-mini/upgrade）；
- E2E：`ide-e2e` 包 + Playwright（部分场景）；
- CI：lint、type-check、build、单测；发布用 Docker 多阶段构建。

> 面试点：**「生成器怎么测？」** 不是断言每个字符，而是「固定输入 NASL → 生成 → 快照对比 + 关键文件断言 + 构建通过」。生成器的回归风险主要在模板/依赖版本，所以还要有「模板兼容矩阵」。

### 13.3 规范与插件

- 内置 ESLint / Stylelint / Prettier 基线；
- 自研 `eslint-plugin-lcap` / `stylelint-config-lcap`，约束生成代码风格；
- 翻译器插件机制覆盖定制需求（IR 前/后、文件生成后、能力替换）；
- 生成服务侧插件协议（`containerMaker` / `applyCustomization`）支持业务线定制，插件声明 `ideVersion`。

### 13.4 排障方法论（面试很加分）

1. **先分层**：是 IDE、存储、生成器、服务端还是部署？用请求链路/日志/状态码定位；
2. **再分段**：初始化/编辑/发布三条链路分别打点，找最大段；
3. **看现场**：Heap Snapshot、Performance、Sentry、服务端日志（pino/requestId）、部署事件；
4. **做对照**：换版本、换模板、换应用规模、开/关 Worker、开/关缓存；
5. **留证据**：把复现步骤、appId、NASL 版本、模板版本、请求 ID 记下来；
6. **防回归**：加监控/告警/单测/看板。

---

## 14. 设计取舍与边界

| # | 决策 | 收益 | 代价 | 替代方案 |
| --- | --- | --- | --- | --- |
| 1 | NASL 作为唯一文档模型 | 面板/校验/生成/类型共用一份元数据 | 模型庞大、三方同步 | 编辑器模型 + 生成 IR 两套 |
| 2 | 原地可变对象 + 事件逆运算撤销 | 万级节点内存可控、undo 精确 | 要 collect 事务、补丁字段多 | immutable + snapshot |
| 3 | 增量指令保存 | 带宽小、可并发合并 | 服务端 apply 语义、客户端重试/备份 | 全量 PUT |
| 4 | UI 状态与文档状态分离 | 不污染 diff/undo | 两套状态、位域折中 | 全放 Pinia / 全放模型 |
| 5 | iframe 同源渲染 | 所见即所得、可直接读 DOM | 依赖同源、坐标换算 | Web Components / 纯 Vue 递归 |
| 6 | 新旧两套画布并存 | 渐进迁移、按端灰度 | 两套实现、内存上升 | 一次性重写 |
| 7 | 版本化依赖 + 升级器 | 语义隔离、可回滚 | 包体积、维护成本 | 单解析器向前兼容 |
| 8 | 服务端编译 + 浏览器编译双通道 | 绕开 4GB、dev 低时延 | 两条链路产物可能不一致 | 只留服务端 / 只留浏览器 |
| 9 | 分支 + 工作副本 + 快照 | 可控、可解释 | 实时协作弱 | OT/CRDT |
| 10 | 生成器插件化（DI 容器） | 业务定制不改源码 | 插件兼容性、调试复杂 | fork 生成器 |
| 11 | 模板参数化靠字符串替换 | 简单、模板可独立发版 | 静默失效、版本强耦合 | AST 化模板 |
| 12 | 没有磁吸/标尺 | 聚焦主流场景 | 自由布局体验弱 | 补齐画布能力 |

**平台的边界（要主动说）**：

- 不解决「任意复杂前端交互」——复杂场景建议自定义组件/源码扩展；
- 不解决「实时多人协同」——用分支/合并；
- 不解决「后端任意语言」——后端生成以 Java/平台运行时为主，可通过连接器/自定义接口扩展；
- 生成代码可读但不等同手写——`//@ts-nocheck`、动态 JSX 是刻意取舍。

---

## 15. 面试讲述脚本

### 15.1 三分钟（自我介绍里讲平台）

> 我所在的团队做网易 CodeWave 低代码平台。它的核心是一套自研 DSL——NASL，把页面、逻辑、数据、流程、集成都建模成一棵概念树。IDE 负责可视化编辑和类型检查，语言服务直接在 NASL AST 上做类型推导与校验（tsserver 为可选路径），生成器再把 NASL 翻译成 React/Vue 工程，最后通过生成服务和平台完成发布或源码导出。
>
> 我主要做两块：一是平台全链路的性能与工程化，比如 IDE 启动、语言服务按需初始化、生成/发布链路；二是 CodeWave SDD，把需求变成可校验的 Spec，再由 Agent 生成 NASL 应用。因为两条链路共用 NASL，所以我能从「需求怎么落成 Spec」讲到「代码怎么变成可部署的制品」。

### 15.2 十分钟（平台深挖）

1. **定位**（1 分钟）：企业级、私有化、多端、源码可导出；与无码/代码生成器的差异。
2. **模型**（2 分钟）：NASL 概念树、Natural TS（SDD 生码）、可选 TS、版本兼容。
3. **IDE**（2 分钟）：文档状态 vs UI 状态、事件溯源、增量保存、撤销、多 Tab。
4. **语言服务**（2 分钟）：为什么默认自研 typer/checker、QName 引用图、增量与时间分片；tsserver 是可选路径。
5. **生成器**（2 分钟）：三条通路、IR、插件、模板、多端。
6. **交付**（1 分钟）：生成服务、发布/导出、离线私有化。

### 15.3 三十分钟（按面试官兴趣展开）

- 如果对方是**前端/IDE**：重点讲画布两代、拖拽落点、撤销、时间分片、内存治理。
- 如果对方是**编译器/工具链**：重点讲 NASL 模型、自研 typer/checker、QName 引用图、OQL 局部类型片段、可选 tsserver；以及 SDD 的 Natural TS → NASL。
- 如果对方是**后端/架构**：重点讲生成服务、Worker/队列、发布编排、离线交付、多版本。
- 如果对方是**AI/Agent**：重点讲 SDD（转 02），平台部分只讲「NASL 是可校验的中间表示」。

---

## 16. 附录

### 16.1 术语表

| 术语 | 含义 |
| --- | --- |
| NASL | 网易应用特定语言，CodeWave 的应用模型/DSL |
| concept | NASL 元模型中的节点类型（页面、组件、实体、逻辑…） |
| nodePath | 节点的稳定路径寻址，用于增量、撤销、定位 |
| Natural TS | SDD 生码的源码表示（TS/TSX），parser 转成 NASL |
| Embedded TS | NASL 的 TS 表示；当前默认 LS 不再全量生成，用于可选 tsserver 与生成器标注 |
| IR | 生成器的中间表示（NASLAppIR） |
| 制品 | 可部署的应用包（镜像/静态资源/数据库脚本） |
| 源码导出 | 导出前后端源码，客户自行接管 |
| 工作副本 | 当前编辑态，与分支解耦 |
| 快照 | 某一版本的只读副本，可 diff/回滚 |
| 极速开发模式 | 按需把页面纳入语言服务，减少首屏检查范围 |
| 快捷预览 | 按页拆包，只重新生成变更页 |

### 16.2 关键接口速查

| 场景 | 接口 |
| --- | --- |
| 读应用元信息 | `POST /proxy/nasl-storage/api/storage/batchQuery` |
| 增量拉取 | `POST /proxy/nasl-storage/api/storage/new/incrQuery` |
| 保存增量 | `POST /proxy/nasl-storage/api/storage/batchAction` |
| 校验/修复 NASL | `/storage/checkNasl`、`/storage/fixNasl` |
| 分支 | `/api/v1/branch/*`、`/api/v1/naslbranch/*` |
| 工作副本 | `/proxy/nasl-storage/api/v1/workingcopy/*` |
| 快照 | `/proxy/nasl-storage/api/v1/snapshot/*` |
| 生成源码 | `POST /api/v1/app/exportCode` |
| 预览编译 | `POST /api/v1/app/compileNaslToDist` |
| 发布 | `POST /api/v1/app/deployments` |
| 源码导出 | `POST /api/v1/appExport/export` |
| SDD 规范文件 | `/api/v1/spec-driven/file/query|write` |

### 16.3 建议的代码回看顺序

1. `packages/nasl/src/index.ts`（SDK 门面）
2. `packages/nasl-concepts/src/decorators/index.ts`（元模型）
3. `packages/nasl/src/service/storage/init.ts`（加载/保存）
4. `packages/ide-essential/src/App.vue` + `views/app-view.vue`（启动/命令）
5. `packages/ide-essential/src/stores/app.ts`（UI 状态）
6. `packages/nasl/src/server/naslServer.ts`（语言服务）
7. `packages/nasl-generator/src/translate-nasl-to-app.ts`（生成入口）
8. `low-code-frontend-generator/src/services/commit.ts`（生成服务主链路）
9. `low-code-frontend-generator/src/controllers/release/*`（发布/导出）

### 16.4 一句话总结

> **CodeWave 的技术核心不是「拖拽」，而是「用一份可编译、可校验、可版本化的 NASL 模型，把企业应用的编辑、生成、交付串成一条确定性链路」。**
