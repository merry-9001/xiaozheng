<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import StarryFireworksCanvas from '@/components/StarryFireworksCanvas.vue'
import BirthdayHero from '@/components/BirthdayHero.vue'
import DeckStage from '@/components/DeckStage.vue'
import BirthdayWishes from '@/components/BirthdayWishes.vue'
import CinematicLightbox from '@/components/CinematicLightbox.vue'
import MusicPlayerPill from '@/components/MusicPlayerPill.vue'
import { BIRTHDAY_CONFIG } from '@/data/birthdayConfig'
import { DEFAULT_GALLERY_ITEMS } from '@/data/galleryItems'
import type { GalleryItem } from '@/types/gallery'

gsap.registerPlugin(ScrollTrigger)

const memoriesRef = ref<HTMLElement | null>(null)
const items = ref<GalleryItem[]>([...DEFAULT_GALLERY_ITEMS])
const activeIndex = ref(0)
const lightboxOpen = ref(false)
let ctx: gsap.Context | null = null

const currentItem = computed(() => items.value[activeIndex.value] ?? items.value[0])

const themeVars = computed(() => ({
  '--accent-primary': currentItem.value?.accentColor ?? '#f5c77a',
  '--accent-secondary': currentItem.value?.secondaryColor ?? '#f29ca3',
}))

function openLightbox(index: number) {
  activeIndex.value = index
  lightboxOpen.value = true
}

onMounted(() => {
  if (!memoriesRef.value) return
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
    ).fromTo(
      '.memories-deck-wrap',
      { y: 42, opacity: 0, scale: 0.92 },
      { y: 0, opacity: 1, scale: 1, duration: 1.0, ease: 'power3.out' },
      0.2,
    )
  }, memoriesRef.value)
})

onBeforeUnmount(() => {
  ctx?.revert()
})
</script>

<template>
  <div class="app-shell" :style="themeVars">
    <!-- Starry Night & Continuous Fireworks Canvas -->
    <StarryFireworksCanvas />

    <!-- Subtle Warm-Gold & Midnight Ambient Glow -->
    <div class="night-ambient" aria-hidden="true">
      <div class="night-orb night-orb--gold" />
      <div class="night-orb night-orb--rose" />
    </div>

    <!-- Main Birthday Flow -->
    <main class="app-main">
      <!-- 1. Romantic Starry Hero -->
      <BirthdayHero :config="BIRTHDAY_CONFIG" />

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
      </section>

      <!-- 3. Birthday Letter & Starlight Blessings -->
      <BirthdayWishes :config="BIRTHDAY_CONFIG" />
    </main>

    <!-- Fullscreen Cinematic Lightbox -->
    <CinematicLightbox
      v-model:current-index="activeIndex"
      :visible="lightboxOpen"
      :items="items"
      @close="lightboxOpen = false"
    />

    <!-- Floating Starlight Music Player -->
    <MusicPlayerPill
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
  padding: calc(40px + var(--safe-top)) 0 calc(40px + var(--safe-bottom));
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 20px;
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
</style>
