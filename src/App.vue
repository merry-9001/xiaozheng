<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import StarryFireworksCanvas from '@/components/StarryFireworksCanvas.vue'
import AccessGate from '@/components/AccessGate.vue'
import IntroCover from '@/components/IntroCover.vue'
import StarlightHero from '@/components/StarlightHero.vue'
import DeckStage from '@/components/DeckStage.vue'
import StarlightWishes from '@/components/StarlightWishes.vue'
import CinematicLightbox from '@/components/CinematicLightbox.vue'
import MusicPlayerPill from '@/components/MusicPlayerPill.vue'
import type { UnlockedVault } from '@/types/vault'
import { resolveInitialVaultSync, revokeVaultUrls } from '@/utils/accessGate'

gsap.registerPlugin(ScrollTrigger)

const LOCKED_DOCUMENT_TITLE = '私密星夜'

const memoriesRef = ref<HTMLElement | null>(null)
const fireworksRef = ref<InstanceType<typeof StarryFireworksCanvas> | null>(null)
const musicPlayerRef = ref<InstanceType<typeof MusicPlayerPill> | null>(null)
// Synchronously unlocks on frame 0 (<0.3ms) when URL `?key=` or valid session ticket is present!
const vault = ref<UnlockedVault | null>(resolveInitialVaultSync())
const hasEntered = ref(false)
const activeIndex = ref(0)
const lightboxOpen = ref(false)
let ctx: gsap.Context | null = null

const isUnlocked = computed(() => vault.value !== null)
const items = computed(() => vault.value?.items ?? [])
const currentItem = computed(() => items.value[activeIndex.value] ?? items.value[0])

const themeVars = computed(() => ({
  '--accent-primary': currentItem.value?.accentColor ?? '#f5c77a',
  '--accent-secondary': currentItem.value?.secondaryColor ?? '#f29ca3',
}))

function handleUnlocked(unlockedVault: UnlockedVault) {
  revokeVaultUrls(vault.value)
  vault.value = unlockedVault
  activeIndex.value = 0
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
    if (!unlocked || !vault.value) {
      document.title = LOCKED_DOCUMENT_TITLE
      return
    }
    document.title = vault.value.config.pageTitle || LOCKED_DOCUMENT_TITLE
    await nextTick()
    initMemoriesAnimation()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.documentElement.style.overflowY = ''
  ctx?.revert()
  revokeVaultUrls(vault.value)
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

    <!-- Opening Invitation Cover (renders at 0ms without waiting for image downloads!) -->
    <IntroCover v-if="vault" :config="vault.config" :visible="!hasEntered" @enter="handleEnter" />

    <!-- Main Flow -->
    <main v-if="vault" class="app-main">
      <!-- 1. Romantic Starry Hero -->
      <StarlightHero :config="vault.config" :ready="hasEntered" />

      <!-- 2. 3D Memories Album -->
      <section id="memories" ref="memoriesRef" class="memories-section">
        <div class="memories-header">
          <div class="memories-heading">
            <h2 class="memories-title">{{ vault.config.albumTitle }}</h2>
          </div>
        </div>

        <div class="memories-deck-wrap">
          <DeckStage
            v-model:active-index="activeIndex"
            :items="items"
            :auto-play-enabled="hasEntered && !lightboxOpen"
            @open-lightbox="openLightbox"
          />
        </div>

        <div class="memories-scroll-cue" aria-hidden="true">
          <span class="memories-scroll-cue__line" />
          <span class="memories-scroll-cue__text">向下滑动</span>
        </div>
      </section>

      <!-- 3. Starlight Letter -->
      <StarlightWishes :config="vault.config" />
    </main>

    <!-- Fullscreen Cinematic Lightbox -->
    <CinematicLightbox
      v-if="vault"
      v-model:current-index="activeIndex"
      :visible="lightboxOpen"
      :items="items"
      @close="lightboxOpen = false"
    />

    <!-- Floating Starlight Music Player -->
    <MusicPlayerPill
      v-if="vault"
      ref="musicPlayerRef"
      :default-track-name="vault.config.music.defaultTrackName"
      :custom-audio-src="vault.customAudioUrl"
      :melody-score="vault.melodyScore"
    />
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow-x: clip;
  overscroll-behavior-x: none;
  touch-action: pan-y;
  isolation: isolate;
  background: radial-gradient(ellipse at 50% 0%, #141935 0%, #090c1a 48%, #06070f 100%);
}

.night-ambient {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  contain: layout paint;
  transform: translateZ(0);
}

.night-orb {
  position: absolute;
  border-radius: 50%;
  opacity: 0.28;
  will-change: transform;

  &--gold {
    width: min(110vw, 680px);
    height: min(110vw, 680px);
    top: -22%;
    left: -20%;
    background: radial-gradient(
      circle,
      color-mix(in srgb, var(--accent-primary) 75%, transparent) 0%,
      color-mix(in srgb, var(--accent-primary) 24%, transparent) 42%,
      transparent 72%
    );
    animation: auroraDriftA 16s ease-in-out infinite;
  }

  &--rose {
    width: min(104vw, 620px);
    height: min(104vw, 620px);
    bottom: -22%;
    right: -20%;
    background: radial-gradient(
      circle,
      color-mix(in srgb, var(--accent-secondary) 75%, transparent) 0%,
      color-mix(in srgb, var(--accent-secondary) 24%, transparent) 42%,
      transparent 72%
    );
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
