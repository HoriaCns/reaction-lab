import type { Mode, Result } from './types.ts'
import {dateKey, today} from './dates.ts'

export function summary(results: Result[], mode: Mode): string {
  const streak = currentStreak(results)
  const modeResults = results.filter((r) => r.mode === mode)
  if (modeResults.length === 0) return `No results in this mode yet. Streak: ${streak} days`

  if (mode === 'gonogo') {
    const scores = modeResults.map((r) => r.score ?? 0)
    const last = scores[scores.length - 1]
    return `Games: ${scores.length}, Best score: ${Math.max(...scores)}, Last: ${last}, Streak: ${streak} days`
  }

  if (mode === 'series') {
    const averages = modeResults.map((r) => r.ms)
    const best = modeResults.map((r) => r.best ?? r.ms)
    return `Sets: ${modeResults.length}, Best round: ${Math.min(...best)} ms, Best average: ${Math.min(...averages)} ms, Streak: ${streak} days`
  }

  const times = modeResults.map((r) => r.ms)
  const best = Math.min(...times)
  const average = Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length)
  const playedToday = results.filter((r) => r.date === today()).length
  return `Rounds: ${times.length}, Today: ${playedToday}, Best: ${best} ms, Average: ${average} ms, Streak: ${streak} days`
}


export function currentStreak(results: Result[]): number {
  const played = new Set(results.map((r) => r.date))
  const day = new Date()

  // not played yet today? the streak can still continue from yesterday
  if (!played.has(dateKey(day))) {
    day.setDate(day.getDate() - 1)
  }

  let streak = 0
  while (played.has(dateKey(day))) {
    streak++
    day.setDate(day.getDate() - 1)
  }
  return streak
}