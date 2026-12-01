# Aplomb – agent instructions

Aplomb is a local-first task and time system. Read `docs/requirements.csv` for the full requirement list (IDs like `FR-23`).

## Architecture

- `packages/core` holds the domain and the application services. It has **no I/O**: time comes from a `Clock`, ids from an `IdGenerator`, storage through repository interfaces. Everything in it is unit-tested.
- Apps (`apps/web`, `apps/server`, `apps/desktop`) only add adapters (IndexedDB, Postgres, HTTP, UI) and a **composition root** that wires the object graph.
- Sync is record-based: every entity is a record with a hybrid logical clock (`HybridTimestamp`). Last writer wins per record. The server stores records opaquely per user.

## Pure OOP rules

1. Behaviour lives in classes. Modules export classes, interfaces and types; no free-standing exported functions outside config files and framework entry points.
2. **Composition over inheritance.** Never use `extends` for domain code. Framework-required subclasses (e.g. `Error` is not used either – see 4) are the only exception.
3. Depend on interfaces, inject through constructors. `new` for collaborators only happens in factories and composition roots.
4. Expected failures are values: return `Result<T, E>` (discriminated union) instead of throwing. Throw only for programmer errors.
5. Fixed value sets are `as const` objects plus a derived union type, and every `switch` over them ends in `ExhaustiveCheck.never(value)` so adding a value fails compilation everywhere it must be handled. Values are stored and filtered as strings.
6. No `any`, no non-null assertions on domain data. `strict` TypeScript everywhere.
7. Entities protect their invariants: private state, intention-revealing methods (`task.scheduleOn(day)`, not `task.day = …`), `toSnapshot()` / `fromSnapshot()` for persistence.
8. Keep it pragmatic: a pattern must remove a smell or an `if` chain, not decorate code.

9. No TypeScript parameter properties or enums (erasable syntax only); use explicit fields and `as const` objects.

Patterns in use (see https://refactoring.guru/design-patterns): **State** (focus timer), **Command** (`UndoHistory` records each user action with the previous record states and reverts it – undo toasts and Ctrl/Cmd+Z instead of confirmation dialogs), **Observer** (`RecordStore.changes` → persistence, sync outbox, UI), **Strategy** (`QueueStrategy` for the focus queue), **Repository** + **Data Mapper** (`EntityRepository` + mappers), **Facade** (`Workspace` and one application service per module), **Flyweight** (stateless timer states), **Adapter** (IndexedDB/HTTP/Postgres in the apps).

## Review checklist (every PR)

Review the diff against https://refactoring.guru/refactoring and the patterns catalogue:

- [ ] No code smells: long method, large class, primitive obsession (use value objects: `LocalDate`, `Duration`, `HybridTimestamp`), long parameter list, data clumps, switch statements outside exhaustive mappers, feature envy, shotgun surgery, speculative generality, dead code.
- [ ] Every pattern used solves a concrete problem in this diff.
- [ ] Domain changes have tests; `vp check` and `vp run -r test` pass.
- [ ] UI changes followed the `modern-web-guidance` skill (search → retrieve → verify) and keep the dark, minimal Aplomb look.

## Web UI

- Use the `modern-web-guidance` skill (in `.agents/skills`) **first** for any HTML/CSS/client-side JS work.
- Svelte 5 runes. Reactive view models are classes in `*.svelte.ts` with `$state` fields.
- Tailwind 4 with the tokens in `apps/web/src/app.css`. Brand: background `#0E0F12`, text `#F4F1EA`, accent plumb-gold `#E8B04B` (primary actions only); quest colours are user-chosen.
- Every UI string goes through the i18n catalog (EN and DE).
- Colours are `light-dark()` tokens; never hard-code a colour that only works in one scheme. The theme switch writes `<meta name="color-scheme">`.
- Motion uses the tokens in `app.css` (`--duration-*`, `--ease-*`): ~90–140 ms for hover/press, ~200 ms for enter, faster exits. Animate only `opacity`/`transform` properties, and keep spatial motion inside `prefers-reduced-motion: no-preference`.
- Reversible actions (delete, complete, move to another day) go through `runtime.perform(...)` so they get an undo toast; keep confirmation dialogs for irreversible ones (sign-out with data removal).

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
