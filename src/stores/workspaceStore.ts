import { create } from 'zustand';
import { db } from '@/lib/db';
import type { Workspace, Folder, Project, Prompt, Version } from '@/types';
import { generateId } from '@/lib/utils';

interface WorkspaceState {
  currentWorkspace: Workspace | null;
  folders: Folder[];
  projects: Project[];
  prompts: Prompt[];
  selectedFolderId: string | null;
  selectedProjectId: string | null;
  selectedPromptId: string | null;
  searchQuery: string;
  selectedTag: string | null;

  // Actions
  loadWorkspaceData: () => Promise<void>;
  setSelectedFolderId: (id: string | null) => void;
  setSelectedProjectId: (id: string | null) => void;
  setSelectedPromptId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setSelectedTag: (tag: string | null) => void;

  createFolder: (name: string, color?: string) => Promise<Folder>;
  deleteFolder: (id: string) => Promise<void>;

  createProject: (name: string, description?: string, folderId?: string, tags?: string[]) => Promise<Project>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  createPrompt: (projectId: string, name: string, tags?: string[], initialStructure?: any[]) => Promise<Prompt>;
  updatePrompt: (id: string, updates: Partial<Prompt>) => Promise<void>;
  deletePrompt: (id: string) => Promise<void>;
  duplicatePrompt: (promptId: string) => Promise<Prompt>;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  currentWorkspace: null,
  folders: [],
  projects: [],
  prompts: [],
  selectedFolderId: null,
  selectedProjectId: null,
  selectedPromptId: null,
  searchQuery: '',
  selectedTag: null,

  loadWorkspaceData: async () => {
    const workspaces = await db.workspaces.toArray();
    const currentWorkspace = workspaces[0] || null;
    const folders = await db.folders.toArray();
    const projects = await db.projects.orderBy('updatedAt').reverse().toArray();
    const prompts = await db.prompts.orderBy('updatedAt').reverse().toArray();

    set({
      currentWorkspace,
      folders,
      projects,
      prompts,
      selectedProjectId: get().selectedProjectId || (projects[0]?.id ?? null),
      selectedPromptId: get().selectedPromptId || (prompts[0]?.id ?? null),
    });
  },

  setSelectedFolderId: (id) => set({ selectedFolderId: id }),
  setSelectedProjectId: (id) => {
    set({ selectedProjectId: id });
    const projectPrompts = get().prompts.filter(p => p.projectId === id);
    if (projectPrompts.length > 0 && !projectPrompts.some(p => p.id === get().selectedPromptId)) {
      set({ selectedPromptId: projectPrompts[0].id });
    }
  },
  setSelectedPromptId: (id) => set({ selectedPromptId: id }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedTag: (selectedTag) => set({ selectedTag }),

  createFolder: async (name, color = '#3b82f6') => {
    const ws = get().currentWorkspace;
    const folder: Folder = {
      id: generateId('folder'),
      workspaceId: ws?.id || 'ws_default',
      name,
      color,
      createdAt: Date.now(),
    };
    await db.folders.add(folder);
    set(state => ({ folders: [...state.folders, folder] }));
    return folder;
  },

  deleteFolder: async (id) => {
    await db.folders.delete(id);
    // Unlink projects from folder
    await db.projects.where('folderId').equals(id).modify({ folderId: undefined });
    await get().loadWorkspaceData();
  },

  createProject: async (name, description = '', folderId, tags = []) => {
    const project: Project = {
      id: generateId('proj'),
      folderId,
      name,
      description,
      tags,
      settings: {
        autoSaveEnabled: true,
        autoSaveInterval: 30000,
        defaultModelProfile: 'Flux.1 / Midjourney',
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await db.projects.add(project);
    set(state => ({
      projects: [project, ...state.projects],
      selectedProjectId: project.id,
    }));
    return project;
  },

  updateProject: async (id, updates) => {
    const updated = { ...updates, updatedAt: Date.now() };
    await db.projects.update(id, updated);
    set(state => ({
      projects: state.projects.map(p => (p.id === id ? { ...p, ...updated } : p)),
    }));
  },

  deleteProject: async (id) => {
    await db.projects.delete(id);
    const relatedPrompts = await db.prompts.where('projectId').equals(id).toArray();
    for (const p of relatedPrompts) {
      await db.versions.where('promptId').equals(p.id).delete();
      await db.prompts.delete(p.id);
    }
    await get().loadWorkspaceData();
  },

  createPrompt: async (projectId, name, tags = [], initialStructure) => {
    const promptId = generateId('prompt');
    const versionId = generateId('ver');

    const structure = initialStructure || [
      {
        id: generateId('elem'),
        name: 'Main Subject',
        enabled: true,
        content: '{{text:Subject:A majestic cyberpunk wanderer}}, {{select:Atmosphere:neon-lit rain|foggy morning|golden hour}}',
        autoRemoveEmptyLines: true,
      },
    ];

    const prompt: Prompt = {
      id: promptId,
      projectId,
      name,
      tags,
      currentVersionId: versionId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const version: Version = {
      id: versionId,
      promptId,
      structure,
      isAutoSave: false,
      createdAt: Date.now(),
    };

    await db.prompts.add(prompt);
    await db.versions.add(version);
    await db.promptUIStates.add({
      promptId,
      starredControls: {},
      starredTextBoxes: [],
      uiGlobalControlValues: {},
      uiCollapsedByElementId: {},
    });

    set(state => ({
      prompts: [prompt, ...state.prompts],
      selectedPromptId: prompt.id,
    }));

    return prompt;
  },

  updatePrompt: async (id, updates) => {
    const updated = { ...updates, updatedAt: Date.now() };
    await db.prompts.update(id, updated);
    set(state => ({
      prompts: state.prompts.map(p => (p.id === id ? { ...p, ...updated } : p)),
    }));
  },

  deletePrompt: async (id) => {
    await db.prompts.delete(id);
    await db.versions.where('promptId').equals(id).delete();
    await db.promptUIStates.delete(id);
    await get().loadWorkspaceData();
  },

  duplicatePrompt: async (promptId) => {
    const existing = await db.prompts.get(promptId);
    if (!existing) throw new Error('Prompt not found');
    const existingVer = await db.versions.get(existing.currentVersionId);
    const newPrompt = await get().createPrompt(
      existing.projectId,
      `${existing.name} (Copy)`,
      [...existing.tags],
      existingVer ? JSON.parse(JSON.stringify(existingVer.structure)) : undefined
    );
    return newPrompt;
  },
}));
