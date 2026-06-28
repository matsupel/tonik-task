import type { Camera } from 'three'
import { Vector3 } from 'three'

const projectedPoint = new Vector3()

export type ViewportSortItem = {
  id: string
  position: Vector3
}

export function getViewportX(position: Vector3, camera: Camera) {
  projectedPoint.copy(position).project(camera)
  return projectedPoint.x
}

export function sortIdsByViewportX(items: ViewportSortItem[], camera: Camera) {
  return [...items]
    .map(({ id, position }) => ({
      id,
      viewportX: getViewportX(position, camera),
    }))
    .sort((a, b) => a.viewportX - b.viewportX)
    .map(({ id }) => id)
}

export const ROW_LAYOUT = {
  distanceFromCamera: 1.55,
  spacing: 0.06,
  duration: 1.25,
  ease: 'power2.inOut',
} as const

const forward = new Vector3()
const right = new Vector3()
const center = new Vector3()

export function smoothstep01(t: number) {
  const clamped = Math.max(0, Math.min(1, t))
  return clamped * clamped * (3 - 2 * clamped)
}

export function getRowSpacing(
  _camera: Camera,
  _distance: number,
  _total: number,
  radius: number,
) {
  return ROW_LAYOUT.spacing * radius
}

export function getRowAvatarPosition(
  index: number,
  total: number,
  camera: Camera,
  radius: number,
  target = new Vector3(),
) {
  const distance = ROW_LAYOUT.distanceFromCamera * radius

  camera.getWorldDirection(forward)
  center.copy(camera.position).addScaledVector(forward, distance)

  right.crossVectors(forward, camera.up)

  if (right.lengthSq() < 1e-8) {
    right.set(1, 0, 0)
  } else {
    right.normalize()
  }

  const spacing = getRowSpacing(camera, distance, total, radius)
  const offset = (index - (total - 1) / 2) * spacing

  return target.copy(center).addScaledVector(right, offset)
}
