---
name: hot-news-hub
description: >-
  Develop, extend, and deploy the hot-news-hub Vue3 hot-topic news project.
  Use when working in hot-news-hub, adding feature modules, fixing fetch/API/deploy
  issues, or deploying to Aliyun (101.133.174.77:8081).
---

# Hot News Hub

## Project layout

```
hot-news-hub/
├── src/views/          # HomeView (module hub) + feature pages e.g. FunnyNewsView
├── src/components/     # NewsCard, NavHeader
├── src/api/news.ts     # fetch /api/news
├── server/index.mjs    # Node API, port 8090, reads data/*.json
├── scripts/
│   ├── fetch-hot-news.cjs   # CommonJS only (package.json has "type":"module")
│   ├── upload.sh
│   ├── deploy-on-server.sh
│   └── check-remote.sh
└── data/               # 素材-YYYY-MM-DD.json (not committed if gitignored)
```

## Architecture

- **Data flow**: `npm run fetch` → `data/素材-*.json` → `GET /api/news` → Vue pages
- **API is static-file based**, not live scraping per request
- **No Go dependency**; Node `server/index.mjs` only
- **Dev**: Vite 5180 proxies `/api` → 8090

## Adding a new module

1. Add entry in `src/views/HomeView.vue` `modules` array
2. Create `src/views/XxxView.vue`
3. Register route in `src/router/index.ts`
4. If new API needed, extend `server/index.mjs` + `src/api/`

## Fetch script rules

- File must be `scripts/fetch-hot-news.cjs` (uses `require`, not ESM)
- Env: `NEWS_DATA_DIR` (default `./data`)
- Do not rename to `.js` without converting to `import`

## Deploy (Aliyun)

Default: `admin@101.133.174.77:/opt/hot-news-hub`, public port **8081**

```bash
bash scripts/check-remote.sh      # diagnose
bash scripts/upload.sh            # rsync only
bash scripts/upload-and-deploy.sh # upload + deploy-on-server.sh
```

On server after upload only:

```bash
cd /opt/hot-news-hub && bash scripts/deploy-on-server.sh
```

Post-deploy: open Aliyun firewall **TCP 8081**.

## Common pitfalls

| Issue | Fix |
|-------|-----|
| `require is not defined` | Use `.cjs` for fetch script |
| `RSYNC_DELETE unbound variable` | Fixed in upload.sh (macOS bash 3.2) |
| API「无法读取目录」 | Server `.env`: `NEWS_DATA_DIR=/opt/hot-news-hub/data` |
| 5500/Live Server 404 | Use `npm run dev` (5173/5180), not static server |
| systemd/Nginx missing | Run `deploy-on-server.sh` |

## Code conventions

- Vue 3 + `<script setup>` + TypeScript + SCSS
- Dark theme CSS vars in `src/styles/main.scss`
- Minimal scope; match existing component style
- Do not commit `.env` or `data/*.json` with secrets

## Verification

```bash
npm run build
curl http://127.0.0.1:8090/api/health
curl http://127.0.0.1:8090/api/news
```
