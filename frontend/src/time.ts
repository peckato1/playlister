export const DAY_FORMAT = 'YYYY-MM-DD'

/** Minutes after midnight of "16:30", "1630", "16.30" or "16"; null if invalid */
export function parseTime(text: string): number | null {
  const m = text.trim().match(/^(\d{1,2})(?:[:.]?(\d{2}))?$/)
  if (!m) return null
  const hours = Number(m[1])
  const minutes = m[2] === undefined ? 0 : Number(m[2])
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null
}

export function formatTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}
