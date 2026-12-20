import React, { useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { usePromptStore } from '@/stores/promptStore';
import { useUIStore } from '@/stores/uiStore';
import { MiniStructureEditor } from '@/components/editor/MiniStructureEditor';
import { PreviewPanel } from '@/components/editor/PreviewPanel';
import { MiniGalleryStrip } from '@/components/gallery/MiniGalleryStrip';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { Button } from '@/components/ui/button';
import {
  Folder as FolderIcon,
  Layers,
  Sparkles,
  Search,
  Plus,
  Sliders,
  ChevronLeft,
  Copy,
  Trash2,
  Edit3,
} from 'lucide-react';
import { toast } from 'sonner';

export function BrowserQuickUseView() {
  const {
    folders,
    projects,
    prompts,
    selectedFolderId,
    selectedProjectId,
    selectedPromptId,
    searchQuery,
    selectedTag,
    setSelectedFolderId,
    setSelectedProjectId,
    setSelectedPromptId,
    setSearchQuery,
    setSelectedTag,
    createFolder,
    createProject,
    deleteProject,
    createPrompt,
    deletePrompt,
    duplicatePrompt,
  } = useWorkspaceStore();

  const { loadPrompt } = usePromptStore();
  const {
    setPrimaryView,
    mobileBrowserStage,
    setMobileBrowserStage,
    showProjectsPanel,
    showPromptsPanel,
    showDirectUseMiniEditor,
    showDirectUsePreview,
    showMiniGallery,
  } = useUIStore();

  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectTags, setNewProjectTags] = useState('');
  const [showNewPromptModal, setShowNewPromptModal] = useState(false);
  const [newPromptName, setNewPromptName] = useState('');
  const [mobileQuickUseTab, setMobileQuickUseTab] = useState<'controls' | 'preview'>('controls');
  const isDesktop = useIsDesktop();

  const allTags = Array.from(
    new Set([
      ...projects.flatMap(p => p.tags),
      ...prompts.flatMap(p => p.tags),
    ])
  ).filter(Boolean);

  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const selectedPrompt = prompts.find(p => p.id === selectedPromptId);

  const filteredProjects = projects.filter(proj => {
    if (selectedFolderId && proj.folderId !== selectedFolderId) return false;
    if (selectedTag && !proj.tags.includes(selectedTag)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = proj.name.toLowerCase().includes(q);
      const matchTags = proj.tags.some(t => t.toLowerCase().includes(q));
      if (!matchName && !matchTags) return false;
    }
    return true;
  });

  const activeProjectPrompts = prompts.filter(p => {
    if (p.projectId !== selectedProjectId) return false;
    if (selectedTag && !p.tags.includes(selectedTag)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchTags = p.tags.some(t => t.toLowerCase().includes(q));
      if (!matchName && !matchTags) return false;
    }
    return true;
  });

  const handleSelectPrompt = async (promptId: string) => {
    setSelectedPromptId(promptId);
    await loadPrompt(promptId);
  };

  const handleOpenFullStudio = async (promptId?: string) => {
    if (promptId) {
      await handleSelectPrompt(promptId);
    }
    setPrimaryView('studio');
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await createFolder(newFolderName.trim());
    setNewFolderName('');
    setShowNewFolderModal(false);
    toast.success('Folder created');
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const tagList = newProjectTags.split(',').map(t => t.trim()).filter(Boolean);
    const proj = await createProject(newProjectName.trim(), '', selectedFolderId || undefined, tagList);
    setNewProjectName('');
    setNewProjectTags('');
    setShowNewProjectModal(false);
    toast.success('Project created');
  };

  const handleCreatePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromptName.trim() || !selectedProjectId) return;
    const prompt = await createPrompt(selectedProjectId, newPromptName.trim());
    setNewPromptName('');
    setShowNewPromptModal(false);
    await loadPrompt(prompt.id);
    toast.success('Prompt created');
  };

  // Content for Projects Panel
  const ProjectsPanelContent = (
    <div className="h-full w-full flex flex-col bg-zinc-950 overflow-hidden">
      <div className="p-3 border-b border-zinc-800/80 space-y-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search projects & tags..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-400 font-sans"
          />
        </div>

        {allTags.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer shrink-0 ${
                selectedTag === null ? 'bg-zinc-100 text-zinc-950 font-semibold' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              All
            </button>
            {allTags.map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer shrink-0 ${
                  selectedTag === tag ? 'bg-zinc-100 text-zinc-950 font-semibold' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400 mb-2">
            <span className="flex items-center gap-1.5">
              <FolderIcon className="w-3.5 h-3.5 text-zinc-400" /> Folders
            </span>
            <button
              type="button"
              onClick={() => setShowNewFolderModal(true)}
              className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
              title="New Folder"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedFolderId(null)}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                selectedFolderId === null
                  ? 'bg-zinc-800 text-zinc-100 font-medium border border-zinc-700'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
              }`}
            >
              <span>All Projects</span>
              <span className="text-[10px] font-mono opacity-60">{projects.length}</span>
            </button>
            {folders.map(folder => (
              <button
                key={folder.id}
                type="button"
                onClick={() => setSelectedFolderId(folder.id)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  selectedFolderId === folder.id
                    ? 'bg-zinc-800 text-zinc-100 font-medium border border-zinc-700'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <span className="truncate">{folder.name}</span>
                <span className="text-[10px] font-mono opacity-60">
                  {projects.filter(p => p.folderId === folder.id).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400 mb-2">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-zinc-300" /> Projects
            </span>
            <button
              type="button"
              onClick={() => setShowNewProjectModal(true)}
              className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
              title="New Project"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1">
            {filteredProjects.map(proj => (
              <button
                key={proj.id}
                type="button"
                onClick={() => {
                  setSelectedProjectId(proj.id);
                  setMobileBrowserStage('prompts');
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-all cursor-pointer ${
                  selectedProjectId === proj.id
                    ? 'bg-zinc-900 text-zinc-100 font-medium border border-zinc-700 shadow-sm'
                    : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="truncate font-semibold text-zinc-200">{proj.name}</span>
                  <span className="text-[10px] font-mono px-1 rounded bg-zinc-950 text-zinc-400 border border-zinc-800">
                    {prompts.filter(p => p.projectId === proj.id).length}
                  </span>
                </div>
                {proj.description && (
                  <p className="text-[10px] text-zinc-500 truncate mt-0.5">{proj.description}</p>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // Content for Prompts Panel
  const PromptsPanelContent = (
    <div className="h-full w-full flex flex-col bg-zinc-950/70 overflow-hidden">
      <div className="p-3 border-b border-zinc-800/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileBrowserStage('projects')}
            aria-label="Back to projects"
            className="md:hidden p-2 -ml-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-zinc-200 truncate block">
              {selectedProject?.name || 'Prompts'}
            </span>
            <span className="text-[10px] text-zinc-500">
              {activeProjectPrompts.length} {activeProjectPrompts.length === 1 ? 'prompt' : 'prompts'}
            </span>
          </div>
        </div>

        <Button
          size="xs"
          variant="secondary"
          onClick={() => setShowNewPromptModal(true)}
          className="text-[11px]"
        >
          <Plus className="w-3 h-3 mr-1" /> New Prompt
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {activeProjectPrompts.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-4 text-center text-zinc-500 text-xs">
            No prompts yet in this project.
          </div>
        ) : (
          activeProjectPrompts.map(prompt => {
            const isSelected = selectedPromptId === prompt.id;

            return (
              <div
                key={prompt.id}
                onClick={() => {
                  handleSelectPrompt(prompt.id);
                  setMobileBrowserStage('quick-use');
                }}
                className={`group/card p-3 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-zinc-900 border-zinc-700 shadow-md ring-1 ring-zinc-600/40'
                    : 'bg-zinc-950/80 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="text-xs font-semibold text-zinc-100 truncate">{prompt.name}</span>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      handleOpenFullStudio(prompt.id);
                    }}
                    title="Open in Full Structure Studio"
                    className="text-[10px] font-medium text-zinc-400 hover:text-zinc-100 flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors"
                  >
                    <Edit3 className="w-2.5 h-2.5" /> Edit
                  </button>
                </div>

                {prompt.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {prompt.tags.map(t => (
                      <span key={t} className="text-[9px] font-mono px-1 py-0.2 rounded bg-zinc-900 text-zinc-400">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1 border-t border-zinc-800/50">
                  <span>{new Date(prompt.updatedAt).toLocaleDateString()}</span>
                  <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover/card:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        duplicatePrompt(prompt.id);
                        toast.success('Prompt duplicated');
                      }}
                      className="p-1.5 md:p-0.5 rounded hover:bg-zinc-800 hover:text-zinc-200"
                      title="Duplicate"
                      aria-label={`Duplicate ${prompt.name}`}
                    >
                      <Copy className="w-3.5 h-3.5 md:w-3 md:h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        if (confirm(`Delete prompt "${prompt.name}"?`)) {
                          deletePrompt(prompt.id);
                          toast.success('Prompt deleted');
                        }
                      }}
                      className="p-1.5 md:p-0.5 rounded hover:bg-zinc-800 hover:text-rose-400"
                      title="Delete"
                      aria-label={`Delete ${prompt.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 md:w-3 md:h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  // Content for Direct-Use Center
  const DirectUsePanelContent = (
    <div className="h-full w-full flex flex-col bg-zinc-950 overflow-hidden">
      {selectedPrompt ? (
        <>
          {/* Header */}
          <div className="flex items-center justify-between px-3 md:px-4 py-2.5 border-b border-zinc-800/80 bg-zinc-900/40 gap-2 md:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileBrowserStage('prompts')}
                aria-label="Back to prompts"
                className="md:hidden p-2 -ml-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-zinc-100 truncate">{selectedPrompt.name}</h3>
                <span className="text-[10px] text-zinc-400 flex items-center gap-1 truncate">
                  <Sliders className="w-3 h-3 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline">Quick-Use Mode (Starred Controls Only)</span>
                  <span className="sm:hidden">Quick-Use</span>
                </span>
              </div>
            </div>

            <Button
              size="sm"
              variant="primary"
              onClick={() => handleOpenFullStudio(selectedPrompt.id)}
              className="text-xs shrink-0 h-8 px-2.5 md:px-3"
            >
              <Edit3 className="w-3.5 h-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Edit Full Structure</span>
              <span className="sm:hidden">Studio</span>
            </Button>
          </div>

          {/* Mobile Controls / Preview Segmented Switcher */}
          <div className="md:hidden grid grid-cols-2 gap-1 p-1.5 bg-zinc-950 border-b border-zinc-800/80 shrink-0">
            <button
              type="button"
              onClick={() => setMobileQuickUseTab('controls')}
              className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mobileQuickUseTab === 'controls'
                  ? 'bg-zinc-100 text-zinc-950 font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200 bg-zinc-900/60'
              }`}
            >
              Controls
            </button>
            <button
              type="button"
              onClick={() => setMobileQuickUseTab('preview')}
              className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mobileQuickUseTab === 'preview'
                  ? 'bg-zinc-100 text-zinc-950 font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200 bg-zinc-900/60'
              }`}
            >
              Preview & Copy
            </button>
          </div>

          {/* Direct-Use Workspace Body */}
          <div className="flex-1 overflow-hidden">
            {!isDesktop ? (
              mobileQuickUseTab === 'controls' ? (
                <div className="h-full w-full overflow-y-auto">
                  <MiniStructureEditor />
                </div>
              ) : (
                <div className="h-full w-full overflow-hidden">
                  <PreviewPanel />
                </div>
              )
            ) : showDirectUseMiniEditor && showDirectUsePreview ? (
              /* Both visible: Resizable split */
              <ResizablePanelGroup
                direction="horizontal"
                autoSaveId="ps2-direct-use-panels-v2"
                className="h-full w-full"
              >
                <ResizablePanel
                  id="direct-use-mini-editor"
                  order={1}
                  defaultSize={48}
                  minSize={25}
                  className="overflow-y-auto"
                >
                  <MiniStructureEditor />
                </ResizablePanel>
                <ResizableHandle withHandle id="handle-direct-use-split" />
                <ResizablePanel
                  id="direct-use-preview"
                  order={2}
                  defaultSize={52}
                  minSize={30}
                  className="overflow-hidden"
                >
                  <PreviewPanel />
                </ResizablePanel>
              </ResizablePanelGroup>
            ) : showDirectUseMiniEditor ? (
              /* Only Mini Editor visible: Full width */
              <div className="h-full w-full overflow-y-auto">
                <MiniStructureEditor />
              </div>
            ) : showDirectUsePreview ? (
              /* Only Preview visible: Full width */
              <div className="h-full w-full overflow-hidden">
                <PreviewPanel />
              </div>
            ) : (
              /* Both hidden */
              <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center text-zinc-500">
                <p className="text-xs">Quick-use controls and preview panels are hidden.</p>
                <p className="text-[11px] text-zinc-600 mt-1">Use the panel toggle buttons in the top bar to restore them.</p>
              </div>
            )}
          </div>

          {/* Docked Mini Gallery (if toggled visible) */}
          {showMiniGallery && <MiniGalleryStrip />}
        </>
      ) : (
        <div className="h-full flex flex-col items-center justify-center p-6 text-center text-zinc-500">
          <Sparkles className="w-10 h-10 mb-2 opacity-20 text-zinc-400" />
          <h4 className="text-sm font-semibold text-zinc-300 mb-1">Select a Prompt</h4>
          <p className="text-xs max-w-sm text-zinc-400">
            Select any prompt to adjust its starred variables and copy the clean output instantly.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="h-full w-full flex flex-col md:flex-row overflow-hidden bg-zinc-950">
      {/* ======================================================== */}
      {/* DESKTOP: RESIZABLE LAYOUT RESPECTING SHOW/HIDE TOGGLES   */}
      {/* ======================================================== */}
      <div className="hidden md:flex w-full h-full overflow-hidden">
        <ResizablePanelGroup
          direction="horizontal"
          autoSaveId="ps2-browser-main-panels-v2"
          className="h-full w-full"
        >
          {/* Panel 1: Projects & Folders (direct child with stable id/order) */}
          {showProjectsPanel && (
            <ResizablePanel
              id="browser-projects-panel"
              order={1}
              defaultSize={20}
              minSize={14}
              maxSize={35}
            >
              {ProjectsPanelContent}
            </ResizablePanel>
          )}
          {showProjectsPanel && (
            <ResizableHandle withHandle id="handle-projects-prompts" />
          )}

          {/* Panel 2: Prompts in Project (direct child with stable id/order) */}
          {showPromptsPanel && (
            <ResizablePanel
              id="browser-prompts-panel"
              order={2}
              defaultSize={25}
              minSize={18}
              maxSize={40}
            >
              {PromptsPanelContent}
            </ResizablePanel>
          )}
          {showPromptsPanel && (
            <ResizableHandle withHandle id="handle-prompts-direct-use" />
          )}

          {/* Panel 3: Direct-Use Center (Main Work Area) */}
          <ResizablePanel
            id="browser-direct-use-panel"
            order={3}
            defaultSize={55}
            minSize={30}
          >
            {DirectUsePanelContent}
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {/* ======================================================== */}
      {/* MOBILE: SMOOTH DRILL-DOWN STACK (< md)                  */}
      {/* ======================================================== */}
      <div className="md:hidden flex-1 h-full overflow-hidden">
        {mobileBrowserStage === 'projects' && ProjectsPanelContent}
        {mobileBrowserStage === 'prompts' && PromptsPanelContent}
        {mobileBrowserStage === 'quick-use' && DirectUsePanelContent}
      </div>

      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateFolder} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 w-full max-w-sm space-y-3">
            <h3 className="text-sm font-bold text-zinc-100">Create New Folder</h3>
            <input
              type="text"
              autoFocus
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              className="w-full px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowNewFolderModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Create
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* New Project Modal */}
      {showNewProjectModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateProject} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 w-full max-w-sm space-y-3">
            <h3 className="text-sm font-bold text-zinc-100">Create New Project</h3>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Project Name</label>
              <input
                type="text"
                autoFocus
                value={newProjectName}
                onChange={e => setNewProjectName(e.target.value)}
                placeholder="e.g. Character Studio..."
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Tags (comma-separated)</label>
              <input
                type="text"
                value={newProjectTags}
                onChange={e => setNewProjectTags(e.target.value)}
                placeholder="e.g. 3D, Anime, Characters"
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-400"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowNewProjectModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Create Project
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* New Prompt Modal */}
      {showNewPromptModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreatePrompt} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 w-full max-w-sm space-y-3">
            <h3 className="text-sm font-bold text-zinc-100">Create New Prompt</h3>
            <input
              type="text"
              autoFocus
              value={newPromptName}
              onChange={e => setNewPromptName(e.target.value)}
              placeholder="Prompt name..."
              className="w-full px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowNewPromptModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Create Prompt
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
