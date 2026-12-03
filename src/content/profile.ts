import type { Experience } from './types'

export const profile = {
  name: '御风',
  alias: 'YufJi',
  role: '资深全栈开发工程师',
  headline: '全栈开发工程师',
  email: 'ji19090213@126.com',
  github: 'https://github.com/YufJi',
  githubHandle: 'YufJi',
  /** 简历 Markdown 目录（公开展示的源文件） */
  resumeSource: `https://github.com/YufJi/YufJi/tree/main/${encodeURIComponent('简历')}`,
  summary:
    '从 H5 业务、小程序引擎，到服务端 Generator 与 SDD 编排；现在做全栈，关注 Agent、服务端与 Language Server。',
  openTo: '全栈开发工程师',
  advantages: [
    {
      id: 'agent',
      title: 'Agent / SDD',
      text: '低代码平台的规范驱动 Agent 编排，阶段化产出需求、设计与任务',
      tags: ['Speckit', '阶段编排', '沙箱'],
    },
    {
      id: 'server',
      title: '服务端开发',
      text: 'Node.js 服务端，Java（AI 辅助开发），Rust（跨语言调用）',
      tags: ['Node.js', 'Java', 'Rust'],
    },
    {
      id: 'engine',
      title: '小程序引擎 / 跨端',
      text: '自研 Tiny 引擎，双线程、Bridge、多宿主；覆盖 H5、小程序、RN、快应用与鸿蒙',
      tags: ['双线程', 'Bridge', '多宿主'],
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
      role: '资深全栈开发工程师',
      start: '2023-02',
      end: null,
      scope: 'CodeWave 低代码平台：制品与源码、Generator 服务、SDD 服务',
      projectId: 'codewave',
      bullets: [
        {
          label: 'SDD / Agent',
          text: '规范驱动的需求编排，阶段化产出需求、设计与任务；PC / H5 双端规范对齐',
        },
        {
          label: '服务端',
          text: '低代码前端 Generator 服务，多版本生成、导出、发布与 SDK 化',
        },
        {
          label: 'Language Server',
          text: '组件库类型系统与 LSP，支持校验、补全、引用与重命名',
        },
        {
          label: '制品与源码',
          text: '运行时框架、基础组件库、前端翻译器、源码导出与应用发布',
        },
        {
          label: '基础与交付',
          text: '依赖库治理、基础库重构、Vue3 / Vue2 升级、源码规范化',
        },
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
      title: 'Agent / SDD',
      items: ['Spec-Driven Development', 'Speckit', 'Agent 编排', '沙箱', 'OpenCode', '阶段编排'],
    },
    {
      title: '服务端',
      items: ['Node.js', 'Koa', 'Java', 'Rust', 'Worker Threads', 'Socket.IO', 'esbuild', 'Docker'],
    },
    {
      title: 'Language Server / 类型',
      items: ['TypeScript', 'Language Server', '组件库类型', 'ESLint / Stylelint'],
    },
    {
      title: '跨端 / 小程序',
      items: [
        '小程序双线程',
        'JSBridge',
        'glass-easel',
        'Taro',
        '快应用',
        '鸿蒙 FA 卡片',
        'React Native',
      ],
    },
    {
      title: '低代码 / 构建',
      items: [
        'NASL',
        '制品运行时',
        '翻译器插件',
        'Rspack',
        'SWC',
        'Monorepo',
        'pnpm',
        'TreeShaking',
        '对象存储',
        'tarball',
      ],
    },
  ],
}
