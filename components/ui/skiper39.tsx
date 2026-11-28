'use client'

import { gsap } from 'gsap'
import { useEffect, useRef } from 'react'

export interface CrowdCanvasProps {
  src?: string
  rows?: number
  cols?: number
  className?: string
}

export interface Skiper39Props {
  src?: string
  rows?: number
  cols?: number
  eyebrow?: string
  headline?: string
  watermark?: string
  className?: string
}

const DEFAULT_CROWD_SRC = './assets/crowd-peeps.png'

const CrowdCanvas = ({
  src = DEFAULT_CROWD_SRC,
  rows = 15,
  cols = 7,
  className = '',
}: CrowdCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const config = { src, rows, cols }

    // UTILS
    const randomRange = (min: number, max: number) =>
      min + Math.random() * (max - min)
    const randomIndex = (array: unknown[]) => randomRange(0, array.length) | 0
    const removeFromArray = <T,>(array: T[], i: number): T =>
      array.splice(i, 1)[0]
    const removeItemFromArray = <T,>(array: T[], item: T): T | undefined => {
      const idx = array.indexOf(item)
      return idx >= 0 ? removeFromArray(array, idx) : undefined
    }
    const removeRandomFromArray = <T,>(array: T[]): T =>
      removeFromArray(array, randomIndex(array))
    const getRandomFromArray = <T,>(array: T[]): T =>
      array[randomIndex(array) | 0]

    type Peep = {
      image: HTMLImageElement
      rect: [number, number, number, number]
      baseWidth: number
      baseHeight: number
      width: number
      height: number
      x: number
      y: number
      anchorY: number
      scaleX: number
      walk: gsap.core.Timeline | null
      setScale: (scale: number) => void
      render: (context: CanvasRenderingContext2D) => void
    }

    type Stage = {
      width: number
      height: number
      dpr: number
      scale: number
    }

    const stage: Stage = {
      width: 0,
      height: 0,
      dpr: 1,
      scale: 1,
    }

    const resetPeep = ({ stage: s, peep }: { stage: Stage; peep: Peep }) => {
      const direction = Math.random() > 0.5 ? 1 : -1
      const hopMargin = Math.max(6, 10 * s.scale)
      // Distribute crowd depth from just below the top edge (never flat-clipping heads) down into the foreground
      const maxTopY = hopMargin + 4
      const maxBottomY = Math.max(maxTopY + 12, s.height - peep.height * 0.58)
      const depth = gsap.parseEase('power2.out')(Math.random())
      const startY = maxTopY + depth * (maxBottomY - maxTopY)

      let startX: number
      let endX: number

      if (direction === 1) {
        startX = -peep.width
        endX = s.width + peep.width
        peep.scaleX = 1
      } else {
        startX = s.width + peep.width
        endX = -peep.width
        peep.scaleX = -1
      }

      peep.x = startX
      peep.y = startY
      peep.anchorY = startY

      return { startX, startY, endX }
    }

    const normalWalk = ({
      peep,
      props,
    }: {
      peep: Peep
      props: { startX: number; startY: number; endX: number }
    }) => {
      const { startY, endX } = props
      const xDuration = Math.max(8, (stage.width / 135) * randomRange(0.85, 1.2))
      const yDuration = 0.28
      const hop = Math.max(5, 8.5 * stage.scale)

      const tl = gsap.timeline()
      tl.timeScale(randomRange(0.55, 1.35))
      tl.to(
        peep,
        {
          duration: xDuration,
          x: endX,
          ease: 'none',
        },
        0
      )
      tl.to(
        peep,
        {
          duration: yDuration,
          repeat: Math.max(1, Math.floor(xDuration / yDuration)),
          yoyo: true,
          y: startY - hop,
          ease: 'sine.inOut',
        },
        0
      )

      return tl
    }

    const walks = [normalWalk]

    const createPeep = ({
      image,
      rect,
    }: {
      image: HTMLImageElement
      rect: [number, number, number, number]
    }): Peep => {
      const peep: Peep = {
        image,
        rect,
        baseWidth: rect[2],
        baseHeight: rect[3],
        width: rect[2],
        height: rect[3],
        x: 0,
        y: 0,
        anchorY: 0,
        scaleX: 1,
        walk: null,
        setScale: (scale: number) => {
          peep.width = peep.baseWidth * scale
          peep.height = peep.baseHeight * scale
        },
        render: (context: CanvasRenderingContext2D) => {
          context.save()
          if (peep.scaleX === -1) {
            context.translate(peep.x + peep.width, peep.y)
            context.scale(-1, 1)
          } else {
            context.translate(peep.x, peep.y)
          }
          context.drawImage(
            peep.image,
            peep.rect[0],
            peep.rect[1],
            peep.rect[2],
            peep.rect[3],
            0,
            0,
            peep.width,
            peep.height
          )
          context.restore()
        },
      }
      return peep
    }

    const img = new Image()
    img.decoding = 'async'
    const allPeeps: Peep[] = []
    const availablePeeps: Peep[] = []
    const crowd: Peep[] = []
    let isVisible = true
    let isInitialized = false
    let tickerActive = false

    const createPeeps = () => {
      const { rows: r, cols: c } = config
      const { naturalWidth: width, naturalHeight: height } = img
      if (!width || !height) return
      const total = r * c
      const rectWidth = width / r
      const rectHeight = height / c

      allPeeps.length = 0
      for (let i = 0; i < total; i++) {
        allPeeps.push(
          createPeep({
            image: img,
            rect: [
              (i % r) * rectWidth,
              ((i / r) | 0) * rectHeight,
              rectWidth,
              rectHeight,
            ],
          })
        )
      }
    }

    const removePeepFromCrowd = (peep: Peep) => {
      removeItemFromArray(crowd, peep)
      availablePeeps.push(peep)
    }

    const addPeepToCrowd = () => {
      const peep = removeRandomFromArray(availablePeeps)
      const walk = getRandomFromArray(walks)({
        peep,
        props: resetPeep({ peep, stage }),
      }).eventCallback('onComplete', () => {
        removePeepFromCrowd(peep)
        if (availablePeeps.length) addPeepToCrowd()
      })

      peep.walk = walk
      crowd.push(peep)
      crowd.sort((a, b) => a.anchorY - b.anchorY)
      return peep
    }

    const initCrowd = () => {
      // Scale active crowd density gracefully on narrow mobile viewports so characters stay readable & crisp
      const targetCount =
        stage.width < 520
          ? Math.min(36, availablePeeps.length)
          : stage.width < 900
            ? Math.min(62, availablePeeps.length)
            : availablePeeps.length

      for (let i = 0; i < targetCount && availablePeeps.length; i++) {
        const peep = addPeepToCrowd()
        peep.walk?.progress(Math.random())
        if (reducedMotion) {
          peep.walk?.pause()
        }
      }
    }

    const render = () => {
      if (!canvas || !isInitialized) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.save()
      ctx.scale(stage.dpr, stage.dpr)

      for (let i = 0; i < crowd.length; i++) {
        crowd[i].render(ctx)
      }

      ctx.restore()
    }

    const setRunning = (running: boolean) => {
      if (reducedMotion) return
      if (running && !tickerActive && isInitialized) {
        crowd.forEach((p) => p.walk?.resume())
        gsap.ticker.add(render)
        tickerActive = true
      } else if (!running && tickerActive) {
        gsap.ticker.remove(render)
        crowd.forEach((p) => p.walk?.pause())
        tickerActive = false
      }
    }

    let lastWidth = 0
    const resize = () => {
      if (!canvas || !allPeeps.length) return
      const nextWidth = canvas.clientWidth
      const nextHeight = canvas.clientHeight
      if (!nextWidth || !nextHeight) return
      // Ignore tiny mobile browser chrome address-bar height jitters
      if (isInitialized && Math.abs(nextWidth - lastWidth) < 2 && Math.abs(nextHeight - stage.height) < 40) {
        return
      }
      lastWidth = nextWidth

      stage.width = nextWidth
      stage.height = nextHeight
      stage.dpr = Math.min(window.devicePixelRatio || 1, 2)
      // Proportionally size OpenPeeps characters across desktop & mobile so heads sit cleanly near the top band
      const heightScale = (stage.height * 0.84) / 324
      const widthScale = Math.min(0.84, Math.max(0.54, stage.width / 1280))
      stage.scale = Math.min(0.84, Math.max(0.54, Math.min(heightScale, widthScale * 1.12)))

      canvas.width = Math.round(stage.width * stage.dpr)
      canvas.height = Math.round(stage.height * stage.dpr)

      crowd.forEach((peep) => {
        peep.walk?.kill()
        peep.walk = null
      })

      crowd.length = 0
      availablePeeps.length = 0
      allPeeps.forEach((p) => {
        p.setScale(stage.scale)
        availablePeeps.push(p)
      })

      initCrowd()
      render()
    }

    const init = () => {
      createPeeps()
      isInitialized = true
      resize()
      if (!reducedMotion && isVisible && !document.hidden) {
        setRunning(true)
      }
    }

    img.onload = init
    img.src = config.src

    let resizeTimer: number | undefined
    const handleResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(resize, 120)
    }

    const handleVisibility = () => {
      setRunning(isVisible && !document.hidden)
    }

    let observer: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting)
          setRunning(isVisible && !document.hidden)
        },
        { rootMargin: '120px 0px' }
      )
      observer.observe(canvas)
    }

    window.addEventListener('resize', handleResize, { passive: true })
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('visibilitychange', handleVisibility)
      observer?.disconnect()
      if (tickerActive) {
        gsap.ticker.remove(render)
      }
      crowd.forEach((peep) => {
        peep.walk?.kill()
      })
    }
  }, [src, rows, cols])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-full w-full ${className}`.trim()}
    />
  )
}

const Skiper39 = ({
  src = DEFAULT_CROWD_SRC,
  rows = 15,
  cols = 7,
  watermark = 'IMMSZKYY',
  className = '',
}: Skiper39Props) => {
  return (
    <section
      aria-label="Immszkyy Creative Community"
      className={`relative -mt-4 w-full overflow-hidden bg-gradient-to-b from-transparent via-[#141416]/75 to-[#0b0b0c] text-white select-none sm:-mt-8 ${className}`.trim()}
      style={{
        height: 'clamp(205px, 28vh, 295px)',
      }}
    >
      {/* Quiet hollow watermark nestled behind the walking crowd */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[14%] flex justify-center overflow-hidden opacity-[0.06]"
      >
        <span
          className="font-black tracking-[-0.04em] uppercase leading-none whitespace-nowrap"
          style={{
            fontFamily: "'Poppins', 'Inter', sans-serif",
            fontSize: 'clamp(4rem, 15vw, 13.5rem)',
            color: 'transparent',
            WebkitTextStroke: '1.5px rgba(255, 255, 255, 0.9)',
          }}
        >
          {watermark}
        </span>
      </div>

      {/* Walking OpenPeeps crowd rising cleanly up to meet the footer edge */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-full w-full"
        style={{
          WebkitMaskImage:
            'linear-gradient(to right, transparent 0%, #000 5%, #000 95%, transparent 100%)',
          maskImage:
            'linear-gradient(to right, transparent 0%, #000 5%, #000 95%, transparent 100%)',
        }}
      >
        <CrowdCanvas src={src} rows={rows} cols={cols} />
      </div>

      {/* Soft ground shadow anchoring the crowd to the page floor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-12 bg-gradient-to-t from-[#09090a] via-[#09090a]/45 to-transparent"
      />
    </section>
  )
}

export { CrowdCanvas, Skiper39 }
export default Skiper39
