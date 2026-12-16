<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { BirthdayConfig } from '@/data/birthdayConfig'

gsap.registerPlugin(ScrollTrigger)

defineProps<{
  config: BirthdayConfig
}>()

const wishesRef = ref<HTMLElement | null>(null)
let ctx: gsap.Context | null = null

onMounted(() => {
  if (!wishesRef.value) return
  ctx = gsap.context(() => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.section-heading',
        start: 'top 88%',
        once: true,
      },
      defaults: { ease: 'power3.out' },
    })

    // 1. Section heading rise
    tl.fromTo(
      '.section-title',
      { y: 24, opacity: 0, filter: 'blur(6px)' },
      { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.85 },
      0,
    )
      // 2. Letter card unfolds upward
      .fromTo(
        '.letter-card',
        { y: 38, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 0.95 },
        0.22,
      )
      // 3. Golden corners softly illuminate
      .fromTo(
        '.corner',
        { opacity: 0, scale: 0.6 },
        { opacity: 1, scale: 1, duration: 0.55, stagger: 0.07 },
        0.52,
      )
      // 4. Greeting & wish lines stagger in line by line
      .fromTo(
        '.letter-header',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65 },
        0.48,
      )
      .fromTo(
        '.letter-line',
        { y: 18, opacity: 0, filter: 'blur(4px)' },
        { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.72, stagger: 0.16 },
        0.64,
      )
      // 5. Signoff gentle fade-in
      .fromTo(
        '.letter-footer',
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7 },
        1.1,
      )
  }, wishesRef.value)
})

onBeforeUnmount(() => {
  ctx?.revert()
})
</script>

<template>
  <section id="wishes" ref="wishesRef" class="wishes-section">
    <div class="section-heading">
      <h2 class="section-title">{{ config.letterTitle }}</h2>
    </div>

    <!-- Starlight Birthday Letter Card -->
    <article class="letter-card">
      <span class="corner corner--tl" aria-hidden="true" />
      <span class="corner corner--tr" aria-hidden="true" />
      <span class="corner corner--bl" aria-hidden="true" />
      <span class="corner corner--br" aria-hidden="true" />

      <div class="letter-header">
        <span class="letter-seal" aria-hidden="true">✦</span>
        <p class="letter-greeting">{{ config.letterGreeting }}</p>
      </div>

      <div class="letter-body">
        <p v-for="(para, idx) in config.letterParagraphs" :key="idx" class="letter-line">
          {{ para }}
        </p>
      </div>

      <div class="letter-footer">
        <p class="letter-signoff">{{ config.letterSignoff }}</p>
      </div>
    </article>
  </section>
</template>

<style scoped lang="scss">
.wishes-section {
  position: relative;
  width: min(100%, 820px);
  min-height: 100svh;
  min-height: 100dvh;
  margin: 0 auto;
  padding: calc(48px + var(--safe-top)) 18px calc(64px + var(--safe-bottom));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 28px;
}

.section-heading {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.section-title {
  font-family: var(--font-serif);
  font-size: clamp(24px, 5.5vw, 34px);
  font-weight: 700;
  letter-spacing: 0.06em;
  background: linear-gradient(180deg, #fffaf0 0%, #f5d495 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.letter-card {
  position: relative;
  width: 100%;
  padding: clamp(24px, 5vw, 42px) clamp(20px, 5vw, 40px);
  border-radius: 26px;
  background: linear-gradient(
    160deg,
    rgba(22, 24, 42, 0.72) 0%,
    rgba(13, 15, 28, 0.84) 100%
  );
  border: 1px solid rgba(255, 224, 168, 0.2);
  backdrop-filter: blur(22px);
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.52),
    inset 0 1px 0 rgba(255, 238, 200, 0.14);
  display: flex;
  flex-direction: column;
  gap: 20px;
  will-change: transform, opacity;
}

.corner {
  position: absolute;
  width: 16px;
  height: 16px;
  border-color: rgba(245, 199, 122, 0.45);
  border-style: solid;
  pointer-events: none;

  &--tl {
    top: 14px;
    left: 14px;
    border-width: 1.5px 0 0 1.5px;
    border-radius: 4px 0 0 0;
  }

  &--tr {
    top: 14px;
    right: 14px;
    border-width: 1.5px 1.5px 0 0;
    border-radius: 0 4px 0 0;
  }

  &--bl {
    bottom: 14px;
    left: 14px;
    border-width: 0 0 1.5px 1.5px;
    border-radius: 0 0 0 4px;
  }

  &--br {
    bottom: 14px;
    right: 14px;
    border-width: 0 1.5px 1.5px 0;
    border-radius: 0 0 4px 0;
  }
}

.letter-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.letter-seal {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--gold-light);
  background: rgba(245, 199, 122, 0.14);
  border: 1px solid rgba(245, 199, 122, 0.34);
}

.letter-greeting {
  font-family: var(--font-serif);
  font-size: 19px;
  font-weight: 600;
  color: var(--gold-light);
  letter-spacing: 0.06em;
}

.letter-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  font-size: 15px;
  line-height: 1.95;
  color: rgba(250, 242, 228, 0.88);
  letter-spacing: 0.02em;
}

.letter-footer {
  margin-top: 6px;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 224, 168, 0.12);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  text-align: right;
}

.letter-signoff {
  font-family: var(--font-serif);
  font-size: 15px;
  color: var(--gold-light);
}
</style>
