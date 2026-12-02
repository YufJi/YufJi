import { profile } from '../content/profile'
import { durationLabel, periodLabel } from '../lib/dates'
import { Bullets } from './Bullets'

interface ExperienceProps {
  onOpenProject: (id: string) => void
}

export function Experience({ onOpenProject }: ExperienceProps) {
  return (
    <>
      <ol className="timeline">
        {profile.experience.map((job) => (
          <li className="exp" key={job.company} data-reveal>
            <div className="exp__meta">
              <span className="exp__period">{periodLabel(job.start, job.end)}</span>
              <span className="exp__duration">{durationLabel(job.start, job.end)}</span>
            </div>

            <div className="exp__body">
              <span className="exp__dot" aria-hidden="true" />
              <h3 className="exp__company">{job.company}</h3>
              <p className="exp__role">
                <span className="exp__role-name">{job.role}</span>
                <span className="exp__scope">{job.scope}</span>
              </p>

              {job.bullets ? <Bullets items={job.bullets} className="points" /> : null}

              {job.groups ? (
                <div className="exp__groups">
                  {job.groups.map((group) => (
                    <div className="exp-group" key={group.period}>
                      <p className="exp-group__head">
                        <span className="exp-group__period">{group.period}</span>
                        <span className="exp-group__title">{group.title}</span>
                      </p>
                      <Bullets items={group.bullets} className="points points--compact" />
                    </div>
                  ))}
                </div>
              ) : null}

              {job.stack ? <p className="exp__stack">技术栈 / {job.stack}</p> : null}

              {job.projectId ? (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => onOpenProject(job.projectId as string)}
                >
                  查看项目详情
                  <span aria-hidden="true">↗</span>
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <div className="education" data-reveal>
        <p className="education__label">教育背景</p>
        <div className="education__body">
          <p className="education__school">{profile.education.school}</p>
          <p className="education__detail">
            {profile.education.degree}
            <span aria-hidden="true"> · </span>
            {profile.education.major}
            <span aria-hidden="true"> · </span>
            {profile.education.period}
          </p>
        </div>
      </div>
    </>
  )
}