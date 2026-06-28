import { Quaternion, Vector3 } from 'three'
import type { LatLng } from './types'

const DEG = Math.PI / 180
const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2
const SLERP_AXIS = new Vector3(0, 0, 1)
const qStart = new Quaternion()
const qEnd = new Quaternion()
const qMix = new Quaternion()

function slerpUnitVectors(
  start: Vector3,
  end: Vector3,
  t: number,
  target = new Vector3(),
) {
  qStart.setFromUnitVectors(SLERP_AXIS, start)
  qEnd.setFromUnitVectors(SLERP_AXIS, end)
  qMix.slerpQuaternions(qStart, qEnd, t)
  return target.copy(SLERP_AXIS).applyQuaternion(qMix)
}

function pseudoRandom(index: number, channel: number) {
  return Math.abs(Math.sin((index + 1) * (channel + 1) * 12.9898) * 43758.5453) % 1
}

function vectorToLatLng(point: Vector3): LatLng {
  return {
    lat: Math.asin(point.y) * (180 / Math.PI),
    lng: Math.atan2(point.z, point.x) * (180 / Math.PI),
  }
}

export function fibonacciLatLng(index: number, total: number): LatLng {
  const theta = (2 * Math.PI * index) / GOLDEN_RATIO
  const phi = Math.acos(1 - (2 * (index + 0.5)) / total)

  return {
    lat: 90 - (phi * 180) / Math.PI,
    lng: ((((theta * 180) / Math.PI) % 360) + 360) % 360 - 180,
  }
}

function minimumSeparationRadians(count: number) {
  return 2 * Math.asin(Math.sqrt(1 / (count * 0.52)))
}

function applyOrganicJitter(
  surface: Vector3,
  index: number,
  jitterDegrees: number,
  channelOffset = 0,
  target = new Vector3(),
) {
  const magnitude =
    pseudoRandom(index, 1 + channelOffset) *
    jitterDegrees *
    DEG *
    (0.12 + pseudoRandom(index, 2 + channelOffset) * 0.88)
  const heading = pseudoRandom(index, 3 + channelOffset) * Math.PI * 2
  const axis = new Vector3(
    pseudoRandom(index, 5 + channelOffset) - 0.5,
    pseudoRandom(index, 6 + channelOffset) - 0.5,
    pseudoRandom(index, 7 + channelOffset) - 0.5,
  ).normalize()
  const tangent = new Vector3().crossVectors(axis, surface)

  if (tangent.lengthSq() < 0.0001) {
    tangent.set(1, 0, 0).cross(surface)
  }

  tangent.normalize()
  const bitangent = new Vector3().crossVectors(surface, tangent).normalize()

  return target
    .copy(surface)
    .add(
      tangent
        .multiplyScalar(Math.cos(heading) * magnitude)
        .add(bitangent.multiplyScalar(Math.sin(heading) * magnitude)),
    )
    .normalize()
}

function repelPoints(points: Vector3[], minAngle: number, iterations: number) {
  const axis = new Vector3()
  const count = points.length

  for (let iteration = 0; iteration < iterations; iteration++) {
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const a = points[i]!
        const b = points[j]!
        const dot = Math.max(-1, Math.min(1, a.dot(b)))
        const angle = Math.acos(dot)

        if (angle >= minAngle) continue

        axis.crossVectors(a, b)

        if (axis.lengthSq() < 1e-8) continue

        axis.normalize()
        const push = (minAngle - angle) * 0.38
        a.applyAxisAngle(axis, -push)
        b.applyAxisAngle(axis, push)
        a.normalize()
        b.normalize()
      }
    }
  }
}

export function generateSpreadOrganicLatLngs(
  count: number,
  options?: {
    minSeparationScale?: number
    repulsionIterations?: number
    jitterDegrees?: number
    secondaryJitterScale?: number
  },
): LatLng[] {
  const {
    minSeparationScale = 0.94,
    repulsionIterations = 28,
    jitterDegrees = 11,
    secondaryJitterScale = 0.55,
  } = options ?? {}

  const points = Array.from({ length: count }, (_, index) => {
    const indexWander = (pseudoRandom(index, 0) - 0.5) * 1.1
    const { lat, lng } = fibonacciLatLng(index + indexWander, count)
    return latLngToUnitVector(lat, lng)
  })

  const minAngle = minimumSeparationRadians(count) * minSeparationScale
  repelPoints(points, minAngle, repulsionIterations)

  for (let index = 0; index < count; index++) {
    points[index] = applyOrganicJitter(points[index]!, index, jitterDegrees, 0)
    points[index] = applyOrganicJitter(
      points[index]!,
      index,
      jitterDegrees * secondaryJitterScale,
      10,
    )
  }

  repelPoints(points, minAngle, 10)

  return points.map((point) => vectorToLatLng(point))
}

export function latLngToVector3(
  lat: number,
  lng: number,
  radius: number,
  target = new Vector3(),
) {
  const latRad = lat * DEG
  const lngRad = lng * DEG

  return target.set(
    radius * Math.cos(latRad) * Math.cos(lngRad),
    radius * Math.sin(latRad),
    radius * Math.cos(latRad) * Math.sin(lngRad),
  )
}

export function latLngToUnitVector(
  lat: number,
  lng: number,
  target = new Vector3(),
) {
  return latLngToVector3(lat, lng, 1, target).normalize()
}

export function createArcPoints(
  start: LatLng,
  end: LatLng,
  radius: number,
  altitude: number,
  segments = 64,
) {
  const startDir = latLngToUnitVector(start.lat, start.lng)
  const endDir = latLngToUnitVector(end.lat, end.lng)
  const points: Vector3[] = []

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const dir = slerpUnitVectors(startDir, endDir, t)
    const lift = altitude * Math.sin(Math.PI * t)
    points.push(dir.multiplyScalar(radius + lift))
  }

  return points
}
