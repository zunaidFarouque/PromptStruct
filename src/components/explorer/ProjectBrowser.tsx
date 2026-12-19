import React, { useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { usePromptStore } from '@/stores/promptStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Folder as FolderIcon,
  FolderPlus,
  Plus,
  Search,
  Tag,
  Copy,
  Trash2,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';

export function ProjectBrowser() {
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

  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectTags, setNewProjectTags] = useState('');
  const [showNewPromptModal, setShowNewPromptModal] = useState(false);
  const [newPromptName, setNewPromptName] = useState('');

  // Extract all unique tags
  const allTags = Array.from(
    new Set([
      ...projects.flatMap(p => p.tags),
      ...prompts.flatMap(p => p.tags),
    ])
  ).filter(Boolean);

  // Filter projects by selected folder and search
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

  // Prompts in the selected project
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

  return (
    <div className="h-full flex flex-col bg-slate-950 border-r border-slate-800/80">
      {/* Search Bar */}
      <div className="p-3 border-b border-slate-800/80">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search projects, prompts, tags..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Tag Filters Row */}
        {allTags.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto pt-2 pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer shrink-0 ${
                selectedTag === null ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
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
                  selectedTag === tag ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Folders & Projects Section */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Folders List */}
        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
            <span className="flex items-center gap-1.5">
              <FolderIcon className="w-3.5 h-3.5 text-blue-400" /> Folders
            </span>
            <button
              type="button"
              onClick={() => setShowNewFolderModal(true)}
              className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 cursor-pointer"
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
                  ? 'bg-blue-600/20 text-blue-300 font-medium border border-blue-500/30'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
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
                    ? 'bg-blue-600/20 text-blue-300 font-medium border border-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: folder.color || '#3b82f6' }} />
                  <span className="truncate">{folder.name}</span>
                </span>
                <span className="text-[10px] font-mono opacity-60">
                  {projects.filter(p => p.folderId === folder.id).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Projects Section */}
        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" /> Projects
            </span>
            <button
              type="button"
              onClick={() => setShowNewProjectModal(true)}
              className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 cursor-pointer"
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
                onClick={() => setSelectedProjectId(proj.id)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-all cursor-pointer ${
                  selectedProjectId === proj.id
                    ? 'bg-slate-800/90 text-slate-100 font-medium border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="truncate font-semibold text-slate-200">{proj.name}</span>
                  <span className="text-[10px] font-mono px-1 rounded bg-slate-950 text-slate-500">
                    {prompts.filter(p => p.projectId === proj.id).length}
                  </span>
                </div>
                {proj.description && (
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{proj.description}</p>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Prompts in Selected Project */}
        {selectedProjectId && (
          <div className="pt-2 border-t border-slate-800/60">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" /> Prompts
              </span>
              <button
                type="button"
                onClick={() => setShowNewPromptModal(true)}
                className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 cursor-pointer"
                title="New Prompt in this project"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1">
              {activeProjectPrompts.map(prompt => (
                <div
                  key={prompt.id}
                  onClick={() => handleSelectPrompt(prompt.id)}
                  className={`group/prompt flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                    selectedPromptId === prompt.id
                      ? 'bg-blue-600/20 text-blue-200 font-medium border border-blue-500/40'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  <span className="truncate">{prompt.name}</span>
                  <div className="flex items-center gap-1 opacity-0 group-hover/prompt:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        duplicatePrompt(prompt.id);
                        toast.success('Prompt duplicated');
                      }}
                      className="p-0.5 hover:text-blue-300"
                      title="Duplicate"
                    >
                      <Copy className="w-3 h-3" />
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
                      className="p-0.5 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateFolder} className="bg-slate-900 border border-slate-800 rounded-xl p-4 w-full max-w-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-100">Create New Folder</h3>
            <input
              type="text"
              autoFocus
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
          <form onSubmit={handleCreateProject} className="bg-slate-900 border border-slate-800 rounded-xl p-4 w-full max-w-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-100">Create New Project</h3>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Project Name</label>
              <input
                type="text"
                autoFocus
                value={newProjectName}
                onChange={e => setNewProjectName(e.target.value)}
                placeholder="e.g. Concept Art Studio..."
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Tags (comma-separated)</label>
              <input
                type="text"
                value={newProjectTags}
                onChange={e => setNewProjectTags(e.target.value)}
                placeholder="e.g. 3D, Anime, Characters"
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
          <form onSubmit={handleCreatePrompt} className="bg-slate-900 border border-slate-800 rounded-xl p-4 w-full max-w-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-100">Create New Prompt</h3>
            <input
              type="text"
              autoFocus
              value={newPromptName}
              onChange={e => setNewPromptName(e.target.value)}
              placeholder="e.g. Cyberpunk Hacker..."
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
