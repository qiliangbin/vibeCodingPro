<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import NewsCard from '@/components/NewsCard.vue'
import { fetchNews } from '@/api/news'
import { useCopyToast } from '@/composables/useCopyToast'
import { useInfiniteScroll } from '@/composables/useInfiniteScroll'
import type { NewsItem } from '@/types/news'

const PAGE = 6

const loading = ref(true)
const error = ref('')
const date = ref('')
const total = ref(0)
const allItems = ref<NewsItem[]>([])
const shownCount = ref(0)
const batchLoading = ref(false)
const finished = ref(false)
const sentinel = ref<HTMLElement | null>(null)

const { toast, copy } = useCopyToast()

const loadMoreState = computed(() => {
  if (batchLoading.value) return 'loading'
  if (finished.value) return 'done'
  if (shownCount.value > 0) return 'idle'
  return 'hidden'
})

function renderNextBatch() {
  if (batchLoading.value || finished.value || allItems.value.length === 0) return
  batchLoading.value = true
  window.setTimeout(() => {
    const end = Math.min(shownCount.value + PAGE, allItems.value.length)
    shownCount.value = end
    if (shownCount.value >= allItems.value.length) finished.value = true
    batchLoading.value = false
  }, 200)
}

useInfiniteScroll(sentinel, renderNextBatch)

async function loadNews() {
  loading.value = true
  error.value = ''
  allItems.value = []
  shownCount.value = 0
  finished.value = false

  try {
    const data = await fetchNews()
    if (!data.ok || !data.items?.length) {
      error.value = data.error || '暂无可用素材，请先运行 npm run fetch'
      return
    }
    date.value = data.date || '今天'
    total.value = data.total || data.items.length
    allItems.value = data.items
    renderNextBatch()
  } catch {
    error.value = '加载失败，请确认 API 服务已启动（npm run server）'
  } finally {
    loading.value = false
  }
}

onMounted(loadNews)
</script>

<template>
  <div class="page">
    <header class="hero">
      <span class="badge">🔥 抖音自媒体素材 · 每日自动更新</span>
      <h1>每日搞笑奇葩新闻</h1>
      <div class="meta">
        <span>数据：<b>{{ date || '—' }}</b></span>
        <span>条数：<b>{{ total }}</b></span>
        <span>已加载：<b>{{ shownCount }}</b></span>
      </div>
      <p class="sub">下拉页面底部 → 自动加载更多素材</p>
    </header>

    <div v-if="loading" class="status">
      <div class="spin" />
      正在拉取今日素材…
    </div>

    <div v-else-if="error" class="status err">
      <div class="spin warn">⚠</div>
      {{ error }}
      <button type="button" class="refresh" @click="loadNews">重试</button>
    </div>

    <template v-else>
      <NewsCard
        v-for="(item, i) in allItems.slice(0, shownCount)"
        :key="item.index"
        :item="item"
        :display-index="i + 1"
        @copy="copy"
      />

      <div ref="sentinel" class="load-more">
        <template v-if="loadMoreState === 'loading'">
          <span class="mini-spin" />加载更多素材…
        </template>
        <template v-else-if="loadMoreState === 'done'">
          <span class="end">✔ 已全部加载（共 {{ allItems.length }} 条）</span>
        </template>
        <template v-else-if="loadMoreState === 'idle'">下拉继续加载更多…</template>
      </div>
    </template>

    <footer>
      素材接口 <code>/api/news</code> · 由 fetch-hot-news.cjs 每日抓取生成<br />
      仅供个人自媒体创作参考
    </footer>

    <Transition name="flash">
      <div v-if="toast" class="flash">{{ toast }}</div>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
.page {
  max-width: 720px;
  margin: 0 auto;
}

.hero {
  text-align: center;
  margin-bottom: 24px;
}

.badge {
  display: inline-block;
  font-size: 12px;
  color: var(--ok);
  background: rgba(123, 224, 138, 0.1);
  border: 1px solid rgba(123, 224, 138, 0.3);
  padding: 4px 12px;
  border-radius: 999px;
  margin-bottom: 12px;
}

h1 {
  margin: 0 0 10px;
  font-size: 26px;
  font-weight: 800;
  background: linear-gradient(90deg, var(--accent), var(--accent2));
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.meta {
  display: flex;
  justify-content: center;
  gap: 16px;
  font-size: 12px;
  color: var(--muted);
}

.meta b {
  color: var(--text);
}

.sub {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.status {
  text-align: center;
  padding: 40px 0;
  color: var(--muted);
  font-size: 14px;
}

.spin {
  width: 36px;
  height: 36px;
  margin: 0 auto 14px;
  border-radius: 50%;
  border: 3px solid var(--line);
  border-top-color: var(--accent);
  animation: spin 0.9s linear infinite;
}

.spin.warn {
  border: none;
  animation: none;
  font-size: 18px;
  line-height: 36px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.refresh {
  display: inline-block;
  margin-top: 14px;
  font-size: 12px;
  color: var(--accent2);
  background: none;
  border: 1px solid var(--line);
  padding: 6px 16px;
  border-radius: 999px;
}

.load-more {
  text-align: center;
  padding: 20px 0;
  color: var(--muted);
  font-size: 13px;
}

.mini-spin {
  display: inline-block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid var(--line);
  border-top-color: var(--accent);
  margin-right: 6px;
  vertical-align: middle;
  animation: spin 0.8s linear infinite;
}

.end {
  color: var(--ok);
}

footer {
  text-align: center;
  color: var(--muted);
  font-size: 12px;
  margin-top: 30px;
  line-height: 1.6;
}

code {
  color: var(--accent2);
}

.flash {
  position: fixed;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--ok);
  color: #0f1117;
  font-size: 13px;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: 999px;
  z-index: 99;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
}

.flash-enter-active,
.flash-leave-active {
  transition: opacity 0.2s;
}

.flash-enter-from,
.flash-leave-to {
  opacity: 0;
}
</style>
