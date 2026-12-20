import React from 'react';
import { useGalleryStore } from '@/stores/galleryStore';
import { useUIStore } from '@/stores/uiStore';
import { usePromptStore } from '@/stores/promptStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { BlobImage } from '@/components/ui/BlobImage';
import {
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Upload,
  Star,
  RotateCcw,
  Plus,
  Clock,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export function MiniGalleryStrip() {
  const { isMiniGalleryCollapsed, toggleMiniGallery } = useUIStore();
  const { assets, runs, setSelectedAsset, attachAsset, deleteRun, restoreRunIntoEditor } = useGalleryStore();
  const { activePromptId } = usePromptStore();
  const { selectedPromptId } = useWorkspaceStore();

  const currentPromptId = activePromptId || selectedPromptId;

  // Filter assets and pending queued runs specifically for this active prompt
  const promptAssets = assets.filter(a => a.promptId === currentPromptId);
  const attachedRunIds = new Set(assets.map(a => a.runId));
  const pendingRuns = runs.filter(r => r.promptId === currentPromptId && !attachedRunIds.has(r.id));

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await attachAsset(file, undefined, currentPromptId || undefined);
      toast.success('Attached image to prompt results');
    } catch (err: any) {
      toast.error(`Error: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="border-t border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md shrink-0 select-none">
      {/* Header Bar */}
      <div
        onClick={toggleMiniGallery}
        className="flex items-center justify-between px-3 py-1.5 cursor-pointer hover:bg-zinc-900/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <ImageIcon className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-xs font-semibold text-zinc-300">Prompt Results Gallery</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400">
            {promptAssets.length}
          </span>
          {pendingRuns.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" />
              {pendingRuns.length} pending
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label
            onClick={e => e.stopPropagation()}
            className="p-1 rounded text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            title="Attach image result"
          >
            <input type="file" accept="image/*,.jxl" onChange={handleFileUpload} className="hidden" />
            <Plus className="w-3.5 h-3.5" />
          </label>
          <button type="button" className="text-zinc-500 hover:text-zinc-300 p-0.5">
            {isMiniGalleryCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expanded Strip */}
      {!isMiniGalleryCollapsed && (
        <div className="px-3 pb-2 pt-1">
          {promptAssets.length === 0 && pendingRuns.length === 0 ? (
            <div className="py-2.5 flex items-center justify-between text-xs text-zinc-500 px-1">
              <span>No image results attached yet for this prompt.</span>
              <label className="text-[11px] text-zinc-300 hover:text-white cursor-pointer underline underline-offset-2">
                <input type="file" accept="image/*,.jxl" onChange={handleFileUpload} className="hidden" />
                <span className="hidden md:inline">Upload result (or press Ctrl+V)</span>
                <span className="md:hidden">Upload result</span>
              </label>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 overflow-x-auto py-1 no-scrollbar">
              {/* Pending Placeholder Slots */}
              {pendingRuns.map(run => (
                <label
                  key={run.id}
                  title={`Pending slot (${run.modelProfile || 'Unknown'}) — click to attach result`}
                  className="group/slot relative w-16 h-16 shrink-0 rounded-lg border border-dashed border-zinc-600 bg-zinc-900/70 hover:border-amber-400 hover:bg-amber-500/10 transition-all cursor-pointer flex flex-col items-center justify-center p-1 text-center"
                >
                  <input
                    type="file"
                    accept="image/*,.jxl"
                    className="hidden"
                    onChange={async e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        await attachAsset(file, run.id, run.promptId, run.projectId);
                        toast.success('Attached result to queued slot');
                      } catch (err: any) {
                        toast.error(`Error: ${err.message}`);
                      } finally {
                        e.target.value = '';
                      }
                    }}
                  />
                  <Upload className="w-3.5 h-3.5 text-zinc-400 group-hover/slot:text-amber-300" />
                  <span className="text-[8px] font-mono text-zinc-400 group-hover/slot:text-amber-200 truncate w-full mt-0.5">
                    {run.modelProfile ? run.modelProfile.split(' ')[0] : 'Attach'}
                  </span>
                  <button
                    type="button"
                    onClick={async e => {
                      e.preventDefault();
                      e.stopPropagation();
                      await deleteRun(run.id);
                      toast.success('Removed pending slot');
                    }}
                    title="Remove pending slot"
                    className="absolute -top-1 -right-1 p-1 md:p-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-rose-400 opacity-100 md:opacity-0 md:group-hover/slot:opacity-100 transition-opacity cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </label>
              ))}

              {/* Attached Image Thumbnails */}
              {promptAssets.map(asset => {
                const run = runs.find(r => r.id === asset.runId);

                return (
                  <div
                    key={asset.id}
                    onClick={() => setSelectedAsset(asset)}
                    className="group/thumb relative w-16 h-16 shrink-0 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 hover:border-zinc-500 transition-all cursor-pointer shadow-sm flex items-center justify-center"
                  >
                    <BlobImage
                      blob={asset.thumbnailBlob}
                      alt="Thumbnail"
                      className="w-full h-full object-cover"
                    />

                    {/* Star badge */}
                    {asset.isFavorite && (
                      <span className="absolute top-1 right-1 p-0.5 rounded-full bg-black/70">
                        <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                      </span>
                    )}

                    {/* Hover restore overlay */}
                    {run && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          restoreRunIntoEditor(run);
                          toast.success('Prompt & controls restored from this image');
                        }}
                        title="Restore exact prompt controls used for this image"
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity text-zinc-200 hover:text-white"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
