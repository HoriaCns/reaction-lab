import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;

app.innerHTML = `
  <h1>Reaction Lab</h1>
  <div id="box" class="box">Click to start</div>
  <p id="stats">No results yet.</p>
`

const box = document.querySelector<HTMLDivElement>('#box')!;
const stats = document.querySelector<HTMLParagraphElement>('#stats')!;

type State = 'idle' | 'waiting' | 'go'
type Result = {
  ms: number
  date: string
}

let state: State = 'idle'
let timerId: number | undefined
let goTime = 0
const STORAGE_KEY = 'reaction-lab-results-v2'
const results: Result[] = loadResults()
if (results.length > 0) showStats()

box.addEventListener('click', () => {
  switch (state) {
    case 'idle':
      state = 'waiting'
      box.textContent = 'Wait for green...'
      box.className = 'box waiting'
      // turn green after a randon 1.5-4 seconds
      timerId = setTimeout(() => {
        state = 'go'
        box.textContent = 'GO!'
        box.className = 'box go'
        goTime = performance.now()
      }, 1500 + Math.random() * 2500)
      break

    case 'waiting': {
      // clicked too early
      clearTimeout(timerId)
      state = 'idle'
      box.textContent = 'Too soon! Click to try again.'
      box.className = 'box'
    }
      break

    case 'go': {
      // clicked after green
      const reactionMs = Math.round(performance.now() - goTime)
      state = 'idle'
      box.textContent = `${reactionMs} ms. Click to play again.`
      results.push({ms: reactionMs, date: today() })
      saveResults()
      showStats()
      box.className = 'box'
      break
    }

  }
})

function showStats() {
  const times = results.map(r => r.ms)
  const best = Math.min(...times)
  const average = Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length)
  const playedToday = results.filter((r) => r.date === today()).length
  const streak = currentStreak()
  stats.textContent = `Rounds: ${times.length}, Today: ${playedToday}, Best: ${best} ms, Average: ${average} ms, Streak: ${streak}`

}

function loadResults(): Result[] {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved ? JSON.parse(saved) : []
}

function saveResults() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(results))
}

function dateKey(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

function today(): string {
  return dateKey(new Date())
}

function currentStreak(): number {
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