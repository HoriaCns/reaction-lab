import type { Mode, Result } from './types.ts'

const STORAGE_KEY = 'reaction-lab-results-v2'

export function loadResults(): Result[] {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (!saved) return []

  const parsed: { ms: number; date: string; mode?: Mode }[] = JSON.parse(saved)
  return parsed.map((r) => ({ ...r, mode: r.mode ?? 'classic' }))
}

export function saveResults(results: Result[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(results))
}