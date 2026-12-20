import React, { useState, useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { usePromptStore } from '@/stores/promptStore';
import { useGalleryStore } from '@/stores/galleryStore';
import { db } from '@/lib/db';
import {
  buildWorkspaceExport,
  detectImportConflicts,
  importBundleWithStrategy,
} from '@/utils/backupUtils';
import { isFolderSyncSupported, saveWorkspaceToFolder } from '@/utils/folderSync';
import type { ImportConflict, ImportConflictStrategy } from '@/types';
import { Button } from '@/components/ui/button';
import {
  Download,
  X,
  FileJson,
  FolderArchive,
  Layers,
  Sparkles,
  FolderSync,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';

export function ImportExportModal() {
  const { isImportExportModalOpen, setIsImportExportModalOpen } = useUIStore();
  const { selectedProjectId, loadWorkspaceData } = useWorkspaceStore();
  const { activePromptId } = usePromptStore();
  const { loadGalleryData } = useGalleryStore();

  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [includeAssets, setIncludeAssets] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [pendingImportData, setPendingImportData] = useState<any | null>(null);
  const [conflicts, setConflicts] = useState<ImportConflict[]>([]);
  const [conflictStrategy, setConflictStrategy] = useState<ImportConflictStrategy>('overwrite');

  const folderSyncAvailable = isFolderSyncSupported();

  useEffect(() => {
    if (!isImportExportModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsImportExportModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isImportExportModalOpen, setIsImportExportModalOpen]);

  if (!isImportExportModalOpen) return null;

  const downloadJSON = (data: any, filename: string) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportWorkspace = async () => {
    try {
      const payload = await buildWorkspaceExport({ includeAssets });
      downloadJSON(payload, `PromptStruct_Workspace_${Date.now()}.json`);
      toast.success(includeAssets ? 'Full workspace & images exported' : 'Workspace exported');
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
    }
  };

  const handleSaveToFolder = async () => {
    try {
      const payload = await buildWorkspaceExport({ includeAssets });
      const { filename, folderName } = await saveWorkspaceToFolder(payload);
      toast.success(`Saved ${filename} to "${folderName}"`);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        toast.error(err.message || 'Folder save failed');
      }
    }
  };

  const handleExportProject = async () => {
    if (!selectedProjectId) return;
    try {
      const project = await db.projects.get(selectedProjectId);
      if (!project) return;
      const projectPrompts = await db.prompts.where('projectId').equals(selectedProjectId).toArray();
      const promptIds = projectPrompts.map(p => p.id);
      const versions = await db.versions.where('promptId').anyOf(promptIds).toArray();
      const runs = await db.runs.where('projectId').equals(selectedProjectId).toArray();
      const allUIStates = await db.promptUIStates.toArray();
      const promptUIStates = allUIStates.filter(s => promptIds.includes(s.promptId));

      const payload = {
        version: '2.0',
        project,
        prompts: projectPrompts,
        versions,
        runs,
        promptUIStates,
        exportedAt: new Date().toISOString(),
      };

      downloadJSON(payload, `Project_${project.name.replace(/\s+/g, '_')}.json`);
      toast.success(`Project "${project.name}" exported`);
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
    }
  };

  const handleExportPrompt = async () => {
    if (!activePromptId) return;
    try {
      const prompt = await db.prompts.get(activePromptId);
      if (!prompt) return;
      const versions = await db.versions.where('promptId').equals(activePromptId).toArray();
      const runs = await db.runs.where('promptId').equals(activePromptId).toArray();
      const uiState = await db.promptUIStates.get(activePromptId);

      const payload = {
        version: '2.0',
        prompt,
        versions,
        runs,
        promptUIStates: uiState ? [uiState] : [],
        exportedAt: new Date().toISOString(),
      };

      downloadJSON(payload, `Prompt_${prompt.name.replace(/\s+/g, '_')}.json`);
      toast.success(`Prompt "${prompt.name}" exported`);
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
    }
  };

  const executeImport = async (data: any, strategy: ImportConflictStrategy) => {
    try {
      setImportStatus('Importing...');
      const summary = await importBundleWithStrategy(data, strategy);
      await loadWorkspaceData();
      await loadGalleryData();
      setPendingImportData(null);
      setConflicts([]);
      setImportStatus(
        `Imported ${summary.projectsImported} project(s), ${summary.promptsImported} prompt(s)` +
          (summary.assetsImported ? `, ${summary.assetsImported} image(s)` : '') +
          (summary.skipped ? `, skipped ${summary.skipped}` : '')
      );
      toast.success('Data imported');
      setTimeout(() => {
        setIsImportExportModalOpen(false);
      }, 900);
    } catch (err: any) {
      setImportStatus(`Import error: ${err.message}`);
      toast.error(`Import failed: ${err.message}`);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImportStatus('Reading file...');
      const text = await file.text();
      const data = JSON.parse(text);

      const foundConflicts = await detectImportConflicts(data);
      if (foundConflicts.length > 0) {
        setPendingImportData(data);
        setConflicts(foundConflicts);
        setImportStatus(null);
      } else {
        await executeImport(data, 'overwrite');
      }
    } catch (err: any) {
      setImportStatus(`Import error: ${err.message}`);
      toast.error(`Import failed: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      data-testid="import-export-backdrop"
      onClick={() => setIsImportExportModalOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Workspace Data and Backup"
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <FolderArchive className="w-4 h-4 text-zinc-300" />
            <h3 className="text-sm font-bold text-zinc-100">Workspace Data & Backup</h3>
          </div>
          <button
            type="button"
            onClick={() => setIsImportExportModalOpen(false)}
            aria-label="Close Backup Modal"
            className="p-2 md:p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 rounded-lg bg-zinc-950 p-1 border border-zinc-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
              activeTab === 'export' ? 'bg-zinc-100 text-zinc-950 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Export Data
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
              activeTab === 'import' ? 'bg-zinc-100 text-zinc-950 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Import JSON
          </button>
        </div>

        {/* Export Options */}
        {activeTab === 'export' ? (
          <div className="space-y-3">
            <p className="text-xs text-zinc-400">
              Download portable JSON bundles including starred controls, presets, and run history.
            </p>

            {/* Optional Images Toggle */}
            <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-950/70 border border-zinc-800 cursor-pointer text-xs">
              <span className="text-zinc-300">Include Gallery images (base64, larger file)</span>
              <input
                type="checkbox"
                checked={includeAssets}
                onChange={e => setIncludeAssets(e.target.checked)}
                className="accent-zinc-100"
              />
            </label>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleExportWorkspace}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-600 transition-colors text-left cursor-pointer group"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-200 group-hover:text-white">
                    Full Workspace Export
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Folders, projects, prompts, UI states, presets, and run history
                  </div>
                </div>
                <Download className="w-4 h-4 text-zinc-400" />
              </button>

              <button
                type="button"
                onClick={handleSaveToFolder}
                disabled={!folderSyncAvailable}
                title={
                  folderSyncAvailable
                    ? 'Write backup JSON directly into a local folder'
                    : 'Not supported in this browser (requires File System Access API)'
                }
                className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-600 transition-colors text-left cursor-pointer group disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-200 group-hover:text-white">
                    Save Backup to Local Folder
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {folderSyncAvailable
                      ? 'Sync JSON directly to a folder on disk (no cloud needed)'
                      : 'Unavailable in this browser — use JSON download instead'}
                  </div>
                </div>
                <FolderSync className="w-4 h-4 text-zinc-400" />
              </button>

              <button
                type="button"
                onClick={handleExportProject}
                disabled={!selectedProjectId}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-600 transition-colors text-left cursor-pointer group disabled:opacity-40"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-200 group-hover:text-white">
                    Export Selected Project
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Packages current project with prompts, versions, and UI states
                  </div>
                </div>
                <Layers className="w-4 h-4 text-zinc-400" />
              </button>

              <button
                type="button"
                onClick={handleExportPrompt}
                disabled={!activePromptId}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-600 transition-colors text-left cursor-pointer group disabled:opacity-40"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-200 group-hover:text-white">
                    Export Active Prompt Recipe
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Single prompt structure with dynamic controls and presets
                  </div>
                </div>
                <Sparkles className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-zinc-400">
              Restore a workspace, project, or prompt from any previously exported JSON file.
            </p>

            {pendingImportData && conflicts.length > 0 ? (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-100">
                    Found <strong>{conflicts.length}</strong> existing item(s) with matching IDs. How should conflicts be handled?
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  {(['overwrite', 'skip', 'duplicate'] as ImportConflictStrategy[]).map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setConflictStrategy(opt)}
                      className={`py-1.5 px-2 rounded-lg border capitalize cursor-pointer font-medium ${
                        conflictStrategy === opt
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      setPendingImportData(null);
                      setConflicts([]);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="xs"
                    variant="primary"
                    onClick={() => executeImport(pendingImportData, conflictStrategy)}
                  >
                    Apply & Import
                  </Button>
                </div>
              </div>
            ) : (
              <label className="border-2 border-dashed border-zinc-700 hover:border-zinc-500 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors bg-zinc-950/50">
                <FileJson className="w-10 h-10 text-zinc-400 mb-2" />
                <span className="text-xs font-semibold text-zinc-200">
                  Click to browse or drop JSON file here
                </span>
                <span className="text-[10px] text-zinc-500 mt-1">Supports V1 & V2 PromptStruct exports</span>
                <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
              </label>
            )}

            {importStatus && (
              <div className="p-2.5 rounded-lg bg-zinc-950 text-xs font-mono text-zinc-300 border border-zinc-800">
                {importStatus}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
