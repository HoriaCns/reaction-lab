export type Mode = 'classic' | 'gonogo' | 'series' | 'target'

export type Result = {
  ms: number
  date: string // 'YYYY-MM-DD'
  mode: Mode
  score?: number 
  best?: number
}