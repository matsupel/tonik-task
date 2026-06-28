import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ReactLenis, useLenis } from 'lenis/react'
import type { ReactNode } from 'react'

gsap.registerPlugin(ScrollTrigger)

type SmoothScrollProps = {
  children: ReactNode
}

function LenisScrollTriggerSync() {
  const lenis = useLenis()

  useGSAP(
    () => {
      if (!lenis) return

      lenis.on('scroll', ScrollTrigger.update)

      return () => {
        lenis.off('scroll', ScrollTrigger.update)
      }
    },
    { dependencies: [lenis], revertOnUpdate: true },
  )

  return null
}

export function SmoothScroll({ children }: SmoothScrollProps) {
  return (
    <ReactLenis
      root
      options={{
        autoRaf: true,
        lerp: 0.1,
        smoothWheel: true,
      }}
    >
      <LenisScrollTriggerSync />
      {children}
    </ReactLenis>
  )
}
