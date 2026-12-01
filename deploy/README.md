# Deploying Aplomb

One container serves the API and the web app; PostgreSQL runs next to it. Data lives in the `pgdata` volume.

## First deployment on t8

From your Windows machine (PowerShell), after the PRs are merged into `main`:

```powershell
ssh t8 "curl -fsSL https://raw.githubusercontent.com/besart951/aplomb/main/deploy/deploy.sh | bash"
```

The first run clones the repository to `~/aplomb` and creates `deploy/.env` with a random database password. Set `ADMIN_EMAIL` in `~/aplomb/deploy/.env`, then run the same command again. It builds the image, starts both containers and waits for `/api/health`.

Updates later: run the same command again (pull, rebuild, restart; data stays in the volume).

Requirements on t8: Docker with the compose plugin, `git`, `curl`, `openssl`.

## Reverse proxy

The app listens on `127.0.0.1:8787` (change with `APLOMB_BIND` / `APLOMB_PORT`). Point a subdomain at it, for example `aplomb.besi94.ch`:

Caddy:

```
aplomb.besi94.ch {
  reverse_proxy 127.0.0.1:8787
}
```

nginx:

```nginx
server {
  server_name aplomb.besi94.ch;
  client_max_body_size 12m;
  location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

HTTPS is required for the service worker (offline mode and installing the PWA).

## After the first sign-up

Set `ALLOW_SIGNUP=false` in `deploy/.env` once your account exists, and redeploy, if the instance is only for you.

## Backups

```sh
docker compose -f ~/aplomb/deploy/compose.yml exec -T db pg_dump -U aplomb aplomb | gzip > aplomb-$(date +%F).sql.gz
```

## Automatic deploys (optional)

`.github/workflows-pending/deploy.yml` deploys on every push to `main` over SSH. Move it to `.github/workflows/` and add the secrets `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` (a key that is allowed on t8) and optionally `DEPLOY_PORT`.
