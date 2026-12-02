import { projects } from '../content/projects'
import { durationLabel, periodLabel } from '../lib/dates'

interface ProjectsProps {
  onOpen: (id: string) => void
}

export function Projects({ onOpen }: ProjectsProps) {
  return (
    <ul className="project-list">
      {projects.map((project, index) => (
        <li
          key={project.id}
          data-reveal
          style={{ transitionDelay: `${Math.min(index, 3) * 70}ms` }}
        >
          <button
            type="button"
            className="project-row"
            onClick={() => onOpen(project.id)}
            aria-haspopup="dialog"
          >
            <span className="project-row__index">{String(index + 1).padStart(2, '0')}</span>

            <span className="project-row__main">
              <span className="project-row__headline">
                <span className="project-row__name">{project.name}</span>
                <span className="project-row__file">{project.fileName}</span>
              </span>
              <span className="project-row__tagline">{project.tagline}</span>
              <span className="project-row__facts">
                {project.stats.slice(0, 3).map((stat) => (
                  <span className="fact-chip" key={stat.label}>
                    <b>{stat.value}</b>
                    {stat.label}
                  </span>
                ))}
              </span>
            </span>

            <span className="project-row__side">
              <span className="project-row__period">{periodLabel(project.start, project.end)}</span>
              <span className="project-row__duration">{durationLabel(project.start, project.end)}</span>
              <span className="project-row__arrow" aria-hidden="true">
                →
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}