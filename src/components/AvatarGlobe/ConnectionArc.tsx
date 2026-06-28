import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Vector2, Vector3 } from 'three'
import { Line2, LineMaterial, LineSegmentsGeometry } from 'three-stdlib'
import { getAtmosphereFade } from './atmosphere'
import {
  CONNECTION_ARC_ANIMATION,
  CONNECTION_ARC_GRADIENT,
  getArcMaskAlpha,
} from './connectionArcShaders'
import { createArcPoints } from './latLng'
import type { Connection } from './types'

export type ConnectionArcProps = {
  connection: Connection
  radius: number
  opacity?: number
  getLayoutFade?: () => number
  getArcsActive?: () => boolean
  getArcsCycleStart?: () => number
}

type ArcSegment = {
  positions: number[]
  start: Vector3
  end: Vector3
  startProgress: number
  endProgress: number
}

function buildArcSegments(points: Vector3[]): ArcSegment[] {
  const lastIndex = points.length - 1
  const segments: ArcSegment[] = []

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i]!
    const end = points[i + 1]!

    segments.push({
      positions: [start.x, start.y, start.z, end.x, end.y, end.z],
      start,
      end,
      startProgress: i / lastIndex,
      endProgress: (i + 1) / lastIndex,
    })
  }

  return segments
}

export function ConnectionArc({
  connection,
  radius,
  opacity = 0.75,
  getLayoutFade,
  getArcsActive,
  getArcsCycleStart,
}: ConnectionArcProps) {
  const { camera, size } = useThree()
  const lineRef = useRef<Line2>(null)
  const geometryRef = useRef<LineSegmentsGeometry>(null)
  const materialRef = useRef<LineMaterial>(null)
  const startStrokeColor = useRef(new Color())
  const endStrokeColor = useRef(new Color())

  const points = useMemo(
    () => createArcPoints(connection.start, connection.end, radius, connection.altitude),
    [connection, radius],
  )

  const segments = useMemo(() => buildArcSegments(points), [points])
  const staticPositions = useMemo(
    () => segments.flatMap((segment) => segment.positions),
    [segments],
  )

  const gradientStart = useMemo(
    () => new Color(CONNECTION_ARC_GRADIENT.start),
    [],
  )
  const gradientEnd = useMemo(() => new Color(CONNECTION_ARC_GRADIENT.end), [])

  const line = useMemo(() => new Line2(), [])
  const geometry = useMemo(() => new LineSegmentsGeometry(), [])
  const material = useMemo(
    () =>
      new LineMaterial({
        color: 0xffffff,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        linewidth: CONNECTION_ARC_ANIMATION.lineWidth,
        resolution: new Vector2(1, 1),
      }),
    [],
  )

  useEffect(() => {
    lineRef.current = line
    geometryRef.current = geometry
    materialRef.current = material

    geometry.setPositions(staticPositions)
    line.computeLineDistances()

    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, line, material, staticPositions])

  useFrame(({ clock }) => {
    const lineObject = lineRef.current
    const geometryObject = geometryRef.current
    const materialObject = materialRef.current
    if (!lineObject || !geometryObject || !materialObject) return

    materialObject.resolution.set(
      Math.max(size.width, 1),
      Math.max(size.height, 1),
    )

    const colors: number[] = []
    let hasVisibleSegment = false

    const layoutFade = getLayoutFade?.() ?? 1
    const arcsActive = getArcsActive?.() ?? true

    if (!arcsActive) {
      lineObject.visible = false
      return
    }

    const cycleStart = getArcsCycleStart?.() ?? 0
    if (cycleStart < 0) {
      lineObject.visible = false
      return
    }

    const cycle =
      (clock.elapsedTime - cycleStart) * CONNECTION_ARC_ANIMATION.speed

    for (const segment of segments) {
      const startMask = getArcMaskAlpha(segment.startProgress, cycle)
      const endMask = getArcMaskAlpha(segment.endProgress, cycle)

      if (startMask <= 0 && endMask <= 0) {
        colors.push(0, 0, 0, 0, 0, 0, 0, 0)
        continue
      }

      hasVisibleSegment = true

      const startFade = getAtmosphereFade(segment.start, camera.position)
      const endFade = getAtmosphereFade(segment.end, camera.position)

      startStrokeColor.current
        .copy(gradientStart)
        .lerp(gradientEnd, segment.startProgress)
      endStrokeColor.current.copy(gradientStart).lerp(gradientEnd, segment.endProgress)

      colors.push(
        startStrokeColor.current.r,
        startStrokeColor.current.g,
        startStrokeColor.current.b,
        startMask * startFade * opacity * layoutFade,
        endStrokeColor.current.r,
        endStrokeColor.current.g,
        endStrokeColor.current.b,
        endMask * endFade * opacity * layoutFade,
      )
    }

    geometryObject.setColors(colors, 4)
    lineObject.visible = hasVisibleSegment
  })

  return (
    <primitive object={line} ref={lineRef} renderOrder={3}>
      <primitive object={geometry} attach="geometry" ref={geometryRef} />
      <primitive
        object={material}
        attach="material"
        ref={materialRef}
        vertexColors
        linewidth={CONNECTION_ARC_ANIMATION.lineWidth}
      />
    </primitive>
  )
}
