<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { GalleryItem } from '@/types/gallery'

const props = defineProps<{
  items: GalleryItem[]
  activeIndex: number
}>()

const emit = defineEmits<{
  (e: 'update:activeIndex', index: number): void
  (e: 'open-lightbox', index: number): void
}>()

const stageRef = ref<HTMLElement | null>(null)
const isDragging = ref(false)
const dragOffsetX = ref(0)
const startX = ref(0)
const startY = ref(0)
const isHorizontalGesture = ref<boolean | null>(null)
const pointerMoved = ref(false)
const hasCapturedPointer = ref(false)

// 3D tilt state for active card
const tiltX = ref(0)
const tiltY = ref(0)
const glareX = ref(50)
const glareY = ref(50)

// Auto-play state
const isAutoPlaying = ref(true)
const autoPlayProgress = ref(0)
const AUTO_PLAY_INTERVAL = 4800
let rafId: number | null = null
let lastTick = 0

const activeItem = computed(() => props.items[props.activeIndex] ?? props.items[0])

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

  if (isHorizontalGesture.value === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
    isHorizontalGesture.value = Math.abs(dx) >= Math.abs(dy)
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

  const threshold = 48
  if (isHorizontalGesture.value && Math.abs(dragOffsetX.value) > threshold) {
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

function toggleAutoPlay() {
  isAutoPlaying.value = !isAutoPlaying.value
  if (isAutoPlaying.value) {
    lastTick = performance.now()
  }
}

function tick(now: number) {
  if (isAutoPlaying.value && !isDragging.value && props.items.length > 1) {
    if (lastTick === 0) lastTick = now
    const delta = now - lastTick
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

onMounted(() => {
  lastTick = performance.now()
  rafId = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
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
            <img :src="item.src" :alt="item.title" loading="eager" draggable="false" />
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
            <span>{{ item.categoryLabel }}</span>
          </div>

          <div class="card-overlay">
            <p class="card-location">{{ item.location }}</p>
            <h2 class="card-title">{{ item.title }}</h2>
            <p class="card-subtitle">{{ item.subtitle }}</p>
            <div class="card-tags">
              <span v-for="tag in item.tags" :key="tag" class="card-tag">{{ tag }}</span>
            </div>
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

    <!-- Bottom Controls & Thumbnail Dock -->
    <div v-if="activeItem" class="deck-dock">
      <div class="dock-meta">
        <div class="dock-counter">
          <span class="counter-current">{{ String(activeIndex + 1).padStart(2, '0') }}</span>
          <span class="counter-sep">/</span>
          <span class="counter-total">{{ String(items.length).padStart(2, '0') }}</span>
        </div>

        <div class="dock-progress-track">
          <div
            class="dock-progress-fill"
            :style="{
              width: `${isAutoPlaying ? autoPlayProgress : 100}%`,
              background: `linear-gradient(90deg, ${activeItem.accentColor}, ${activeItem.secondaryColor})`,
            }"
          />
        </div>

        <div class="dock-actions">
          <button
            type="button"
            class="dock-pill"
            :class="{ 'is-active': isAutoPlaying }"
            @click="toggleAutoPlay"
          >
            <svg v-if="isAutoPlaying" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1.2" />
              <rect x="14" y="5" width="4" height="14" rx="1.2" />
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
            <span>{{ isAutoPlaying ? '自动' : '暂停' }}</span>
          </button>

          <button
            type="button"
            class="dock-pill dock-pill--primary"
            @click="emit('open-lightbox', activeIndex)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"
              />
            </svg>
            <span>沉浸</span>
          </button>
        </div>
      </div>

      <div class="thumb-strip no-scrollbar">
        <button
          v-for="(item, idx) in items"
          :key="item.id"
          type="button"
          class="thumb-item"
          :class="{ 'is-active': idx === activeIndex }"
          :aria-label="`切换到 ${item.title}`"
          @click="goTo(idx)"
        >
          <img :src="item.src" :alt="item.title" loading="lazy" />
          <span
            v-if="idx === activeIndex"
            class="thumb-ring"
            :style="{ borderColor: item.accentColor }"
          />
        </button>
      </div>

      <p class="swipe-hint">左右滑动切换 3D 视差卡片 · 点击当前卡片进入全屏灯箱</p>
    </div>
  </section>
</template>

<style scoped lang="scss">
.deck-section {
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0 calc(14px + var(--safe-bottom));
  gap: 14px;
}

.deck-stage {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: 410px;
  max-height: 620px;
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
  width: min(76vw, 340px);
  aspect-ratio: 3 / 4;
  perspective: 1200px;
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
    transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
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
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.16),
    transparent
  );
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
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  background: rgba(8, 10, 18, 0.56);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.14);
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

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}

.card-tag {
  font-size: 10px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(248, 250, 252, 0.9);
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

.deck-dock {
  width: min(92vw, 480px);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 22px;
  background: var(--surface-glass);
  border: 1px solid var(--border-glass);
  backdrop-filter: blur(20px);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.35);
}

.dock-meta {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dock-counter {
  font-variant-numeric: tabular-nums;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: baseline;
  gap: 3px;
  flex-shrink: 0;

  .counter-sep,
  .counter-total {
    font-size: 11px;
    font-weight: 500;
    color: var(--text-muted);
  }
}

.dock-progress-track {
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.dock-progress-fill {
  height: 100%;
  border-radius: inherit;
  transition: width 0.08s linear;
}

.dock-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.dock-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  transition:
    transform 0.18s ease,
    background-color 0.2s ease;

  svg {
    width: 13px;
    height: 13px;
  }

  &:active {
    transform: scale(0.94);
  }

  &.is-active {
    background: rgba(255, 255, 255, 0.15);
  }

  &--primary {
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--accent-primary) 75%, #fff 10%),
      color-mix(in srgb, var(--accent-secondary) 75%, #fff 10%)
    );
    border-color: transparent;
    color: #fff;
  }
}

.thumb-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  padding: 2px;
}

.thumb-item {
  position: relative;
  width: 46px;
  height: 58px;
  border-radius: 12px;
  overflow: hidden;
  flex-shrink: 0;
  opacity: 0.5;
  transform: scale(0.94);
  transition:
    transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.25s ease;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &.is-active {
    opacity: 1;
    transform: scale(1);
  }
}

.thumb-ring {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  border: 2px solid var(--accent-primary);
  pointer-events: none;
}

.swipe-hint {
  font-size: 11px;
  text-align: center;
  color: var(--text-muted);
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
