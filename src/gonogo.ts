

type Signal = 'go' | 'nogo'

export const SIGNALS_PER_GAME = 20
const SIGNAL_MS = 2000
const GAP_MS = 500
const GO_CHANCE = 0.7

export type GoNoGoResult = { score: number; averageMs: number }

export class GoNoGo {
    private box : HTMLDivElement
    private onFinish: (result: GoNoGoResult) => void
    private signal: Signal | null = null
    private shown = 0
    private score = 0
    private shownAt = 0 
    private timerId: number | undefined
    private goTimes: number[] = []

    constructor(
        box: HTMLDivElement, 
        onProgress: (score: number, shown: number) => void,
        onFinish: (result: GoNoGoResult) => void
    ) {
        this.box = box
        this.onProgress = onProgress
        this.onFinish = onFinish
    }

    start() {
        this.nextSignal()
    }

    click() {
        if (this.signal === null) return // ignore clicks when no signal is shown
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
        if (this.signal === 'nogo') this.score++
        else this.score--
        this.nextSignal()
    }

    private nextSignal() {
        this.signal = null
        this.onProgress(this.score, this.shown)
        if (this.shown === SIGNALS_PER_GAME) {
            this.finish()
            return
        }

        this.box.className = 'box'
        this.box.textContent = ``

        this.timerId = setTimeout(() => {
            this.signal = Math.random() < GO_CHANCE ? 'go' : 'nogo'
            this.shown++
            this.box.className = this.signal === 'go' ? 'box go' : 'box nogo'
            this.box.textContent = this.signal === 'go' ? 'Click!' : "Don't Click!"
            this.shownAt = performance.now()
            this.timerId = setTimeout(() => this.timeUp(), SIGNAL_MS)
        }, GAP_MS)
    }

    private finish() {
        const total = this.goTimes.reduce((sum, ms) => sum + ms, 0)
        const averageMs = this.goTimes.length > 0 ? Math.round(total / this.goTimes.length) : 0
        this.box.className = 'box'
        this.box.textContent = `Click to play again.`
        this.onFinish({ score: this.score, averageMs })
    }

    private onProgress: (score: number, shown: number) => void
    

}