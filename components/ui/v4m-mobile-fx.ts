import gsap from 'gsap'

/**
 * Mobile animation intensity knob (Bagian 4):
 * Amplitude ±120–220px, rotation ±8–15°, max ~8 elements moving concurrently.
 */
export const BRUTAL_MOBILE = 0.7

function seeded(i: number, seed = 1): number {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453123
  return (x - Math.floor(x)) * 2 - 1
}

function setWC(els: gsap.TweenTarget, value: string): void {
  gsap.utils.toArray<HTMLElement>(els).forEach((el) => {
    if (el?.style) el.style.willChange = value
  })
}

function clearWC(els: gsap.TweenTarget): void {
  gsap.utils.toArray<HTMLElement>(els).forEach((el) => {
    if (el?.style) el.style.willChange = 'auto'
  })
}

function groupByLine(words: HTMLElement[]): HTMLElement[][] {
  if (!words.length) return []
  const lines: HTMLElement[][] = []
  let top = words[0].offsetTop
  let cur: HTMLElement[] = []
  for (const w of words) {
    if (Math.abs(w.offsetTop - top) > 14 && cur.length) {
      lines.push(cur)
      cur = [w]
      top = w.offsetTop
    } else {
      cur.push(w)
    }
  }
  if (cur.length) lines.push(cur)
  return lines
}

function makeMarquee(
  className: string,
  words: string[],
  dir: 'left' | 'right' = 'left'
): { el: HTMLElement; tween: gsap.core.Tween } {
  const wrap = document.createElement('div')
  wrap.className = className
  wrap.setAttribute('aria-hidden', 'true')

  const track = document.createElement('div')
  track.className = 'v4m-mq-track'

  for (let rep = 0; rep < 2; rep++) {
    words.forEach((word, i) => {
      const span = document.createElement('span')
      span.className = `v4m-mq-word${i % 2 === 1 ? ' is-outline' : ''}`
      span.textContent = word
      track.appendChild(span)
    })
  }
  wrap.appendChild(track)

  const tween = gsap.fromTo(
    track,
    { xPercent: dir === 'left' ? 0 : -50 },
    {
      xPercent: dir === 'left' ? -50 : 0,
      duration: 24,
      repeat: -1,
      ease: 'none',
      paused: true,
    }
  )

  return { el: wrap, tween }
}

function makeFloatImg(
  className: string,
  src: string,
  baseRot: number,
  idx: number
): { outer: HTMLElement; inner: HTMLElement; drift: gsap.core.Tween } {
  const outer = document.createElement('div')
  outer.className = `v4m-float-item ${className}`
  outer.setAttribute('aria-hidden', 'true')

  const inner = document.createElement('div')
  inner.className = 'v4m-float-inner'

  const img = document.createElement('img')
  img.src = src
  img.alt = ''
  img.width = 760
  img.height = 991
  img.loading = 'lazy'
  img.decoding = 'async'
  img.draggable = false
  inner.appendChild(img)
  outer.appendChild(inner)

  gsap.set(inner, { rotation: baseRot })
  const drift = gsap.to(inner, {
    y: seeded(idx, 17) > 0 ? 10 : -10,
    x: seeded(idx, 31) > 0 ? 5 : -5,
    rotation: baseRot + seeded(idx, 43) * 4,
    duration: 3.4 + (idx % 3) * 0.8,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    paused: true,
  })

  return { outer, inner, drift }
}

export interface MobileFxController {
  destroy: () => void
}

export function createMobileFx(scroller: HTMLElement): MobileFxController {
  const S = BRUTAL_MOBILE
  const amp = Math.round(165 * S) // ~116px base, up to ~155px on outer hits
  const rotMax = Number((14 * S).toFixed(2)) // ~10°
  const disposers: Array<() => void> = []
  const pageTimelines = new Map<string, gsap.core.Timeline>()
  const activePages = new Set<string>()
  const visitedOnce = new Set<string>()

  const trackTl = (id: string, tl: gsap.core.Timeline) => {
    pageTimelines.get(id)?.kill()
    pageTimelines.set(id, tl)
    return tl
  }

  // =========================================================================
  // 1. HOME (#hero) — letter slam, photo clip-path + scale, subtle marquee & float
  // =========================================================================
  const hero = document.getElementById('hero')
  const heroStage = hero?.querySelector<HTMLElement>('[data-slot="elias"]') ?? null
  let heroMq: { el: HTMLElement; tween: gsap.core.Tween } | null = null
  let heroFloatTween: gsap.core.Tween | null = null

  if (hero && heroStage) {
    heroMq = makeMarquee('v4m-hero-marquee', ['IMMSZKYY', 'DESIGN', 'PORTFOLIO'], 'left')
    heroStage.insertBefore(heroMq.el, heroStage.firstChild)

    const portraitBox = hero.querySelector<HTMLElement>('[data-build-slot="portrait"] > div')
    if (portraitBox) {
      heroFloatTween = gsap.to(portraitBox, {
        y: -6,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        paused: true,
      })
    }
  }

  const enterHero = (replay: boolean) => {
    if (!hero) return
    heroMq?.tween.play()
    heroFloatTween?.play()
    // First arrival lets Hero's own intro reveal finish naturally; replays slam briskly on revisit
    if (!replay) {
      if (heroMq) gsap.fromTo(heroMq.el, { opacity: 0 }, { opacity: 0.11, duration: 0.7 })
      return
    }

    const letters = Array.from(
      hero.querySelectorAll<HTMLElement>(
        '[data-build-slot="wordmark"] .ea-wordmark-solid, [data-build-slot="wordmark"] .ea-wordmark-hollow'
      )
    ).slice(0, 8)
    const portraitBox = hero.querySelector<HTMLElement>('[data-build-slot="portrait"] > div')
    const bottomEls = Array.from(
      hero.querySelectorAll<HTMLElement>(
        '[data-build-slot="left-col"], [data-build-slot="right-col"]'
      )
    )

    gsap.killTweensOf([...letters, portraitBox, ...bottomEls, heroMq?.el].filter(Boolean))
    setWC([...letters, ...bottomEls], 'transform, opacity')

    const tl = trackTl(
      'hero',
      gsap.timeline({
        onComplete: () => {
          clearWC([...letters, portraitBox, ...bottomEls])
          if (portraitBox) gsap.set(portraitBox, { clearProps: 'clipPath' })
          heroFloatTween?.play()
        },
      })
    )

    if (heroMq) {
      tl.fromTo(heroMq.el, { opacity: 0 }, { opacity: 0.11, duration: 0.45 }, 0)
    }

    if (letters.length) {
      letters.forEach((ch, i) => {
        tl.fromTo(
          ch,
          {
            y: Math.round((seeded(i, 7) >= 0 ? 1 : -1) * 90 * S),
            x: Math.round(seeded(i, 19) * 55 * S),
            rotate: Number((seeded(i, 29) * rotMax).toFixed(2)),
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotate: 0,
            opacity: 1,
            duration: 0.48,
            ease: 'back.out(1.8)',
          },
          i * 0.032
        )
      })
    }

    if (portraitBox) {
      heroFloatTween?.pause()
      setWC(portraitBox, 'transform, clip-path, opacity')
      tl.fromTo(
        portraitBox,
        {
          clipPath: 'inset(100% 0% 0% 0%)',
          scale: 1.08,
          opacity: 0.2,
        },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          opacity: 1,
          duration: 0.62,
          ease: 'power4.out',
        },
        0.08
      )
    }

    if (bottomEls.length) {
      tl.fromTo(
        bottomEls,
        { y: Math.round(52 * S), opacity: 0 },
        { y: 0, opacity: 1, duration: 0.46, stagger: 0.08, ease: 'power3.out' },
        0.2
      )
    }
  }

  const leaveHero = () => {
    if (!hero) return
    heroMq?.tween.pause()
    heroFloatTween?.pause()
    const letters = Array.from(
      hero.querySelectorAll<HTMLElement>(
        '[data-build-slot="wordmark"] .ea-wordmark-solid, [data-build-slot="wordmark"] .ea-wordmark-hollow'
      )
    ).slice(0, 8)
    const bottomEls = Array.from(
      hero.querySelectorAll<HTMLElement>(
        '[data-build-slot="left-col"], [data-build-slot="right-col"]'
      )
    )
    trackTl(
      'hero',
      gsap.timeline().to(
        [...letters, ...bottomEls],
        {
          y: -Math.round(36 * S),
          opacity: 0,
          duration: 0.34,
          stagger: 0.015,
          ease: 'power2.in',
        },
        0
      )
    )
  }

  // =========================================================================
  // 2. KARYA (#portfolio) — floating cards fly in with rotation & ambient drift
  // Leaves .hrh-card transforms untouched so helix & 6-card clicks work 100%!
  // =========================================================================
  const portfolio = document.getElementById('portfolio')
  const karyaLayer = document.createElement('div')
  karyaLayer.className = 'v4m-karya-float-layer'
  karyaLayer.setAttribute('aria-hidden', 'true')
  const karyaFloats = [
    makeFloatImg('v4m-kf-1', './assets/poster2.webp', -9, 1),
    makeFloatImg('v4m-kf-2', './assets/Feed-1.webp', 8, 2),
    makeFloatImg('v4m-kf-3', './assets/clothing1.webp', -6, 3),
  ]
  if (portfolio) {
    karyaFloats.forEach((f) => karyaLayer.appendChild(f.outer))
    portfolio.appendChild(karyaLayer)
  }

  const enterPortfolio = () => {
    if (!portfolio) return
    karyaFloats.forEach((f) => f.drift.play())
    const stage = portfolio.querySelector<HTMLElement>('.hrh-stage')
    const floatEls = karyaFloats.map((f) => f.outer)
    gsap.killTweensOf([...floatEls, stage].filter(Boolean))
    setWC(floatEls, 'transform, opacity')

    const tl = trackTl(
      'portfolio',
      gsap.timeline({
        onComplete: () => clearWC(floatEls),
      })
    )

    karyaFloats.forEach((f, i) => {
      tl.fromTo(
        f.outer,
        {
          x: Math.round((i % 2 === 0 ? -1 : 1) * amp),
          y: Math.round((i === 1 ? -1 : 1) * 90 * S),
          rotate: Number(((i % 2 === 0 ? -1 : 1) * rotMax).toFixed(2)),
          scale: 0.78,
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          rotate: 0,
          scale: 1,
          opacity: 0.14,
          duration: 0.62,
          ease: 'back.out(1.6)',
        },
        i * 0.08
      )
    })

    if (stage) {
      setWC(stage, 'transform, clip-path, opacity')
      tl.fromTo(
        stage,
        {
          clipPath: 'inset(0% 92% 0% 0% round 0px)',
          xPercent: 5,
          skewX: -2,
          opacity: 0.65,
        },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px)',
          xPercent: 0,
          skewX: 0,
          opacity: 1,
          duration: 0.56,
          ease: 'expo.out',
          onComplete: () => gsap.set(stage, { clearProps: 'transform,clipPath,opacity,willChange' }),
        },
        0
      )
    }
  }

  const leavePortfolio = () => {
    if (!portfolio) return
    karyaFloats.forEach((f) => f.drift.pause())
    trackTl(
      'portfolio',
      gsap.timeline().to(
        karyaFloats.map((f) => f.outer),
        {
          x: (i) => Math.round((i % 2 === 0 ? -1 : 1) * 100 * S),
          y: -Math.round(50 * S),
          rotate: (i) => Number(((i % 2 === 0 ? -1 : 1) * rotMax).toFixed(2)),
          opacity: 0,
          duration: 0.36,
          ease: 'power2.in',
        },
        0
      )
    )
  }

  // =========================================================================
  // 3. TENTANG (#tentang) — giant outline marquee, line slam, skill rotation
  // =========================================================================
  const tentang = document.getElementById('tentang')
  const tentangPin = tentang?.querySelector<HTMLElement>('.v2-about-pin') ?? null
  let tentangMq: { el: HTMLElement; tween: gsap.core.Tween } | null = null
  const tentangFloats = [
    makeFloatImg('v4m-tf-1', './assets/poster-produk1.webp', 8, 4),
    makeFloatImg('v4m-tf-2', './assets/poster2.webp', -10, 5),
  ]
  const tentangFloatLayer = document.createElement('div')
  tentangFloatLayer.className = 'v4m-tentang-float-layer'
  tentangFloatLayer.setAttribute('aria-hidden', 'true')

  if (tentangPin) {
    tentangMq = makeMarquee(
      'v4m-tentang-marquee',
      ['IMMSZKYY', 'DESIGN', 'LOGO', 'BANNER', 'POSTER'],
      'right'
    )
    tentangPin.insertBefore(tentangMq.el, tentangPin.firstChild)
    tentangFloats.forEach((f) => tentangFloatLayer.appendChild(f.outer))
    tentangPin.insertBefore(tentangFloatLayer, tentangMq.el.nextSibling)
  }

  const enterTentang = () => {
    if (!tentang) return
    tentangMq?.tween.play()
    tentangFloats.forEach((f) => f.drift.play())

    const label = tentang.querySelector<HTMLElement>('.v2-label')
    const words = Array.from(tentang.querySelectorAll<HTMLElement>('.v2-about-text .v2-word'))
    const skillFrame = tentang.querySelector<HTMLElement>('.v2-skill-frame')
    const floatEls = tentangFloats.map((f) => f.outer)
    const lines = groupByLine(words)

    gsap.killTweensOf([tentangMq?.el, label, skillFrame, ...words, ...floatEls].filter(Boolean))
    setWC([label, skillFrame, ...words, ...floatEls].filter(Boolean), 'transform, opacity')

    const tl = trackTl(
      'tentang',
      gsap.timeline({
        onComplete: () => {
          clearWC([label, skillFrame, ...words, ...floatEls].filter(Boolean))
          if (skillFrame) gsap.set(skillFrame, { clearProps: 'clipPath' })
        },
      })
    )

    const aboutContent = tentang.querySelector<HTMLElement>('.v2-about-content')
    if (aboutContent) {
      setWC(aboutContent, 'transform, clip-path, opacity')
      tl.fromTo(
        aboutContent,
        {
          clipPath: 'polygon(0% 100%, 100% 70%, 100% 100%, 0% 100%)',
          scale: 1.04,
        },
        {
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
          scale: 1,
          duration: 0.54,
          ease: 'power4.out',
          onComplete: () =>
            gsap.set(aboutContent, { clearProps: 'transform,clipPath,willChange' }),
        },
        0
      )
    }

    if (tentangMq) {
      tl.fromTo(tentangMq.el, { opacity: 0 }, { opacity: 1, duration: 0.45 }, 0)
    }

    tentangFloats.forEach((f, i) => {
      tl.fromTo(
        f.outer,
        {
          x: Math.round((i % 2 === 0 ? 1 : -1) * amp),
          y: Math.round((i === 0 ? -80 : 80) * S),
          rotate: Number(((i % 2 === 0 ? 1 : -1) * rotMax).toFixed(2)),
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          rotate: 0,
          opacity: 0.16,
          duration: 0.65,
          ease: 'power4.out',
        },
        0.06 + i * 0.08
      )
    })

    if (label) {
      tl.fromTo(
        label,
        { x: -Math.round(70 * S), opacity: 0 },
        { x: 0, opacity: 1, duration: 0.36, ease: 'power4.out' },
        0.08
      )
    }

    lines.forEach((lineWords, li) => {
      const side = li % 2 === 0 ? -1 : 1
      tl.fromTo(
        lineWords,
        {
          x: Math.round(side * 125 * S),
          y: Math.round(40 * S),
          rotate: Number((side * 8 * S).toFixed(2)),
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          rotate: 0,
          opacity: 1,
          duration: 0.48,
          stagger: 0.015,
          ease: 'back.out(1.7)',
        },
        0.12 + li * 0.08
      )
    })

    if (skillFrame) {
      setWC(skillFrame, 'transform, clip-path, opacity')
      tl.fromTo(
        skillFrame,
        {
          x: Math.round(amp * 0.9),
          rotate: -Number((13 * S).toFixed(2)),
          scale: 1.08,
          clipPath: 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)',
          opacity: 0,
        },
        {
          x: 0,
          rotate: 0,
          scale: 1,
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
          opacity: 1,
          duration: 0.58,
          ease: 'back.out(1.5)',
        },
        0.24
      )
    }
  }

  const leaveTentang = () => {
    if (!tentang) return
    tentangMq?.tween.pause()
    tentangFloats.forEach((f) => f.drift.pause())
    const label = tentang.querySelector<HTMLElement>('.v2-label')
    const words = Array.from(tentang.querySelectorAll<HTMLElement>('.v2-about-text .v2-word'))
    const skillFrame = tentang.querySelector<HTMLElement>('.v2-skill-frame')
    trackTl(
      'tentang',
      gsap.timeline().to(
        [tentangMq?.el, label, skillFrame, ...tentangFloats.map((f) => f.outer), ...words].filter(
          Boolean
        ),
        {
          y: -Math.round(52 * S),
          opacity: 0,
          duration: 0.36,
          ease: 'power2.in',
        },
        0
      )
    )
  }

  // =========================================================================
  // 4. KONTAK (#penutup) — email letter slam, social links, single-row footer
  // =========================================================================
  const penutup = document.getElementById('penutup')
  const kontakSection = penutup?.querySelector<HTMLElement>('#kontak') ?? null
  const kontakFloats = [
    makeFloatImg('v4m-cf-1', './assets/poster-produk2.webp', -8, 6),
    makeFloatImg('v4m-cf-2', './assets/clothing2.webp', 9, 7),
  ]
  const kontakFloatLayer = document.createElement('div')
  kontakFloatLayer.className = 'v4m-kontak-float-layer'
  kontakFloatLayer.setAttribute('aria-hidden', 'true')

  if (kontakSection) {
    kontakFloats.forEach((f) => kontakFloatLayer.appendChild(f.outer))
    kontakSection.insertBefore(kontakFloatLayer, kontakSection.firstChild)
  }

  const enterPenutup = () => {
    if (!penutup) return
    kontakFloats.forEach((f) => f.drift.play())

    const label = penutup.querySelector<HTMLElement>('.v2-label')
    const leadWords = Array.from(penutup.querySelectorAll<HTMLElement>('.v2-contact-lead .v2-word'))
    const chars = Array.from(penutup.querySelectorAll<HTMLElement>('.v2-email-link .v2-char'))
    const links = Array.from(penutup.querySelectorAll<HTMLElement>('.v2-social-link'))
    const footer = penutup.querySelector<HTMLElement>('.v2-footer')
    const floatEls = kontakFloats.map((f) => f.outer)

    gsap.killTweensOf([label, footer, ...leadWords, ...chars, ...links, ...floatEls].filter(Boolean))
    setWC([label, footer, ...chars, ...links, ...floatEls].filter(Boolean), 'transform, opacity')

    const tl = trackTl(
      'penutup',
      gsap.timeline({
        onComplete: () =>
          clearWC([label, footer, ...chars, ...links, ...floatEls].filter(Boolean)),
      })
    )

    const contactInner = penutup.querySelector<HTMLElement>('.v2-contact-inner')
    if (contactInner) {
      setWC(contactInner, 'transform, clip-path, opacity')
      tl.fromTo(
        contactInner,
        {
          clipPath: 'inset(14% 8% 14% 8% round 22px)',
          scale: 0.9,
          opacity: 0.35,
        },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px)',
          scale: 1,
          opacity: 1,
          duration: 0.62,
          ease: 'power4.out',
          onComplete: () =>
            gsap.set(contactInner, { clearProps: 'transform,clipPath,opacity,willChange' }),
        },
        0
      )
    }

    kontakFloats.forEach((f, i) => {
      tl.fromTo(
        f.outer,
        {
          x: Math.round((i === 0 ? 1 : -1) * amp * 0.85),
          y: Math.round((i === 0 ? -65 : 65) * S),
          rotate: Number(((i === 0 ? 1 : -1) * rotMax).toFixed(2)),
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          rotate: 0,
          opacity: 0.14,
          duration: 0.62,
          ease: 'power4.out',
        },
        0.06 + i * 0.08
      )
    })

    if (label) {
      tl.fromTo(
        label,
        { x: -Math.round(64 * S), opacity: 0 },
        { x: 0, opacity: 1, duration: 0.34, ease: 'power4.out' },
        0.08
      )
    }

    if (leadWords.length) {
      tl.fromTo(
        leadWords,
        { y: Math.round(36 * S), opacity: 0 },
        { y: 0, opacity: 1, duration: 0.38, stagger: 0.025, ease: 'power3.out' },
        0.12
      )
    }

    if (chars.length) {
      chars.forEach((ch, i) => {
        tl.fromTo(
          ch,
          {
            x: Math.round(seeded(i, 13) * amp * 0.85),
            y: Math.round((seeded(i, 23) >= 0 ? 1 : -1) * 110 * S),
            rotate: Number((seeded(i, 41) * rotMax).toFixed(2)),
            scale: 1.15,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            opacity: 1,
            duration: 0.44,
            ease: 'back.out(2.0)',
          },
          0.16 + i * 0.018
        )
      })
    }

    if (links.length) {
      tl.fromTo(
        links,
        { y: Math.round(42 * S), opacity: 0 },
        { y: 0, opacity: 1, duration: 0.44, stagger: 0.09, ease: 'back.out(1.7)' },
        0.34
      )
    }

    if (footer) {
      tl.fromTo(
        footer,
        { y: Math.round(22 * S), opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out' },
        0.4
      )
    }
  }

  const leavePenutup = () => {
    if (!penutup) return
    kontakFloats.forEach((f) => f.drift.pause())
    const label = penutup.querySelector<HTMLElement>('.v2-label')
    const leadWords = Array.from(penutup.querySelectorAll<HTMLElement>('.v2-contact-lead .v2-word'))
    const chars = Array.from(penutup.querySelectorAll<HTMLElement>('.v2-email-link .v2-char'))
    const links = Array.from(penutup.querySelectorAll<HTMLElement>('.v2-social-link'))
    const footer = penutup.querySelector<HTMLElement>('.v2-footer')
    trackTl(
      'penutup',
      gsap.timeline().to(
        [label, footer, ...kontakFloats.map((f) => f.outer), ...leadWords, ...chars, ...links].filter(
          Boolean
        ),
        {
          y: -Math.round(44 * S),
          opacity: 0,
          duration: 0.34,
          ease: 'power2.in',
        },
        0
      )
    )
  }

  // IntersectionObserver with scroller #v4m-scroller triggers replayable enter/leave
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = entry.target.id
        if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          if (activePages.has(id)) continue
          activePages.add(id)
          const wasVisited = visitedOnce.has(id)
          visitedOnce.add(id)
          if (id === 'hero') enterHero(wasVisited)
          else if (id === 'portfolio') enterPortfolio()
          else if (id === 'tentang') enterTentang()
          else if (id === 'penutup') enterPenutup()
        } else if (!entry.isIntersecting || entry.intersectionRatio < 0.25) {
          if (!activePages.has(id)) continue
          activePages.delete(id)
          if (id === 'hero') leaveHero()
          else if (id === 'portfolio') leavePortfolio()
          else if (id === 'tentang') leaveTentang()
          else if (id === 'penutup') leavePenutup()
        }
      }
    },
    { root: scroller, threshold: [0.2, 0.48, 0.7] }
  )

  const targets = [hero, portfolio, tentang, penutup].filter(
    (el): el is HTMLElement => Boolean(el)
  )
  targets.forEach((el) => io.observe(el))
  disposers.push(() => io.disconnect())

  const destroy = () => {
    disposers.forEach((fn) => fn())
    pageTimelines.forEach((tl) => tl.kill())
    pageTimelines.clear()
    heroMq?.tween.kill()
    heroMq?.el.remove()
    heroFloatTween?.kill()
    tentangMq?.tween.kill()
    tentangMq?.el.remove()
    karyaFloats.forEach((f) => f.drift.kill())
    karyaLayer.remove()
    tentangFloats.forEach((f) => f.drift.kill())
    tentangFloatLayer.remove()
    kontakFloats.forEach((f) => f.drift.kill())
    kontakFloatLayer.remove()

    // Reset any inline GSAP props cleanly
    const cleanNodes: Element[] = []
    targets.forEach((sec) => {
      sec
        .querySelectorAll(
          '.ea-wordmark-solid, .ea-wordmark-hollow, [data-build-slot="portrait"] > div, [data-build-slot="left-col"], [data-build-slot="right-col"], .hrh-stage, .v2-about-content, .v2-contact-inner, .v2-label, .v2-word, .v2-char, .v2-skill-frame, .v2-social-link, .v2-footer'
        )
        .forEach((n) => cleanNodes.push(n))
    })
    if (cleanNodes.length) {
      gsap.set(cleanNodes, { clearProps: 'transform,opacity,clipPath,willChange' })
    }
  }

  return { destroy }
}
