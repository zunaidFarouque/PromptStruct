import React, { useState, useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { usePromptStore } from '@/stores/promptStore';
import { Search, Sparkles, Image, FolderOpen, Edit3 } from 'lucide-react';

export function CommandPalette() {
  const { isCommandPaletteOpen, setIsCommandPaletteOpen, setPrimaryView } = useUIStore();
  const { prompts, setSelectedPromptId } = useWorkspaceStore();
  const { loadPrompt } = usePromptStore();

  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(!isCommandPaletteOpen);
      }
      if (e.key === 'Escape' && isCommandPaletteOpen) {
        setIsCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, setIsCommandPaletteOpen]);

  if (!isCommandPaletteOpen) return null;

  const filteredPrompts = prompts.filter(p =>
    p.name.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelectPrompt = async (id: string, view: 'browser' | 'studio' = 'browser') => {
    setSelectedPromptId(id);
    await loadPrompt(id);
    setPrimaryView(view);
    setIsCommandPaletteOpen(false);
  };

  return (
    <div
      data-testid="command-palette-backdrop"
      onClick={e => {
        if (e.target === e.currentTarget) setIsCommandPaletteOpen(false);
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-20 p-4 animate-in fade-in duration-150"
    >
      <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-zinc-800 gap-2.5">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Type a command or jump to prompt..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          <div className="px-2 py-1 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
            Quick Views
          </div>
          <button
            type="button"
            onClick={() => {
              setPrimaryView('browser');
              setIsCommandPaletteOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors text-left cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-zinc-400" />
            <span>Open Quick-Use & Browser</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPrimaryView('studio');
              setIsCommandPaletteOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors text-left cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-zinc-400" />
            <span>Open Full Structure Studio</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPrimaryView('gallery');
              setIsCommandPaletteOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors text-left cursor-pointer"
          >
            <Image className="w-3.5 h-3.5 text-zinc-400" />
            <span>Open Visual Asset Gallery</span>
          </button>

          {filteredPrompts.length > 0 && (
            <>
              <div className="px-2 pt-2 py-1 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                Jump to Prompt (Quick-Use)
              </div>
              {filteredPrompts.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPrompt(p.id, 'browser')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors text-left cursor-pointer"
                >
                  <span className="truncate">{p.name}</span>
                  <span className="text-[10px] font-mono text-zinc-500">Jump ↵</span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
