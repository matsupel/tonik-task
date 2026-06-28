import { Canvas } from '@react-three/fiber'
import {
  forwardRef,
  Suspense,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { COMMUNITY_SPHERE_CAMERA } from '../CommunitySphere/communitySphereCamera'
import {
  AvatarGlobeScene,
  type AvatarGlobeRowLayoutRef,
} from './AvatarGlobeScene'
import type { AvatarGlobeProps } from './types'
import './AvatarGlobe.css'

export type AvatarGlobeRef = AvatarGlobeRowLayoutRef

export const AvatarGlobe = forwardRef<AvatarGlobeRef, AvatarGlobeProps>(
  function AvatarGlobe(
    {
      avatars,
      connections,
      radius = 1,
      className,
      embedded = false,
      containerRef: containerRefProp,
    },
    ref,
  ) {
    const localContainerRef = useRef<HTMLDivElement>(null)
    const containerRef = containerRefProp ?? localContainerRef
    const rowLayoutRef = useRef<AvatarGlobeRowLayoutRef>(null)
    const [isVisible, setIsVisible] = useState(!embedded)
    const [canMount, setCanMount] = useState(!embedded)

    useImperativeHandle(ref, () => ({
      enterRow: () => {
        rowLayoutRef.current?.enterRow()
      },
      exitRow: () => {
        rowLayoutRef.current?.exitRow()
      },
      hideOverlay: () => {
        rowLayoutRef.current?.hideOverlay()
      },
      playIntro: () => {
        rowLayoutRef.current?.playIntro()
      },
      showOverlay: () => {
        rowLayoutRef.current?.showOverlay()
      },
    }))

    useEffect(() => {
      if (!embedded) return

      const node = containerRef.current
      if (!node) return

      const observer = new IntersectionObserver(
        ([entry]) => {
          const intersecting = entry?.isIntersecting ?? false
          setIsVisible(intersecting)
          if (intersecting) {
            setCanMount(true)
          }
        },
        { threshold: 0.01 },
      )

      observer.observe(node)
      return () => observer.disconnect()
    }, [containerRef, embedded])

    if (embedded && !canMount) {
      return (
        <div
          ref={containerRef as RefObject<HTMLDivElement>}
          className={className ?? 'avatar-globe__canvas-wrap'}
          aria-hidden="true"
        />
      )
    }

    return (
      <div
        ref={containerRef as RefObject<HTMLDivElement>}
        className={className ?? 'avatar-globe__canvas-wrap'}
        aria-hidden={embedded ? true : undefined}
      >
        <Canvas
          className="avatar-globe__canvas"
          style={{ width: '100%', height: '100%' }}
          dpr={1}
          frameloop={embedded && !isVisible ? 'never' : 'always'}
          camera={{
            position: embedded
              ? [0, 0, COMMUNITY_SPHERE_CAMERA.maxDistance]
              : [0, 0, radius * 3],
            fov: 45,
            near: 0.1,
            far: 100,
          }}
          gl={{
            antialias: true,
            alpha: embedded,
            powerPreference: 'high-performance',
          }}
        >
          <Suspense fallback={null}>
            <AvatarGlobeScene
              avatars={avatars}
              connections={connections}
              radius={radius}
              embedded={embedded}
              containerRef={containerRef}
              rowLayoutRef={rowLayoutRef}
              autoPlayIntro={!embedded}
            />
          </Suspense>
        </Canvas>
      </div>
    )
  },
)
