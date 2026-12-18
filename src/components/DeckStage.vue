<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { GalleryItem } from '@/types/gallery'

const props = withDefaults(
  defineProps<{
    items: GalleryItem[]
    activeIndex: number
    autoPlayEnabled?: boolean
  }>(),
  {
    autoPlayEnabled: true,
  },
)

const emit = defineEmits<{
  (e: 'update:activeIndex', index: number): void
  (e: 'open-lightbox', index: number): void
}>()

const stageRef = ref<HTMLElement | null>(null)
const isDragging = ref(false)
const dragOffsetX = ref(0)
const startX = ref(0)
const startY = ref(0)
const dragStartTime = ref(0)
const isHorizontalGesture = ref<boolean | null>(null)
const pointerMoved = ref(false)
const hasCapturedPointer = ref(false)

// 3D tilt state for active card
const tiltX = ref(0)
const tiltY = ref(0)
const glareX = ref(50)
const glareY = ref(50)

// Auto-play state (only runs once this section is visible in viewport)
const autoPlayProgress = ref(0)
const isInViewport = ref(false)
const AUTO_PLAY_INTERVAL = 10000
let rafId: number | null = null
let lastTick = 0
let visibilityObserver: IntersectionObserver | null = null

const dragProgress = computed(() => {
  const width = stageRef.value?.clientWidth || 360
  return Math.max(-1.25, Math.min(1.25, dragOffsetX.value / (width * 0.52)))
})

function normalizeOffset(index: number): number {
  const total = props.items.length
  if (total <= 1) return 0
  let diff = index - props.activeIndex + dragProgress.value
  // Wrap around for smooth infinite-like carousel when >= 3 items
  if (total >= 3) {
    const half = total / 2
    while (diff > half) diff -= total
    while (diff < -half) diff += total
  }
  return diff
}

function getCardStyle(index: number) {
  const offset = normalizeOffset(index)
  const absOffset = Math.abs(offset)
  const isCurrent = Math.abs(offset) < 0.35

  const translateX = offset * 68
  const translateZ = -absOffset * 135
  const rotateY = Math.max(-42, Math.min(42, offset * -24))
  const scale = Math.max(0.72, 1 - absOffset * 0.14)
  const opacity = absOffset > 2.2 ? 0 : Math.max(0.18, 1 - absOffset * 0.36)
  const zIndex = Math.round(50 - absOffset * 10)

  const extraTiltX = isCurrent && !isDragging.value ? tiltX.value : 0
  const extraTiltY = isCurrent && !isDragging.value ? tiltY.value : 0

  return {
    transform: `translate3d(${translateX}%, 0, ${translateZ}px) rotateY(${rotateY + extraTiltY}deg) rotateX(${extraTiltX}deg) scale(${scale})`,
    opacity,
    zIndex,
    filter: absOffset > 0.6 ? `brightness(${Math.max(0.45, 1 - absOffset * 0.25)})` : 'none',
    pointerEvents: absOffset > 1.8 ? ('none' as const) : ('auto' as const),
  }
}

function goTo(index: number) {
  const total = props.items.length
  if (total === 0) return
  const next = ((index % total) + total) % total
  emit('update:activeIndex', next)
  autoPlayProgress.value = 0
}

function nextSlide() {
  goTo(props.activeIndex + 1)
}

function prevSlide() {
  goTo(props.activeIndex - 1)
}

function onPointerDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  if ((e.target as HTMLElement | null)?.closest('.stage-nav')) return
  isDragging.value = true
  startX.value = e.clientX
  startY.value = e.clientY
  dragStartTime.value = performance.now()
  dragOffsetX.value = 0
  isHorizontalGesture.value = null
  pointerMoved.value = false
  hasCapturedPointer.value = false
}

function onPointerMove(e: PointerEvent) {
  if (!isDragging.value) {
    // Desktop subtle 3D tilt hover
    if (e.pointerType === 'mouse' && stageRef.value) {
      const rect = stageRef.value.getBoundingClientRect()
      const nx = (e.clientX - rect.left) / rect.width - 0.5
      const ny = (e.clientY - rect.top) / rect.height - 0.5
      tiltY.value = nx * 12
      tiltX.value = -ny * 10
      glareX.value = (nx + 0.5) * 100
      glareY.value = (ny + 0.5) * 100
    }
    return
  }

  const dx = e.clientX - startX.value
  const dy = e.clientY - startY.value
  const absX = Math.abs(dx)
  const absY = Math.abs(dy)

  if (isHorizontalGesture.value === null) {
    // Prioritize smooth vertical scrolling on mobile: release drag immediately if gesture leans vertical
    if (absY > 8 && absY >= absX * 0.9) {
      isHorizontalGesture.value = false
      isDragging.value = false
      return
    }
    if (absX > 16 && absX > absY * 1.5) {
      isHorizontalGesture.value = true
    } else {
      return
    }
  }

  if (isHorizontalGesture.value) {
    if (!hasCapturedPointer.value) {
      ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
      hasCapturedPointer.value = true
    }
    pointerMoved.value = true
    dragOffsetX.value = dx
  }
}

function onPointerUp(e: PointerEvent) {
  if (!isDragging.value) return
  if (hasCapturedPointer.value) {
    ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
    hasCapturedPointer.value = false
  }

  const elapsed = performance.now() - dragStartTime.value
  const absX = Math.abs(dragOffsetX.value)
  const isQuickFlick = elapsed < 240 && absX > 22
  if (isHorizontalGesture.value && (absX > 36 || isQuickFlick)) {
    if (dragOffsetX.value < 0) {
      nextSlide()
    } else {
      prevSlide()
    }
  }

  isDragging.value = false
  dragOffsetX.value = 0
  isHorizontalGesture.value = null
}

function onStageLeave() {
  tiltX.value = 0
  tiltY.value = 0
  glareX.value = 50
  glareY.value = 50
}

function onCardClick(index: number) {
  if (pointerMoved.value) return
  if (index === props.activeIndex) {
    emit('open-lightbox', index)
  } else {
    goTo(index)
  }
}

function tick(now: number) {
  const canAutoPlay =
    props.autoPlayEnabled &&
    isInViewport.value &&
    !isDragging.value &&
    !document.hidden &&
    props.items.length > 1

  if (canAutoPlay) {
    if (lastTick === 0) lastTick = now
    const delta = Math.min(now - lastTick, 200)
    lastTick = now
    autoPlayProgress.value += (delta / AUTO_PLAY_INTERVAL) * 100
    if (autoPlayProgress.value >= 100) {
      autoPlayProgress.value = 0
      nextSlide()
    }
  } else {
    lastTick = now
  }
  rafId = requestAnimationFrame(tick)
}

watch(
  () => props.activeIndex,
  () => {
    autoPlayProgress.value = 0
  },
)

watch(
  () => props.autoPlayEnabled && isInViewport.value,
  (active) => {
    if (active) {
      autoPlayProgress.value = 0
      lastTick = performance.now()
    }
  },
)

onMounted(() => {
  if (typeof IntersectionObserver !== 'undefined' && stageRef.value) {
    visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        isInViewport.value = Boolean(entry?.isIntersecting)
      },
      { threshold: 0.45 },
    )
    visibilityObserver.observe(stageRef.value)
  } else {
    isInViewport.value = true
  }

  lastTick = performance.now()
  rafId = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  visibilityObserver?.disconnect()
  visibilityObserver = null
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>

<template>
  <section class="deck-section">
    <!-- 3D Perspective Stage -->
    <div
      ref="stageRef"
      class="deck-stage"
      :class="{ 'is-dragging': isDragging }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @pointerleave="onStageLeave"
    >
      <div class="deck-perspective">
        <article
          v-for="(item, index) in items"
          :key="item.id"
          class="deck-card"
          :class="{ 'is-active': index === activeIndex }"
          :style="getCardStyle(index)"
          @click="onCardClick(index)"
        >
          <div class="card-glow-border" />
          <div class="card-media">
            <img
              v-if="item.src"
              :src="item.src"
              :alt="item.title"
              loading="eager"
              draggable="false"
              class="card-img"
            />
            <div
              v-else
              class="card-media-placeholder"
              :style="{
                '--card-accent': item.accentColor,
                '--card-secondary': item.secondaryColor,
              }"
              aria-hidden="true"
            />
            <div
              v-if="index === activeIndex"
              class="card-glare"
              :style="{
                background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.06) 32%, transparent 65%)`,
              }"
            />
            <div class="card-sheen" />
            <div class="card-scrim" />
          </div>

          <div class="card-badge">
            <span class="badge-dot" :style="{ backgroundColor: item.accentColor }" />
            <span class="badge-date">{{ item.date }}</span>
          </div>

          <div class="card-overlay">
            <p class="card-location">{{ item.location }}</p>
            <h2 class="card-title">{{ item.title }}</h2>
            <p class="card-subtitle">{{ item.subtitle }}</p>
          </div>
        </article>
      </div>

      <!-- Desktop Side Arrows -->
      <button
        type="button"
        class="stage-nav stage-nav--prev"
        aria-label="上一张"
        @pointerdown.stop
        @click.stop="prevSlide"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <button
        type="button"
        class="stage-nav stage-nav--next"
        aria-label="下一张"
        @pointerdown.stop
        @click.stop="nextSlide"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 18l6-6-6-6" />
        </svg>
      </button>
    </div>
  </section>
</template>

<style scoped lang="scss">
.deck-section {
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 6px 0;
  gap: 14px;
}

.deck-stage {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: clamp(390px, 56svh, 520px);
  max-height: 580px;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: pan-y;
  cursor: grab;
  overflow: hidden;

  &.is-dragging {
    cursor: grabbing;

    .deck-card {
      transition: none;
    }
  }
}

.deck-perspective {
  position: relative;
  width: min(74vw, 320px);
  aspect-ratio: 3 / 4;
  perspective: 1100px;
  transform-style: preserve-3d;
}

.deck-card {
  position: absolute;
  inset: 0;
  border-radius: 26px;
  overflow: hidden;
  transform-style: preserve-3d;
  will-change: transform, opacity;
  transition:
    transform 0.56s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.45s ease,
    filter 0.45s ease,
    box-shadow 0.45s ease;
  box-shadow:
    0 22px 50px rgba(0, 0, 0, 0.55),
    0 0 0 1px rgba(255, 255, 255, 0.1);
  background: #0d101b;

  &.is-active {
    box-shadow:
      0 28px 70px rgba(0, 0, 0, 0.72),
      0 0 42px color-mix(in srgb, var(--accent-primary) 28%, transparent),
      0 0 0 1px rgba(255, 255, 255, 0.22);

    .card-sheen {
      opacity: 1;
      animation: shimmerSweep 3.8s ease-in-out infinite;
    }
  }
}

.card-glow-border {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.5px;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.35),
    rgba(255, 255, 255, 0.04) 45%,
    color-mix(in srgb, var(--accent-primary) 55%, transparent)
  );
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
  z-index: 4;
}

.card-media {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    animation: cardMediaFadeIn 0.36s ease;
    transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
  }
}

.card-media-placeholder {
  width: 100%;
  height: 100%;
  background:
    radial-gradient(
      circle at 30% 24%,
      color-mix(in srgb, var(--card-accent, #f5c77a) 26%, transparent),
      transparent 62%
    ),
    radial-gradient(
      circle at 75% 78%,
      color-mix(in srgb, var(--card-secondary, #f29ca3) 20%, transparent),
      transparent 62%
    ),
    linear-gradient(160deg, #161b33 0%, #0b0e1c 100%);
}

@keyframes cardMediaFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.deck-card.is-active:hover .card-media img {
  transform: scale(1.04);
}

.card-glare {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  mix-blend-mode: screen;
}

.card-sheen {
  position: absolute;
  inset: 0;
  width: 45%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.16), transparent);
  opacity: 0;
  pointer-events: none;
  z-index: 2;
}

.card-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(5, 7, 13, 0.94) 0%,
    rgba(5, 7, 13, 0.45) 38%,
    rgba(5, 7, 13, 0.05) 68%,
    rgba(5, 7, 13, 0.32) 100%
  );
  z-index: 2;
  pointer-events: none;
}

.card-badge {
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--gold-light);
  background: rgba(8, 10, 18, 0.64);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 224, 168, 0.28);
}

.badge-date {
  font-variant-numeric: tabular-nums;
}

.badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  box-shadow: 0 0 10px currentColor;
}

.card-overlay {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 3;
  padding: 18px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.card-location {
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(226, 232, 240, 0.68);
}

.card-title {
  font-size: 19px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

.card-subtitle {
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.stage-nav {
  display: none;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  align-items: center;
  justify-content: center;
  background: var(--surface-glass);
  border: 1px solid var(--border-glass);
  backdrop-filter: blur(14px);
  color: #fff;
  z-index: 60;
  transition:
    transform 0.2s ease,
    background-color 0.2s ease;

  svg {
    width: 20px;
    height: 20px;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.16);
    transform: translateY(-50%) scale(1.08);
  }

  &--prev {
    left: max(16px, calc(50% - 290px));
  }

  &--next {
    right: max(16px, calc(50% - 290px));
  }
}

@media (min-width: 768px) {
  .deck-perspective {
    width: 360px;
  }

  .stage-nav {
    display: inline-flex;
  }

  .card-title {
    font-size: 21px;
  }
}
</style>
