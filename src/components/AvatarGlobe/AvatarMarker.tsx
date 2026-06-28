import { Html, Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Vector3 } from 'three'
import { useAvatarGlobeIntro } from './AvatarGlobeIntroContext'
import { useAvatarGlobeLayout } from './AvatarGlobeLayoutContext'
import { getAtmosphereFade } from './atmosphere'
import {
  getRowAvatarPosition,
  smoothstep01,
} from './avatarGlobeLayout'
import {
  offsetPositionByScreenPixels,
  readCommunitySphereContentHeight,
} from './avatarGlobeScroll'
import { latLngToVector3 } from './latLng'
import { isAvatarInFront } from './rowLayoutParticipants'
import type { Avatar } from './types'
import type { RefObject } from 'react'
import './AvatarMarker.css'

const SURFACE_OFFSET = 0.01

const rowPosition = new Vector3()
const currentPosition = new Vector3()

export type AvatarMarkerProps = {
  avatar: Avatar
  radius: number
  dot?: boolean
  embedded?: boolean
  containerRef?: RefObject<HTMLElement | null>
}

export function AvatarMarker({
  avatar,
  radius,
  dot = false,
  embedded = false,
  containerRef,
}: AvatarMarkerProps) {
  const groupRef = useRef<Group>(null)
  const markerRef = useRef<HTMLDivElement>(null)
  const { rowProgress, rowParticipants } = useAvatarGlobeLayout()
  const { getAvatarReveal, getIntroOrder } = useAvatarGlobeIntro()
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null)

  const spherePos = useMemo(
    () => latLngToVector3(avatar.lat, avatar.lng, radius + SURFACE_OFFSET),
    [avatar.lat, avatar.lng, radius],
  )

  useEffect(() => {
    if (!embedded) return

    const scene = containerRef?.current?.closest('.community-sphere__scene')
    setPortalTarget(scene instanceof HTMLElement ? scene : null)
  }, [containerRef, embedded])

  useFrame(({ camera }) => {
    const group = groupRef.current
    const marker = markerRef.current
    if (!group || !marker) return

    const progress = smoothstep01(rowProgress.value)
    const rowIndex = rowParticipants.indexById.get(avatar.id)
    const isRowParticipant = !dot && rowIndex !== undefined
    const rowTotal = rowParticipants.ids.length

    if (isRowParticipant && rowTotal > 0) {
      getRowAvatarPosition(
        rowIndex,
        rowTotal,
        camera,
        radius,
        rowPosition,
      )

      offsetPositionByScreenPixels(
        rowPosition,
        camera,
        readCommunitySphereContentHeight(containerRef?.current ?? null),
        rowPosition,
      )
    }

    if (!isRowParticipant || progress <= 0) {
      currentPosition.copy(spherePos)
    } else if (progress >= 1) {
      currentPosition.copy(rowPosition)
    } else {
      currentPosition.lerpVectors(spherePos, rowPosition, progress)
    }

    group.position.copy(currentPosition)

    const atmosphereReveal = getAtmosphereFade(spherePos, camera.position)
    const inFront = isAvatarInFront(spherePos, camera)
    marker.classList.toggle('in-front', inFront)

    const introOrder = getIntroOrder(avatar.id)
    if (introOrder >= 0) {
      marker.style.setProperty('--intro-order', String(introOrder))
    } else {
      marker.style.removeProperty('--intro-order')
    }

    const baseReveal = dot
      ? atmosphereReveal * (1 - progress)
      : isRowParticipant
        ? atmosphereReveal + progress * (1 - atmosphereReveal)
        : atmosphereReveal

    if (embedded) {
      marker.style.setProperty('--progress-reveal', String(baseReveal))

      if (isRowParticipant && progress > 0) {
        marker.style.setProperty('--order', String(rowIndex + 1))
      } else {
        marker.style.removeProperty('--order')
      }

      return
    }

    const introReveal = inFront ? getAvatarReveal(avatar.id) : 1
    marker.style.setProperty(
      '--progress-reveal',
      String(baseReveal * introReveal),
    )

    if (isRowParticipant && progress > 0) {
      marker.style.setProperty('--order', String(rowIndex + 1))
    } else {
      marker.style.removeProperty('--order')
    }
  })

  return (
    <group ref={groupRef}>
      <Billboard follow>
        <Html
          center
          zIndexRange={[100, 0]}
          style={{ pointerEvents: 'none' }}
          portal={portalTarget ? { current: portalTarget } : undefined}
        >
          <div
            ref={markerRef}
            className={`avatar-marker${dot ? ' avatar-marker--dot' : ''}`}
          >
            {dot ? (
              <div className="avatar-marker__dot" />
            ) : (
              <div className="avatar-marker__media">
                <img
                  className="avatar-marker__image"
                  src={avatar.image}
                  alt=""
                  draggable={false}
                />
              </div>
            )}
          </div>
        </Html>
      </Billboard>
    </group>
  )
}
