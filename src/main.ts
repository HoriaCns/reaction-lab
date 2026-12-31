import type { Mode, Result } from './types.ts'
import { today } from './dates.ts'
import { loadResults, saveResults } from './storage.ts'
import { summary } from './stats.ts'
import { GoNoGo, SIGNALS_PER_GAME, type GoNoGoResult } from './gonogo.ts'
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;

app.innerHTML = `
  <h1>Reaction Lab</h1>

  <div id="modes">
  <button data-mode="classic" class="active">Classic</button>
  <button data-mode="gonogo">Go / No-Go</button>
  <button data-mode="series" disabled>Series of 5</button>
  <button data-mode="target" disabled>Moving target</button>
  </div>

  <p id="bar"></p>
  <div id="box" class="box">Click to start</div>
  <p id="stats">No results yet.</p>
`

const box = document.querySelector<HTMLDivElement>('#box')!;
const stats = document.querySelector<HTMLParagraphElement>('#stats')!;
const bar = document.querySelector<HTMLParagraphElement>('#bar')!;
const modeButtons = document.querySelectorAll<HTMLButtonElement>('#modes button')



type State = 'idle' | 'waiting' | 'go'

let state: State = 'idle'
let timerId: number | undefined
let goTime = 0
let mode: Mode = 'classic'
let gonogo: GoNoGo | null = null

const results: Result[] = loadResults()
showStats()

box.addEventListener('click', () => {
  if (mode === 'gonogo') {
    if (gonogo) {
      gonogo.click()
    } else {
      gonogo = new GoNoGo(box, showProgress, finishGoNoGo)
      gonogo.start()
    }
    return
  }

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
      results.push({ms: reactionMs, date: today(), mode })
      saveResults(results)
      showStats()
      box.className = 'box'
      break
    }

  }
})

function showStats() {
  stats.textContent = summary(results, mode)
}

function showProgress(score: number, shown: number) {
  bar.textContent = `Score ${score} · ${shown} / ${SIGNALS_PER_GAME}`
}

function finishGoNoGo(result: GoNoGoResult) {
  gonogo = null
  bar.textContent = `Final score ${result.score} · Average ${result.averageMs} ms`
  results.push({ ms: result.averageMs, date: today(), mode: 'gonogo', score: result.score })
  saveResults(results)
  showStats()
}

modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (state !== 'idle' || gonogo) return // no switching mid-round
    mode = button.dataset.mode as Mode
    bar.textContent = ''
    modeButtons.forEach((b) => b.classList.toggle('active', b === button))
    showStats()
  })
})
