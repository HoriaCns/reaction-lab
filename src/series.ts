type SeriesState = 'waiting' | 'go'

export const ROUNDS_PER_SERIES = 5
export const PENALTY_MS = 500

export type SeriesResult = { average: number; best: number }

export class Series {
    private box: HTMLDivElement
    private onRound: (round: number, ms: number, penalised: boolean) => void
    private onFinish: (result: SeriesResult) => void
    private state: SeriesState = 'waiting'
    private penalised = false
    private goTime = 0
    private timerId: number | undefined
    private times: number[] = []

    constructor(
        box: HTMLDivElement, 
        onRound: (round: number, ms: number, penalised: boolean) => void,
        onFinish: (result: SeriesResult) => void
    ) {
        this.box = box
        this.onRound = onRound
        this.onFinish = onFinish
    }

    start() {
        this.waitForGreen('Wait for green...')
    }

    click() {
        clearTimeout(this.timerId)
        
        if (this.state === 'waiting') {
            this.penalised = true
            this.waitForGreen(`Too soon! +${PENALTY_MS} ms penalty. Wait for green...`)
            return
        }

        const reactionMs = Math.round(performance.now() - this.goTime)
        const ms = this.penalised ? reactionMs + PENALTY_MS : reactionMs
        this.times.push(ms)
        this.onRound(this.times.length, ms, this.penalised)
        this.penalised = false

        if (this.times.length === ROUNDS_PER_SERIES) {
            this.finish()
        } else {
            this.waitForGreen('Wait for green...')
        }
    }

    private waitForGreen(message: string) {
        this.state = 'waiting'
        this.box.className = 'box waiting'
        this.box.textContent = message
        this.timerId = setTimeout(() => {
            this.state = 'go'
            this.box.className = 'box go'
            this.box.textContent = 'GO!'
            this.goTime = performance.now()
        }, 1500 + Math.random() * 2500)
    }

    private finish() {
        const total = this.times.reduce((sum, ms) => sum + ms, 0)
        const average = Math.round(total / this.times.length)
        const best = Math.min(...this.times)
        this.box.className = 'box'
        this.box.textContent = `Click to play again.`
        this.onFinish({ average, best })
    }
}