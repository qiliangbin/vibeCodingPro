#!/usr/bin/env bash
# 在【服务器】上执行：安装依赖、构建前端、配置 systemd + Nginx(8081) + cron
#
# 通常由 upload-and-deploy.sh 远程调用；也可 SSH 登录后手动：
#   cd /opt/hot-news-hub && bash scripts/deploy-on-server.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/hot-news-hub}"
API_PORT="${API_PORT:-8090}"
PUBLIC_PORT="${PUBLIC_PORT:-8081}"
CRON_HOUR="${CRON_HOUR:-9}"

export PATH="/usr/local/bin:/usr/bin:$PATH"
export NO_PROXY='*'
unset HTTP_PROXY HTTPS_PROXY http_proxy https_proxy ALL_PROXY all_proxy || true

echo "==> hot-news-hub 部署"
echo "    目录: $APP_DIR"
cd "$APP_DIR"

if [[ ! -f package.json ]]; then
  echo "❌ 缺少 package.json，请先在本机运行 scripts/upload.sh"
  exit 1
fi

if [[ ! -f .env ]]; then
  echo "==> 创建默认 .env"
  cat > .env <<EOF
PORT=${API_PORT}
NEWS_DATA_DIR=${APP_DIR}/data
EOF
fi

if ! command -v node >/dev/null 2>&1; then
  echo "==> 安装 Node 18"
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
node -v
npm -v

echo "==> 安装依赖 & 构建前端"
npm install
npm run build

mkdir -p data
chmod 755 data

if [[ ! -f data/素材-$(date +%Y-%m-%d).json ]] && [[ $(find data -maxdepth 1 -name '素材-*.json' 2>/dev/null | wc -l) -eq 0 ]]; then
  echo "==> 首次部署：抓取素材"
  npm run fetch || echo "⚠️  抓取失败，可稍后手动 npm run fetch"
fi

echo "==> 配置 systemd hot-news-api"
sudo tee /etc/systemd/system/hot-news-api.service >/dev/null <<EOF
[Unit]
Description=Hot News Hub API
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
EnvironmentFile=${APP_DIR}/.env
ExecStart=$(command -v node) ${APP_DIR}/server/index.mjs
Restart=always
RestartSec=3
User=root

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now hot-news-api
sudo systemctl restart hot-news-api
sleep 1
sudo systemctl --no-pager --full status hot-news-api || true

echo "==> 配置 Nginx (:${PUBLIC_PORT})"
sudo apt-get install -y nginx curl ca-certificates 2>/dev/null || true

sudo tee /etc/nginx/sites-available/hot-news-hub >/dev/null <<EOF
server {
    listen ${PUBLIC_PORT};
    listen [::]:${PUBLIC_PORT};
    server_name _;

    root ${APP_DIR}/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:${API_PORT}/api/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
EOF

sudo ln -sfn /etc/nginx/sites-available/hot-news-hub /etc/nginx/sites-enabled/hot-news-hub
sudo nginx -t
sudo systemctl reload nginx

echo "==> 配置每日抓取 cron (${CRON_HOUR}:00)"
FETCH="${APP_DIR}/scripts/fetch-hot-news.cjs"
DATA_DIR="${APP_DIR}/data"
(crontab -l 2>/dev/null | grep -v "fetch-hot-news.cjs" || true; \
 echo "0 ${CRON_HOUR} * * * cd ${APP_DIR} && NEWS_DATA_DIR=\"${DATA_DIR}\" $(command -v node) \"${FETCH}\" >> \"${DATA_DIR}/run.log\" 2>&1") | crontab -

echo "==> 本地验证"
curl -sS -m 5 "http://127.0.0.1:${API_PORT}/api/health" || true
echo
curl -sS -m 5 "http://127.0.0.1:${API_PORT}/api/news" | head -c 200 || true
echo
curl -sS -m 5 -o /dev/null -w "Nginx :${PUBLIC_PORT} → HTTP %{http_code}\n" "http://127.0.0.1:${PUBLIC_PORT}/" || true

echo
echo "✅ 部署完成"
echo "   请在阿里云防火墙放行 TCP ${PUBLIC_PORT}"
echo "   访问: http://$(curl -sS -m 3 ifconfig.me 2>/dev/null || echo '你的公网IP'):${PUBLIC_PORT}/"
