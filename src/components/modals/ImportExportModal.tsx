import React, { useState } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { usePromptStore } from '@/stores/promptStore';
import { useGalleryStore } from '@/stores/galleryStore';
import { db } from '@/lib/db';
import { Button } from '@/components/ui/button';
import {
  Download,
  X,
  FileJson,
  FolderArchive,
  Layers,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

export function ImportExportModal() {
  const { isImportExportModalOpen, setIsImportExportModalOpen } = useUIStore();
  const { selectedProjectId } = useWorkspaceStore();
  const { activePromptId } = usePromptStore();
  const { loadWorkspaceData } = useWorkspaceStore();
  const { loadGalleryData } = useGalleryStore();

  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  if (!isImportExportModalOpen) return null;

  const handleExportWorkspace = async () => {
    try {
      const workspace = (await db.workspaces.toArray())[0];
      const folders = await db.folders.toArray();
      const allProjects = await db.projects.toArray();
      const prompts = await db.prompts.toArray();
      const versions = await db.versions.toArray();
      const allVars = await db.variables.toArray();
      const runs = await db.runs.toArray();

      const varMap: Record<string, string> = {};
      allVars.forEach(v => { varMap[v.name] = v.value; });

      const payload = {
        version: '2.0',
        workspace,
        folders,
        projects: allProjects,
        prompts,
        versions,
        variables: varMap,
        runs,
        exportedAt: new Date().toISOString(),
      };

      downloadJSON(payload, `PromptStruct_Workspace_${Date.now()}.json`);
      toast.success('Workspace exported');
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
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

      const payload = {
        version: '2.0',
        project,
        prompts: projectPrompts,
        versions,
        runs,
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

      const payload = {
        version: '2.0',
        prompt,
        versions,
        runs,
        exportedAt: new Date().toISOString(),
      };

      downloadJSON(payload, `Prompt_${prompt.name.replace(/\s+/g, '_')}.json`);
      toast.success(`Prompt "${prompt.name}" exported`);
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
    }
  };

  const downloadJSON = (data: any, filename: string) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImportStatus('Reading file...');
      const text = await file.text();
      const data = JSON.parse(text);

      if (data.projects && Array.isArray(data.projects)) {
        for (const p of data.projects) await db.projects.put(p);
        if (data.folders) for (const f of data.folders) await db.folders.put(f);
        if (data.prompts) for (const pr of data.prompts) await db.prompts.put(pr);
        if (data.versions) for (const v of data.versions) await db.versions.put(v);
        if (data.variables) {
          for (const [k, v] of Object.entries(data.variables)) {
            await db.variables.put({ name: k, value: String(v), updatedAt: Date.now() });
          }
        }
        if (data.runs) for (const r of data.runs) await db.runs.put(r);
      } else if (data.project) {
        await db.projects.put(data.project);
        if (data.prompts) for (const pr of data.prompts) await db.prompts.put(pr);
        if (data.versions) for (const v of data.versions) await db.versions.put(v);
        if (data.runs) for (const r of data.runs) await db.runs.put(r);
      } else if (data.prompt) {
        await db.prompts.put(data.prompt);
        if (data.versions) for (const v of data.versions) await db.versions.put(v);
        if (data.runs) for (const r of data.runs) await db.runs.put(r);
      } else {
        throw new Error('Unrecognized JSON format');
      }

      await loadWorkspaceData();
      await loadGalleryData();
      setImportStatus('Import completed!');
      toast.success('Data imported');
      setTimeout(() => {
        setIsImportExportModalOpen(false);
      }, 1000);
    } catch (err: any) {
      setImportStatus(`Import error: ${err.message}`);
      toast.error(`Import failed: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <FolderArchive className="w-4 h-4 text-zinc-300" />
            <h3 className="text-sm font-bold text-zinc-100">Workspace Data & Backup</h3>
          </div>
          <button
            type="button"
            onClick={() => setIsImportExportModalOpen(false)}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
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
              Download portable JSON bundles for backups or transferring across devices.
            </p>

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
                    Includes all folders, projects, prompts, and run history
                  </div>
                </div>
                <Download className="w-4 h-4 text-zinc-400" />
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
                    Packages current project with its prompts and versions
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
                    Single prompt structure with dynamic controls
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

            <label className="border-2 border-dashed border-zinc-700 hover:border-zinc-500 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors bg-zinc-950/50">
              <FileJson className="w-10 h-10 text-zinc-400 mb-2" />
              <span className="text-xs font-semibold text-zinc-200">
                Click to browse or drop JSON file here
              </span>
              <span className="text-[10px] text-zinc-500 mt-1">Supports V1 & V2 PromptStruct exports</span>
              <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
            </label>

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
