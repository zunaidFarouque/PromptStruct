import React, { useEffect, useState } from 'react';
import { initializeDatabase } from '@/lib/db';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { usePromptStore } from '@/stores/promptStore';
import { useGalleryStore } from '@/stores/galleryStore';
import { useUIStore } from '@/stores/uiStore';

import { TopBar } from '@/components/navigation/TopBar';
import { MobileTabBar } from '@/components/navigation/MobileTabBar';
import { BrowserQuickUseView } from '@/components/browser/BrowserQuickUseView';
import { PromptStudio } from '@/components/editor/PromptStudio';
import { GalleryView } from '@/components/gallery/GalleryView';
import { AssetInspectorModal } from '@/components/gallery/AssetInspectorModal';
import { ImportExportModal } from '@/components/modals/ImportExportModal';
import { CommandPalette } from '@/components/modals/CommandPalette';
import { VariablesEditorModal } from '@/components/modals/VariablesEditorModal';
import { VersionHistoryModal } from '@/components/modals/VersionHistoryModal';

import { Toaster, toast } from 'sonner';

export default function App() {
  const [isReady, setIsReady] = useState(false);

  const { loadWorkspaceData, selectedPromptId } = useWorkspaceStore();
  const { loadPrompt } = usePromptStore();
  const { loadGalleryData, attachAsset } = useGalleryStore();
  const { primaryView } = useUIStore();

  useEffect(() => {
    async function init() {
      try {
        await initializeDatabase();
        await loadWorkspaceData();
        await loadGalleryData();

        const currentPromptId = useWorkspaceStore.getState().selectedPromptId;
        if (currentPromptId) {
          await loadPrompt(currentPromptId);
        }
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        setIsReady(true);
      }
    }
    init();
  }, [loadWorkspaceData, loadGalleryData, loadPrompt]);

  // Global Clipboard Image Paste Listener (Ctrl+V)
  useEffect(() => {
    const handleGlobalPaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.indexOf('image') !== -1) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            try {
              await attachAsset(blob);
              toast.success('Pasted image attached to prompt results & saved to Gallery!');
            } catch (err: any) {
              toast.error(`Paste error: ${err.message}`);
            }
          }
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [attachAsset]);

  if (!isReady) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-zinc-950 text-zinc-500 gap-3">
        <div className="w-7 h-7 rounded-full border-2 border-zinc-400 border-t-transparent animate-spin" />
        <span className="text-xs font-mono">Initializing PromptStruct V2...</span>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden font-sans">
      {/* Top Application Bar */}
      <TopBar />

      {/* Main Workspace Body */}
      <main className="flex-1 flex overflow-hidden relative">
        {primaryView === 'browser' && <BrowserQuickUseView />}
        {primaryView === 'studio' && <PromptStudio />}
        {primaryView === 'gallery' && <GalleryView />}
      </main>

      {/* Mobile Bottom Tab Navigation */}
      <MobileTabBar />

      {/* Global Modals & Notifications */}
      <AssetInspectorModal />
      <ImportExportModal />
      <CommandPalette />
      <VariablesEditorModal />
      <VersionHistoryModal />
      <Toaster
        position="bottom-right"
        mobileOffset={{ bottom: 72, left: 12, right: 12 }}
        richColors
        theme="dark"
      />
    </div>
  );
}
