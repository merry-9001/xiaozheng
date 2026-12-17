<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { BirthdayConfig } from '@/data/birthdayConfig'

gsap.registerPlugin(ScrollTrigger)

const props = withDefaults(
  defineProps<{
    config: BirthdayConfig
    ready?: boolean
  }>(),
  {
    ready: true,
  },
)

const heroRef = ref<HTMLElement | null>(null)
let ctx: gsap.Context | null = null
let hasAnimated = false

const prefixChars = computed(() => Array.from(props.config.heroTitlePrefix))
const mainChars = computed(() => Array.from(props.config.heroTitleMain))

function runEntrance() {
  if (hasAnimated || !heroRef.value) return
  hasAnimated = true
  ctx = gsap.context(() => {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

    // 1. Warm golden aura bloom
    tl.fromTo(
      '.hero-halo',
      { scale: 0.65, opacity: 0 },
      { scale: 1, opacity: 1, duration: 1.4, ease: 'power2.out' },
      0,
    )

    // 2. "祝小郑" per-character soft entrance
    tl.fromTo(
      '.prefix-char',
      { y: 26, opacity: 0, filter: 'blur(8px)' },
      {
        y: 0,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.9,
        stagger: 0.11,
      },
      0.22,
    )

    // 3. "生日快乐" grand staggered 3D reveal
    tl.fromTo(
      '.main-char',
      { y: 46, opacity: 0, scale: 0.84, rotateX: -24, filter: 'blur(10px)' },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        rotateX: 0,
        filter: 'blur(0px)',
        duration: 1.05,
        stagger: 0.13,
        ease: 'back.out(1.25)',
      },
      0.56,
    )

    // 4. Subtle golden shimmer line beneath title
    tl.fromTo(
      '.hero-divider',
      { scaleX: 0, opacity: 0 },
      { scaleX: 1, opacity: 1, duration: 0.9, ease: 'power2.inOut' },
      1.15,
    )

    // 5. Scroll cue gentle fade-in
    tl.fromTo(
      '.scroll-cue',
      { y: 14, opacity: 0 },
      { y: 0, opacity: 0.82, duration: 0.8 },
      1.35,
    )

    // Continuous subtle floating breath for the title block
    gsap.to('.hero-inner', {
      y: -8,
      duration: 3.2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: 1.6,
    })

    // Scroll-linked parallax & soft fade when scrolling down to the 3D album
    gsap.to('.hero-inner', {
      yPercent: -18,
      opacity: 0.18,
      scale: 0.94,
      ease: 'none',
      scrollTrigger: {
        trigger: heroRef.value,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
      },
    })

    gsap.to('.scroll-cue', {
      opacity: 0,
      y: -12,
      ease: 'none',
      scrollTrigger: {
        trigger: heroRef.value,
        start: 'top top',
        end: '28% top',
        scrub: true,
      },
    })
  }, heroRef.value)
}

onMounted(() => {
  if (props.ready) {
    runEntrance()
  }
})

watch(
  () => props.ready,
  (isReady) => {
    if (isReady) {
      runEntrance()
    }
  },
)

onBeforeUnmount(() => {
  ctx?.revert()
})
</script>

<template>
  <section id="hero" ref="heroRef" class="hero-section">
    <!-- Subtle Warm Starlight Halo -->
    <div class="hero-halo" aria-hidden="true" />

    <div class="hero-inner">
      <h1 class="hero-title" :aria-label="`${config.heroTitlePrefix}${config.heroTitleMain}`">
        <span class="hero-title__prefix" aria-hidden="true">
          <span v-for="(ch, i) in prefixChars" :key="`p-${i}`" class="prefix-char">
            {{ ch }}
          </span>
        </span>
        <span class="hero-title__main" aria-hidden="true">
          <span v-for="(ch, i) in mainChars" :key="`m-${i}`" class="main-char">
            {{ ch }}
          </span>
        </span>
      </h1>

      <span class="hero-divider" aria-hidden="true" />
    </div>

    <div class="scroll-cue" aria-hidden="true">
      <span class="scroll-cue__line" />
      <span class="scroll-cue__text">向下滑动</span>
    </div>
  </section>
</template>

<style scoped lang="scss">
.hero-section {
  position: relative;
  min-height: 100svh;
  min-height: 100dvh;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: calc(40px + var(--safe-top)) 20px 76px;
  text-align: center;
}

.hero-halo {
  position: absolute;
  top: 48%;
  left: 50%;
  width: min(88vw, 520px);
  height: min(88vw, 520px);
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(245, 199, 122, 0.2) 0%,
    rgba(242, 156, 163, 0.09) 38%,
    transparent 70%
  );
  filter: blur(30px);
  pointer-events: none;
  transform: translate(-50%, -50%);
  animation: haloBreath 6.5s ease-in-out infinite;
}

.hero-inner {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
  perspective: 800px;
}

.hero-title {
  font-family: var(--font-serif);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  line-height: 1.15;
}

.hero-title__prefix {
  display: inline-flex;
  align-items: center;
  gap: 0.2em;
  font-size: clamp(24px, 6.2vw, 36px);
  font-weight: 500;
  color: rgba(253, 248, 239, 0.92);
}

.prefix-char {
  display: inline-block;
  will-change: transform, opacity, filter;
}

.hero-title__main {
  display: inline-flex;
  align-items: center;
  gap: 0.06em;
  font-size: clamp(50px, 14.5vw, 88px);
  font-weight: 700;
  white-space: nowrap;
}

.main-char {
  display: inline-block;
  background: linear-gradient(180deg, #fffdf6 0%, #ffe3a8 48%, #e2a246 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 8px 30px rgba(245, 199, 122, 0.3));
  will-change: transform, opacity, filter;
}

.hero-divider {
  width: min(46vw, 180px);
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(245, 199, 122, 0.72),
    transparent
  );
  transform-origin: center;
}

.scroll-cue {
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

.scroll-cue__line {
  width: 1px;
  height: 28px;
  background: linear-gradient(180deg, transparent, var(--gold-primary));
  animation: floatSlow 2.4s ease-in-out infinite;
}

.scroll-cue__text {
  font-size: 11px;
  letter-spacing: 0.24em;
}
</style>
