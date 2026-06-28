import avatar1 from '@assets/avatar_1.png'
import avatar2 from '@assets/avatar_2.png'
import avatar3 from '@assets/avatar_3.png'
import avatar4 from '@assets/avatar_4.png'
import avatar5 from '@assets/avatar_5.png'
import { fibonacciLatLng, generateSpreadOrganicLatLngs } from './latLng'

const AVATAR_IMAGES = [avatar1, avatar2, avatar3, avatar4, avatar5]

export { fibonacciLatLng }

export const SAMPLE_AVATAR_COUNT = 32
export const SAMPLE_DOT_AVATAR_COUNT = 16

const AVATAR_POSITIONS = generateSpreadOrganicLatLngs(SAMPLE_AVATAR_COUNT)

export const SAMPLE_AVATARS = AVATAR_POSITIONS.map(({ lat, lng }, index) => ({
  id: `avatar-${index + 1}`,
  image: AVATAR_IMAGES[index % AVATAR_IMAGES.length]!,
  lat,
  lng,
  dot: index % 2 === 1,
}))

export const SAMPLE_CONNECTIONS = SAMPLE_AVATARS.filter(
  (_, index) => index % 2 === 0,
).map((avatar, pairIndex) => {
  const next = SAMPLE_AVATARS[pairIndex * 2 + 1]!

  return {
    start: { lat: avatar.lat, lng: avatar.lng },
    end: { lat: next.lat, lng: next.lng },
    altitude: 0.15 + (pairIndex % 3) * 0.1,
  }
})
