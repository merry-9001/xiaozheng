<script setup lang="ts">
import type { BirthdayConfig } from '@/types/vault'

defineOptions({
  name: 'IntroCover',
})

defineProps<{
  config: BirthdayConfig
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'enter'): void
}>()

function onEnter() {
  emit('enter')
}
</script>

<template>
  <Transition name="intro-fade">
    <div
      v-if="visible"
      class="intro-cover"
      role="dialog"
      aria-modal="true"
      :aria-label="config.introButtonText"
    >
      <div class="intro-halo" aria-hidden="true" />

      <div class="intro-card" @click="onEnter">
        <span class="intro-corner intro-corner--tl" aria-hidden="true" />
        <span class="intro-corner intro-corner--tr" aria-hidden="true" />
        <span class="intro-corner intro-corner--bl" aria-hidden="true" />
        <span class="intro-corner intro-corner--br" aria-hidden="true" />

        <div class="intro-seal" aria-hidden="true">
          <span class="intro-seal__ring" />
          <span class="intro-seal__core">✦</span>
        </div>

        <h2 class="intro-title">{{ config.introTitle }}</h2>
        <p class="intro-desc">{{ config.introSubtitle }}</p>

        <button type="button" class="intro-btn" @click.stop="onEnter">
          <span class="intro-btn__shimmer" aria-hidden="true" />
          <span>{{ config.introButtonText }}</span>
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped lang="scss">
.intro-cover {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(24px + var(--safe-top)) 20px calc(24px + var(--safe-bottom));
  background: radial-gradient(
    ellipse at 50% 42%,
    rgba(20, 25, 53, 0.84) 0%,
    rgba(8, 10, 22, 0.92) 62%,
    rgba(5, 6, 13, 0.96) 100%
  );
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.intro-halo {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(90vw, 460px);
  height: min(90vw, 460px);
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(245, 199, 122, 0.2) 0%,
    rgba(242, 156, 163, 0.08) 42%,
    transparent 70%
  );
  filter: blur(32px);
  transform: translate(-50%, -50%);
  animation: haloBreath 6s ease-in-out infinite;
  pointer-events: none;
}

.intro-card {
  position: relative;
  width: min(100%, 380px);
  padding: 40px 26px 38px;
  border-radius: 28px;
  background: linear-gradient(165deg, rgba(24, 28, 52, 0.78) 0%, rgba(12, 15, 30, 0.88) 100%);
  border: 1px solid rgba(255, 224, 168, 0.24);
  box-shadow:
    0 28px 72px rgba(0, 0, 0, 0.62),
    inset 0 1px 0 rgba(255, 238, 200, 0.16);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  cursor: pointer;
}

.intro-corner {
  position: absolute;
  width: 15px;
  height: 15px;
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

.intro-seal {
  position: relative;
  width: 60px;
  height: 60px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.intro-seal__ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1px solid rgba(245, 199, 122, 0.45);
  animation: pulseRing 3s ease-in-out infinite;
}

.intro-seal__core {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: #1c1306;
  background: linear-gradient(135deg, #fff1cf 0%, #f5c77a 60%, #e09c3f 100%);
  box-shadow: 0 0 24px rgba(245, 199, 122, 0.45);
}

.intro-title {
  font-family: var(--font-serif);
  font-size: clamp(26px, 7vw, 32px);
  font-weight: 700;
  letter-spacing: 0.08em;
  background: linear-gradient(180deg, #fffdf6 0%, #f5d495 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  margin-bottom: 12px;
}

.intro-desc {
  font-size: 14px;
  line-height: 1.75;
  color: var(--text-secondary);
  margin-bottom: 28px;
}

.intro-btn {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px 30px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #1d1407;
  background: linear-gradient(135deg, #fff0c8 0%, #f5c77a 58%, #e4a144 100%);
  box-shadow:
    0 12px 30px rgba(245, 199, 122, 0.34),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
  transition:
    transform 0.2s ease,
    box-shadow 0.25s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow:
      0 16px 36px rgba(245, 199, 122, 0.44),
      inset 0 1px 0 rgba(255, 255, 255, 0.75);
  }

  &:active {
    transform: scale(0.96);
  }
}

.intro-btn__shimmer {
  position: absolute;
  inset: 0;
  width: 45%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.45), transparent);
  animation: shimmerSweep 3.2s ease-in-out infinite;
  pointer-events: none;
}

.intro-fade-leave-active {
  transition:
    opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}

.intro-fade-leave-to {
  opacity: 0;
  transform: scale(1.04);
}
</style>
