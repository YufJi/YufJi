/** 工作经历的时间区间格式化：只依赖简历里的「YYYY.MM」，不引入额外事实。 */

function parseYearMonth(value: string) {
  const [year, month] = value.split('-').map(Number)
  return { year, month }
}

function formatYearMonth(value: string) {
  return value.replace('-', '.')
}

export function periodLabel(start: string, end: string | null) {
  return `${formatYearMonth(start)} – ${end ? formatYearMonth(end) : '至今'}`
}

/** 计算时长（按自然月），「至今」以访问当天为终点，因此无需手工维护。 */
export function durationLabel(start: string, end: string | null, now = new Date()) {
  const from = parseYearMonth(start)
  const to = end ? parseYearMonth(end) : { year: now.getFullYear(), month: now.getMonth() + 1 }
  const months = Math.max(0, (to.year - from.year) * 12 + (to.month - from.month))
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (years === 0) return `${rest} 个月`
  return rest === 0 ? `${years} 年` : `${years} 年 ${rest} 个月`
}

/** 用于首屏「N 年前端经验」 */
export function yearsSince(start: string, now = new Date()) {
  return Math.max(0, now.getFullYear() - parseYearMonth(start).year)
}