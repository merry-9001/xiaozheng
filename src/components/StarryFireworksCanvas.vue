<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

interface Star {
  x: number
  y: number
  r: number
  baseAlpha: number
  phase: number
  speed: number
  tint: string
}

interface Ember {
  x: number
  y: number
  r: number
  vy: number
  vx: number
  alpha: number
  phase: number
}

interface ShootingStar {
  x: number
  y: number
  vx: number
  vy: number
  len: number
  alpha: number
  life: number
  maxLife: number
}

interface Rocket {
  x: number
  y: number
  targetY: number
  vx: number
  vy: number
  color: string
  trail: { x: number; y: number }[]
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  alpha: number
  decay: number
  size: number
  color: string
  gravity: number
  twinkle: boolean
}

const canvasRef = ref<HTMLCanvasElement | null>(null)

const FIREWORK_PALETTES = [
  ['#ffe7b3', '#f5c77a', '#f59e0b'], // Warm Champagne Gold
  ['#ffd6dc', '#f29ca3', '#fb7185'], // Rose Gold Blush
  ['#fff4d6', '#fde68a', '#fbbf24'], // Candlelight Amber
  ['#e0e7ff', '#c7d2fe', '#ffe7b3'], // Starlight Silver-Gold
]

let ctx: CanvasRenderingContext2D | null = null
let width = 0
let height = 0
let dpr = 1
let rafId: number | null = null
let ambientTimer: number | null = null
let shootingTimer: number | null = null
const welcomeTimeouts: number[] = []

let stars: Star[] = []
let embers: Ember[] = []
const shootingStars: ShootingStar[] = []
const rockets: Rocket[] = []
const sparks: Spark[] = []

function randomRange(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function initScene() {
  const starCount = Math.min(140, Math.max(70, Math.floor((width * height) / 11000)))
  const tints = ['#fff9ec', '#ffe7b3', '#e2e8f0', '#fcd5ce']
  stars = Array.from({ length: starCount }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: randomRange(0.5, 1.9),
    baseAlpha: randomRange(0.25, 0.88),
    phase: Math.random() * Math.PI * 2,
    speed: randomRange(0.008, 0.025),
    tint: tints[Math.floor(Math.random() * tints.length)] ?? '#fff9ec',
  }))

  const emberCount = Math.min(28, Math.max(14, Math.floor(width / 46)))
  embers = Array.from({ length: emberCount }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: randomRange(1.2, 3.2),
    vy: randomRange(-0.32, -0.1),
    vx: randomRange(-0.14, 0.14),
    alpha: randomRange(0.12, 0.42),
    phase: Math.random() * Math.PI * 2,
  }))
}

function spawnShootingStar() {
  if (document.hidden || width === 0) return
  shootingStars.push({
    x: randomRange(width * 0.15, width * 0.85),
    y: randomRange(height * 0.04, height * 0.34),
    vx: randomRange(5.5, 8.5) * (Math.random() > 0.3 ? 1 : -1),
    vy: randomRange(2.2, 4.2),
    len: randomRange(65, 120),
    alpha: 0.9,
    life: 0,
    maxLife: randomRange(28, 46),
  })
}

function explode(x: number, y: number, palette?: string[]) {
  const colors = palette ??
    FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)] ?? ['#f5c77a']
  const isMobile = width < 640
  const count = isMobile ? 38 : 64

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + randomRange(-0.08, 0.08)
    const speed = randomRange(isMobile ? 1.0 : 1.2, isMobile ? 3.8 : 4.8)
    sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      decay: randomRange(0.012, 0.022),
      size: randomRange(1.2, isMobile ? 2.4 : 2.7),
      color: colors[Math.floor(Math.random() * colors.length)] ?? '#ffe7b3',
      gravity: 0.04,
      twinkle: Math.random() > 0.45,
    })
  }

  // Inner soft gold core burst
  const coreCount = isMobile ? 12 : 16
  for (let i = 0; i < coreCount; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = randomRange(0.4, 1.7)
    sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 0.95,
      decay: randomRange(0.018, 0.028),
      size: randomRange(1.3, 2.3),
      color: '#fff9ec',
      gravity: 0.025,
      twinkle: true,
    })
  }
}

function launchFirework(targetX?: number, targetY?: number) {
  if (width === 0 || height === 0) return
  const tx = targetX ?? randomRange(width * 0.16, width * 0.84)
  const ty = targetY ?? randomRange(height * 0.14, height * 0.44)
  const startX = tx + randomRange(-40, 40)
  const startY = height + 10
  const travelFrames = randomRange(32, 46)
  const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)] ?? [
    '#f5c77a',
  ]

  rockets.push({
    x: startX,
    y: startY,
    targetY: ty,
    vx: (tx - startX) / travelFrames,
    vy: (ty - startY) / travelFrames,
    color: palette[0] ?? '#ffe7b3',
    trail: [],
  })
}

function launchCelebration(salvoCount = 5) {
  for (let i = 0; i < salvoCount; i++) {
    const id = window.setTimeout(() => {
      const tx = randomRange(width * 0.18, width * 0.82)
      const ty = randomRange(height * 0.14, height * 0.42)
      launchFirework(tx, ty)
    }, i * 260)
    welcomeTimeouts.push(id)
  }
}

function burstAt(x: number, y: number) {
  explode(x, y)
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  const nextWidth = window.innerWidth
  const nextHeight = window.innerHeight
  const shouldReinit =
    stars.length === 0 || nextWidth !== width || Math.abs(nextHeight - height) > 140

  width = nextWidth
  height = nextHeight
  dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2)
  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  if (shouldReinit) {
    initScene()
  }
}

function render(now: number) {
  if (!ctx) return
  const t = now * 0.001

  // Clear with deep midnight transparent veil to preserve subtle glow
  ctx.clearRect(0, 0, width, height)

  // 1. Twinkling Stars
  for (const s of stars) {
    const alpha = s.baseAlpha * (0.55 + 0.45 * Math.sin(t * s.speed * 60 + s.phase))
    ctx.globalAlpha = Math.max(0.08, Math.min(1, alpha))
    ctx.fillStyle = s.tint
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 2. Floating Warm Candle Embers / Gold Bokeh
  for (const e of embers) {
    e.y += e.vy
    e.x += e.vx + Math.sin(t + e.phase) * 0.12
    if (e.y < -12) {
      e.y = height + 12
      e.x = Math.random() * width
    }
    if (e.x < -12) e.x = width + 12
    if (e.x > width + 12) e.x = -12

    const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 3.2)
    grad.addColorStop(0, `rgba(255, 224, 155, ${e.alpha})`)
    grad.addColorStop(1, 'rgba(255, 196, 102, 0)')
    ctx.globalAlpha = 1
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(e.x, e.y, e.r * 3.2, 0, Math.PI * 2)
    ctx.fill()
  }

  // 3. Shooting Stars
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const st = shootingStars[i]
    if (!st) continue
    st.x += st.vx
    st.y += st.vy
    st.life += 1
    const progress = st.life / st.maxLife
    const alpha = Math.sin(progress * Math.PI) * st.alpha

    const mag = Math.hypot(st.vx, st.vy) || 1
    const tailX = st.x - (st.vx / mag) * st.len
    const tailY = st.y - (st.vy / mag) * st.len

    const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY)
    grad.addColorStop(0, `rgba(255, 245, 214, ${alpha})`)
    grad.addColorStop(1, 'rgba(255, 245, 214, 0)')
    ctx.globalAlpha = 1
    ctx.strokeStyle = grad
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(st.x, st.y)
    ctx.lineTo(tailX, tailY)
    ctx.stroke()

    if (st.life >= st.maxLife) {
      shootingStars.splice(i, 1)
    }
  }

  // 4. Rising Firework Rockets
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]
    if (!r) continue
    r.trail.push({ x: r.x, y: r.y })
    if (r.trail.length > 9) r.trail.shift()

    r.x += r.vx
    r.y += r.vy

    for (let j = 0; j < r.trail.length; j++) {
      const pt = r.trail[j]
      if (!pt) continue
      ctx.globalAlpha = ((j + 1) / r.trail.length) * 0.65
      ctx.fillStyle = r.color
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.globalAlpha = 1
    ctx.fillStyle = '#fff9ec'
    ctx.beginPath()
    ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2)
    ctx.fill()

    if (r.y <= r.targetY) {
      explode(r.x, r.y)
      rockets.splice(i, 1)
    }
  }

  // 5. Firework Sparks
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i]
    if (!p) continue
    p.vx *= 0.982
    p.vy *= 0.982
    p.vy += p.gravity
    p.x += p.vx
    p.y += p.vy
    p.alpha -= p.decay

    if (p.alpha <= 0.02) {
      sparks.splice(i, 1)
      continue
    }

    const flicker = p.twinkle ? 0.65 + 0.35 * Math.sin(now * 0.03 + i) : 1
    ctx.globalAlpha = Math.max(0, p.alpha * flicker)
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.globalAlpha = 1
  rafId = requestAnimationFrame(render)
}

onMounted(() => {
  resize()
  window.addEventListener('resize', resize)
  rafId = requestAnimationFrame(render)

  // Gentle opening firework welcome
  welcomeTimeouts.push(window.setTimeout(() => launchCelebration(4), 400))

  // Continuous starry-night fireworks
  ambientTimer = window.setInterval(() => {
    const maxSparks = width < 640 ? 220 : 340
    if (!document.hidden && rockets.length < 4 && sparks.length < maxSparks) {
      launchFirework()
      if (Math.random() > 0.65) {
        const id = window.setTimeout(() => {
          if (!document.hidden && rockets.length < 5 && sparks.length < maxSparks) {
            launchFirework()
          }
        }, 320)
        welcomeTimeouts.push(id)
      }
    }
  }, 1750)

  // Periodic shooting stars
  shootingTimer = window.setInterval(() => {
    if (Math.random() > 0.35) {
      spawnShootingStar()
    }
  }, 4200)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  if (rafId !== null) cancelAnimationFrame(rafId)
  if (ambientTimer !== null) clearInterval(ambientTimer)
  if (shootingTimer !== null) clearInterval(shootingTimer)
  welcomeTimeouts.forEach((id) => clearTimeout(id))
})

defineExpose({
  launchFirework,
  launchCelebration,
  burstAt,
})
</script>

<template>
  <canvas ref="canvasRef" class="starry-canvas" aria-hidden="true" />
</template>

<style scoped lang="scss">
.starry-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
  contain: strict;
  transform: translateZ(0);
}
</style>
