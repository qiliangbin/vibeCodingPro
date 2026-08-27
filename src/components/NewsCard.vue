<script setup lang="ts">
import { ref } from 'vue'
import type { NewsItem } from '@/types/news'

defineProps<{
  item: NewsItem
  displayIndex: number
}>()

const emit = defineEmits<{
  copy: [text: string]
}>()

const copied = ref(false)

function onCopy(script: string) {
  emit('copy', script)
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1600)
}
</script>

<template>
  <article class="card">
    <div class="card-top">
      <div class="num">{{ displayIndex }}</div>
      <h2 class="title">{{ item.title }}</h2>
    </div>
    <div class="tags">
      <span class="tag src">{{ item.source }}</span>
      <a v-if="item.url" class="url-link" :href="item.url" target="_blank" rel="noopener">原链接 ↗</a>
    </div>
    <p class="script-label">✦ 轻松吐槽风口播文案</p>
    <div class="script-toolbar">
      <button type="button" class="copy-btn" @click="onCopy(item.script)">
        {{ copied ? '已复制 ✓' : '复制文案' }}
      </button>
    </div>
    <pre class="script">{{ item.script }}</pre>
  </article>
</template>

<style scoped lang="scss">
.card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 18px;
  margin-bottom: 16px;
  transition:
    transform 0.15s,
    border-color 0.15s;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}

.card-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.num {
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--accent), var(--accent2));
  color: #fff;
}

.title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
}

.tags {
  display: flex;
  gap: 6px;
  margin: 4px 0 12px;
  align-items: center;
}

.tag {
  font-size: 11px;
  color: var(--muted);
  background: var(--tag);
  padding: 2px 8px;
  border-radius: 6px;
}

.tag.src {
  color: var(--accent2);
  background: rgba(255, 142, 110, 0.1);
}

.url-link {
  font-size: 12px;
  color: var(--muted);
}

.url-link:hover {
  color: var(--accent2);
}

.script-label {
  margin: 0 0 6px;
  font-size: 11px;
  color: var(--muted);
}

.script-toolbar {
  display: flex;
  margin-bottom: 6px;
}

.copy-btn {
  margin-left: auto;
  background: rgba(255, 77, 109, 0.12);
  color: var(--accent);
  border: 1px solid rgba(255, 77, 109, 0.35);
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
}

.copy-btn:hover {
  background: rgba(255, 77, 109, 0.22);
}

.script {
  margin: 0;
  background: var(--card2);
  border: 1px dashed var(--line);
  border-radius: 12px;
  padding: 14px 16px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--text);
  white-space: pre-wrap;
  font-family: inherit;
}
</style>
