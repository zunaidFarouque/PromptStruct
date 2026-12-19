// Core Types for PromptStruct V2

export interface Workspace {
  id: string;
  name: string;
  createdAt: number;
}

export interface Folder {
  id: string;
  workspaceId: string;
  parentId?: string; // Nested folders support
  name: string;
  color?: string;
  createdAt: number;
}

export interface ProjectSettings {
  autoSaveEnabled: boolean;
  autoSaveInterval: number; // In milliseconds
  defaultModelProfile?: string;
}

export interface Project {
  id: string;
  folderId?: string;
  name: string;
  description?: string;
  tags: string[];
  settings?: ProjectSettings;
  createdAt: number;
  updatedAt: number;
}

export interface Prompt {
  id: string;
  projectId: string;
  name: string;
  tags: string[];
  currentVersionId: string;
  createdAt: number;
  updatedAt: number;
}

export interface StructuralElement {
  id: string;
  name: string;
  enabled: boolean;
  content: string;
  autoRemoveEmptyLines: boolean;
  linkedVariable?: string; // Variable name (e.g., "#imgGen_Face_modifier")
}

export interface Version {
  id: string;
  promptId: string;
  structure: StructuralElement[];
  isAutoSave?: boolean;
  createdAt: number;
}

// Controls for embedded {{...}} syntax
export type ControlType = 'text' | 'select' | 'slider' | 'toggle' | 'multiselect' | 'random';

export interface ControlElement {
  type: ControlType;
  name: string;
  defaultValue?: string;
  options?: string[]; // For select, multiselect, random
  min?: number;       // For slider
  max?: number;       // For slider
  step?: number;      // For slider
  start?: number;     // For toggle
  end?: number;       // For toggle
}

export interface ParsedControl {
  element: ControlElement;
  startIndex: number;
  endIndex: number;
  content?: string;   // For toggle blocks
}

export interface Variable {
  name: string;       // e.g. "#style_preset"
  value: string;
  updatedAt: number;
}

// Execution Run / Snapshot Record
export interface RunRecord {
  id: string;
  promptId: string;
  promptName: string;
  projectId: string;
  projectName: string;
  versionId: string;
  renderedPrompt: string;
  controlValues: Record<string, any>;
  structureSnapshot: StructuralElement[];
  modelProfile?: string;
  seed?: string;
  aspectRatio?: string;
  notes?: string;
  createdAt: number;
}

// Visual Asset (Gallery Image)
export interface Asset {
  id: string;
  runId: string;
  promptId: string;
  projectId: string;
  originalBlob: Blob;
  thumbnailBlob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  isFavorite: boolean;
  rating?: number;
  createdAt: number;
}

// Saved Control Preset per Prompt
export interface ControlPreset {
  id: string;
  name: string;
  controlValues: Record<string, any>;
  createdAt: number;
}

// UI State per Prompt (starred controls, collapses)
export interface PromptUIState {
  starredControls: Record<string, string[]>; // elementId -> control names
  starredTextBoxes: string[];                // elementIds
  uiGlobalControlValues: Record<string, any>; // controlName -> value
  uiCollapsedByElementId: Record<string, { text: boolean; controls: boolean }>;
  temporarilyUnlinkedElements?: string[];
  controlPresets?: ControlPreset[];
}

// Export / Import interfaces
export interface WorkspaceExport {
  version: '2.0';
  workspace: Workspace;
  folders: Folder[];
  projects: Project[];
  prompts: Prompt[];
  versions: Version[];
  variables: Record<string, string>;
  runs: RunRecord[];
  promptUIStates?: Array<PromptUIState & { promptId: string }>;
  // Assets can optionally be exported as base64 data URLs
  assets?: Array<Omit<Asset, 'originalBlob' | 'thumbnailBlob'> & { dataUrl?: string; thumbnailDataUrl?: string }>;
  exportedAt: string;
}

export interface ProjectExport {
  version: '2.0';
  project: Project;
  prompts: Prompt[];
  versions: Version[];
  runs: RunRecord[];
  exportedAt: string;
}

export interface PromptExport {
  version: '2.0';
  prompt: Prompt;
  versions: Version[];
  runs: RunRecord[];
  exportedAt: string;
}

export type ImportConflictStrategy = 'overwrite' | 'skip' | 'duplicate';

export interface ImportConflict {
  id: string;
  name: string;
  type: 'project' | 'prompt' | 'version';
  resolution: ImportConflictStrategy;
}
