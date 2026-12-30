import { clip } from './pose'

const STAND = { fit: 1, lean: 0, spine: 2, chest: 0, neck: 0, head: 0, armR: 4, armL: 4, abdR: 9, abdL: 9, elbR: 14, elbL: 14, hipR: 2, hipL: -2, kneR: 4, kneL: 4, outR: 4, outL: 4 }

// Poses para las escenas. El tiempo va en segundos, salvo en las que se repiten, que van de 0 a 1.
export const ACTING = {
  idle: clip([
    [0, { spine: 2, chest: 0 }],
    [0.5, { spine: 4, chest: 3, armR: 7, armL: 7, head: 2 }],
  ], { loop: true, base: STAND }),

  pant: clip([
    [0, { lean: 28, spine: 16, chest: 8, neck: -16, head: -10, hipR: 34, hipL: 26, kneR: 26, kneL: 22, armR: 44, armL: 44, elbR: 24, elbL: 24, mouth: 0.6 }],
    [0.5, { lean: 26, spine: 22, chest: 14, neck: -10, head: -6, armR: 42, armL: 42, mouth: 0.2 }],
  ], { loop: true, base: STAND }),

  type: clip([
    [0, { fit: 0, y: -0.42, lean: 6, spine: 12, chest: 8, neck: 4, head: 4, hipR: 84, hipL: 84, kneR: 86, kneL: 86, ankR: 4, ankL: 4, armR: 38, armL: 38, elbR: 62, elbL: 62, rotR: 14, rotL: 14, wriR: 0, wriL: 8 }],
    [0.25, { wriR: 10, wriL: -4, elbR: 64, elbL: 60 }],
    [0.5, { wriR: -4, wriL: 10, elbR: 60, elbL: 64, head: 6 }],
    [0.75, { wriR: 8, wriL: 0, elbR: 63, elbL: 61 }],
  ], { loop: true, base: STAND }),

  startle: clip([
    [0, { fit: 0, y: -0.42, lean: 6, spine: 12, hipR: 84, hipL: 84, kneR: 86, kneL: 86, armR: 38, armL: 38, elbR: 62, elbL: 62 }],
    [0.12, { y: -0.3, lean: -8, spine: -4, chest: -6, neck: -8, head: -6, hipR: 78, hipL: 90, kneR: 70, kneL: 96, armR: 70, armL: 64, abdR: 60, abdL: 60, elbR: 80, elbL: 84, eyes: 0.6, brows: 1.8, mouth: 0.9 }],
    [0.6, { y: -0.34, lean: -2, abdR: 44, abdL: 44, eyes: 0.4, brows: 1.4, mouth: 0.5 }],
  ], { base: STAND }),

  talk: clip([
    [0, { armR: 50, elbR: 80, abdR: 24, armL: 30, elbL: 70, abdL: 20, head: -4, spine: -2 }],
    [0.3, { armR: 78, elbR: 50, abdR: 40, armL: 40, elbL: 84, head: 4, spine: 4 }],
    [0.6, { armR: 40, elbR: 96, abdR: 16, armL: 74, elbL: 46, abdL: 40, head: -6 }],
  ], { loop: true, base: STAND }),

  cheer: clip([
    [0, { armR: 160, armL: 160, elbR: 14, elbL: 14, abdR: 24, abdL: 24, lift: 0, spine: -6, chest: -6, head: -8, mouth: 0.8 }],
    [0.25, { lift: 0.16, armR: 176, armL: 176, hipR: 20, kneR: 50, hipL: 0, kneL: 40 }],
    [0.5, { lift: 0, armR: 156, armL: 156, hipR: 14, kneR: 26, hipL: 14, kneL: 26 }],
    [0.75, { lift: 0.16, armR: 176, armL: 176, hipR: 0, kneR: 40, hipL: 20, kneL: 50 }],
  ], { loop: true, base: STAND }),

  wave: clip([
    [0, { armR: 150, elbR: 40, abdR: 30, mouth: 0.6, head: -4 }],
    [0.5, { armR: 156, elbR: 6, abdR: 44, mouth: 0.4 }],
  ], { loop: true, base: STAND }),

  hug: clip([
    [0, { lean: 10, armR: 80, armL: 80, abdR: 50, abdL: 50, elbR: 20, elbL: 20 }],
    [0.25, { lean: 8, spine: 8, armR: 82, armL: 82, abdR: 12, abdL: 12, rotR: 70, rotL: 70, elbR: 64, elbL: 64, head: 10, mouth: 0.5 }],
    [1.2, { lean: 7, spine: 9, side: 3 }],
  ], { base: STAND }),

  squeezed: clip([
    [0, { armR: 4, armL: 4, abdR: 4, abdL: 4, elbR: 30, elbL: 30, spine: -4, chest: -4, head: -14, neck: -8, eyes: 0.7, brows: 1.8, mouth: 1 }],
    [0.5, { head: -18, side: 4, look: 14, mouth: 0.6 }],
  ], { loop: true, base: STAND }),

  trust: clip([
    [0, { armR: 46, armL: 46, elbR: 118, elbL: 122, rotR: 62, rotL: 62, abdR: 6, abdL: 6, head: -4, brows: 1.4, eyes: 0.2 }],
    [0.7, { lean: -6, head: -8, brows: 1.8, eyes: -0.9 }],
    [1.5, { fit: 0.6, lean: -46, spine: -4, eyes: -0.9 }],
    [2, { fit: 0, lean: -96, spine: 4, chest: 4, hipR: 8, hipL: 2, kneR: 10, kneL: 4 }],
  ], { base: STAND }),

  plunge: clip([
    [0, { fit: 0, lean: -100, spine: 14, chest: 8, neck: 18, head: 12, hipR: 60, hipL: 40, kneR: 60, kneL: 30, armR: 90, armL: 100, abdR: 50, abdL: 50, elbR: 20, elbL: 20, eyes: 0.8, brows: 2, mouth: 1 }],
    [0.25, { hipR: 30, hipL: 66, kneR: 30, kneL: 66, armR: 130, armL: 60, abdR: 70, abdL: 40 }],
    [0.5, { hipR: 44, hipL: 34, kneR: 64, kneL: 40, armR: 70, armL: 130, abdR: 40, abdL: 74 }],
    [0.75, { hipR: 66, hipL: 30, kneR: 36, kneL: 60, armR: 110, armL: 84 }],
  ], { loop: true, base: STAND }),

  phone: clip([
    [0, { armR: 44, elbR: 100, rotR: 30, armL: 40, elbL: 96, rotL: 30, neck: 20, head: 20, spine: 8 }],
    [0.5, { neck: 22, head: 22, wriR: 6 }],
  ], { loop: true, base: STAND }),

  stomp: clip([
    [0, { armR: 160, armL: 160, elbR: 20, elbL: 20, spine: -10, chest: -8 }],
    [0.4, { armR: 172, armL: 172, spine: -14, lift: 0.04 }],
    [0.55, { lean: 26, spine: 24, chest: 16, armR: 60, armL: 60, elbR: 6, elbL: 6, hipR: 40, hipL: 40, kneR: 30, kneL: 30 }],
    [1.2, { lean: 24, spine: 22, armR: 58, armL: 58 }],
  ], { base: STAND }),

  mummy: clip([
    [0, { armR: 6, armL: 6, abdR: 4, abdL: 4, elbR: 6, elbL: 6, eyes: 0.8, mouth: 0.8, brows: 1.8, outR: 0, outL: 0 }],
    [0.25, { side: 8, head: 6 }],
    [0.75, { side: -8, head: -6 }],
  ], { loop: true, base: STAND }),

  hang: clip([
    [0, { fit: 0, lean: 30, spine: -4, neck: -20, head: -14, armR: 150, armL: 150, abdR: 24, abdL: 24, elbR: 14, elbL: 14, hipR: -8, hipL: 6, kneR: 30, kneL: 46, mouth: 0.6 }],
    [0.5, { lean: 24, hipR: 12, hipL: -10, kneR: 50, kneL: 28 }],
  ], { loop: true, base: STAND }),

  crouch: clip([
    [0, { fit: 1, lean: 30, spine: 20, chest: 10, hipR: 90, hipL: 60, kneR: 110, kneL: 90, armR: 60, armL: -30, elbR: 20, elbL: 20, abdR: 30, abdL: 60 }],
    [0.12, { lean: 40, spine: 26, hipR: 118, hipL: 70, kneR: 134, kneL: 124, ankR: 14, armR: 58, elbR: 4, armL: -50, abdL: 70 }],
    [0.7, { lean: 36, spine: 22, head: -10, neck: -14 }],
    [1.3, { lean: 2, spine: 2, chest: -4, neck: 0, head: 0, hipR: 4, hipL: -4, kneR: 6, kneL: 6, ankR: 0, armR: 6, armL: 6, elbR: 20, elbL: 20, abdR: 12, abdL: 12 }],
  ], { base: STAND }),

  sit: clip([
    [0, { fit: 0, y: -0.5, lean: -10, spine: 10, chest: 4, neck: 4, head: -2, hipR: 92, hipL: 84, kneR: 80, kneL: 74, armR: -30, armL: -30, elbR: 6, elbL: 6, abdR: 20, abdL: 20, mouth: 0.15 }],
    [0.5, { lean: -8, spine: 12, kneR: 72, kneL: 84, head: 2 }],
  ], { loop: true, base: STAND }),

  sip: clip([
    [0, { fit: 0, y: -0.5, lean: -6, spine: 8, hipR: 92, hipL: 84, kneR: 80, kneL: 74, armR: 40, elbR: 70, armL: -30, elbL: 6, abdL: 20 }],
    [0.6, { armR: 62, elbR: 118, rotR: 26, head: -10, neck: -6, eyes: -0.9 }],
    [1.6, { armR: 62, elbR: 118, head: -12, eyes: -0.9 }],
    [2.2, { armR: 40, elbR: 70, rotR: 0, head: 0, neck: 0, eyes: 0, mouth: 0.4 }],
  ], { base: STAND }),

  clap: clip([
    [0, { armR: 62, armL: 62, elbR: 60, elbL: 60, abdR: 26, abdL: 26, rotR: 10, rotL: 10, mouth: 0.4 }],
    [0.5, { rotR: 56, rotL: 56, abdR: 8, abdL: 8, mouth: 0.7 }],
  ], { loop: true, base: STAND }),

  stop: clip([
    [0, { lean: -22, spine: 6, hipR: 40, hipL: 58, kneR: 20, kneL: 14, armR: 60, armL: 50, abdR: 60, abdL: 60, elbR: 20, elbL: 20, eyes: 0.6, brows: 1.6, mouth: 0.8 }],
    [0.35, { lean: -14, armR: 100, armL: 20, hipR: 30, hipL: 44 }],
    [0.7, { lean: 6, armR: 30, armL: 90, hipR: 10, hipL: 16, kneR: 20, kneL: 26 }],
    [1.1, { lean: 0, spine: 2, armR: 10, armL: 10, elbR: 20, elbL: 20, abdR: 14, abdL: 14, hipR: 2, hipL: -2, kneR: 4, kneL: 4, eyes: 0, brows: 0, mouth: 0.2 }],
  ], { base: STAND }),

  scold: clip([
    [0, { armR: 88, elbR: 20, abdR: 6, armL: -20, elbL: 80, abdL: 40, lean: 8, brows: -1, mouth: 0.7, neck: 4 }],
    [0.5, { armR: 100, elbR: 34, lean: 12, mouth: 0.3 }],
  ], { loop: true, base: STAND }),

  shrug: clip([
    [0, {}],
    [0.3, { armR: 26, armL: 26, elbR: 96, elbL: 96, abdR: 44, abdL: 44, rotR: -46, rotL: -46, nod: 12, brows: 1.8, chest: -4 }],
    [1.4, { armR: 24, armL: 24, nod: 14 }],
    [1.8, { armR: 6, armL: 6, elbR: 16, elbL: 16, abdR: 10, abdL: 10, rotR: 0, rotL: 0, nod: 0, brows: 0 }],
  ], { base: STAND }),
}
