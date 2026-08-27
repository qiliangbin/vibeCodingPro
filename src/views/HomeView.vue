<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { ModuleCard } from '@/types/news'

const modules: ModuleCard[] = [
  {
    id: 'funny-news',
    title: '每日搞笑奇葩新闻',
    desc: '百度 / 头条 / 抖音热榜筛选，附口播文案，适合自媒体素材',
    path: '/funny-news',
    badge: '已上线',
    ready: true,
  },
  {
    id: 'trend-analysis',
    title: '热点趋势分析',
    desc: '按来源、关键词统计热度变化（规划中）',
    path: '#',
    badge: '即将推出',
    ready: false,
  },
  {
    id: 'topic-monitor',
    title: '关键词监控',
    desc: '订阅关键词，有新热点自动提醒（规划中）',
    path: '#',
    badge: '即将推出',
    ready: false,
  },
]

const readyCount = computed(() => modules.filter((m) => m.ready).length)
</script>

<template>
  <div class="home">
    <header class="hero">
      <span class="badge">自媒体创作工具箱</span>
      <h1>热点素材中心</h1>
      <p>聚合每日热榜，筛选可用素材，后续可继续扩展更多功能模块。</p>
      <p class="meta">已上线模块 <b>{{ readyCount }}</b> / {{ modules.length }}</p>
    </header>

    <div class="grid">
      <RouterLink
        v-for="item in modules"
        :key="item.id"
        :to="item.ready ? item.path : '#'"
        class="module-card"
        :class="{ disabled: !item.ready }"
        @click="!item.ready && $event.preventDefault()"
      >
        <span class="module-badge" :class="{ live: item.ready }">{{ item.badge }}</span>
        <h2>{{ item.title }}</h2>
        <p>{{ item.desc }}</p>
        <span v-if="item.ready" class="enter">进入模块 →</span>
      </RouterLink>
    </div>

    <section class="tips">
      <h3>本地开发</h3>
      <ol>
        <li>终端 1：<code>npm run server</code>（API 8090）</li>
        <li>终端 2：<code>npm run dev</code>（前端 5180）</li>
        <li>抓取素材：<code>npm run fetch</code></li>
      </ol>
    </section>
  </div>
</template>

<style scoped lang="scss">
.home {
  max-width: 880px;
  margin: 0 auto;
}

.hero {
  text-align: center;
  margin-bottom: 32px;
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
  font-size: 32px;
  font-weight: 800;
  background: linear-gradient(90deg, var(--accent), var(--accent2));
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero p {
  margin: 0;
  color: var(--muted);
  line-height: 1.6;
}

.meta {
  margin-top: 10px !important;
  font-size: 13px;
}

.meta b {
  color: var(--text);
}

.grid {
  display: grid;
  gap: 14px;
}

@media (min-width: 640px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .module-card:first-child {
    grid-column: 1 / -1;
  }
}

.module-card {
  display: block;
  padding: 20px;
  border-radius: 18px;
  border: 1px solid var(--line);
  background: var(--card);
  color: inherit;
  transition:
    transform 0.15s,
    border-color 0.15s;
}

.module-card:not(.disabled):hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}

.module-card.disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.module-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--tag);
  color: var(--muted);
  margin-bottom: 10px;
}

.module-badge.live {
  color: var(--ok);
  background: rgba(123, 224, 138, 0.12);
}

.module-card h2 {
  margin: 0 0 8px;
  font-size: 18px;
}

.module-card p {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.55;
}

.enter {
  display: inline-block;
  margin-top: 14px;
  font-size: 13px;
  font-weight: 700;
  color: var(--accent2);
}

.tips {
  margin-top: 36px;
  padding: 18px;
  border-radius: 16px;
  border: 1px dashed var(--line);
  background: rgba(26, 29, 39, 0.6);
}

.tips h3 {
  margin: 0 0 10px;
  font-size: 14px;
}

.tips ol {
  margin: 0;
  padding-left: 20px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
}

code {
  color: var(--accent2);
  font-size: 12px;
}
</style>
