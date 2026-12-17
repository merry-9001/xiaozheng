<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import type { UnlockedVault } from '@/types/vault'
import { unlockVaultWithPasscode } from '@/utils/accessGate'

const emit = defineEmits<{
  (e: 'unlocked', vault: UnlockedVault): void
}>()

const passcode = ref('')
const showPassword = ref(false)
const errorMessage = ref('')
const shaking = ref(false)
const isVerifying = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)

function triggerShake(message: string) {
  errorMessage.value = message
  shaking.value = false
  void nextTick(() => {
    shaking.value = true
  })
}

async function handleSubmit() {
  if (isVerifying.value) return

  if (!passcode.value.trim()) {
    triggerShake('请输入访问口令')
    inputRef.value?.focus()
    return
  }

  isVerifying.value = true
  try {
    const result = await unlockVaultWithPasscode(passcode.value)
    if (result.status === 'ok') {
      errorMessage.value = ''
      passcode.value = ''
      inputRef.value?.blur()
      emit('unlocked', result.vault)
      return
    }

    if (result.status === 'network_error') {
      triggerShake('资源加载失败，请检查网络后重试')
      return
    }

    passcode.value = ''
    triggerShake('口令不对，请重新输入')
    void nextTick(() => {
      inputRef.value?.focus()
    })
  } finally {
    isVerifying.value = false
  }
}

function handleInput() {
  if (errorMessage.value) {
    errorMessage.value = ''
  }
}

onMounted(() => {
  inputRef.value?.focus()
})
</script>

<template>
  <div
    class="access-gate"
    role="dialog"
    aria-modal="true"
    aria-label="访问验证"
    @contextmenu.prevent
  >
    <div class="access-halo" aria-hidden="true" />

    <form
      class="access-card"
      :class="{ 'access-card--shake': shaking }"
      @animationend="shaking = false"
      @submit.prevent="handleSubmit"
    >
      <span class="access-corner access-corner--tl" aria-hidden="true" />
      <span class="access-corner access-corner--tr" aria-hidden="true" />
      <span class="access-corner access-corner--bl" aria-hidden="true" />
      <span class="access-corner access-corner--br" aria-hidden="true" />

      <div class="access-seal" aria-hidden="true">
        <span class="access-seal__ring" />
        <svg
          class="access-seal__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="4" y="11" width="16" height="9" rx="2.5" />
          <path d="M8 11V7.8a4 4 0 0 1 8 0V11" />
          <circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      </div>

      <h1 class="access-title">私密星夜</h1>
      <p class="access-desc">此页为专属空间，请输入访问口令后开启</p>

      <div class="access-field">
        <input
          ref="inputRef"
          v-model="passcode"
          :type="showPassword ? 'text' : 'password'"
          :disabled="isVerifying"
          class="access-input"
          :class="{ 'access-input--error': Boolean(errorMessage) }"
          placeholder="请输入访问密码"
          autocomplete="current-password"
          enterkeyhint="go"
          @input="handleInput"
        />
        <button
          type="button"
          class="access-toggle"
          :disabled="isVerifying"
          :aria-label="showPassword ? '隐藏密码' : '显示密码'"
          @click="showPassword = !showPassword"
        >
          <svg
            v-if="showPassword"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M17.94 17.94A10.94 10.94 0 0 1 12 20C7 20 2.73 16.89 1 12c.74-2.1 2-3.93 3.62-5.31"
            />
            <path
              d="M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.11 11 8a11.06 11.06 0 0 1-2.16 3.19"
            />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      </div>

      <p class="access-error" role="alert" aria-live="polite">
        {{ errorMessage }}
      </p>

      <button type="submit" class="access-btn" :disabled="isVerifying">
        <span class="access-btn__shimmer" aria-hidden="true" />
        <span>{{ isVerifying ? '正在解锁...' : '验证并进入' }}</span>
      </button>
    </form>
  </div>
</template>

<style scoped lang="scss">
.access-gate {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(24px + var(--safe-top)) 20px calc(24px + var(--safe-bottom));
  background: radial-gradient(
    ellipse at 50% 42%,
    rgba(20, 25, 53, 0.88) 0%,
    rgba(8, 10, 22, 0.94) 62%,
    rgba(5, 6, 13, 0.98) 100%
  );
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.access-halo {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(90vw, 460px);
  height: min(90vw, 460px);
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(245, 199, 122, 0.18) 0%,
    rgba(242, 156, 163, 0.08) 42%,
    transparent 70%
  );
  filter: blur(32px);
  transform: translate(-50%, -50%);
  animation: gateHaloBreath 6s ease-in-out infinite;
  pointer-events: none;
}

.access-card {
  position: relative;
  width: min(100%, 380px);
  padding: 40px 26px 36px;
  border-radius: 28px;
  background: linear-gradient(165deg, rgba(24, 28, 52, 0.82) 0%, rgba(12, 15, 30, 0.92) 100%);
  border: 1px solid rgba(255, 224, 168, 0.24);
  box-shadow:
    0 28px 72px rgba(0, 0, 0, 0.64),
    inset 0 1px 0 rgba(255, 238, 200, 0.16);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;

  &--shake {
    animation: cardShake 0.42s cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }
}

.access-corner {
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

.access-seal {
  position: relative;
  width: 58px;
  height: 58px;
  margin-bottom: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.access-seal__ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1px solid rgba(245, 199, 122, 0.42);
  background: radial-gradient(circle, rgba(245, 199, 122, 0.16), transparent 72%);
  box-shadow: 0 0 24px rgba(245, 199, 122, 0.22);
}

.access-seal__icon {
  position: relative;
  width: 24px;
  height: 24px;
  color: var(--gold-light);
}

.access-title {
  font-family: var(--font-serif);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.08em;
  background: linear-gradient(180deg, #fffaf0 0%, #f5d495 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.access-desc {
  margin-top: 10px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.access-field {
  position: relative;
  width: 100%;
  margin-top: 24px;
}

.access-input {
  width: 100%;
  height: 48px;
  padding: 0 44px 0 16px;
  border-radius: 14px;
  border: 1px solid rgba(255, 224, 168, 0.24);
  background: rgba(8, 10, 22, 0.72);
  color: var(--text-primary);
  font-size: 15px;
  letter-spacing: 0.08em;
  outline: none;
  transition:
    border-color 0.22s ease,
    box-shadow 0.22s ease,
    opacity 0.2s ease;

  &::placeholder {
    color: var(--text-muted);
    letter-spacing: 0.04em;
  }

  &:focus {
    border-color: rgba(245, 199, 122, 0.72);
    box-shadow: 0 0 0 3px rgba(245, 199, 122, 0.16);
  }

  &:disabled {
    opacity: 0.72;
  }

  &--error {
    border-color: rgba(242, 130, 145, 0.78);
    box-shadow: 0 0 0 3px rgba(242, 130, 145, 0.16);
  }
}

.access-toggle {
  position: absolute;
  top: 50%;
  right: 8px;
  transform: translateY(-50%);
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  transition: color 0.2s ease;

  svg {
    width: 18px;
    height: 18px;
  }

  &:hover:not(:disabled) {
    color: var(--gold-light);
  }
}

.access-error {
  min-height: 20px;
  margin-top: 10px;
  font-size: 12px;
  color: #f6a4ad;
}

.access-btn {
  position: relative;
  overflow: hidden;
  width: 100%;
  margin-top: 12px;
  height: 48px;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffe3a3 0%, #f5c77a 52%, #e0a054 100%);
  color: #1c1306;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.1em;
  box-shadow:
    0 12px 30px rgba(245, 199, 122, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.48);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    opacity 0.2s ease;

  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  &:disabled {
    opacity: 0.76;
    cursor: wait;
  }
}

.access-btn__shimmer {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    115deg,
    transparent 20%,
    rgba(255, 255, 255, 0.45) 50%,
    transparent 80%
  );
  transform: translateX(-100%);
  animation: btnShimmer 3.2s ease-in-out infinite;
}

@keyframes gateHaloBreath {
  0%,
  100% {
    opacity: 0.72;
    transform: translate(-50%, -50%) scale(0.96);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.06);
  }
}

@keyframes btnShimmer {
  0%,
  65% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(120%);
  }
}

@keyframes cardShake {
  0%,
  100% {
    transform: translateX(0);
  }
  20% {
    transform: translateX(-8px);
  }
  40% {
    transform: translateX(8px);
  }
  60% {
    transform: translateX(-5px);
  }
  80% {
    transform: translateX(5px);
  }
}
</style>
