#!/usr/bin/env bash
# 在本机 Mac 执行：上传 + 远程一键部署 hot-news-hub
#
# 用法：
#   bash scripts/upload-and-deploy.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

bash "${ROOT}/scripts/upload.sh"

HOST="${DEPLOY_HOST:-101.133.174.77}"
USER="${DEPLOY_USER:-admin}"
REMOTE_DIR="${REMOTE_DIR:-/opt/hot-news-hub}"

echo
echo "==> 远程部署..."
ssh "${USER}@${HOST}" "chmod +x '${REMOTE_DIR}/scripts/deploy-on-server.sh' && APP_DIR='${REMOTE_DIR}' bash '${REMOTE_DIR}/scripts/deploy-on-server.sh'"

echo
echo "==> 部署后检查"
bash "${ROOT}/scripts/check-remote.sh"
