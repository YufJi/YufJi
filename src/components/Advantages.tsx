import { profile } from '../content/profile'

export function Advantages() {
  return (
    <ul className="advantages">
      {profile.advantages.map((item, index) => (
        <li
          className="adv"
          key={item.id}
          data-reveal
          style={{ transitionDelay: `${Math.min(index, 5) * 60}ms` }}
        >
          <div className="adv__top">
            <span className="adv__index">
              {String(index + 1).padStart(2, '0')}
            </span>
            <h3 className="adv__title">{item.title}</h3>
          </div>
          <p className="adv__text">{item.text}</p>
          <ul className="adv__tags">
            {item.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}