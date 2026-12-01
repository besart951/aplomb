#!/usr/bin/env bash
# Deploys or updates Aplomb on this host (run on the server, e.g. via `ssh t8`).
# First run clones the repository; later runs pull, rebuild and restart.
set -euo pipefail

REPO="${APLOMB_REPO:-https://github.com/besart951/aplomb.git}"
DIR="${APLOMB_DIR:-$HOME/aplomb}"
BRANCH="${APLOMB_BRANCH:-main}"

if [ ! -d "$DIR/.git" ]; then
  git clone --branch "$BRANCH" "$REPO" "$DIR"
fi
cd "$DIR"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git reset --hard "origin/$BRANCH"

cd deploy
if [ ! -f .env ]; then
  cp .env.example .env
  sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
  echo "Created deploy/.env with a random database password. Set ADMIN_EMAIL there, then run this script again."
  exit 0
fi

set -a; . ./.env; set +a
docker compose up -d --build
docker image prune -f >/dev/null
for i in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${APLOMB_PORT:-8787}/api/health" >/dev/null 2>&1; then
    echo "Aplomb is up on port ${APLOMB_PORT:-8787}."
    exit 0
  fi
  sleep 2
done
echo "Aplomb did not become healthy; check: docker compose logs app" >&2
exit 1
