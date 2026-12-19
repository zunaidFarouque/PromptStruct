# PromptStruct V2

Offline-first, modular prompt engineering studio built with **React 19**, **Vite**, **Zustand**, **Dexie (IndexedDB)**, **Tailwind CSS v4**, and **PWA** support.

## Features

- **Quick-Use & Browser**: Organize workspaces, folders, projects, and prompts with starred controls for rapid tweaking.
- **Full Structure Studio**: Drag-and-drop prompt blocks (`{{text}}`, `{{select}}`, `{{slider}}`, `{{toggle}}`, `{{multiselect}}`, `{{random}}`), **Undo/Redo** (`Ctrl+Z` / `Ctrl+Y`), **Control Presets**, and **Version History & Snapshots**.
- **Global Variables Manager (`#snippets`)**: Reusable variables shared across prompts with live usage counts.
- **Preview & Pending Results Queue**: Clean/Raw preview, token estimate, **Roll & Copy** for `{{random:...}}` controls, optional `Seed` / `Aspect Ratio` / `Notes`, and pending queue tracking for async image generation.
- **Visual Asset Gallery & Inspector**: Paste (`Ctrl+V`) or drag-drop images, editable `Seed` / `Aspect Ratio` / `Notes`, 1–5 star ratings, inline delete confirmation, and round-trip **PNG metadata** export & auto-reconstruction on re-import.
- **Lossless Backup & Local Folder Sync**: Export/import JSON bundles including `promptUIStates`, presets, and optional base64 gallery images with conflict resolution (`overwrite` / `skip` / `duplicate`), plus optional File System Access API local folder backup.
- **Keyboard-Driven Command Palette (`⌘K` / `Ctrl+K`)**: Arrow-key navigation, tag-aware prompt jump, and quick actions.

## Getting Started

```bash
bun install
bun run dev
```

## Scripts

```bash
bun run dev      # Start Vite dev server
bun run test     # Run Vitest suite
bun run build    # Build production bundle
bun run preview  # Preview production build
```
