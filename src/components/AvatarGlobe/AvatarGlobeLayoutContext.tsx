import gsap from 'gsap'
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from 'react'
import { ROW_LAYOUT } from './avatarGlobeLayout'

type RowProgressRef = {
  value: number
}

export type RowParticipantsRef = {
  ids: string[]
  indexById: Map<string, number>
}

function createRowParticipants(ids: string[] = []): RowParticipantsRef {
  const indexById = new Map<string, number>()
  ids.forEach((id, index) => indexById.set(id, index))

  return { ids: [...ids], indexById }
}

function updateRowParticipants(target: RowParticipantsRef, ids: string[]) {
  target.ids.length = 0
  target.ids.push(...ids)
  target.indexById.clear()

  ids.forEach((id, index) => {
    target.indexById.set(id, index)
  })
}

type AvatarGlobeLayoutContextValue = {
  rowProgress: RowProgressRef
  rowParticipants: RowParticipantsRef
  enterRowLayout: (participants: string[]) => void
  exitRowLayout: () => void
  toggleRowLayout: (participants?: string[]) => void
}

const AvatarGlobeLayoutContext =
  createContext<AvatarGlobeLayoutContextValue | null>(null)

export function AvatarGlobeLayoutProvider({ children }: { children: ReactNode }) {
  const rowProgress = useRef<RowProgressRef>({ value: 0 })
  const rowParticipants = useRef<RowParticipantsRef>(createRowParticipants())
  const tweenRef = useRef<gsap.core.Tween | null>(null)

  const enterRowLayout = useCallback((participants: string[]) => {
    if (!participants.length || rowProgress.current.value >= 0.5) return

    tweenRef.current?.kill()
    updateRowParticipants(rowParticipants.current, participants)

    tweenRef.current = gsap.to(rowProgress.current, {
      value: 1,
      duration: ROW_LAYOUT.duration,
      ease: ROW_LAYOUT.ease,
    })
  }, [])

  const exitRowLayout = useCallback(() => {
    if (rowProgress.current.value < 0.5) return

    tweenRef.current?.kill()

    tweenRef.current = gsap.to(rowProgress.current, {
      value: 0,
      duration: ROW_LAYOUT.duration,
      ease: ROW_LAYOUT.ease,
      onComplete: () => {
        updateRowParticipants(rowParticipants.current, [])
      },
    })
  }, [])

  const toggleRowLayout = useCallback((participants?: string[]) => {
    if (rowProgress.current.value >= 0.5) {
      exitRowLayout()
      return
    }

    if (!participants?.length) return

    enterRowLayout(participants)
  }, [enterRowLayout, exitRowLayout])

  const value = useMemo(
    () => ({
      rowProgress: rowProgress.current,
      rowParticipants: rowParticipants.current,
      enterRowLayout,
      exitRowLayout,
      toggleRowLayout,
    }),
    [enterRowLayout, exitRowLayout, toggleRowLayout],
  )

  return (
    <AvatarGlobeLayoutContext.Provider value={value}>
      {children}
    </AvatarGlobeLayoutContext.Provider>
  )
}

export function useAvatarGlobeLayout() {
  const context = useContext(AvatarGlobeLayoutContext)

  if (!context) {
    throw new Error(
      'useAvatarGlobeLayout must be used within AvatarGlobeLayoutProvider',
    )
  }

  return context
}
