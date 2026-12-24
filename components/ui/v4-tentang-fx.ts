import gsap from 'gsap'
import {
  applySectionEnterVisual,
  applySectionLeaveVisual,
  clearWillChange,
  getBrutalScale,
  seededUnit,
  setWillChange,
  triggerCameraShake,
  type PageTransitionCallbacks,
  type ScrollStyle,
} from './v4-brutal-motion'

const MARQUEE_ROW_1 = ['IMMSZKYY', 'LOGO', 'BANNER', 'POSTER', 'DESIGN']
const MARQUEE_ROW_2 = ['DESIGN', 'POSTER', 'BANNER', 'LOGO', 'IMMSZKYY']

interface FloatSpec {
  cls: string
  depth: 'far' | 'mid' | 'near'
  speed: number
  baseOpacity: number
  mobileShow: boolean
  type: 'img' | 'word'
  src?: string
  text?: string
  width?: number
  height?: number
  baseRot: number
}

// Strictly reuses existing assets & words already present inside #tentang / .v2-marquee-band
const FLOAT_SPECS: FloatSpec[] = [
  {
    cls: 'v4-fi-1',
    depth: 'far',
    speed: 0.45,
    baseOpacity: 0.12,
    mobileShow: true,
    type: 'img',
    src: '/assets/aistudio/1798121411459_fbc5ceaf.jpg',
    width: 896,
    height: 1600,
    baseRot: -8,
  },
  {
    cls: 'v4-fi-word-1',
    depth: 'far',
    speed: 0.5,
    baseOpacity: 0.14,
    mobileShow: true,
    type: 'word',
    text: 'CREATIVE',
    baseRot: -4,
  },
  {
    cls: 'v4-fi-2',
    depth: 'mid',
    speed: 0.9,
    baseOpacity: 0.18,
    mobileShow: true,
    type: 'img',
    src: '/assets/aistudio/1798119049538__1__e746cab5.jpg',
    width: 1200,
    height: 1600,
    baseRot: 9,
  },
  {
    cls: 'v4-fi-3',
    depth: 'mid',
    speed: 0.95,
    baseOpacity: 0.17,
    mobileShow: false,
    type: 'img',
    src: '/assets/aistudio/1798118953114_4d733fef.png',
    width: 1200,
    height: 1600,
    baseRot: -6,
  },
  {
    cls: 'v4-fi-word-2',
    depth: 'mid',
    speed: 0.85,
    baseOpacity: 0.18,
    mobileShow: false,
    type: 'word',
    text: 'CINEMA',
    baseRot: 5,
  },
  {
    cls: 'v4-fi-4',
    depth: 'near',
    speed: 1.4,
    baseOpacity: 0.24,
    mobileShow: true,
    type: 'img',
    src: '/assets/aistudio/1798119656501_df0f42d0.png',
    width: 900,
    height: 1600,
    baseRot: 11,
  },
  {
    cls: 'v4-fi-5',
    depth: 'near',
    speed: 1.25,
    baseOpacity: 0.22,
    mobileShow: false,
    type: 'img',
    src: './assets/logo.webp',
    width: 128,
    height: 128,
    baseRot: -10,
  },
]

export interface TentangFxController {
  callbacks: PageTransitionCallbacks
  updateVelocity: (velocity: number) => void
  destroy: () => void
}

function ensureDimVeil(section: HTMLElement): HTMLElement {
  let veil = section.querySelector<HTMLElement>(':scope > .v4-dim-veil')
  if (!veil) {
    veil = document.createElement('div')
    veil.className = 'v4-dim-veil'
    veil.setAttribute('aria-hidden', 'true')
    section.appendChild(veil)
  }
  return veil
}

/** Groups existing .v2-word spans by rendered visual line without mutating DOM structure. */
function groupWordsByLine(words: HTMLElement[]): HTMLElement[][] {
  if (!words.length) return []
  const lines: HTMLElement[][] = []
  let currentTop = words[0].offsetTop
  let currentLine: HTMLElement[] = []

  for (const w of words) {
    if (Math.abs(w.offsetTop - currentTop) > 14 && currentLine.length) {
      lines.push(currentLine)
      currentLine = [w]
      currentTop = w.offsetTop
    } else {
      currentLine.push(w)
    }
  }
  if (currentLine.length) lines.push(currentLine)
  return lines
}

function buildMarqueeRow(words: string[], dir: 'left' | 'right', rowIndex: number): HTMLElement {
  const row = document.createElement('div')
  row.className = `v4-mq-row v4-mq-row-${rowIndex + 1}`
  row.dataset.dir = dir

  const track = document.createElement('div')
  track.className = 'v4-mq-track'

  // Duplicate sequence twice so xPercent: -50 loops seamlessly
  for (let repeat = 0; repeat < 2; repeat++) {
    words.forEach((word, i) => {
      const span = document.createElement('span')
      const isGhost = (i + rowIndex) % 2 === 1
      span.className = `v4-mq-word${isGhost ? ' is-ghost' : ''}`
      span.textContent = word
      track.appendChild(span)
    })
  }

  row.appendChild(track)
  return row
}

export function createTentangFx(isMobile: boolean): TentangFxController {
  const scale = getBrutalScale(isMobile)
  const section = document.getElementById('tentang')
  const pin = section?.querySelector<HTMLElement>('.v2-about-pin') ?? null

  if (!section || !pin) {
    return {
      callbacks: {},
      updateVelocity: () => {},
      destroy: () => {},
    }
  }

  // Build giant outline marquee (behind text)
  const marqueeWrap = document.createElement('div')
  marqueeWrap.className = 'v4-about-marquee'
  marqueeWrap.setAttribute('aria-hidden', 'true')
  const row1 = buildMarqueeRow(MARQUEE_ROW_1, 'left', 0)
  const row2 = buildMarqueeRow(MARQUEE_ROW_2, 'right', 1)
  marqueeWrap.appendChild(row1)
  marqueeWrap.appendChild(row2)
  pin.insertBefore(marqueeWrap, pin.firstChild)

  const tracks = [
    row1.querySelector<HTMLElement>('.v4-mq-track')!,
    row2.querySelector<HTMLElement>('.v4-mq-track')!,
  ]

  // Build 3-depth floating thumbnails & words (opacity <= 0.24, behind text)
  const floatLayer = document.createElement('div')
  floatLayer.className = 'v4-about-float-layer'
  floatLayer.setAttribute('aria-hidden', 'true')

  const floatItems: Array<{
    el: HTMLElement
    inner: HTMLElement
    spec: FloatSpec
    driftTween: gsap.core.Tween | null
    pxTo: gsap.QuickToFunc | null
    pyTo: gsap.QuickToFunc | null
  }> = []

  const activeSpecs = isMobile ? FLOAT_SPECS.filter((s) => s.mobileShow) : FLOAT_SPECS

  activeSpecs.forEach((spec, i) => {
    const outer = document.createElement('div')
    outer.className = `v4-float-item v4-depth-${spec.depth} ${spec.cls}`
    outer.dataset.speed = String(spec.speed)

    // Inner wrapper handles ambient idle drift + mouse parallax separately from slam enter/leave
    const inner = document.createElement('div')
    inner.className = 'v4-float-inner'

    if (spec.type === 'img' && spec.src) {
      const img = document.createElement('img')
      img.src = spec.src
      img.alt = ''
      if (spec.width) img.width = spec.width
      if (spec.height) img.height = spec.height
      img.loading = 'lazy'
      img.decoding = 'async'
      img.draggable = false
      inner.appendChild(img)
    } else if (spec.type === 'word' && spec.text) {
      const span = document.createElement('span')
      span.className = 'v4-float-word'
      span.textContent = spec.text
      inner.appendChild(span)
    }

    outer.appendChild(inner)
    floatLayer.appendChild(outer)

    const pxTo = !isMobile
      ? gsap.quickTo(inner, 'x', { duration: 0.7, ease: 'power3.out' })
      : null
    const pyTo = !isMobile
      ? gsap.quickTo(inner, 'y', { duration: 0.7, ease: 'power3.out' })
      : null

    // Staggered ambient float (paused until #tentang is active)
    const driftAmp = (isMobile ? 6 : 12 + spec.speed * 7) * scale
    const driftTween = gsap.to(inner, {
      yPercent: seededUnit(i, 91) > 0 ? 5 : -5,
      rotation: isMobile ? spec.baseRot * 0.4 : spec.baseRot + seededUnit(i, 53) * 3.5,
      duration: 3.4 + (i % 3) * 0.9,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      paused: true,
    })

    // Seed initial subtle tilt and resting drift offset
    gsap.set(inner, {
      rotation: isMobile ? spec.baseRot * 0.45 : spec.baseRot,
      x: Math.round(seededUnit(i, 19) * driftAmp * 0.35),
    })

    floatItems.push({ el: outer, inner, spec, driftTween, pxTo, pyTo })
  })

  pin.insertBefore(floatLayer, marqueeWrap.nextSibling)

  // Infinite marquee loops (paused until #tentang is active)
  const marqueeTweens = [
    gsap.fromTo(
      tracks[0],
      { xPercent: 0 },
      { xPercent: -50, duration: isMobile ? 22 : 24, repeat: -1, ease: 'none', paused: true }
    ),
    gsap.fromTo(
      tracks[1],
      { xPercent: -50 },
      { xPercent: 0, duration: isMobile ? 26 : 28, repeat: -1, ease: 'none', paused: true }
    ),
  ]

  const marqueeSkewTo = gsap.quickTo(marqueeWrap, 'skewX', {
    duration: 0.28,
    ease: 'power3.out',
  })

  let isActive = false
  let activeTimelines: gsap.core.Timeline[] = []
  let velocityResetTimer: number | null = null

  const killTimelines = () => {
    for (const tl of activeTimelines) tl.kill()
    activeTimelines = []
  }

  const trackTl = (tl: gsap.core.Timeline) => {
    activeTimelines.push(tl)
    return tl
  }

  const setAmbientRunning = (running: boolean) => {
    isActive = running
    for (const t of marqueeTweens) {
      if (running) t.play()
      else t.pause()
    }
    for (const item of floatItems) {
      if (running) item.driftTween?.play()
      else item.driftTween?.pause()
    }
  }

  // Subtle 3-depth mouse parallax on desktop when #tentang is active
  const onPointerMove = (e: PointerEvent) => {
    if (!isActive || isMobile) return
    const vw = window.innerWidth || 1
    const vh = window.innerHeight || 1
    const nx = (e.clientX / vw - 0.5) * 2
    const ny = (e.clientY / vh - 0.5) * 2
    for (const item of floatItems) {
      const range = 22 * item.spec.speed * scale
      item.pxTo?.(nx * range)
      item.pyTo?.(ny * range * 0.7)
    }
  }

  if (!isMobile) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
  }

  const onEnter = (
    el: HTMLElement,
    direction: 1 | -1,
    _isMobile: boolean,
    style: ScrollStyle = 'horizontal-curtain'
  ) => {
    const veil = ensureDimVeil(el)
    const content = el.querySelector<HTMLElement>('.v2-about-content')
    const label = el.querySelector<HTMLElement>('.v2-label')
    const words = Array.from(el.querySelectorAll<HTMLElement>('.v2-about-text .v2-word'))
    const skillFrame = el.querySelector<HTMLElement>('.v2-skill-frame')
    const floatEls = floatItems.map((it) => it.el)

    killTimelines()
    gsap.killTweensOf([el, veil, marqueeWrap, label, skillFrame, ...words, ...floatEls])

    setWillChange([el, veil, marqueeWrap], 'transform, clip-path, opacity')
    setAmbientRunning(true)

    // Burst marquee speed on entry, then settle back to cruise
    marqueeTweens.forEach((tw, idx) => {
      gsap.fromTo(
        tw,
        { timeScale: idx === 0 ? 3.4 : 2.8 },
        { timeScale: 1, duration: 0.95, ease: 'power3.out' }
      )
    })

    const pageTl = trackTl(
      gsap.timeline({
        onComplete: () => {
          gsap.set(el, { clearProps: 'transform,clipPath' })
          clearWillChange([el, veil, marqueeWrap])
        },
      })
    )

    applySectionEnterVisual(pageTl, el, veil, style, direction, scale, isMobile)

    const mqFrom =
      style === 'horizontal-curtain'
        ? { opacity: 0, xPercent: direction * 14, yPercent: 0 }
        : style === 'iris-zoom'
          ? { opacity: 0, scale: 0.88, yPercent: 0 }
          : { opacity: 0, yPercent: direction * 18 }
    pageTl.fromTo(
      marqueeWrap,
      mqFrom,
      { opacity: 1, xPercent: 0, yPercent: 0, scale: 1, duration: 0.65, ease: 'power3.out' },
      0.08
    )

    // 2. 3-depth floating thumbnails fly in from varied outer edges
    floatItems.forEach((item, i) => {
      const { el: fEl, spec } = item
      const targetOp = isMobile ? Math.min(0.16, spec.baseOpacity * 0.85) : spec.baseOpacity
      const fromX = Math.round(seededUnit(i, 7) * (isMobile ? 80 : 220) * spec.speed * scale)
      const fromY = Math.round(
        direction * (isMobile ? 50 : 120) * spec.speed * scale +
          seededUnit(i, 17) * (isMobile ? 25 : 80) * scale
      )
      const fromRot = Number(
        (seededUnit(i, 29) * (isMobile ? 7 : 22) * scale).toFixed(2)
      )

      setWillChange(fEl, 'transform, opacity')
      trackTl(
        gsap.timeline({ onComplete: () => clearWillChange(fEl) }).fromTo(
          fEl,
          { x: fromX, y: fromY, rotate: fromRot, scale: 0.72 + spec.speed * 0.14, opacity: 0 },
          {
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            opacity: targetOp,
            duration: (isMobile ? 0.62 : 0.88) + (1.4 - spec.speed) * 0.18,
            delay: 0.1 + (1.4 - spec.speed) * 0.08 + i * 0.03,
            ease: 'power4.out',
          }
        )
      )
    })

    // 3. Label hard-cut slam
    if (label) {
      setWillChange(label, 'transform, opacity')
      trackTl(
        gsap.timeline({ onComplete: () => clearWillChange(label) })
          .fromTo(
            label,
            { x: -Math.round((isMobile ? 36 : 90) * scale), opacity: 0 },
            {
              x: 0,
              duration: 0.42,
              delay: 0.14,
              ease: 'power4.out',
            }
          )
          .to(label, { opacity: 1, duration: 0.14, ease: 'steps(3)' }, 0.14)
      )
    }

    // 4. Line-by-line BRUTAL slam for existing Tentang copy words
    if (words.length) {
      setWillChange(words, 'transform, opacity')
      const lines = groupWordsByLine(words)
      const textTl = trackTl(
        gsap.timeline({
          delay: 0.18,
          onComplete: () => clearWillChange(words),
        })
      )

      lines.forEach((lineWords, lineIdx) => {
        const lineStart = lineIdx * (isMobile ? 0.075 : 0.095)
        const side = lineIdx % 2 === 0 ? -1 : 1
        const fromX = Math.round(side * (isMobile ? 48 : 150) * scale)
        const fromRot = Number((side * (isMobile ? 3 : 8) * scale).toFixed(2))

        textTl.fromTo(
          lineWords,
          {
            x: fromX,
            y: 0,
            yPercent: Math.round((isMobile ? 75 : 130) * scale),
            rotate: fromRot,
            scale: 1 + 0.06 * scale,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            yPercent: 0,
            rotate: 0,
            scale: 1,
            duration: isMobile ? 0.46 : 0.58,
            stagger: isMobile ? 0.014 : 0.02,
            ease: lineIdx % 2 === 0 ? 'back.out(2.0)' : 'power4.out',
          },
          lineStart
        )

        textTl.to(
          lineWords,
          {
            opacity: 1,
            duration: 0.18,
            stagger: isMobile ? 0.01 : 0.015,
            ease: 'steps(3)',
          },
          lineStart
        )
      })
    }

    // 5. Skill image reveal matched to active ScrollStyle + camera shake on land
    if (skillFrame) {
      setWillChange(skillFrame, 'transform, clip-path, opacity')
      const startFrameClip =
        style === 'iris-zoom'
          ? 'inset(22% 22% 22% 22% round 18px)'
          : style === 'horizontal-curtain'
            ? direction > 0
              ? 'inset(0% 100% 0% 0% round 0px)'
              : 'inset(0% 0% 0% 100% round 0px)'
            : style === 'slide-snappy'
              ? direction > 0
                ? 'inset(100% 0% 0% 0% round 0px)'
                : 'inset(0% 0% 100% 0% round 0px)'
              : direction > 0
                ? 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)'
                : 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)'
      const endFrameClip =
        style === 'diagonal-blade'
          ? 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'
          : 'inset(0% 0% 0% 0% round 0px)'

      const frameFrom =
        style === 'horizontal-curtain'
          ? {
              x: Math.round((isMobile ? 88 : 220) * scale),
              y: 0,
              rotate: Number(((isMobile ? 2 : 5) * scale).toFixed(2)),
              scale: 1.04,
            }
          : style === 'iris-zoom'
            ? { x: 0, y: 0, rotate: 0, scale: 0.84 }
            : style === 'slide-snappy'
              ? {
                  x: 0,
                  y: Math.round(direction * (isMobile ? 54 : 130) * scale),
                  rotate: 0,
                  scale: 1.06,
                }
              : {
                  x: Math.round((isMobile ? 64 : 185) * scale),
                  y: Math.round(direction * (isMobile ? 36 : 95) * scale),
                  rotate: Number(((isMobile ? -5 : -14) * scale).toFixed(2)),
                  scale: 1 + 0.16 * scale,
                }

      const frameTl = trackTl(
        gsap.timeline({
          delay: isMobile ? 0.24 : 0.28,
          onComplete: () => {
            gsap.set(skillFrame, { clearProps: 'clipPath' })
            clearWillChange(skillFrame)
            if (!isMobile && content) {
              const shake = triggerCameraShake(content, isMobile)
              if (shake) trackTl(shake)
            }
          },
        })
      )

      frameTl
        .fromTo(
          skillFrame,
          {
            ...frameFrom,
            clipPath: startFrameClip,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            clipPath: endFrameClip,
            duration: isMobile ? 0.56 : 0.72,
            ease: style === 'iris-zoom' ? 'power4.out' : 'back.out(1.6)',
          },
          0
        )
        .to(skillFrame, { opacity: 1, duration: 0.18, ease: 'steps(2)' }, 0)
    }
  }

  const onLeave = (
    el: HTMLElement,
    direction: 1 | -1,
    _isMobile: boolean,
    style: ScrollStyle = 'slide-snappy'
  ) => {
    const veil = ensureDimVeil(el)
    const label = el.querySelector<HTMLElement>('.v2-label')
    const words = Array.from(el.querySelectorAll<HTMLElement>('.v2-about-text .v2-word'))
    const skillFrame = el.querySelector<HTMLElement>('.v2-skill-frame')
    const floatEls = floatItems.map((it) => it.el)

    killTimelines()
    gsap.killTweensOf([el, veil, marqueeWrap, label, skillFrame, ...words, ...floatEls])

    setWillChange([el, veil, marqueeWrap, ...floatEls], 'transform, opacity')

    // Brief marquee speed punch then pause ambient motion once offscreen
    marqueeTweens.forEach((tw) => {
      gsap.to(tw, { timeScale: 4.2, duration: 0.28, ease: 'power2.in' })
    })

    const leaveTl = trackTl(
      gsap.timeline({
        onComplete: () => {
          setAmbientRunning(false)
          marqueeTweens.forEach((tw) => gsap.set(tw, { timeScale: 1 }))
          gsap.set(el, { clearProps: 'transform,clipPath' })
          gsap.set(veil, { opacity: 0 })
          clearWillChange([el, veil, marqueeWrap, ...floatEls])
        },
      })
    )

    applySectionLeaveVisual(leaveTl, el, veil, style, direction, scale, isMobile)
    leaveTl.to(
      marqueeWrap,
      {
        opacity: 0,
        xPercent: style === 'horizontal-curtain' ? -direction * 14 : 0,
        yPercent: style === 'horizontal-curtain' ? 0 : -direction * 14,
        duration: 0.36,
        ease: 'power2.in',
      },
      0
    )

    // Scatter 3-depth floating thumbnails outward proportionally to depth
    floatItems.forEach((item, i) => {
      const distX = Math.round(
        seededUnit(i, 41) * (isMobile ? 95 : 260) * item.spec.speed * scale
      )
      const distY = Math.round(
        -direction * (isMobile ? 60 : 170) * item.spec.speed * scale
      )
      const rot = Number(
        (seededUnit(i, 59) * (isMobile ? 8 : 24) * scale).toFixed(2)
      )
      leaveTl.to(
        item.el,
        { x: distX, y: distY, rotate: rot, opacity: 0, duration: 0.38, ease: 'power3.in' },
        0
      )
    })

    // Scatter label, words, and skill frame
    if (label) {
      leaveTl.to(
        label,
        { x: -Math.round((isMobile ? 36 : 90) * scale), opacity: 0, duration: 0.28, ease: 'power2.in' },
        0
      )
    }

    if (words.length) {
      const lines = groupWordsByLine(words)
      lines.forEach((lineWords, lineIdx) => {
        const side = lineIdx % 2 === 0 ? 1 : -1
        leaveTl.to(
          lineWords,
          {
            x: Math.round(side * (isMobile ? 42 : 120) * scale),
            y: -direction * Math.round((isMobile ? 34 : 85) * scale),
            rotate: Number((side * (isMobile ? 3 : 9) * scale).toFixed(2)),
            opacity: 0,
            duration: 0.32,
            ease: 'power3.in',
          },
          lineIdx * 0.02
        )
      })
    }

    if (skillFrame) {
      leaveTl.to(
        skillFrame,
        {
          x: Math.round((isMobile ? 55 : 190) * scale),
          y: -direction * Math.round((isMobile ? 40 : 110) * scale),
          rotate: Number(((isMobile ? 5 : 16) * scale).toFixed(2)),
          opacity: 0,
          duration: 0.36,
          ease: 'power3.in',
        },
        0.04
      )
    }
  }

  const updateVelocity = (velocity: number) => {
    if (!isActive) return
    const absVel = Math.abs(velocity)
    const skew = gsap.utils.clamp(
      -(isMobile ? 4 : 10) * scale,
      (isMobile ? 4 : 10) * scale,
      velocity * 0.25 * scale
    )
    marqueeSkewTo(skew)

    const boost = gsap.utils.clamp(1, isMobile ? 2.6 : 4.2, 1 + absVel * 0.14 * scale)
    marqueeTweens.forEach((tw) => tw.timeScale(boost))

    if (velocityResetTimer !== null) window.clearTimeout(velocityResetTimer)
    velocityResetTimer = window.setTimeout(() => {
      marqueeSkewTo(0)
      if (isActive) {
        marqueeTweens.forEach((tw) =>
          gsap.to(tw, { timeScale: 1, duration: 0.45, ease: 'power2.out' })
        )
      }
    }, 140)
  }

  const destroy = () => {
    killTimelines()
    if (velocityResetTimer !== null) window.clearTimeout(velocityResetTimer)
    if (!isMobile) {
      window.removeEventListener('pointermove', onPointerMove)
    }
    marqueeTweens.forEach((t) => t.kill())
    floatItems.forEach((it) => it.driftTween?.kill())
    marqueeWrap.remove()
    floatLayer.remove()

    const words = section.querySelectorAll<HTMLElement>('.v2-about-text .v2-word')
    const label = section.querySelector<HTMLElement>('.v2-label')
    const skillFrame = section.querySelector<HTMLElement>('.v2-skill-frame')
    gsap.set([label, skillFrame, ...Array.from(words)].filter(Boolean), {
      clearProps: 'transform,opacity,clipPath,willChange',
    })
  }

  return {
    callbacks: { onEnter, onLeave },
    updateVelocity,
    destroy,
  }
}
