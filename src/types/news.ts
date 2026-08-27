export type NewsItem = {
  index: number
  title: string
  source: string
  url: string
  script: string
}

export type NewsResponse = {
  ok: boolean
  date?: string
  generatedAt?: string
  total?: number
  items?: NewsItem[]
  error?: string
}

export type ModuleCard = {
  id: string
  title: string
  desc: string
  path: string
  badge: string
  ready: boolean
}
