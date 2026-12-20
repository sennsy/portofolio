'use client'

import { gsap } from 'gsap'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SmokeWordmark } from '@/components/ui/smoke-wind-footer'

export interface CrowdCanvasProps {
  src?: string
  rows?: number
  cols?: number
  className?: string
  onStartCrossing?: () => void
  onRevealProgress?: (progressX: number) => void
  onCrossComplete?: () => void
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
  onStartCrossing,
  onRevealProgress,
  onCrossComplete,
}: CrowdCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onStartCrossingRef = useRef(onStartCrossing)
  const onRevealProgressRef = useRef(onRevealProgress)
  const onCrossCompleteRef = useRef(onCrossComplete)

  useEffect(() => {
    onStartCrossingRef.current = onStartCrossing
    onRevealProgressRef.current = onRevealProgress
    onCrossCompleteRef.current = onCrossComplete
  }, [onStartCrossing, onRevealProgress, onCrossComplete])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      onRevealProgressRef.current?.(1.2)
      onStartCrossingRef.current?.()
      onCrossCompleteRef.current?.()
      return
    }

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
    const crowd: Peep[] = []
    let isVisible = false
    let isInitialized = false
    let tickerActive = false
    let hasStarted = false
    let hasCompleted = false
    let totalWave = 0
    let completedCount = 0
    let lastRevealX = -0.1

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

    const render = () => {
      if (!canvas || !isInitialized) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Compute strictly monotonic horizontal reveal X locked to the crowd wave
      if (hasStarted && !hasCompleted && totalWave > 0 && stage.width > 0) {
        let sumX = completedCount * 1.12
        for (let i = 0; i < crowd.length; i++) {
          const p = crowd[i]
          sumX += (p.x + p.width * 0.5) / stage.width
        }
        // Slight trailing offset so letters ignite right behind the passing crowd
        const rawWaveX = sumX / totalWave - 0.025
        if (rawWaveX > lastRevealX) {
          lastRevealX = rawWaveX
          onRevealProgressRef.current?.(Math.min(1.2, lastRevealX))
        }
      }

      if (!crowd.length) return
      ctx.save()
      ctx.scale(stage.dpr, stage.dpr)

      for (let i = 0; i < crowd.length; i++) {
        crowd[i].render(ctx)
      }

      ctx.restore()
    }

    const stopTicker = () => {
      if (tickerActive) {
        gsap.ticker.remove(render)
        tickerActive = false
      }
    }

    const setRunning = (running: boolean) => {
      if (hasCompleted) {
        stopTicker()
        return
      }
      if (running && !tickerActive && isInitialized && hasStarted) {
        crowd.forEach((p) => p.walk?.resume())
        gsap.ticker.add(render)
        tickerActive = true
      } else if (!running && tickerActive) {
        gsap.ticker.remove(render)
        crowd.forEach((p) => p.walk?.pause())
        tickerActive = false
      }
    }

    const launchSingleCrossingWave = () => {
      if (hasStarted || hasCompleted || !allPeeps.length) return
      hasStarted = true
      onRevealProgressRef.current?.(-0.1)
      onStartCrossingRef.current?.()

      const pool = [...allPeeps]
      const targetCount =
        stage.width < 520
          ? Math.min(20, pool.length)
          : stage.width < 900
            ? Math.min(28, pool.length)
            : Math.min(36, pool.length)

      totalWave = targetCount
      completedCount = 0

      // Calm, steady single stroll across the stage (not a sprint)
      const baseCrossDuration = 3.9
      const maxDelay = 0.55

      for (let i = 0; i < targetCount && pool.length; i++) {
        const peep = removeRandomFromArray(pool)
        peep.setScale(stage.scale)

        const hop = Math.max(2.5, 4.2 * stage.scale)
        const maxTopY = hop + 8
        const maxBottomY = Math.max(maxTopY, stage.height - peep.height - 6)
        const depth = gsap.parseEase('power2.out')(Math.random())
        const startY = maxTopY + depth * (maxBottomY - maxTopY)

        const startX = -peep.width - randomRange(0, 28)
        const endX = stage.width + 16

        peep.x = startX
        peep.y = startY
        peep.anchorY = startY
        peep.scaleX = 1

        const tNorm = targetCount > 1 ? i / (targetCount - 1) : 0
        const delay = tNorm * maxDelay + randomRange(0, 0.1)
        const xDuration = baseCrossDuration * randomRange(0.94, 1.08)
        const yDuration = randomRange(0.46, 0.56)

        const tl = gsap.timeline({
          delay,
          onComplete: () => {
            removeItemFromArray(crowd, peep)
            completedCount += 1

            if (completedCount >= totalWave) {
              hasCompleted = true
              lastRevealX = 1.2
              onRevealProgressRef.current?.(1.2)
              stopTicker()
              ctx.clearRect(0, 0, canvas.width, canvas.height)
              onCrossCompleteRef.current?.()
            }
          },
        })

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

        peep.walk = tl
        crowd.push(peep)
      }

      crowd.sort((a, b) => a.anchorY - b.anchorY)
      if (isVisible && !document.hidden) {
        setRunning(true)
      }
    }

    let lastWidth = 0
    const resize = () => {
      if (!canvas || !allPeeps.length || hasCompleted) return
      const nextWidth = canvas.clientWidth
      const nextHeight = canvas.clientHeight
      if (!nextWidth || !nextHeight) return
      if (
        isInitialized &&
        Math.abs(nextWidth - lastWidth) < 2 &&
        Math.abs(nextHeight - stage.height) < 40
      ) {
        return
      }
      lastWidth = nextWidth

      stage.width = nextWidth
      stage.height = nextHeight
      stage.dpr = Math.min(window.devicePixelRatio || 1, 2)
      // Keep full-body OpenPeeps sprites uncropped inside stage height (cell height = 324px)
      const heightScale = (stage.height * 0.78) / 324
      const widthScale = Math.min(0.8, Math.max(0.46, stage.width / 1280))
      stage.scale = Math.min(
        heightScale,
        Math.max(0.42, widthScale * 1.05)
      )

      canvas.width = Math.round(stage.width * stage.dpr)
      canvas.height = Math.round(stage.height * stage.dpr)

      if (hasStarted) {
        crowd.forEach((p) => p.setScale(stage.scale))
      }
      render()
    }

    const init = () => {
      createPeeps()
      isInitialized = true
      resize()
      if (isVisible && !document.hidden) {
        launchSingleCrossingWave()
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
          if (isVisible && isInitialized && !hasStarted && !hasCompleted) {
            launchSingleCrossingWave()
          } else {
            setRunning(isVisible && !document.hidden)
          }
        },
        { threshold: 0.15 }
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
      stopTicker()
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
  const [smokeActive, setSmokeActive] = useState(false)
  const [crowdDone, setCrowdDone] = useState(false)
  const revealRef = useRef(-0.1)

  const handleStartCrossing = useCallback(() => {
    setSmokeActive(true)
  }, [])

  const handleRevealProgress = useCallback((progressX: number) => {
    revealRef.current = progressX
  }, [])

  const handleCrossComplete = useCallback(() => {
    revealRef.current = 1.2
    setCrowdDone(true)
  }, [])

  return (
    <section
      aria-label="Immszkyy Smoke Wordmark"
      className={`relative w-full overflow-x-clip overflow-y-visible bg-gradient-to-b from-transparent via-[#0f0f11]/80 to-[#09090a] text-white select-none ${className}`.trim()}
      style={{
        height: 'clamp(230px, 31vw, 460px)',
      }}
    >
      {/* Interactive WebGL smoke-wind IMMSZKYY revealed letter-by-letter right behind the passing crowd */}
      <div
        className={`absolute inset-0 z-[4] flex items-end mix-blend-screen ${
          smokeActive ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
          maskImage:
            'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
        }}
      >
        <SmokeWordmark
          word={watermark}
          active={smokeActive}
          transparentBlend={true}
          revealRef={revealRef}
          ariaLabel={`${watermark}, written in smoke`}
          className="h-full"
        />
      </div>

      {/* Walking OpenPeeps crowd crosses once (~3s) from left to right, unveiling each letter */}
      {!crowdDone && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-full w-full"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, #000 4%, #000 96%, transparent 100%)',
            maskImage:
              'linear-gradient(to right, transparent 0%, #000 4%, #000 96%, transparent 100%)',
          }}
        >
          <CrowdCanvas
            src={src}
            rows={rows}
            cols={cols}
            onStartCrossing={handleStartCrossing}
            onRevealProgress={handleRevealProgress}
            onCrossComplete={handleCrossComplete}
          />
        </div>
      )}

      {/* Soft ground shadow anchoring the stage floor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6 bg-gradient-to-t from-[#09090a]/60 to-transparent"
      />
    </section>
  )
}

export { CrowdCanvas, Skiper39 }
export default Skiper39
