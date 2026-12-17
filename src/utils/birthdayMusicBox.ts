/**
 * Dreamy starry-night music box synthesizer playing "Happy Birthday"
 * using Web Audio API (zero external audio files required).
 */

interface NoteEvent {
  /** Beat offset from start of loop */
  beat: number
  /** Duration in beats */
  dur: number
  /** MIDI note number for melody */
  melody: number
  /** Optional soft chord accompaniment MIDI notes */
  chord?: number[]
}

// "Happy Birthday" in F Major (warm, gentle music-box register)
// 3/4 time, 24 beats total (with gentle 2-beat breathing space before loop)
const MELODY_SCORE: NoteEvent[] = [
  // Pick-up: Happy
  { beat: 0.0, dur: 0.75, melody: 60 }, // C4
  { beat: 0.75, dur: 0.25, melody: 60 }, // C4
  // Bar 1: Birth-day to
  { beat: 1.0, dur: 1.0, melody: 62, chord: [53, 57, 60] }, // D4 (F maj)
  { beat: 2.0, dur: 1.0, melody: 60 }, // C4
  { beat: 3.0, dur: 1.0, melody: 65, chord: [53, 57, 60] }, // F4
  // Bar 2: you
  { beat: 4.0, dur: 2.0, melody: 64, chord: [52, 55, 60] }, // E4 (C maj)
  // Pick-up: Happy
  { beat: 6.0, dur: 0.75, melody: 60 }, // C4
  { beat: 6.75, dur: 0.25, melody: 60 }, // C4
  // Bar 3: Birth-day to
  { beat: 7.0, dur: 1.0, melody: 62, chord: [52, 55, 58] }, // D4 (C7)
  { beat: 8.0, dur: 1.0, melody: 60 }, // C4
  { beat: 9.0, dur: 1.0, melody: 67, chord: [52, 55, 60] }, // G4
  // Bar 4: you
  { beat: 10.0, dur: 2.0, melody: 65, chord: [53, 57, 60] }, // F4 (F maj)
  // Pick-up: Happy
  { beat: 12.0, dur: 0.75, melody: 60 }, // C4
  { beat: 12.75, dur: 0.25, melody: 60 }, // C4
  // Bar 5: Birth-day dear
  { beat: 13.0, dur: 1.0, melody: 72, chord: [53, 57, 65] }, // C5 (F maj)
  { beat: 14.0, dur: 1.0, melody: 69 }, // A4
  { beat: 15.0, dur: 1.0, melody: 65, chord: [58, 62, 65] }, // F4 (Bb maj)
  // Bar 6: Xiao-zheng
  { beat: 16.0, dur: 1.0, melody: 64 }, // E4
  { beat: 17.0, dur: 1.5, melody: 62, chord: [58, 62, 65] }, // D4
  // Pick-up: Happy
  { beat: 18.75, dur: 0.75, melody: 70 }, // Bb4
  { beat: 19.5, dur: 0.25, melody: 70 }, // Bb4
  // Bar 7: Birth-day to
  { beat: 19.75, dur: 1.0, melody: 69, chord: [53, 57, 60] }, // A4 (F/C)
  { beat: 20.75, dur: 1.0, melody: 65 }, // F4
  { beat: 21.75, dur: 1.0, melody: 67, chord: [52, 55, 60] }, // G4 (C7)
  // Bar 8: you
  { beat: 22.75, dur: 2.5, melody: 65, chord: [53, 57, 60, 65] }, // F4 (F maj)
]

const LOOP_BEATS = 26.5
const TEMPO_BPM = 86 // Gentle, tender lullaby/music-box pace

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export class BirthdayMusicBox {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private isPlaying = false
  private loopTimer: number | null = null
  private activeNodes = new Set<AudioNode>()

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

    // Pure sine fundamental + delicate 2nd harmonic shimmer like a celesta / music box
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

    // Soft attack & warm exponential bell decay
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
    if (!this.isPlaying || !this.ctx) return
    const secPerBeat = 60 / TEMPO_BPM
    const baseTime = this.ctx.currentTime + 0.08

    for (const ev of MELODY_SCORE) {
      const t = baseTime + ev.beat * secPerBeat
      const d = ev.dur * secPerBeat
      // Play melody an octave higher for sparkling music-box tone
      this.playBellNote(midiToFreq(ev.melody + 12), t, d, 0.24)

      if (ev.chord) {
        ev.chord.forEach((note, idx) => {
          // Gentle rolled harp/music-box chord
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
