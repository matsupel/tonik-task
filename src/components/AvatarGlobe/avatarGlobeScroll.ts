import type { Camera } from 'three'
import { Vector3 } from 'three'

const DEG = Math.PI / 180
const projectedNdc = new Vector3()

export function readAvatarGlobeSceneProgress(container: HTMLElement | null) {
  const scene = container?.closest('.community-sphere__scene')
  if (!scene) return 0

  const value = getComputedStyle(scene)
    .getPropertyValue('--progress-scroll')
    .trim()

  return Number.parseFloat(value) || 0
}

export function readCommunitySphereContentHeight(container: HTMLElement | null) {
  const view = container?.closest('.community-sphere__view')
  if (!view) return 0

  const value = getComputedStyle(view).getPropertyValue('--content-height').trim()

  return Number.parseFloat(value) || 0
}

export function pixelsToWorldAtDistance(
  pixels: number,
  camera: Camera,
  distance: number,
) {
  if (pixels <= 0) return 0

  const perspectiveCamera = camera as Camera & { fov?: number }
  const vFov = (perspectiveCamera.fov ?? 45) * DEG
  const visibleHeight = 2 * distance * Math.tan(vFov / 2)

  return (pixels / window.innerHeight) * visibleHeight
}

/** Shifts a world position down by screen pixels at its current depth. */
export function offsetPositionByScreenPixels(
  position: Vector3,
  camera: Camera,
  pixelsDown: number,
  target = new Vector3(),
) {
  if (pixelsDown <= 0) {
    return target.copy(position)
  }

  projectedNdc.copy(position).project(camera)
  projectedNdc.y -= (pixelsDown / window.innerHeight) * 2

  return target.copy(projectedNdc).unproject(camera)
}
