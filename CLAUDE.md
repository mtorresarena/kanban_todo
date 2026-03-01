# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Layout

All application code lives under `stickyboard/`. Run every command from that directory.

```
stickyboard/
  electron/          # Main process (Node.js / Electron)
    main.ts          # App entry, window creation, global shortcuts
    preload.ts       # ContextBridge — defines window.api typed interface
    db/
      database.ts    # SQLite init, WAL config, migration runner
      repositories/  # One repo per entity (boards, notes, labels, checklist)
    ipc/             # IPC handler registration (boards, columns, notes, labels)
    tests/           # Vitest unit tests (domain logic only)
  src/               # Renderer process (React)
    App.tsx          # Root shell: tab routing, global keyboard shortcuts
    components/      # Feature folders: Board, DetailPanel, Home, Note, Plan, Search, Settings, Sidebar, shared
    store/           # Zustand stores: boardStore, noteStore, uiStore, undoStore
    types/domain.ts  # Shared domain types + pure helpers (getNoteStatus, getContrastColor, NOTE_COLORS)
```

## Commands

All commands must be run from `stickyboard/`:

```bash
npm run dev          # Start Electron + Vite HMR (development)
npm run build        # Build renderer + main with electron-vite
npm run build:win    # Full Windows package (NSIS + Portable) → dist_final/
npm test             # Run all Vitest tests (node environment)
npm run test:watch   # Watch mode
npm run test:ui      # Vitest UI browser interface
```

Run a single test file:
```bash
npx vitest run electron/tests/domain.test.ts
```

## Architecture

### IPC Bridge (the API contract)

`preload.ts` is the sole bridge between renderer and main process. It exposes `window.api` with namespaced methods: `boards`, `columns`, `notes`, `labels`, `checklist`, `quickCapture`. The renderer **never** calls Electron APIs directly — all persistence goes through `window.api.*` → `ipcMain.handle` in the corresponding `ipc/*.ipc.ts` file → repository method.

### State Management (Zustand)

Four stores in `src/store/`:

- **boardStore** — source of truth for boards, columns, notes, labels. All mutations call `window.api` then call `refresh()` to re-fetch. `init()` triggers onboarding on first launch.
- **noteStore** — selected note ID + note-level mutations (create/move/update/delete/archive/reorder). Move also updates `noteColor` based on the target column's `colorAccent`.
- **uiStore** — panel open/close state, search visibility, dark mode theme.
- **undoStore** — LIFO stack for undo of destructive actions (delete/archive).

When a note is moved between columns, its color is automatically set to match the column's `colorAccent` — this is the semantic color system (yellow=To Do, blue=Doing, pink=Done by convention).

### Database (SQLite / better-sqlite3)

`database.ts` initializes with WAL mode + foreign keys. Schema migrations are inlined as SQL strings (not `.sql` files — required for asar packaging). Add new migrations by appending to the `migrations` array with a sequential name like `002_feature_name`.

Entities: `boards → columns → notes → checklist_items`, `boards → labels → notes`. All IDs are UUIDs (`uuid` package).

### Quick Capture Window

`Ctrl+Shift+N` (global shortcut) opens a frameless overlay window that loads the renderer at `#quick-capture` hash. The window auto-hides on blur. Close it from the renderer via `window.api.quickCapture.close()`.

## TypeScript Config

Three tsconfig files for electron-vite's triple compilation:
- `tsconfig.json` — base
- `tsconfig.main.json` — main process
- `tsconfig.renderer.json` — renderer (React)

Path aliases: `@` → `src/`, `@electron` → `electron/` (vitest only).

## Note Colors

Valid values for `noteColor` (enforced by a DB CHECK constraint):
`yellow`, `pink`, `blue`, `lilac`, `mint`, `peach`
