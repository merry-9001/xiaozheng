import type { NoteEvent } from '../types/vault'

// Gentle Pachelbel's Canon in C Major (warm, peaceful music-box arrangement)
// Chord progression: C - G - Am - Em - F - C - F - G, resolving warmly to C
export const MELODY_SCORE: NoteEvent[] = [
  // Phrase 1: Classic serene descending Canon theme
  { beat: 0.0, dur: 2.0, melody: 64, chord: [52, 55, 60] }, // E4 (C maj)
  { beat: 2.0, dur: 2.0, melody: 62, chord: [50, 55, 59] }, // D4 (G maj)
  { beat: 4.0, dur: 2.0, melody: 60, chord: [52, 57, 60] }, // C4 (A min)
  { beat: 6.0, dur: 2.0, melody: 59, chord: [52, 55, 59] }, // B3 (E min)
  { beat: 8.0, dur: 2.0, melody: 57, chord: [53, 57, 60] }, // A3 (F maj)
  { beat: 10.0, dur: 2.0, melody: 55, chord: [52, 55, 60] }, // G3 (C maj)
  { beat: 12.0, dur: 2.0, melody: 57, chord: [53, 57, 60] }, // A3 (F maj)
  { beat: 14.0, dur: 2.0, melody: 59, chord: [50, 55, 59] }, // B3 (G maj)

  // Phrase 2: Flowing Canon variation & warm tonic resolution
  { beat: 16.0, dur: 1.0, melody: 60, chord: [52, 55, 60] }, // C4 (C maj)
  { beat: 17.0, dur: 1.0, melody: 64 }, // E4
  { beat: 18.0, dur: 1.0, melody: 67, chord: [50, 55, 59] }, // G4 (G maj)
  { beat: 19.0, dur: 1.0, melody: 62 }, // D4
  { beat: 20.0, dur: 1.0, melody: 65, chord: [53, 57, 60] }, // F4 (F maj)
  { beat: 21.0, dur: 1.0, melody: 62, chord: [50, 55, 59] }, // D4 (G maj)
  { beat: 22.0, dur: 3.0, melody: 60, chord: [48, 55, 60, 64] }, // C4 (C maj)
]
