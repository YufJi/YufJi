interface SectionHeadingProps {
  id: string
  index: string
  label: string
  title: string
  note?: string
}

export function SectionHeading({ id, index, label, title, note }: SectionHeadingProps) {
  return (
    <header className="sec-head" data-reveal>
      <p className="sec-kicker">
        <span className="sec-kicker__index">{index}</span>
        <span className="sec-kicker__slash">/</span>
        <span>{label}</span>
      </p>
      <div className="sec-title-row">
        <h2 className="sec-title" id={id}>
          {title}
        </h2>
        {note ? <p className="sec-note">{note}</p> : null}
      </div>
    </header>
  )
}