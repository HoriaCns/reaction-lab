# Reaction Lab: learning log

A record of building **Reaction Lab**, a small browser game for reaction time, focus and daily practice, as a first project in TypeScript and JavaScript.

The project was built step by step: Claude explained each step, and I typed the code. Each step below covers what we built, the code, the concepts it introduced, and any problems along the way.

Session date: 20 December 2026.

## Contents

- [Running the project](#running-the-project)
- [The starting point](#the-starting-point)
- [Step 1: Run the project and see it update](#step-1-run-the-project-and-see-it-update)
- [Step 2: Replace the demo with a game box](#step-2-replace-the-demo-with-a-game-box)
- [Step 3: Track the game state](#step-3-track-the-game-state)
- [Step 4: Measure the reaction time](#step-4-measure-the-reaction-time)
- [Step 5: Keep every result and show stats](#step-5-keep-every-result-and-show-stats)
- [Step 6: Save results so they survive a refresh](#step-6-save-results-so-they-survive-a-refresh)
- [Step 7: Save the date with each result](#step-7-save-the-date-with-each-result)
- [Step 8: Count the streak](#step-8-count-the-streak)
- [Step 9: Split into modules](#step-9-split-into-modules)
- [Step 10: Mode picker and per-mode results](#step-10-mode-picker-and-per-mode-results)
- [Step 11: Go / No-Go (in progress)](#step-11-go--no-go-in-progress)
- [What's next](#whats-next)
- [Debugging lessons](#debugging-lessons)
- [Concept index](#concept-index)

---

## Running the project

```bash
npm install      # download dependencies into node_modules/
npm run dev      # start the dev server, then open http://localhost:5173
npx tsc --noEmit # type-check every file (prints nothing when there are no errors)
npm run build    # type-check, then build production files into dist/
```

Keep `npm run dev` running in one terminal and use a second terminal for everything else.

---

## The starting point

The first commit was the unchanged **Vite + TypeScript starter template**: a page with a button that counts clicks.

When the page loads:

1. The browser loads `index.html`, which only contains `<div id="app">` and a `<script>` tag pointing to `src/main.ts`.
2. Browsers can't run TypeScript. Vite converts it to JavaScript as the browser asks for it.
3. `main.ts` fills `#app` with HTML and passes the button to `setupCounter`.
4. `counter.ts` makes the button count clicks.

| File | Job |
|---|---|
| `package.json` | Project manifest: dependencies and `npm run` commands (like `pom.xml` in Spring) |
| `package-lock.json` | Records the exact installed versions. Never edit it by hand. |
| `tsconfig.json` | TypeScript settings |
| `index.html` | The page the browser loads first |
| `src/` | The code and styles |
| `public/` | Files served as they are |

The template's `counter.ts` already showed a lot of the language:

```ts
export function setupCounter(element: HTMLButtonElement) {
  let counter = 0
  const setCounter = (count: number) => {
    counter = count
    element.innerHTML = `Count is ${counter}`
  }
  element.addEventListener('click', () => setCounter(counter + 1))
  setCounter(0)
}
```

- `export` / `import`: each file is a module.
- `element: HTMLButtonElement` is a **type annotation**. Types are removed before the code runs.
- `let` can be reassigned and `const` can't. Don't use `var`.
- `(count: number) => { … }` is an **arrow function**.
- `` `Count is ${counter}` `` is a **template string**. `${…}` only works inside backticks.
- `addEventListener('click', …)`: browser code responds to events instead of running a main loop.
- **Closure:** `counter` keeps existing after `setupCounter` finishes, because the click handler still uses it.
- `document.querySelector<HTMLDivElement>('#app')!`: `<HTMLDivElement>` is a generic (like Java's `List<String>`), and the `!` promises "this isn't null".
- `import heroImg from './assets/hero.png'` is a Vite feature: importing an image gives you its URL.

Project setting to know about: `erasableSyntaxOnly` in `tsconfig.json` forbids `enum`, `namespace` and constructor parameter properties. Use union types instead: `type State = 'idle' | 'go'`.

---

## Step 1: Run the project and see it update

**Goal:** get the project running and see what happens when code changes.

1. `npm install`, then `npm run dev`, then open http://localhost:5173.
2. Change the counter text in `counter.ts` and save. The page updates straight away (**HMR**, hot module replacement).
3. Deliberate mistake: `setCounter('zero')` instead of `setCounter(0)`.

**What happened:** VS Code showed *"Argument of type 'string' is not assignable to parameter of type 'number'"*, **but the page still ran**. The button showed `zero1`, then `zero11`.

**Lessons:**

- In JavaScript, `+` adds numbers *and* joins text. If either side is text, the other side is turned into text: `'zero' + 1` → `'zero1'`. JavaScript doesn't crash; it quietly does the wrong thing.
- **TypeScript checks your code but doesn't run it.** Vite only removes the types and never checks them, so code with type errors still runs in the browser. Only the editor squiggles and `npm run build` / `npx tsc` catch them. In Java, the code wouldn't compile at all.
- **Rule: treat every red squiggle as a real error.**
- **Type inference:** `let counter = 0` has no type written, but TypeScript works out that it's a `number`.

---

## Step 2: Replace the demo with a game box

**Goal:** a big box that says "Click to start" and turns red when clicked.

Deleted: `src/counter.ts`, `src/assets/`, `public/icons.svg`.

`src/main.ts`:

```ts
import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <h1>Reaction Lab</h1>
  <div id="box" class="box">Click to start</div>
`

const box = document.querySelector<HTMLDivElement>('#box')!

box.addEventListener('click', () => {
  box.textContent = 'Wait for green...'
  box.classList.add('waiting')
})
```

`src/style.css` (replaced the template's styles):

```css
:root {
  font-family: system-ui, sans-serif;
  color-scheme: light dark;
}

body {
  margin: 0;
}

#app {
  max-width: 600px;
  margin: 0 auto;
  padding: 2rem;
  text-align: center;
}

.box {
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: #2b6cb0;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
  user-select: none;
}

.box.waiting {
  background: #c53030;
}
```

**Concepts:**

- `import './style.css'` is a Vite feature that adds the styles to the page.
- **`innerHTML` vs `textContent`:** `innerHTML` reads the string as HTML and builds elements; `textContent` only sets plain text. Use `textContent` for messages. Never put text a user typed into `innerHTML` (that's how XSS attacks happen).
- Look up `#box` **after** the `innerHTML` line, because it doesn't exist until then.
- **JavaScript handles behaviour and CSS handles appearance.** JavaScript adds a class (`classList.add`), and CSS decides what that class looks like.

**Problem hit:** I left out `class="box"` on the box's `<div>`, so it had no styling. Compare your code with the example line by line.

---

## Step 3: Track the game state

**Goal:** know whether a click means "start", "too early" or "reacted".

**My idea:** a state variable that records what stage the game is in.

```ts
type State = 'idle' | 'waiting' | 'go'

let state: State = 'idle'
let timerId: number | undefined

box.addEventListener('click', () => {
  switch (state) {
    case 'idle':
      state = 'waiting'
      box.textContent = 'Wait for green...'
      box.className = 'box waiting'
      // turn green after a random 1.5–4 seconds
      timerId = setTimeout(() => {
        state = 'go'
        box.textContent = 'GO!'
        box.className = 'box go'
      }, 1500 + Math.random() * 2500)
      break

    case 'waiting':
      // clicked too early
      clearTimeout(timerId)
      state = 'idle'
      box.textContent = 'Too soon! Click to try again.'
      box.className = 'box'
      break

    case 'go':
      // clicked after green
      state = 'idle'
      box.textContent = 'Nice! Click to play again.'
      box.className = 'box'
      break
  }
})
```

```css
.box.go {
  background: #2f855a;
}
```

**Concepts:**

- **Union type:** `'idle' | 'waiting' | 'go'` allows only those three strings. It's the replacement for `enum`.
- `let state: State`: without the annotation, TypeScript would infer plain `string`.
- `switch` works like in Java. A missing `break` makes the code carry on into the next case, which `noFallthroughCasesInSwitch` catches.
- **`setTimeout` doesn't pause anything.** It schedules a function to run later and returns straight away. This "run it later" style is central to JavaScript.
- `clearTimeout(timerId)` cancels a scheduled timer. Without it, the box would still turn green after "Too soon!".
- `number | undefined`: `undefined` means "no value yet".
- `Math.random()` returns a number from 0 up to (but not including) 1.
- `className = '…'` replaces every class at once.

---

## Step 4: Measure the reaction time

**My idea:** record the difference between two moments. Refinement: measure from **when the box turned green**, not from when the round started, and store the moment rather than the difference.

```ts
let goTime = 0
```

Inside the `setTimeout` arrow function:

```ts
        goTime = performance.now()
```

```ts
    case 'go': {
      // clicked after green
      const reactionMs = Math.round(performance.now() - goTime)
      state = 'idle'
      box.textContent = `${reactionMs} ms. Click to play again.`
      box.className = 'box'
      break
    }
```

**Concepts:**

- `performance.now()` returns the milliseconds since the page loaded, with fractions, and is designed for measuring durations. `Date.now()` follows the system clock, which can be adjusted at any moment.
- **Braces around a `case`** give it its own scope. All cases share one scope otherwise. Use them whenever a case declares `const` or `let`.
- `goTime` is declared outside the handler because it has to survive between calls.

**Problem hit:** *"'reactionMs' is declared but its value is never read."* The line had three mistakes:

```ts
box.textContent = '${reactionsMs} ms. Click to play again.'   // wrong
box.textContent = `${reactionMs} ms. Click to play again.`    // right
```

1. Single quotes instead of backticks, so `${…}` was shown word for word.
2. A typo (`reactionsMs`), which TypeScript couldn't catch inside a plain string.
3. Missing braces around the `case`.

The "never read" warning (`noUnusedLocals`) usually means the code doesn't do what you think.

---

## Step 5: Keep every result and show stats

**My idea:** store the results in an array.

```ts
// in the innerHTML template, under the box:
//   <p id="stats">No results yet.</p>

const stats = document.querySelector<HTMLParagraphElement>('#stats')!
const results: number[] = []

// in case 'go':
      results.push(reactionMs)
      showStats()

function showStats() {
  const best = Math.min(...results)
  const total = results.reduce((sum, ms) => sum + ms, 0)
  const average = Math.round(total / results.length)
  stats.textContent = `Rounds: ${results.length}, Best: ${best} ms, Average: ${average} ms`
}
```

**Concepts:**

- `number[]` is an array of numbers (like `List<Integer>`).
- **A `const` array can still change.** `const` means the variable always points to the same array (like Java's `final`).
- `push` adds an item to the end.
- **Spread** `...results` unpacks an array into separate arguments: `Math.min(...[274, 251])` → `Math.min(274, 251)`.
- `reduce` builds one value from the array: `sum` is the running total, and `0` is its starting value.
- **Hoisting:** `function` declarations can be used before the line that defines them. Arrow functions in a `const` can't.
- With an empty array, `Math.min()` returns `Infinity` and the average divides by zero. That's why `showStats` only runs after a push.
- Line breaks inside backticks become part of the string. HTML collapses them, but a single-line string is simpler.

---

## Step 6: Save results so they survive a refresh

**Question:** is browser storage a cache? **No.** The browser cache holds copies of downloaded files, and the browser can delete them at any time. Browser storage is data that *your code* saves on purpose.

| Storage | Good for |
|---|---|
| `localStorage` | Small amounts of text per website. Survives refreshes and restarts. |
| `sessionStorage` | Same idea, but cleared when the tab closes |
| `IndexedDB` | A real database in the browser |
| Cookies | Small values sent to the server with every request (logins) |

```ts
const STORAGE_KEY = 'reaction-lab-results'
const results: number[] = loadResults()
if (results.length > 0) showStats()

// in case 'go', after the push:
      saveResults()

function loadResults(): number[] {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved ? JSON.parse(saved) : []
}

function saveResults() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(results))
}
```

**Concepts:**

- `localStorage` is like a `Map<String, String>` that the browser keeps on disk, one per website.
- `JSON.stringify` turns `[274, 251]` into the text `"[274,251]"`, and `JSON.parse` turns it back.
- `getItem` returns `string | null`: on the first visit it's `null`.
- **Ternary** `a ? b : c` works like Java's. `null` and `''` are **falsy**, so they count as false in a condition.
- `: number[]` after a function's brackets is its **return type**.
- **Type-safety gap:** `JSON.parse` returns `any`, which switches checking off. TypeScript trusts that the stored data has the right shape.
- **Order matters:** a `const` can't be used before the line that creates it.
- To inspect the saved data: **DevTools (F12) → Application → Local Storage** (in Firefox: **Storage**).

**Problem hit:** the data disappeared after every refresh. The cause was **unsaved changes**: the code was in the editor but not on disk, and Vite runs what's on disk. Look for the ● on the editor tab, or turn on **File → Auto Save**.

---

## Step 7: Save the date with each result

**My idea:** save the date with each result, so streaks are possible.

`types.ts` (created in Step 9; at this point it was in `main.ts`):

```ts
type Result = {
  ms: number
  date: string // 'YYYY-MM-DD'
}
```

```ts
const STORAGE_KEY = 'reaction-lab-results-v2'
const results: Result[] = loadResults()

// in case 'go':
      results.push({ ms: reactionMs, date: today() })

function showStats() {
  const times = results.map((r) => r.ms)
  const best = Math.min(...times)
  const average = Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length)
  const playedToday = results.filter((r) => r.date === today()).length
  stats.textContent = `Rounds: ${times.length}, Today: ${playedToday}, Best: ${best} ms, Average: ${average} ms`
}

function today(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
```

**Concepts:**

- **Object types:** `{ ms: number; date: string }` is like a small class with only fields, and needs no `new`.
- **Let the compiler guide a refactor:** change a type first, then fix every red squiggle.
- **Why the `-v2` key:** the old data was plain numbers. Read as `Result[]`, `r.ms` would be `undefined` and the stats would show `NaN`. TypeScript can't catch that, because `JSON.parse` returns `any`. A new key ignores the old data.
- `map` turns each item into something else, and `filter` keeps the items that match.
- **Always use `===`** (and `!==`). `==` converts types first, so `1 == '1'` is `true`.
- **`getMonth()` counts from 0**: January is 0. That's why there's a `+ 1`.
- `padStart(2, '0')`: `'5'` → `'05'`. A fixed `YYYY-MM-DD` format sorts correctly as text.
- **Don't use `toISOString()` for local dates.** It's in UTC, so in British Summer Time a round played just after midnight would be saved as the previous day.

---

## Step 8: Count the streak

**My idea:** count backwards day by day (the 20th, 19th, 18th, 17th) until a day with no results.

**Design decision:** if you haven't played *yet* today, the streak is still alive, so start counting from yesterday.

```ts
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
```

**Concepts:**

- **Refactoring:** pull repeated logic out into a function (`dateKey`) instead of copying it.
- `Set` is a collection with no duplicates (like `HashSet`), with a fast `has()`.
- `setDate(getDate() - 1)` moves back one day and handles month and year boundaries.
- `const day` but it changes: the variable keeps pointing to the same object, while the object itself changes.
- `!` before a value means "not". After a value (`querySelector(...)!`) it means "not null".

**Testing with fake data** (paste into **DevTools → Console**, then refresh):

```js
localStorage.setItem('reaction-lab-results-v2', JSON.stringify([
  { ms: 300, date: '2026-12-15' },
  { ms: 280, date: '2026-12-17' },
  { ms: 290, date: '2026-12-18' },
  { ms: 270, date: '2026-12-19' },
]))
```

Expected on 20 December: a streak of 3 before playing (17th–19th; the missing 16th breaks the run), and 4 after playing one round.

---

## Step 9: Split into modules

**My idea:** separate files for each job. Refinement: one **file** per job, not a folder per job. A folder is worth it once a job has several files.

| File | Job | Uses the page? |
|---|---|---|
| `types.ts` | The `Result` shape | no |
| `dates.ts` | `dateKey`, `today` | no |
| `storage.ts` | Load and save | no (only `localStorage`) |
| `stats.ts` | Best, average, today's count, streak | no |
| `main.ts` | Builds the page, handles clicks | yes |

`storage.ts`:

```ts
import type { Result } from './types.ts'

const STORAGE_KEY = 'reaction-lab-results-v2'

export function loadResults(): Result[] {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved ? JSON.parse(saved) : []
}

export function saveResults(results: Result[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(results))
}
```

`stats.ts` has `summary(results)`, which **returns** the text instead of setting it on the page, and `currentStreak(results)`.

`main.ts`:

```ts
import type { Result } from './types.ts'
import { today } from './dates.ts'
import { loadResults, saveResults } from './storage.ts'
import { summary } from './stats.ts'

function showStats() {
  stats.textContent = summary(results)
}
```

**Concepts:**

- **Each file has its own scope.** Nothing can be seen from outside without `export`, and nothing can be used without `import`. `STORAGE_KEY` isn't exported, so it's private.
- **Pass data in as parameters:** `saveResults(results)`. The function's signature shows exactly what it works on.
- **`import type`** is for imports that are only types. `verbatimModuleSyntax` requires it.
- The `.ts` at the end of import paths is allowed by `allowImportingTsExtensions`.
- **Pure functions** (same input, same output, no side effects) are the easiest code to test.

**Problem hit: a completely white page.** Five type errors, from two mistakes plus a leftover:

1. `dates.ts` had no `export` keywords. The browser connects every `import` to its `export` *before running any code*, so one missing export stops the whole program before line 1 runs.
2. `Result` was both imported and defined in `main.ts`, and two things can't share a name.
3. `storage.ts` used `'./types'` while every other file used `'./types.ts'` (not an error, just inconsistent).

How to find errors like this: **F12 → Console** for runtime errors, and `npx tsc --noEmit` for type errors in every file, including ones you don't have open.

---

## Step 10: Mode picker and per-mode results

Chosen modes: **Go / No-Go**, **Series of 5** and **Moving target**, on top of **Classic**.

Stats are per mode (250 ms in Moving target isn't comparable with Classic), but the **streak counts every mode**: the habit is "you practised today".

`types.ts`:

```ts
export type Mode = 'classic' | 'gonogo' | 'series' | 'target'

export type Result = {
  ms: number
  date: string // 'YYYY-MM-DD'
  mode: Mode
}
```

`storage.ts`, upgrading old results as they load (a **data migration**):

```ts
export function loadResults(): Result[] {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (!saved) return []

  // results saved before modes existed have no mode: they were all Classic
  const parsed: { ms: number; date: string; mode?: Mode }[] = JSON.parse(saved)
  return parsed.map((r) => ({ ...r, mode: r.mode ?? 'classic' }))
}
```

`stats.ts`:

```ts
export function summary(results: Result[], mode: Mode): string {
  const streak = currentStreak(results)
  const times = results.filter((r) => r.mode === mode).map((r) => r.ms)
  if (times.length === 0) return `No results in this mode yet. Streak: ${streak} days`

  const best = Math.min(...times)
  const average = Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length)
  const playedToday = results.filter((r) => r.date === today()).length
  return `Rounds: ${times.length}, Today: ${playedToday}, Best: ${best} ms, Average: ${average} ms, Streak: ${streak} days`
}
```

`main.ts`, the picker:

```html
<div id="modes">
  <button data-mode="classic" class="active">Classic</button>
  <button data-mode="gonogo" disabled>Go / No-Go</button>
  <button data-mode="series" disabled>Series of 5</button>
  <button data-mode="target" disabled>Moving target</button>
</div>
```

```ts
let mode: Mode = 'classic'

const modeButtons = document.querySelectorAll<HTMLButtonElement>('#modes button')

modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (state !== 'idle') return // no switching mid-round
    mode = button.dataset.mode as Mode
    modeButtons.forEach((b) => b.classList.toggle('active', b === button))
    showStats()
  })
})

// in case 'go':
      results.push({ ms: reactionMs, date: today(), mode })
```

`style.css`:

```css
#modes {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

#modes button {
  padding: 0.5rem 1rem;
  border: 1px solid #888;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

#modes button.active {
  background: #2b6cb0;
  border-color: #2b6cb0;
  color: white;
}

#modes button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
```

**Concepts:**

- `mode?: Mode`: an **optional field** that may be missing.
- `{ ...r, mode: … }`: object spread copies every field, then later fields replace copied ones.
- `??` (**nullish coalescing**): use the left side unless it's `null` or `undefined`.
- **Data migration:** upgrade old stored data instead of throwing it away.
- `{ mode }` is shorthand for `{ mode: mode }`.
- **Early `return`** exits a function straight away.
- `querySelectorAll` returns every match; `forEach` runs a function for each one.
- `data-*` attributes are read through `element.dataset`.
- `as Mode` is a **type assertion**, a promise TypeScript can't check (like `!`).
- `classList.toggle(name, condition)` adds the class when the condition is `true` and removes it when it's `false`.

**Review notes:**

- Call `showStats()` instead of repeating its line.
- Code that uses `state` and `mode` sat *above* their declarations. It works only because it runs later, on a click. Running straight away, it would crash with *"Cannot access 'state' before initialization"*. Declare variables before the code that uses them.

---

## Step 11: Go / No-Go (in progress)

### Rules

My design: each colour shows for a fixed time; the order is random and repeats are possible; holding back on orange scores a point; clicking orange loses one; the score can go negative.

| Rule | Value |
|---|---|
| How long each colour shows | 2 s (mine) |
| Order | Random, repeats allowed (mine) |
| Orange and you hold back until the timer ends | +1 (mine) |
| Orange and you click | −1; the score can go negative (mine) |
| Green and you click | +1, and the reaction time is recorded |
| Green and the timer ends without a click | −1 (missed) |
| Signals per game | 20 |
| Blank gap between signals | 0.5 s, so two greens in a row look like two signals |
| Chance of green | 70%, so clicking becomes automatic and holding back on orange is hard |

### 11a. `types.ts`

Add to `Result`:

```ts
  score?: number // only Go / No-Go
```

### 11b. `src/gonogo.ts`

```ts
type Signal = 'go' | 'nogo'

const SIGNALS_PER_GAME = 20
const SIGNAL_MS = 2000
const GAP_MS = 500
const GO_CHANCE = 0.7

export type GoNoGoResult = { score: number; averageMs: number }

export class GoNoGo {
  private box: HTMLDivElement
  private onFinish: (result: GoNoGoResult) => void
  private signal: Signal | null = null // null = blank gap, nothing showing
  private shown = 0
  private score = 0
  private shownAt = 0
  private timerId: number | undefined
  private goTimes: number[] = []

  constructor(box: HTMLDivElement, onFinish: (result: GoNoGoResult) => void) {
    this.box = box
    this.onFinish = onFinish
  }

  start() {
    this.nextSignal()
  }

  click() {
    if (this.signal === null) return // clicks during the gap are ignored
    clearTimeout(this.timerId)

    if (this.signal === 'go') {
      this.score++
      this.goTimes.push(performance.now() - this.shownAt)
    } else {
      this.score--
    }
    this.nextSignal()
  }

  private timeUp() {
    // nobody clicked: right on orange, a miss on green
    if (this.signal === 'nogo') this.score++
    else this.score--
    this.nextSignal()
  }

  private nextSignal() {
    this.signal = null
    if (this.shown === SIGNALS_PER_GAME) {
      this.finish()
      return
    }

    this.box.className = 'box'
    this.box.textContent = `Score: ${this.score}`

    this.timerId = setTimeout(() => {
      this.signal = Math.random() < GO_CHANCE ? 'go' : 'nogo'
      this.shown++
      this.box.className = this.signal === 'go' ? 'box go' : 'box nogo'
      this.box.textContent = this.signal === 'go' ? 'Click!' : "Don't click!"
      this.shownAt = performance.now()
      this.timerId = setTimeout(() => this.timeUp(), SIGNAL_MS)
    }, GAP_MS)
  }

  private finish() {
    const total = this.goTimes.reduce((sum, ms) => sum + ms, 0)
    const averageMs = this.goTimes.length > 0 ? Math.round(total / this.goTimes.length) : 0
    this.box.className = 'box'
    this.box.textContent = `Final score: ${this.score}. Click to play again.`
    this.onFinish({ score: this.score, averageMs })
  }
}
```

### 11c. `main.ts`

```ts
import { GoNoGo, type GoNoGoResult } from './gonogo.ts'

let goNoGo: GoNoGo | null = null

// at the very top of the box's click handler, before switch (state):
  if (mode === 'gonogo') {
    if (goNoGo) {
      goNoGo.click()
    } else {
      goNoGo = new GoNoGo(box, finishGoNoGo)
      goNoGo.start()
    }
    return
  }

// at the bottom:
function finishGoNoGo(result: GoNoGoResult) {
  goNoGo = null
  results.push({ ms: result.averageMs, date: today(), mode: 'gonogo', score: result.score })
  saveResults(results)
  showStats()
}
```

In the mode-button handler: `if (state !== 'idle' || goNoGo) return`. Remove `disabled` from the Go / No-Go button.

### 11d. `stats.ts`

```ts
export function summary(results: Result[], mode: Mode): string {
  const streak = currentStreak(results)
  const modeResults = results.filter((r) => r.mode === mode)
  if (modeResults.length === 0) return `No results in this mode yet. Streak: ${streak} days`

  if (mode === 'gonogo') {
    const scores = modeResults.map((r) => r.score ?? 0)
    const last = scores[scores.length - 1]
    return `Games: ${scores.length}, Best score: ${Math.max(...scores)}, Last: ${last}, Streak: ${streak} days`
  }

  const times = modeResults.map((r) => r.ms)
  const best = Math.min(...times)
  const average = Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length)
  const playedToday = results.filter((r) => r.date === today()).length
  return `Rounds: ${times.length}, Today: ${playedToday}, Best: ${best} ms, Average: ${average} ms, Streak: ${streak} days`
}
```

### 11e. `style.css`

```css
.box.nogo {
  background: #dd6b20;
}
```

### Concepts

- **Classes** work much like Java's: `private` fields, a `constructor`, methods.
- **The `this` trap:** passing a method as a callback (`setTimeout(this.timeUp, …)`) loses `this`. An arrow function (`() => this.timeUp()`) keeps it.
- **No `constructor(private box: …)` shortcut:** `erasableSyntaxOnly` forbids it, so assign fields by hand.
- **Callbacks:** `(result: GoNoGoResult) => void` is a function type. The game calls `onFinish` when it's done and never needs to know about storage.
- **Two timers in a chain:** the gap timer shows the signal, then starts the signal timer.
- `import { GoNoGo, type GoNoGoResult }` mixes a value and a type in one import.
- `arr[arr.length - 1]` is the last item.
- **Text as well as colour:** green vs orange is hard to tell apart for many colour-blind players.

### To check

1. Play a whole game (about 50 seconds).
2. Test each rule on purpose: click an orange (−1), let a green pass (−1), let an orange pass (+1).
3. Switching modes mid-game should be blocked.
4. `npx tsc --noEmit` prints nothing.
5. Adjust the timing and the green chance until it feels right.

---

## What's next

- **Step 12: Series of 5.** Five rounds back to back, then the average for the set.
- **Step 13: Moving target.** A small target at a random position.
- **Automated tests (postponed).** Use Vitest for the pure functions in `stats.ts` and `dates.ts` (for example, `currentStreak` with a gap in the dates), instead of pasting fake data into the console.

---

## Debugging lessons

| Symptom | Cause | How to find it |
|---|---|---|
| Page runs but behaves strangely (`zero11`) | A type error that Vite doesn't check | Red squiggles; `npx tsc --noEmit` |
| `${name}` shows on the page word for word | Quotes instead of backticks | "Declared but never read" warning |
| Data gone after refresh | The file wasn't saved | ● on the editor tab; turn on Auto Save |
| Completely white page | A broken import/export stops everything | F12 → Console; `npx tsc --noEmit` |
| "Cannot access 'x' before initialization" | A `const`/`let` used before its line runs | Declare variables before the code that uses them |
| `NaN` or `Infinity` in stats | Maths on an empty array, or data in an old shape | Guard against empty arrays; migrate or version stored data |

---

## Concept index

| Concept | Step |
|---|---|
| Type annotations, inference | Template, 1 |
| `let` / `const`, arrow functions, template strings | Template |
| Events (`addEventListener`) | Template, 2 |
| Closures | Template |
| Generics, `!` non-null assertion | Template |
| `innerHTML` vs `textContent`, XSS | 2 |
| CSS classes for appearance | 2, 3 |
| Union types, `switch` | 3 |
| `setTimeout` / `clearTimeout` | 3 |
| `performance.now()`, block scope in `case` | 4 |
| Arrays, spread, `reduce`, hoisting | 5 |
| `localStorage`, JSON, ternary, falsy values, `any` | 6 |
| Object types, `map`, `filter`, `===`, `Date` | 7 |
| `Set`, `while`, refactoring | 8 |
| Modules, `export` / `import type`, pure functions | 9 |
| Optional fields, object spread, `??`, data migration | 10 |
| `dataset`, `as` type assertions, `classList.toggle` | 10 |
| Classes, `this`, callbacks, function types | 11 |
