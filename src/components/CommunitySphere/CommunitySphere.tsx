import { useEffect, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { TextReveal, type TextRevealRef } from '../TextReveal/TextReveal'
import { AvatarGlobe, type AvatarGlobeRef } from '../AvatarGlobe/AvatarGlobe'
import { SAMPLE_AVATARS, SAMPLE_CONNECTIONS } from '../AvatarGlobe/sampleData'
import './CommunitySphere.css'

gsap.registerPlugin(ScrollTrigger)

type CommunitySphereStage = 'intro' | 'avatar' | 'text'

export const CommunitySphere = () => {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const globeContainerRef = useRef<HTMLDivElement>(null)
  const triggerOverlayRef = useRef<HTMLDivElement>(null)
  const textRevealRef = useRef<TextRevealRef>(null)
  const avatarGlobeRef = useRef<AvatarGlobeRef>(null)
  const viewRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const view = viewRef.current
    if (!view) return

    const content = view.querySelector<HTMLElement>(
      '.community-sphere__content',
    )
    if (!content) return

    const updateContentHeight = () => {
      view.style.setProperty('--content-height', `${content.offsetHeight}`)
    }

    updateContentHeight()

    const resizeObserver = new ResizeObserver(updateContentHeight)
    resizeObserver.observe(content)

    return () => resizeObserver.disconnect()
  }, [])

  useGSAP(
    () => {
      const scroller = scrollerRef.current
      const scene = sceneRef.current
      const view = viewRef.current
      const triggerOverlay = triggerOverlayRef.current

      if (!scroller || !scene || !view || !triggerOverlay) return

      const setStage = (stage: CommunitySphereStage) => {
        view.dataset.stage = stage
      }

      setStage('intro')

      const scrollTlScene = gsap.timeline({
        scrollTrigger: {
          trigger: scroller,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        },
      })

      scrollTlScene.to(scene, {
        '--progress-scroll': 1,
        ease: 'none',
        duration: 1,
      })

      const baseTl = gsap.timeline()

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      const revealOverlay = () => {
        scene.classList.remove('overlay-visible')
        void scene.offsetHeight
        scene.classList.add('overlay-visible')
        avatarGlobeRef.current?.showOverlay()
      }

      const hideOverlay = () => {
        scene.classList.remove('overlay-visible')
        avatarGlobeRef.current?.hideOverlay()
      }

      if (prefersReducedMotion) {
        gsap.set(scene, { '--progress-load': 1 })
        revealOverlay()
        setStage('avatar')
      } else {
        baseTl.to(scene, {
          '--progress-load': 1,
          ease: 'power4.out',
          duration: 2,
          delay: 0.5,
        })
      }

      if (!prefersReducedMotion) {
        ScrollTrigger.create({
          trigger: triggerOverlay,
          start: 'top bottom',
          end: 'bottom bottom',
          onEnter: () => {
            revealOverlay()
            setStage('avatar')
          },
          onEnterBack: () => {
            textRevealRef.current?.hide()
            avatarGlobeRef.current?.exitRow()
            setStage('avatar')
          },
          onLeave: () => {
            textRevealRef.current?.reveal()
            avatarGlobeRef.current?.enterRow()
            setStage('text')
          },
          onLeaveBack: () => {
            hideOverlay()
            setStage('intro')
            avatarGlobeRef.current?.exitRow()
          },
        })
      }
    },
    { scope: scrollerRef, revertOnUpdate: true },
  )

  return (
    <div ref={scrollerRef} className="community-sphere__scroller">
      <div
        ref={triggerOverlayRef}
        className="community-sphere__trigger-overlay"
        aria-hidden="true"
      />

      <div ref={viewRef} className="community-sphere__view" data-stage="intro">
        <div ref={sceneRef} className="community-sphere__scene">
          <div className="community-sphere__glow"></div>

          <AvatarGlobe
            ref={avatarGlobeRef}
            embedded
            containerRef={globeContainerRef}
            className="community-sphere__canvas-wrap"
            avatars={SAMPLE_AVATARS}
            connections={SAMPLE_CONNECTIONS}
          />
        </div>

        <div className="font-caption community-sphere__messages">
          <div className="community-sphere__about">
            <span>Tonik Assignment</span>
            <span>Brand: CoffeeSpace</span>
          </div>

          <div className="community-sphere__author">
            <span>Author: Mateusz Supeł</span>
            <span>+ Shittona Ayeye</span>
          </div>

          <div className="community-sphere__bottom">
            <span className="community-sphere__message--intro">
              Scroll to explore
            </span>
            <span className="community-sphere__message--avatar">
              Drag to find your team
            </span>
            <span className="community-sphere__message--text">
              Let's create something amazing!
            </span>
          </div>
        </div>

        <TextReveal
          ref={textRevealRef}
          mode="manual"
          className="community-sphere__content"
        >
          <p className="font-lead community-sphere__lead">
            CoffeeSpace is where the best teams find each other.
          </p>

          <p className="font-body community-sphere__description">
            Profiles surface real projects, scrappiness, and the things resumes
            can't show.
          </p>
        </TextReveal>
      </div>
    </div>
  )
}
