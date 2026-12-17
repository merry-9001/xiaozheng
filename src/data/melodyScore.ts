import type { NoteEvent } from '../types/vault'

// "Happy Birthday" in F Major (warm, gentle music-box register)
// 3/4 time, 24 beats total (with gentle 2-beat breathing space before loop)
export const MELODY_SCORE: NoteEvent[] = [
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
