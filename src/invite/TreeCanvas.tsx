import { PointerEvent as ReactPointerEvent, useEffect, useRef } from 'react'
import {
  PALETTE,
  SHOOTING_LIFE,
  advanceShootingStar,
  buildField,
  buildShootingStars,
  buildSnow,
  buildTree,
  glyphAt,
  launchShootingStar,
  rasterise,
  shootingGlyph,
} from './asciiTree'
import '../styles/invite.css'

const FOCAL = 900
const REVEAL_MS = 2800
const AUTO_SPIN = 0.32
const PITCH_LOW = 0
const PITCH_HIGH = 1.1

function clamp(value: number, low: number, high: number): number {
  return value < low ? low : value > high ? high : value
}

function packedToCss(packed: number): string {
  return `rgb(${(packed >> 16) & 255}, ${(packed >> 8) & 255}, ${packed & 255})`
}

type TreeCanvasProps = {
  className?: string
  // a drag turns and tips the tree, and the space and r keys work. off, the
  // canvas ignores the pointer so whatever sits over it stays clickable
  interactive?: boolean
  // stop drawing while this is false, so a screen that does not show the tree
  // (the camera, say) is not spending frames on it
  running?: boolean
  // where the tree stands on the screen, as fractions of the width and height.
  // the tree is sized to fit in the room that is left around that point
  anchorX?: number
  anchorY?: number
}

// the lit 3d ascii christmas tree, drawn full-screen behind whatever is on top of
// it. the landing page uses it as the thing you play with; the booth uses it as
// the background
export function TreeCanvas({
  className,
  interactive = false,
  running = true,
  anchorX = 0.5,
  anchorY = 0.52,
}: TreeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragRef = useRef<{
    pointerId: number
    lastX: number
    lastY: number
    lastTime: number
  } | null>(null)
  const angleRef = useRef(0.34)
  const pitchRef = useRef(0)
  const velocityRef = useRef(0)
  const spinRef = useRef(true)
  const revealFromRef = useRef(performance.now())

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !running) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lightweight =
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 760 ||
      (navigator.hardwareConcurrency ?? 8) <= 4

    const TREE_HEIGHT = 1000
    const portrait = window.innerHeight / window.innerWidth > 1.3
    const tree = buildTree(
      TREE_HEIGHT,
      lightweight ? 0.62 : 1,
      portrait ? 0.66 : 1,
      portrait ? 0.36 : 0.46,
    )
    const snow = buildSnow(lightweight ? 70 : 140)
    const field = buildField(lightweight ? 200 : 480)
    const shooting = buildShootingStars(lightweight ? 2 : 3)

    let previous = performance.now()
    let frame = 0
    let width = 0
    let height = 0
    let columns = 0
    let rows = 0
    let cellWidth = 0
    let cellHeight = 0
    let fontSize = 0
    let depthBuffer = new Float32Array(0)
    let glyphBuffer = new Int16Array(0)
    let colorBuffer = new Int32Array(0)
    let scale = 1
    let centerX = 0
    let centerY = 0

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)

      // the room on each side of the anchor, so the tree stays on screen wherever
      // it stands. centred, this is the same fit as before
      const anchorPixelX = width * anchorX
      const anchorPixelY = height * anchorY
      const halfRoomX = Math.min(anchorPixelX, width - anchorPixelX) * 0.92
      const halfRoomY = Math.min(anchorPixelY, height - anchorPixelY) * 0.9
      const span = tree.bottomY - tree.topY
      scale = Math.min(halfRoomX / tree.reach, (2 * halfRoomY) / span)
      let nearest = 1
      for (let pass = 0; pass < 4; pass += 1) {
        nearest = FOCAL / (FOCAL - tree.reach * scale)
        scale = Math.min(halfRoomX / (tree.reach * nearest), (2 * halfRoomY) / (span * nearest))
      }
      centerX = anchorPixelX
      centerY = anchorPixelY - ((tree.topY + tree.bottomY) / 2) * scale * nearest

      const treeRows = lightweight ? 46 : 58
      cellHeight = Math.max(7, (span * scale * nearest) / treeRows)
      fontSize = cellHeight / 1.06
      cellWidth = fontSize * 0.6
      columns = Math.ceil(width / cellWidth) + 1
      rows = Math.ceil(height / cellHeight) + 1
      const size = columns * rows
      depthBuffer = new Float32Array(size)
      glyphBuffer = new Int16Array(size)
      colorBuffer = new Int32Array(size)
    }

    const draw = (now: number) => {
      const delta = Math.min(0.05, (now - previous) / 1000)
      previous = now

      if (!dragRef.current) {
        const wanted = spinRef.current ? (reducedMotion ? AUTO_SPIN * 0.4 : AUTO_SPIN) : 0
        velocityRef.current += (wanted - velocityRef.current) * Math.min(1, delta * 2.2)
        angleRef.current += velocityRef.current * delta
      }

      ctx.clearRect(0, 0, width, height)

      const reveal = clamp((now - revealFromRef.current) / REVEAL_MS, 0, 1)

      rasterise(
        tree,
        {
          columns,
          rows,
          cellWidth,
          cellHeight,
          angle: angleRef.current,
          pitch: pitchRef.current,
          reveal,
          scale,
          centerX,
          centerY,
          focal: FOCAL,
          time: now,
        },
        depthBuffer,
        glyphBuffer,
        colorBuffer,
      )

      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `${fontSize}px "IBM Plex Mono", ui-monospace, monospace`

      ctx.fillStyle = PALETTE.field
      for (const mark of field) {
        ctx.globalAlpha = (0.15 + mark.dim * 0.8) * reveal
        ctx.fillText(mark.glyph, mark.x * width, mark.y * height)
      }

      const seconds = now / 1000
      for (const star of shooting) {
        if (star.waitingUntil > 0) {
          if (seconds > star.waitingUntil) launchShootingStar(star, columns, rows, seconds, Math.random)
          continue
        }
        if (seconds < star.flyingUntil) {
          advanceShootingStar(star, delta, seconds)
        } else {
          while (star.trail.length && seconds - star.trail[0].litAt > SHOOTING_LIFE) star.trail.shift()
          if (star.trail.length === 0) {
            star.waitingUntil = seconds + 3 + Math.random() * 7
            continue
          }
        }

        for (const mark of star.trail) {
          const age = seconds - mark.litAt
          if (age > SHOOTING_LIFE) continue
          if (mark.column < 0 || mark.column >= columns || mark.row < 0 || mark.row >= rows) continue
          if (glyphBuffer[mark.row * columns + mark.column] > 0) continue
          const heat = 1 - age / SHOOTING_LIFE
          ctx.globalAlpha = heat * reveal * 0.85
          ctx.fillStyle = heat > 0.82 ? '#ffffff' : PALETTE.snow
          ctx.fillText(shootingGlyph(age), mark.column * cellWidth, mark.row * cellHeight)
        }
      }

      ctx.fillStyle = PALETTE.snow
      for (const flake of snow) {
        flake.y = (flake.y + flake.fall * delta) % 1
        const driftX = (flake.x + Math.sin(now * 0.0003 + flake.y * 9) * 0.01 * flake.drift) % 1
        ctx.globalAlpha = 0.22 + flake.size * 0.18
        ctx.fillText(flake.size > 1.4 ? '*' : '·', driftX * width, flake.y * height)
      }

      ctx.globalAlpha = 0.95
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const index = row * columns + column
          const code = glyphBuffer[index]
          if (code <= 0) continue
          ctx.fillStyle = packedToCss(colorBuffer[index])
          ctx.fillText(glyphAt(code), column * cellWidth, row * cellHeight)
        }
      }
      ctx.globalAlpha = 1

      frame = requestAnimationFrame(draw)
    }

    resize()
    frame = requestAnimationFrame(draw)
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [running, anchorX, anchorY])

  useEffect(() => {
    if (!interactive) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === ' ') {
        event.preventDefault()
        spinRef.current = !spinRef.current
      }
      if (event.key.toLowerCase() === 'r') {
        revealFromRef.current = performance.now()
        angleRef.current = 0.34
        pitchRef.current = 0
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [interactive])

  function startDrag(event: ReactPointerEvent<HTMLCanvasElement>) {
    dragRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: performance.now(),
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function moveDrag(event: ReactPointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const now = performance.now()
    const across = event.clientX - drag.lastX
    const down = event.clientY - drag.lastY
    angleRef.current += across * 0.009
    pitchRef.current = clamp(pitchRef.current + down * 0.004, PITCH_LOW, PITCH_HIGH)
    const elapsed = Math.max(1, now - drag.lastTime)
    velocityRef.current = clamp((across * 0.009 * 1000) / elapsed, -5, 5)
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    drag.lastTime = now
  }

  function endDrag(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }

  return (
    <canvas
      ref={canvasRef}
      className={`tree-canvas${interactive ? ' interactive' : ''}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
      onPointerDown={interactive ? startDrag : undefined}
      onPointerMove={interactive ? moveDrag : undefined}
      onPointerUp={interactive ? endDrag : undefined}
      onPointerCancel={interactive ? endDrag : undefined}
    />
  )
}
