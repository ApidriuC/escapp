import { Quaternion, Vector3 } from 'three'
import type { Corner } from './surfaceNets'

export type BoneName =
  | 'hips' | 'spine' | 'chest' | 'neck' | 'head' | 'jaw' | 'eyes' | 'brows' | 'hood' | 'pack' | 'badge' | 'tail'
  | 'armR' | 'foreR' | 'handR' | 'armL' | 'foreL' | 'handL'
  | 'thighR' | 'shinR' | 'footR' | 'toeR' | 'thighL' | 'shinL' | 'footL' | 'toeL'

// Mira hacia +x con el lado derecho en +z. Las mangas se esculpen abiertas a 45 grados.
export const SHOULDER: Corner = [-0.012, 1.385, 0.17]
export const ELBOW: Corner = [-0.014, 1.194, 0.361]
export const WRIST: Corner = [0, 1.014, 0.541]
export const HIP: Corner = [0, 0.915, 0.09]
export const KNEE: Corner = [0.012, 0.505, 0.096]
export const ANKLE: Corner = [-0.012, 0.1, 0.1]
export const TOE: Corner = [0.105, 0.035, 0.106]

const left = ([x, y, z]: Corner): Corner => [x, y, -z]

export const BONES: { name: BoneName; parent: BoneName | null; at: Corner }[] = [
  { name: 'hips', parent: null, at: [0, 0.95, 0] },
  { name: 'spine', parent: 'hips', at: [0, 1.05, 0] },
  { name: 'chest', parent: 'spine', at: [0, 1.2, 0] },
  { name: 'neck', parent: 'chest', at: [-0.012, 1.43, 0] },
  { name: 'head', parent: 'neck', at: [0.006, 1.51, 0] },
  { name: 'jaw', parent: 'head', at: [0.092, 1.553, 0] },
  { name: 'eyes', parent: 'head', at: [0.1, 1.636, 0] },
  { name: 'brows', parent: 'head', at: [0.107, 1.682, 0] },
  { name: 'hood', parent: 'chest', at: [-0.085, 1.43, 0] },
  { name: 'pack', parent: 'chest', at: [-0.13, 1.38, 0] },
  { name: 'badge', parent: 'chest', at: [0.135, 1.27, 0] },
  { name: 'tail', parent: 'head', at: [-0.1, 1.68, 0] },
  { name: 'armR', parent: 'chest', at: SHOULDER },
  { name: 'foreR', parent: 'armR', at: ELBOW },
  { name: 'handR', parent: 'foreR', at: WRIST },
  { name: 'armL', parent: 'chest', at: left(SHOULDER) },
  { name: 'foreL', parent: 'armL', at: left(ELBOW) },
  { name: 'handL', parent: 'foreL', at: left(WRIST) },
  { name: 'thighR', parent: 'hips', at: HIP },
  { name: 'shinR', parent: 'thighR', at: KNEE },
  { name: 'footR', parent: 'shinR', at: ANKLE },
  { name: 'toeR', parent: 'footR', at: TOE },
  { name: 'thighL', parent: 'hips', at: left(HIP) },
  { name: 'shinL', parent: 'thighL', at: left(KNEE) },
  { name: 'footL', parent: 'shinL', at: left(ANKLE) },
  { name: 'toeL', parent: 'footL', at: left(TOE) },
]

export const boneIndex = (name: BoneName) => BONES.findIndex((b) => b.name === name)

const X = new Vector3(1, 0, 0)
export const ARM_REST = {
  R: new Quaternion().setFromAxisAngle(X, Math.PI / 4),
  L: new Quaternion().setFromAxisAngle(X, -Math.PI / 4),
}
