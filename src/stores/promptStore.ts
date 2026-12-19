import { create } from 'zustand';
import { db } from '@/lib/db';
import type { StructuralElement, Version, ControlPreset } from '@/types';
import { generateId } from '@/lib/utils';
import { parseControlSyntax, renderPrompt } from '@/utils/syntaxParser';
import { sanitizeElementContent } from '@/utils/textSanitizer';

let autoSaveTimer: any = null;
const MAX_HISTORY = 50;

function cloneStructure(structure: StructuralElement[]): StructuralElement[] {
  return JSON.parse(JSON.stringify(structure));
}

interface PromptStoreState {
  activePromptId: string | null;
  structure: StructuralElement[];
  controlValues: Record<string, any>;
  starredControls: Record<string, string[]>;
  starredTextBoxes: string[];
  collapsedCards: Record<string, { text: boolean; controls: boolean }>;
  temporarilyUnlinkedElements: string[];
  controlPresets: ControlPreset[];
  variables: Record<string, string>;
  versions: Version[];
  past: StructuralElement[][];
  future: StructuralElement[][];
  previewMode: 'clean' | 'raw';
  isDirty: boolean;

  // Actions
  loadPrompt: (promptId: string) => Promise<void>;
  updateStructure: (structure: StructuralElement[]) => void;
  addElement: (element?: Partial<StructuralElement>) => void;
  updateElement: (id: string, updates: Partial<StructuralElement>) => void;
  removeElement: (id: string) => void;
  toggleElement: (id: string) => void;
  reorderElements: (oldIndex: number, newIndex: number) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;

  // Version History / Snapshots
  loadVersions: (promptId?: string) => Promise<void>;
  saveSnapshot: () => Promise<Version | null>;
  restoreVersion: (versionId: string) => Promise<void>;
  deleteVersion: (versionId: string) => Promise<void>;

  // Control Values & Presets
  setControlValue: (name: string, value: any) => void;
  setControlValues: (values: Record<string, any>) => void;
  saveControlPreset: (name: string) => ControlPreset;
  loadControlPreset: (presetId: string) => void;
  deleteControlPreset: (presetId: string) => void;
  rerollRandomControls: () => Record<string, string>;

  toggleStarControl: (elementId: string, controlName: string) => void;
  toggleStarTextBox: (elementId: string) => void;
  toggleCardCollapse: (elementId: string, part: 'text' | 'controls') => void;

  linkElementToVariable: (elementId: string, variableName: string | undefined) => void;
  toggleTemporarilyUnlink: (elementId: string) => void;

  setVariable: (name: string, value: string) => Promise<void>;
  deleteVariable: (name: string) => Promise<void>;

  setPreviewMode: (mode: 'clean' | 'raw') => void;
  savePromptNow: () => Promise<void>;
  getRenderedPrompt: () => string;
  triggerAutoSave: () => void;
}

export const usePromptStore = create<PromptStoreState>((set, get) => ({
  activePromptId: null,
  structure: [],
  controlValues: {},
  starredControls: {},
  starredTextBoxes: [],
  collapsedCards: {},
  temporarilyUnlinkedElements: [],
  controlPresets: [],
  variables: {},
  versions: [],
  past: [],
  future: [],
  previewMode: 'clean',
  isDirty: false,

  loadPrompt: async (promptId: string) => {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);

    const prompt = await db.prompts.get(promptId);
    if (!prompt) return;

    const version = await db.versions.get(prompt.currentVersionId);
    const uiState = await db.promptUIStates.get(promptId);
    const allVars = await db.variables.toArray();
    const varMap: Record<string, string> = {};
    allVars.forEach(v => { varMap[v.name] = v.value; });

    const structure = version?.structure || [];
    const controlValues = uiState?.uiGlobalControlValues || {};
    const starredControls = uiState?.starredControls || {};
    const starredTextBoxes = uiState?.starredTextBoxes || [];
    const collapsedCards = uiState?.uiCollapsedByElementId || {};
    const controlPresets = uiState?.controlPresets || [];

    const versions = await db.versions
      .where('promptId')
      .equals(promptId)
      .reverse()
      .sortBy('createdAt');

    set({
      activePromptId: promptId,
      structure,
      controlValues,
      starredControls,
      starredTextBoxes,
      collapsedCards,
      temporarilyUnlinkedElements: uiState?.temporarilyUnlinkedElements || [],
      controlPresets,
      variables: varMap,
      versions,
      past: [],
      future: [],
      isDirty: false,
    });
  },

  updateStructure: (structure) => {
    const prev = cloneStructure(get().structure);
    set(state => ({
      structure,
      past: [...state.past, prev].slice(-MAX_HISTORY),
      future: [],
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  addElement: (custom) => {
    const prev = cloneStructure(get().structure);
    const newElem: StructuralElement = {
      id: generateId('elem'),
      name: custom?.name || 'New Element',
      enabled: custom?.enabled ?? true,
      content: custom?.content || '{{text:Detail:Enter text here...}}',
      autoRemoveEmptyLines: custom?.autoRemoveEmptyLines ?? true,
      linkedVariable: custom?.linkedVariable,
    };
    set(state => ({
      structure: [...state.structure, newElem],
      past: [...state.past, prev].slice(-MAX_HISTORY),
      future: [],
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  updateElement: (id, updates) => {
    const prev = cloneStructure(get().structure);
    set(state => ({
      structure: state.structure.map(e => (e.id === id ? { ...e, ...updates } : e)),
      past: [...state.past, prev].slice(-MAX_HISTORY),
      future: [],
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  removeElement: (id) => {
    const prev = cloneStructure(get().structure);
    set(state => ({
      structure: state.structure.filter(e => e.id !== id),
      past: [...state.past, prev].slice(-MAX_HISTORY),
      future: [],
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  toggleElement: (id) => {
    const prev = cloneStructure(get().structure);
    set(state => ({
      structure: state.structure.map(e => (e.id === id ? { ...e, enabled: !e.enabled } : e)),
      past: [...state.past, prev].slice(-MAX_HISTORY),
      future: [],
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  reorderElements: (oldIndex, newIndex) => {
    const prev = cloneStructure(get().structure);
    const items = [...get().structure];
    const [moved] = items.splice(oldIndex, 1);
    items.splice(newIndex, 0, moved);
    set(state => ({
      structure: items,
      past: [...state.past, prev].slice(-MAX_HISTORY),
      future: [],
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  undo: () => {
    const { past, structure, future } = get();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    set({
      structure: previous,
      past: past.slice(0, -1),
      future: [cloneStructure(structure), ...future].slice(0, MAX_HISTORY),
      isDirty: true,
    });
    get().triggerAutoSave();
  },

  redo: () => {
    const { past, structure, future } = get();
    if (future.length === 0) return;
    const next = future[0];
    set({
      structure: next,
      past: [...past, cloneStructure(structure)].slice(-MAX_HISTORY),
      future: future.slice(1),
      isDirty: true,
    });
    get().triggerAutoSave();
  },

  loadVersions: async (promptId) => {
    const targetId = promptId || get().activePromptId;
    if (!targetId) return;
    const versions = await db.versions
      .where('promptId')
      .equals(targetId)
      .reverse()
      .sortBy('createdAt');
    set({ versions });
  },

  saveSnapshot: async () => {
    const { activePromptId, structure } = get();
    if (!activePromptId) return null;

    const snapshot: Version = {
      id: generateId('ver'),
      promptId: activePromptId,
      structure: cloneStructure(structure),
      isAutoSave: false,
      createdAt: Date.now(),
    };

    await db.versions.add(snapshot);
    await get().loadVersions(activePromptId);
    return snapshot;
  },

  restoreVersion: async (versionId) => {
    const version = await db.versions.get(versionId);
    if (!version) return;
    const prev = cloneStructure(get().structure);
    set(state => ({
      structure: cloneStructure(version.structure),
      past: [...state.past, prev].slice(-MAX_HISTORY),
      future: [],
      isDirty: true,
    }));
    await get().savePromptNow();
  },

  deleteVersion: async (versionId) => {
    const { activePromptId } = get();
    if (!activePromptId) return;
    const prompt = await db.prompts.get(activePromptId);
    if (prompt?.currentVersionId === versionId) return;
    await db.versions.delete(versionId);
    await get().loadVersions(activePromptId);
  },

  setControlValue: (name, value) => {
    set(state => ({
      controlValues: { ...state.controlValues, [name]: value },
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  setControlValues: (values) => {
    set(state => ({
      controlValues: { ...state.controlValues, ...values },
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  saveControlPreset: (name) => {
    const preset: ControlPreset = {
      id: generateId('preset'),
      name: name.trim() || 'Untitled Preset',
      controlValues: JSON.parse(JSON.stringify(get().controlValues)),
      createdAt: Date.now(),
    };
    set(state => ({
      controlPresets: [...state.controlPresets, preset],
      isDirty: true,
    }));
    get().triggerAutoSave();
    return preset;
  },

  loadControlPreset: (presetId) => {
    const preset = get().controlPresets.find(p => p.id === presetId);
    if (!preset) return;
    set(state => ({
      controlValues: {
        ...state.controlValues,
        ...JSON.parse(JSON.stringify(preset.controlValues)),
      },
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  deleteControlPreset: (presetId) => {
    set(state => ({
      controlPresets: state.controlPresets.filter(p => p.id !== presetId),
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  rerollRandomControls: () => {
    const { structure, variables, temporarilyUnlinkedElements } = get();
    const rolled: Record<string, string> = {};

    for (const elem of structure) {
      if (!elem.enabled) continue;
      let content = elem.content;
      if (elem.linkedVariable && !temporarilyUnlinkedElements.includes(elem.id)) {
        content = variables[elem.linkedVariable] ?? content;
      }
      const controls = parseControlSyntax(content);
      for (const ctrl of controls) {
        if (ctrl.element.type === 'random' && ctrl.element.options && ctrl.element.options.length > 0) {
          const opts = ctrl.element.options;
          const pick = opts[Math.floor(Math.random() * opts.length)];
          rolled[ctrl.element.name] = pick;
        }
      }
    }

    if (Object.keys(rolled).length > 0) {
      set(state => ({
        controlValues: { ...state.controlValues, ...rolled },
        isDirty: true,
      }));
      get().triggerAutoSave();
    }

    return rolled;
  },

  toggleStarControl: (elementId, controlName) => {
    set(state => {
      const existing = state.starredControls[elementId] || [];
      const updated = existing.includes(controlName)
        ? existing.filter(n => n !== controlName)
        : [...existing, controlName];
      return {
        starredControls: { ...state.starredControls, [elementId]: updated },
        isDirty: true,
      };
    });
    get().triggerAutoSave();
  },

  toggleStarTextBox: (elementId) => {
    set(state => {
      const existing = state.starredTextBoxes;
      const updated = existing.includes(elementId)
        ? existing.filter(id => id !== elementId)
        : [...existing, elementId];
      return {
        starredTextBoxes: updated,
        isDirty: true,
      };
    });
    get().triggerAutoSave();
  },

  toggleCardCollapse: (elementId, part) => {
    set(state => {
      const curr = state.collapsedCards[elementId] || { text: false, controls: false };
      return {
        collapsedCards: {
          ...state.collapsedCards,
          [elementId]: {
            ...curr,
            [part]: !curr[part],
          },
        },
      };
    });
    get().triggerAutoSave();
  },

  linkElementToVariable: (elementId, variableName) => {
    const prev = cloneStructure(get().structure);
    set(state => ({
      structure: state.structure.map(e => (e.id === elementId ? { ...e, linkedVariable: variableName } : e)),
      past: [...state.past, prev].slice(-MAX_HISTORY),
      future: [],
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  toggleTemporarilyUnlink: (elementId) => {
    set(state => {
      const list = state.temporarilyUnlinkedElements;
      const updated = list.includes(elementId)
        ? list.filter(id => id !== elementId)
        : [...list, elementId];
      return { temporarilyUnlinkedElements: updated };
    });
  },

  setVariable: async (name, value) => {
    await db.variables.put({ name, value, updatedAt: Date.now() });
    set(state => ({
      variables: { ...state.variables, [name]: value },
    }));
  },

  deleteVariable: async (name) => {
    await db.variables.delete(name);
    set(state => {
      const copy = { ...state.variables };
      delete copy[name];
      return { variables: copy };
    });
  },

  setPreviewMode: (previewMode) => set({ previewMode }),

  savePromptNow: async () => {
    const {
      activePromptId,
      structure,
      controlValues,
      starredControls,
      starredTextBoxes,
      collapsedCards,
      temporarilyUnlinkedElements,
      controlPresets,
    } = get();
    if (!activePromptId) return;

    const prompt = await db.prompts.get(activePromptId);
    if (!prompt) return;

    await db.versions.update(prompt.currentVersionId, {
      structure,
      isAutoSave: false,
    });

    await db.promptUIStates.put({
      promptId: activePromptId,
      starredControls,
      starredTextBoxes,
      uiGlobalControlValues: controlValues,
      uiCollapsedByElementId: collapsedCards,
      temporarilyUnlinkedElements,
      controlPresets,
    });

    await db.prompts.update(activePromptId, { updatedAt: Date.now() });

    set({ isDirty: false });
  },

  getRenderedPrompt: () => {
    const { structure, controlValues, variables, previewMode, temporarilyUnlinkedElements } = get();

    const chunks = structure
      .filter(elem => elem.enabled)
      .map(elem => {
        let content = elem.content;
        if (elem.linkedVariable && !temporarilyUnlinkedElements.includes(elem.id)) {
          content = variables[elem.linkedVariable] ?? content;
        }

        if (previewMode === 'raw') {
          return content;
        }

        const controls = parseControlSyntax(content);
        const rendered = renderPrompt(content, controls, controlValues, variables);
        return elem.autoRemoveEmptyLines ? sanitizeElementContent(rendered) : rendered;
      })
      .filter(c => c.trim().length > 0);

    return chunks.join('\n\n');
  },

  triggerAutoSave: () => {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      get().savePromptNow();
    }, 1500);
  },
}));
