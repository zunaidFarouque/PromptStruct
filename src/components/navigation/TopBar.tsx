import React, { useState, useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { usePromptStore } from '@/stores/promptStore';
import { useGalleryStore } from '@/stores/galleryStore';
import { subscribeInstallPrompt, promptPWAInstall } from '@/pwa';
import { Button } from '@/components/ui/button';
import {
  FolderOpen,
  Layers,
  SlidersHorizontal,
  Eye,
  Image as ImageIcon,
  Filter,
  Copy,
  Upload,
  Command,
  Download,
  Edit3,
  DownloadCloud,
  Hash,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';

export function TopBar() {
  const {
    primaryView,
    setPrimaryView,
    showProjectsPanel,
    toggleProjectsPanel,
    showPromptsPanel,
    togglePromptsPanel,
    showDirectUseMiniEditor,
    toggleDirectUseMiniEditor,
    showDirectUsePreview,
    toggleDirectUsePreview,
    showStudioPreview,
    toggleStudioPreview,
    showMiniGallery,
    toggleMiniGallery,
    showGalleryFilters,
    toggleGalleryFilters,
    selectedGenerator,
    setIsCommandPaletteOpen,
    setIsImportExportModalOpen,
    setIsVariableModalOpen,
  } = useUIStore();

  const { getRenderedPrompt } = usePromptStore();
  const { recordRun, attachAsset } = useGalleryStore();
  const [canInstall, setCanInstall] = useState(false);

  useEffect(() => {
    return subscribeInstallPrompt(installable => {
      setCanInstall(installable);
    });
  }, []);

  const handleInstallClick = async () => {
    const installed = await promptPWAInstall();
    if (installed) {
      toast.success('PromptStruct V2 installed successfully!');
    }
  };

  const handleQuickCopy = async () => {
    const rendered = getRenderedPrompt();
    if (!rendered) return;
    try {
      await navigator.clipboard.writeText(rendered);
      confetti({ particleCount: 20, spread: 35 });
      await recordRun(selectedGenerator);
      toast.success(`Prompt copied & queued (${selectedGenerator})`);
    } catch {
      toast.error('Failed to copy');
    }
  };

  const handleGlobalPasteUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await attachAsset(file);
      toast.success('Image attached to prompt results');
    } catch (err: any) {
      toast.error(`Error: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <header className="h-12 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md px-3.5 flex items-center justify-between shrink-0 z-30 select-none gap-2">
      {/* Brand & Left Controls */}
      <div className="md:flex-1 flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-zinc-100 text-zinc-950 flex items-center justify-center font-bold text-xs shadow-xs">
            PS
          </div>
          <span className="font-bold text-xs tracking-tight text-zinc-100">
            PromptStruct <span className="text-[10px] text-zinc-400 font-mono px-1 rounded bg-zinc-900 border border-zinc-800">V2</span>
          </span>
        </div>

        {/* ======================================================== */}
        {/* CONTEXTUAL PANEL SHOW/HIDE TOGGLES                      */}
        {/* ======================================================== */}
        <div className="hidden md:flex items-center gap-1 pl-2 border-l border-zinc-800">
          {primaryView === 'browser' && (
            <>
              {/* Toggle Projects */}
              <button
                type="button"
                onClick={toggleProjectsPanel}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showProjectsPanel
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 shadow-xs'
                    : 'bg-transparent border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
                title={showProjectsPanel ? 'Hide Projects Sidebar' : 'Show Projects Sidebar'}
              >
                <FolderOpen className="w-3.5 h-3.5" />
              </button>

              {/* Toggle Prompts */}
              <button
                type="button"
                onClick={togglePromptsPanel}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showPromptsPanel
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 shadow-xs'
                    : 'bg-transparent border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
                title={showPromptsPanel ? 'Hide Prompts List' : 'Show Prompts List'}
              >
                <Layers className="w-3.5 h-3.5" />
              </button>

              {/* Toggle Mini Editor */}
              <button
                type="button"
                onClick={toggleDirectUseMiniEditor}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showDirectUseMiniEditor
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 shadow-xs'
                    : 'bg-transparent border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
                title={showDirectUseMiniEditor ? 'Hide Quick-Use Variables' : 'Show Quick-Use Variables'}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>

              {/* Toggle Preview */}
              <button
                type="button"
                onClick={toggleDirectUsePreview}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showDirectUsePreview
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 shadow-xs'
                    : 'bg-transparent border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
                title={showDirectUsePreview ? 'Hide Output Preview' : 'Show Output Preview'}
              >
                <Eye className="w-3.5 h-3.5" />
              </button>

              {/* Toggle Mini Gallery */}
              <button
                type="button"
                onClick={toggleMiniGallery}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showMiniGallery
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 shadow-xs'
                    : 'bg-transparent border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
                title={showMiniGallery ? 'Hide Results Mini-Gallery' : 'Show Results Mini-Gallery'}
              >
                <ImageIcon className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {primaryView === 'studio' && (
            <>
              {/* Toggle Studio Preview */}
              <button
                type="button"
                onClick={toggleStudioPreview}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showStudioPreview
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 shadow-xs'
                    : 'bg-transparent border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
                title={showStudioPreview ? 'Hide Output Preview' : 'Show Output Preview'}
              >
                <Eye className="w-3.5 h-3.5" />
              </button>

              {/* Toggle Mini Gallery in Studio */}
              <button
                type="button"
                onClick={toggleMiniGallery}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showMiniGallery
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 shadow-xs'
                    : 'bg-transparent border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
                title={showMiniGallery ? 'Hide Results Mini-Gallery' : 'Show Results Mini-Gallery'}
              >
                <ImageIcon className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {primaryView === 'gallery' && (
            <>
              {/* Toggle Gallery Filters */}
              <button
                type="button"
                onClick={toggleGalleryFilters}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showGalleryFilters
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 shadow-xs'
                    : 'bg-transparent border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
                title={showGalleryFilters ? 'Hide Gallery Filter Bar' : 'Show Gallery Filter Bar'}
              >
                <Filter className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main View Switcher (Desktop only — MobileTabBar handles primary nav on < md) */}
      <div className="hidden md:flex items-center rounded-lg bg-zinc-900 p-0.5 border border-zinc-800 text-xs">
        <button
          type="button"
          onClick={() => setPrimaryView('browser')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-colors cursor-pointer font-medium ${
            primaryView === 'browser'
              ? 'bg-zinc-100 text-zinc-950 shadow-xs'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
          title="Browse projects and quickly tweak starred prompt variables"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Quick-Use & Browser</span>
          <span className="sm:hidden">Browser</span>
        </button>

        <button
          type="button"
          onClick={() => setPrimaryView('studio')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-colors cursor-pointer font-medium ${
            primaryView === 'studio'
              ? 'bg-zinc-100 text-zinc-950 shadow-xs'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
          title="Full drag-and-drop structural elements editor"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Full Studio</span>
          <span className="sm:hidden">Studio</span>
        </button>

        <button
          type="button"
          onClick={() => setPrimaryView('gallery')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-colors cursor-pointer font-medium ${
            primaryView === 'gallery'
              ? 'bg-zinc-100 text-zinc-950 shadow-xs'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
          title="Visual gallery of all generated image runs"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Gallery</span>
        </button>
      </div>

      {/* Right Tools */}
      <div className="md:flex-1 flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
        {/* PWA Install Button (renders when browser supports installation) */}
        {canInstall && (
          <Button
            size="sm"
            variant="secondary"
            onClick={handleInstallClick}
            className="h-7 text-xs px-2.5 bg-zinc-900 border border-zinc-700 text-zinc-100 hover:bg-zinc-800 animate-in fade-in cursor-pointer"
            title="Install PromptStruct V2 as standalone desktop/mobile app"
          >
            <DownloadCloud className="w-3.5 h-3.5 mr-1 text-amber-400" />
            <span className="hidden lg:inline">Install App</span>
          </Button>
        )}

        {/* Quick Copy Button */}
        <Button
          size="sm"
          variant="primary"
          onClick={handleQuickCopy}
          className="h-7 text-xs px-2.5 hidden sm:flex"
        >
          <Copy className="w-3.5 h-3.5 mr-1" />
          Copy
        </Button>

        {/* Attach File Button */}
        <label className="cursor-pointer hidden sm:block">
          <input
            type="file"
            accept="image/*,.jxl"
            onChange={handleGlobalPasteUpload}
            className="hidden"
          />
          <Button
            size="sm"
            variant="secondary"
            type="button"
            className="h-7 text-xs px-2.5 pointer-events-none"
            title="Attach image result"
          >
            <Upload className="w-3.5 h-3.5 mr-1 text-zinc-400" />
            Attach
          </Button>
        </label>

        {/* Variables Manager Trigger */}
        <button
          type="button"
          onClick={() => setIsVariableModalOpen(true)}
          className="p-2 md:p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 cursor-pointer"
          title="Global Variables Manager (#snippets)"
          aria-label="Global Variables Manager"
        >
          <Hash className="w-4 h-4" />
        </button>

        {/* Import / Export Modal Trigger */}
        <button
          type="button"
          onClick={() => setIsImportExportModalOpen(true)}
          className="p-2 md:p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 cursor-pointer"
          title="Backup & Portability (JSON)"
          aria-label="Backup and Export"
        >
          <Download className="w-4 h-4" />
        </button>

        {/* Command Palette Trigger */}
        <button
          type="button"
          onClick={() => setIsCommandPaletteOpen(true)}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 cursor-pointer hidden md:flex items-center gap-1"
          title="Command Palette (Ctrl + K)"
        >
          <Command className="w-3.5 h-3.5" />
          <span className="text-[10px] font-mono opacity-60">⌘K</span>
        </button>
      </div>
    </header>
  );
}
