import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import FunnyNewsView from '@/views/FunnyNewsView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/funny-news', name: 'funny-news', component: FunnyNewsView },
  ],
})

export default router
