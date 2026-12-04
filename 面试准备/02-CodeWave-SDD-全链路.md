# CodeWave SDD 全链路

> 面试准备材料 · SDD 篇
> 代码基线：`wave-sandbox@4.5.11` 中的 `apps/spec-server`（编排/运行时/沙箱）、`lcap-ide` 中的 `spec-ui` / `spec-client-store` / `spec-plugin`（设计器侧）、`low-code-frontend-generator`（生成/发布）。
> 说明：SDD 的代码量大、演进快（v5→v8、dual、process、Yui），本文以**当前主线**（`specify-v1` + `plan-v7`）为准，旧版本只作为演进背景。关键处标注文件位置。
> 版本：2026-12-04

---

## 目录

- [0. 一页速记](#0-一页速记)
- [1. 为什么做 SDD](#1-为什么做-sdd)
- [2. 方法论](#2-方法论)
- [3. 系统架构](#3-系统架构)
- [4. 规范体系（文件级）](#4-规范体系文件级)
- [5. Specify：需求规范生成](#5-specify需求规范生成)
- [6. Plan：技术设计](#6-plan技术设计)
- [7. Coverage / Tasks / Build / Menus / Code 衔接](#7-coverage--tasks--build--menus--code-衔接)
- [8. 执行引擎：把阶段树解释成 LLM / 脚本 / 命令](#8-执行引擎把阶段树解释成-llm--脚本--命令)
- [9. Agent 运行时](#9-agent-运行时)
- [10. 沙箱：SDD 的执行面](#10-沙箱sdd-的执行面)
- [11. 质量体系：脚本、checker、benchmark、回流](#11-质量体系脚本checkerbenchmark回流)
- [12. 性能与成本](#12-性能与成本)
- [13. 演进史：从 v3 到 v8](#13-演进史从-v3-到-v8)
- [14. 设计取舍与边界](#14-设计取舍与边界)
- [15. 面试讲述脚本](#15-面试讲述脚本)
- [16. 附录](#16-附录)

> 只剩 30 分钟：先看 §0、§3.1 架构图、§6.2 阶段表、§11.6 指标口径、§15.1 三分钟脚本。

---

## 0. 一页速记

### 0.1 是什么

**CodeWave SDD 是一套「把自然语言需求编译成可校验、可分片消费、可回滚的规范（Spec），再由 Agent 生成 Natural TS/TSX、经 CLI/parser 转成 NASL 应用」的工程体系。**

它不是「更长的 prompt」，而是：

> **阶段（phase）+ 模板（template）+ 脚本（script）+ 校验（checker）** 四件套，把 LLM 的自由度约束在可验收的区间内。

### 0.2 三条硬约束（面试先讲这三条）

1. **产物即事实，对话不是事实**：跨进程恢复、沙箱重建、worktree 并行，只认 `specs/` 下的文件，不依赖对话记忆。
2. **阶段即契约，越权写文件是错误**：`init → requirements → plan → tasks`，每阶段有允许/禁止路径；requirements 阶段禁止改 `plan/` 与 `src/`。
3. **校验先于下游，错误不向下传播**：每阶段产出后由确定性 checker 校验；失败把原因注入下一轮 prompt 重试，不通过不进入下游。

### 0.3 五段流水线

| 段 | 命令 | 产物 | 主责 |
| --- | --- | --- | --- |
| 输入标准化 | `/wave.parseDocument` | `inputs/spec.txt` | 文档解析（OCR/多模态） |
| Requirements | `/speckit.specify` | `requirements/` | 需求分析、功能目录、要点、验收、术语 |
| Design | `/speckit.plan` | `plan/`（数据模型、前端、后端、流程） | 技术设计、接口契约、ER 图 |
| Tasks | `/speckit.tasks` | `tasks/index.md` | 任务拆解（纯脚本） |
| Code | `/wave.runAllTask` | `src/app.*.ts(x)`（Natural TS）→ NASL | LLM 生成 Natural TS + `nasl check/parse` + 修复 |

横切：`coverage`（覆盖率/忽略项）、`prototype`（可交互原型）、`menus`（功能目录重建）、`build`（脚手架）。

### 0.4 三分钟版本

> CodeWave SDD 解决的是「AI 写企业应用不可控」的问题。我们把研发过程拆成需求规范、技术设计、任务、代码四段，每段的产物是可校验的文件，而不是聊天记录。需求阶段用 EARS 句式把模糊需求变成可判定的验收条目；设计阶段把页面、实体、接口、路由、流程建模成结构化文档，并用 100 多个 checker 脚本校验跨层一致性；任务阶段把设计拆成原子任务；执行阶段由 Agent 逐个任务生成 Natural TS/TSX，经 `nasl check/parse` 转成 NASL，失败进自动测试与修复闭环。
>
> 支撑这套流程的是 spec-server：它把阶段编排成静态可枚举的 phase 树，把不确定性交给模型、把确定性交给脚本；执行面放在 bwrap 沙箱里，用文件契约做阶段间状态，用快照做回滚，用 benchmark 做回归。最终目标是「可预期的 80 分」，而不是「偶尔 100 分」。

### 0.5 材料地图

| 文档 | 回答 |
| --- | --- |
| 01 | 低码平台全链路（IDE/NASL/生成器/发布） |
| 02（本文） | SDD 方法论、规范体系、编排、Agent、沙箱、质量、演进 |
| 03 | 面试问答库 |
| 04 | 指标口径、演进史、复盘故事 |

---

## 1. 为什么做 SDD

### 1.1 AI Coding 的三重隐患

| 隐患 | 表现 | SDD 的应对 |
| --- | --- | --- |
| 代码质量不可控 | 风格/架构混乱；国外技术栈与国内企业环境不匹配 | 统一 DSL + 模板 + 规范约束 + checker |
| 代码不可维护 | 改一个 Bug 引入三个；Debug 靠反复对话 | 规范即契约；任务原子化；快照回滚；自动测试 |
| 业务理解泛而不精 | 提示词微小变化导致结果偏移 | EARS 需求标准化；澄清选项；Code2Spec 存量约束 |

### 1.2 SDD 自身的边界（要主动说）

- **自然语言 Spec 难统一**：同一事实两份文档时，模型一定选错 → 必须定义冲突解决顺序（并集 + 补充文档优先 + `conflictNote` 留痕）。
- **复杂 Spec 模型读不懂**：一份大 PRD 直接喂进去，token 爆炸且固定开销被反复支付 → 切片（baseline 页面切片 + 4 个全局切片）。
- **编写成本高**：模板本身就是最大成本项（一个 6 阶段 specify 要读十几个模板/知识文件）→ 模板复用 + mixin + Yui 轻量模式。
- **长程崩塌**：一个节点错可能导致后续崩塌 → 阶段化 + PENDING + 原子任务 + 快照 + benchmark。

### 1.3 企业现实

| 现实 | 对 SDD 的要求 | 代码里的落点 |
| --- | --- | --- |
| 存量应用多 | 不能重造，要识别「存在/相关/差异」 | Code2Spec → `records/routes.json` 的 `related/action` |
| 多端（PC/H5） | 端、菜单、路由统一建模 | `records/frontends.json` + `menus.levels[0]` + `routes.frontend` |
| 权限/组织复杂 | 内置权限中心实体与角色 | `LcapUser/LcapRole/LcapDepartment` + `DEV-AdminRole` |
| 私有化/审计 | 可回滚、可追溯、可导出 | 快照 + changelog + 规范目录 |
| 需求文档质量参差 | 先解析、再澄清、再标准化 | 文档解析 + 一次一个问题 + EARS |

### 1.4 与 Cursor / Claude Code 的差异

| 维度 | Cursor / Claude Code | CodeWave SDD |
| --- | --- | --- |
| 输入 | 仓库 + 对话 | 仓库 + 对话 + PRD/设计稿解析 + 存量代码逆向 |
| 中间产物 | 计划（未必落盘） | 六阶段规范目录（140+ 文件） |
| 校验 | 编译器/lint/测试 | 编译器 + 100+ check 脚本 + 阶段权限 + 跨层联动 |
| 长程 | 依赖上下文窗口 | 阶段化 + PENDING + 原子任务 + 快照 |
| 多端 | 靠人约定 | `frontends.json` + `levels[0]` + dual checker |
| 知识 | 仓库代码 + rules | `nasl-book` + 按需 `LoadKnowledge` |
| 交付 | 代码 diff | 代码 + 发布/预览验证（`PublishApp` + browser 登录） |
| 度量 | 无统一口径 | benchmark checkpoint + heal-loop 计时 + 计费 |

> 一句话：**Cursor 优化「单次交互质量」，SDD 优化「多轮、多人、多端、可审计的交付确定性」。**

---

## 2. 方法论

### 2.1 为什么不是「一个大 prompt」

- 大 prompt 的失败是「整体不可用且不知道为什么」；SDD 的失败是「`plan/frontend/view-bookList.md` 标题与 `routes.json` 不匹配」，有文件名、有 checker、有重试提示。
- 大 prompt 无法复用中间产物；SDD 的 Spec 可评审、可 diff、可回滚、可增量。
- 大 prompt 无法并行；SDD 的页面/实体/模块可以按文件并行。

### 2.2 三条硬约束（代码可验证）

- **产物即事实**：`docs/spec-phase-system-hints.md` 的「跨层联动原则」要求每次修改都同步更新关联文件；跨进程恢复、沙箱重建只认 `specs/` 下的文件；worktree 并行时写操作收敛到主区 `specs/`。
- **阶段即契约**：`SpecPhase` 定义为 `init → requirements → plan → tasks`；requirements 阶段禁止改 `plan/` 与 `src/`；plan 阶段只允许改 `src/app.enums.*.ts` 与 `src/app.dataSources.defaultDS.entities.*.ts`；并明确「不得以 `nasl check` 通过作为完成条件」。
- **校验先于下游**：checker 失败把原因注入 systemPrompt 尾部要求重试；不通过不进入下一阶段。

### 2.3 EARS：把验收规则变成可判定的四槽位

仓库里 EARS 的落点是模板注释，但落成了四种强制句式：

```
在【前提：页面/弹窗/上下文】，
当【触发：角色 + 动作/条件】时，
【系统】按【响应：可观察结果 / 拦截 / 跳转 / 提示文案】。
```

四种句式：

| 句式 | 形态 | 作用 |
| --- | --- | --- |
| A 当前页 | 在**当前页面**，[操作或展示]。 | 强制有页面主语，消除「展示列表」这种无主语句 |
| B 跳转 | 在**当前页面**，点击「X」后，**跳转到「Y」**。 | 强制核对 Y 是否存在、原文是否真的说「当前页只是入口」 |
| C 弹窗 | 在**当前页面**，点击「X」后，**打开「Y」弹窗**。 | 区分页面跳转与弹窗 |
| D 角色 | 当**角色「R」**在**当前页面**时，[展示或操作差异]。 | 权限差异必须显式 |

真实产物示例：

> 在**创建**弹窗中，当**管理员**提交时图书名称或图书作者为空、或字符串全为空格时，系统拦截提交并在对应字段提示错误。

价值（按可验证性排序）：

1. **消除模糊词**：禁止「等等 / 忽略 / 包括但不限于」，要求穷举；
2. **明确触发条件**：把「支持查询」拆成「按名称模糊」「按状态精确」两条；
3. **拆分复合需求**：条件分支必须拆成多条；
4. **量化非功能需求**：异常/边界作为独立验收类别；
5. **可被下游消费**：实体字段设计要引用对应验收规则，EARS 句子成为建模输入。

> 面试点：**「EARS 不是为了好看，是为了让每条验收都能映射成一条测试或一个 logic 入参。」**

### 2.4 Code2Spec：存量代码逆向成 Spec

流程（specify 阶段三 `specifyGenerateRecords`）：

1. **抽骨架**：脚本从 `src/` 的 naturalTS 生成 `records/route-*.json`、`entities.json`、`enums.json`；
2. **逐路由反推**：每个 route 一个 agent，输入 = 原始需求 + route JSON + 对应源码；要求输出 `title/description/related/reason`，**禁止脱离源码臆造**；
3. **一致性闸门**：脚本汇总 `routes.json`；失败循环「运行脚本 → 读问题 → 改文件 → 再运行」；
4. **生成功能目录**：只取 `action === 'update'` 的路由，得到「本轮要动的页面」；
5. **注入存量约束**：`related=false` 的存量页面不得出现在功能目录，也禁止判定为「页面缺失」而重建。

关键取舍：Code2Spec 不追求「还原完美需求」，而是产出**三件可判定的事实**：

- 页面存在且叫什么；
- 与本轮需求是否相关（`related`）；
- 与需求的差异是什么（`reason`）。

这三样直接决定「新建 / 修改 / 忽略」三条任务分支，避免存量应用被整体重造。副作用是存量缺陷会被写成「实现如此」，所以**人工评审要看 `reason`，不是 `description`**。

### 2.5 为什么企业场景需要「可校验的规范」

1. **一致性可被机器判定**：内置角色、内置权限实体这类组织约定，写成 checker 才能每轮强制；
2. **改动影响面可枚举**：删除功能模块时必须 grep 穷举所有 spec 文档，并列出必查清单；
3. **长程失败可定位**：阶段 + PENDING + checker 反馈，把失败收敛到「某阶段某文件」；
4. **多端/存量/权限必须先约束后生成**：三者都不是提示词能保证的。

---

## 3. 系统架构

### 3.1 全景

```mermaid
flowchart TB
  subgraph Client["低码设计器（spec-plugin）"]
    Chat["对话 / 规格评审"]
    TaskView["任务视图 / Diff"]
    Snapshot["快照 / 回滚"]
    Store["spec-client-store<br/>files / sandbox / chat / snapshot / spec / editor"]
  end

  subgraph Server["spec-server（Koa + Socket.IO + ModuleRegistry）"]
    Cmd["命令分流<br/>/speckit.* /wave.* /yui.* /api/*"]
    Exec["SpecExecuteService<br/>阶段执行 + status.json"]
    Task["TaskService<br/>任务生成/执行/计费"]
    Snap["SnapshotService + GitManager<br/>before/after 快照"]
    Conv["conversation-orchestration<br/>intent_router / fix / fallback"]
    Modules["modules<br/>spec / codewave-publish / workspace-sessions / skill / session-git-changes"]
  end

  subgraph Sandbox["Wave Sandbox（bwrap）"]
    Speckit["Speckit executor<br/>串行/并行/重试"]
    Agent["wave-agent / OpenCode runtime"]
    Tools["工具：文件 / 命令 / NASL CLI / 浏览器 / 知识"]
    Runtime["运行时：文件 / 端口 / 预览"]
  end

  subgraph Platform["平台服务"]
    Storage["NASL Storage<br/>文件 / 快照 / 发布"]
    Gateway["模型网关"]
    Doc["文档解析服务"]
    Test["自动化测试服务"]
    Bench["Benchmark / 评测"]
  end

  Chat --> Store
  TaskView --> Store
  Snapshot --> Store
  Store <-->|"HTTP + Socket.IO"| Cmd
  Cmd --> Exec
  Cmd --> Task
  Cmd --> Snap
  Cmd --> Conv
  Exec --> Speckit
  Task --> Speckit
  Speckit --> Agent
  Agent --> Tools
  Agent <--> Gateway
  Agent <--> Storage
  Agent --> Runtime
  Runtime --> Storage
  Exec --> Test
  Test --> Bench
  Doc --> Cmd
```

### 3.2 一次请求的生命周期

```mermaid
sequenceDiagram
  participant U as 用户
  participant C as 设计器
  participant S as spec-server
  participant A as Agent
  participant SB as 沙箱
  participant NS as NASL Storage

  U->>C: 上传 PRD / 输入需求
  C->>S: /wave.parseDocument
  S->>S: 文档解析 → inputs/spec.txt
  U->>C: 点「生成规范需求」
  C->>S: /speckit.specify
  S->>S: 取 status.json，定位阶段
  S->>SB: 同步文件 / 建沙箱
  S->>A: 阶段 prompt + files + checker
  A->>SB: 读写 specs/、跑脚本
  A-->>S: 返回结果
  S->>S: checker 校验；失败注入原因重试
  S-->>C: Socket 事件（进度/块/问题）
  C->>S: 用户确认 → /api/spec/confirm
  S->>NS: 提交 after 快照
  U->>C: 点「生成技术设计」→ /speckit.plan → 同理
  U->>C: 点「生成任务」→ /speckit.tasks
  U->>C: 点「全部执行」→ /wave.runAllTask
  S->>A: 逐原子任务生成 src/
  A->>SB: nasl check / 测试
  S->>NS: 同步代码 / 发布
```

### 3.3 spec-server 的组成

| 组件 | 职责 | 关键文件 |
| --- | --- | --- |
| 命令层 | 命令分流、Socket 事件、模块注册 | `src/index.ts`、`src/server.ts`、`src/modules/*` |
| 编排层 | 阶段树、执行器、checker、状态注入 | `src/utils/customWaveAgent/speckit/*` |
| Agent 层 | 模型路由、工具、技能、会话 | `src/utils/customWaveAgent/*`、`src/opencode/*`、`src/skill/*` |
| 任务层 | 任务生成、解析、执行、历史 | `src/services/task-manager/*`、`task-service.ts` |
| 会话层 | 意图路由、消息队列、活注入、worktree | `src/services/conversation-orchestration/*`、`workspace-sessions/*` |
| 快照层 | before/after 快照、未确认变更、回滚 | `snapshot-service.ts`、`git-manager.ts` |
| 平台对接 | 存储、发布、文档解析、测试、计费 | `src/apis/*`、`src/services/*` |

### 3.4 部署形态

- 每个用户会话/应用一个 **sandbox**（bwrap 隔离），spec-server 跑在沙箱内或作为沙箱的控制面；
- 多会话通过 **worktree** 并行（同一仓库不同工作树），`specs/` 写操作收敛到主区；
- 模型请求走统一网关（`AGENT_BASE_URL`），便于计费、限流、灰度；
- 规范文件与 Natural TS/NASL 应用同步到 NASL Storage，设计器可实时看到文件变化。

---

## 4. 规范体系（文件级）

### 4.1 目录总览

一个典型 spec 目录（`specs/001-spec/`，约 140 个文件、6.5k 行）：

```
specs/001-spec/
├── status.json                 # 阶段游标：current/next/status/percent
├── records/                    # 事实层：源码/端/路由/实体/枚举的快照
│   ├── frontends.json
│   ├── routes.json
│   ├── route-{frontend}-{alias}.json
│   ├── views.json / entities.json / enums.json
│   └── existing-routes.md
├── requirements/
│   ├── index.md                # 需求大纲
│   ├── persistent/             # 过程产物（可 PENDING、可重跑）
│   │   ├── precheck.md
│   │   ├── cornerstone.md
│   │   ├── application-manual.md
│   │   ├── existing-app-analysis.md
│   │   ├── menus.md / menus.json
│   │   ├── point-{模块}.md
│   │   ├── ignored-point-{模块}.md
│   │   ├── terms-module-{模块}.md
│   │   ├── data-model-{模块}.md
│   │   ├── design-{端}-{模块}.md
│   │   ├── checklist-module-{端}-{模块}.md
│   │   ├── page-source/ page-hidden/ page-point/ page-point-domain/
│   │   ├── baseline/            # plan 阶段唯一输入源
│   │   └── _meta/               # 中间决策 JSON
│   └── standard/
│       ├── terms.md / business.md / ui-design.md
│       └── module-{端}-{模块}.md
├── plan/
│   ├── index.md
│   ├── application-structure/
│   ├── integration/
│   ├── data-model/{index,entities,enums,er-diagram}.md + entity-*.md + _meta/
│   ├── frontend/index.md + routes.md|routes.json + view-{端}-{路径}.md
│   ├── backend/logic-*.md
│   ├── dependencies/component-*.md
│   └── process/
├── tasks/index.md
├── prototype/                  # config.json + HTML
├── .changelogs/{requirements,plan,tasks}/*.md
└── build/
```

### 4.2 每层的职责

| 层 | 回答的问题 | 关键约束 |
| --- | --- | --- |
| `records/` | 事实是什么（端/路由/实体/枚举/存量） | 由脚本生成，**禁止 AI 手写** |
| `requirements/` | 业务要什么 | EARS 句式、行号引用、忽略项显式 |
| `plan/` | 技术上怎么做 | 实体/接口/路由/页面/流程可被下游直接消费 |
| `tasks/` | 先做什么、后做什么 | 树序 = 拓扑序；原子任务可执行 |
| `status.json` | 做到哪了 | 只有 update-status 脚本能写 |

### 4.3 模板工程学：模板是「给模型的程序」

- 模板里 80% 是注释规则（`menus-template.md` 139 行里 120+ 行是规则）；
- 模板和 checker 是同一规则的两面：模板说「必须有内置登录/无权限页/权限中心」，checker 就硬校验；
- 模板是 system prompt 的一部分，不是给人看的文档；
- 代价：模板维护成本高；降本手段是「按阶段/版本复用 + mixin + Yui 的 schema 约束」。

### 4.4 没有 YAML frontmatter，H1 才是主键

- 真实约定：首行 H1 是主键（`# {层级路径}（{alias}）` / `# {子域}-实体-{中文}（{英文}）`）；第二块是 `- **生成时间**` 元信息；模板 HTML 注释必须在交付前删除（`<!-- PENDING -->` 除外）。
- 好处：渲染干净、模型不在 YAML 缩进上犯错；坏处：无结构化元信息，只能靠正则从正文抓。
- 命名规则写在脚本里（实体 `entity-{中文}-{英文}.md`、页面 `view-{端}-{路径}.md`），不在文档里——这是「脚本是唯一事实源」的体现。

### 4.5 PENDING：长任务的断点续跑与防假完成

- `PENDING = '<!-- PENDING -->'`；
- 骨架脚本先把所有待填文件写成 PENDING；LLM 只填内容；
- checker 检测 PENDING，命中即失败并把原因注入下一轮；
- `createPendingParallelArrayByGlob` 只派「仍含 PENDING」的文件，天然支持断点续跑；
- `check-pendings.mjs` 全量收口，全部清除才算阶段完成。

### 4.6 checker 三层

| 层 | 校验什么 | 例子 |
| --- | --- | --- |
| 文件级 | 存在/非空/无 PENDING/无模板注释残留 | `createCheckerForFile` |
| 结构级 | JSON schema、naturalTS、路由 alias 唯一、ER 与实体同步 | `check-naturalts.mjs`、`check-frontend-routes.mjs` |
| 语义联动 | 跨层引用一致性、模糊词/类型词黑名单 | `check-talk.mjs`、`check-keywords.mjs` |

> 规模：`.specify/scripts/javascript` 下约 257 个 `.mjs`，其中 `check-*` 106 个、`extract-*` 50 个、`*-dual` 23 个。这是 SDD 真正的「护城河」——不是提示词，是**可执行的领域规则**。

---

## 5. Specify：需求规范生成

### 5.1 六阶段总表（`specify-v1`）

| 阶段 | 做什么 | 并行 | 产物 | 校验 |
| --- | --- | --- | --- | --- |
| 一 目录与输入 | 建规范目录、拉输入、初始化 | 否 | `requirements/` 目录、`spec.txt` | 目录/文件存在 |
| 二 需求分析 + 澄清 | 读 PRD、产出 precheck、逐条澄清 | 否（澄清是串行问答） | `persistent/precheck.md` | 关键问题清零 |
| 三 功能目录/事实层 | 审批流决策 → 权限补齐 → 并行（业务流程/操作手册/存量记录）→ 功能目录 | 部分并行 | `cornerstone.md`、`application-manual.md`、`records/*`、`menus.md` | `check-menus`、`check-keywords`、`check-talk` |
| 四 需求要点 | 按功能模块并行生成要点；校验手册/流程 | 按模块并行 | `point-{模块}.md`、`design-*.md` | 行号引用、覆盖 |
| 五 术语/忽略/业务 | 忽略项、业务流程、术语表、手册校验 | 并行 | `ignored-point-*`、`standard/business.md`、`standard/terms.md` | 角色/术语一致性 |
| 六 规范需求 | 总纲要、规范详情、UI/UE、数据要点、baseline 原料 + 构建 | 多路并行 | `requirements/index.md`、`standard/module-*.md`、`baseline/*` | `check-everything`、baseline 校验 |

> 注意：README 里写的「六阶段」与实际代码的 `specify-v1` 有差异（阶段三/六的子步骤更多）。面试时以代码为准，讲「六阶段骨架 + 阶段内并行」。

### 5.2 阶段一：目录与输入（零 LLM）

- 建 `requirements/persistent`、`standard`、`records`、`.changelogs` 等目录；
- 把 `inputs/spec.txt`、已有应用源码、模板文件准备好；
- 初始化 `status.json`；
- 这一步是纯脚本，作用是「让后续阶段有确定的文件系统布局」。

### 5.3 阶段二：需求分析 + 澄清循环

这是 SDD 最像「产品经理」的一步：

1. 模型先读 PRD，写一份 `precheck.md`：业务背景、范围、角色、核心流程、P0 问题清单；
2. 澄清问题**先写纯文本** `tmp/precheck-questions.txt`（禁止直接写 JSON，避免转义/语法错），脚本再解析成 JSON；
3. 每个问题生成一个独立 phase，`disableAskUserQuestion: false`（只有这里开放提问工具），要求「本次只提交这一个问题」，并附带**初步解决方案作为选项**、推荐项放最前；
4. 回答结构化追加到 `precheck.md`；
5. 最后问「是否继续讨论」：选「直接进入文档生成」写 `{"continue": false}`，选「继续讨论」回到 QA 循环；
6. 新一轮 specify 起始即作废上一轮残留的 `continue` 文件，防止串轮。

**为什么一次只问一个问题**：

- 多问题合并会让模型「自问自答」或漏答；
- 单问题可以带选项 + 推荐项，把开放问答变成低成本选择；
- 代价是轮次多，所以有「直接进入文档生成」的开关。

### 5.4 阶段三：功能目录与事实层

这一步把「需求」变成「可导航的结构」：

- **审批流决策**：先问清是否涉及审批流，生成决策文件；不涉及则后续流程阶段整段跳过（零 LLM 成本）；
- **权限补齐**：读 baseline 的角色权限矩阵，补权限相关需求；
- **并行三件事**：
  - 业务流程（`cornerstone.md`）：主链路、异常、边界；
  - 应用操作手册（`application-manual.md`）：按角色/页面描述操作；
  - 存量记录（`records/*`）：Code2Spec，从源码反推路由/实体/枚举；
- **功能目录**（`menus.md` / `menus.json`）：层级化的功能模块，是多端建模的第一级坐标。

校验重点：

- 必须包含内置登录/无权限页/权限中心；
- 功能名必须中文、不得英文；
- 每个功能必须能映射到页面/路由；
- `records/routes.json` 由脚本生成，AI 不得手写（checker 会强制重跑脚本）。

### 5.5 阶段四：需求要点（按模块并行）

- 每个功能模块一个 agent，输入 = 该模块的需求原文切片 + 术语 + 已有设计；
- 输出 `point-{模块}.md`：范围、角色、流程、字段、校验、异常、验收；
- **每条关联段落带行号引用**（`L12,18`），模型无法编造，checker 能验证引用是否落在原文范围；
- 并行度默认 45（env 可覆盖），但每 3 秒错峰启动，避免打爆网关；
- 同时校验操作手册与业务流程的一致性，避免「手册写了、流程没写」。

### 5.6 阶段五：术语、忽略项、业务流程

- **术语表**：统一业务名词（同一概念只能有一个名字），后续实体/字段命名都引用它；
- **忽略项**：显式记录「本轮不做」的需求点，避免「没做」和「决定不做」混淆；
- **业务流程**：跨模块的主链路、状态机、异常路径；
- 三者并行，最后统一校验。

### 5.7 阶段六：规范需求 + baseline

两件事：

1. **规范详情**：每个页面一份 `standard/module-{端}-{模块}.md`，是「人可读、可评审」的最终需求；
2. **baseline 构建**：把 checklist、`data-model-*`、`spec.txt` 反查合并成：
   - 4 个全局切片：`global-roles.md`、`global-state-machine.md`、`global-contract.md`、`global-nonfunctional.md`；
   - N 个页面切片：`page-{模块}-{页面}.md`；
   - `manifest`：切片清单 + 哈希，供 plan 阶段做增量。

> 为什么 baseline 在 specify 末而不是 plan 初：baseline 是「需求侧的唯一输入源」，放在 specify 末可以让 plan 阶段一上来就只读一个目录；同时 specify 自己也要用它做覆盖收口。

### 5.8 多端（dual）：mixin 而不是 fork

- 触发条件：`records/frontends.json` 存在且端数 > 1；
- 做法：`config/dual/` 用 **mixin** 在 specify 三~六阶段、plan 一/三/六阶段打补丁，`specify.ts` / `plan.ts` 零修改；
- 端定义：`frontends.json` 的 `[{name,type,title,path}]`；pc 有且仅一个，h5 可多个；
- 坐标：`menus.levels[0] = 端 title`、`routes.frontend = 端 name`、`route-{frontend}{path}.json`；
- 校验：23 个 `*-dual.mjs` + `checker-for-*-dual`，校验「端覆盖、菜单首级、路由归属、权限视图依赖」；
- **单端 → 多端不可逆**：一旦写入端坐标，再删 `frontends.json` 会让 checker 把所有 `levels` 首项当成一级功能；与其做不可靠迁移，不如禁止逆操作。

> 真实坑：dual 落地后发现 checker 内部硬编码单端（`menus.md`、`app.frontendTypes.pc...`），所以后来统一改成「入口脚本隔离 + dual 变体」，而不是在 checker 里写 if/else。

### 5.9 原型（prototype）：需求与设计之间的视觉契约

- **为什么**：plan 阶段才产出 `ui-design.md`，在此之前业务方看不到「长什么样」，评审只能靠文字；
- **位置**：在 requirements 与 plan 之间插入可交互 HTML 原型；
- **链路**：`/speckit.prototype` → `/speckit.analyze` → `/speckit.regenerate` → `/speckit.modify`；
- **产物**：`prototype/config.json` + HTML；静态资源通过 `/specs/{spec}/prototype/*` 提供；
- **状态**：`metadata.json` 的 `prototypeStatus`；
- **取舍**：原型是**可评审的视觉契约**，不是最终代码；它不进入 NASL，只作为 plan 的输入之一。好处是早对齐，代价是多一轮生成与评审。

### 5.10 文档解析：把 PRD 变成可引用的 `spec.txt`

- 入口：`/wave.parseDocument`；
- 服务：`AttachmentProcessor` → 文档解析 API（PDF/Word/Excel/图片，OCR/多模态）；
- 环境变量：`DOC_PARSE_*`（OCR 方式、分析方式、图片 OCR 开关等）；
- 产物：`inputs/spec.txt` + `.data/parse-document-results.json`；
- 可靠性：30 分钟未完成判宕机；进度上限 99.99%；失败可重试；
- 设计：**解析与生成解耦**——先把文档变成带行号的纯文本，后续所有引用都基于行号，模型无法「编造原文」。

> 为什么行号这么重要：`point-*.md` 每条关联段落都带 `L12,18`，checker 能验证引用是否落在原文范围；这是「防模型幻觉」最便宜、最有效的手段。

---

## 6. Plan：技术设计

### 6.1 先厘清三个「plan」

| 名称 | 文件 | 状态 | 说明 |
| --- | --- | --- | --- |
| legacy plan | `config/plan.ts`（约 2000 行） | 未注册 | 旧的七阶段叙事；只作为 step 仓库被 v7/v8 复用 |
| plan-v7 | `config/v7/plan-v7.ts`（约 54KB） | 当前默认 | 11 阶段，含流程 SDD |
| plan-v8 | `config/v8/plan-v8.ts`（664 字节） | 命令别名 | 直接复用 v7 phases，只换 command 名 |

> 面试时不要說「v8 比 v7 强」。v8 是灰度切流标签：`SPEC_EXECUTE_SERVICE=plan-v8` 时才走 v8，否则一律 v7；profile 在进程启动时冻结。

### 6.2 plan-v7 的 11 个阶段

| 阶段 | 描述 | 关键动作 |
| --- | --- | --- |
| 一 | checklist + spec.txt → baseline + overview.json → 权限/组织基础域前置定稿 → 域划分 + 服务集成 + 关键字修复 | baseline 构建、polyfill、预扫、permission、overview、integration |
| 二 | 概念提取 + 字段提取 ‖ 存量归域 → barrier 后骨架合并 | 流程注册表身份段、概念/字段提取、存量归域、骨架合并 |
| 三 | 域内合并消歧 + 英文命名 + 上游判定（全域并发）+ UIUE 不存在则生成 | Phase 4a 域内合并、UIUE |
| 四 | 域间合并（跨域重名决策三段式 + FK 回填 + 全域校验）+ 权限覆写设计 | Phase 4b 跨域、FK、权限 |
| 五 | 规格→TS 转写（全量并发）+ 收口哨兵 | 9 个确定性 command → 按域转写 → 6 个 checker 串联 |
| 六 | ER 图 + 业务模块详情、特殊组件 + 前端页面（并行） | 前端视图、特殊组件、ER |
| 七 | 项目总览 | `extract-plan-outline.mjs`（零 LLM） |
| 八 | 流程清单落定 | 冻结绑定关系、校验、生成流程设计文档 |
| 九 | 流程设计成稿 | 依赖库声明、并发完善流程设计 + 流程 TS |
| 十 | 业务对接与门禁 | 页面落地、业务对齐、端覆盖/权限镜像/无人审批门禁 |
| 十一 | 终检与产出 | Review、同步 aux、嵌入流程 TS、清理、汇总 |

> 阶段八~十一**无条件声明**，但子阶段用 `skipIfNoProcess` 包装：不涉及审批流时零子步执行、零 LLM 成本。容器不挂 checker（挂闸会导致失败重跑整段）。

### 6.3 baseline 增量：接近「构建系统」的一段

阶段一最复杂的是 baseline 的 verify+patch（一个 200 行 IIFE）：

1. 读 specify 产的 `baseline-manifest.json`（读不到 → full 兜底）；
2. 枚举当前 `checklist-module-*.md` / `data-model-*.md` 的 sha256；
3. 算当前 `spec.txt` 的 sha256（从 input-manifest 取 relPath，不信绝对路径）；
4. 算 `missingPageStems`；
5. 调纯函数 `computeBaselineStaleness`；
6. 把 staleness 挂到内存（不读文件），并写 `staleness.json`（仅审计）；
7. 按决策返回 children：

| 决策 | children | 语义 |
| --- | --- | --- |
| `skip` | `[]` 或仅跨页补足 | baseline 完好，零 LLM |
| `targeted-pages-only` | prepare + pageBatches + index + gapCheck | 只重跑 stale 页 |
| `targeted-with-globals` | 再加 global/summary | stem 增删 → global 全量 + page 定向 |
| `full` | 全量 | 兜底 |

> 这是整套系统最像 Make/Bazel 的一段：**输入哈希 + 清单 + 决策表 + 定向重跑**。收益是「spec 没变时 plan 阶段一几乎零成本」，代价是 200 行 IIFE 与 4 个 manifest。

### 6.4 数据建模：域、final spec、合并决策日志

plan 的核心是把需求变成**可转写为 NASL 的实体/枚举模型**：

- **域（domain）**：按业务模块划分，每个域一个 `final-entity-spec-{domain}.json`；
- **概念/字段提取**：每个页面/文档一个 agent，输出候选实体/字段 JSON；
- **域内合并（4a）**：同域重名/同义合并，冲突写 `merge-decision-log-{domain}.json`；
- **域间合并（4b）**：跨域重名三段式决策（保留/引用/合并）+ FK 回填 + 全域校验；
- **4c 反向 review**：正向 checker 只能证「已知源有落点」，无法证「spec 要求但没产出」；4c 用 `operation-links.json` 做反向覆盖 + 自动补录；
- **TS 预生成**：把 final spec 转写成 `app.enums.*.ts` / `app.dataSources.defaultDS.entities.*.ts`，再让 checker 校验；
- **收口哨兵**：先跑确定性修复脚本，再挂 LLM 兜底，checker 用 6 个脚本 `&&` 串联。

**关键取舍：决策与执行分离**

LLM 只输出「决策 JSON」（合并/引用/保留），脚本负责 apply。原因：

- LLM 整文件重写大 JSON 干机械活，慢且易错；
- 单 agent 341s 会成为 barrier，卡住后续阶段；
- 决策 JSON 小、可校验、可重放；apply 脚本确定、可测试。

### 6.5 确定性优先：先跑 9 个 command，再进 LLM

阶段五的顺序：

`init-domain-index` → `supplement-existing-entities` → `reconcile-dangling-fks` → `normalize-framework-transmit-enums` → `createPhase5Batches`（规格→TS）→ `check-existing-field-immutability --global` → `cleanup-plan-v1-markdown` → `fix-entity-enum-types` → 4 个 `aggregate-*`。

然后才是「收口哨兵」：`apply-sentinel-fixes.mjs` 确定性修复 → LLM 兜底。

**为什么**：机械活（建索引、补实体、修 FK、归一枚举、聚合）交给脚本，模型只处理「需要理解」的冲突。这样既省 token，又让失败可定位。

### 6.6 收敛与失败：两个真实案例

**案例 1：checker 串联导致 N 轮收敛（9 分钟 → 30 秒）**

- 现象：4b-4b 的 `_global` 修复 agent，checker 用 7 组 `&&` 串联，N 类错误 = N+ 轮；两个 `_global` agent 贡献 9 分钟。
- 根因：7 组 checker 中 5 组是 per-domain checker，错误收集阶段已精确路由到真实 domain，永远不会进 `_global`；但 `_global` 无条件跑全部 7 组。
- 修复：新增 `check-global-all.mjs`，第一层 gate 短路（decision-structure），第二层只并行跑 `_global` 真正需要修的 2 个 checker（orphan + discarded-cross-domain）；enum-ref-closure 改为按域分流。
- 效果：`_global` checker spawn 67 次（~13s）→ 15 次（~3s）；收敛轮数从 N 类 = N+ 轮 → 2 轮上限；预计 `_global` 总耗时 9min → <30s。

> 面试点：**「checker 不是越多越好，要分层：gate 短路 + 按域分流 + 只跑真正相关的规则。」**

**案例 2：阶段五 29 分钟 / 322 个 subagent / 2.39M token**

- 现象：跨域合并阶段 wall 29min、322 个 subagent、2.39M token。
- 根因链：schema 错配 → 全量触发 4b-4b 修复循环 → 套模板占位符；FK 回填 agent 用 force-rewrite 整文件重写干机械活，单 agent 341s 成为 barrier；修复轮 LLM 整文件重写大 JSON。
- 治理：决策/执行分离（LLM 只出决策，脚本 apply）+ 修复轮只输出被点名实体的子集 + checker 分层 + 哨兵拆分。
- 效果：单点耗时下降、barrier 消除、token 显著下降（项目度量）。

### 6.7 流程 SDD（阶段八~十一）

- **阶段八 清单落定**：冻结绑定关系（流程名、uniqueKey、绑定实体），校验后直接生成流程设计文档（纯确定性，无 LLM 校对）；
- **阶段九 设计成稿**：声明依赖库，并发 8 完善各流程设计文档 + 流程 TS（最重，独立成段便于观察）；
- **阶段十 业务对接与门禁**：流程业务对接（页面落地 + 业务对齐）+ 3 个只读门禁（端覆盖 / 权限镜像 / 无人审批），并发 3 压缩串行等待；
- **阶段十一 终检与产出**：Review 与修复 → 同步 aux → 嵌入流程 TS → 终检清理 → 汇总。

> 设计动机：**单个阶段执行时间不宜过长**；把「清单/设计/对接/终检」拆开，既便于观察耗时，也便于失败重试。

### 6.8 权限/组织基础域：先定稿，再建业务域

企业应用里「用户、角色、部门、权限」是跨域基础设施。如果让每个业务域各自建一套，会出现：

- 同一个「部门」被建成多个实体；
- 角色/权限枚举不一致；
- 业务域 FK 指向不同的用户表。

所以 plan 阶段一先做**权限/组织基础域前置定稿**：

- 强制使用内置 `LcapUser / LcapRole / LcapDepartment`；
- 强制包含 `DEV-AdminRole`（超级管理员）；
- 角色权限矩阵写进 `baseline/global-rbac.md`；
- 后续业务域遇到「用户/部门/角色」时，只能引用主域定稿实体，不能重建；
- 权限覆写（permission override）单独设计，避免和业务逻辑耦合。

流程阶段还有 3 个只读门禁：端覆盖、权限镜像、无人审批——把「权限/多端/审批」从「靠模型自觉」变成「必须过的检查」。

> 面试点：**「为什么权限要先定稿？」** 因为它是**跨域共享实体**，越晚定稿，返工面越大；这也是「先约束后生成」的典型。

---

## 7. Coverage / Tasks / Build / Menus / Code 衔接

### 7.1 coverage：一个被复用的能力单元

- 配置里只有 1 个阶段 1 个命令：`extract-ignored-points.mjs`；
- 原先的 LLM 子步骤与并行数组都被注释掉，当前是**纯脚本**；
- 真实用途不在编排主链，而在 `SpecSummaryService`：用户点「生成需求概要」时先跑一次 coverage 补覆盖率标注，再生成摘要；
- 这说明：**command 不只是用户命令，也是可复用的能力单元**。

### 7.2 tasks：12 行 command + 373 行脚本，零 LLM

`config/tasks.ts` 只有一条 `extract-tasks.mjs`。拆任务的「智能」全在脚本规则里：

| 输入 | 用途 |
| --- | --- |
| `plan/data-model/enums.md` | 「开发所有实体和枚举」一条 |
| `plan/frontend/routes.md` 的 JSON | `alias→path`、`alias→index`，用于排序 |
| `plan/frontend/view-*.md` | 每页一个任务组；解析「依赖的服务端逻辑」「特殊组件」章节 |
| `requirements/standard/ui-design.md` | 每页的 UI/UE 引用 |
| `records/processes.json` | 「业务流程」分组 |
| `plan/backend/logic-lcap_*.md` | 「开发权限模块」分组 |
| `records/frontends.json` | 按端生成主题任务 |

输出 `tasks/index.md` 的缩进 checklist：

```
- [ ] 数据建模：
  - [ ] 开发所有实体和枚举。遵循技术设计：[数据建模-枚举](...)
- [ ] 整体风格和布局：
  - [ ] 调整主题风格（PC）。...
  - [ ] 开发前端页面 总览页（dashboard）。...
- [ ] 开发业务模块 图书管理的前后端功能：
  - [ ] 开发服务端逻辑 查询图书，遵循技术设计：[...]
  - [ ] 开发特殊组件 二维码，遵循技术设计：[...]
  - [ ] 开发前端页面 图书管理，遵循技术设计：[...]
```

三个确定性细节：

1. **排序**：`/dashboard` → `/permissionCenter` → `/login` → `/noAuth` → `/index` → `/home` 优先，其余按 routes 下标，同键按 viewName 字典序——让基础页先做；
2. **特殊组件可跳过**：设计文档标注「已完成」或「依赖库版本」时，不生成任务；
3. **双路实现必须逐字一致**：脚本版与 code-ahead 版由契约测试锁定（脚本随模板投放，无法 import `src/`）。

`mergeTasks` 而非覆盖：按 title/type/keyDocPath 匹配，**保留旧 status**——重新生成任务不丢进度。

### 7.3 build：脚手架与应用项目代码

- `build/index.ts` 是 7 阶段脚手架生成；
- 与 plan 的区别：plan 产出「设计文档」，build 产出「可运行的工程骨架 + 首批代码」；
- 适合「先搭起来，再逐任务填」的交付模式。

### 7.4 menus：功能目录重建

- 从 `records/` 与 `requirements/` 重建功能目录；
- 用于存量应用改动后同步菜单；
- 与 specify 阶段三的区别：menus 命令是「重建」，specify 是「首次生成 + 评审」。

> 这一组「小命令」体现了一个设计哲学：**主链负责从 0 到 1，小命令负责从 1 到 N 的增量维护**。

### 7.5 Code：LLM 生成 Natural TS，再解析成 NASL

这是 SDD 最容易被讲错的一段：**Code 阶段的产物不是 NASL JSON，而是 Natural TS/TSX 源码**。

```mermaid
flowchart LR
  T["TaskManager<br/>原子任务"] --> P["prompt<br/>genView/genLogic/genProcess"]
  P --> L["LLM 生成<br/>src/app.*.ts(x)"]
  L --> C["nasl check<br/>/check/tsx 语义检查"]
  C -->|失败| F["修复轮"]
  F --> L
  C -->|通过| P2["nasl parse<br/>/parse/tsx → NASL AST"]
  P2 --> S["平台同步<br/>update-app-in-ide / NASL Storage"]
  S --> IDE["IDE / 预览 / 发布"]
  L --> C2["nasl compile<br/>/compile/tsx → Vue/JS"]
  C2 --> IDE
  IDE -->|反向| D["nasl download-app-from-ide<br/>→ src/ Natural TS"]
```

关键步骤：

1. **TaskManager 取原子任务**，组装 prompt（`genView` / `genLogic` / `genProcess`…），要求输出 `src/app.*.ts(x)`；
2. **LLM 生成 Natural TS/TSX**：`$View` / `$Logic` / `$Variable` 装饰器、`app.*` 命名空间、JSX；
3. **`nasl check`**：`@nasl/cli` 把 `src/` 组合成 `fullNaturalTS`，调用 NASL 服务的 `/check/tsx` 做语义检查（不是只跑 tsc）；
4. **`nasl parse`**：把 Natural TS 解析成 NASL AST JSON（`/parse/tsx`）；
5. **平台同步**：`nasl update-app-in-ide`（Agent bash 里是 deny，由平台/受控流程执行）把 app 写回 IDE/NASL Storage；IDE 预览/发布仍走 NASL AST；
6. **`nasl compile`**：编译成 Vue/JS（`/compile/tsx`），用于预览/构建；
7. **`nasl download-app-from-ide`**：反向把 IDE 应用拉成 `src/` Natural TS，用于启动/发消息前同步与 Code2Spec；
8. **失败闭环**：`nasl check` 报错 → 修复轮 → 重跑；E2E/单测由 heal loop 负责。

为什么这样设计：

- LLM 擅长 TS/TSX，不擅长 NASL JSON；
- parser 是「语义闸门」：TS 语法写得再花，解析不过就不是合法 NASL；
- Natural TS 可 diff、可 review，便于人工确认与 badcase 回流；
- **IDE/LS/生成器仍以 NASL AST 为准**，Natural TS 只是 SDD 的源码表示。

> 三个命令别混：`nasl check` 是语义检查，`nasl parse` 是转 AST，`nasl compile` 是转 Vue/JS。

---

## 8. 执行引擎：把阶段树解释成 LLM / 脚本 / 命令

### 8.1 command 与 phase

- **command** 是阶段树的注册键，不是业务动作。当前注册：`specify-v1`、`plan-v7`、`plan-v8`、`coverage`、`tasks`、`build`、`menus`。
- **phase** 是普通 JS 对象，被 `executePhases` 递归解释，有四种形态：

| 形态 | 判定 | 执行 | 说明 |
| --- | --- | --- | --- |
| 容器 | 有 `children` | 合并父属性 → 递归 | 可嵌套；父 `files` 与子 `files` 合并 |
| command | `type:'command'` + `bash` | `execAsync` | 不走 Agent；给前端伪造一个 Bash 工具事件 |
| script | `type:'script'` + `run` | 进程内 TS 函数 | 伪造 `Script` 工具事件 |
| agent | 其余 | 拼 prompt → Agent | 带 checker 重试 |

**阶段配置字段**：

| 字段 | 作用 |
| --- | --- |
| `title` | 阶段短名，`status.json` 的 key，`executorByPhase(command, title)` 的筛选键 |
| `description` | 人类可读描述，写进 status 与 trace |
| `featurePhaseName` | **选模型的唯一依据** |
| `files` | 注入上下文；支持 glob、`file:10-20` 行号切片、`isSystemPrompt` |
| `systemPrompt` / `requirement` | 父子**拼接**而非覆盖 |
| `checker` | 函数/数组/带重试上限；失败**重跑整段 callback** |
| `children` | 子阶段；`ParallelArray` 表示并行 |
| `envs` | 执行前写入 process.env（切换模型/开关） |
| `doneByPlatform` | 状态推进交给平台脚本，省一次模型往返 |
| `ensureSpecDirectory` | 阶段前自愈活跃规范目录 |

> 注意：没有 `tools` 字段（工具裁剪靠 4 个 `disable*` 布尔）、没有 `outputs` 字段（输出由 checker 校验的路径隐含表达）。这套配置是「执行指令 + 上下文 + 验收断言」的混合体，不是声明式 DSL。

### 8.2 执行链

```
SpecExecuteService.executeByPhase(sessionId, msg)
  → parsePhaseTitle() 读 status.json 的 current/next
  → executorByPhase(command, title)
      → getPhaseGroup(command) → injectStatusUpdates()
      → Langfuse createSpan
      → for phase of phases:
          executePhases(phase)
            → 容器：withParentProps 合并 + 递归 + 容器 checker
            → ParallelArray：展开函数项 + executeWithConcurrencyLimit
            → 普通数组：串行
            → 叶子：processPhase
                → 写 envs / 建 span / command|script 分支
                → resolveMethodProperties 解析函数型属性
                → merged = basic + resolved + options
                → runWithChecker(checker, () => executor(merged))
                      → executor → fulfill → createAgentAndSendMessage
```

三个容易忽略的细节：

1. 多个 checker 是 `Promise.all(...).every(Boolean)`：**并行跑、全部通过**；
2. 容器 checker 必须手动补 `cwd`：`process.chdir` 在并发下会互相覆盖，checker 回退 `process.cwd()` 会读错路径；
3. `executor()` 里有 `process.chdir(options.cwd)` 全局副作用——这是并发路径风险的总根源，后续很多防御都是为它打的补丁。

### 8.3 fulfill：把配置翻译成 prompt

- **路径占位符**是解耦层：配置写 `[规范需求目录对应路径]/persistent/precheck.md`，运行时替换成真实路径；12 个占位符覆盖规范/设计/任务/变更日志/构建产物/模板/知识库/脚本/NASL 知识库/输入/源码。
- **加载策略**：
  1. 含 `*`/`?` → glob 展开；
  2. 去重（父子两级声明同一文件只加载一次）；
  3. **截断**：单文件 600 行、glob 总 1000 行按文件数均分；
  4. 截断提醒：7 条强制规则塞进 systemPrompt（「不许把片段当全文」「必须先搜索后定点展开」）；
  5. `isSystemPrompt:true` 的文件不进 loader，拼进 systemPrompt 尾部；
  6. 最终 systemPrompt = 配置 prompt + 工作目录清单 + 关键知识文件列表 + 截断提醒 + 系统级文件。
- `buildCwdPrompt` 把 12 个目录明文列在 prompt 里，并特意说明「以下只是路径地址，不是英文描述」——这是防模型误判语言的提示词补丁。

### 8.4 并行：45 个名额、3 秒错峰

- `CONCURRENCY_LIMIT` 默认 **45**（不是 README 写的 15），env 可覆盖；
- `CONCURRENCY_START_INTERVAL_MS = 3000`：每个任务比前一个晚 3 秒启动，削平对 AI 网关的瞬时并发；
- `executeWithConcurrencyLimit` 起 `min(limit, tasks)` 个 worker，共享 index 自增取任务；
- plan 实体详情并发 12、存量归域并发 10、implement 默认串行；
- 名义并发 45，但按 3 秒错峰，实际同时在飞的请求远小于 45——**名义并发 ≠ 有效并发**。

### 8.5 三层重试（最容易讲错）

| 层 | 触发 | 上限 | 退避 |
| --- | --- | --- | --- |
| L1 checker | checker 返回 false | 10（默认） | 固定 1s |
| L2 phase | 抛异常 / 普通错误 | 5 | 30s / 60s / 90s / 120s |
| L3 OpenCode | 无 tool 回调 / 无活动超时 | 5 | 5s |

- L1 与 L2 嵌套：每次 L2 内部可能跑满 10 次 L1，理论最坏 5×10=50 次 LLM 调用；
- L1 的关键语义：**checker 失败不是重新校验，而是重跑 callback（LLM）**；所以 checker 必须便宜（脚本），LLM 必须贵；
- checker 可以通过改 `options.systemPrompt` 把失败原因「喂」给下一轮，并用 `__baseSystemPrompt` 保存原值，成功时恢复，避免反馈累加。

### 8.6 取消与错误语义

`onErrorBlockAdded` 被包装后承担四种语义：

| 输入 | 判定 | 行为 |
| --- | --- | --- |
| `Request was aborted` | 用户取消 | `resolve('abort')`，吞掉，不报错 |
| 内部服务异常 | 基础设施问题 | status.json 标 error → `resolve('break')`，**不重试** |
| 普通错误且未到第 5 次 | 业务错误 | 30s×n 后 `resolve('error')` → 外层重试 |
| 普通错误且已第 5 次 | 最终失败 | 上报前端 + `resolve('error')` |

保证：**用户取消不报错、平台故障不重试、业务错误重试且最后一次才打扰用户**。

### 8.7 状态注入与恢复

- 每个阶段组前后注入「更新状态-进行中/已完成」步骤，由 `update-status.mjs` 写 `status.json`；
- `status.json` 只有该脚本能写，阶段推进以文件为准，不依赖内存；
- 恢复时读 `current/next` 决定从哪继续；PENDING 文件决定哪些子任务还要跑；
- `doneByPlatform` 让「状态推进」这一步不花 LLM 往返。

### 8.8 超时

- 单次编排超过 60 分钟会打错误日志，提示「优先检查阶段死循环、checker 重复重试、外部命令阻塞、长时间等待输入、单次编排范围过大」；
- 超时不会强杀，只是告警——因为强杀会留下半成品；真正的终止靠 AbortSignal。

---

## 9. Agent 运行时

### 9.1 默认已经是 OpenCode

- `USE_OPENCODE_VIA_CREATE_AGENT` 缺省 true；只有 `SPEC_SERVER_USE_OPENCODE_AGENT=false|0|no` 才回退 Wave；
- 走 OpenCode 时默认关掉 4 个高频回调（减少噪音）；
- 两套运行时的错误语义不同：Wave tool error → `onErrorBlockAdded` 直接 reject 整轮；OpenCode 留在 tool part 由模型自恢复——互操作时最容易踩的坑。

### 9.2 模型路由：只能由 featurePhaseName 决定

`createAgent` 的注释明确「不支持传模型了，必须要定义 featurePhaseName」。路由表：

| featurePhaseName | 模型族 | 默认 |
| --- | --- | --- |
| `*_sub_pro` | 设计 Pro | `deepseek-v3.2-latest` |
| `*_main` / `*_sub` | 设计 | `qwen3-max` |
| `implement_free_code` / `gen_logic` / `gen_view` / `gen_process` | 实现 Pro | `claude-opus-4-8` |
| `implement_*` 其余 | 实现 | `qwen3-max` |
| `implement_*_doc` | 设计 Pro | `deepseek-v3.2-latest` |
| `prototype_design` | 原型 | `claude-opus-4-6` |
| 其他 | 通用 | `qwen3-max` |

- 所有模型/供应商可用 `CUSTOM_MODEL_IN_*` / `CUSTOM_PROVIDER_IN_*` 覆盖；
- 失败时按网关返回降级；
- 成本按任务计费（串行低/中/任务/末批四档基础价 + 模型 ratio）。

> 面试点：**「为什么不让每个阶段随便选模型？」** 因为模型选择会影响产物稳定性与成本；把「阶段 → 档位」固化，才能做 A/B、灰度、成本核算。代价是灵活性差，新增阶段要登记。

### 9.3 工具系统

四类来源：

1. **内置工具**：读/写/编辑文件、bash、glob、grep、LSP；
2. **平台工具**：NASL CLI、发布/预览、知识检索、SQL executor、浏览器（Playwright MCP）；
3. **Sub Agent**：`task` 工具派生独立上下文的子代理；
4. **MCP**：外部服务接入。

工具即权限：

- 沙箱版 bash 策略是 `'*': allow` + `git *` deny + `nasl release*` deny；
- permission overlay 是**整体替换**而非合并；
- `disableSubagent` / `disableAskUserQuestion` / `disableSkills` / `disableMcp` 四个开关在 Agent 建好后从管理器里删能力（先通用创建、后按阶段裁剪）；
- 真正的硬门禁只有 git 写与 release；其余靠策略与通道裁剪。

### 9.4 技能系统

- `src/skill` 四件套：client、skill-service、store、types；
- 技能来源：模板 `wave-addons/skills/*` + 用户技能；
- **无热加载**：靠 manifest mtime + config 指纹惰性重建实例；基线必须在实例创建前捕获，否则新 skill 永久不可见；
- 按需加载：`<attached-skills>` 协议在消息入口转写，保留原块，必须用函数式 replace 防 `$&`；
- 拼接三层：系统提示词（规则）、技能描述（能力）、技能正文（按需 Read）；
- 禁用策略四道闸：全局 config、阶段 `disableSkills`、租户能力、单次调用。

### 9.5 会话、消息与活注入

- **Ports & Adapters**：编排层只依赖端口（发消息、读状态、写文件），基础设施（OpenCode、沙箱、存储）通过 adapter 接入；
- **四个 OpenCode 通道**：`intent_router`（判意图）、`fix`（改代码/跑任务）、`nasl_ts_review`（审查）、`fallback_chat`（只解释，禁改文件），各自独立 session，避免上下文串线；
- **两段式路由**：模型输出结构化 `RouterDecision`，再结合状态决定 `run_fix / ask_clarify / fallback`；
- **消息队列 + Live 注入**：用户可以在 Agent 跑的时候插话；通道白名单、`run.flushing` 串行化、命令类消息不进注入，三道保护；
- **记忆压缩**：多轮总结、关键文件重读、按需知识检索。

### 9.6 worktree 多会话

- 目标：同一应用并行跑多个会话（例如一个改页面、一个改逻辑），互不阻塞；
- 身份模型：`sessionId` + `worktreeId` + 主区；
- 目录：每个 worktree 一份 sparse checkout，只检出需要的目录；
- 隔离四条边：文件、git 分支、进程、消息；
- git 策略：worktree 内 rebase，冲突留在 worktree；合并前用 `git merge-tree --write-tree` 预检「合入后的树」，主区 HEAD 前移则重算重查，3 轮/总 6 轮自动修复；
- 每轮收口做 WIP commit，重启可恢复（三级恢复）；
- **`specs/` 写操作收敛到主区**，避免多分支同时写规范。

> 取舍：**并行度 vs 一致性**。worktree 解决「跑得慢」，但规范只能有一份权威，所以「代码并行、规范串行」。

### 9.7 自动测试与修复闭环

入口：

- `/wave.runAutoTest <suiteId>`：只执行 E2E，不自动修复；
- `/wave.runHealLoop <suiteId>`：执行 → 阻塞优先修复 → 重测；
- `/wave.runUnitTDD` / `/wave.runOnlyFixUnitTDD`：单测 TDD；
- `/wave.runRemoteDeploy`：远端部署。

heal loop 关键机制：

- execute agent 在 `suite-summary.json` 写 `outcome`：`all_passed` / `blocking_failure` / `completed_with_failures` / `deploy_failed` / `max_attempts_exceeded` / `aborted`；
- 修复优先级：`blockingCaseIds` > `suite-summary` > `failed runnable`；
- 每个阻塞 case 最多修 3 轮；并行修复上限 6；
- 全部通过直接结束；发布失败也结束并输出报告；
- 失败分类：`module_missing / data_empty / testsuit_prerequisite_missing / testsuit_execution_gap / code_defect / unmapped`；
- 单测区分 `case-gen`（用例问题）与 `server-bug`（产品缺陷），分类后 `test-failures.json` 只含 server-bug。

### 9.8 快照、Diff、回滚

- **before**：AI 执行前，若无未确认文件，检测 NASL/spec 变更 → 新建或复用；
- **after**：用户点「确认更新」后，删未确认文件 → 拉最新 src → 取 HEAD → 创建；
- **不在 AI finally 里自动建 after**：因为「AI 跑完」不等于「用户接受」；
- 未确认三文件：`result.json`（src 的 CodeAction）、`specs-changes.json`（specs 路径）、`unconfirmed-state.json`（快照 ID/git commit/变更路径）；
- 回退：`POST /api/spec/snapshots/restore` → 沙箱 `git reset --hard <commit>`；
- 前端：`confirmChanges / cancelChanges / restoreCurrent / restoreTo / restoreCancelledChanges`。

### 9.9 可观测性

- `speckit-stats.jsonl`：`opencode_turn` 的 `turnIndexInRound`、`finish`、`gatewayOrQueueMs`、`cost`、`errorType`；`ask_user_wait` 把等人时间从执行耗时里剔除；
- Langfuse：每个阶段一个 span，记录输入/输出/token；
- message-logger：会话消息 JSONL；
- task log：每个任务一个目录，便于复盘。

> 面试点：**「怎么定位一次失败的生成？」** 先看 status.json 卡在哪个阶段 → 看该阶段 speaker 日志 / langfuse span → 看 checker 输出 → 看 Agent 的 tool 调用序列 → 最后看沙箱文件与 git diff。

### 9.10 上下文工程：让模型「只读该读的」

SDD 的很多设计本质都是上下文管理：

| 手段 | 解决什么 | 做法 |
| --- | --- | --- |
| 页面切片 | 大 PRD 读不完 | baseline 把每个页面切成独立文件，只喂当前页 + 全局切片 |
| 行号引用 | 模型编造原文 | point/checklist 每条带 `L12,18`，checker 验证 |
| 文件截断 | 单文件过大 | 单文件 600 行、glob 总 1000 行；截断时注入「不许把片段当全文」提醒 |
| 按需知识 | 知识库太大 | `LoadKnowledge` / `queryKnowledge` 三档按需加载，不整本塞入 |
| 结构化上下文 | 检索噪音 | `entityRecall`、`inject-logic-context`、`shrinkListFileTree`（去掉生成时间等噪音行） |
| 手动修改检测 | 长程忘记约束 | `preserveHints` 记录手改点，压缩后重新注入 |
| 禁止提问 | 某些阶段要自主决策 | `disableAskUserQuestion`，避免停下来等人 |
| 四段式提示词 | 页面生成质量 | 页面签名 → 依赖 → 布局 → 验收，分段注入 |

> 一句话：**上下文不是「越多越好」，而是「刚好够用 + 可校验」。**

---

## 10. 沙箱：SDD 的执行面

### 10.1 为什么需要沙箱

Agent 要执行任意命令、读写任意文件、监听端口、跑长进程。直接跑在宿主上有三个问题：安全、隔离、可回收。Wave Sandbox 的选择是：

- **外层 bwrap**：PID / Mount / Net / User 隔离，不需要 root，毫秒级启动（实测约 2 秒到 Agent Server ready，Node 侧约 100ms）；
- **应用层**：Koa + Socket.IO 提供文件、命令、端口、项目、Agent 能力；
- **不做容器**：容器启动慢、镜像重、权限模型复杂；bwrap 更轻，适合「一会话一沙箱」。

### 10.2 Server 架构

```
creatWaveSandboxServer
  → 创建 Koa app + HTTP server + Socket.IO
  → ModuleRegistry 注册默认模块：exec / port / file-system / project / agent
  → 每个模块可注册 HTTP 路由 + Socket 事件
  → 鉴权（放行名单 + token）
```

- **双通道**：HTTP 用于一次性操作（读文件、列目录），Socket 用于流式输出（命令输出、Agent 事件）；
- **统一 RPC 信封**：ack 回调 + 错误码，客户端 SDK 封装成 Promise；
- **模块契约**：`Module` 接口定义 `name / setup(ctx)`，ctx 提供 router、socket、workdir、logger；新增能力 = 新增模块，不改核心。

### 10.3 会话与并发

- **session slot**：按 sessionId 分槽，每个会话独立的进程状态、队列、Agent 实例；
- **双队列**：process 队列（命令/任务）+ inject 队列（用户插话）；
- **状态机**：idle → running → waiting_ask → done/error；abort 端到端透传；
- **持久化**：JSONL 消息日志 + session-data 目录（文件、快照、临时产物）；
- **LRU**：Agent 缓存超过上限淘汰最久未用；注意副作用——删 session-data 但保留 JSONL 会造成「静默失忆」；
- **队列满**：`sendMessage` 抛错，可通过 `removeSession` 清空。

### 10.4 模块与协议

| 模块 | 能力 | 关键事件 |
| --- | --- | --- |
| exec | 执行命令、流式输出、退出码（130 = SIGINT） | `exec:start/output/exit` |
| file-system | 读写、监听、批量、过滤 | `fs:change` |
| port | 端口监听、预览 URL | `port:open/close` |
| project | 项目信息、工作区 | `project:info` |
| agent | 会话、消息、工具、子代理、提问 | 25 个 S→C 事件 |

### 10.5 SDK

- `WaveSandboxClient({ url, projectId, options })`；
- 自动重连、鉴权头、模块化 API（exec/fileSystem/port/project/agent）；
- 大文件分块（64KB）+ 120s ack + 3 次重试；
- 浏览器端直接连沙箱，设计器不需要中转文件流。

### 10.6 安全边界（要诚实）

- **真正的隔离在 bwrap 层**：PID/Mount/Net/User + 资源限制；
- 应用层**不做路径白名单/命令白名单**，依赖「沙箱内只跑可信 Agent + 平台网络策略」；
- token 由 `appId` / `sandboxId` 派生，强度有限，依赖网络层隔离；
- 端口只做推荐区，不做强制限制。

> 面试话术：**「沙箱的安全模型是『外层强隔离 + 内层信任』：bwrap 保证进程/文件/网络边界，应用层不做细粒度策略，因为里面的 Agent 本来就是平台自己的代码。如果要开放给第三方，需要再加一层策略引擎。」** 这比假装「很安全」更可信。

---

## 11. 质量体系：脚本、checker、benchmark、回流

### 11.1 确定性脚本是护城河

规模（代码可验证）：

| 类别 | 数量 | 作用 |
| --- | --- | --- |
| `.specify/scripts/javascript/*.mjs` | 约 257 个 | 提取、聚合、校验、修复、渲染 |
| `check-*` | 106 个 | 文件/结构/语义校验 |
| `extract-*` | 50 个 | 从文档/源码抽骨架 |
| `*-dual` | 23 个 | 多端变体 |
| checker 模块（wardrobe） | 54 个 | 跨文件/跨层校验 |

> 面试点：**「SDD 的竞争力不在 prompt，而在这 100 多个可执行规则。」** prompt 谁都能写，规则要懂业务、能维护、能回归。

### 11.2 校验四层阻断

| 层 | 机制 | 失败后果 |
| --- | --- | --- |
| 文件级 | 存在/非空/无 PENDING/无模板注释 | checker false → 重跑 LLM |
| 阶段级 | 异常/超时 | 5 次退避重试 |
| 编排级 | 未捕获异常 | rethrow，终止整个 command |
| 状态级 | `update-status.mjs` 六类检查 | 不写 status.json，跨会话生效 |

注意：`SKIP_DONE_CHECKS_COMMANDS` 对 specify-v1、plan-v7/v8 全部跳过——闸门已前移到每阶段内部。

### 11.3 Benchmark：以 checkpoint 计分，按失分项归因

仓库里的 benchmark 不是跑分榜，而是**回归定位工具**：

- `benchmark-report-931`：100 个 checkpoint，总分 67.95 → 64.35，72/100 → 66/100，14 项退化、11 项改善、17 项持续失败；逐项归因到 phase4b/phase4/phase6 三类根因。
- `benchmark-report-1001`：8 域 121 个 checkpoint，84.30（102/121），较旧报告 71.07（86/121）提升 13.23。
- 覆盖三层：需求处理（specify 产物完整性）、技术设计（data-model/route/view 正确性）、NASL 生成（编译与运行）。

方法论价值：

- checkpoint 由独立脚本判定，不是模型自评；
- 每次修复必须写「改前/改后」对比表，分数变化可追溯到具体代码改动；
- 区分「判定争议」与「真失分」，避免为了刷分改判定。

### 11.4 badcase 回流：三条回路

| 回路 | 触发 | 产物 |
| --- | --- | --- |
| 代码 → 规范 | 用户说「回流」 | `specs/` 更新（净变更） |
| 测试 → 任务 | 测试失败 | 修复任务 / 用例重生成 |
| 线上 → 评测 | 人工排查 | 归档文档 + benchmark checkpoint |

`changelog` 是三条回路的共同事件流：一个 spec 一天一个 `changelog-YYYY-MM-DD.md`，按「时间 + 标题 + 涉及文件 + 完成的功能点」组织。多 worktree 并行时该文件会冲突，最终方案是「提交体承载 + 合入折叠」。

### 11.5 发布验证：`publish-and-verify-app` skill

- 两阶段：发布+取凭证 → browser 登录+验证；
- 工具白名单：`PublishApp`、MCP（browser_*）、`Read`；
- 硬约束：「发布只调 `PublishApp`，禁止 `nasl release*`」；「缺凭证不臆造、不自动执行 SQL」；
- 触发策略：编译/类型/静态逻辑错误直接汇报；复杂/多轮/需运行时确认才发布验证。

> 这是「结果可验证」的最后一公里：不是「代码生成了」，而是「应用能登录、页面能打开、关键流程能走通」。

### 11.6 指标口径（必须诚实）

#### 三个大数字

> ⚠️ **12 万行 / 72 个 Spec / 零人工** 这三个数字在三个仓库里**找不到统计脚本或口径**，唯一来源是简历文件。面试时如果不主动交代口径，被追问会非常被动。

建议口径：

| 指标 | 建议口径 | 自证方式 |
| --- | --- | --- |
| 12 万行 | 累计通过验收的交付应用中，`src/**/*.ts(x)` 的**有效行**（去空行/注释）总和；不含模板与生成器 | NASL Storage 侧对 `src/` 跑 cloc；或按 spec 清单逐个统计 |
| 72 个 Spec | `specs/` 下通过 specify 且进入 plan 的规范目录数（`requirements/index.md` 存在即计数） | `find specs -maxdepth 2 -name index.md | wc -l`；或读 `specs/.meta/specs.json` |
| 零人工 | `src/` 中未经人工 Edit 的行占比 = 1 − 人工改码行/总行；人工改码可由 git blame 或 `command-history.json` 反推 | git log author 过滤；或 confirm 记录 |

**「零人工」的稳妥表述**：

> 「零人工编码（zero manual coding）：需求澄清、评审与验收由人完成，代码由 Agent 生成；人工只做规范修订与确认，不直接改 `src/`。」

不要说「零人工介入」。

#### 仓库内可验证的量化事实（比三个大数更抗追问）

| 事实 | 数值 |
| --- | --- |
| 单个 spec 规模 | 约 140 个文件、6.5k 行 |
| specify 阶段 | 6 |
| plan 阶段 | 11（v7） |
| 校验脚本 | 257 个 `.mjs`，其中 check 106、extract 50、dual 23 |
| 并发上限 | 45（env 可覆盖） |
| 重试 | 阶段 5 次；checker 默认 10 次 |
| benchmark | 100 / 121 checkpoint 两套 |
| 知识库 | 118 parts + 29 query + 112 个 `.d.ts` |
| 沙箱启动 | 约 2s（Agent Server ready） |

#### 两个方法层指标

- **`E=(M-T)/M`**：仓库无实现。可定义为「人工基线 M vs 引入 SDD 后实际耗时 T 的效率提升」；`T` 应包含人时 + 机时折算，不含等待发布/排队。仓库里可复用的计时原语：`HealLoopDurationMeter`（`activeMs` / `excludedMs` 分离）、`ProgressInfo.startTime`、benchmark 分数。
- **Compound 循环**：仓库无同名实现。可讲「沉淀闭环 = changelog → 回流 → specs → benchmark」，不要声称有 Compound 调度器。

> 面试原则：**数字可以被质疑，方法不能。** 把「怎么测、怎么归因、怎么防回归」讲清楚，比报一个大数字更有说服力。

---

## 12. 性能与成本

### 12.1 首轮为什么慢：21.2M token / 93 分钟

plan-v2 的实测：

| 阶段 | 首轮输入 | 峰值输入 | 总 Token | 壁钟 |
| --- | --- | --- | --- | --- |
| 阶段二（实体骨架） | 45K–56K | 99K | 6.0M | 491s |
| 阶段三（字段设计） | 62K–94K | 100K–120K | 15.2M | 5079s |
| 合计 | | | **21.2M** | **5570s（93min）** |

根因：多 PRD 文件 + 7 个 Skill 文件 + upstream TS + domain-index + 术语表 + 业务流程，每个域平均 20 次调用，**固定开销被反复支付**。

两次应对：

1. **v3 文件级并发**：Phase2/3 只做单文件提取、输出 JSON + 模糊类型；Phase4 单线程做域级合并；Phase5 才生成 TS——消除并发写冲突。
2. **v5 baseline**：Phase 0.5 把 checklist + data-model + spec.txt 合并成 45 个页面切片 + 4 个全局切片，作为后续唯一输入源；`spec.txt` 从主源降级为「反查补充源」。

> 这是典型的「前置一次性成本换长程稳定性」：多一轮切片构建，换来每个 phase 的输入从「多文件 + 多 skill」降到「单页面 + global 引用」。

### 12.2 checker 收敛：9 分钟 → 30 秒

见 §6.6 案例 1。核心手段：

- gate 短路（decision-structure）；
- 按域分流（enum-ref-closure）；
- 只跑 `_global` 真正需要修的 checker；
- spawn 67 次 → 15 次。

### 12.3 决策/执行分离：29 分钟 / 322 subagent

见 §6.6 案例 2。核心手段：

- LLM 只输出决策 JSON，脚本 apply；
- 修复轮只输出被点名实体的子集，脚本 find-by-name replace；
- 消除单 agent barrier；
- 哨兵拆分（4min57s → ~1min）。

### 12.4 模型分层

- 设计/实现/原型/通用四档；
- Pro 档用于「难但少」的步骤（合并消歧、页面生成、原型设计）；
- 通用档用于「多但易」的步骤（提取、校验、汇总）；
- 降级：网关失败时回退到低档/重试。

### 12.5 并发与队列

- 45 并发 + 3 秒错峰；
- worktree 并行：多会话各自跑，但 `specs/` 写收敛主区；
- 消息队列：用户插话排队/活注入，避免打断当前轮；
- 任务队列：implement 默认串行，避免同文件写冲突。

### 12.6 成本度量

- 任务计费：串行低/中/任务/末批四档基础价 + 模型 ratio；
- heal loop：`activeMs` 剔除等待发布的时间，避免把「部署慢」算进「修复慢」；
- Langfuse：按阶段/模型/租户统计 token 与耗时；
- benchmark：质量分数与成本一起看，避免「用更多 token 换更高分」。

---

## 13. 演进史：从 v3 到 v8

| 时间 | 事件 | 关键产物 | 为什么 |
| --- | --- | --- | --- |
| 2026-06 | Prototype 阶段 | HTML 原型 | plan 才产出 UI 设计，缺少可评审的视觉原型 |
| 2026-06 | plan-v3 重构 | 文件级并发 + 四遍重构 | 21.2M token / 93min 不可接受 |
| 2026-07 | plan-v5 baseline | 页面切片 + 4 个全局切片 | checklist 按页切割丢全局视野；spec.txt 不参与 v5 |
| 2026-07 | bench931 回归 | 失分项归因 | 一次改动 -3.60 分、14 项退化 |
| 2026-08 | v6 Phase 4c | 反向完整性 review | 正向 checker 无法证明「要求了但没产出」 |
| 2026-08 | 多端 dual | mixin + 23 个 dual 脚本 | PC + H5 同时交付，存量不能破坏 |
| 2026-09 | Yui 模式 | 五段 + 六章 spec | legacy SDD 太重（六阶段 + 十一阶段 + 140 文件） |
| 2026-09 | 删 release 通道 | `PublishApp` + skill | 两套发布路径重复、prompt 臃肿 |
| 2026-09 | plan-v8 | 命令别名 | v7 已内置流程阶段，v8 只做灰度切流 |
| 2026-10 | skill 动态加载 | 惰性重建 | 单会话串行太慢，需要按需加载 |
| 2026-10 | worktree 多会话 | 并行 + 主区收敛 | 并行度 vs 一致性 |
| 2026-11 | changelog 冲突治理 | 提交体承载 + 合入折叠 | 日文件是共享可变权威，必冲突 |

三条演进主线：

1. **让模型少读一点**：整本 PRD → 大纲 → 功能模块 → 单功能要点 → 单页面 checklist → baseline 切片；
2. **让错误早暴露**：文件存在 → 结构校验 → 跨层引用 → 反向覆盖 → 多端变体；
3. **让流程可回退**：单会话 → 阶段化 → 快照 → worktree → changelog 事件化。

> 反直觉：**版本号通胀 ≠ 能力提升**。v8 只有 664 字节，是「灰度标签」；真正能力差异要看 `config/*/` 是否新增 phase/checker。

### 13.4 Yui：轻量 SDD 的另一种形态

legacy SDD 很重：六阶段 specify + 十一阶段 plan + 140 个文件。对中小需求，前置成本太高。Yui 是另一条轻量链路：

- **五段**：`grill`（问清需求）→ `to-spec`（六章 spec）→ `prototype`（原型）→ `plan`（计划）→ `execute`（执行）；
- **两个人工触点**：需求确认、计划确认；其余由 AI 自主调度；
- **六章 spec + frontmatter 锚点**：用 schema 约束代替长模板（模板从 139 行降到 61 行）；
- **取舍**：快、模板少、适合中小需求；覆盖能力弱于 legacy（复杂多端/审批/存量场景仍走 legacy）。

> 面试点：**「为什么同一个平台要有两套 SDD？」** 因为需求规模差异大；用一套重流程套所有需求，会把小需求拖死。这是「流程要可伸缩」的典型。

---

## 14. 设计取舍与边界

| # | 决策 | 收益 | 代价 |
| --- | --- | --- | --- |
| 1 | Workflow 编排 vs 自由 Agent | 稳定、可恢复、可观测 | 灵活性差，新场景要改编排 |
| 2 | 文件契约 vs 对话历史 | 可校验、可并行、可恢复 | 格式漂移、正则耦合、命名冲突 |
| 3 | 确定性脚本 vs 让模型做 | 便宜、可测试、可回归 | 脚本维护成本高 |
| 4 | 阶段化 vs 一次生成 | 失败可定位、可重试 | 轮次多、固定开销 |
| 5 | 并行 vs 一致性 | 快 | 写冲突、需要 barrier/合并 |
| 6 | 单端 → 多端不可逆 | 避免不可靠迁移 | 用户操作受限 |
| 7 | 容器不挂 checker | 避免失败重跑整段 | 需要子阶段自己挂 |
| 8 | 快照只在 before/confirm | 语义清晰、不爆炸 | 用户不确认就没有 after |
| 9 | 删 release 通道 | 一条路径、prompt 更短 | 历史兼容成本 |
| 10 | Yui 轻量模式 | 快、模板少 | 覆盖能力弱于 legacy |
| 11 | 沙箱外层隔离 + 内层信任 | 轻、快 | 应用层无细粒度策略 |
| 12 | 模型档位固化 | 稳定、可核算 | 灵活性差 |

**SDD 的边界（主动说）**：

- **跨阶段语义漂移**：requirements 写成 A，plan 理解成 B，checker 只校验格式不校验语义；
- **上下文压缩导致忘记约束**：所以有 `preserveHints`（手改检测）、`disableQuestion`（禁止提问）这类补丁；
- **不适用**：一次性脚本、单页 Demo、需求高频探索、完全没有输入；
- **强绑定 NASL/CodeWave**：技术栈不受控的场景不适用。

> 一句话：**SDD 优化的是「多轮、多人、多端、可审计」的交付确定性，不是「一句话出应用」的爽感。**

---

## 15. 面试讲述脚本

### 15.1 三分钟

> CodeWave SDD 是我负责的规范驱动研发 Agent。它解决的是「AI 写企业应用不可控」：我们把研发拆成需求规范、技术设计、任务、代码四段，每段产物是可校验的文件，不是聊天记录。需求阶段用 EARS 把模糊需求变成可判定的验收条目；设计阶段把页面、实体、接口、路由、流程建模成结构化文档，用 100 多个 checker 校验跨层一致性；执行阶段由 Agent 逐个原子任务生成 Natural TS/TSX，经 `nasl check/parse` 转成 NASL，失败进自动测试与修复闭环。
>
> 支撑它的是 spec-server：阶段树静态可枚举，模型负责理解/设计/生成，脚本负责建目录、推进状态、校验字段、拆任务；执行面在 bwrap 沙箱里，用文件契约做状态、用快照做回滚、用 benchmark 做回归。

### 15.2 十分钟

1. **为什么**（1 分钟）：AI Coding 三重隐患 + SDD 自身边界 + 企业现实。
2. **方法论**（2 分钟）：五段流水线、三条硬约束、EARS 四槽位、Code2Spec。
3. **规范体系**（2 分钟）：records/requirements/plan/tasks 四层、模板 + 脚本 + checker、PENDING。
4. **编排**（2 分钟）：command/phase 四种形态、并行 45 + 3 秒错峰、三层重试、状态注入。
5. **Agent/沙箱**（2 分钟）：OpenCode 默认、featurePhaseName 路由、技能按需加载、worktree、heal loop。
6. **质量/演进**（1 分钟）：257 脚本/106 checker、benchmark、v3→v8 演进。

### 15.3 三十分钟（按面试官兴趣）

- **AI/Agent 方向**：重点讲编排、工具/技能、会话/活注入、worktree、heal loop、上下文工程。
- **后端/架构方向**：重点讲 spec-server、沙箱、队列、快照、存储、并发与一致性。
- **低码/前端方向**：重点讲规范体系、多端建模、与 NASL/生成器的衔接。
- **管理/产品方向**：重点讲方法论、指标口径、benchmark、badcase 回流、适用边界。

---

## 16. 附录

### 16.1 命令速查

| 命令 | 作用 |
| --- | --- |
| `/wave.parseDocument` | 文档解析 |
| `/speckit.specify` | 需求规范（6 阶段） |
| `/speckit.plan` | 技术设计（11 阶段） |
| `/speckit.tasks` | 任务拆解（1 脚本） |
| `/speckit.build` | 脚手架 |
| `/speckit.coverage` | 覆盖率 |
| `/speckit.prototype` | 原型 |
| `/wave.runTask` / `/wave.runAllTask` | 单任务 / 全任务 |
| `/wave.runFixTask` / `/wave.runModifyTask` | 修复 / 修改 |
| `/wave.runAutoTest` / `/wave.runHealLoop` | 自动测试 / 修复闭环 |
| `/wave.runRemoteDeploy` | 远端部署 |
| `/wave.specSummary.*` | 摘要 |

> SDD 生码链路的 CLI（`@nasl/cli`，`nasl.config.json` 的 `representation=NaturalTS`）：`nasl check`（语义检查）、`nasl parse`（转 NASL AST）、`nasl compile`（转 Vue/JS）、`nasl update-app-in-ide`（平台侧同步回 IDE）、`nasl download-app-from-ide`（反向拉取到 `src/` Natural TS）。

### 16.2 文件契约速查

| 文件 | 作用 |
| --- | --- |
| `status.json` | 阶段游标 |
| `records/routes.json` | 路由事实（脚本生成） |
| `menus.md` / `menus.json` | 功能目录 |
| `requirements/persistent/baseline/` | plan 唯一输入源 |
| `plan/data-model/_meta/final-entity-spec-*.json` | 域最终实体规格 |
| `plan/data-model/_meta/merge-decision-log-*.json` | 合并决策日志 |
| `tasks/index.md` | 任务清单 |
| `.data/result.json` / `specs-changes.json` / `unconfirmed-state.json` | 未确认变更 |
| `suite-summary.json` | 测试结果 |
| `.nasl/speckit-stats.jsonl` | 阶段耗时/成本埋点 |

### 16.3 关键环境变量

| 变量 | 作用 |
| --- | --- |
| `SPEC_EXECUTE_SERVICE` | `plan-v7` / `plan-v8` |
| `CONCURRENCY_LIMIT` | 并发上限（默认 45） |
| `AGENT_BASE_URL` / `AGENT_API_KEY` / `AGENT_MODEL` | 模型网关 |
| `CUSTOM_MODEL_IN_*` / `CUSTOM_PROVIDER_IN_*` | 分档模型覆盖 |
| `AGENT_GEN_LOGIC_STRATEGY` / `AGENT_GEN_VIEW_STRATEGY` | 逻辑/页面生成策略 |
| `OPENCODE_HEAL_LOOP_MAX_FIX_ROUNDS` | 修复轮数（默认 3） |
| `OPENCODE_HEAL_LOOP_MAX_PARALLEL_FIX` | 并行修复上限（默认 6） |
| `DOC_PARSE_*` | 文档解析（OCR/多模态） |
| `SEED_INIT_AUTO_ENABLED` | 种子数据自动初始化 |

### 16.4 建议的代码回看顺序

1. `SPECKIT_README.md`（阶段配置说明，注意与代码的偏差）
2. `speckit/config/index.ts` + `profile.ts`（注册与 profile）
3. `speckit/config/specify-v1.ts`（六阶段）
4. `speckit/config/v7/plan-v7.ts`（十一阶段）
5. `speckit/executor.ts`（执行引擎）
6. `speckit/fulfill.ts`（文件加载）
7. `speckit/shared.ts`（checker/并行/工具）
8. `services/task-manager/*`（任务）
9. `services/conversation-orchestration/*`（会话/意图）
10. `packages/server/src`（沙箱）

### 16.5 一句话总结

> **SDD 的本质是「用工程约束换 AI 的确定性」：把不确定的生成，拆成可校验的阶段；把可校验的部分，交给脚本；把需要理解的部分，交给模型；把整个过程，放进可回滚的沙箱。**
