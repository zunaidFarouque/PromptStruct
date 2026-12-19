import { create } from 'zustand';
import { db } from '@/lib/db';
import type { StructuralElement, Version, PromptUIState } from '@/types';
import { generateId } from '@/lib/utils';
import { parseControlSyntax, renderPrompt } from '@/utils/syntaxParser';
import { sanitizeElementContent } from '@/utils/textSanitizer';

let autoSaveTimer: any = null;

interface PromptStoreState {
  activePromptId: string | null;
  structure: StructuralElement[];
  controlValues: Record<string, any>;
  starredControls: Record<string, string[]>;
  starredTextBoxes: string[];
  collapsedCards: Record<string, { text: boolean; controls: boolean }>;
  temporarilyUnlinkedElements: string[];
  variables: Record<string, string>;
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

  setControlValue: (name: string, value: any) => void;
  setControlValues: (values: Record<string, any>) => void;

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
}

export const usePromptStore = create<PromptStoreState>((set, get) => ({
  activePromptId: null,
  structure: [],
  controlValues: {},
  starredControls: {},
  starredTextBoxes: [],
  collapsedCards: {},
  temporarilyUnlinkedElements: [],
  variables: {},
  previewMode: 'clean',
  isDirty: false,

  loadPrompt: async (promptId: string) => {
    // Clear any pending autosave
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

    set({
      activePromptId: promptId,
      structure,
      controlValues,
      starredControls,
      starredTextBoxes,
      collapsedCards,
      temporarilyUnlinkedElements: uiState?.temporarilyUnlinkedElements || [],
      variables: varMap,
      isDirty: false,
    });
  },

  updateStructure: (structure) => {
    set({ structure, isDirty: true });
    get().triggerAutoSave();
  },

  addElement: (custom) => {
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
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  updateElement: (id, updates) => {
    set(state => ({
      structure: state.structure.map(e => (e.id === id ? { ...e, ...updates } : e)),
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  removeElement: (id) => {
    set(state => ({
      structure: state.structure.filter(e => e.id !== id),
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  toggleElement: (id) => {
    set(state => ({
      structure: state.structure.map(e => (e.id === id ? { ...e, enabled: !e.enabled } : e)),
      isDirty: true,
    }));
    get().triggerAutoSave();
  },

  reorderElements: (oldIndex, newIndex) => {
    const items = [...get().structure];
    const [moved] = items.splice(oldIndex, 1);
    items.splice(newIndex, 0, moved);
    set({ structure: items, isDirty: true });
    get().triggerAutoSave();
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
    set(state => ({
      structure: state.structure.map(e => (e.id === elementId ? { ...e, linkedVariable: variableName } : e)),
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
    const { activePromptId, structure, controlValues, starredControls, starredTextBoxes, collapsedCards, temporarilyUnlinkedElements } = get();
    if (!activePromptId) return;

    const prompt = await db.prompts.get(activePromptId);
    if (!prompt) return;

    // Update active version
    await db.versions.update(prompt.currentVersionId, {
      structure,
      isAutoSave: false,
    });

    // Update prompt UI state
    await db.promptUIStates.put({
      promptId: activePromptId,
      starredControls,
      starredTextBoxes,
      uiGlobalControlValues: controlValues,
      uiCollapsedByElementId: collapsedCards,
      temporarilyUnlinkedElements,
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

  // Helper debounced autosave trigger
  triggerAutoSave: () => {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      get().savePromptNow();
    }, 1500);
  },
}));
