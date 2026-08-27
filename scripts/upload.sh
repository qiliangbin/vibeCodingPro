#!/usr/bin/env bash
# 在本机 Mac 执行：仅上传 hot-news-hub 代码到阿里云（不自动构建/重启）
#
# 用法：
#   bash scripts/upload.sh
#   DEPLOY_HOST=1.2.3.4 bash scripts/upload.sh
#   UPLOAD_DELETE=1 bash scripts/upload.sh   # 同步删除远端多余文件（不含 data 素材）
#
# 上传前可先检查：
#   bash scripts/check-remote.sh
set -euo pipefail

HOST="${DEPLOY_HOST:-101.133.174.77}"
USER="${DEPLOY_USER:-admin}"
REMOTE_DIR="${REMOTE_DIR:-/opt/hot-news-hub}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

RSYNC_EXCLUDES=(
  --exclude node_modules
  --exclude dist
  --exclude .git
  --exclude .env
  --exclude 'data/*.json'
  --exclude 'data/run.log'
  --exclude 'data/latest.json'
  --exclude 'scripts/markdown/'
  --exclude '*.log'
)

echo "==> 上传 hot-news-hub"
echo "    目标: ${USER}@${HOST}:${REMOTE_DIR}"
echo "    来源: ${ROOT}"
echo

ssh -o StrictHostKeyChecking=accept-new "${USER}@${HOST}" \
  "sudo mkdir -p '${REMOTE_DIR}' && sudo chown -R \$(whoami):\$(whoami) '${REMOTE_DIR}'"

if [[ "${UPLOAD_DELETE:-0}" == "1" ]]; then
  echo "⚠️  已开启 UPLOAD_DELETE=1：会删除远端多余代码文件（data/ 素材 JSON 不受影响）"
  rsync -avz --delete \
    "${RSYNC_EXCLUDES[@]}" \
    "${ROOT}/" "${USER}@${HOST}:${REMOTE_DIR}/"
else
  rsync -avz \
    "${RSYNC_EXCLUDES[@]}" \
    "${ROOT}/" "${USER}@${HOST}:${REMOTE_DIR}/"
fi

echo
echo "✅ 上传完成"
echo
echo "下一步（SSH 到服务器手动执行，或运行 deploy-on-server.sh）："
echo "  ssh ${USER}@${HOST}"
echo "  cd ${REMOTE_DIR} && npm install && npm run build"
echo "  sudo systemctl restart hot-news-api   # 若已配置 systemd"
echo
echo "检查远端状态："
echo "  bash scripts/check-remote.sh"
