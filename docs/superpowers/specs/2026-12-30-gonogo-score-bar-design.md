# Go / No-Go: move the score into a bar above the box

**Goal:** the box shows only "Click!" or "Don't click!". The live score and the final result show in a bar above the box.

```
[Classic] [Go / No-Go] …
Score 3 · 7 / 20              ← the bar
┌──────────────────────┐
│        Click!        │      ← the box: only the signal
└──────────────────────┘
```

At the end of a game, the bar shows `Final score 14 · Average 412 ms` and the box shows `Click to play again`.

**How:** the game doesn't write in the bar itself. It *reports* the score through a second callback, `onProgress`, and `main.ts` writes the text, just like `onFinish` already works. Later modes (Series of 5, Moving target) can reuse the same bar.

Four steps, in this order. Save each file before moving on.

---

## Step 1: Fix the mode button highlight (`main.ts`)

Both buttons are highlighted when the page loads. Only Classic should be.

Find:

```html
  <button data-mode="gonogo" class="active">Go / No-Go</button>
```

Change to:

```html
  <button data-mode="gonogo">Go / No-Go</button>
```

---

## Step 2: The game reports its progress (`gonogo.ts`)

**2a.** Add `export` to the number of signals, so `main.ts` can use it too:

```ts
export const SIGNALS_PER_GAME = 20
```

**2b.** Add a new field under `private onFinish`:

```ts
    private onProgress: (score: number, shown: number) => void
```

**2c.** Replace the constructor:

```ts
    constructor(
        box: HTMLDivElement,
        onProgress: (score: number, shown: number) => void,
        onFinish: (result: GoNoGoResult) => void,
    ) {
        this.box = box
        this.onProgress = onProgress
        this.onFinish = onFinish
    }
```

**2d.** In `nextSignal()`, add the `onProgress` line and empty the box's text. The start of the method becomes:

```ts
    private nextSignal() {
        this.signal = null
        this.onProgress(this.score, this.shown) // tell main.ts the latest score
        if (this.shown === SIGNALS_PER_GAME) {
            this.finish()
            return
        }

        this.box.className = 'box'
        this.box.textContent = '' // nothing in the gap between signals
```

The rest of `nextSignal()` stays the same.

**2e.** In `finish()`, change the box text line to:

```ts
        this.box.textContent = 'Click to play again'
```

After saving, `main.ts` shows a red squiggle on `new GoNoGo(...)`: *"Expected 3 arguments, but got 2."* That's expected. Step 3 fixes it.

---

## Step 3: Show the bar (`main.ts`)

**3a.** Update the import at the top:

```ts
import { GoNoGo, SIGNALS_PER_GAME, type GoNoGoResult } from './gonogo.ts'
```

**3b.** In the `innerHTML` template, add the bar between the `#modes` div and the box:

```html
  <p id="bar"></p>

  <div id="box" class="box">Click to start</div>
```

**3c.** Under `const stats = ...`, look up the bar:

```ts
const bar = document.querySelector<HTMLParagraphElement>('#bar')!
```

**3d.** In the box's click handler, pass `showProgress` as the new second argument:

```ts
      gonogo = new GoNoGo(box, showProgress, finishGoNoGo)
```

**3e.** Add this function next to `finishGoNoGo`:

```ts
function showProgress(score: number, shown: number) {
  bar.textContent = `Score ${score} · ${shown} / ${SIGNALS_PER_GAME}`
}
```

**3f.** In `finishGoNoGo`, add one line at the top, under `gonogo = null`:

```ts
  bar.textContent = `Final score ${result.score} · Average ${result.averageMs} ms`
```

**3g.** In the mode-button handler, clear the bar when the mode changes. Add it under `mode = button.dataset.mode as Mode`:

```ts
    bar.textContent = ''
```

---

## Step 4: Style the bar (`style.css`)

Add at the end:

```css
#bar {
  min-height: 1.5em;
  margin: 0 0 0.5rem;
  font-size: 1.25rem;
  font-weight: bold;
}
```

`min-height` keeps one line of space even when the bar is empty, so the box doesn't jump down when the score appears.

---

## Check

1. `npx tsc --noEmit` prints nothing.
2. On page load, only Classic is highlighted.
3. Play Go / No-Go: the box shows only "Click!" / "Don't click!" and is plain blue between signals. The bar counts up to `20 / 20`.
4. At the end: the bar shows the final score and average, and the box says "Click to play again".
5. Switch to Classic: the bar empties, and Classic works as before.

## New concepts

- **A second callback:** the game reports *what happened* (`onProgress`) and doesn't decide *how it's shown*. This is called **separation of concerns**: `gonogo.ts` handles the game, and `main.ts` handles the page.
- **Exporting a constant:** `export const SIGNALS_PER_GAME` means the number 20 lives in one place. If you change it, the bar text follows.
- **Constructor parameters over several lines:** when a parameter list gets long, put one per line. The trailing comma after the last one is allowed.
