<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GalleryCategory, GalleryItem } from '@/types/gallery'
import type { GalleryCategoryOption } from '@/types/vault'

defineOptions({
  name: 'MotionGrid',
})

const props = withDefaults(
  defineProps<{
    items: GalleryItem[]
    categories?: GalleryCategoryOption[]
  }>(),
  {
    categories: () => [],
  },
)

const emit = defineEmits<{
  (e: 'select', item: GalleryItem): void
}>()

const activeCategory = ref<GalleryCategory>('all')

const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return props.items
  return props.items.filter((item) => item.category === activeCategory.value)
})
</script>

<template>
  <section class="grid-section">
    <div class="category-bar no-scrollbar">
      <button
        v-for="cat in categories"
        :key="cat.key"
        type="button"
        class="category-chip"
        :class="{ 'is-active': activeCategory === cat.key }"
        @click="activeCategory = cat.key"
      >
        {{ cat.label }}
      </button>
    </div>

    <TransitionGroup name="motion-card" tag="div" class="masonry-grid">
      <article
        v-for="(item, idx) in filteredItems"
        :key="item.id"
        class="grid-card"
        :style="{ '--stagger-index': idx, '--card-accent': item.accentColor }"
        @click="emit('select', item)"
      >
        <div class="grid-media">
          <img v-if="item.src" :src="item.src" :alt="item.title" loading="lazy" />
          <div class="grid-sheen" />
          <div class="grid-scrim" />
        </div>

        <span class="grid-badge">{{ item.date }} · {{ item.categoryLabel }}</span>

        <div class="grid-info">
          <p class="grid-loc">{{ item.location }}</p>
          <h3 class="grid-title">{{ item.title }}</h3>
        </div>
      </article>
    </TransitionGroup>

    <div v-if="filteredItems.length === 0" class="empty-state">暂无内容</div>
  </section>
</template>

<style scoped lang="scss">
.grid-section {
  width: min(100%, 1080px);
  margin: 0 auto;
  padding: 6px 14px calc(28px + var(--safe-bottom));
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.category-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  padding: 2px 0;
}

.category-chip {
  flex-shrink: 0;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition:
    background-color 0.25s ease,
    color 0.25s ease,
    transform 0.2s ease,
    border-color 0.25s ease;

  &:active {
    transform: scale(0.95);
  }

  &.is-active {
    color: #1c1306;
    border-color: transparent;
    background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
    box-shadow: 0 6px 18px color-mix(in srgb, var(--accent-primary) 34%, transparent);
  }
}

.masonry-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.grid-card {
  position: relative;
  border-radius: 20px;
  overflow: hidden;
  aspect-ratio: 3 / 4;
  background: #0d101b;
  cursor: pointer;
  box-shadow:
    0 14px 34px rgba(0, 0, 0, 0.42),
    0 0 0 1px rgba(255, 255, 255, 0.1);
  animation: cardReveal 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--stagger-index) * 55ms);
  transition:
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.35s ease;

  &:nth-child(2n) {
    transform: translateY(10px);
  }

  &:active {
    transform: scale(0.96);
  }

  &:hover {
    transform: translateY(-4px) scale(1.015);
    box-shadow:
      0 22px 44px rgba(0, 0, 0, 0.6),
      0 0 28px color-mix(in srgb, var(--card-accent) 30%, transparent),
      0 0 0 1px rgba(255, 255, 255, 0.24);

    .grid-media img {
      transform: scale(1.07);
    }

    .grid-sheen {
      animation: shimmerSweep 1.2s ease forwards;
    }
  }
}

.grid-media {
  position: relative;
  width: 100%;
  height: 100%;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
  }
}

.grid-sheen {
  position: absolute;
  inset: 0;
  width: 55%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transform: translateX(-160%) skewX(-18deg);
  pointer-events: none;
}

.grid-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(6, 8, 15, 0.92) 0%,
    rgba(6, 8, 15, 0.25) 45%,
    transparent 100%
  );
  pointer-events: none;
}

.grid-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  background: rgba(8, 10, 18, 0.56);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.grid-info {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.grid-loc {
  font-size: 9px;
  letter-spacing: 0.14em;
  color: rgba(226, 232, 240, 0.68);
}

.grid-title {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.3;
}

.empty-state {
  text-align: center;
  padding: 56px 20px;
  color: var(--text-muted);
  font-size: 14px;
}

@keyframes cardReveal {
  from {
    opacity: 0;
    transform: translateY(22px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.motion-card-move,
.motion-card-enter-active,
.motion-card-leave-active {
  transition: all 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}

.motion-card-enter-from,
.motion-card-leave-to {
  opacity: 0;
  transform: scale(0.92) translateY(16px);
}

@media (min-width: 640px) {
  .masonry-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 18px;
  }

  .grid-card:nth-child(2n) {
    transform: none;
  }

  .grid-title {
    font-size: 16px;
  }
}
</style>
