# 内容管线

站点的所有文案都来自 `简历/` 下的 Markdown。构建期由 `vite/resume-plugin.ts` 调用
`src/content/parse/` 编译成 `Project` / `Profile` 数据，React 组件只消费编译结果。

```
简历/index.md ─┐
               ├─► vite/resume-plugin ─► resume-data（虚拟模块）─► 现有组件
简历/项目经历/*.md ─┘
               └─► vite/mermaid-plugin ─► public/diagrams/*.svg ─► 图表块
```

改内容只需要改 Markdown；解析失败时 `pnpm build` 会报出文件和字段，不会静默降级。

图表也由 Markdown 驱动：构建期把 mermaid 渲染成 screen / print 两套 SVG（缓存于
`node_modules/.cache/mermaid-svg`，产物在 `public/diagrams`，已 gitignore）。构建需要本机有
Chrome / Chromium；找不到时设置 `CHROME_PATH` 指向可执行文件。

## 项目文档约定

```md
---
id: codewave          # 路由 id，#/p/<id>
name: CodeWave 智能研发平台
start: 2023-02
end: null             # null 表示「至今」
tagline: 一句话简介
stats:                # 抽屉顶部指标，最多 4 条
  - { value: '12 万行', label: SDD 生成代码, note: 72 个 Spec · 零人工 }
highlights:           # 首页卡片之外的摘要
  - ...
links:                # 可选
  - { label: GitHub, href: 'https://…' }
---

# 标题（与 name 一致，仅用于阅读）

项目简介段落（H2 之前的第一个段落会成为 summary）。

## 章节标题

> 章节摘要（可选，渲染为 lead）

- **小标题**：正文
- 普通条目

### 小标题（渲染为章节内 subtitle）

<!-- site:figure tiny-arch -->
```mermaid
…（GitHub 渲染的图；站点用上面的组件替代）
```

## 技术关键词

关键词一、关键词二、关键词三
```

项目顺序与角色来自 `简历/项目经历.md` 的列表（`1. [名称](<文件>) ｜ 角色 ｜ 起止`），
它同时负责排序，不要在项目文件里重复写 role / order。

约定：

| 写法 | 含义 |
| --- | --- |
| frontmatter | 卡片/抽屉头部的结构化字段 |
| 第一个普通段落 | 项目 summary |
| `##` | 页面章节（抽屉里的 section） |
| `>` | 章节 lead |
| `###` | 章节内 subtitle |
| `- **label**：text` | 带小标题的 bullet |
| `- text` | 普通 bullet |
| `<!-- site:figure kind -->` + 紧跟的 mermaid | 站点构建期把这段 mermaid 渲染成 SVG；kind 是图表的唯一标识 |
| `## 技术关键词` | 不渲染成章节，解析为关键词 |
| `<!-- project: codewave -->` | 工作经历关联的项目 id（GitHub 不显示） |
| `<!-- site:ignore:start -->` … `<!-- site:ignore:end -->` | 站点跳过、GitHub 仍渲染的段落 |

## index.md 约定

- `基本信息` 的 bullet 解析为姓名 / 邮箱 / 微信
- `个人优势` 的 bullet 解析为 advantages；标签来自 frontmatter 的 `advantageTags`（按标题匹配）
- `工作经历` 的 `### 公司 ｜ 角色 ｜ 起止` 解析为 experience；
  `**2019.08 - 2020.08**` 加下一段组名会解析为 `ExperienceGroup`
- `教育经历` 表格解析为 education
- frontmatter 承载 alias、role、headline、github、openTo、since、summary、focus、keywordGroups

## 新增内容时

1. 项目文档加 frontmatter，`order` 唯一，`id` 唯一
2. 章节标题与产品文案保持一致（会直接渲染成抽屉标题）
3. 新图表：实现组件 → `Figure.tsx` 注册 → 在 `FIGURE_KINDS` 登记 → md 里写 `:::figure`
4. 跑 `pnpm build`；有字段缺失/重复会直接失败
