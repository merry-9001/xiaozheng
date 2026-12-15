<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import DeckStage from '@/components/DeckStage.vue'
import MotionGrid from '@/components/MotionGrid.vue'
import CinematicLightbox from '@/components/CinematicLightbox.vue'
import { DEFAULT_GALLERY_ITEMS } from '@/data/galleryItems'
import type { GalleryItem, ViewMode } from '@/types/gallery'

const items = ref<GalleryItem[]>([...DEFAULT_GALLERY_ITEMS])
const viewMode = ref<ViewMode>('deck')
const activeIndex = ref(0)
const lightboxOpen = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const createdUrls: string[] = []

const currentItem = computed(() => items.value[activeIndex.value] ?? items.value[0])

const themeVars = computed(() => ({
  '--accent-primary': currentItem.value?.accentColor ?? '#38bdf8',
  '--accent-secondary': currentItem.value?.secondaryColor ?? '#ec4899',
}))

function openLightbox(index: number) {
  activeIndex.value = index
  lightboxOpen.value = true
}

function handleGridSelect(item: GalleryItem) {
  const idx = items.value.findIndex((i) => i.id === item.id)
  if (idx !== -1) {
    openLightbox(idx)
  }
}

function triggerUpload() {
  fileInputRef.value?.click()
}

function handleFilesSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const files = input.files
  if (!files || files.length === 0) return

  const palettePairs: [string, string][] = [
    ['#38bdf8', '#a855f7'],
    ['#34d399', '#38bdf8'],
    ['#fb7185', '#f59e0b'],
    ['#c084fc', '#f472b6'],
  ]

  const added: GalleryItem[] = []
  Array.from(files).forEach((file, idx) => {
    if (!file.type.startsWith('image/')) return
    const url = URL.createObjectURL(file)
    createdUrls.push(url)
    const pair = palettePairs[(items.value.length + idx) % palettePairs.length]
    const cleanName = file.name.replace(/\.[^/.]+$/, '')
    added.push({
      id: `custom-${Date.now()}-${idx}`,
      title: cleanName || '我的本地影像',
      subtitle: '来自本地相册导入的高清作品，支持 3D 视差卡片流与沉浸式灯箱放映。',
      category: 'art',
      categoryLabel: '本地导入',
      src: url,
      accentColor: pair[0],
      secondaryColor: pair[1],
      location: 'LOCAL · GALLERY',
      tags: ['本地相册', '即时动效'],
      isCustom: true,
    })
  })

  if (added.length > 0) {
    items.value = [...added, ...items.value]
    activeIndex.value = 0
  }

  input.value = ''
}

onBeforeUnmount(() => {
  createdUrls.forEach((url) => URL.revokeObjectURL(url))
})
</script>

<template>
  <div class="app-shell" :style="themeVars">
    <!-- Dynamic Aurora Ambient Background -->
    <div class="aurora-bg" aria-hidden="true">
      <div class="aurora-orb aurora-orb--a" />
      <div class="aurora-orb aurora-orb--b" />
      <div class="aurora-grid" />
    </div>

    <!-- Sticky Glass Header -->
    <header class="app-header">
      <div class="brand">
        <span class="brand-logo" aria-hidden="true" />
        <div class="brand-text">
          <h1 class="brand-title">XIAOZHENG</h1>
          <span class="brand-sub">MOTION GALLERY</span>
        </div>
      </div>

      <div class="header-controls">
        <div class="mode-switch" role="tablist" aria-label="视图切换">
          <button
            type="button"
            role="tab"
            class="mode-btn"
            :class="{ 'is-active': viewMode === 'deck' }"
            :aria-selected="viewMode === 'deck'"
            @click="viewMode = 'deck'"
          >
            3D 轮盘
          </button>
          <button
            type="button"
            role="tab"
            class="mode-btn"
            :class="{ 'is-active': viewMode === 'grid' }"
            :aria-selected="viewMode === 'grid'"
            @click="viewMode = 'grid'"
          >
            流光画廊
          </button>
        </div>

        <button type="button" class="upload-btn" aria-label="导入本地图片" @click="triggerUpload">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14" />
          </svg>
          <span class="upload-label">导入</span>
        </button>

        <input
          ref="fileInputRef"
          type="file"
          accept="image/*"
          multiple
          class="visually-hidden"
          @change="handleFilesSelected"
        />
      </div>
    </header>

    <!-- Main Stage -->
    <main class="app-main">
      <Transition name="view-fade" mode="out-in">
        <DeckStage
          v-if="viewMode === 'deck'"
          v-model:active-index="activeIndex"
          :items="items"
          @open-lightbox="openLightbox"
        />
        <MotionGrid v-else :items="items" @select="handleGridSelect" />
      </Transition>
    </main>

    <!-- Fullscreen Cinematic Lightbox -->
    <CinematicLightbox
      v-model:current-index="activeIndex"
      :visible="lightboxOpen"
      :items="items"
      @close="lightboxOpen = false"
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
  overflow-x: hidden;
  isolation: isolate;
}

.aurora-bg {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.aurora-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(88px);
  opacity: 0.42;
  transition: background-color 0.9s ease;

  &--a {
    width: min(85vw, 520px);
    height: min(85vw, 520px);
    top: -12%;
    left: -18%;
    background: var(--accent-primary);
    animation: auroraDriftA 13s ease-in-out infinite;
  }

  &--b {
    width: min(80vw, 480px);
    height: min(80vw, 480px);
    bottom: -14%;
    right: -18%;
    background: var(--accent-secondary);
    animation: auroraDriftB 15s ease-in-out infinite;
  }
}

.aurora-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.028) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.028) 1px, transparent 1px);
  background-size: 38px 38px;
  mask-image: radial-gradient(circle at 50% 35%, black 10%, transparent 78%);
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 40;
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: calc(12px + var(--safe-top)) 14px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.brand-logo {
  width: 30px;
  height: 30px;
  border-radius: 10px;
  flex-shrink: 0;
  background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
  box-shadow: 0 0 18px color-mix(in srgb, var(--accent-primary) 45%, transparent);
  position: relative;

  &::after {
    content: '';
    position: absolute;
    inset: 4px;
    border-radius: 6px;
    border: 1.5px solid rgba(255, 255, 255, 0.72);
  }
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}

.brand-title {
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.brand-sub {
  font-size: 9px;
  letter-spacing: 0.2em;
  color: var(--text-muted);
}

.header-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mode-switch {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface-glass);
  border: 1px solid var(--border-glass);
  backdrop-filter: blur(16px);
}

.mode-btn {
  padding: 6px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  transition:
    color 0.22s ease,
    background-color 0.25s ease;

  &.is-active {
    color: #fff;
    background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
    box-shadow: 0 4px 14px color-mix(in srgb, var(--accent-primary) 35%, transparent);
  }
}

.upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: var(--surface-glass);
  border: 1px solid var(--border-glass);
  backdrop-filter: blur(16px);
  transition:
    transform 0.18s ease,
    background-color 0.2s ease;

  svg {
    width: 14px;
    height: 14px;
  }

  &:active {
    transform: scale(0.94);
  }

  &:hover {
    background: rgba(255, 255, 255, 0.14);
  }
}

.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

.view-fade-enter-active,
.view-fade-leave-active {
  transition:
    opacity 0.28s ease,
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.view-fade-enter-from,
.view-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 380px) {
  .brand-sub {
    display: none;
  }

  .upload-label {
    display: none;
  }

  .mode-btn {
    padding: 6px 9px;
    font-size: 11px;
  }
}
</style>
