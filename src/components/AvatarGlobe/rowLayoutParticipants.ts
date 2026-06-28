import type { Camera } from 'three'
import type { Vector3 } from 'three'
import { getAtmosphereFade, isOnFrontHemisphere } from './atmosphere'
import { latLngToVector3 } from './latLng'
import { sortIdsByViewportX } from './avatarGlobeLayout'
import type { Avatar } from './types'

const SURFACE_OFFSET = 0.01

export function isAvatarInFront(position: Vector3, camera: Camera) {
  return (
    isOnFrontHemisphere(position, camera.position) &&
    getAtmosphereFade(position, camera.position) > 0.05
  )
}

export function getFrontHemisphereAvatarIds(
  avatars: Avatar[],
  camera: Camera,
  radius: number,
) {
  const visible = avatars
    .map((avatar) => ({
      id: avatar.id,
      position: latLngToVector3(
        avatar.lat,
        avatar.lng,
        radius + SURFACE_OFFSET,
      ),
    }))
    .filter(({ position }) => isAvatarInFront(position, camera))

  return sortIdsByViewportX(visible, camera)
}

export function getVisibleRowParticipantIds(
  avatars: Avatar[],
  camera: Camera,
  radius: number,
) {
  return getFrontHemisphereAvatarIds(
    avatars.filter((avatar) => !avatar.dot),
    camera,
    radius,
  )
}
