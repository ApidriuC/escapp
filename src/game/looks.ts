import type { Look } from '../render/character/body'
import type { TeamId } from '../sim/level'

const DENIM = 0x3a4c73, NAVY = 0x2a3040

export const HERO: Look = {
  height: 1, girth: 0,
  top: { kind: 'hoodie', color: 0xe8ad2f, trim: 0xe07b2e, inner: 0xffffff },
  legs: DENIM,
  shoes: { color: 0xf4f0e8, sole: 0xd0453a, accent: 0xd0453a },
  skin: 0xe3a27a,
  hair: { kind: 'messy', color: 0x3a2823 },
  glasses: 0x26242a,
  extras: ['headphones', 'pack', 'badge'],
}

export const TEAMS: Record<TeamId, Look[]> = {
  th: [
    {
      height: 0.98, girth: 0,
      top: { kind: 'blazer', color: 0xc2453c, trim: 0x7d2530, inner: 0xffffff },
      legs: 0x3d3442, shoes: { color: 0xffffff, sole: 0xe8b33f, accent: 0xe8b33f },
      skin: 0xf0b48c, hair: { kind: 'bob', color: 0x7a2f1d }, lips: 0xa83a45, extras: ['clipboard', 'badge'],
    },
    {
      height: 1.05, girth: 0.03,
      top: { kind: 'polo', color: 0x3f6f9a, trim: 0xf0c23c, inner: 0xffffff },
      legs: 0x35384c, shoes: { color: 0xf0c23c, sole: 0xffffff, accent: 0xc2453c },
      skin: 0xb5734a, hair: { kind: 'cap', color: 0xc2453c, accent: 0xf0c23c }, beard: true, extras: ['whistle', 'megaphone'],
    },
    {
      height: 0.93, girth: 0.012,
      top: { kind: 'turtleneck', color: 0xf0c23c, trim: 0xe07b2e, inner: 0xffffff },
      legs: 0x6a3a45, shoes: { color: 0xc2453c, sole: 0xffffff, accent: 0xffffff },
      skin: 0x8a5233, hair: { kind: 'party', color: 0x241d1c, accent: 0x4fa3a8 }, lips: 0x7d2530, extras: ['confetti'],
    },
  ],
  po: [
    {
      height: 1.03, girth: 0,
      top: { kind: 'turtleneck', color: 0x2e2c33, trim: 0x4fa3a8, inner: 0xffffff },
      legs: 0x3f62a0, shoes: { color: 0xffffff, sole: 0x4fa3a8, accent: 0x4fa3a8 },
      skin: 0xf2bd98, hair: { kind: 'bald', color: 0x3a2a22 }, beard: true, glasses: 0xf4f0e8, extras: ['notes', 'tablet'],
    },
    {
      height: 0.97, girth: 0,
      top: { kind: 'blazer', color: 0x3d8fa0, trim: 0x2c6272, inner: 0xf0c23c },
      legs: NAVY, shoes: { color: 0xe09a40, sole: 0xffffff, accent: 0xffffff },
      skin: 0xc98a5e, hair: { kind: 'tail', color: 0x2b2024, accent: 0xe09a40 }, lips: 0xa8404a, extras: ['notes', 'badge'],
    },
    {
      height: 1, girth: 0.055,
      top: { kind: 'hoodie', color: 0xffffff, trim: 0x3d8fa0, inner: 0xffffff },
      legs: 0x3a3f66, shoes: { color: 0x3d8fa0, sole: 0xffffff, accent: 0xf0c23c },
      skin: 0x7b4a2e, hair: { kind: 'curly', color: 0x2b211f }, glasses: 0xe09a40, extras: ['notes'],
    },
  ],
  qa: [
    {
      height: 0.99, girth: 0,
      top: { kind: 'coat', color: 0xeef3ee, trim: 0xa9cdbb, inner: 0x3f8a62 },
      legs: 0x22403a, shoes: { color: 0x4caf78, sole: 0xffffff, accent: 0x357a56 },
      skin: 0xd99a72, hair: { kind: 'bun', color: 0x5b2a16 }, glasses: 0x26242a, extras: ['magnifier', 'pen'],
    },
    {
      height: 1.07, girth: 0,
      top: { kind: 'coat', color: 0xeef3ee, trim: 0xa9cdbb, inner: 0x3f6f9a },
      legs: 0x35384c, shoes: { color: 0xffffff, sole: 0x4caf78, accent: 0x4caf78 },
      skin: 0xf3c7a4, hair: { kind: 'short', color: 0xc4512a }, glasses: 0x4caf78, extras: ['net'],
    },
    {
      height: 0.94, girth: 0.03,
      top: { kind: 'coat', color: 0xeef3ee, trim: 0xa9cdbb, inner: 0xe07b2e },
      legs: 0x35384c, shoes: { color: 0xe07b2e, sole: 0xffffff, accent: 0xffffff },
      skin: 0x6e4126, hair: { kind: 'curly', color: 0x181514 }, lips: 0x8c1c3c, extras: ['clipboard', 'pen'],
    },
  ],
}
