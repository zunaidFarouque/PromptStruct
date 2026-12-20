import React, { useState, useEffect, useMemo } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { usePromptStore } from '@/stores/promptStore';
import { Button } from '@/components/ui/button';
import { Hash, X, Plus, Trash2, Search, Check } from 'lucide-react';
import { toast } from 'sonner';

export function VariablesEditorModal() {
  const { isVariableModalOpen, setIsVariableModalOpen } = useUIStore();
  const { variables, structure, setVariable, deleteVariable } = usePromptStore();

  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newValue, setNewValue] = useState('');
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [savedKey, setSavedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isVariableModalOpen) return;
    setDraftValues({ ...variables });
  }, [isVariableModalOpen, variables]);

  useEffect(() => {
    if (!isVariableModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsVariableModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVariableModalOpen, setIsVariableModalOpen]);

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.entries(variables)
      .filter(([name, value]) => {
        if (!q) return true;
        return name.toLowerCase().includes(q) || value.toLowerCase().includes(q);
      })
      .sort(([a], [b]) => a.localeCompare(b));
  }, [variables, query]);

  if (!isVariableModalOpen) return null;

  const getUsageCount = (varName: string) =>
    structure.filter(elem => elem.content.includes(varName) || elem.linkedVariable === varName).length;

  const handleAddVariable = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim().replace(/\s+/g, '_');
    if (!cleaned) return;
    const key = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    await setVariable(key, newValue.trim());
    setNewName('');
    setNewValue('');
    toast.success(`Variable ${key} saved`);
  };

  const handleSaveExisting = async (name: string) => {
    const val = draftValues[name] ?? variables[name] ?? '';
    await setVariable(name, val);
    setSavedKey(name);
    setTimeout(() => setSavedKey(prev => (prev === name ? null : prev)), 1500);
    toast.success(`Updated ${name}`);
  };

  const handleDelete = async (name: string) => {
    await deleteVariable(name);
    toast.success(`Deleted ${name}`);
  };

  return (
    <div
      data-testid="variables-modal-backdrop"
      onClick={() => setIsVariableModalOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Global Variables Manager"
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-zinc-300" />
            <div>
              <h3 className="text-sm font-bold text-zinc-100">Global Variables Manager</h3>
              <p className="text-[11px] text-zinc-400">
                Reusable <code className="font-mono text-zinc-300">#snippets</code> linked across prompts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsVariableModalOpen(false)}
            className="p-2 md:p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
            title="Close"
            aria-label="Close Variables Manager"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Add New Variable Form */}
        <form onSubmit={handleAddVariable} className="p-4 border-b border-zinc-800 bg-zinc-950/50 space-y-2 shrink-0">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="#variable_name"
              className="sm:w-48 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
            <input
              type="text"
              value={newValue}
              onChange={e => setNewValue(e.target.value)}
              placeholder="Reusable snippet text..."
              className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
            <Button type="submit" size="sm" variant="primary" disabled={!newName.trim()} className="text-xs shrink-0">
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Variable
            </Button>
          </div>
        </form>

        {/* Search */}
        <div className="px-4 py-2.5 border-b border-zinc-800/80 flex items-center gap-2 shrink-0">
          <Search className="w-3.5 h-3.5 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Filter variables..."
            className="w-full bg-transparent text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none"
          />
          <span className="text-[10px] font-mono text-zinc-500 shrink-0">{entries.length} total</span>
        </div>

        {/* Variable List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {entries.length === 0 ? (
            <div className="text-center py-10 text-xs text-zinc-500">
              No variables found. Add one above to reuse snippets across prompts.
            </div>
          ) : (
            entries.map(([name, value]) => {
              const usage = getUsageCount(name);
              const draft = draftValues[name] ?? value;
              const isModified = draft !== value;

              return (
                <div
                  key={name}
                  className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-mono font-semibold text-zinc-100 truncate">{name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                        {usage} in active prompt
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="xs"
                        variant={isModified ? 'primary' : 'secondary'}
                        onClick={() => handleSaveExisting(name)}
                        className="h-6 text-[11px]"
                      >
                        {savedKey === name ? (
                          <>
                            <Check className="w-3 h-3 mr-1" /> Saved
                          </>
                        ) : (
                          'Save'
                        )}
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleDelete(name)}
                        title={`Delete ${name}`}
                        className="p-1 rounded-md text-zinc-500 hover:text-red-400 hover:bg-zinc-900 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={draft}
                    onChange={e => setDraftValues(prev => ({ ...prev, [name]: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500 resize-y"
                  />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
