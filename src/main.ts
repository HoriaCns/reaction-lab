import type { Mode, Result } from './types.ts'
import { today } from './dates.ts'
import { loadResults, saveResults } from './storage.ts'
import { summary } from './stats.ts'
import { GoNoGo, SIGNALS_PER_GAME, type GoNoGoResult } from './gonogo.ts'
import { Series, ROUNDS_PER_SERIES, PENALTY_MS, type SeriesResult } from './series.ts'
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;

app.innerHTML = `
  <h1>Reaction Lab</h1>

  <div id="modes">
  <button data-mode="classic" class="active">Classic</button>
  <button data-mode="gonogo">Go / No-Go</button>
  <button data-mode="series">Series of 5</button>
  <button data-mode="target" disabled>Moving target</button>
  </div>

  <p id="bar"></p>

  <div id="play">
    <ol id="rounds" hidden></ol>
    <div id="box" class="box">Click to start</div>
  </div>

  <p id="stats">No results yet.</p>
`

const box = document.querySelector<HTMLDivElement>('#box')!;
const stats = document.querySelector<HTMLParagraphElement>('#stats')!;
const bar = document.querySelector<HTMLParagraphElement>('#bar')!;
const play = document.querySelector<HTMLDivElement>('#play')!
const rounds = document.querySelector<HTMLOListElement>('#rounds')!
const modeButtons = document.querySelectorAll<HTMLButtonElement>('#modes button')



type State = 'idle' | 'waiting' | 'go'

let state: State = 'idle'
let timerId: number | undefined
let goTime = 0
let mode: Mode = 'classic'
let gonogo: GoNoGo | null = null
let series: Series | null = null

const results: Result[] = loadResults()
showStats()

box.addEventListener('click', () => {
  if (mode === 'series') {
    if (series) {
      series.click()
    } else {
      rounds.replaceChildren() // empty the list from the last set
      bar.textContent = `0 / ${ROUNDS_PER_SERIES}`
      series = new Series(box, showRound, finishSeries)
      series.start()
    }
    return
  }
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

function addToList(text: string, summary = false) {
  const item = document.createElement('li')
  item.textContent = text
  if (summary) item.className = 'summary'
  rounds.append(item)
}

function showRound(round: number, ms: number, penalised: boolean) {
  addToList(penalised ? `${ms} ms (+${PENALTY_MS})` : `${ms} ms`)
  bar.textContent = `${round} / ${ROUNDS_PER_SERIES}`
}

function finishSeries(result: SeriesResult) {
  series = null
  addToList(`Average ${result.average} ms`, true)
  addToList(`Best ${result.best} ms`, true)
  results.push({ ms: result.average, best: result.best, date: today(), mode: 'series' })
  saveResults(results)
  showStats()
}

modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (state !== 'idle' || gonogo || series) return // no switching mid-round
    mode = button.dataset.mode as Mode
    bar.textContent = ''
    rounds.replaceChildren()
    rounds.hidden = mode !== 'series'
    play.classList.toggle('with-list', mode === 'series')
    modeButtons.forEach((b) => b.classList.toggle('active', b === button))
    showStats()
  })
})
