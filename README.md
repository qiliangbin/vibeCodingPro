# 热点素材中心 · Hot News Hub

独立的 Vue3 项目，用于每日热榜素材抓取与展示。后续可在此扩展更多功能模块。

## 项目结构

```
hot-news-hub/
├── src/                 # Vue 前端
│   ├── views/           # 页面（首页 + 各功能模块）
│   ├── components/      # 组件
│   ├── api/             # 接口封装
│   └── composables/     # 组合式逻辑
├── server/              # Node API（/api/news）
├── scripts/             # 热榜抓取脚本
└── data/                # JSON 素材数据
```

## 快速开始

```bash
cd hot-news-hub
cp .env.example .env
npm install

# 终端 1：API 服务（8090）
npm run server

# 终端 2：前端（5180）
npm run dev
```

浏览器打开：http://127.0.0.1:5180

## 抓取素材

```bash
npm run fetch
# 或指定日期
node scripts/fetch-hot-news.cjs --date 2026-08-24 --top 40
```

数据写入 `data/素材-YYYY-MM-DD.json`，API 自动读取。

## 已有模块

| 模块 | 路径 | 说明 |
|------|------|------|
| 搞笑奇葩新闻 | `/funny-news` | 百度/头条/抖音热榜筛选 + 口播文案 |

## 后续扩展

在 `src/views/HomeView.vue` 的 `modules` 数组中增加新模块，并新建对应 `views/*.vue` 与路由即可。

## 与 model-pro 的关系

本项目从 `model-pro` 的 `funny-news.html` + `news/fetch-funny-news.js` 独立拆分而来，可单独部署、单独迭代。

## 阿里云单独部署（脚本）

```bash
cd hot-news-hub

# 1. 检查是否已上传、服务是否在跑
bash scripts/check-remote.sh

# 2. 仅上传代码（不构建）
bash scripts/upload.sh

# 3. 上传 + 远程构建 + systemd + Nginx + cron（一键）
bash scripts/upload-and-deploy.sh
```

环境变量（可选）：

```bash
DEPLOY_HOST=101.133.174.77
DEPLOY_USER=admin
REMOTE_DIR=/opt/hot-news-hub
PUBLIC_PORT=8081
```

部署后访问：`http://101.133.174.77:8081/`（需在阿里云防火墙放行 8081）
