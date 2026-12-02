import { profile } from '../content/profile'

export function Keywords() {
  return (
    <div className="keywords">
      {profile.keywordGroups.map((group, index) => (
        <div
          className="keyword-group"
          key={group.title}
          data-reveal
          style={{ transitionDelay: `${Math.min(index, 4) * 55}ms` }}
        >
          <p className="keyword-group__title">{group.title}</p>
          <ul className="keyword-group__items">
            {group.items.map((item) => (
              <li className="keyword" key={item}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}