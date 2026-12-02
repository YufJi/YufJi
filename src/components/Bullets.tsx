import type { Bullet } from '../content/types'
import { RichText } from './RichText'

interface BulletsProps {
  items: Bullet[]
  className?: string
}

export function Bullets({ items, className = 'doc-list' }: BulletsProps) {
  return (
    <ul className={className}>
      {items.map((item, index) => (
        <li key={`${item.label ?? 'b'}-${index}`}>
          {item.label ? <b>{item.label}</b> : null}
          {item.label ? '：' : null}
          <RichText text={item.text} />
        </li>
      ))}
    </ul>
  )
}