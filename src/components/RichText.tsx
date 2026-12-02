import { Fragment } from 'react'

/** 把文案里的 `code` 渲染成行内代码，供项目详情引用配置 / 文件路径。 */
export function RichText({ text }: { text: string }) {
  const parts = text.split('`')

  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <code className="inline-code" key={index}>
            {part}
          </code>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  )
}