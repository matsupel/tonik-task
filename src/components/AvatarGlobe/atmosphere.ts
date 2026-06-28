import { Color, Vector3 } from 'three'

export const ATMOSPHERE = {
  backgroundColor: '#000000',
  shellScale: 1.4,
  shellDensity: 0.95,
  shellPower: 2.1,
  fadeStart: 0.42,
  fadeEnd: -0.08,
} as const

const viewDir = new Vector3()
const normal = new Vector3()

export function getAtmosphereFade(
  point: Vector3,
  cameraPosition: Vector3,
): number {
  viewDir.copy(cameraPosition).sub(point).normalize()
  normal.copy(point).normalize()

  const viewDot = normal.dot(viewDir)
  const range = ATMOSPHERE.fadeStart - ATMOSPHERE.fadeEnd
  const t = (viewDot - ATMOSPHERE.fadeEnd) / range
  const clamped = Math.max(0, Math.min(1, t))

  return clamped * clamped * (3 - 2 * clamped)
}

export function isOnFrontHemisphere(
  point: Vector3,
  cameraPosition: Vector3,
): boolean {
  viewDir.copy(cameraPosition).sub(point).normalize()
  normal.copy(point).normalize()

  return normal.dot(viewDir) > 0
}

export function getAtmosphereColor(color: Color, fade: number, alpha: number) {
  return {
    r: color.r * fade * alpha,
    g: color.g * fade * alpha,
    b: color.b * fade * alpha,
  }
}
