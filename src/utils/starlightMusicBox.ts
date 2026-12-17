import type { NoteEvent } from '@/types/vault'

const LOOP_BEATS = 26.5
const TEMPO_BPM = 86

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export class StarlightMusicBox {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private isPlaying = false
  private loopTimer: number | null = null
  private activeNodes = new Set<AudioNode>()
  private score: NoteEvent[] = []

  constructor(initialScore: NoteEvent[] = []) {
    this.score = initialScore
  }

  setScore(nextScore: NoteEvent[]) {
    this.score = nextScore
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.34
      this.masterGain.connect(this.ctx.destination)
    }
    return this.ctx
  }

  private playBellNote(freq: number, startTime: number, duration: number, volume = 0.28) {
    if (!this.ctx || !this.masterGain) return

    const oscMain = this.ctx.createOscillator()
    const oscOver = this.ctx.createOscillator()
    const filter = this.ctx.createBiquadFilter()
    const gain = this.ctx.createGain()

    oscMain.type = 'sine'
    oscMain.frequency.setValueAtTime(freq, startTime)

    oscOver.type = 'triangle'
    oscOver.frequency.setValueAtTime(freq * 2, startTime)

    const overGain = this.ctx.createGain()
    overGain.gain.setValueAtTime(0.14, startTime)
    overGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(duration, 0.7))

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2600, startTime)
    filter.frequency.exponentialRampToValueAtTime(900, startTime + duration + 0.8)

    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration + 0.95)

    oscMain.connect(filter)
    oscOver.connect(overGain)
    overGain.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    const stopAt = startTime + duration + 1.05
    oscMain.start(startTime)
    oscOver.start(startTime)
    oscMain.stop(stopAt)
    oscOver.stop(stopAt)

    this.activeNodes.add(oscMain)
    this.activeNodes.add(oscOver)
    oscMain.onended = () => {
      this.activeNodes.delete(oscMain)
      this.activeNodes.delete(oscOver)
      gain.disconnect()
      filter.disconnect()
    }
  }

  private scheduleLoop() {
    if (!this.isPlaying || !this.ctx || this.score.length === 0) return
    const secPerBeat = 60 / TEMPO_BPM
    const baseTime = this.ctx.currentTime + 0.08

    for (const ev of this.score) {
      const t = baseTime + ev.beat * secPerBeat
      const d = ev.dur * secPerBeat
      this.playBellNote(midiToFreq(ev.melody + 12), t, d, 0.24)

      if (ev.chord) {
        ev.chord.forEach((note, idx) => {
          this.playBellNote(midiToFreq(note), t + idx * 0.045, d * 1.4, 0.075)
        })
      }
    }

    const loopMs = LOOP_BEATS * secPerBeat * 1000
    this.loopTimer = window.setTimeout(() => {
      this.scheduleLoop()
    }, loopMs)
  }

  async start(): Promise<boolean> {
    if (this.score.length === 0) return false
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return false

    if (ctx.state === 'suspended') {
      await ctx.resume()
    }

    if (ctx.state !== 'running') return false

    if (this.isPlaying) return true
    this.isPlaying = true

    const now = ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setValueAtTime(0.001, now)
    this.masterGain.gain.linearRampToValueAtTime(0.36, now + 0.4)

    this.scheduleLoop()
    return true
  }

  stop() {
    this.isPlaying = false
    if (this.loopTimer !== null) {
      clearTimeout(this.loopTimer)
      this.loopTimer = null
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now)
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.2)
    }
    this.activeNodes.forEach((node) => {
      try {
        ;(node as OscillatorNode).stop()
      } catch {
        // Ignore already stopped oscillators
      }
    })
    this.activeNodes.clear()
  }

  dispose() {
    this.stop()
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
      this.masterGain = null
    }
  }
}
