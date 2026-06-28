import type { RefObject } from 'react'

export type LatLng = {
  lat: number
  lng: number
}

export type Avatar = {
  id: string
  image: string
  lat: number
  lng: number
  dot: boolean
}

export type Connection = {
  start: LatLng
  end: LatLng
  altitude: number
}

export type AvatarGlobeProps = {
  avatars: Avatar[]
  connections: Connection[]
  radius?: number
  className?: string
  embedded?: boolean
  containerRef?: RefObject<HTMLElement | null>
}
