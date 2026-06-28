import { OrbitControls } from '@react-three/drei'
import { Suspense, useCallback, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { COMMUNITY_SPHERE_CAMERA } from '../CommunitySphere/communitySphereCamera'
import { AvatarGlobeIntroProvider, useAvatarGlobeIntro } from './AvatarGlobeIntroContext'
import { AvatarGlobeLayoutProvider, useAvatarGlobeLayout } from './AvatarGlobeLayoutContext'
import { AtmosphereShell } from './AtmosphereShell'
import { AvatarMarker } from './AvatarMarker'
import { ConnectionArc } from './ConnectionArc'
import { GlobeWavyMesh } from './GlobeWavyMesh'
import {
  readAvatarGlobeSceneProgress,
} from './avatarGlobeScroll'
import { smoothstep01 } from './avatarGlobeLayout'
import { getFrontHemisphereAvatarIds, getVisibleRowParticipantIds } from './rowLayoutParticipants'
import { ATMOSPHERE } from './atmosphere'
import type { Avatar, Connection } from './types'
import type { RefObject } from 'react'

const cameraOffset = new Vector3()

export type AvatarGlobeRowLayoutRef = {
  enterRow: () => void
  exitRow: () => void
  hideOverlay: () => void
  playIntro: () => void
  showOverlay: () => void
}

export type AvatarGlobeSceneProps = {
  avatars: Avatar[]
  connections: Connection[]
  radius?: number
  embedded?: boolean
  containerRef?: RefObject<HTMLElement | null>
  rowLayoutRef?: RefObject<AvatarGlobeRowLayoutRef | null>
  autoPlayIntro?: boolean
}

function ConnectionArcs({
  connections,
  radius,
}: {
  connections: Connection[]
  radius: number
}) {
  const { rowProgress } = useAvatarGlobeLayout()
  const { arcsActive, arcsCycleStart } = useAvatarGlobeIntro()
  const wasArcsActiveRef = useRef(false)

  useFrame(({ clock }) => {
    const active = arcsActive.value > 0

    if (active && !wasArcsActiveRef.current) {
      arcsCycleStart.value = clock.elapsedTime
    }

    wasArcsActiveRef.current = active
  })

  return connections.map((connection, index) => (
    <ConnectionArc
      key={`connection-${index}`}
      connection={connection}
      radius={radius}
      getLayoutFade={() => 1 - smoothstep01(rowProgress.value)}
      getArcsActive={() => arcsActive.value > 0}
      getArcsCycleStart={() => arcsCycleStart.value}
    />
  ))
}

function IntroBridge({
  avatars,
  radius,
  rowLayoutRef,
  autoPlayIntro = false,
  embedded = false,
}: {
  avatars: Avatar[]
  radius: number
  rowLayoutRef?: RefObject<AvatarGlobeRowLayoutRef | null>
  autoPlayIntro?: boolean
  embedded?: boolean
}) {
  const { camera } = useThree()
  const {
    hideOverlay,
    playIntro,
    showOverlay,
    updateIntroOrder,
  } = useAvatarGlobeIntro()
  const { enterRowLayout, exitRowLayout } = useAvatarGlobeLayout()

  const runIntro = useCallback(() => {
    playIntro(getFrontHemisphereAvatarIds(avatars, camera, radius))
  }, [avatars, camera, playIntro, radius])

  const runShowOverlay = useCallback(() => {
    const orderedIds = getFrontHemisphereAvatarIds(avatars, camera, radius)
    updateIntroOrder(orderedIds)
    showOverlay(orderedIds)
  }, [avatars, camera, radius, showOverlay, updateIntroOrder])

  const enterRow = useCallback(() => {
    enterRowLayout(getVisibleRowParticipantIds(avatars, camera, radius))
  }, [avatars, camera, enterRowLayout, radius])

  const exitRow = useCallback(() => {
    exitRowLayout()
  }, [exitRowLayout])

  useFrame(() => {
    if (!embedded) return

    const orderedIds = getFrontHemisphereAvatarIds(avatars, camera, radius)
    updateIntroOrder(orderedIds)
  })

  useEffect(() => {
    if (!rowLayoutRef) return

    rowLayoutRef.current = {
      enterRow,
      exitRow,
      hideOverlay,
      playIntro: runIntro,
      showOverlay: runShowOverlay,
    }

    return () => {
      if (rowLayoutRef.current?.showOverlay === runShowOverlay) {
        rowLayoutRef.current = null
      }
    }
  }, [enterRow, exitRow, hideOverlay, runIntro, runShowOverlay, rowLayoutRef])

  useEffect(() => {
    if (!autoPlayIntro) return

    const frame = requestAnimationFrame(() => {
      runIntro()
    })

    return () => cancelAnimationFrame(frame)
  }, [autoPlayIntro, runIntro])

  return null
}

function AvatarGlobeSceneContent({
  avatars,
  connections,
  radius = 1,
  embedded = false,
  containerRef,
  rowLayoutRef,
  autoPlayIntro = false,
}: AvatarGlobeSceneProps) {
  const { scene, camera } = useThree()
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const { rowProgress } = useAvatarGlobeLayout()

  useEffect(() => {
    scene.background = embedded ? null : new Color(ATMOSPHERE.backgroundColor)
  }, [embedded, scene])

  useFrame(() => {
    const controls = controlsRef.current
    const perspectiveCamera = camera as PerspectiveCamera

    if (embedded) {
      const progress = readAvatarGlobeSceneProgress(containerRef?.current ?? null)
      const distance = MathUtils.lerp(
        COMMUNITY_SPHERE_CAMERA.maxDistance,
        COMMUNITY_SPHERE_CAMERA.minDistance,
        progress,
      )

      controls?.target.set(0, 0, 0)
      cameraOffset.copy(perspectiveCamera.position)

      if (controls) {
        cameraOffset.sub(controls.target)
      }

      if (cameraOffset.lengthSq() > 1e-6) {
        cameraOffset.setLength(distance)
        perspectiveCamera.position.copy(controls!.target).add(cameraOffset)
      } else {
        perspectiveCamera.position.set(0, 0, distance)
      }

      perspectiveCamera.updateProjectionMatrix()

      if (controls) {
        controls.minDistance = distance
        controls.maxDistance = distance
        controls.update()
      }
    }

    if (controls) {
      controls.autoRotate = !embedded && rowProgress.value <= 0
      controls.enableRotate = rowProgress.value <= 0
    }
  })

  return (
    <>
      <IntroBridge
        avatars={avatars}
        radius={radius}
        rowLayoutRef={rowLayoutRef}
        autoPlayIntro={autoPlayIntro}
        embedded={embedded}
      />

      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 2, 3]} intensity={1.2} />
      <directionalLight position={[-3, -1, -2]} intensity={0.35} />

      <GlobeWavyMesh radius={radius} />
      <AtmosphereShell radius={radius} />

      <ConnectionArcs connections={connections} radius={radius} />

      <Suspense fallback={null}>
        {avatars.map((avatar) => (
          <AvatarMarker
            key={avatar.id}
            avatar={avatar}
            radius={radius}
            dot={avatar.dot}
            embedded={embedded}
            containerRef={containerRef}
          />
        ))}
      </Suspense>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        enablePan={false}
        enableZoom={!embedded}
        dampingFactor={0.08}
        minDistance={
          embedded ? COMMUNITY_SPHERE_CAMERA.maxDistance : radius * 1.8
        }
        maxDistance={
          embedded ? COMMUNITY_SPHERE_CAMERA.maxDistance : radius * 4.5
        }
        autoRotate={!embedded}
        autoRotateSpeed={0.35}
      />
    </>
  )
}

export function AvatarGlobeScene({ avatars, ...props }: AvatarGlobeSceneProps) {
  return (
    <AvatarGlobeIntroProvider avatars={avatars}>
      <AvatarGlobeLayoutProvider>
        <AvatarGlobeSceneContent avatars={avatars} {...props} />
      </AvatarGlobeLayoutProvider>
    </AvatarGlobeIntroProvider>
  )
}
