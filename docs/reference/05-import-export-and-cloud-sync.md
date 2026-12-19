# 05 - Import/Export and Cloud Sync

## 1. Export Modalities (`ExportOptionsModal.tsx`)

PromptStruct supports granular JSON exports depending on the active scope:

| Scope | Content Exported | Options |
| :--- | :--- | :--- |
| **Workspace Export** | All projects, all prompts, all versions, all global variables, and UI layout preferences. | Complete backup of entire application state. |
| **Project Export** | The selected project, its associated prompts, and their versions. | Single project bundle; choice of 'full history' or 'last version only'. |
| **Prompt Export** | Single prompt with metadata. | Version scope: `current` (active unsaved buffer), `last` (latest saved version), or `all` (complete version history). |
| **Bulk Prompts / Projects** | Array of selected projects or prompts. | Multi-item package for selective sharing. |
| **Templates Export** | Template definitions without project instance data. | Reusable blueprints for new projects. |

---

## 2. Import Analyzer & Conflict Resolution (`importAnalyzer.ts`, `ImportPreviewModal.tsx`)

When a user imports a JSON file:
1. **Schema Sniffing**: The analyzer inspects the JSON payload structure to auto-detect whether it is a Workspace, single Project, bulk Projects, single Prompt, or bulk Prompts.
2. **Conflict Detection**: Checks IDs and names against existing items in the current workspace.
3. **Interactive Resolution Modal**:
   - For each conflicting entity, the user can choose:
     - **Overwrite**: Replaces the local entity with the incoming entity.
     - **Skip**: Ignores the incoming entity, keeping local untouched.
     - **Duplicate**: Generates a new unique ID and appends `(Imported)` to the name to preserve both.

---

## 3. Google Drive Sync (`driveService.ts`, `syncService.ts`, `googleAuth.ts`)

- **OAuth 2.0**: Authenticates the user with Google Drive API scope `https://www.googleapis.com/auth/drive.appdata` (or standard drive file scope).
- **App Data Folder**: Stores workspace sync backups in a dedicated application folder.
- **Revision Mapping**: Tracks file revision IDs to perform 2-way delta checks and avoid accidental overwrites between devices.
- **Status Indicators**: TopBar reflects `idle`, `syncing`, `success`, or `error` state.
