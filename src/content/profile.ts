import type { Experience } from './types'

export const profile = {
  name: '御风',
  alias: 'YufJi',
  role: '资深前端开发工程师',
  headline: '前端（全栈 / 跨端）开发工程师',
  email: 'ji19090213@126.com',
  github: 'https://github.com/YufJi',
  githubHandle: 'YufJi',
  /** 简历 Markdown 目录（公开展示的源文件） */
  resumeSource: `https://github.com/YufJi/YufJi/tree/main/${encodeURIComponent('简历')}`,
  summary:
    '从 H5 业务、小程序引擎，到跨端活动与低代码平台，以及如今的 SDD Agent 编排',
  openTo: '前端（全栈 / 跨端）开发工程师',
  advantages: [
    {
      id: 'runtime',
      title: '小程序底层与自有引擎',
      text: '深入了解小程序底层实现以及自有引擎实现',
      tags: ['双线程', 'Bridge', '编译器'],
    },
    {
      id: 'cross-platform',
      title: '跨端开发',
      text: '移动 web、hybrid、H5、React Native，了解客户端',
      tags: ['H5', 'RN', '快应用', '鸿蒙卡片'],
    },
    {
      id: 'lowcode',
      title: '低代码平台',
      text: '低代码平台，以及低代码 SDD Agent 编排',
      tags: ['制品', '源码', '翻译器'],
    },
    {
      id: 'component',
      title: '组件库',
      text: '组件库开发经验，含基础组件库、类型系统与 Language Server',
      tags: ['Monorepo', 'TS 类型', 'LSP'],
    },
    {
      id: 'engineering',
      title: '前端工程化',
      text: '构建链路、依赖治理、源码规范与交付流程',
      tags: ['Rspack', '依赖治理', 'ESLint'],
    },
    {
      id: 'opensource',
      title: '开源贡献',
      text: '给 umi / mako、didi / dimina 贡献过代码',
      tags: ['umi', 'mako', 'dimina'],
    },
  ],
  experience: [
    {
      company: '杭州网易智企科技有限公司',
      role: '资深前端开发工程师',
      start: '2023-02',
      end: null,
      scope: 'CodeWave 低代码平台 · 负责制品与源码方向',
      projectId: 'codewave',
      bullets: [
        { label: '运行时', text: '制品运行时框架、基础组件库' },
        { label: '翻译与导出', text: '前端翻译器、源码导出与应用发布' },
        { label: '治理', text: '依赖库治理、基础库重构、源码规范化' },
        { label: '技术栈', text: 'Vue3 技术栈升级、Vue2 产物运行时改造' },
        { label: '类型系统', text: '组件库类型系统与 Language Server' },
        { label: '交付', text: '平台交付流程优化' },
        { label: 'SDD', text: 'SDD Agent 规范需求编排' },
      ],
    },
    {
      company: '杭州网易云音乐科技有限公司',
      role: '移动 web 前端',
      start: '2020-08',
      end: '2023-01',
      scope: '负责站内活动、站内应用与多终端',
      projectId: 'yunmusic',
      bullets: [
        { label: '年度报告', text: '2020 / 2021 两届年度报告' },
        { label: '彩蛋体系', text: 'Poplayer 调度层、TMS 彩蛋组件' },
        { label: '站内应用', text: '运势、私人 FM 小程序' },
        { label: '活动', text: '音乐罐子、支付宝集五福' },
        { label: '多终端', text: '小天才快应用、鸿蒙 FA 卡片' },
        { label: '标准化', text: 'TMS 组件与唤端标准化' },
      ],
    },
    {
      company: '携程旅行网',
      role: '资深前端开发工程师',
      start: '2018-03',
      end: '2020-08',
      scope: '汽车票 BU → 无线平台研发架构组（平台技术中心）',
      projectId: 'ctrip',
      groups: [
        {
          period: '2019.08 – 2020.08',
          title: '平台技术中心',
          bullets: [
            { text: '携程 OA App 内小程序引擎' },
            { text: '携程 UI 组件平台' },
          ],
        },
        {
          period: '2018.03 – 2019.08',
          title: '汽车票 BU',
          bullets: [
            { text: '汽车票 App、H5、小程序' },
            { text: '超级班车、景区专线、顺风车' },
            { text: '业务组件库、CRN / QRN 同构' },
          ],
        },
      ],
    },
    {
      company: '上海麦图信息科技有限公司',
      role: '前端开发工程师',
      start: '2016-06',
      end: '2018-02',
      scope: 'H5 业务开发与用户管理后台',
      bullets: [
        { text: '负责 H5 业务开发、模块设计与浏览器兼容' },
        { text: '用户管理后台（react + redux + react-router + antd）、webapp' },
      ],
      stack: 'react · redux · es6',
    },
  ] satisfies Experience[],
  education: {
    school: '湖北理工学院',
    degree: '本科',
    major: '电子信息工程',
    period: '2012 – 2016',
  },
  keywordGroups: [
    {
      title: '跨端 / 小程序',
      items: [
        '小程序双线程',
        'WXML / WXSS / WXS',
        'JSBridge',
        'glass-easel',
        'Taro',
        '快应用',
        '鸿蒙 FA 卡片',
        'React Native',
        'hybrid',
      ],
    },
    {
      title: '低代码 / 平台',
      items: [
        'NASL',
        '制品运行时',
        '翻译器插件',
        'Language Server',
        'SDD Agent',
        'TMS',
        '对象存储',
      ],
    },
    {
      title: '工程化 / 构建',
      items: [
        'Rspack',
        'SWC',
        'Webpack Runtime',
        'Vite',
        'Monorepo',
        'pnpm',
        'TreeShaking',
        'tarball',
      ],
    },
    {
      title: '框架 / 语言',
      items: ['TypeScript', 'React', 'Vue3', 'Rust', 'wasm'],
    },
    {
      title: '质量 / 规范',
      items: ['ESLint', 'Stylelint', 'Vitest', 'Playwright', 'e2e'],
    },
  ],
}