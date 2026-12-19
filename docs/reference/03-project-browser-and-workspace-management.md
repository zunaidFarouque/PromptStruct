# 03 - Project Browser and Workspace Management

## 1. Overview & Layout

The **Project Browser** (`ProjectBrowser.tsx`) serves as the dashboard and command center for all assets. It is implemented as a multi-panel resizable layout using `react-resizable-panels`.

```
+---------------------------------------------------------------------------------------+
|  TopBar: [Projects Toggle] [Search Toggle] [Direct Use Toggle] [New Project] [Theme]  |
+---------------------+-------------------------------+---------------------------------+
| Panel 1: Projects   | Panel 2: Prompts              | Panel 3: Direct Use Preview     |
| - Project List      | - Prompt Cards for selected   | - Mini Structure Editor         |
| - Tag filtering     |   project                     |   (Starred controls/textboxes)  |
| - Templates library | - New prompt button           | - Live Clean Prompt Preview     |
| - Bulk operations   | - Transfer / Duplicate / Edit | - [Copy Prompt] button          |
+---------------------+-------------------------------+---------------------------------+
```

---

## 2. Project Hierarchy & Workflows

1. **Projects**:
   - High-level containers (e.g. "Game Character Concepts", "E-commerce Product Photography", "Coding Agents").
   - Metadata: Name, description, tags, creation timestamp, custom project settings.
   - Bulk actions: Multi-select projects for batch deletion or bulk export.
   - Project templates: Users can instantiate projects from built-in or custom templates pre-populated with prompts.

2. **Prompts**:
   - Individual prompts belonging to a project.
   - Actions:
     - **Open in Full Editor**: Launches `MainLayout` with drag-and-drop structural elements.
     - **Duplicate**: Clones prompt structure and creates an initial version.
     - **Transfer / Move / Copy**: Allows moving or copying a prompt from one project to another target project.
     - **Delete**: With confirmation modal.

3. **Versions**:
   - Each prompt tracks multiple versions.
   - Manual saves create explicit versions.
   - Automatic background saves create lightweight auto-save versions.

---

## 3. Search and Discovery

PromptStruct features two tiers of search:

1. **Enhanced Search Bar (`EnhancedSearchBar.tsx`)**:
   - Instant search across projects, prompt titles, and tags.
   - Quick keyboard access (`Ctrl + F` / `/`).
   - Highlighted search match badges.

2. **Advanced Search (`AdvancedSearch.tsx`)**:
   - Search modal filtering by:
     - Scope (Current Project vs All Projects).
     - Text query matching in element content.
     - Tag inclusion / exclusion.
     - Date ranges (created / modified).
   - Direct navigation to matched prompt or element.
