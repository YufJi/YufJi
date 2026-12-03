import type { Project } from './types'

/**
 * 四个项目逐一对应 `简历/项目经历/*.md`。
 * bullet 的 label 即原文的加粗前缀，text 为原文正文，数字与结论保持原样。
 */
export const projects: Project[] = [
  {
    id: 'codewave',
    fileName: 'CodeWave低代码平台.md',
    name: 'CodeWave 研发平台',
    role: '前端制品与源码负责人',
    start: '2023-02',
    end: null,
    tagline: '把「制品」与「源码」收敛成一条链路，并延伸出 Generator 与 SDD 两个服务端服务。',
    summary:
      'CodeWave 是基于 NASL DSL 的低代码平台：由可视化 IDE 编排页面、逻辑、数据、流程，经翻译器与生成器产出「制品」与「源码」两种交付形态。我负责制品运行时框架、基础组件库、前端翻译器、源码导出与应用发布等核心链路，主导依赖库治理、基础库重构与源码规范化，并作为源码模块负责人推进 Vue3 技术栈升级。服务端侧负责低代码前端 Generator 服务，以及 SDD 规范编排层。',
    stats: [
      { value: '−70%', label: '基础库产物体积', note: '2.6MB → 881KB' },
      { value: '23s → 4s', label: '100 页构建耗时', note: 'Vite → Rspack' },
      { value: '90%', label: 'Vue2 翻译能力复用', note: '需适配节点 < 10%' },
      { value: '55%', label: '定制需求由插件覆盖', note: '翻译器插件体系' },
    ],
    highlights: [
      '依赖库全链路治理：离线环境 100% 不依赖外部网络，install 秒级完成',
      '合并 PC / H5 两个基础库为 Monorepo，产物体积 2.6MB → 881KB',
      'Vue3 源码工程化落地，Rspack 让 100 页构建 23s → 4s',
      '自研 eslint-plugin-lcap，翻译器插件覆盖约 55% 定制化需求',
    ],
    sections: [
      {
        title: '背景与挑战',
        blocks: [
          {
            type: 'p',
            text: '平台同时交付「制品」（可直接部署的运行时产物）与「源码」（客户可二次开发的工程），两条链路长期割裂。',
          },
          {
            type: 'bullets',
            items: [
              {
                label: '一致性',
                text: '制品与源码依赖库来源不同、运行效果不一致，历史版本的问题也未同步修复',
              },
              {
                label: '可用性',
                text: '源码依赖库版本缺失、离线环境安装报错，交付现场难以自闭环',
              },
              {
                label: '效率',
                text: '发包流程繁琐易漏发，小问题修复不升版本，依赖库还需额外的平台配置',
              },
              {
                label: '可维护性',
                text: '基础库分散在 PC、H5 两个仓库，修复同步不及时，产物体积大、技术栈适配单一',
              },
              {
                label: '规范性',
                text: '平台缺少默认代码规范，翻译器不执行统一标准，生成代码质量依赖个人',
              },
            ],
          },
        ],
      },
      {
        title: '依赖库全链路治理',
        lead: '用 tarball + 对象存储替代 npm 包管理，让预览发布与导出源码的版本严格一致。',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                label: '配置',
                text: '以 tarball + 对象存储替代 npm 包管理，平台统一锁定依赖库版本、移除额外平台配置，预览发布与导出源码全链路版本一致，并支持多测试环境的包管理',
              },
              {
                label: '自动化',
                text: '建设自动化出包流程替代手工发包，规避漏发与版本遗漏，减少频繁发包',
              },
              {
                label: '预缓存',
                text: '源码项目模板预固化 `package.json` 与 `pnpm-lock.yaml`；构建镜像阶段执行 `pnpm fetch` 预热依赖；导出时通过 `postinstall` 将 tgz 解压至 `node_modules`',
              },
              {
                label: '效果',
                text: '离线环境 100% 不依赖外部网络，install 秒级完成；翻译器不再缓存依赖库，改为实时从对象存储拉取，版本规则明确、可覆盖更新',
              },
            ],
          },
        ],
      },
      {
        title: '基础库重构（Monorepo + 跨技术栈）',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '合并 PC、H5 两个基础库仓库为 Monorepo，Framework 层下沉，消除重复代码与修复同步遗漏',
              },
              {
                text: '产物同时输出 UMD / ESM / CJS 三种格式，ESM 为 TreeShaking 提供基础，产物体积与加载性能同步优化',
              },
              {
                text: '产物体积减少 70%（2.6MB → 881KB），提高代码复用率，降低新跨技术栈接入成本',
              },
            ],
          },
        ],
      },
      {
        title: 'Vue3 技术栈升级（模块负责人）',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '完成 Vue3 源码工程化落地：构建工具选型、状态管理、路由、国际化等周边配套，让客户已有的 Vue3 资产可在源码场景复用',
              },
              {
                text: '复用 Vue2 的 NASL 翻译能力，需兼容适配的节点控制在 10% 以内（复用率 90%）；Vue3 在 setup 作用域内保持与 Vue2 一致的调用方式，最大化复用逻辑翻译',
              },
              {
                text: '构建工具由 Vite 迁移至 Rspack：100 页面场景下构建耗时 23s → 4s（降低约 80%）；页面从 50 增至 100 时，Vite 耗时增加 2s，Rspack 仅增加 0.5s',
              },
              {
                text: '设计单页面快捷发布：Rspack 插件负责增量构建与 chunkMap 管理，SWC 插件改写 AST 实现依赖库按需引入；制品按 chunkMap 增量更新，非目标页 hash 保持不变',
              },
              {
                text: '制品与源码在翻译、运行时上的不一致问题（Vue2）得到解决，两者均支持翻译器插件',
              },
              {
                text: '实验性接入 Rspack 浏览器 SDK，实现了纯浏览器侧的产物构建',
              },
            ],
          },
        ],
      },
      {
        title: 'Vue2 浏览器侧产物模块化组装',
        lead: '原方案用 fetch 取回脚本文本再 new Function 执行，不符合正常前端的资源加载方式，同时带来 CORS 受限、CSP 需 unsafe-eval、缓存与增量发布不可控等问题。改造为浏览器侧的模块化组装。',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                label: '类 Webpack 运行时',
                text: '实现了一套类 Webpack runtime，替代 `new Function` 执行，统一负责模块注册、缓存与 chunk 按需加载',
              },
              {
                label: '路由级分包',
                text: '页面按 `chunkId + contentHash` 拆成独立 chunk，由 `LcapChunksMap` 决定文件名；`loadLibs` 先加载页面依赖再取 chunk',
              },
              {
                label: '单页增量发布',
                text: '复用上次的 `router.js` 合并路由树，通过 `lcap_changed_chunks` 只覆盖变更页的 hash，未变更页缓存不失效',
              },
              {
                label: '收益',
                text: '产物回到 `<script>` 标准加载（缓存、CDN、跨域、优先级交给浏览器），不再需要 `unsafe-eval`；首屏只加载运行时与入口，chunk 有独立 URL 便于调试，全局变量按应用名隔离以兼容 qiankun',
              },
            ],
          },
        ],
      },
      {
        title: '源码规范化与翻译器插件体系',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '内置 ESLint / Stylelint / Prettier 业界规范（eslint-plugin-vue、eslint/recommended、stylelint-config-standard），统一生成代码质量基线',
              },
              {
                text: '自研 `eslint-plugin-lcap`、`stylelint-config-lcap`：覆盖禁止 var、未使用变量、空条件块、多余模板字符串、自定义属性白名单、单位校验等规则，并支持自动修复',
              },
              {
                text: '翻译器新增 postprocess 钩子与插件机制（翻译钩子、文件生成钩子），规则与翻译器解耦、可独立升级，内置渐进式兼容以支持老版本源码',
              },
              {
                text: '客户定制化规范可在平台默认规则上渐进扩展，通过翻译器插件覆盖约 55% 的定制化需求',
              },
            ],
          },
        ],
      },
      {
        title: '组件库类型系统与 Language Server',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '组件配置由 api.yaml 迁移至 api.ts，开发阶段即可获得 TS 类型检查，提升配置编写的准确性与 IDE 提示质量',
              },
              {
                text: '适配 Language Server：组件属性类型可校验、事件参数可推导，并支持自动补全、查找引用、重命名',
              },
            ],
          },
        ],
      },
      {
        title: '低代码前端 Generator 服务（服务端）',
        lead:
          '服务端项目 ｜ 2023.05 – 至今。以 NASL 为输入、以可交付源码为输出，把编译、模板、插件、依赖安装、lint / format、打包与发布串成一条服务端链路；同一套生成核心也可打成 `nasl-server-sdk` 供 `nasl-cli` 本地调用。',
        blocks: [
          { type: 'h', text: '背景与约束' },
          {
            type: 'bullets',
            items: [
              { text: 'IDE 版本跨度大（2.11 → 4.5），同一份 NASL 要在不同版本下产出结构正确的 Vue2 / Vue3 源码' },
              { text: '生成是 CPU / 内存密集型任务，大应用会长时间占用主线程，拖慢同实例的导出与发布' },
              { text: '私有化交付要求依赖完全离线安装，不能依赖公网 npm' },
              { text: '平台、CLI 与私有化部署需要共用同一套生成逻辑，避免多套实现漂移' },
            ],
          },
          { type: 'h', text: '服务设计' },
          {
            type: 'bullets',
            items: [
              {
                label: '一条生成流水线',
                text: 'NASL 编译 → 前端模型 → 代码生成 → 模板处理 → 依赖安装 → lint / format → 打包 / 发布；每一步有明确输入输出，便于替换模板、增加目标框架',
              },
              {
                label: '版本是一等公民',
                text: '`@lcap/nasl-*` 按 minor 版本做别名包，生成器按 IDE 版本选择对应实现；旧版本通过 `prepare/import`、`prepare/export` 与 `upgrade` 升级脚本迁移，避免在主流程里堆 if/else',
              },
              {
                label: '生成核心只写一份',
                text: '服务端、`nasl-server-sdk`、`nasl-cli` 共用同一套编译与生成逻辑；SDK 通过 esbuild 打成单文件，运行时按 `SUPPORTED_NASL_MAJORS` 探测依赖',
              },
              {
                label: '长任务与主服务分离',
                text: '代码生成 / 导出放进 Worker Thread，发布任务进队列；超时、内存监控、heapdump / GC 诊断集中在 admin 模块',
              },
              {
                label: '离线交付优先',
                text: 'Dockerfile 分阶段构建，按 Vue3 / React 模板预取 pnpm 依赖并压缩 `node_modules`；私有化环境不依赖外网',
              },
            ],
          },
          { type: 'h', text: '技术亮点' },
          {
            type: 'bullets',
            items: [
              {
                label: '多版本升级链路',
                text: '40+ 版本化依赖 + 升级脚本，把「旧 NASL 结构 → 新 NASL 结构」的迁移从业务代码里抽出来；`getLastNASL` 自动选择最近版本',
              },
              {
                label: '插件化生成',
                text: 'Generator Plugin Manager 负责插件注册与 legacy 适配，Vue2 内置插件按需生成 logic / API 等模块；模板处理器、Prettier、Stylelint 收口质量',
              },
              {
                label: '本地 SDK 模式',
                text: 'Unix socket daemon + 缓存命中约 0.3s，省掉 `nasl-cli` 与服务端之间的网络往返；IDE ≥ 4.4 时走 bundle 模式',
              },
              {
                label: '异步导出 / 发布',
                text: '`export-code-async` 先回包再处理，`release-with-deployments` 用 Worker + 队列执行；长任务不会阻塞同实例的其他请求',
              },
              {
                label: '小程序产物',
                text: '预览码、线上更新、代码 / 工程导出复用同一套生成与打包能力',
              },
            ],
          },
          { type: 'h', text: '服务结果' },
          {
            type: 'bullets',
            items: [
              { text: '源码导出、发布部署与本地 CLI 共用同一套生成核心，避免多套实现漂移' },
              { text: '多版本升级与离线依赖固化后，私有化交付不依赖外网' },
              { text: '服务端同时承接平台导出、CLI 本地编译与小程序产物，减少端到端网络与重复实现' },
            ],
          },
        ],
      },
      {
        title: '低代码 SDD 服务（服务端）',
        lead:
          '服务端项目 ｜ 2026.02 – 至今。SDD（Spec-Driven Development）把自然语言需求变成可执行、可校验的规范；服务端由沙箱运行时与 Speckit 编排层组成。',
        blocks: [
          { type: 'h', text: '背景与约束' },
          {
            type: 'bullets',
            items: [
              { text: '直接让模型写代码，缺少需求、设计与任务约束，结果不可复现，也难以验收' },
              { text: '同一应用可能同时有 PC 与 H5 两端，菜单、路由、页面结构必须一致' },
              { text: '阶段产物由「平台脚本 + 模型任务」混合产生，需要检查、重试与决策留痕，不能只靠 prompt' },
              { text: 'Agent 的文件、命令、端口操作必须隔离在沙箱内，还要支持多会话与流式输出' },
            ],
          },
          { type: 'h', text: '服务设计' },
          {
            type: 'bullets',
            items: [
              {
                label: '两层结构',
                text: '沙箱提供隔离的文件 / 命令 / 端口执行环境；Speckit 编排层负责阶段、模板、脚本与校验，两层职责分离',
              },
              {
                label: '阶段即配置',
                text: '`specify` / `plan` / `tasks` / `implement` 各阶段由模板 + 脚本 + checker 组成；阶段配置分 v7 / v8 / dual，profile 驱动注册与菜单重建',
              },
              {
                label: '确定的事交给脚本，不确定的事交给模型',
                text: '建目录、状态推进、产物复制、字段校验由平台脚本执行；需求理解、方案设计、代码生成才进入模型任务',
              },
              {
                label: '中间产物即契约',
                text: '`frontends.json`、`menus.json`、`routes.json`、`requirements` 等中间文件是阶段间契约，checker 在每步后校验，避免错误向下游传播',
              },
              {
                label: '多端一致性内建',
                text: 'PC / H5 的端、一级功能、路由 title / description 在同一套 levels 坐标下建模，existing-app 约束在 specify 阶段注入',
              },
            ],
          },
          { type: 'h', text: '技术亮点' },
          {
            type: 'bullets',
            items: [
              {
                label: 'precheck 澄清循环',
                text: '问题清单 → 用户继续 / 终止 → 自动重跑；决策写入 `precheck-user-continue.json`，让澄清可回退、可续跑',
              },
              {
                label: 'profile 驱动阶段注册',
                text: '阶段与菜单由 profile 生成，支持 v7 / v8 / dual 多套编排共存，避免为每个版本 fork 一套流程',
              },
              {
                label: '双端规范对齐',
                text: '`frontends.json` / 菜单 levels / 路由 title 统一校验，菜单与路由双向同步，解决 PC/H5 结构漂移',
              },
              {
                label: '可观察性',
                text: 'Speckit 调试面板、阶段日志、diff / 原型快照，让失败阶段可定位、可重试',
              },
            ],
          },
          { type: 'h', text: '服务结果' },
          {
            type: 'bullets',
            items: [
              { text: '需求到代码的过程被固化为可复现的阶段与产物，失败可定位、可重试' },
              { text: 'PC / H5 双端的菜单、路由、页面结构在规范阶段对齐，减少生成后的返工' },
            ],
          },
        ],
      },
      {
        title: '成果与价值',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                label: '稳定性',
                text: '依赖库一致性与可用性显著提升，交付链路出错概率下降，下游私有化工单收敛',
              },
              {
                label: '交付效率',
                text: '源码导出支持完全离线安装，交付侧具备自闭环能力，获得下游团队认可',
              },
              {
                label: '平台适配度',
                text: '基础库可低成本接入 React、Vue3 等其他技术栈，源码规范与翻译器插件共同降低定制开发成本',
              },
              { label: '开发者体验', text: '构建提速，制品与源码行为一致' },
              {
                label: '服务端化',
                text: 'Generator 以独立服务 + SDK 承载源码导出、发布与本地编译，生成核心只有一份',
              },
              {
                label: 'SDD',
                text: '需求澄清到规范 / 任务 / 实现的链路可复现、可校验，PC / H5 双端结构在规范阶段对齐',
              },
            ],
          },
        ],
      },
    ],
    keywords: [
      'NASL',
      'TypeScript',
      'Monorepo',
      'pnpm',
      'Rspack',
      'SWC',
      'Vue3',
      'Webpack Runtime',
      'Language Server',
      'ESLint / Stylelint 插件',
      '对象存储',
      'tarball',
      'TreeShaking',
      'Node.js',
      'Koa',
      'Worker Threads',
      'esbuild',
      'Docker',
      'Socket.IO',
      'SDD / Speckit',
      'OpenCode',
    ],
  },
  {
    id: 'tiny',
    fileName: 'Tiny小程序引擎.md',
    name: 'Tiny 小程序引擎',
    role: '独立开发 · 开源项目',
    start: '2020-08',
    end: null,
    tagline: '对标微信小程序的自研引擎：内核只定义语义，胶水层只做协议，宿主层只负责环境。',
    summary:
      '对标微信小程序（WebView + glass-easel）的自研引擎，从编译器、运行时、Bridge 到浏览器调试器与 iOS 宿主全部实现。核心不是「把 WXML 渲染出来」，而是把运行时的边界划清：内核层只定义语义，胶水层只做协议与注入，宿主层只负责环境与状态。',
    stats: [
      { value: '121 / 125', label: '微信官方 demo 可启动', note: '96.8%' },
      { value: '39', label: '内置组件标签', note: '全部落地' },
      { value: '147', label: '测试文件', note: '另有 Playwright 五段并行验收' },
      { value: '0.02%', label: '单行更新 payload', note: '相对首屏' },
    ],
    highlights: [
      '内核 / 胶水 / 宿主三层收敛，换宿主只需实现五个注入端口，内核零改动',
      '微信官方 demo 121 / 125 页可启动，Taro 3、Vant Weapp、WeUI 示例可直接运行',
      'Rust HostCore 一套语义同时被 iOS（FFI）与 Web 调试器（wasm）复用',
    ],
    links: [
      { label: 'GitHub · YufJi/tiny', href: 'https://github.com/YufJi/tiny' },
      { label: '在线调试器', href: 'https://yufji.github.io/tiny/devtool/index.html' },
    ],
    sections: [
      {
        title: '设计判断',
        lead: '拆完微信运行时后，我认为真正的难点是三个边界问题，它们决定了后面所有取舍：',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                label: '双线程的收益是隔离，成本是通信',
                text: '逻辑树与渲染树分离后，跨线程只该传「变化」，传整棵树就输了',
              },
              {
                label: '状态必须有唯一 owner',
                text: '页面 data、组件实例、observer、relations 只在 service；系统信息、存储、渲染树只在宿主，两边不复制',
              },
              {
                label: '环境差异必须止步于宿主',
                text: '内核不能知道 window、iframe、WKWebView 的存在，能力只能从端口注入',
              },
            ],
          },
        ],
      },
      {
        title: '三层收敛与约束',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                label: '内核层 packages/runtime',
                text: 'App / Page / Component 语义、逻辑树、setData、observer、relations、页面栈、virtual node diff、tree 协议；不碰 DOM，不碰宿主 API',
              },
              {
                label: '胶水层 @tiny/bridge + @tiny/api + 注入端口',
                text: '版本化信封、传输、批处理、超时、序列化校验，以及 wx.* 表；只管「怎么传」，不管「传什么语义」',
              },
              {
                label: '宿主层 hosts/web / hosts/ios / native/host-core',
                text: '线程与 transport、真实渲染树、内置组件、canvas、资源与系统 API；页面帧、路由命令、渲染消息队列、宿主 API 派发、UI 状态投影统一收敛到 Rust HostCore',
              },
            ],
          },
        ],
      },
      {
        title: '运行时：双线程语义怎么落地',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '逻辑树在 service（glass-easel ComponentSpace、组件实例、data / observer / relations），渲染树在宿主 pageframe，两侧只共享组件 id；元素 id 由渲染侧本地分配，不跨线程',
              },
              {
                text: '组件语义按微信补齐：behaviors / observers / relations / externalClasses / styleIsolation / generics，事件走捕获与冒泡、支持 event mark，样式按 app / page / component / builtin 作用域编译',
              },
              {
                text: '首屏 `tree.flow` 发 `define` / `ready` + 身份列表；更新只发 `tree.patch`（pageDataPatches、componentData、componentFlowDelta），pageframe 用本地模板求值完成 DOM diff',
              },
              {
                text: '2000 行页面里，单行更新的 payload 只有首屏的 0.02%，新建一个组件为 0.06%',
              },
              {
                text: '事件带渲染侧解析好的 target / currentTarget，查询与动画用组件 scope + locator 寻址，不把 DOM 搬过桥',
              },
              {
                text: 'glass-easel 只提供组件框架，App、路由、API、页面栈这些应用层能力全部自己补',
              },
            ],
          },
        ],
      },
      {
        title: '多宿主：一套语义，两种环境',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '浏览器：service iframe + 每页一个 render iframe，两对 MessageChannel，宿主负责页面帧与消息中转',
              },
              {
                text: 'iOS：JSCore 跑逻辑线程，每页一个 render WKWebView；宿主语义经 UniFFI 复用 Rust HostCore，Web 调试器用同一份 HostCore 的 wasm 版',
              },
              {
                text: 'HostCore 是单线程事件 / 动作状态机（platform adapter → HostEvent → HostCore → HostAction），不回调平台代码，同一套语义可被 FFI / WASM 复用',
              },
              {
                text: '同一份 `wechat-demo` 产物在 Web 与 iPhone 真机运行一致；换宿主只需实现五个注入端口（connection / manifest / TreeRenderer / apiHost / onPageRelease），内核零改动',
              },
            ],
          },
        ],
      },
      {
        title: '兼容与验收',
        blocks: [
          {
            type: 'bullets',
            items: [
              { text: '39 个内置组件标签全部落地；微信官方 demo 125 页中 121 页可启动（96.8%）' },
              {
                text: '与微信 3.17.5 对拍 16 个检查点 1:1，另有 44 例样式矩阵；Taro 3、Vant Weapp、WeUI 示例可直接运行',
              },
              {
                text: '147 个测试文件 + Playwright 五段并行浏览器验收（P0、存量应用、Taro 3、微信官方 demo、调试器）',
              },
              {
                text: '自评编译 / 渲染与框架语义对齐度约 99%；平台 API 按路线图补齐，不伪造未实现能力',
              },
            ],
          },
        ],
      },
      {
        title: '产品化',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '浏览器调试器：应用列表、3 个会话 LRU 保活、页面栈上限、生命周期时间线、元素树、诊断面板与内置 tabBar',
              },
              { text: 'iOS App 与 Web 调试器共用同一份基础库与产物' },
            ],
          },
        ],
      },
      {
        title: '成果与价值',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                label: '一套代码，自有宿主',
                text: '存量小程序（官方 demo、Taro、Vant、WeUI）已验证可直接运行；自有宿主只要实现注入端口，就能按微信标准承载这些代码，运行时不再被微信绑定',
              },
              {
                label: 'Agent 开发闭环',
                text: '云端 Agent 生成或修改小程序代码后，编译产物直接在 Web 调试器运行、由 Playwright e2e 自动验收，「生成 → 运行 → 验证」全程不依赖真机与人工',
              },
              {
                label: '架构可延展',
                text: '新增宿主（如 Android）或接入新的 Agent 流程，只需补注入端口与验收脚本，内核不动',
              },
            ],
          },
        ],
      },
    ],
    keywords: [
      '跨端',
      '小程序双线程',
      'glass-easel',
      'JSBridge 协议',
      'WXML / WXSS / WXS',
      'WKWebView / JSCore',
      'Rust / wasm',
      'UniFFI',
      'iframe / MessageChannel',
      'Vitest / Playwright',
    ],
  },
  {
    id: 'yunmusic',
    fileName: '云音乐.md',
    name: '网易云音乐',
    role: '移动 web 前端',
    start: '2020-08',
    end: '2023-01',
    tagline: '两届年度报告、一套彩蛋体系与亿级 PV 的站内活动。',
    summary:
      '负责站内活动、站内应用与多终端的前端开发，覆盖 H5、小程序、RN、快应用与鸿蒙卡片：两届年度报告、音乐罐子与集五福、彩蛋体系（Poplayer）、运势与私人 FM 小程序，以及 TMS 组件与唤端标准化。',
    stats: [
      { value: '千万级', label: '年度报告首日参与', note: '2020 / 2021 两届' },
      { value: '亿级', label: '集五福 PV', note: '参与 UV 百万级' },
      { value: '60%', label: '容器预加载命中率', note: '音乐罐子' },
      { value: '66%', label: '拉活提升', note: 'M 站唤端' },
    ],
    highlights: [
      '两届年度报告首日参与均达千万级，2021 年登上微博热搜第一',
      '彩蛋体系从「每个需求开发一次」变成 TMS 配置化上线',
      '音乐罐子 PV / UV 数倍增长，覆盖 H5、小程序、RN、快应用、鸿蒙卡片五种形态',
    ],
    sections: [
      {
        title: '年度报告（2020 / 2021）',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '2020：转场动效统一用 react-router + css-transition 实现；按路由做资源异步加载与大资源预加载；接入 ServiceWorker 缓存',
              },
              {
                text: '视频合成：与客户端约定 JSBridge 协议，前端产出视频数据与模板交给客户端音视频 SDK；客户端异常时降级为服务端接口 + 私信通知',
              },
              {
                text: '2021：DIY 人物选装重构、glb 文件预加载、自定义 hook 承载 DIY 形象、转场动画选型 lottie-web、nos 与蓝鲸上传联调',
              },
              { label: '结果', text: '两届首日参与均达千万级，2021 年登上微博热搜第一' },
            ],
          },
        ],
      },
      {
        title: '音乐罐子（含支付宝集五福）',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '定义普通罐子与异形罐子的素材标准；接入 lightning 拆包，容器预加载命中率 60%；站内承载页改 MPA，降低单页体积',
              },
              {
                text: '兼容双端协议差异；集五福期间完成 H5 落地页与罐子架适配、匿名广场闪烁优化，TMS 侧沉淀推荐歌曲与福气官送礼组件，RN 侧修播放器内容判断与 activityId 透传',
              },
              { label: '结果', text: '罐子 PV / UV 实现数倍增长；集五福 PV 达亿级、参与 UV 百万级' },
            ],
          },
        ],
      },
      {
        title: '彩蛋体系（Poplayer）',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '在「单 Webview + 调度页承载多子页面」模型下，调度能力弱、易被打断；尝试基于 qiankun 的微前端改造（增加事件模块、暴露修改主应用 window 的钩子），真机多子应用性能不达标，最终保留单 Webview，转向调度层黑盒化',
              },
              {
                text: 'Poplayer 调度层重构：core 放核心能力、supports 放场景接入，多入口打包，场景之间代码隔离',
              },
              {
                text: 'APNG 与视频能力沉淀：预初始化 + 不可见状态切换解决播放卡顿，暂停记录 currentTime 实现续播，封装 pause / continue / onTimeUpdate 与带通道视频制作规范',
              },
              {
                text: '抽彩蛋基础工具包：80% 共性（初始化计时、Native 事件、最低版本兜底、常用方法）+ 20% 业务差异，多适配器可扩展，2 个项目接入',
              },
              {
                text: 'TMS 彩蛋组件：黑胶页与评论页配置化，支持多关键词、多彩蛋与资源预加载，上线哈利波特分院帽、肯德基圣诞、2022 新年彩蛋',
              },
            ],
          },
        ],
      },
      {
        title: '站内应用与多终端',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '运势小程序：两次大改版（塔罗牌阵、我的星盘），路由拆 MPA、按需轮询实时解锁、大图处理、mnb 报错捕获、分享防封禁',
              },
              {
                text: '私人 FM 小程序版：首次担任技术负责人，负责业务逻辑与全屏模式，处理技术栈迁移带来的功能与体验落差',
              },
              {
                text: '小天才快应用：对比 Taro 2 / 3 后选择原生实现（Promise、正则、CSS 均受平台限制），沉淀扫码登录、播放器、歌词模块',
              },
              {
                text: '鸿蒙 FA 卡片：纯展示卡片 + CSS 子集，英皇版权、千玺冬奥等推荐卡片达成千万级曝光',
              },
              { text: 'M 站唤端：微博歌曲分享直接唤起 App，拉活提升约 66%，分享 UID 加密' },
            ],
          },
        ],
      },
      {
        title: '平台化基建',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: 'TMS 送会员组件：把送会员流程标准化（活动 id、反作弊配置、多终端与站内复用、样式可配），落地《披风》黑胶 VIP、一汽-大众车主福利',
              },
              {
                text: '单曲个性化卡片：模板由前端接管，服务端只下发模板 key，去掉中文模板名映射',
              },
              {
                text: '唤端组件标准化：兼容 universal link / URL Scheme / 微信开放标签，声明式 UI 组件与命令式 wakeup 两种用法，统一 thirdfrom / market 归因参数与下载地址',
              },
              {
                text: '活动研发平台稳定性：webpack 插件识别活动依赖接口，研发平台联动统一治理平台展示限流信息并上报保障平台，供研发与 QA 评估是否开启保障',
              },
            ],
          },
        ],
      },
      {
        title: '结果与价值',
        blocks: [
          {
            type: 'bullets',
            items: [
              { text: '两届年度报告首日参与均达千万级，音乐罐子与集五福带来亿级 PV' },
              { text: '彩蛋从「每个需求开发一次」变成 TMS 配置化上线，基础工具包被 2 个项目复用' },
              { text: '送会员、唤端、个性化卡片等能力沉淀为组件，在多个活动与多终端复用' },
              { text: '覆盖 H5、小程序、RN、快应用、鸿蒙卡片五种形态，具备跨端方案选型与落地能力' },
            ],
          },
        ],
      },
    ],
    keywords: [
      'JSBridge',
      'ServiceWorker',
      'lightning 拆包',
      'MPA',
      'qiankun',
      'APNG',
      'lottie',
      'glb',
      'TMS',
      '快应用',
      '鸿蒙 FA 卡片',
      'RN',
    ],
  },
  {
    id: 'ctrip',
    fileName: '携程.md',
    name: '携程旅行网',
    role: '资深前端开发工程师',
    start: '2018-03',
    end: '2020-08',
    tagline: '从汽车票业务到 OA 小程序引擎，再到组件平台。',
    summary:
      '2018.03 - 2019.08 在汽车票 BU，负责汽车票、景区专线、超级班车等业务的前端；2019.08 调入无线平台研发架构组（平台技术中心），负责内部小程序引擎与 UI 组件平台。',
    stats: [
      { value: '20+', label: '内置组件', note: 'OA 小程序引擎' },
      { value: '70+', label: '基础库 API', note: '按 24 类模块实现' },
      { value: '20+', label: '接入小程序', note: '内部业务方' },
      { value: '23 种', label: 'DOM 指令', note: 'React 提交结果编码' },
    ],
    highlights: [
      '自研 OA App 内小程序引擎：React 逻辑层 + DOM 指令渲染层的双线程模型',
      'CUP 组件平台打通检索、文档、发布与版本管理，组件体积与版本可追溯',
      'CRN / QRN 一套 RN 业务代码同时跑在两套容器',
    ],
    sections: [
      {
        title: 'OA App 内小程序引擎',
        blocks: [
          {
            type: 'p',
            text: '内部 App 的页面主要跑在传统 hybrid（WebView）上，性能与体验都受限；同时有一批基于微信小程序开发的应用，希望低成本迁移到携程 OA App。为此建设一套与微信 DSL 一致（模板 / 样式 / 逻辑 / 配置）的小程序引擎，让存量小程序代码可以直接复用。',
          },
          {
            type: 'bullets',
            items: [
              { label: '产出', text: '组件 20+、API 70+、内部接入小程序 20+' },
            ],
          },
        ],
      },
      {
        title: '整体架构',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '走「逻辑层 React + 渲染层 DOM 执行器」的双线程模型：React 16.8.6 与 fork 后的 ReactDOM 跑在逻辑层，组件树、状态、事件全在逻辑侧',
              },
              {
                text: 'fork 的 ReactDOM 把 React 的提交结果编码成 23 种 DOM 指令（createElement、setAttribute、insertBefore、setStyle、addEventHandler、scrollIntoView、focus 等），按 pageId 入队，只同步当前活动页面的变更',
              },
              {
                text: '渲染层按序执行指令并回传事件；内置组件用 Polymer 实现成 custom elements（c-swiper、c-picker、c-scroll-view 等），再配 weui 与 core-components（video、pull-down-refresh）',
              },
            ],
          },
        ],
      },
      {
        title: '转译链路',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: 'vendor Taro 的 taroize + transformer-wx 做静态转译：WXML → AST → JSX，覆盖 template / include、循环、事件绑定与 usingComponents',
              },
              {
                text: 'WXSS → SCSS，postcss 插件负责 rpx2rem 与标签选择器映射（image → c-image 等）；组件级样式不注入 app 级样式，样式由 webview 侧主动加载',
              },
              {
                text: '自研 CLI 提供 build / pack / serve，dev server 带 socket 热更新、接口代理、channel 切换与多 iframe 双线程模拟，产物统一收敛到 `.convert`',
              },
            ],
          },
        ],
      },
      {
        title: '运行时与通信',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: 'with-weapp 实现小程序 Component 语义：properties / observers / behaviors / lifetimes / externalClasses，setData 走 diff + clone',
              },
              {
                text: 'JSBridge：window.wx / nwx 是消息代理，回调函数被序列化成通道名（`api.method.<ts>.<n>`）随响应回传；webviewReady 握手带 pagePath / window / screen / UA',
              },
              {
                text: '消息按页面会话排队，靠 `__pageId` / `__jscoreId` 做会话路由，preload 负责启动阶段预加载',
              },
              {
                text: '基础库按 24 类模块实现 70+ API（request、storage、location、video、tabBar 等），未支持的 API 统一走 unsupportedApi 兜底',
              },
            ],
          },
        ],
      },
      {
        title: '反思（后来重写 Tiny 的动机）',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '静态转译不是银弹：template 深度嵌套、传值方式覆盖不全；业务方用 wepy 或自封装 Page / Component 后，转译阶段找不到关键字，接入限制大',
              },
              {
                text: '逻辑层过重：整个 React 应用（含内置组件）都跑在逻辑层，连真实 DOM 的创建与更新都要编码成指令跨线程下发；内置组件也受 DOM / BOM 限制，只能退化成「逻辑层收事件、渲染层用 web-component 实现」，框架开发体验差',
              },
              {
                text: '事件与样式受 ReactDOM 限制：`bind:longpress` 这类事件没有对应实现，需要自建小程序事件系统，以及 rpx、样式作用域的处理',
              },
              {
                text: '结论：这版方案不可持续，转而对齐业界「基础库 / 编译器 / 宿主容器」的架构，后来重写为 Tiny',
              },
            ],
          },
        ],
      },
      {
        title: 'CUP UI 组件平台',
        blocks: [
          {
            type: 'p',
            text: '中台化背景下，各 BU 与平台的组件分散，缺少统一的检索、文档、发布与版本管理。',
          },
        ],
      },
      {
        title: 'CUP · 平台端（CUP 网站）',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: 'NFES（next 同构 React）实现，首页 SSR 聚合热门组件、BU 组件、最新版本、第三方与官方组件、BU 列表',
              },
              {
                text: '组件库：标签筛选、分组与滚动分页；卡片展示截图、scope / name、版本、描述与 gzip 体积',
              },
              {
                text: '组件详情：iframe 加载 demo 页面，用 postMessage 与演示环境联动；配接入指南（markdown）、版本记录、我的组件与新增版本',
              },
            ],
          },
        ],
      },
      {
        title: 'CUP · 工具链（cupress）',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: 'init：交互式脚手架（平台 / 框架 / 属性 / BU / 站点），用 ejs 模板生成组件项目',
              },
              {
                text: 'dev / build / generate：从 `doc.config.js` 与 docs 目录生成 data.json 与静态文档站点，webpack 打包产出可发布的文档',
              },
              {
                text: 'publish：压缩产物经 FormData 上传到 CUP 平台，完成组件信息入库；upgrade 支持模板升级',
              },
              {
                text: 'cupress-core：文档渲染组件（Header / Nav / Content / Simulator），Simulator 用 iframe 承载 demo',
              },
              {
                text: '配套 cup-cli（storybook 脚手架）、cup-tools（cjs / esm / umd 构建）、babel-preset-cup、eslint-config-cup，用 lerna 做多包管理',
              },
            ],
          },
        ],
      },
      {
        title: 'CUP · 结果',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '组件从各 BU 各自维护变成平台化检索、文档与发布，体积与版本可追溯，接入指南统一收口',
              },
            ],
          },
        ],
      },
      {
        title: '汽车票 BU（2018.03 - 2019.08）',
        blocks: [
          {
            type: 'bullets',
            items: [
              { text: '业务开发：汽车票 App / H5 / 小程序，以及景区专线、顺风车、超级班车' },
              {
                text: '超级班车：小程序原生开发 + 自建 webpack 构建，司机端用 wepy 重构，2.0 后线上主流程未出现 bug',
              },
              {
                text: '景区专线：基于 NFES（next 同构 React）重构，dva 管状态、styled-jsx 写样式，沉淀 ActionSheet / Picker / Calendar 等 7 个基础组件',
              },
              { text: '顺风车：wepy 小程序开发，统一 eslint 校验' },
              { text: '业务组件库：沉淀汽车票通用业务组件' },
              {
                text: 'CRN / QRN 同构：一套 RN 业务代码，静态编译处理平台差异、运行时适配容器能力，同时跑在 CRN 与 QRN 两套容器',
              },
            ],
          },
        ],
      },
    ],
    keywords: [
      '小程序双线程',
      'Taro convert',
      'web-component',
      'JSBridge',
      'iframe 调试',
      'React',
      'React Native',
      'CRN / QRN',
      'wepy',
      'NFES',
      'dva',
      'storybook',
      'lerna',
      'npm 构建',
    ],
  },
]

export const projectById = (id: string) => projects.find((project) => project.id === id)