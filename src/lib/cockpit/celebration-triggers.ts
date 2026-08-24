export interface CelebrationDetectionInput {
  currentStreakDays: number
  bestStreakDays: number
  todayCheckinDone: boolean
  todayDayOfWeek: number
  todayDate: string
  recentCheckinDates: string[]
}

export interface CelebrationDetectionResult {
  streakRecord: boolean
  firstCheckinOfWeek: boolean
}

function startOfIsoWeek(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00')
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d.toISOString().split('T')[0]
}

export function detectCelebrations(input: CelebrationDetectionInput): CelebrationDetectionResult {
  const streakRecord = input.currentStreakDays > 0 && input.currentStreakDays === input.bestStreakDays

  let firstCheckinOfWeek = false
  if (input.todayCheckinDone) {
    const weekStart = startOfIsoWeek(input.todayDate)
    const checkinsThisWeek = input.recentCheckinDates.filter(
      (d) => d >= weekStart && d <= input.todayDate,
    )
    firstCheckinOfWeek = checkinsThisWeek.length === 1 && checkinsThisWeek[0] === input.todayDate
  }

  return { streakRecord, firstCheckinOfWeek }
}
