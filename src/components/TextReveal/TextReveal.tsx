import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { forwardRef, useImperativeHandle, useRef, type ReactNode } from 'react'
import './TextReveal.css'

gsap.registerPlugin(ScrollTrigger, SplitText)

const REVEAL_Y_PERCENT = 20
const REVEAL_DELAY = 0.6

export type TextRevealRef = {
  reveal: () => void
  hide: () => void
}

type TextRevealProps = {
  mode: 'auto' | 'manual'
  className?: string
  wordClassName?: string
  triggerStart?: string
  children: ReactNode
}

export const TextReveal = forwardRef<TextRevealRef, TextRevealProps>(
  function TextReveal(
    {
      mode,
      className,
      wordClassName = 'text-reveal__word',
      triggerStart = 'top bottom',
      children,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null)
    const revealRef = useRef<(() => void) | null>(null)
    const hideRef = useRef<(() => void) | null>(null)

    useImperativeHandle(ref, () => ({
      reveal: () => {
        revealRef.current?.()
      },
      hide: () => {
        hideRef.current?.()
      },
    }))

    useGSAP(
      () => {
        const container = containerRef.current
        if (!container) return

        const textElements = container.querySelectorAll(':scope > *')
        if (textElements.length === 0) return

        const splits = Array.from(textElements).map((element) =>
          SplitText.create(element, {
            type: 'words',
            wordsClass: wordClassName,
          }),
        )

        const allWords = splits.flatMap((split) => split.words)
        const prefersReducedMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches

        let isVisible = false
        let revealTimeline: gsap.core.Timeline | null = null

        const reveal = () => {
          if (isVisible) return
          isVisible = true

          container.classList.add('is-visible')
          revealTimeline?.kill()
          gsap.killTweensOf(allWords)

          if (prefersReducedMotion) {
            gsap.set(allWords, {
              opacity: 1,
              filter: 'blur(0px)',
              yPercent: 0,
            })
            return
          }

          revealTimeline = gsap.timeline({ delay: REVEAL_DELAY })

          revealTimeline.to(allWords, {
            opacity: 1,
            filter: 'blur(0px)',
            yPercent: 0,
            duration: 0.8,
            stagger: 0.05,
            ease: 'power2.out',
          })
        }

        const hide = () => {
          if (!isVisible) return
          isVisible = false

          container.classList.remove('is-visible')
          revealTimeline?.kill()
          revealTimeline = null
          gsap.killTweensOf(allWords)

          if (prefersReducedMotion) {
            gsap.set(allWords, {
              opacity: 0,
              filter: 'blur(3px)',
              yPercent: REVEAL_Y_PERCENT,
            })
            return
          }

          gsap.to(allWords, {
            opacity: 0,
            duration: 0.4,
            ease: 'power2.in',
            onComplete: () => {
              gsap.set(allWords, {
                filter: 'blur(3px)',
                yPercent: REVEAL_Y_PERCENT,
              })
            },
          })
        }

        revealRef.current = reveal
        hideRef.current = hide

        if (prefersReducedMotion) {
          reveal()
        } else {
          gsap.set(allWords, {
            opacity: 0,
            filter: 'blur(3px)',
            yPercent: REVEAL_Y_PERCENT,
          })

          if (mode === 'auto') {
            ScrollTrigger.create({
              trigger: container,
              start: triggerStart,
              onEnter: reveal,
              onEnterBack: reveal,
              onLeaveBack: hide,
            })
          }
        }

        return () => {
          revealRef.current = null
          hideRef.current = null
          revealTimeline?.kill()
          gsap.killTweensOf(allWords)
          splits.forEach((split) => split.revert())
          container.classList.remove('is-visible')
        }
      },
      {
        scope: containerRef,
        dependencies: [mode, wordClassName, triggerStart],
        revertOnUpdate: true,
      },
    )

    return (
      <div ref={containerRef} className={className}>
        {children}
      </div>
    )
  },
)
