import React, { useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { usePromptStore } from '@/stores/promptStore';
import { Button } from '@/components/ui/button';
import { History, X, RotateCcw, Plus, Trash2, Layers } from 'lucide-react';
import { toast } from 'sonner';

export function VersionHistoryModal() {
  const { isVersionHistoryOpen, setIsVersionHistoryOpen } = useUIStore();
  const {
    activePromptId,
    versions,
    loadVersions,
    saveSnapshot,
    restoreVersion,
    deleteVersion,
  } = usePromptStore();

  useEffect(() => {
    if (isVersionHistoryOpen && activePromptId) {
      loadVersions(activePromptId);
    }
  }, [isVersionHistoryOpen, activePromptId, loadVersions]);

  useEffect(() => {
    if (!isVersionHistoryOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsVersionHistoryOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVersionHistoryOpen, setIsVersionHistoryOpen]);

  if (!isVersionHistoryOpen) return null;

  const handleSaveSnapshot = async () => {
    const snap = await saveSnapshot();
    if (snap) {
      toast.success('Snapshot saved to version history');
    }
  };

  const handleRestore = async (versionId: string) => {
    await restoreVersion(versionId);
    toast.success('Snapshot restored into editor');
    setIsVersionHistoryOpen(false);
  };

  const handleDelete = async (versionId: string) => {
    await deleteVersion(versionId);
    toast.success('Snapshot deleted');
  };

  return (
    <div
      data-testid="version-history-backdrop"
      onClick={() => setIsVersionHistoryOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Version History and Snapshots"
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl max-h-[82vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-zinc-300" />
            <h3 className="text-sm font-bold text-zinc-100">Version History & Snapshots</h3>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="primary" onClick={handleSaveSnapshot} disabled={!activePromptId} className="h-7 text-xs">
              <Plus className="w-3.5 h-3.5 mr-1" />
              Save Snapshot
            </Button>
            <button
              type="button"
              onClick={() => setIsVersionHistoryOpen(false)}
              className="p-2 md:p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
              title="Close"
              aria-label="Close Version History"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Snapshot List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {versions.length === 0 ? (
            <div className="text-center py-10 text-xs text-zinc-500">
              No snapshots yet. Click “Save Snapshot” to preserve the current structure.
            </div>
          ) : (
            versions.map((ver, idx) => (
              <div
                key={ver.id}
                className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-zinc-200">
                      {idx === 0 ? 'Latest Version' : `Snapshot ${versions.length - idx}`}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 flex items-center gap-1">
                      <Layers className="w-2.5 h-2.5" />
                      {ver.structure.length} {ver.structure.length === 1 ? 'block' : 'blocks'}
                    </span>
                    {ver.isAutoSave && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                        auto
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-500">
                    {new Date(ver.createdAt).toLocaleString()}
                  </div>
                  {ver.structure[0] && (
                    <div className="text-[11px] text-zinc-400 truncate max-w-sm">
                      {ver.structure[0].name}: {ver.structure[0].content}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => handleRestore(ver.id)}
                    className="h-7 text-[11px]"
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                    Restore
                  </Button>
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => handleDelete(ver.id)}
                      title="Delete snapshot"
                      className="p-1.5 rounded-md text-zinc-500 hover:text-red-400 hover:bg-zinc-900 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
