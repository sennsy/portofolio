import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import {
  createFlyingWordsTween,
  getParallaxRotate,
  getParallaxTravelY,
  initDepthParallax,
  seededUnit,
} from '@/components/ui/v2-motion-helpers'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/**
 * Tahap 4 (noth.in direction — final polish):
 *  - Lenis vertical smooth scroll synced with GSAP ScrollTrigger
 *  - Velocity skewX (+/-6deg desktop, +/-3deg mobile) on giant marquee tracks
 *  - Opposing scroll-scrubbed marquee rows (xPercent +/-30%, scrub: 1)
 *  - Pinned Tentang showcase (~220vh desktop) with simplified mobile fallback
 *  - Divider scaleX draw-in reveal
 *  - Kontak: depth parallax, fade-up label, flying lead words, staggered
 *    flying email letters (.v2-char), and staggered WhatsApp/Instagram links
 *  - Footer: gentle fade-in
 *  - Font-ready ScrollTrigger.refresh() + clearProps cleanup after reveals
 */
export function V2ScrollEffects() {
  const velocityRef = useRef(0)

  // 1. Lenis smooth scroll synced with ScrollTrigger + velocity skew driver
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    if (prefersReduced) return

    const isMobile = window.matchMedia('(max-width: 768px)').matches
    const maxSkew = isMobile ? 3 : 6

    const marqueeTracks = Array.from(
      document.querySelectorAll<HTMLElement>('.v2-marquee-track')
    )
    const skewSetters = marqueeTracks.map((track) =>
      gsap.quickTo(track, 'skewX', { duration: 0.42, ease: 'power3.out' })
    )

    let settleTimer: number | null = null

    const lenis = new Lenis({
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      duration: isMobile ? 0.9 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      touchMultiplier: 1.4,
      prevent: (node) =>
        node instanceof HTMLElement &&
        (node.hasAttribute('data-lenis-prevent') ||
          Boolean(node.closest('[data-lenis-prevent]')) ||
          Boolean(node.closest('.portfolio-lightbox'))),
    })

    let snapTimer: number | null = null
    let isAutoSnapping = false
    let userInteractedSinceSnap = false
    let isTouchActive = false

    const cancelSnapTimer = () => {
      if (snapTimer !== null) {
        window.clearTimeout(snapTimer)
        snapTimer = null
      }
    }

    const markUserInteraction = () => {
      userInteractedSinceSnap = true
      isAutoSnapping = false
      cancelSnapTimer()
    }

    const onTouchStart = () => {
      isTouchActive = true
      markUserInteraction()
    }

    const onTouchEnd = () => {
      isTouchActive = false
    }

    window.addEventListener('wheel', markUserInteraction, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    window.addEventListener('pointerdown', onTouchStart, { passive: true })
    window.addEventListener('pointerup', onTouchEnd, { passive: true })
    window.addEventListener('pointercancel', onTouchEnd, { passive: true })

    const runGentleSectionSnap = () => {
      if (isTouchActive || isAutoSnapping || !userInteractedSinceSnap) return
      if (
        document.body.classList.contains('intro-active') ||
        win.__v3IntroPending ||
        win.__v3IntroActive ||
        document.querySelector('.portfolio-lightbox.is-open, .portfolio-lightbox[aria-hidden="false"]')
      ) {
        return
      }

      const vh = window.innerHeight || 1
      const y = window.scrollY
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - vh
      )
      const threshold = vh * (isMobile ? 0.28 : 0.24)

      // Skip snapping while scrolling inside #tentang's pinned choreography
      const aboutEl = document.getElementById('tentang')
      if (aboutEl && !isMobile) {
        const aboutRect = aboutEl.getBoundingClientRect()
        const aboutTop = aboutRect.top + y
        const aboutBottom = aboutRect.bottom + y
        if (y > aboutTop + 12 && y < aboutBottom - vh * 0.3) {
          return
        }
      }

      const candidates: number[] = []
      const heroEl = document.getElementById('hero')
      if (heroEl) candidates.push(0)
      if (aboutEl) {
        candidates.push(Math.max(0, Math.round(aboutEl.getBoundingClientRect().top + y)))
      }
      const closingEl = document.getElementById('penutup')
      if (closingEl) {
        const closingTop = Math.round(closingEl.getBoundingClientRect().top + y)
        candidates.push(Math.min(maxScroll, Math.max(0, closingTop)))
      }

      let bestTarget: number | null = null
      let bestDist = Infinity
      for (const targetY of candidates) {
        const dist = Math.abs(targetY - y)
        if (dist > 8 && dist < threshold && dist < bestDist) {
          bestDist = dist
          bestTarget = targetY
        }
      }

      if (bestTarget === null) return
      isAutoSnapping = true
      userInteractedSinceSnap = false
      lenis.scrollTo(bestTarget, {
        offset: 0,
        duration: isMobile ? 0.55 : 0.65,
        easing: (t) => 1 - Math.pow(1 - t, 3),
        onComplete: () => {
          isAutoSnapping = false
        },
      })
    }

    const onLenisScroll = (e: { velocity: number }) => {
      ScrollTrigger.update()
      velocityRef.current = e.velocity
      const skew = gsap.utils.clamp(-maxSkew, maxSkew, e.velocity * 0.28)
      skewSetters.forEach((setSkew) => setSkew(skew))

      if (settleTimer !== null) window.clearTimeout(settleTimer)
      settleTimer = window.setTimeout(() => {
        skewSetters.forEach((setSkew) => setSkew(0))
      }, 90)

      if (!isAutoSnapping) {
        cancelSnapTimer()
        snapTimer = window.setTimeout(
          () => {
            if (!isTouchActive && Math.abs(velocityRef.current) < 0.1) {
              runGentleSectionSnap()
            }
          },
          isMobile ? 280 : 240
        )
      }
    }
    lenis.on('scroll', onLenisScroll)

    const onTicker = (time: number) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(onTicker)
    gsap.ticker.lagSmoothing(0)

    const win = window as Window & {
      __v2Lenis?: Lenis | null
      __v3IntroPending?: boolean
      __v3IntroActive?: boolean
    }
    win.__v2Lenis = lenis

    if (
      document.body.classList.contains('intro-active') ||
      win.__v3IntroPending ||
      win.__v3IntroActive
    ) {
      lenis.stop()
    }
    const onIntroDone = () => {
      if (win.__v3IntroPending || win.__v3IntroActive) {
        lenis.stop()
        return
      }
      lenis.start()
      ScrollTrigger.refresh()
    }
    const onV3IntroDone = () => {
      lenis.start()
      ScrollTrigger.refresh()
    }
    window.addEventListener('immszkyy:intro-done', onIntroDone, { once: true })
    window.addEventListener('v3:intro-done', onV3IntroDone, { once: true })

    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return
      const target = e.target as HTMLElement | null
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href || href === '#') return
      const targetId = href.slice(1)
      const dest =
        targetId === 'kontak'
          ? (document.getElementById('penutup') ?? document.getElementById(targetId))
          : document.getElementById(targetId)
      if (!dest) return

      e.preventDefault()
      isAutoSnapping = true
      userInteractedSinceSnap = false
      cancelSnapTimer()
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - (window.innerHeight || 1)
      )
      const destY = Math.min(
        maxScroll,
        Math.max(0, Math.round(dest.getBoundingClientRect().top + window.scrollY))
      )
      lenis.scrollTo(targetId === 'kontak' ? destY : dest, {
        offset: 0,
        duration: isMobile ? 0.85 : 1.05,
        easing: (t) => 1 - Math.pow(1 - t, 3),
        onComplete: () => {
          isAutoSnapping = false
        },
      })
    }
    document.addEventListener('click', onDocumentClick)

    const onWindowLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onWindowLoad, { once: true })

    let cancelled = false
    if ('fonts' in document) {
      document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh()
      })
    }

    return () => {
      cancelled = true
      cancelSnapTimer()
      if (settleTimer !== null) window.clearTimeout(settleTimer)
      window.removeEventListener('wheel', markUserInteraction)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      window.removeEventListener('pointerdown', onTouchStart)
      window.removeEventListener('pointerup', onTouchEnd)
      window.removeEventListener('pointercancel', onTouchEnd)
      window.removeEventListener('immszkyy:intro-done', onIntroDone)
      window.removeEventListener('v3:intro-done', onV3IntroDone)
      window.removeEventListener('load', onWindowLoad)
      document.removeEventListener('click', onDocumentClick)
      gsap.ticker.remove(onTicker)
      if (win.__v2Lenis === lenis) {
        win.__v2Lenis = null
      }
      lenis.destroy()
    }
  }, [])

  // 2. Scroll-driven marquee + pinned Tentang flying showcase + Kontak depth layer
  useGSAP(() => {
    const mm = gsap.matchMedia()

    mm.add(
      {
        desktop: '(min-width: 769px) and (prefers-reduced-motion: no-preference)',
        mobile: '(max-width: 768px) and (prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const { mobile } = context.conditions ?? { mobile: false }
        const isMobile = Boolean(mobile)
        const amp = isMobile ? 0.5 : 1

        // Giant marquee opposing rows scrubbed by scroll
        const marqueeBand = document.querySelector('.v2-marquee-band')
        const marqueeRows = Array.from(
          document.querySelectorAll<HTMLElement>('.v2-marquee-row')
        )

        if (marqueeBand && marqueeRows.length) {
          marqueeRows.forEach((row) => {
            const track = row.querySelector<HTMLElement>('.v2-marquee-track')
            if (!track) return
            const dir = row.dataset.marqueeDir === 'right' ? 1 : -1
            const travel = 30 * amp

            gsap.fromTo(
              track,
              { xPercent: dir > 0 ? -travel : 0 },
              {
                xPercent: dir > 0 ? 0 : -travel,
                ease: 'none',
                scrollTrigger: {
                  trigger: marqueeBand,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 1,
                  invalidateOnRefresh: true,
                },
              }
            )
          })
        }

        // ---------- Tahap 3: Tentang flying showcase ----------
        const aboutStage = document.getElementById('tentang')
        const aboutPin = aboutStage?.querySelector<HTMLElement>('.v2-about-pin')
        const aboutLabel = aboutStage?.querySelector<HTMLElement>('.v2-label')
        const aboutWords = aboutStage
          ? Array.from(aboutStage.querySelectorAll<HTMLElement>('.v2-word'))
          : []
        const skillFrame =
          aboutStage?.querySelector<HTMLElement>('.v2-skill-frame')
        const skillImg = aboutStage?.querySelector<HTMLElement>('.v2-skill-img')

        if (aboutStage && aboutPin) {
          if (!isMobile) {
            // Desktop: pinned ~220vh scrubbed choreography with full breathing room
            const tl = gsap.timeline({
              defaults: { ease: 'power3.out' },
              scrollTrigger: {
                trigger: aboutStage,
                start: 'top top',
                end: '+=200%',
                pin: aboutPin,
                pinSpacing: true,
                scrub: 1,
                anticipatePin: 1,
                invalidateOnRefresh: true,
              },
            })

            // Drive every visible decorative item across the entire pin duration
            const decorItems = Array.from(
              aboutStage.querySelectorAll<HTMLElement>('[data-speed]')
            )
            decorItems.forEach((el, idx) => {
              const speed = parseFloat(el.dataset.speed ?? '1')
              const drift = parseFloat(el.dataset.drift ?? '12')
              const travelY = getParallaxTravelY(speed, false)
              const rot = getParallaxRotate(idx, false)

              tl.fromTo(
                el,
                {
                  y: Math.round(-travelY * 0.55),
                  rotation: Math.round(-rot * 0.5),
                },
                {
                  y: Math.round(travelY * 0.65),
                  rotation: Math.round(rot * 0.65),
                  duration: 1.4,
                  ease: 'none',
                },
                0
              )

              // Gentle idle horizontal sinus drift (6–10s) on separate x axis
              const driftAmp = drift * (idx % 2 === 0 ? 1 : -1)
              gsap.to(el, {
                x: driftAmp,
                duration: 6 + (idx % 5) * 0.95,
                ease: 'sine.inOut',
                yoyo: true,
                repeat: -1,
              })
            })

            if (aboutLabel) {
              tl.fromTo(
                aboutLabel,
                { y: 28, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.25 },
                0.02
              )
            }

            if (aboutWords.length) {
              tl.fromTo(
                aboutWords,
                {
                  x: (i: number) => Math.round(seededUnit(i, 3) * 200),
                  y: (i: number) =>
                    Math.round(115 + Math.abs(seededUnit(i, 5)) * 40),
                  rotation: (i: number) => Math.round(seededUnit(i, 9) * 10),
                  opacity: 0,
                },
                {
                  x: 0,
                  y: 0,
                  rotation: 0,
                  opacity: 1,
                  duration: 0.48,
                  stagger: 0.06,
                  ease: 'power3.out',
                },
                0.05
              )
            }

            // Skill image enters from scale 0.7 and tilted -6deg with clip-path reveal
            if (skillFrame) {
              tl.fromTo(
                skillFrame,
                {
                  scale: 0.7,
                  rotation: -6,
                  opacity: 0,
                  clipPath: 'inset(14% 14% 14% 14% round 22px)',
                },
                {
                  scale: 1,
                  rotation: 0,
                  opacity: 1,
                  clipPath: 'inset(0% 0% 0% 0% round 18px)',
                  duration: 0.62,
                  ease: 'expo.out',
                },
                0.28
              )
            }

            if (skillImg) {
              tl.fromTo(
                skillImg,
                { scale: 1.12 },
                { scale: 1, duration: 0.65, ease: 'expo.out' },
                0.28
              )
            }

            // Subtle breathing hold at end of pin so readers finish reading comfortably
            tl.to({}, { duration: 0.28 })
          } else {
            // Mobile: non-pinned lighter parallax + reduced flying words amplitude
            initDepthParallax(aboutStage, true)

            if (aboutLabel) {
              gsap.fromTo(
                aboutLabel,
                { y: 16, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.65,
                  ease: 'power3.out',
                  clearProps: 'willChange',
                  scrollTrigger: {
                    trigger: aboutStage,
                    start: 'top 86%',
                    end: 'bottom 12%',
                    toggleActions: 'play reverse play reverse',
                  },
                }
              )
            }

            createFlyingWordsTween(aboutWords, {
              trigger: aboutStage,
              start: 'top 86%',
              end: 'top 34%',
              scrub: 1,
              stagger: 0.04,
              mobile: true,
            })

            if (skillFrame) {
              gsap.fromTo(
                skillFrame,
                {
                  scale: 0.85,
                  rotation: -3,
                  opacity: 0,
                  clipPath: 'inset(10% 10% 10% 10% round 18px)',
                },
                {
                  scale: 1,
                  rotation: 0,
                  opacity: 1,
                  clipPath: 'inset(0% 0% 0% 0% round 18px)',
                  duration: 0.85,
                  ease: 'expo.out',
                  clearProps: 'willChange',
                  scrollTrigger: {
                    trigger: skillFrame,
                    start: 'top 90%',
                    end: 'bottom 10%',
                    toggleActions: 'play reverse play reverse',
                  },
                }
              )
            }
          }
        }

        // ---------- Divider draw-in (bidirectional) ----------
        const divider = document.querySelector<HTMLElement>('.v2-divider')
        if (divider) {
          gsap.fromTo(
            divider,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              duration: isMobile ? 0.72 : 1.05,
              ease: 'power3.out',
              clearProps: 'willChange',
              scrollTrigger: {
                trigger: divider,
                start: 'top 92%',
                end: 'bottom 8%',
                toggleActions: 'play reverse play reverse',
              },
            }
          )
        }

        // ---------- Kontak flying letters & staggered links (bidirectional) ----------
        const contactSection = document.getElementById('kontak')
        if (contactSection) {
          initDepthParallax(contactSection, isMobile)

          const contactLabel =
            contactSection.querySelector<HTMLElement>('.v2-label')
          const contactWords = Array.from(
            contactSection.querySelectorAll<HTMLElement>(
              '.v2-contact-lead .v2-word'
            )
          )
          const emailLink =
            contactSection.querySelector<HTMLElement>('.v2-email-link')
          const emailChars = Array.from(
            contactSection.querySelectorAll<HTMLElement>('.v2-char')
          )
          const linksWrap =
            contactSection.querySelector<HTMLElement>('.v2-contact-links')
          const socialLinks = Array.from(
            contactSection.querySelectorAll<HTMLElement>('.v2-social-link')
          )

          if (contactLabel) {
            gsap.fromTo(
              contactLabel,
              { y: isMobile ? 14 : 24, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: isMobile ? 0.65 : 0.85,
                ease: 'power3.out',
                clearProps: 'willChange',
                scrollTrigger: {
                  trigger: contactSection,
                  start: 'top 86%',
                  end: 'bottom 10%',
                  toggleActions: 'play reverse play reverse',
                },
              }
            )
          }

          createFlyingWordsTween(contactWords, {
            trigger: contactSection,
            start: 'top 90%',
            end: isMobile ? 'top 52%' : 'top 46%',
            scrub: 1,
            stagger: isMobile ? 0.035 : 0.055,
            mobile: isMobile,
          })

          if (emailLink && emailChars.length) {
            gsap.fromTo(
              emailChars,
              {
                y: (i: number) =>
                  isMobile
                    ? 34
                    : Math.round(70 + Math.abs(seededUnit(i, 5)) * 28),
                rotation: (i: number) =>
                  isMobile ? 0 : Math.round(seededUnit(i, 11) * 7),
                opacity: 0,
              },
              {
                y: 0,
                rotation: 0,
                opacity: 1,
                duration: isMobile ? 0.68 : 0.95,
                stagger: isMobile ? 0.018 : 0.028,
                ease: isMobile ? 'power3.out' : 'expo.out',
                clearProps: 'willChange',
                scrollTrigger: {
                  trigger: emailLink,
                  start: 'top 90%',
                  end: 'bottom 10%',
                  toggleActions: 'play reverse play reverse',
                },
              }
            )
          }

          if (socialLinks.length) {
            gsap.fromTo(
              socialLinks,
              { y: isMobile ? 14 : 24, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: isMobile ? 0.6 : 0.85,
                stagger: isMobile ? 0.08 : 0.14,
                ease: 'power3.out',
                clearProps: 'willChange',
                onComplete: () => {
                  gsap.set(socialLinks, { clearProps: 'transform' })
                },
                scrollTrigger: {
                  trigger: linksWrap ?? contactSection,
                  start: 'top 94%',
                  end: 'bottom 6%',
                  toggleActions: 'play reverse play reverse',
                },
              }
            )
          }
        }

        // ---------- Footer fade-in synced with closing screen ----------
        const footer = document.querySelector<HTMLElement>('.v2-footer')
        const closingScreen = document.getElementById('penutup')
        if (footer) {
          gsap.fromTo(
            footer,
            { y: isMobile ? 0 : 12, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: isMobile ? 0.6 : 0.8,
              ease: 'power3.out',
              clearProps: 'willChange',
              scrollTrigger: {
                trigger: closingScreen ?? footer,
                start: 'top 88%',
                end: 'bottom 0%',
                toggleActions: 'play reverse play reverse',
              },
            }
          )
        }
      }
    )

    return () => mm.revert()
  }, [])

  return null
}

export default V2ScrollEffects
