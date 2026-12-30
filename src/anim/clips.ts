import { clip } from './pose'

const RUN_BASE = { fit: 1, lean: 11, spine: 4, chest: 3, neck: -7, head: -6, abdR: 13, abdL: 13, rotR: 22, rotL: 22, outR: 1, outL: 1 }

export const CLIPS = {
  run: clip([
    [0, { hipR: 36, kneR: 20, ankR: 5, toeR: 0, hipL: -4, kneL: 92, ankL: -8, toeL: 0, armR: -42, elbR: 74, armL: 38, elbL: 98, twist: -11, turn: 6, lift: 0.005, bend: 1 }],
    [0.08, { hipR: 22, kneR: 34, ankR: 15, hipL: 18, kneL: 114, ankL: -4, armR: -28, elbR: 78, armL: 24, elbL: 94, twist: -7, turn: 4, lift: -0.012 }],
    [0.16, { hipR: 2, kneR: 30, ankR: 20, toeR: 6, hipL: 46, kneL: 112, ankL: 4, armR: -6, elbR: 86, armL: 2, elbL: 88, twist: 0, turn: 0, lift: -0.004 }],
    [0.25, { hipR: -19, kneR: 13, ankR: -22, toeR: 30, hipL: 72, kneL: 90, ankL: 8, armR: 24, elbR: 94, armL: -28, elbL: 78, twist: 8, turn: -5, lift: 0.012 }],
    [0.36, { hipR: -22, kneR: 44, ankR: -26, toeR: 8, hipL: 74, kneL: 58, ankL: 8, armR: 40, elbR: 100, armL: -46, elbL: 72, twist: 12, turn: -7, lift: 0.07 }],
    [0.5, { hipR: -4, kneR: 92, ankR: -8, toeR: 0, hipL: 36, kneL: 20, ankL: 5, armR: 38, elbR: 98, armL: -42, elbL: 74, twist: 11, turn: -6, lift: 0.005, bend: -1 }],
    [0.58, { hipR: 18, kneR: 114, ankR: -4, hipL: 22, kneL: 34, ankL: 15, armR: 24, elbR: 94, armL: -28, elbL: 78, twist: 7, turn: -4, lift: -0.012 }],
    [0.66, { hipR: 46, kneR: 112, ankR: 4, hipL: 2, kneL: 30, ankL: 20, toeL: 6, armR: 2, elbR: 88, armL: -6, elbL: 86, twist: 0, turn: 0, lift: -0.004 }],
    [0.75, { hipR: 72, kneR: 90, ankR: 8, hipL: -19, kneL: 13, ankL: -22, toeL: 30, armR: -28, elbR: 78, armL: 24, elbL: 94, twist: -8, turn: 5, lift: 0.012 }],
    [0.86, { hipR: 74, kneR: 58, ankR: 8, hipL: -22, kneL: 44, ankL: -26, toeL: 8, armR: -46, elbR: 72, armL: 40, elbL: 100, twist: -12, turn: 7, lift: 0.07 }],
  ], { loop: true, base: RUN_BASE }),

  // El tiempo va con la velocidad vertical: 0 despega, 0.5 es el punto más alto y 1 vuelve a la altura inicial.
  leap: clip([
    [0, { lean: 10, spine: 2, chest: -2, neck: -8, head: -6, hipR: -26, kneR: 10, ankR: -36, toeR: 24, hipL: 84, kneL: 96, ankL: 4, armR: 88, elbR: 74, abdR: 14, armL: -46, elbL: 66, abdL: 18, twist: 12, y: -0.02 }],
    [0.16, { lean: 11, hipR: -34, kneR: 26, ankR: -34, toeR: 0, hipL: 92, kneL: 74, ankL: 6, armR: 96, elbR: 48, abdR: 26, armL: -52, elbL: 42, abdL: 34, twist: 14 }],
    [0.46, { lean: 15, spine: 6, chest: 4, hipR: -30, kneR: 58, ankR: -26, hipL: 78, kneL: 26, ankL: 0, armR: 70, elbR: 26, abdR: 48, armL: -44, elbL: 24, abdL: 58, twist: 10, y: -0.02 }],
    [0.78, { lean: 13, spine: 7, chest: 4, hipR: -10, kneR: 72, ankR: -14, hipL: 56, kneL: 20, ankL: -6, armR: 44, elbR: 36, abdR: 52, armL: -30, elbL: 38, abdL: 58, twist: 8 }],
    [1, { lean: 10, spine: 5, chest: 3, hipR: 0, kneR: 84, ankR: -8, hipL: 36, kneL: 20, ankL: 4, armR: 34, elbR: 80, abdR: 26, armL: -34, elbL: 68, abdL: 28, twist: 10, y: 0 }],
    [1.35, { lean: 4, spine: 10, chest: 4, neck: 6, head: 6, hipR: 24, kneR: 62, ankR: -4, hipL: 42, kneL: 34, ankL: 2, armR: 60, elbR: 30, abdR: 74, armL: 40, elbL: 34, abdL: 78, twist: 4 }],
    [1.8, { lean: 2, spine: 14, neck: 10, head: 8, hipR: 34, kneR: 50, hipL: 40, kneL: 40, armR: 84, elbR: 24, abdR: 88, armL: 70, elbL: 26, abdL: 92, twist: 0 }],
  ]),

  slide: clip([
    [0, { fit: 0.75, lean: 0, spine: 10, hipR: 40, kneR: 80, hipL: 50, kneL: 20, armR: 10, elbR: 60, armL: 40, elbL: 50 }],
    [0.13, { fit: 1, lean: -56, spine: 14, chest: 12, neck: 20, head: 10, hipR: 22, kneR: 138, outR: 44, ankR: -42, hipL: 32, kneL: 10, ankL: 12, armR: -62, elbR: 12, abdR: 24, armL: 42, elbL: 40, abdL: 30, twist: -18, side: -6 }],
    [0.4, { lean: -64, spine: 18, chest: 16, neck: 22, head: 12, hipR: 16, kneR: 144, hipL: 24, kneL: 6, ankL: 16, armR: -70, elbR: 8, armL: 52, elbL: 34, twist: -20 }],
    [1.2, { lean: -63, hipL: 25, kneL: 8, armR: -68, armL: 48 }],
  ]),

  roll: clip([
    [0, { fit: 0.9, spin: 12, lean: 14, spine: 18, chest: 16, neck: 16, head: 10, hipR: 66, kneR: 84, hipL: 74, kneL: 78, armR: 96, elbR: 34, armL: 90, elbL: 40, abdR: 14, abdL: 16 }],
    [0.16, { fit: 1, spin: 84, spine: 34, chest: 28, neck: 34, head: 24, hipR: 104, kneR: 118, hipL: 112, kneL: 112, armR: 92, elbR: 70, armL: 100, elbL: 66 }],
    [0.42, { spin: 196, spine: 38, chest: 30, neck: 40, head: 28, hipR: 116, kneR: 130, hipL: 124, kneL: 128, armR: 70, elbR: 96, armL: 74, elbL: 92 }],
    [0.68, { spin: 290, lean: 14, spine: 30, chest: 22, neck: 22, head: 10, hipR: 96, kneR: 124, hipL: 112, kneL: 104, armR: 58, elbR: 74, armL: 52, elbL: 70 }],
    [0.86, { spin: 338, lean: 22, spine: 16, chest: 10, neck: 4, head: 0, hipR: 22, kneR: 88, hipL: 96, kneL: 96, armR: 34, elbR: 80, armL: -14, elbL: 74, lift: 0 }],
    [1, { spin: 360, lean: 24, spine: 8, chest: 6, neck: -8, head: -8, hipR: -12, kneR: 40, ankR: -20, hipL: 74, kneL: 84, armR: 40, elbR: 92, armL: -40, elbL: 76 }],
  ]),

  kong: clip([
    [0, { lean: 24, spine: 6, chest: 2, neck: -16, head: -12, hipR: -24, kneR: 14, ankR: -34, hipL: 74, kneL: 84, armR: 92, elbR: 34, armL: 74, elbL: 42, abdR: 12, abdL: 12, y: -0.02 }],
    [0.24, { lean: 62, spine: 4, chest: 0, neck: -28, head: -18, hipR: -18, kneR: 26, ankR: -30, hipL: 6, kneL: 40, ankL: -26, armR: 104, elbR: 14, armL: 104, elbL: 16, y: -0.26 }],
    [0.46, { lean: 52, spine: 20, chest: 10, neck: -24, head: -12, hipR: 92, kneR: 124, ankR: 0, hipL: 98, kneL: 128, ankL: 0, armR: 52, elbR: 10, armL: 52, elbL: 12, abdR: 20, abdL: 20, y: -0.4 }],
    [0.66, { lean: 8, spine: 18, chest: 8, neck: 4, head: 0, hipR: 104, kneR: 74, hipL: 112, kneL: 60, armR: -34, elbR: 18, armL: -30, elbL: 20, abdR: 32, abdL: 32, y: -0.36 }],
    [0.86, { lean: 6, spine: 8, chest: 4, neck: 0, head: -2, hipR: 40, kneR: 74, hipL: 62, kneL: 26, armR: 14, elbR: 50, armL: -44, elbL: 46, abdR: 30, abdL: 34, y: -0.14 }],
    [1, { lean: 11, spine: 4, chest: 3, neck: -7, head: -6, hipR: -2, kneR: 88, hipL: 36, kneL: 20, ankL: 5, armR: 36, elbR: 92, armL: -40, elbL: 74, abdR: 14, abdL: 14, twist: 10, y: 0 }],
  ]),

  lazy: clip([
    [0, { lean: 10, spine: 4, neck: -8, head: -6, hipR: -22, kneR: 14, ankR: -32, hipL: 78, kneL: 80, armR: 50, elbR: 40, armL: -40, elbL: 60, abdR: 20, abdL: 24 }],
    [0.28, { lean: -14, side: -30, spine: 14, bend: 16, chest: 8, neck: 0, head: -2, hipR: 78, kneR: 30, outR: 18, hipL: 88, kneL: 46, armR: 24, elbR: 28, abdR: 62, armL: -8, elbL: 8, abdL: 22, y: -0.38, twist: 10 }],
    [0.52, { lean: -26, side: -38, spine: 18, bend: 22, chest: 10, hipR: 94, kneR: 8, outR: 14, ankR: -18, hipL: 96, kneL: 12, ankL: -18, armR: 40, elbR: 22, abdR: 82, armL: -26, elbL: 4, abdL: 20, y: -0.6, twist: 16 }],
    [0.78, { lean: 0, side: -12, spine: 10, bend: 8, chest: 6, hipR: 40, kneR: 60, outR: 4, hipL: 66, kneL: 18, ankL: 0, armR: 44, elbR: 48, abdR: 50, armL: -48, elbL: 30, abdL: 26, y: -0.3, twist: 12 }],
    [1, { lean: 11, side: 0, spine: 4, bend: 0, chest: 3, neck: -7, head: -6, hipR: -2, kneR: 88, hipL: 36, kneL: 20, ankL: 5, armR: 36, elbR: 92, abdR: 14, armL: -40, elbL: 74, abdL: 14, twist: 10, y: 0 }],
  ]),

  hop: clip([
    [0, { lean: 14, spine: 6, neck: -8, head: -6, hipR: -26, kneR: 10, ankR: -36, hipL: 88, kneL: 98, armR: 82, elbR: 60, armL: -44, elbL: 62, abdR: 14, abdL: 18, y: -0.04 }],
    [0.42, { lean: 34, spine: 18, chest: 8, hipR: 6, kneR: 84, ankR: -20, hipL: 118, kneL: 118, ankL: 6, armR: 58, elbR: 20, armL: 40, elbL: 26, abdR: 16, abdL: 22, y: -0.14 }],
    [0.74, { lean: 30, spine: 12, chest: 6, hipR: 46, kneR: 104, hipL: 72, kneL: 78, ankL: 14, armR: -10, elbR: 50, armL: 20, elbL: 60, y: -0.1 }],
    [1, { lean: 14, spine: 5, chest: 3, hipR: 60, kneR: 104, hipL: 10, kneL: 30, ankL: 16, armR: -20, elbR: 80, armL: 18, elbL: 90, y: -0.02 }],
  ]),

  climb: clip([
    [0, { x: -0.22, lean: 2, spine: -6, chest: -6, neck: -14, head: -14, hipR: -22, kneR: 14, ankR: -34, hipL: 98, kneL: 88, ankL: 20, armR: 128, elbR: 34, armL: 60, elbL: 60, abdR: 14, abdL: 18, y: -0.02 }],
    [0.17, { x: -0.3, lean: -4, spine: -4, chest: -6, hipR: 96, kneR: 92, ankR: 20, hipL: 14, kneL: 22, ankL: -20, armR: 92, elbR: 56, armL: 158, elbL: 18, bend: 6, y: -0.02 }],
    [0.34, { x: -0.3, lean: -4, hipR: 16, kneR: 22, ankR: -20, hipL: 100, kneL: 94, ankL: 20, armR: 172, elbR: 6, armL: 150, elbL: 24, bend: -6 }],
    [0.52, { x: -0.22, lean: 4, spine: 0, chest: 0, neck: -16, head: -14, hipR: 70, kneR: 92, ankR: 16, hipL: 30, kneL: 50, ankL: 0, armR: 160, elbR: 50, armL: 160, elbL: 52, bend: 0 }],
    [0.68, { x: -0.16, lean: 16, spine: 14, chest: 10, neck: -14, head: -10, hipR: 14, kneR: 44, ankR: -20, hipL: 82, kneL: 112, ankL: 10, armR: 64, elbR: 92, armL: 62, elbL: 94, abdR: 24, abdL: 24, y: 0.04 }],
    [0.82, { x: -0.1, lean: 44, spine: 20, chest: 10, neck: -22, head: -12, hipR: -2, kneR: 52, ankR: -26, hipL: 128, kneL: 128, ankL: 12, armR: 30, elbR: 24, armL: 28, elbL: 26, y: -0.04 }],
    [1, { x: 0, lean: 38, spine: 12, chest: 6, neck: -16, head: -10, hipR: -14, kneR: 26, ankR: -26, hipL: 92, kneL: 96, ankL: 12, armR: 40, elbR: 80, armL: -34, elbL: 70, y: -0.2, abdR: 14, abdL: 16 }],
  ]),

  ledge: clip([
    [0, { x: -0.16, lean: -6, spine: -4, neck: -16, head: -14, hipR: 24, kneR: 40, hipL: 52, kneL: 30, armR: 168, elbR: 8, armL: 166, elbL: 10, abdR: 10, abdL: 10 }],
    [0.16, { x: -0.36, lean: -20, spine: 4, chest: 4, hipR: 62, kneR: 40, ankR: 10, hipL: 74, kneL: 52, ankL: 10, armR: 172, elbR: 2, armL: 172, elbL: 4, y: -0.04 }],
    [0.36, { x: -0.3, lean: -4, spine: 0, chest: 0, hipR: 40, kneR: 66, hipL: 92, kneL: 98, ankL: 18, armR: 164, elbR: 34, armL: 164, elbL: 36 }],
    [0.6, { x: -0.16, lean: 16, spine: 14, chest: 10, hipR: 10, kneR: 40, ankR: -20, hipL: 84, kneL: 112, armR: 66, elbR: 94, armL: 64, elbL: 96, abdR: 24, abdL: 24, y: 0.04 }],
    [0.8, { x: -0.1, lean: 44, spine: 20, chest: 10, neck: -20, head: -10, hipR: -2, kneR: 52, hipL: 128, kneL: 128, armR: 30, elbR: 24, armL: 28, elbL: 26, y: -0.04 }],
    [1, { x: 0, lean: 36, spine: 12, chest: 6, neck: -14, head: -8, hipR: -14, kneR: 26, ankR: -26, hipL: 92, kneL: 96, ankL: 12, armR: 40, elbR: 80, armL: -34, elbL: 70, abdR: 14, abdL: 16, y: -0.2 }],
  ]),

  slam: clip([
    [0, { fit: 1, x: -0.12, lean: 4, spine: -4, chest: -6, neck: -6, head: -16, hipR: -8, kneR: 6, hipL: 14, kneL: 16, outR: 14, outL: 14, armR: 110, armL: 104, abdR: 66, abdL: 70, elbR: 30, elbL: 30, eyes: 0.5, brows: 1, mouth: 0.8 }],
    [0.2, { x: -0.16, lean: -3, head: -6, look: -52, hipR: 6, kneR: 24, hipL: 20, kneL: 36, armR: 120, armL: 116, abdR: 74, abdL: 78, eyes: -0.6, mouth: 0.4 }],
    [0.42, { x: -0.22, lean: -10, spine: 10, chest: 8, neck: 10, head: 4, look: -20, hipR: 30, kneR: 52, hipL: 38, kneL: 60, armR: 60, elbR: 70, armL: 50, elbL: 74, abdR: 40, abdL: 40, eyes: 0, brows: 0, mouth: 0.2 }],
  ]),

  hard: clip([
    [0, { fit: 1, lean: 24, spine: 18, chest: 12, hipR: 74, kneR: 92, hipL: 88, kneL: 98, armR: 70, elbR: 20, armL: 64, elbL: 24, abdR: 34, abdL: 34, brows: 1 }],
    [0.1, { lean: 46, spine: 30, chest: 18, neck: 10, head: 8, hipR: 108, kneR: 128, ankR: 16, hipL: 122, kneL: 130, ankL: 14, armR: 62, elbR: 4, armL: 58, elbL: 6, abdR: 26, abdL: 28, eyes: -0.7, mouth: 0.7 }],
    [0.3, { lean: 58, spine: 20, chest: 10, neck: -10, head: -8, hipR: 40, kneR: 90, ankR: -16, hipL: 112, kneL: 108, armR: 44, elbR: 10, armL: 10, elbL: 60, eyes: 0, mouth: 0.4 }],
    [0.48, { lean: 34, spine: 12, hipR: 70, kneR: 96, hipL: 14, kneL: 40, ankL: 10, armR: -10, elbR: 60, armL: 60, elbL: 40, abdR: 40, abdL: 44, lift: 0.01 }],
    [0.62, { lean: 20, spine: 6, chest: 4, hipR: 36, kneR: 22, hipL: -12, kneL: 74, armR: -34, elbR: 72, armL: 34, elbL: 90, abdR: 16, abdL: 16, mouth: 0, brows: 0 }],
  ]),

  trip: clip([
    [0, { fit: 0, lean: 22, spine: 2, hipR: -20, kneR: 40, hipL: 30, kneL: 60, armR: 40, elbR: 60, armL: 10, elbL: 60, abdR: 30, abdL: 30, eyes: 0.5, brows: 1.4, mouth: 0.9 }],
    [0.18, { spin: 28, lean: 34, spine: -8, chest: -10, neck: -20, head: -20, hipR: -30, kneR: 60, hipL: -14, kneL: 50, armR: 128, elbR: 14, armL: 112, elbL: 18, abdR: 34, abdL: 40, y: -0.1 }],
    [0.38, { fit: 0.8, spin: 96, lean: 20, spine: 20, chest: 14, neck: 24, head: 18, hipR: 40, kneR: 90, hipL: 58, kneL: 96, armR: 108, elbR: 46, armL: 96, elbL: 52, y: -0.4, eyes: -0.8 }],
    [0.58, { fit: 1, spin: 212, lean: 16, spine: 34, chest: 26, neck: 36, head: 24, hipR: 108, kneR: 118, hipL: 90, kneL: 104, armR: 60, elbR: 70, armL: 80, elbL: 50, y: 0 }],
    [0.76, { spin: 306, lean: 20, spine: 24, chest: 14, neck: 6, head: 2, hipR: 88, kneR: 116, hipL: 116, kneL: 100, armR: 30, elbR: 40, armL: 20, elbL: 60, abdR: 40, abdL: 44, eyes: 0 }],
    [0.9, { spin: 344, lean: 34, spine: 12, chest: 6, neck: -6, head: -4, hipR: 4, kneR: 60, hipL: 98, kneL: 94, armR: 60, elbR: 30, armL: -40, elbL: 40, mouth: 0.4 }],
    [1, { spin: 360, lean: 26, spine: 8, chest: 4, hipR: -14, kneR: 30, hipL: 70, kneL: 84, armR: 40, elbR: 80, armL: -34, elbL: 72, abdR: 18, abdL: 18, brows: 0, mouth: 0 }],
  ]),

  knock: clip([
    [0, { fit: 0.6, lean: -16, spine: -8, chest: -6, neck: -24, head: -20, hipR: 40, kneR: 40, hipL: 70, kneL: 50, armR: 50, elbR: 40, armL: 60, elbL: 30, abdR: 50, abdL: 50, eyes: 0.6, brows: 1.4, mouth: 1 }],
    [0.16, { fit: 0.9, lean: -78, spine: 2, chest: 0, neck: 10, head: 6, hipR: 76, kneR: 30, hipL: 92, kneL: 24, armR: 96, elbR: 20, armL: 110, elbL: 16, abdR: 62, abdL: 66, eyes: -0.85 }],
    [0.32, { fit: 1, lean: -88, spine: 10, chest: 10, neck: 22, head: 10, hipR: 48, kneR: 64, outR: 16, hipL: 30, kneL: 30, outL: 14, armR: 30, elbR: 24, abdR: 72, armL: 40, elbL: 20, abdL: 76, mouth: 0.6 }],
    [0.6, { lean: -84, spine: 16, chest: 14, neck: 26, head: 14, hipR: 56, kneR: 80, hipL: 26, kneL: 26, armR: 10, elbR: 60, armL: -10, elbL: 50, abdR: 50, abdL: 54, eyes: 0, mouth: 0.4 }],
    [0.8, { lean: -30, spine: 26, chest: 18, neck: 16, head: 6, hipR: 66, kneR: 118, hipL: 84, kneL: 104, outR: 4, outL: 4, armR: -40, elbR: 20, armL: 40, elbL: 40, abdR: 30, abdL: 30, brows: 0, mouth: 0.2 }],
  ]),

  flop: clip([
    [0, { fit: 0.7, spin: 0, lean: 60, spine: -6, chest: -8, neck: -26, head: -22, hipR: 10, kneR: 40, hipL: -10, kneL: 30, armR: 150, elbR: 20, armL: 140, elbL: 24, abdR: 34, abdL: 38, eyes: 0.6, brows: 1.5, mouth: 1 }],
    [0.13, { fit: 1, lean: 92, spine: -16, chest: -14, neck: -22, head: -18, hipR: -22, kneR: 92, hipL: -34, kneL: 112, armR: 156, elbR: 30, armL: 150, elbL: 34, abdR: 46, abdL: 50, eyes: -0.85 }],
    [0.4, { lean: 90, spine: -8, chest: -8, neck: -10, head: -8, hipR: -6, kneR: 34, hipL: -10, kneL: 50, armR: 140, elbR: 60, armL: 130, elbL: 70, eyes: -0.5, mouth: 0.4 }],
    [0.6, { lean: 62, spine: 14, chest: 6, neck: -20, head: -12, hipR: 96, kneR: 110, hipL: 20, kneL: 60, armR: 60, elbR: 16, armL: 56, elbL: 20, abdR: 24, abdL: 24, eyes: 0 }],
    [0.8, { lean: 34, spine: 10, chest: 4, neck: -10, head: -8, hipR: 88, kneR: 88, hipL: -14, kneL: 30, armR: -30, elbR: 70, armL: 40, elbL: 84, abdR: 16, abdL: 16, brows: 0, mouth: 0 }],
  ]),

  zip: clip([
    [0, { lean: -10, spine: -2, neck: -8, head: -6, hipR: 34, kneR: 50, hipL: 56, kneL: 40, armR: 172, elbR: 8, armL: 168, elbL: 10, abdR: 6, abdL: 6 }],
    [0.25, { lean: 16, spine: -6, chest: -4, hipR: -12, kneR: 50, hipL: 8, kneL: 66, armR: 176, elbR: 4, armL: 174, elbL: 4, mouth: 0.3 }],
    [0.7, { lean: -6, spine: 2, chest: 0, hipR: 30, kneR: 44, hipL: 48, kneL: 46, armR: 174, elbR: 6, armL: 172, elbL: 6 }],
    [1.3, { lean: 6, hipR: 6, kneR: 58, hipL: 26, kneL: 66 }],
    [2, { lean: 0, hipR: 16, kneR: 48, hipL: 36, kneL: 52 }],
  ]),

  swing: clip([
    [0, { lean: 6, spine: -10, chest: -10, neck: -4, head: -8, hipR: -18, kneR: 40, hipL: -10, kneL: 50, armR: 176, elbR: 4, armL: 176, elbL: 4, abdR: 4, abdL: 4 }],
    [0.4, { lean: 0, spine: 2, chest: 0, hipR: 14, kneR: 24, hipL: 20, kneL: 18, armR: 178, elbR: 2, armL: 178, elbL: 2 }],
    [0.75, { lean: -6, spine: 14, chest: 6, hipR: 70, kneR: 24, hipL: 78, kneL: 20, armR: 170, armL: 170 }],
    [1, { lean: 0, spine: 8, chest: 2, hipR: 46, kneR: 44, hipL: 70, kneL: 30, armR: 140, elbR: 10, armL: 136, elbL: 12, abdR: 20, abdL: 20 }],
  ]),

  front: clip([
    [0, { spin: 0, lean: 8, hipR: -20, kneR: 20, hipL: 60, kneL: 70, armR: 150, elbR: 20, armL: 140, elbL: 24, abdR: 20, abdL: 20, spine: 0, y: 0.04 }],
    [0.2, { spin: 40, spine: 24, chest: 18, neck: 24, head: 16, hipR: 70, kneR: 90, hipL: 92, kneL: 104, armR: 80, elbR: 60, armL: 78, elbL: 62, abdR: 16, abdL: 16, y: 0.1 }],
    [0.5, { spin: 180, spine: 34, chest: 24, neck: 30, head: 20, hipR: 118, kneR: 128, hipL: 122, kneL: 128, armR: 58, elbR: 84, armL: 58, elbL: 84, y: 0.14 }],
    [0.76, { spin: 298, spine: 24, chest: 14, neck: 12, head: 6, hipR: 84, kneR: 92, hipL: 100, kneL: 78, armR: 66, elbR: 44, armL: 60, elbL: 46, abdR: 34, abdL: 36, y: 0.08 }],
    [1, { spin: 360, lean: 8, spine: 6, chest: 2, neck: -2, head: -4, hipR: 6, kneR: 70, hipL: 44, kneL: 22, armR: 44, elbR: 34, armL: -20, elbL: 40, abdR: 50, abdL: 54, y: 0 }],
  ]),

  back: clip([
    [0, { spin: 0, lean: -6, spine: -10, chest: -12, neck: -14, head: -10, hipR: -22, kneR: 12, hipL: 70, kneL: 70, armR: 160, elbR: 10, armL: 160, elbL: 12, abdR: 18, abdL: 18, y: 0.04 }],
    [0.22, { spin: -58, spine: -4, chest: -6, neck: -20, head: -16, hipR: 40, kneR: 26, hipL: 104, kneL: 30, armR: 150, elbR: 14, armL: 146, elbL: 16, abdR: 34, abdL: 36, y: 0.12 }],
    [0.5, { spin: -184, spine: 0, chest: -4, neck: -14, head: -10, hipR: 6, kneR: 24, hipL: 88, kneL: 18, armR: 96, elbR: 20, armL: 80, elbL: 22, abdR: 66, abdL: 68, y: 0.16 }],
    [0.78, { spin: -306, spine: 12, chest: 4, neck: 0, head: 0, hipR: 64, kneR: 80, hipL: 84, kneL: 66, armR: 60, elbR: 30, armL: 40, elbL: 34, abdR: 56, abdL: 58, y: 0.06 }],
    [1, { spin: -360, lean: 8, spine: 6, chest: 2, hipR: 6, kneR: 70, hipL: 42, kneL: 22, armR: 40, elbR: 36, armL: -20, elbL: 42, abdR: 48, abdL: 50, y: 0 }],
  ]),

  spin: clip([
    [0, { lean: 12, whirl: 0, hipR: -24, kneR: 14, hipL: 72, kneL: 70, armR: 80, elbR: 40, armL: -40, elbL: 40, abdR: 40, abdL: 40, twist: 20, y: 0.03 }],
    [0.24, { lean: 58, whirl: 84, spine: -6, chest: -6, neck: -10, head: -8, hipR: -26, kneR: 10, outR: 18, hipL: 26, kneL: 16, outL: 24, armR: 84, elbR: 10, abdR: 76, armL: 60, elbL: 10, abdL: 80, y: 0.12 }],
    [0.52, { lean: 66, whirl: 190, hipR: -34, kneR: 8, outR: 26, hipL: 8, kneL: 10, outL: 28, armR: 30, elbR: 60, abdR: 30, armL: 30, elbL: 60, abdL: 30, y: 0.16 }],
    [0.78, { lean: 34, whirl: 302, spine: 4, chest: 2, hipR: 10, kneR: 36, outR: 8, hipL: 40, kneL: 34, outL: 8, armR: 50, elbR: 30, abdR: 60, armL: 20, elbL: 30, abdL: 64, y: 0.06 }],
    [1, { lean: 10, whirl: 360, spine: 5, hipR: 4, kneR: 74, outR: 0, hipL: 42, kneL: 22, outL: 0, armR: 40, elbR: 40, abdR: 44, armL: -20, elbL: 44, abdL: 48, twist: 8, y: 0 }],
  ]),

  doble: clip([
    [0, { spin: 0, lean: -6, spine: -12, chest: -12, neck: -16, head: -12, hipR: -24, kneR: 14, ankR: -34, hipL: 64, kneL: 60, armR: 164, elbR: 8, armL: 162, elbL: 10, abdR: 16, abdL: 16 }],
    [0.13, { spin: -52, spine: 10, chest: 2, neck: -10, head: -8, hipR: 72, kneR: 62, hipL: 96, kneL: 72, armR: 118, elbR: 24, armL: 112, elbL: 28, y: 0.1 }],
    [0.3, { spin: -250, spine: 32, chest: 22, neck: 26, head: 16, hipR: 120, kneR: 132, hipL: 124, kneL: 130, armR: 62, elbR: 78, armL: 62, elbL: 78, abdR: 14, abdL: 14, y: 0.16 }],
    [0.52, { spin: -520, spine: 32, chest: 22, neck: 24, head: 14, hipR: 118, kneR: 130, hipL: 122, kneL: 128, armR: 62, elbR: 80, armL: 60, elbL: 80, y: 0.16 }],
    [0.7, { spin: -664, spine: 4, chest: 0, neck: -6, head: -6, hipR: 34, kneR: 30, hipL: 60, kneL: 26, armR: 110, elbR: 12, armL: 96, elbL: 14, abdR: 66, abdL: 70, y: 0.08 }],
    [0.86, { spin: -712, spine: 8, chest: 4, neck: 6, head: 8, hipR: 20, kneR: 44, hipL: 50, kneL: 30, armR: 74, elbR: 20, armL: 40, elbL: 24, abdR: 78, abdL: 82, y: 0 }],
    [1, { spin: -720, lean: 8, spine: 14, chest: 6, neck: 10, head: 8, hipR: 34, kneR: 56, hipL: 54, kneL: 44, armR: 84, elbR: 26, armL: 70, elbL: 28, abdR: 50, abdL: 54 }],
  ]),

  despegue: clip([
    [0, { lean: 6, side: 26, spine: 6, hipR: 60, kneR: 84, hipL: 84, kneL: 96, armR: 60, elbR: 50, armL: -30, elbL: 40, abdR: 40, abdL: 40, whirl: 0 }],
    [0.12, { lean: -8, side: 34, spine: -10, chest: -10, neck: -12, head: -10, hipR: -20, kneR: 8, ankR: -36, hipL: 40, kneL: 40, armR: 158, elbR: 10, armL: 150, elbL: 12, abdR: 24, abdL: 26, spin: 0 }],
    [0.36, { side: 20, spin: -120, whirl: -90, spine: -4, chest: -6, neck: -16, hipR: 10, kneR: 14, outR: 16, hipL: 40, kneL: 20, outL: 18, armR: 96, elbR: 16, abdR: 74, armL: 84, elbL: 18, abdL: 78, y: 0.14 }],
    [0.6, { side: 4, spin: -262, whirl: -270, spine: 6, hipR: 40, kneR: 50, outR: 8, hipL: 66, kneL: 44, outL: 8, armR: 50, elbR: 60, abdR: 36, armL: 46, elbL: 62, abdL: 38, y: 0.14 }],
    [0.82, { side: 0, spin: -346, whirl: -356, spine: 6, neck: 4, head: 6, hipR: 14, kneR: 40, outR: 2, hipL: 48, kneL: 26, outL: 2, armR: 70, elbR: 24, abdR: 76, armL: 40, elbL: 26, abdL: 80, y: 0.02 }],
    [1, { spin: -360, whirl: -360, lean: 8, spine: 14, chest: 6, neck: 10, head: 8, hipR: 34, kneR: 54, hipL: 52, kneL: 44, armR: 84, elbR: 26, armL: 70, elbL: 28, abdR: 50, abdL: 54, y: 0 }],
  ]),

  estrella: clip([
    [0, { lean: -10, whirl: 0, spine: -8, chest: -6, hipR: 40, kneR: 40, hipL: 64, kneL: 44, armR: 170, elbR: 8, armL: 168, elbL: 10, abdR: 10, abdL: 10 }],
    [0.24, { lean: 4, whirl: 110, spine: -14, chest: -14, neck: -14, head: -12, hipR: -8, kneR: 6, outR: 46, hipL: -4, kneL: 6, outL: 46, armR: 60, elbR: 2, abdR: 112, armL: 60, elbL: 2, abdL: 112, mouth: 0.8, y: 0.06 }],
    [0.52, { lean: 6, whirl: 270, spine: -12, chest: -12, outR: 44, outL: 44, abdR: 104, abdL: 104, y: 0.08 }],
    [0.76, { lean: 4, whirl: 354, spine: 6, chest: 2, neck: 4, head: 6, hipR: 24, kneR: 40, outR: 10, hipL: 56, kneL: 30, outL: 8, armR: 70, elbR: 20, abdR: 80, armL: 50, elbL: 22, abdL: 84, y: 0 }],
    [1, { whirl: 360, lean: 8, spine: 14, chest: 6, neck: 10, head: 8, hipR: 34, kneR: 54, outR: 2, hipL: 52, kneL: 44, outL: 2, armR: 84, elbR: 26, armL: 70, elbL: 28, abdR: 50, abdL: 54, mouth: 0.2 }],
  ]),

  fall: clip([
    [0, { lean: 4, spine: -4, neck: 12, head: 10, hipR: 70, kneR: 70, hipL: -20, kneL: 40, armR: 150, elbR: 20, abdR: 50, armL: -30, elbL: 40, abdL: 60, eyes: 0.6, brows: 1.6, mouth: 1 }],
    [0.25, { hipR: 24, kneR: 26, hipL: 24, kneL: 84, armR: 60, elbR: 30, abdR: 86, armL: 60, elbL: 30, abdL: 86 }],
    [0.5, { hipR: -20, kneR: 40, hipL: 70, kneL: 70, armR: -30, elbR: 40, abdR: 60, armL: 150, elbL: 20, abdL: 50 }],
    [0.75, { hipR: 24, kneR: 84, hipL: 24, kneL: 26, armR: 60, elbR: 30, abdR: 86, armL: 60, elbL: 30, abdL: 86 }],
  ], { loop: true }),
}
