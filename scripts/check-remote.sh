#!/usr/bin/env bash
# 在本机 Mac 执行：检查 hot-news-hub 是否已上传到阿里云、服务是否在跑
#
# 用法：
#   bash scripts/check-remote.sh
#   DEPLOY_HOST=1.2.3.4 bash scripts/check-remote.sh
set -euo pipefail

HOST="${DEPLOY_HOST:-101.133.174.77}"
USER="${DEPLOY_USER:-admin}"
REMOTE_DIR="${REMOTE_DIR:-/opt/hot-news-hub}"
PUBLIC_PORT="${PUBLIC_PORT:-8081}"
API_PORT="${API_PORT:-8090}"

echo "==> 检查远端 hot-news-hub"
echo "    服务器: ${USER}@${HOST}"
echo "    目录:   ${REMOTE_DIR}"
echo

if ! ssh -o BatchMode=yes -o ConnectTimeout=8 -o StrictHostKeyChecking=accept-new \
  "${USER}@${HOST}" "true" 2>/dev/null; then
  echo "❌ SSH 连接失败（需密码或密钥未配置）"
  echo "   可先运行: bash ../../scripts/setup-ssh.sh admin ${HOST}"
  exit 1
fi

echo "✅ SSH 可连接"
echo

ssh "${USER}@${HOST}" "REMOTE_DIR='${REMOTE_DIR}' API_PORT='${API_PORT}' PUBLIC_PORT='${PUBLIC_PORT}' bash -s" <<'REMOTE'
set -euo pipefail

section() { echo; echo "── $1 ──"; }

if [[ ! -d "$REMOTE_DIR" ]]; then
  section "目录"
  echo "❌ 未上传：$REMOTE_DIR 不存在"
  echo "   请在本机执行: bash scripts/upload.sh"
  exit 0
fi

section "目录"
echo "✅ 已存在: $REMOTE_DIR"
ls -la "$REMOTE_DIR" | head -n 15

section "关键文件"
check_file() {
  if [[ -f "$REMOTE_DIR/$1" ]]; then
    echo "✅ $1"
  else
    echo "❌ 缺少 $1"
  fi
}
check_file package.json
check_file server/index.mjs
check_file scripts/fetch-hot-news.cjs
check_file .env
check_file dist/index.html

section "数据目录 data/"
if [[ -d "$REMOTE_DIR/data" ]]; then
  COUNT=$(find "$REMOTE_DIR/data" -maxdepth 1 -name '素材-*.json' 2>/dev/null | wc -l | tr -d ' ')
  echo "素材 JSON 数量: ${COUNT}"
  find "$REMOTE_DIR/data" -maxdepth 1 -name '素材-*.json' -printf '%f\n' 2>/dev/null | sort -r | head -n 5 || \
    ls -1 "$REMOTE_DIR/data"/素材-*.json 2>/dev/null | head -n 5 || true
  if [[ "$COUNT" == "0" ]]; then
    echo "⚠️  尚无素材，需在服务器执行: cd $REMOTE_DIR && npm run fetch"
  fi
else
  echo "❌ data/ 目录不存在"
fi

section "systemd 服务 hot-news-api"
if systemctl list-unit-files 2>/dev/null | grep -q hot-news-api; then
  systemctl is-active hot-news-api 2>/dev/null && echo "✅ hot-news-api 运行中" || echo "⚠️  hot-news-api 未运行"
  systemctl is-enabled hot-news-api 2>/dev/null && echo "✅ 已设置开机自启" || echo "⚠️  未设置开机自启"
else
  echo "⚠️  未安装 systemd 服务（尚未完成部署步骤五）"
fi

section "本机 API 探测 (127.0.0.1:${API_PORT})"
if curl -sS -m 3 "http://127.0.0.1:${API_PORT}/api/health" >/tmp/hnh-health 2>/dev/null; then
  echo "✅ /api/health → $(cat /tmp/hnh-health)"
else
  echo "❌ API 无响应（Node 服务可能未启动）"
fi

if curl -sS -m 3 "http://127.0.0.1:${API_PORT}/api/news" >/tmp/hnh-news 2>/dev/null; then
  OK=$(python3 -c "import json; print(json.load(open('/tmp/hnh-news')).get('ok',False))" 2>/dev/null || echo false)
  TOTAL=$(python3 -c "import json; print(json.load(open('/tmp/hnh-news')).get('total','?'))" 2>/dev/null || echo '?')
  if [[ "$OK" == "True" || "$OK" == "true" ]]; then
    echo "✅ /api/news → ok, total=${TOTAL}"
  else
    ERR=$(python3 -c "import json; print(json.load(open('/tmp/hnh-news')).get('error',''))" 2>/dev/null || cat /tmp/hnh-news | head -c 120)
    echo "⚠️  /api/news → ${ERR}"
  fi
else
  echo "❌ /api/news 无响应"
fi

section "Nginx 公网探测 (:${PUBLIC_PORT})"
if curl -sS -m 3 -o /dev/null -w "HTTP %{http_code}\n" "http://127.0.0.1:${PUBLIC_PORT}/" 2>/dev/null; then
  :
else
  echo "⚠️  本机 :${PUBLIC_PORT} 无响应（Nginx 可能未配置或未监听 ${PUBLIC_PORT}）"
fi
REMOTE

echo
section_pub() { echo "── 公网访问（从你本机） ──"; }
section_pub
curl -sS -m 5 -o /dev/null -w "http://${HOST}:${PUBLIC_PORT}/ → HTTP %{http_code}\n" "http://${HOST}:${PUBLIC_PORT}/" 2>/dev/null || \
  echo "⚠️  无法从本机访问 http://${HOST}:${PUBLIC_PORT}/（检查阿里云防火墙是否放行 ${PUBLIC_PORT}）"

curl -sS -m 5 -o /dev/null -w "http://${HOST}:${PUBLIC_PORT}/api/news → HTTP %{http_code}\n" "http://${HOST}:${PUBLIC_PORT}/api/news" 2>/dev/null || true

echo
echo "完成。若目录存在但服务未跑，参考 README 或 deploy-on-server.sh 完成部署。"
