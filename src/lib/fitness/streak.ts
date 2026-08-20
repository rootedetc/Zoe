import { isSameDay, subDays } from 'date-fns'

export function calculateWorkoutStreak(workoutDates: string[]): number {
  if (workoutDates.length === 0) return 0

  const uniqueDates = [...new Set(workoutDates)].sort().reverse()
  let streak = 0
  let expected = new Date()
  expected.setHours(0, 0, 0, 0)

  for (const dateStr of uniqueDates) {
    const entryDate = new Date(`${dateStr}T00:00:00`)
    if (isSameDay(entryDate, expected)) {
      streak++
      expected = subDays(expected, 1)
    } else if (entryDate < expected) {
      break
    }
  }

  return streak
}

export function getMotivationMessage(streak: number, weeklyCount: number): string {
  if (streak >= 30) return 'Incredible consistency — you are unstoppable!'
  if (streak >= 14) return 'Two weeks strong. Keep the momentum going!'
  if (streak >= 7) return 'One week streak! You are building a real habit.'
  if (streak >= 3) return 'Nice streak — keep showing up!'
  if (weeklyCount >= 3) return 'Solid week so far. One more session could set a new streak.'
  if (weeklyCount > 0) return 'Good start this week. Plan your next session to stay on track.'
  return 'Log a workout or plan one to get started.'
}
