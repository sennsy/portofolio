import gsap from 'gsap'
import {
  clearWillChange,
  getBrutalScale,
  seededUnit,
  setWillChange,
  triggerCameraShake,
  type PageTransitionCallbacks,
} from './v4-brutal-motion'

interface ContactFloatSpec {
  cls: string
  src: string
  speed: number
  baseOpacity: number
  baseRot: number
  mobileShow: boolean
}

// Reuses only existing images already present inside #kontak .v2-decor-layer
const CONTACT_FLOATS: ContactFloatSpec[] = [
  {
    cls: 'v4-cf-1',
    src: './assets/poster-produk2.webp',
    speed: 0.7,
    baseOpacity: 0.16,
    baseRot: -7,
    mobileShow: true,
  },
  {
    cls: 'v4-cf-2',
    src: './assets/Feed-2.webp',
    speed: 1.15,
    baseOpacity: 0.2,
    baseRot: 9,
    mobileShow: false,
  },
  {
    cls: 'v4-cf-3',
    src: './assets/clothing2.webp',
    speed: 1.35,
    baseOpacity: 0.2,
    baseRot: -5,
    mobileShow: true,
  },
  {
    cls: 'v4-cf-4',
    src: './assets/banner.webp',
    speed: 0.65,
    baseOpacity: 0.14,
    baseRot: 6,
    mobileShow: false,
  },
]

export interface KontakFxController {
  callbacks: PageTransitionCallbacks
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

export function createKontakFx(isMobile: boolean): KontakFxController {
  const scale = getBrutalScale(isMobile)
  const closingEl = document.getElementById('penutup')
  const kontakSection = closingEl?.querySelector<HTMLElement>('#kontak') ?? null

  if (!closingEl || !kontakSection) {
    return {
      callbacks: {},
      destroy: () => {},
    }
  }

  // Build subtle background floating thumbnail layer (opacity <= 0.2, behind copy)
  const floatLayer = document.createElement('div')
  floatLayer.className = 'v4-contact-float-layer'
  floatLayer.setAttribute('aria-hidden', 'true')

  const activeSpecs = isMobile
    ? CONTACT_FLOATS.filter((s) => s.mobileShow)
    : CONTACT_FLOATS

  const floatItems: Array<{
    el: HTMLElement
    inner: HTMLElement
    spec: ContactFloatSpec
    driftTween: gsap.core.Tween | null
  }> = []

  activeSpecs.forEach((spec, i) => {
    const outer = document.createElement('div')
    outer.className = `v4-contact-float ${spec.cls}`

    const inner = document.createElement('div')
    inner.className = 'v4-contact-float-inner'

    const img = document.createElement('img')
    img.src = spec.src
    img.alt = ''
    img.width = 760
    img.height = 991
    img.loading = 'lazy'
    img.decoding = 'async'
    img.draggable = false
    inner.appendChild(img)
    outer.appendChild(inner)
    floatLayer.appendChild(outer)

    const driftTween = gsap.to(inner, {
      yPercent: seededUnit(i, 71) > 0 ? 5 : -5,
      rotation: isMobile ? spec.baseRot * 0.45 : spec.baseRot + seededUnit(i, 37) * 3,
      duration: 3.8 + i * 0.7,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      paused: true,
    })

    gsap.set(inner, {
      rotation: isMobile ? spec.baseRot * 0.45 : spec.baseRot,
    })

    floatItems.push({ el: outer, inner, spec, driftTween })
  })

  kontakSection.insertBefore(floatLayer, kontakSection.firstChild)

  let activeTimelines: gsap.core.Timeline[] = []

  const killTimelines = () => {
    for (const tl of activeTimelines) tl.kill()
    activeTimelines = []
  }

  const trackTl = (tl: gsap.core.Timeline) => {
    activeTimelines.push(tl)
    return tl
  }

  const setAmbientRunning = (running: boolean) => {
    for (const item of floatItems) {
      if (running) item.driftTween?.play()
      else item.driftTween?.pause()
    }
  }

  const onEnter = (el: HTMLElement, direction: 1 | -1) => {
    const veil = ensureDimVeil(el)
    const inner = el.querySelector<HTMLElement>('.v2-contact-inner')
    const label = el.querySelector<HTMLElement>('.v2-label')
    const leadWords = Array.from(el.querySelectorAll<HTMLElement>('.v2-contact-lead .v2-word'))
    const emailChars = Array.from(el.querySelectorAll<HTMLElement>('.v2-email-link .v2-char'))
    const socialLinks = Array.from(el.querySelectorAll<HTMLElement>('.v2-social-link'))
    const footer = el.querySelector<HTMLElement>('.v2-footer')
    const floatEls = floatItems.map((it) => it.el)

    killTimelines()
    gsap.killTweensOf([
      el,
      veil,
      label,
      footer,
      ...leadWords,
      ...emailChars,
      ...socialLinks,
      ...floatEls,
    ])

    // 1. Diagonal clip-path wipe + veil clear
    const startClip =
      direction > 0
        ? 'polygon(0% 100%, 100% 80%, 100% 100%, 0% 100%)'
        : 'polygon(0% 0%, 100% 0%, 100% 20%, 0% 0%)'
    const fullClip = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'

    setWillChange([el, veil], 'transform, clip-path, opacity')
    setAmbientRunning(true)

    trackTl(
      gsap.timeline({
        onComplete: () => {
          gsap.set(el, { clearProps: 'transform,clipPath' })
          clearWillChange([el, veil])
        },
      })
        .fromTo(
          el,
          { clipPath: startClip, scale: 1 + 0.035 * scale },
          {
            clipPath: fullClip,
            scale: 1,
            duration: isMobile ? 0.56 : 0.78,
            ease: 'power4.out',
          },
          0
        )
        .fromTo(
          veil,
          { opacity: 0.44 },
          { opacity: 0, duration: 0.52, ease: 'power3.out' },
          0.06
        )
    )

    // 2. Subtle background floating thumbnails fly in
    floatItems.forEach((item, i) => {
      const targetOp = isMobile
        ? Math.min(0.13, item.spec.baseOpacity * 0.8)
        : item.spec.baseOpacity
      const fromX = Math.round(seededUnit(i, 61) * (isMobile ? 60 : 190) * item.spec.speed * scale)
      const fromY = Math.round(
        direction * (isMobile ? 45 : 110) * item.spec.speed * scale
      )
      setWillChange(item.el, 'transform, opacity')
      trackTl(
        gsap.timeline({ onComplete: () => clearWillChange(item.el) }).fromTo(
          item.el,
          {
            x: fromX,
            y: fromY,
            rotate: Number((seededUnit(i, 83) * (isMobile ? 6 : 18) * scale).toFixed(2)),
            scale: 0.78,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            opacity: targetOp,
            duration: isMobile ? 0.65 : 0.9,
            delay: 0.14 + i * 0.06,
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
            { x: -Math.round((isMobile ? 32 : 84) * scale), opacity: 0 },
            { x: 0, duration: 0.38, delay: 0.12, ease: 'power4.out' }
          )
          .to(label, { opacity: 1, duration: 0.12, ease: 'steps(3)' }, 0.12)
      )
    }

    // 4. Lead sentence words slam in crisply
    if (leadWords.length) {
      setWillChange(leadWords, 'transform, opacity')
      const leadTl = trackTl(
        gsap.timeline({
          delay: 0.16,
          onComplete: () => clearWillChange(leadWords),
        })
      )
      leadWords.forEach((word, i) => {
        const side = i % 2 === 0 ? -1 : 1
        leadTl.fromTo(
          word,
          {
            x: Math.round(side * (isMobile ? 22 : 58) * scale),
            y: Math.round((isMobile ? 24 : 52) * scale),
            rotate: Number((side * (isMobile ? 2 : 5) * scale).toFixed(2)),
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotate: 0,
            opacity: 1,
            duration: isMobile ? 0.38 : 0.48,
            ease: 'power4.out',
          },
          i * 0.028
        )
      })
    }

    // 5. Giant email letter-by-letter BRUTAL slam from varied directions
    if (emailChars.length) {
      setWillChange(emailChars, 'transform, opacity')
      const charTl = trackTl(
        gsap.timeline({
          delay: isMobile ? 0.2 : 0.24,
          onComplete: () => {
            clearWillChange(emailChars)
            if (!isMobile && inner) {
              const shake = triggerCameraShake(inner, isMobile)
              if (shake) trackTl(shake)
            }
          },
        })
      )

      emailChars.forEach((ch, i) => {
        const ux = seededUnit(i, 13)
        const uy = seededUnit(i, 27)
        const ur = seededUnit(i, 43)
        const fromX = Math.round(ux * (isMobile ? 54 : 185) * scale)
        const fromY = Math.round(
          (uy >= 0 ? 1 : -1) * (isMobile ? 42 : 115 + Math.abs(uy) * 55) * scale
        )
        const fromRot = Number((ur * (isMobile ? 9 : 28) * scale).toFixed(2))
        const startAt = i * (isMobile ? 0.016 : 0.022)

        charTl.fromTo(
          ch,
          {
            x: fromX,
            y: fromY,
            rotate: fromRot,
            scale: 1 + 0.22 * scale,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            duration: isMobile ? 0.42 : 0.52,
            ease: i % 3 === 0 ? 'power4.out' : 'back.out(2.1)',
          },
          startAt
        )

        charTl.to(
          ch,
          {
            opacity: 1,
            duration: 0.12,
            ease: 'steps(2)',
          },
          startAt
        )
      })
    }

    // 6. Staggered WhatsApp / Instagram social links
    if (socialLinks.length) {
      setWillChange(socialLinks, 'transform, opacity')
      const socialTl = trackTl(
        gsap.timeline({
          delay: isMobile ? 0.34 : 0.46,
          onComplete: () => clearWillChange(socialLinks),
        })
      )
      socialLinks.forEach((link, i) => {
        socialTl
          .fromTo(
            link,
            {
              x: Math.round((i % 2 === 0 ? -1 : 1) * (isMobile ? 28 : 80) * scale),
              y: Math.round((isMobile ? 26 : 58) * scale),
              rotate: Number(((i % 2 === 0 ? -2 : 2) * scale).toFixed(2)),
              opacity: 0,
            },
            {
              x: 0,
              y: 0,
              rotate: 0,
              duration: isMobile ? 0.42 : 0.54,
              ease: 'back.out(1.8)',
            },
            i * 0.09
          )
          .to(link, { opacity: 1, duration: 0.16, ease: 'steps(2)' }, i * 0.09)
      })
    }

    // 7. Integrated single-row footer settles crisply
    if (footer) {
      setWillChange(footer, 'transform, opacity')
      trackTl(
        gsap.timeline({ onComplete: () => clearWillChange(footer) }).fromTo(
          footer,
          { y: Math.round((isMobile ? 16 : 30) * scale), opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.46,
            delay: isMobile ? 0.38 : 0.52,
            ease: 'power3.out',
          }
        )
      )
    }
  }

  const onLeave = (el: HTMLElement, direction: 1 | -1) => {
    const veil = ensureDimVeil(el)
    const label = el.querySelector<HTMLElement>('.v2-label')
    const leadWords = Array.from(el.querySelectorAll<HTMLElement>('.v2-contact-lead .v2-word'))
    const emailChars = Array.from(el.querySelectorAll<HTMLElement>('.v2-email-link .v2-char'))
    const socialLinks = Array.from(el.querySelectorAll<HTMLElement>('.v2-social-link'))
    const footer = el.querySelector<HTMLElement>('.v2-footer')
    const floatEls = floatItems.map((it) => it.el)

    killTimelines()
    gsap.killTweensOf([
      el,
      veil,
      label,
      footer,
      ...leadWords,
      ...emailChars,
      ...socialLinks,
      ...floatEls,
    ])

    setWillChange([el, veil, ...floatEls], 'transform, opacity')
    const leaveScale = Number((1 - 0.08 * scale).toFixed(3))

    const leaveTl = trackTl(
      gsap.timeline({
        onComplete: () => {
          setAmbientRunning(false)
          gsap.set(el, { clearProps: 'transform,clipPath' })
          gsap.set(veil, { opacity: 0 })
          clearWillChange([el, veil, ...floatEls])
        },
      })
    )

    leaveTl
      .to(el, { scale: leaveScale, duration: 0.48, ease: 'power3.inOut' }, 0)
      .to(veil, { opacity: 0.48, duration: 0.42, ease: 'power2.out' }, 0)

    floatItems.forEach((item, i) => {
      leaveTl.to(
        item.el,
        {
          x: Math.round(seededUnit(i, 53) * (isMobile ? 75 : 220) * item.spec.speed * scale),
          y: Math.round(-direction * (isMobile ? 55 : 140) * item.spec.speed * scale),
          rotate: Number((seededUnit(i, 97) * (isMobile ? 8 : 22) * scale).toFixed(2)),
          opacity: 0,
          duration: 0.36,
          ease: 'power3.in',
        },
        0
      )
    })

    if (label) {
      leaveTl.to(
        label,
        { x: -Math.round((isMobile ? 30 : 80) * scale), opacity: 0, duration: 0.24, ease: 'power2.in' },
        0
      )
    }

    if (leadWords.length) {
      leaveTl.to(
        leadWords,
        {
          y: -direction * Math.round((isMobile ? 28 : 65) * scale),
          opacity: 0,
          duration: 0.28,
          stagger: 0.012,
          ease: 'power2.in',
        },
        0
      )
    }

    if (emailChars.length) {
      emailChars.forEach((ch, i) => {
        leaveTl.to(
          ch,
          {
            x: Math.round(seededUnit(i, 33) * (isMobile ? 48 : 140) * scale),
            y: Math.round(-direction * (isMobile ? 34 : 95 + Math.abs(seededUnit(i, 67)) * 45) * scale),
            rotate: Number((seededUnit(i, 19) * (isMobile ? 10 : 30) * scale).toFixed(2)),
            opacity: 0,
            duration: 0.32,
            ease: 'power3.in',
          },
          i * 0.008
        )
      })
    }

    if (socialLinks.length) {
      leaveTl.to(
        socialLinks,
        {
          y: -direction * Math.round((isMobile ? 22 : 55) * scale),
          opacity: 0,
          duration: 0.26,
          stagger: 0.03,
          ease: 'power2.in',
        },
        0.04
      )
    }

    if (footer) {
      leaveTl.to(
        footer,
        { y: Math.round((isMobile ? 14 : 24) * scale), opacity: 0, duration: 0.24, ease: 'power2.in' },
        0.04
      )
    }
  }

  const destroy = () => {
    killTimelines()
    floatItems.forEach((it) => it.driftTween?.kill())
    floatLayer.remove()

    const label = closingEl.querySelector<HTMLElement>('.v2-label')
    const footer = closingEl.querySelector<HTMLElement>('.v2-footer')
    const nodes = [
      label,
      footer,
      ...Array.from(closingEl.querySelectorAll<HTMLElement>('.v2-contact-lead .v2-word')),
      ...Array.from(closingEl.querySelectorAll<HTMLElement>('.v2-email-link .v2-char')),
      ...Array.from(closingEl.querySelectorAll<HTMLElement>('.v2-social-link')),
    ].filter(Boolean)

    gsap.set(nodes, { clearProps: 'transform,opacity,willChange' })
  }

  return {
    callbacks: { onEnter, onLeave },
    destroy,
  }
}
