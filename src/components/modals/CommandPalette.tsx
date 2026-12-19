import React, { useState, useEffect, useMemo } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { usePromptStore } from '@/stores/promptStore';
import { useGalleryStore } from '@/stores/galleryStore';
import {
  Search,
  Image,
  FolderOpen,
  Edit3,
  Hash,
  History,
  Download,
  Copy,
  Dices,
} from 'lucide-react';
import { toast } from 'sonner';

interface PaletteItem {
  id: string;
  label: string;
  group: 'Views' | 'Actions' | 'Prompts';
  hint?: string;
  icon: React.ReactNode;
  run: () => void | Promise<void>;
}

export function CommandPalette() {
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    setPrimaryView,
    setIsVariableModalOpen,
    setIsVersionHistoryOpen,
    setIsImportExportModalOpen,
    selectedGenerator,
  } = useUIStore();
  const { prompts, setSelectedPromptId } = useWorkspaceStore();
  const { loadPrompt, getRenderedPrompt, rerollRandomControls } = usePromptStore();
  const { recordRun } = useGalleryStore();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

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

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setActiveIndex(0);
    }
  }, [isCommandPaletteOpen, query]);

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();

    const viewItems: PaletteItem[] = [
      {
        id: 'view-browser',
        label: 'Open Quick-Use & Browser',
        group: 'Views',
        icon: <FolderOpen className="w-3.5 h-3.5 text-zinc-400" />,
        run: () => {
          setPrimaryView('browser');
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'view-studio',
        label: 'Open Full Structure Studio',
        group: 'Views',
        icon: <Edit3 className="w-3.5 h-3.5 text-zinc-400" />,
        run: () => {
          setPrimaryView('studio');
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'view-gallery',
        label: 'Open Visual Asset Gallery',
        group: 'Views',
        icon: <Image className="w-3.5 h-3.5 text-zinc-400" />,
        run: () => {
          setPrimaryView('gallery');
          setIsCommandPaletteOpen(false);
        },
      },
    ];

    const actionItems: PaletteItem[] = [
      {
        id: 'act-copy',
        label: 'Copy Rendered Prompt',
        group: 'Actions',
        icon: <Copy className="w-3.5 h-3.5 text-zinc-400" />,
        run: async () => {
          const text = getRenderedPrompt();
          if (text) {
            await navigator.clipboard.writeText(text);
            await recordRun(selectedGenerator);
            toast.success('Prompt copied & queued');
          }
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'act-roll',
        label: 'Roll Random Controls & Copy',
        group: 'Actions',
        icon: <Dices className="w-3.5 h-3.5 text-zinc-400" />,
        run: async () => {
          rerollRandomControls();
          const text = getRenderedPrompt();
          if (text) {
            await navigator.clipboard.writeText(text);
            await recordRun(selectedGenerator);
            toast.success('Rerolled & copied prompt');
          }
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'act-vars',
        label: 'Open Global Variables Manager',
        group: 'Actions',
        icon: <Hash className="w-3.5 h-3.5 text-zinc-400" />,
        run: () => {
          setIsCommandPaletteOpen(false);
          setIsVariableModalOpen(true);
        },
      },
      {
        id: 'act-history',
        label: 'Open Version History & Snapshots',
        group: 'Actions',
        icon: <History className="w-3.5 h-3.5 text-zinc-400" />,
        run: () => {
          setIsCommandPaletteOpen(false);
          setIsVersionHistoryOpen(true);
        },
      },
      {
        id: 'act-export',
        label: 'Backup & Export Data (JSON)',
        group: 'Actions',
        icon: <Download className="w-3.5 h-3.5 text-zinc-400" />,
        run: () => {
          setIsCommandPaletteOpen(false);
          setIsImportExportModalOpen(true);
        },
      },
    ];

    const promptItems: PaletteItem[] = prompts
      .filter(p => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.tags || []).some(t => t.toLowerCase().includes(q))
        );
      })
      .map(p => ({
        id: `prompt-${p.id}`,
        label: p.name,
        group: 'Prompts',
        hint: (p.tags || []).slice(0, 2).join(', ') || 'Jump ↵',
        icon: <FolderOpen className="w-3.5 h-3.5 text-zinc-500" />,
        run: async () => {
          setSelectedPromptId(p.id);
          await loadPrompt(p.id);
          setPrimaryView('browser');
          setIsCommandPaletteOpen(false);
        },
      }));

    const all = [...viewItems, ...actionItems, ...promptItems];
    if (!q) return all;

    return all.filter(item => {
      if (item.group === 'Prompts') return true;
      return item.label.toLowerCase().includes(q);
    });
  }, [
    query,
    prompts,
    selectedGenerator,
    setPrimaryView,
    setIsCommandPaletteOpen,
    setIsVariableModalOpen,
    setIsVersionHistoryOpen,
    setIsImportExportModalOpen,
    setSelectedPromptId,
    loadPrompt,
    getRenderedPrompt,
    rerollRandomControls,
    recordRun,
  ]);

  if (!isCommandPaletteOpen) return null;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].run();
    }
  };

  const groups: Array<PaletteItem['group']> = ['Views', 'Actions', 'Prompts'];
  let runningIdx = 0;

  return (
    <div
      data-testid="command-palette-backdrop"
      onClick={() => setIsCommandPaletteOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-20 p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-zinc-900 border border-zinc-700/80 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-zinc-800 gap-2.5">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Type a command or jump to prompt..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-6 text-center text-xs text-zinc-500">
              No matching commands or prompts
            </div>
          ) : (
            groups.map(group => {
              const groupItems = items.filter(i => i.group === group);
              if (groupItems.length === 0) return null;
              return (
                <div key={group}>
                  <div className="px-2 pt-1.5 pb-1 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                    {group === 'Prompts' ? 'Jump to Prompt' : group}
                  </div>
                  {groupItems.map(item => {
                    const idx = runningIdx++;
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => item.run()}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition-colors text-left cursor-pointer ${
                          isActive
                            ? 'bg-zinc-800 text-zinc-100'
                            : 'text-zinc-300 hover:bg-zinc-800/70'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {item.icon}
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.hint && (
                          <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                            {item.hint}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
