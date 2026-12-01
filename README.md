# Aplomb

Aplomb is an opinionated task and time system. Quests are the few goals that must move forward; everything else is a bonus.

It enforces six principles: one task visible at a time, measured time, a done-log instead of a to-do list, a weekly review ritual, input goals (hours) instead of output goals, and vertical coherence between quests and daily work. Tasks without a day wait in the **pool**, which shows how long they have been lying there and how often they were postponed.

## Layout

| Path            | What it is                                                            |
| --------------- | --------------------------------------------------------------------- |
| `packages/core` | Domain model and application services (pure TypeScript, no I/O)       |
| `apps/web`      | SvelteKit SPA (Svelte 5, Tailwind 4), local-first, installable as PWA |
| `apps/desktop`  | Tauri 2 shell around the web build                                    |
| `apps/server`   | Hono API: auth, sync, feedback; PostgreSQL                            |
| `deploy`        | Docker Compose for the self-hosted server                             |

## Toolchain

Everything runs through [Vite+](https://viteplus.dev) (`vp`):

```sh
pnpm install
pnpm exec vp check        # format, lint, type check
pnpm exec vp run -r test  # tests
pnpm exec vp run -r build # builds
pnpm dev                  # web app
```

Without PostgreSQL, `pnpm --filter @aplomb/server dev:local` starts the API on an in-process database; `pnpm dev` then proxies `/api` to it.

Coding conventions are in [CLAUDE.md](CLAUDE.md). Deployment is described in [deploy/README.md](deploy/README.md).
