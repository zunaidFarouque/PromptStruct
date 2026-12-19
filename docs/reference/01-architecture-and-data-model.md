# 01 - Architecture and Data Model

## 1. System Overview

PromptStruct (V1) is a client-side Single Page Application (SPA) designed as an offline-first prompt engineering and management studio. It allows users to break prompts into modular building blocks ("Structural Elements"), embed dynamic interactive controls (`text`, `select`, `slider`, `toggle`), customize values in real time, and preview/copy clean AI prompts.

### Tech Stack
- **Framework**: React 18, TypeScript, Vite
- **UI & Components**: Tailwind CSS, Radix UI primitives (`@radix-ui/*`), Lucide React icons, `react-resizable-panels`, `sonner` (toasts)
- **Drag & Drop**: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- **State Management**: Zustand with `persist` middleware (writing JSON directly to browser `localStorage`)
- **PWA / Offline**: `vite-plugin-pwa`
- **Cloud Sync**: Google Drive API (OAuth 2.0 via `google-auth-library` / standard GIS web SDK)

---

## 2. Core Entities & Data Relationships

```mermaid
erDiagram
    WORKSPACE ||--o{ PROJECT : contains
    WORKSPACE ||--o{ VARIABLE : defines
    PROJECT ||--o{ PROMPT : contains
    PROJECT ||--o| PROJECT_SETTINGS : configures
    PROMPT ||--o{ VERSION : tracks
    PROMPT ||--o| PROMPT_UI_STATE : stores_per_prompt
    VERSION ||--o{ STRUCTURAL_ELEMENT : composed_of
    STRUCTURAL_ELEMENT }o--o| VARIABLE : optionally_linked_to
```

### Entity Specifications

#### 1. Project
```typescript
interface Project {
    id: string;               // e.g. "proj_1710000000_abc"
    name: string;
    description?: string;
    prompts: string[];        // Array of Prompt IDs
    tags: string[];
    defaultPromptTemplate?: string;
    settings?: ProjectSettings;
    createdAt: string;        // ISO timestamp
}

interface ProjectSettings {
    autoSaveEnabled: boolean;
    autoSaveInterval: number; // In milliseconds (default: 30000)
    exportFormat: 'json' | 'markdown' | 'txt';
}
```

#### 2. Prompt
```typescript
interface Prompt {
    id: string;               // e.g. "prompt_1710000000_xyz"
    name: string;
    versions: string[];       // Array of Version IDs
    currentVersion: string;   // Active Version ID
    tags: string[];
    createdAt: string;
}
```

#### 3. Version
```typescript
interface Version {
    id: string;
    promptId: string;
    createdAt: string;
    structure: StructuralElement[];
    isAutoSave?: boolean;     // True for periodic snapshots; filtered during manual review
}
```

#### 4. Structural Element
The atomic unit of a prompt. A prompt is rendered by evaluating enabled structural elements sequentially.
```typescript
interface StructuralElement {
    id: string;
    name: string;
    enabled: boolean;
    content: string;                 // Raw template containing text and {{...}} controls
    autoRemoveEmptyLines: boolean;   // Post-processing flag to sanitize output
    linkedVariable?: string;         // Variable name (e.g., "#imgGen_Face_modifier")
}
```

#### 5. Global Variables
Variables act as shared tokens across the workspace. When an element is linked to a variable, its content is dynamically drawn from the global variable value instead of its local content field (unless temporarily unlinked).
```typescript
interface Variable {
    name: string;       // Usually prefixed with '#' e.g. "#style_preset"
    value: string;
    createdAt: string;
    updatedAt: string;
}
```

---

## 3. State Management (`editorStore.ts`)

The central Zustand store manages:
1. **Repository Data**:
   - `projects: Project[]`
   - `prompts: Prompt[]`
   - `versions: Version[]`
   - `variables: Record<string, string>`
2. **Current Editor Context**:
   - `currentProject: Project | null`
   - `currentPrompt: Prompt | null`
   - `structure: StructuralElement[]` (the active working buffer)
   - `previewMode: 'clean' | 'raw'`
3. **UI State & Layouts**:
   - `uiGlobalControlValues: Record<string, any>` (current values of parsed dynamic controls)
   - `starredControls: Record<string, string[]>` (elementId -> control names)
   - `starredTextBoxes: string[]` (elementIds of starred full text areas)
   - `uiCollapsedByElementId`: collapsed state for text vs controls per card
   - `browserPanels`: visibility toggles for Search Bar, Projects, Direct Use Preview
   - `editorPanels`: visibility for Structure, Preview, Help panels
   - `promptUIStates: Record<string, PromptUIState>`: caches per-prompt control values, stars, and collapses when switching prompts
4. **Auto-Save & Cleanup**:
   - Auto-save runs on interval, tagging versions with `isAutoSave: true`.
   - `cleanupOldAutoSaves()` prunes auto-saves older than 24 hours to prevent memory exhaustion.

---

## 4. Current Storage Architecture & Limitations

- **Storage Engine**: Browser `localStorage` via Zustand `persist`.
- **Key Limitations in V1**:
  - `localStorage` limit is **~5MB total**.
  - All projects, prompts, versions, and variables live inside a single serialized JSON blob.
  - Adding media files, large run logs, or historical image attachments is impossible in this architecture without immediately throwing `QuotaExceededError`.
