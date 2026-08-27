<script setup lang="ts">
import { RouterView } from 'vue-router'
import NavHeader from './components/NavHeader.vue'
</script>

<template>
  <div class="shell">
    <NavHeader />
    <main>
      <RouterView />
    </main>
  </div>
</template>

<style scoped lang="scss">
.shell {
  min-height: 100vh;
}
main {
  padding: 24px 16px 60px;
}
</style>
