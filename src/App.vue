<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import StarryFireworksCanvas from '@/components/StarryFireworksCanvas.vue'
import AccessGate from '@/components/AccessGate.vue'
import BirthdayIntroCover from '@/components/BirthdayIntroCover.vue'
import BirthdayHero from '@/components/BirthdayHero.vue'
import DeckStage from '@/components/DeckStage.vue'
import BirthdayWishes from '@/components/BirthdayWishes.vue'
import CinematicLightbox from '@/components/CinematicLightbox.vue'
import MusicPlayerPill from '@/components/MusicPlayerPill.vue'
import { BIRTHDAY_CONFIG } from '@/data/birthdayConfig'
import { DEFAULT_GALLERY_ITEMS } from '@/data/galleryItems'
import type { GalleryItem } from '@/types/gallery'
import { resolveInitialAccess } from '@/utils/accessGate'

gsap.registerPlugin(ScrollTrigger)

const memoriesRef = ref<HTMLElement | null>(null)
const fireworksRef = ref<InstanceType<typeof StarryFireworksCanvas> | null>(null)
const musicPlayerRef = ref<InstanceType<typeof MusicPlayerPill> | null>(null)
const isUnlocked = ref(resolveInitialAccess())
const hasEntered = ref(false)
const items = ref<GalleryItem[]>([...DEFAULT_GALLERY_ITEMS])
const activeIndex = ref(0)
const lightboxOpen = ref(false)
let ctx: gsap.Context | null = null

const currentItem = computed(() => items.value[activeIndex.value] ?? items.value[0])

const themeVars = computed(() => ({
  '--accent-primary': currentItem.value?.accentColor ?? '#f5c77a',
  '--accent-secondary': currentItem.value?.secondaryColor ?? '#f29ca3',
}))

function handleUnlocked() {
  isUnlocked.value = true
}

function handleEnter() {
  if (!isUnlocked.value || hasEntered.value) return
  // Must trigger synchronously inside user click to unlock audio on iOS Safari / Chrome
  void musicPlayerRef.value?.startPlayback()
  hasEntered.value = true
  fireworksRef.value?.launchCelebration(5)
}

function openLightbox(index: number) {
  activeIndex.value = index
  lightboxOpen.value = true
}

function initMemoriesAnimation() {
  if (!memoriesRef.value) return
  ctx?.revert()
  ctx = gsap.context(() => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.memories-header',
        start: 'top 88%',
        once: true,
      },
      defaults: { ease: 'power3.out' },
    })

    tl.fromTo(
      '.memories-title',
      { y: 26, opacity: 0, filter: 'blur(6px)' },
      { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.85 },
      0,
    )
      .fromTo(
        '.memories-deck-wrap',
        { y: 42, opacity: 0, scale: 0.92 },
        { y: 0, opacity: 1, scale: 1, duration: 1.0, ease: 'power3.out' },
        0.2,
      )
      .fromTo(
        '.memories-scroll-cue',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 0.82, duration: 0.8 },
        0.65,
      )

    gsap.to('.memories-scroll-cue', {
      opacity: 0,
      y: -12,
      ease: 'none',
      scrollTrigger: {
        trigger: memoriesRef.value,
        start: 'top top',
        end: '28% top',
        scrub: true,
      },
    })
  }, memoriesRef.value)
}

watch(
  [isUnlocked, hasEntered],
  ([unlocked, entered]) => {
    document.documentElement.style.overflowY = unlocked && entered ? '' : 'hidden'
  },
  { immediate: true },
)

watch(
  isUnlocked,
  async (unlocked) => {
    if (!unlocked) return
    await nextTick()
    initMemoriesAnimation()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.documentElement.style.overflowY = ''
  ctx?.revert()
})
</script>

<template>
  <div class="app-shell" :style="themeVars">
    <!-- Starry Night & Continuous Fireworks Canvas -->
    <StarryFireworksCanvas ref="fireworksRef" />

    <!-- Subtle Warm-Gold & Midnight Ambient Glow -->
    <div class="night-ambient" aria-hidden="true">
      <div class="night-orb night-orb--gold" />
      <div class="night-orb night-orb--rose" />
    </div>

    <!-- Access Password Gate -->
    <Transition name="gate-fade">
      <AccessGate v-if="!isUnlocked" @unlocked="handleUnlocked" />
    </Transition>

    <!-- Opening Invitation Cover (unlocks audio cleanly on first tap) -->
    <BirthdayIntroCover
      v-if="isUnlocked"
      :config="BIRTHDAY_CONFIG"
      :visible="!hasEntered"
      @enter="handleEnter"
    />

    <!-- Main Birthday Flow -->
    <main v-if="isUnlocked" class="app-main">
      <!-- 1. Romantic Starry Hero -->
      <BirthdayHero :config="BIRTHDAY_CONFIG" :ready="hasEntered" />

      <!-- 2. 3D Memories Album -->
      <section id="memories" ref="memoriesRef" class="memories-section">
        <div class="memories-header">
          <div class="memories-heading">
            <h2 class="memories-title">{{ BIRTHDAY_CONFIG.albumTitle }}</h2>
          </div>
        </div>

        <div class="memories-deck-wrap">
          <DeckStage
            v-model:active-index="activeIndex"
            :items="items"
            @open-lightbox="openLightbox"
          />
        </div>

        <div class="memories-scroll-cue" aria-hidden="true">
          <span class="memories-scroll-cue__line" />
          <span class="memories-scroll-cue__text">向下滑动</span>
        </div>
      </section>

      <!-- 3. Birthday Letter & Starlight Blessings -->
      <BirthdayWishes :config="BIRTHDAY_CONFIG" />
    </main>

    <!-- Fullscreen Cinematic Lightbox -->
    <CinematicLightbox
      v-if="isUnlocked"
      v-model:current-index="activeIndex"
      :visible="lightboxOpen"
      :items="items"
      @close="lightboxOpen = false"
    />

    <!-- Floating Starlight Music Player -->
    <MusicPlayerPill
      v-if="isUnlocked"
      ref="musicPlayerRef"
      :default-track-name="BIRTHDAY_CONFIG.music.defaultTrackName"
      :custom-audio-src="BIRTHDAY_CONFIG.music.customAudioSrc"
    />
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  position: relative;
  width: 100%;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow-x: clip;
  isolation: isolate;
  background: radial-gradient(ellipse at 50% 0%, #141935 0%, #090c1a 48%, #06070f 100%);
}

.night-ambient {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.night-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(110px);
  opacity: 0.24;
  transition: background-color 0.9s ease;

  &--gold {
    width: min(82vw, 540px);
    height: min(82vw, 540px);
    top: -16%;
    left: -14%;
    background: var(--accent-primary);
    animation: auroraDriftA 16s ease-in-out infinite;
  }

  &--rose {
    width: min(76vw, 480px);
    height: min(76vw, 480px);
    bottom: -16%;
    right: -14%;
    background: var(--accent-secondary);
    animation: auroraDriftB 18s ease-in-out infinite;
  }
}

.app-main {
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.memories-section {
  position: relative;
  width: 100%;
  min-height: 100svh;
  min-height: 100dvh;
  padding: calc(40px + var(--safe-top)) 0 calc(84px + var(--safe-bottom));
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 20px;
}

.memories-scroll-cue {
  position: absolute;
  bottom: calc(22px + var(--safe-bottom));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--text-muted);
  pointer-events: none;
}

.memories-scroll-cue__line {
  width: 1px;
  height: 28px;
  background: linear-gradient(180deg, transparent, var(--gold-primary));
  animation: floatSlow 2.4s ease-in-out infinite;
}

.memories-scroll-cue__text {
  font-size: 11px;
  letter-spacing: 0.24em;
}

.memories-deck-wrap {
  width: 100%;
  will-change: transform, opacity;
}

.memories-header {
  width: min(100%, 1080px);
  margin: 0 auto;
  padding: 0 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.memories-heading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
}

.memories-title {
  font-family: var(--font-serif);
  font-size: clamp(24px, 5.5vw, 34px);
  font-weight: 700;
  letter-spacing: 0.06em;
  background: linear-gradient(180deg, #fffaf0 0%, #f5d495 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.gate-fade-enter-active,
.gate-fade-leave-active {
  transition: opacity 0.45s ease;
}

.gate-fade-enter-from,
.gate-fade-leave-to {
  opacity: 0;
}
</style>
