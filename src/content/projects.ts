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
    role: '制品与源码负责人',
    start: '2023-02',
    end: null,
    tagline: '制品与源码的交付链路，以及其上的 Generator 与 SDD 服务。',
    summary:
      'CodeWave 是基于 NASL DSL 的低代码平台：由可视化 IDE 编排页面、逻辑、数据、流程，经翻译器与生成器产出「制品」与「源码」两种交付形态。我负责制品运行时、基础组件库、前端翻译器、源码导出与发布；服务端侧包含 Generator 与 SDD 规范编排服务。',
    stats: [
      { value: '2.11 → 4.5', label: 'NASL 版本兼容', note: '版本化依赖 + 升级脚本' },
      { value: '23s → 4s', label: '100 页构建耗时', note: 'Vite → Rspack' },
      { value: '2.6MB → 881KB', label: '基础库产物体积', note: '-70%' },
      { value: '0.3s', label: '本地 SDK 缓存命中', note: 'Unix socket' },
    ],
    highlights: [
      'Agent / SDD：需求 → 规范 → 任务 → 实现按阶段产出，PC / H5 双端在规范阶段对齐，减少生成后返工',
      '服务端化：Generator 服务 + SDK 支撑平台导出、CLI 本地编译与小程序产物，一套核心三种形态',
      'Language Server：组件配置从 YAML 到 TS，属性 / 事件可校验、可补全、可重构',
      'Rspack 让 100 页构建 23s → 4s；基础库体积 2.6MB → 881KB',
    ],
    sections: [
      {
        title: '亮点与成果',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                label: 'Agent / SDD',
                text: '需求 → 规范 → 任务 → 实现按阶段产出，PC / H5 双端在规范阶段对齐，减少生成后返工',
              },
              {
                label: '服务端化',
                text: 'Generator 服务 + SDK 支撑平台导出、CLI 本地编译与小程序产物，一套核心三种形态；私有化交付离线自闭环，获得下游团队认可',
              },
              {
                label: 'Language Server',
                text: '组件配置从 YAML 到 TS，属性 / 事件可校验、可补全、可重构，降低配置错误',
              },
              {
                label: '性能与体积',
                text: 'Rspack 让 100 页构建 23s → 4s；基础库体积 2.6MB → 881KB',
              },
            ],
          },
        ],
      },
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
              { label: '一致性', text: '依赖来源不同，运行效果不一致，历史问题不同步' },
              { label: '可用性', text: '源码依赖缺失，离线安装报错，交付现场难自闭环' },
              { label: '可维护性', text: '基础库分散、技术栈单一，修复同步不及时' },
            ],
          },
        ],
      },
      {
        title: '低代码 SDD 服务（服务端）',
        lead:
          '服务端项目 ｜ 2026.02 – 至今。把自然语言需求变成可执行、可校验的规范：澄清 → 技术设计 → 任务拆分 → 实现 / 验收。服务端由沙箱与 Speckit 编排层组成；价值在于把返工从「生成后」前移到「规范阶段」。',
        blocks: [
          { type: 'h', text: '技术亮点' },
          {
            type: 'bullets',
            items: [
              {
                label: '双端规范一次对齐',
                text: 'PC / H5 的端、菜单、路由在规范阶段统一建模，减少多端结构漂移导致的返工',
              },
              {
                label: '阶段化交付',
                text: '需求、设计、任务、实现按阶段产出，每阶段有明确产物与校验，结果可复现、可验收',
              },
              {
                label: '确定性交给脚本，推理交给模型',
                text: '建目录、状态推进、字段校验由平台脚本执行，模型只负责需求理解、方案设计与代码生成',
              },
              {
                label: '规范可追溯',
                text: 'frontends / menus / routes / requirements 作为阶段契约，逐阶段校验，错误不向下游传播',
              },
            ],
          },
          { type: 'h', text: '业务价值' },
          {
            type: 'bullets',
            items: [
              { text: '多端交付时，菜单、路由、页面结构在规范阶段对齐，减少生成后的返工与联调' },
              { text: '需求到代码的过程可复现、可验收，失败可定位、可重试，降低交付不确定性' },
            ],
          },
          { type: 'h', text: '设计取舍' },
          {
            type: 'bullets',
            items: [
              {
                label: '两层结构',
                text: '沙箱提供隔离的文件 / 命令 / 端口执行环境；Speckit 编排层负责阶段、模板、脚本与校验，两层职责分离',
              },
              {
                label: '阶段即配置',
                text: 'specify / plan / tasks / implement 由模板 + 脚本 + 校验组成；阶段配置按版本 / 双端组合复用，避免为每个版本 fork 一套流程',
              },
              {
                label: '多端一致性内建',
                text: 'PC / H5 的端、一级功能、路由 title 在同一套 levels 坐标下建模，已有应用的菜单与路由约束在需求阶段注入',
              },
            ],
          },
        ],
      },
      {
        title: '低代码前端 Generator 服务（服务端）',
        lead:
          '服务端项目 ｜ 2023.05 – 至今。把 NASL 编译成可交付源码：覆盖多版本、多技术栈，承接平台导出、CLI 本地编译与小程序产物。核心价值是让私有化交付离线自闭环，并让一套生成核心在三种形态复用。',
        blocks: [
          { type: 'h', text: '技术亮点' },
          {
            type: 'bullets',
            items: [
              {
                label: '一套核心，三种形态',
                text: '平台导出、CLI 本地编译、小程序产物共用同一套生成与打包逻辑，减少重复实现与漂移',
              },
              {
                label: '私有化离线交付',
                text: '依赖预取 + tarball 固化，私有化客户现场不依赖外网，install 秒级完成',
              },
              {
                label: '多版本兼容',
                text: '覆盖 2.11 → 4.5，版本化依赖 + 升级脚本，避免在主流程里堆版本分支',
              },
              {
                label: '长任务隔离',
                text: '生成 / 导出放进 Worker，发布任务进队列，长任务不拖垮同实例的其他请求',
              },
              {
                label: '本地 SDK',
                text: '核心编译逻辑打成 SDK，通过 Unix socket 调用，命中缓存约 0.3s，省掉网络往返',
              },
            ],
          },
          { type: 'h', text: '业务价值' },
          {
            type: 'bullets',
            items: [
              { text: '源码导出、发布与本地 CLI 共用一套核心，减少多套实现的维护成本' },
              { text: '私有化客户现场可自闭环，减少依赖缺失导致的交付阻塞与下游工单' },
            ],
          },
          { type: 'h', text: '设计取舍' },
          {
            type: 'bullets',
            items: [
              {
                label: '一条生成流水线',
                text: 'NASL 编译 → 前端模型 → 代码生成 → 模板处理 → 依赖安装 → lint / format → 打包 / 发布，每步输入输出明确',
              },
              {
                label: '版本是一等公民',
                text: '按版本做依赖别名，旧版本通过 prepare / upgrade 脚本迁移',
              },
              {
                label: '离线优先',
                text: 'Docker 分阶段构建、按模板预取 pnpm 依赖，私有化环境不依赖外网',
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
              { text: '组件配置由 api.yaml 迁移到 api.ts，开发阶段即可获得 TS 类型检查' },
              {
                text: '适配 Language Server：属性类型可校验、事件参数可推导，支持自动补全、查找引用、重命名',
              },
              { text: '价值：把组件配置错误从运行时前移到编辑期，降低配置与联调成本' },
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
                text: '完成 Vue3 源码工程化落地：构建、状态管理、路由、国际化等配套，让客户已有的 Vue3 资产可在源码场景复用',
              },
              { text: '复用 Vue2 的 NASL 翻译能力，需适配节点控制在 10% 以内（复用率 90%）' },
              {
                text: '构建工具由 Vite 迁移至 Rspack：100 页场景 23s → 4s；页面 50 → 100 时 Vite +2s，Rspack +0.5s',
              },
              {
                text: '设计单页快捷发布：Rspack 插件增量构建 + SWC 按需引入，未变更页 hash 不变',
              },
              { text: '价值：构建等待显著下降，页面规模翻倍时增量仍可控' },
            ],
          },
        ],
      },
      {
        title: 'Vue2 浏览器侧产物模块化组装',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '原方案用 fetch 取回脚本文本再 new Function 执行，受 CORS / CSP 限制，缓存与增量发布不可控',
              },
              {
                text: '改为类 Webpack runtime：模块注册、缓存与 chunk 按需加载；页面按 chunkId + contentHash 拆包',
              },
              {
                text: '单页增量发布：复用 router.js 合并路由树，只覆盖变更页 hash；产物回到 `<script>` 标准加载',
              },
              {
                text: '价值：首屏只加载运行时与入口，缓存 / CDN / 跨域交给浏览器，不再依赖 unsafe-eval',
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
              { text: '内置 ESLint / Stylelint / Prettier 规范，统一生成代码质量基线' },
              {
                text: '自研 eslint-plugin-lcap / stylelint-config-lcap，覆盖禁止 var、未使用变量、空条件块等规则，支持自动修复',
              },
              {
                text: '翻译器插件机制：翻译钩子 + 文件生成钩子，规则与翻译器解耦；客户定制可通过插件渐进扩展，覆盖约 55% 定制需求',
              },
              { text: '价值：生成代码质量有统一基线，定制需求不必改翻译器核心' },
            ],
          },
        ],
      },
      {
        title: '依赖库全链路治理',
        blocks: [
          {
            type: 'bullets',
            items: [
              {
                text: '以 tarball + 对象存储替代 npm 包管理，平台统一锁定版本，预览发布与导出源码全链路一致',
              },
              {
                text: '自动化出包 + 模板预固化 lockfile + 构建阶段 pnpm fetch + 导出时解压 tgz，离线环境不依赖外网，install 秒级',
              },
              { text: '价值：交付现场可自闭环，下游私有化工单收敛' },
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
                text: '合并 PC / H5 两个基础库为 Monorepo，Framework 层下沉，消除重复代码与修复同步遗漏',
              },
              { text: '产物输出 UMD / ESM / CJS，ESM 支持 TreeShaking，体积 2.6MB → 881KB（-70%）' },
              { text: '价值：加载性能与复用率提升，新跨技术栈接入成本降低' },
            ],
          },
        ],
      },
    ],
    keywords: [
      'Node.js',
      'Koa',
      'Worker Threads',
      'esbuild',
      'Docker',
      'Socket.IO',
      'SDD / Speckit',
      'OpenCode',
      'Language Server',
      'TypeScript',
      'NASL',
      'Vue3',
      'Vue2',
      'Rspack',
      'SWC',
      'Webpack Runtime',
      'Monorepo',
      'pnpm',
      'ESLint / Stylelint 插件',
      '对象存储',
      'tarball',
      'TreeShaking',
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