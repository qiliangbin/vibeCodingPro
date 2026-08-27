<template>
    <div class="nav-header">
    <header class="topbar">
        <RouterLink to="/" class="brand">
            <span class="logo">🔥</span>
            <span>
            <strong>热点素材中心</strong>
            <small>Hot News Hub</small>
            </span>
        </RouterLink>
        <nav>
            <RouterLink to="/">首页</RouterLink>
            <RouterLink to="/funny-news">搞笑新闻</RouterLink>
        </nav>
    </header>
    </div>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<style scoped lang="scss">
.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 20px;
  background: rgba(15, 17, 23, 0.92);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--line);
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: inherit;
}

.logo {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: rgba(255, 77, 109, 0.12);
  font-size: 18px;
}

.brand strong {
  display: block;
  font-size: 15px;
}

.brand small {
  color: var(--muted);
  font-size: 11px;
}

nav {
  display: flex;
  gap: 8px;
}

nav a {
  padding: 8px 12px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  border: 1px solid transparent;
}

nav a.router-link-active {
  color: var(--accent2);
  background: rgba(255, 142, 110, 0.1);
  border-color: rgba(255, 142, 110, 0.25);
}
</style>