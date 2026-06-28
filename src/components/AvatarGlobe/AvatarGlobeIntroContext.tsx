import gsap from 'gsap'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react'
import {
  getIntroArcsDelay,
  INTRO_ANIMATION,
} from './avatarGlobeIntro'
import type { Avatar } from './types'

type RevealRef = {
  value: number
}

type AvatarGlobeIntroContextValue = {
  arcsActive: RevealRef
  arcsCycleStart: RevealRef
  getAvatarReveal: (id: string) => number
  getIntroOrder: (id: string) => number
  hideOverlay: () => void
  playIntro: (orderedAvatarIds: string[]) => void
  showOverlay: (orderedAvatarIds: string[]) => void
  updateIntroOrder: (orderedAvatarIds: string[]) => void
}

const AvatarGlobeIntroContext = createContext<AvatarGlobeIntroContextValue | null>(
  null,
)

export function AvatarGlobeIntroProvider({
  avatars,
  children,
}: {
  avatars: Avatar[]
  children: ReactNode
}) {
  const avatarReveal = useRef(new Map<string, RevealRef>())
  const introOrder = useRef(new Map<string, number>())
  const arcsActive = useRef<RevealRef>({ value: 0 })
  const arcsCycleStart = useRef<RevealRef>({ value: -1 })
  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  useEffect(() => {
    avatars.forEach((avatar) => {
      if (!avatarReveal.current.has(avatar.id)) {
        avatarReveal.current.set(avatar.id, { value: 0 })
      }
    })
  }, [avatars])

  const getAvatarReveal = useCallback((id: string) => {
    return avatarReveal.current.get(id)?.value ?? 0
  }, [])

  const getIntroOrder = useCallback((id: string) => {
    return introOrder.current.get(id) ?? -1
  }, [])

  const updateIntroOrder = useCallback((orderedAvatarIds: string[]) => {
    introOrder.current.clear()
    orderedAvatarIds.forEach((id, index) => {
      introOrder.current.set(id, index)
    })
  }, [])

  const resetArcs = useCallback(() => {
    arcsActive.current.value = 0
    arcsCycleStart.current.value = -1
  }, [])

  const hideOverlay = useCallback(() => {
    timelineRef.current?.kill()
    resetArcs()
  }, [resetArcs])

  const showOverlay = useCallback(
    (orderedAvatarIds: string[]) => {
      timelineRef.current?.kill()
      resetArcs()

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      if (prefersReducedMotion || orderedAvatarIds.length === 0) {
        arcsActive.current.value = 1
        return
      }

      const timeline = gsap.timeline()
      timelineRef.current = timeline

      timeline.call(
        () => {
          arcsActive.current.value = 1
        },
        undefined,
        getIntroArcsDelay(orderedAvatarIds.length),
      )
    },
    [resetArcs],
  )

  const playIntro = useCallback(
    (orderedAvatarIds: string[]) => {
      timelineRef.current?.kill()

      avatarReveal.current.forEach((reveal) => {
        reveal.value = 0
      })
      resetArcs()

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      if (prefersReducedMotion || orderedAvatarIds.length === 0) {
        avatarReveal.current.forEach((reveal) => {
          reveal.value = 1
        })
        arcsActive.current.value = 1
        return
      }

      const orderedSet = new Set(orderedAvatarIds)

      avatarReveal.current.forEach((reveal, id) => {
        if (!orderedSet.has(id)) {
          reveal.value = 1
        }
      })

      const timeline = gsap.timeline()
      timelineRef.current = timeline

      orderedAvatarIds.forEach((id, index) => {
        const reveal = avatarReveal.current.get(id)
        if (!reveal) return

        timeline.to(
          reveal,
          {
            value: 1,
            duration: INTRO_ANIMATION.avatarDuration,
            ease: INTRO_ANIMATION.avatarEase,
          },
          index * INTRO_ANIMATION.avatarStagger,
        )
      })

      timeline.call(
        () => {
          arcsActive.current.value = 1
        },
        undefined,
        getIntroArcsDelay(orderedAvatarIds.length),
      )
    },
    [resetArcs],
  )

  const value = useMemo(
    () => ({
      arcsActive: arcsActive.current,
      arcsCycleStart: arcsCycleStart.current,
      getAvatarReveal,
      getIntroOrder,
      hideOverlay,
      playIntro,
      showOverlay,
      updateIntroOrder,
    }),
    [
      getAvatarReveal,
      getIntroOrder,
      hideOverlay,
      playIntro,
      showOverlay,
      updateIntroOrder,
    ],
  )

  return (
    <AvatarGlobeIntroContext.Provider value={value}>
      {children}
    </AvatarGlobeIntroContext.Provider>
  )
}

export function useAvatarGlobeIntro() {
  const context = useContext(AvatarGlobeIntroContext)

  if (!context) {
    throw new Error(
      'useAvatarGlobeIntro must be used within AvatarGlobeIntroProvider',
    )
  }

  return context
}
