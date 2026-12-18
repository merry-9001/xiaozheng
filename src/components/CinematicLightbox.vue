<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { GalleryItem } from '@/types/gallery'

const props = defineProps<{
  visible: boolean
  items: GalleryItem[]
  currentIndex: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'update:currentIndex', index: number): void
}>()

const isZoomed = ref(false)
const isSlideshow = ref(false)
const showHud = ref(true)
const transitionDir = ref<'next' | 'prev'>('next')

const touchStartX = ref(0)
const touchStartY = ref(0)
let slideshowTimer: number | null = null

const currentItem = computed(() => props.items[props.currentIndex] ?? props.items[0])

function step(delta: number) {
  const total = props.items.length
  if (total <= 1) return
  transitionDir.value = delta > 0 ? 'next' : 'prev'
  isZoomed.value = false
  emit('update:currentIndex', (((props.currentIndex + delta) % total) + total) % total)
}

function toggleZoom() {
  isZoomed.value = !isZoomed.value
}

function toggleSlideshow() {
  isSlideshow.value = !isSlideshow.value
}

function startSlideshowTimer() {
  stopSlideshowTimer()
  slideshowTimer = window.setInterval(() => {
    step(1)
  }, 4200)
}

function stopSlideshowTimer() {
  if (slideshowTimer !== null) {
    clearInterval(slideshowTimer)
    slideshowTimer = null
  }
}

function onTouchStart(e: TouchEvent) {
  const t = e.touches[0]
  if (!t) return
  touchStartX.value = t.clientX
  touchStartY.value = t.clientY
}

function onTouchEnd(e: TouchEvent) {
  const t = e.changedTouches[0]
  if (!t || isZoomed.value) return
  const dx = t.clientX - touchStartX.value
  const dy = t.clientY - touchStartY.value

  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
    step(dx < 0 ? 1 : -1)
  } else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) {
    emit('close')
  }
}

function onKeydown(e: KeyboardEvent) {
  if (!props.visible) return
  if (e.key === 'Escape') emit('close')
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key === ' ') {
    e.preventDefault()
    toggleSlideshow()
  }
}

watch(
  () => [props.visible, isSlideshow.value],
  ([vis, play]) => {
    if (vis && play) {
      startSlideshowTimer()
    } else {
      stopSlideshowTimer()
    }
    if (!vis) {
      isZoomed.value = false
      isSlideshow.value = false
      showHud.value = true
    }
  },
)

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  stopSlideshowTimer()
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox-fade">
      <div
        v-if="visible && currentItem"
        class="lightbox-backdrop"
        @touchstart.passive="onTouchStart"
        @touchend="onTouchEnd"
      >
        <!-- Dynamic Ambient Blurred Backdrop -->
        <div
          v-if="currentItem.src"
          class="lightbox-ambient"
          :style="{ backgroundImage: `url(${currentItem.src})` }"
        />

        <!-- Top HUD -->
        <header class="lightbox-top" :class="{ 'is-hidden': !showHud }">
          <div class="lightbox-counter">
            {{ String(currentIndex + 1).padStart(2, '0') }} /
            {{ String(items.length).padStart(2, '0') }}
          </div>

          <div class="lightbox-top-actions">
            <button
              type="button"
              class="icon-btn"
              :class="{ 'is-active': isSlideshow }"
              aria-label="自动放映"
              @click="toggleSlideshow"
            >
              <svg v-if="isSlideshow" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1.2" />
                <rect x="14" y="5" width="4" height="14" rx="1.2" />
              </svg>
              <svg v-else viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
            </button>

            <button
              type="button"
              class="icon-btn"
              :class="{ 'is-active': isZoomed }"
              aria-label="缩放"
              @click="toggleZoom"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="7" />
                <path stroke-linecap="round" d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
              </svg>
            </button>

            <button type="button" class="icon-btn" aria-label="关闭" @click="emit('close')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        <!-- Main Cinematic Canvas -->
        <div class="lightbox-stage" @click="showHud = !showHud">
          <Transition :name="transitionDir === 'next' ? 'slide-next' : 'slide-prev'" mode="out-in">
            <figure
              :key="currentItem.id"
              class="lightbox-figure"
              :class="{ 'is-zoomed': isZoomed, 'is-ken-burns': isSlideshow && !isZoomed }"
            >
              <img v-if="currentItem.src" :src="currentItem.src" :alt="currentItem.title" />
            </figure>
          </Transition>

          <button
            type="button"
            class="lightbox-arrow lightbox-arrow--prev"
            aria-label="上一张"
            @click.stop="step(-1)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            class="lightbox-arrow lightbox-arrow--next"
            aria-label="下一张"
            @click.stop="step(1)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>

        <!-- Bottom Caption -->
        <footer class="lightbox-bottom" :class="{ 'is-hidden': !showHud }">
          <div class="caption-card">
            <div class="caption-header">
              <span class="caption-dot" :style="{ backgroundColor: currentItem.accentColor }" />
              <span class="caption-date">{{ currentItem.date }}</span>
              <span class="caption-loc">{{ currentItem.location }}</span>
            </div>
            <h2 class="caption-title">{{ currentItem.title }}</h2>
            <p class="caption-desc">{{ currentItem.subtitle }}</p>
            <p class="caption-tip">左右滑动切图 · 下滑退出 · 轻点画面隐藏文字</p>
          </div>
        </footer>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.lightbox-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: #05060a;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}

.lightbox-ambient {
  position: absolute;
  inset: -40px;
  background-size: cover;
  background-position: center;
  filter: blur(55px) saturate(1.4) brightness(0.32);
  transform: scale(1.15);
  transition: background-image 0.5s ease;
  pointer-events: none;
}

.lightbox-top,
.lightbox-bottom {
  position: relative;
  z-index: 10;
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;

  &.is-hidden {
    opacity: 0;
    pointer-events: none;
  }
}

.lightbox-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(14px + var(--safe-top)) 16px 10px;

  &.is-hidden {
    transform: translateY(-14px);
  }
}

.lightbox-counter {
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  background: rgba(10, 12, 20, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(12px);
}

.lightbox-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(10, 12, 20, 0.58);
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(12px);
  color: #fff;
  transition:
    transform 0.2s ease,
    background-color 0.2s ease;

  svg {
    width: 17px;
    height: 17px;
  }

  &:active {
    transform: scale(0.92);
  }

  &.is-active {
    background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
    border-color: transparent;
  }
}

.lightbox-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 14px;
  z-index: 5;
}

.lightbox-figure {
  width: min(90vw, 480px);
  max-height: 62dvh;
  aspect-ratio: 3 / 4;
  border-radius: 22px;
  overflow: hidden;
  box-shadow:
    0 30px 80px rgba(0, 0, 0, 0.72),
    0 0 0 1px rgba(255, 255, 255, 0.16);
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &.is-zoomed {
    transform: scale(1.42);
  }

  &.is-ken-burns img {
    animation: kenBurns 8s ease-in-out infinite alternate;
  }
}

.lightbox-arrow {
  display: none;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 46px;
  height: 46px;
  border-radius: 50%;
  align-items: center;
  justify-content: center;
  background: rgba(10, 12, 20, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(12px);
  color: #fff;

  svg {
    width: 22px;
    height: 22px;
  }

  &--prev {
    left: 24px;
  }

  &--next {
    right: 24px;
  }
}

.lightbox-bottom {
  padding: 8px 14px calc(16px + var(--safe-bottom));

  &.is-hidden {
    transform: translateY(18px);
  }
}

.caption-card {
  width: min(100%, 540px);
  margin: 0 auto;
  padding: 14px 16px;
  border-radius: 20px;
  background: rgba(10, 12, 22, 0.66);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(18px);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.caption-header {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  color: var(--text-secondary);
}

.caption-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.caption-date {
  padding: 2px 8px;
  border-radius: 999px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--gold-light);
  background: rgba(245, 199, 122, 0.16);
  border: 1px solid rgba(245, 199, 122, 0.32);
}

.caption-loc {
  letter-spacing: 0.12em;
}

.caption-cat {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
}

.caption-title {
  font-size: 17px;
  font-weight: 700;
}

.caption-desc {
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-secondary);
}

.caption-tip {
  margin-top: 2px;
  font-size: 10px;
  color: var(--text-muted);
}

.lightbox-fade-enter-active,
.lightbox-fade-leave-active {
  transition: opacity 0.28s ease;
}
.lightbox-fade-enter-from,
.lightbox-fade-leave-to {
  opacity: 0;
}

.slide-next-enter-active,
.slide-next-leave-active,
.slide-prev-enter-active,
.slide-prev-leave-active {
  transition:
    transform 0.36s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.3s ease;
}

.slide-next-enter-from {
  opacity: 0;
  transform: translateX(48px) scale(0.94);
}
.slide-next-leave-to {
  opacity: 0;
  transform: translateX(-48px) scale(0.94);
}

.slide-prev-enter-from {
  opacity: 0;
  transform: translateX(-48px) scale(0.94);
}
.slide-prev-leave-to {
  opacity: 0;
  transform: translateX(48px) scale(0.94);
}

@media (min-width: 768px) {
  .lightbox-arrow {
    display: inline-flex;
  }
}
</style>
