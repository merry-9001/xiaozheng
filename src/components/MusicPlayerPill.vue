<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { NoteEvent } from '@/types/vault'
import { StarlightMusicBox } from '@/utils/starlightMusicBox'

defineOptions({
  name: 'AudioPill',
})

const props = defineProps<{
  defaultTrackName?: string
  customAudioSrc?: string
  melodyScore?: NoteEvent[]
}>()

const isPlaying = ref(false)
const trackName = computed(() => props.defaultTrackName || '星夜乐章')

const musicBox = new StarlightMusicBox(props.melodyScore ?? [])
let audioEl: HTMLAudioElement | null = null
let userToggledManually = false

function initCustomAudio(src: string) {
  if (audioEl) {
    audioEl.pause()
    audioEl.src = ''
    audioEl = null
  }
  if (!src) return
  audioEl = new Audio(src)
  audioEl.loop = true
  audioEl.volume = 0.55
}

async function startPlayback(): Promise<boolean> {
  try {
    if (audioEl) {
      musicBox.stop()
      await audioEl.play()
      isPlaying.value = true
      removeGestureListeners()
      return true
    } else {
      const ok = await musicBox.start()
      isPlaying.value = ok
      if (ok) removeGestureListeners()
      return ok
    }
  } catch {
    isPlaying.value = false
    return false
  }
}

function stopPlayback() {
  if (audioEl) {
    audioEl.pause()
  }
  musicBox.stop()
  isPlaying.value = false
}

async function togglePlay() {
  userToggledManually = true
  if (isPlaying.value) {
    stopPlayback()
  } else {
    await startPlayback()
  }
}

function removeGestureListeners() {
  window.removeEventListener('click', handleFirstInteraction)
  window.removeEventListener('touchend', handleFirstInteraction)
}

function handleFirstInteraction(e: Event) {
  if (userToggledManually || isPlaying.value) return
  const target = e.target as HTMLElement | null
  if (target?.closest('.music-dock')) return
  void startPlayback()
}

function handleWeixinReady() {
  if (!userToggledManually && !isPlaying.value) {
    void startPlayback()
  }
}

watch(
  () => props.melodyScore,
  (score) => {
    musicBox.setScore(score ?? [])
  },
  { immediate: true },
)

watch(
  () => props.customAudioSrc,
  (src) => {
    initCustomAudio(src ?? '')
  },
)

onMounted(() => {
  if (props.customAudioSrc) {
    initCustomAudio(props.customAudioSrc)
  }
  window.addEventListener('click', handleFirstInteraction, { passive: true })
  window.addEventListener('touchend', handleFirstInteraction, { passive: true })
  document.addEventListener('WeixinJSBridgeReady', handleWeixinReady)
})

onBeforeUnmount(() => {
  removeGestureListeners()
  document.removeEventListener('WeixinJSBridgeReady', handleWeixinReady)
  stopPlayback()
  musicBox.dispose()
})

defineExpose({
  startPlayback,
})
</script>

<template>
  <aside class="music-dock" :class="{ 'is-playing': isPlaying }" aria-label="背景音乐控制">
    <button
      type="button"
      class="music-toggle"
      :aria-label="isPlaying ? '暂停背景音乐' : '播放背景音乐'"
      @click="togglePlay"
    >
      <span class="music-disc" :class="{ 'is-spinning': isPlaying }" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M9 18V5l12-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zm12-2a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </span>

      <span class="music-meta">
        <span class="music-status">
          <span v-if="isPlaying" class="eq-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{{ isPlaying ? '星夜乐章' : '开启音乐' }}</span>
        </span>
        <span class="music-title">{{ trackName }}</span>
      </span>
    </button>
  </aside>
</template>

<style scoped lang="scss">
.music-dock {
  position: fixed;
  top: calc(14px + var(--safe-top));
  right: 14px;
  z-index: 60;
  display: inline-flex;
  align-items: center;
  padding: 5px 12px 5px 5px;
  border-radius: 999px;
  background: rgba(14, 17, 32, 0.72);
  border: 1px solid rgba(255, 224, 168, 0.24);
  backdrop-filter: blur(16px);
  box-shadow:
    0 10px 28px rgba(0, 0, 0, 0.44),
    0 0 20px rgba(245, 199, 122, 0.12);
  transition:
    border-color 0.25s ease,
    box-shadow 0.25s ease,
    transform 0.2s ease;

  &:active {
    transform: scale(0.94);
  }

  &.is-playing {
    border-color: rgba(245, 199, 122, 0.48);
    box-shadow:
      0 12px 32px rgba(0, 0, 0, 0.5),
      0 0 26px rgba(245, 199, 122, 0.24);
  }
}

.music-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-align: left;
}

.music-disc {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #1c1306;
  background: linear-gradient(135deg, #ffe7b3 0%, #f5c77a 65%, #e5a349 100%);
  box-shadow: 0 0 16px rgba(245, 199, 122, 0.36);

  svg {
    width: 16px;
    height: 16px;
  }

  &.is-spinning {
    animation: discSpin 7s linear infinite;
  }
}

.music-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  max-width: 132px;
}

.music-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--gold-primary);
}

.music-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.eq-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 10px;

  i {
    display: block;
    width: 2px;
    border-radius: 2px;
    background: var(--gold-light);
    animation: eqBounce 0.9s ease-in-out infinite;

    &:nth-child(1) {
      height: 5px;
      animation-delay: 0s;
    }
    &:nth-child(2) {
      height: 10px;
      animation-delay: 0.2s;
    }
    &:nth-child(3) {
      height: 7px;
      animation-delay: 0.4s;
    }
  }
}

@keyframes discSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes eqBounce {
  0%,
  100% {
    transform: scaleY(0.4);
  }
  50% {
    transform: scaleY(1);
  }
}

@media (max-width: 640px) {
  .music-dock {
    top: calc(14px + var(--safe-top));
    right: 14px;
    padding: 4px;
  }

  .music-toggle {
    gap: 0;
  }

  .music-disc {
    width: 36px;
    height: 36px;
  }

  .music-meta {
    display: none;
  }
}
</style>
