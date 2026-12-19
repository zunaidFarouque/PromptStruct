import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type PrimaryView = 'browser' | 'studio' | 'gallery';
export type MobileBrowserStage = 'projects' | 'prompts' | 'quick-use';

interface UIStoreState {
  primaryView: PrimaryView;
  mobileBrowserStage: MobileBrowserStage;

  // Panel visibility inside views (persisted)
  showProjectsPanel: boolean;
  showPromptsPanel: boolean;
  showDirectUseMiniEditor: boolean;
  showDirectUsePreview: boolean;
  showStudioPreview: boolean;
  showMiniGallery: boolean;
  showGalleryFilters: boolean;
  selectedGenerator: string;

  // Modals
  isCommandPaletteOpen: boolean;
  isImportExportModalOpen: boolean;
  isVariableModalOpen: boolean;
  isVersionHistoryOpen: boolean;

  // Actions
  setPrimaryView: (view: PrimaryView) => void;
  setMobileBrowserStage: (stage: MobileBrowserStage) => void;

  toggleProjectsPanel: () => void;
  togglePromptsPanel: () => void;
  toggleDirectUseMiniEditor: () => void;
  toggleDirectUsePreview: () => void;
  toggleStudioPreview: () => void;
  toggleMiniGallery: () => void;
  toggleGalleryFilters: () => void;

  setShowProjectsPanel: (show: boolean) => void;
  setShowPromptsPanel: (show: boolean) => void;
  setShowDirectUseMiniEditor: (show: boolean) => void;
  setShowDirectUsePreview: (show: boolean) => void;
  setShowStudioPreview: (show: boolean) => void;
  setShowMiniGallery: (show: boolean) => void;
  setShowGalleryFilters: (show: boolean) => void;
  setSelectedGenerator: (generator: string) => void;

  setIsCommandPaletteOpen: (open: boolean) => void;
  setIsImportExportModalOpen: (open: boolean) => void;
  setIsVariableModalOpen: (open: boolean) => void;
  setIsVersionHistoryOpen: (open: boolean) => void;
}

export const useUIStore = create<UIStoreState>()(
  persist(
    (set) => ({
      primaryView: 'browser',
      mobileBrowserStage: 'projects',

      showProjectsPanel: true,
      showPromptsPanel: true,
      showDirectUseMiniEditor: true,
      showDirectUsePreview: true,
      showStudioPreview: true,
      showMiniGallery: true,
      showGalleryFilters: true,
      selectedGenerator: 'Gemini',

      isCommandPaletteOpen: false,
      isImportExportModalOpen: false,
      isVariableModalOpen: false,
      isVersionHistoryOpen: false,

      setPrimaryView: (primaryView) => set({ primaryView }),
      setMobileBrowserStage: (mobileBrowserStage) => set({ mobileBrowserStage }),

      toggleProjectsPanel: () => set(state => ({ showProjectsPanel: !state.showProjectsPanel })),
      togglePromptsPanel: () => set(state => ({ showPromptsPanel: !state.showPromptsPanel })),
      toggleDirectUseMiniEditor: () => set(state => ({ showDirectUseMiniEditor: !state.showDirectUseMiniEditor })),
      toggleDirectUsePreview: () => set(state => ({ showDirectUsePreview: !state.showDirectUsePreview })),
      toggleStudioPreview: () => set(state => ({ showStudioPreview: !state.showStudioPreview })),
      toggleMiniGallery: () => set(state => ({ showMiniGallery: !state.showMiniGallery })),
      toggleGalleryFilters: () => set(state => ({ showGalleryFilters: !state.showGalleryFilters })),

      setShowProjectsPanel: (showProjectsPanel) => set({ showProjectsPanel }),
      setShowPromptsPanel: (showPromptsPanel) => set({ showPromptsPanel }),
      setShowDirectUseMiniEditor: (showDirectUseMiniEditor) => set({ showDirectUseMiniEditor }),
      setShowDirectUsePreview: (showDirectUsePreview) => set({ showDirectUsePreview }),
      setShowStudioPreview: (showStudioPreview) => set({ showStudioPreview }),
      setShowMiniGallery: (showMiniGallery) => set({ showMiniGallery }),
      setShowGalleryFilters: (showGalleryFilters) => set({ showGalleryFilters }),
      setSelectedGenerator: (selectedGenerator) => set({ selectedGenerator }),

      setIsCommandPaletteOpen: (isCommandPaletteOpen) => set({ isCommandPaletteOpen }),
      setIsImportExportModalOpen: (isImportExportModalOpen) => set({ isImportExportModalOpen }),
      setIsVariableModalOpen: (isVariableModalOpen) => set({ isVariableModalOpen }),
      setIsVersionHistoryOpen: (isVersionHistoryOpen) => set({ isVersionHistoryOpen }),
    }),
    {
      name: 'promptstruct-ui-panels-v2',
      partialize: (state) => ({
        primaryView: state.primaryView,
        showProjectsPanel: state.showProjectsPanel,
        showPromptsPanel: state.showPromptsPanel,
        showDirectUseMiniEditor: state.showDirectUseMiniEditor,
        showDirectUsePreview: state.showDirectUsePreview,
        showStudioPreview: state.showStudioPreview,
        showMiniGallery: state.showMiniGallery,
        showGalleryFilters: state.showGalleryFilters,
        selectedGenerator: state.selectedGenerator,
      }),
    }
  )
);
