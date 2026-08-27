import type { NewsResponse } from '@/types/news'

export async function fetchNews(): Promise<NewsResponse> {
  const res = await fetch('/api/news')
  return res.json() as Promise<NewsResponse>
}

export async function checkHealth(): Promise<{ ok: boolean }> {
  const res = await fetch('/api/health')
  return res.json() as Promise<{ ok: boolean }>
}
