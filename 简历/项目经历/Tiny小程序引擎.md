---
id: tiny
name: Tiny 小程序引擎
start: 2020-08
end: null
tagline: 对标微信小程序的开源引擎：内核只定义语义，胶水层只做协议，宿主层只负责环境。
stats:
  - { value: '双线程三层架构', label: 内核 / 胶水 / 宿主收敛, note: 注入端口解耦 · 换宿主内核零改动 }
  - { value: 'Rust HostCore', label: 跨端单状态机复用, note: iOS（UniFFI）· Web 调试器（WASM） }
  - { value: '增量 Tree 协议', label: 低开销跨线程通信, note: tree.flow / patch · 宿主本地模板 diff }
  - { value: '微信生态兼容', label: 编译器与组件全链路, note: 官方 Demo · Taro 3 · Vant · WeUI }
highlights:
  - 双线程三层收敛：内核只定义语义、胶水层只做协议与注入、宿主层承载环境状态，换宿主只需实现注入端口、内核零改动
  - 增量跨线程通信：首屏 tree.flow 与更新 tree.patch 分离，宿主 pageframe 本地模板求值完成 DOM diff，大幅压缩跨线程更新负载
  - Rust HostCore 跨端复用：单线程事件 / 动作状态机统一收口页面栈、路由与宿主 API，经 UniFFI 与 WASM 同时服务 iOS 与 Web 调试器
  - 微信标准生态直跑：完整实现编译器、glass-easel 逻辑树、内置组件与样式作用域，微信官方 demo、Taro 3、Vant Weapp 与 WeUI 可直接运行
links:
  - { label: GitHub · YufJi/tiny, href: 'https://github.com/YufJi/tiny' }
  - { label: 在线调试器, href: 'https://yufji.github.io/tiny/devtool/index.html' }
---

# Tiny 小程序引擎

对标微信小程序（WebView + glass-easel）的开源引擎，从编译器、运行时、Bridge 到浏览器调试器与 iOS 宿主全部实现。核心不是「把 WXML 渲染出来」，而是把运行时的边界划清：内核层只定义语义，胶水层只做协议与注入，宿主层只负责环境与状态。

## 项目架构

<!-- site:figure tiny-arch -->

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 400}}}%%
flowchart TB
  subgraph Compile["编译期 · tools/cli"]
    B["源码<br/>WXML / WXSS / WXS / JS<br/>↓<br/>编译器<br/>→ manifest · service.js<br/>→ templates.js · styles"]
  end

  subgraph Runtime["运行时 · 双线程 + 三层收敛"]
    subgraph Kernel["内核层 · packages/runtime<br/>逻辑线程 · 只定义语义"]
      K1["App / Page / Component<br/>生命周期 · 页面栈"]
      K2["glass-easel 逻辑树<br/>data · setData · observer"]
      K3["tree 协议<br/>flow · patch · event"]
    end

    subgraph Glue["胶水层 · bridge + api + 端口<br/>只做协议与注入"]
      G1["@tiny/bridge<br/>版本化信封 · transport<br/>超时 · 校验 · 批处理"]
      G2["@tiny/api<br/>wx.* 表"]
      G3["注入端口 ×5<br/>connection · manifest<br/>TreeRenderer · apiHost<br/>onPageRelease"]
    end

    subgraph Host["宿主层 · host-core + hosts<br/>只负责环境与状态"]
      H1["Rust HostCore<br/>page stack · 路由 · 队列<br/>Host API 派发 · UIState"]
      H2["pageframe（每页一个）<br/>模板求值 · 本地 diff<br/>渲染树 · 元素 id 本地分配<br/>39 个内置组件 · canvas"]
      H3["平台能力<br/>系统信息 · 存储 · 网络"]
      I1["hosts/web<br/>service iframe<br/>+ 每页 render iframe<br/>MessageChannel"]
      I2["hosts/ios<br/>JSCore 逻辑线程<br/>+ 每页 WKWebView<br/>UniFFI"]
      I3["apps/devtool<br/>wasm · 3 会话 LRU<br/>面板 · 元素树 · e2e"]
      H1 --> H2
      H1 -.->|PlatformCall| H3
      H2 --> I1
      H2 --> I2
      H2 --> I3
    end
  end

  B --> K1
  K3 -->|"tree.flow / tree.patch"| G1
  G1 --> H1
```

编译期只负责把源码折成产物；运行时内部再分三层：内核层（逻辑线程）只产出 `tree.flow` / `tree.patch`，胶水层把协议送过线程边界，宿主层由 HostCore 收口页面帧、路由与宿主 API，pageframe 用本地模板求值做 diff，再落到 hosts/web、hosts/ios 与调试器上。换宿主只替换平台 adapter 与五个注入端口。

## 设计判断

> 拆完微信运行时后，我认为真正的难点是三个边界问题，它们决定了后面所有取舍：

- **双线程的收益是隔离，成本是通信**：逻辑树与渲染树分离后，跨线程只该传「变化」，传整棵树就输了
- **状态必须有唯一 owner**：页面 data、组件实例、observer、relations 只在 service；系统信息、存储、渲染树只在宿主，两边不复制
- **环境差异必须止步于宿主**：内核不能知道 window、iframe、WKWebView 的存在，能力只能从端口注入

## 三层收敛与约束

- **内核层 packages/runtime**：App / Page / Component 语义、逻辑树、setData、observer、relations、页面栈、virtual node diff、tree 协议；不碰 DOM，不碰宿主 API
- **胶水层 @tiny/bridge + @tiny/api + 注入端口**：版本化信封、传输、批处理、超时、序列化校验，以及 `wx.*` 表；只管「怎么传」，不管「传什么语义」
- **宿主层 hosts/web / hosts/ios / native/host-core**：线程与 transport、真实渲染树、内置组件、canvas、资源与系统 API；页面帧、路由命令、渲染消息队列、宿主 API 派发、UI 状态投影统一收敛到 Rust HostCore

## 运行时：双线程语义怎么落地

- 逻辑树在 service（glass-easel ComponentSpace、组件实例、data / observer / relations），渲染树在宿主 pageframe，两侧只共享组件 id；元素 id 由渲染侧本地分配，不跨线程
- 组件语义按微信补齐：behaviors / observers / relations / externalClasses / styleIsolation / generics，事件走捕获与冒泡、支持 event mark，样式按 app / page / component / builtin 作用域编译
- 首屏 `tree.flow` 发 `define` / `ready` + 身份列表；更新只发 `tree.patch`（pageDataPatches、componentData、componentFlowDelta），pageframe 用本地模板求值完成 DOM diff
- 2000 行页面里，单行更新的 payload 只有首屏的 0.02%，新建一个组件为 0.06%
- 事件带渲染侧解析好的 target / currentTarget，查询与动画用组件 scope + locator 寻址，不把 DOM 搬过桥
- glass-easel 只提供组件框架，App、路由、API、页面栈这些应用层能力全部自己补

## 多宿主：一套语义，两种环境

- 浏览器：service iframe + 每页一个 render iframe，两对 MessageChannel，宿主负责页面帧与消息中转
- iOS：JSCore 跑逻辑线程，每页一个 render WKWebView；宿主语义经 UniFFI 复用 Rust HostCore，Web 调试器用同一份 HostCore 的 wasm 版
- HostCore 是单线程事件 / 动作状态机（platform adapter → HostEvent → HostCore → HostAction），不回调平台代码，同一套语义可被 FFI / WASM 复用
- 同一份 `wechat-demo` 产物在 Web 与 iPhone 真机运行一致；换宿主只需实现五个注入端口（connection / manifest / TreeRenderer / apiHost / onPageRelease），内核零改动

## 兼容与验收

- 39 个内置组件标签全部落地；微信官方 demo 125 页中 121 页可启动（96.8%）
- 与微信 3.17.5 对拍 16 个检查点 1:1，另有 44 例样式矩阵；Taro 3、Vant Weapp、WeUI 示例可直接运行
- 147 个测试文件 + Playwright 五段并行浏览器验收（P0、存量应用、Taro 3、微信官方 demo、调试器）
- 自评编译 / 渲染与框架语义对齐度约 99%；平台 API 按路线图补齐，不伪造未实现能力

## 产品化

- 浏览器调试器：应用列表、3 个会话 LRU 保活、页面栈上限、生命周期时间线、元素树、诊断面板与内置 tabBar
- iOS App 与 Web 调试器共用同一份 基础库 与 产物

## 成果与价值

- **一套代码，自有宿主**：存量小程序（官方 demo、Taro、Vant、WeUI）已验证可直接运行；自有宿主只要实现注入端口，就能按微信标准承载这些代码，运行时不再被微信绑定
- **Agent 开发闭环**：云端 Agent 生成或修改小程序代码后，编译产物直接在 Web 调试器运行、由 Playwright e2e 自动验收，「生成 → 运行 → 验证」全程不依赖真机与人工
- **架构可延展**：新增宿主（如 Android）或接入新的 Agent 流程，只需补注入端口与验收脚本，内核不动

## 技术关键词

跨端、小程序双线程、glass-easel、JSBridge 协议、WXML / WXSS / WXS、Bridge、WKWebView / JSCore、Rust / wasm、UniFFI、iframe / MessageChannel、Vitest / Playwright
