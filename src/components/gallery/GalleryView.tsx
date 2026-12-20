import React, { useState, useMemo } from 'react';
import { useGalleryStore } from '@/stores/galleryStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useUIStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BlobImage } from '@/components/ui/BlobImage';
import {
  Image as ImageIcon,
  Star,
  Search,
  Columns,
  Upload,
  Check,
  Sparkles,
  Clock,
  Copy,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

export function GalleryView() {
  const {
    assets,
    runs,
    activeFilter,
    setFilter,
    setSelectedAsset,
    toggleCompareAsset,
    compareAssetIds,
    clearCompare,
    toggleFavoriteAsset,
    attachAsset,
    deleteRun,
    clearPendingRuns,
    restoreRunIntoEditor,
    seedSampleGalleryData,
  } = useGalleryStore();

  const { projects } = useWorkspaceStore();
  const { showGalleryFilters, setPrimaryView } = useUIStore();
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [dragOverRunId, setDragOverRunId] = useState<string | null>(null);

  const attachedRunIds = useMemo(() => new Set(assets.map(a => a.runId)), [assets]);

  const pendingRuns = useMemo(() => {
    return runs.filter(run => {
      if (attachedRunIds.has(run.id)) return false;
      if (activeFilter.projectId && run.projectId !== activeFilter.projectId) return false;
      if (activeFilter.promptId && run.promptId !== activeFilter.promptId) return false;

      if (activeFilter.searchQuery) {
        const q = activeFilter.searchQuery.toLowerCase();
        const matchPrompt = run.renderedPrompt.toLowerCase().includes(q);
        const matchName = run.promptName.toLowerCase().includes(q);
        const matchModel = run.modelProfile?.toLowerCase().includes(q);
        if (!matchPrompt && !matchName && !matchModel) return false;
      }

      return true;
    });
  }, [runs, attachedRunIds, activeFilter]);

  const totalPendingCount = useMemo(
    () => runs.filter(run => !attachedRunIds.has(run.id)).length,
    [runs, attachedRunIds]
  );

  const filteredAssets = useMemo(() => {
    if (activeFilter.onlyPending) return [];
    return assets.filter(asset => {
      if (activeFilter.projectId && asset.projectId !== activeFilter.projectId) return false;
      if (activeFilter.promptId && asset.promptId !== activeFilter.promptId) return false;
      if (activeFilter.onlyFavorites && !asset.isFavorite) return false;

      if (activeFilter.searchQuery) {
        const q = activeFilter.searchQuery.toLowerCase();
        const relatedRun = runs.find(r => r.id === asset.runId);
        const matchPrompt = relatedRun?.renderedPrompt.toLowerCase().includes(q);
        const matchName = relatedRun?.promptName.toLowerCase().includes(q);
        if (!matchPrompt && !matchName) return false;
      }

      return true;
    });
  }, [assets, runs, activeFilter]);

  const showPendingSection = pendingRuns.length > 0 && !activeFilter.onlyFavorites;

  const handleAttachToRun = async (file: File, runId: string, promptId: string, projectId: string) => {
    try {
      await attachAsset(file, runId, promptId, projectId);
      toast.success('Result attached to queued prompt!');
    } catch (err: any) {
      toast.error(`Error attaching image: ${err.message}`);
    }
  };

  const handleCopyRunPrompt = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Queued prompt copied');
    } catch {
      toast.error('Failed to copy');
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);

    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length === 0) return;

    for (const file of files) {
      try {
        await attachAsset(file);
      } catch (err: any) {
        toast.error(`Error importing ${file.name}: ${err.message}`);
      }
    }
    toast.success(`Imported ${files.length} image(s) into gallery`);
  };

  return (
    <div
      onDragOver={e => { e.preventDefault(); setIsDraggingOver(true); }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={handleDrop}
      className={`h-full flex flex-col bg-zinc-950 relative overflow-hidden ${
        isDraggingOver ? 'ring-2 ring-zinc-500 ring-inset bg-zinc-900/40' : ''
      }`}
    >
      {/* Drag overlay notice */}
      {isDraggingOver && (
        <div className="absolute inset-0 z-40 bg-zinc-950/85 backdrop-blur-xs flex flex-col items-center justify-center pointer-events-none">
          <Upload className="w-12 h-12 text-zinc-300 mb-2 animate-bounce" />
          <h3 className="text-base font-bold text-white">Drop images to add to Gallery</h3>
          <p className="text-xs text-zinc-400">Extracts prompt metadata automatically</p>
        </div>
      )}

      {/* Gallery Filter Header (Conditionally rendered via showGalleryFilters) */}
      {showGalleryFilters && (
        <div className="p-3 border-b border-zinc-800 bg-zinc-900/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-zinc-400" />
              <h2 className="text-xs font-bold text-zinc-100">Visual Gallery</h2>
              <Badge variant="secondary" className="text-[10px]">
                {filteredAssets.length} {filteredAssets.length === 1 ? 'image' : 'images'}
              </Badge>
            </div>

            {/* Quick Filter: Favorites */}
            <button
              type="button"
              onClick={() =>
                setFilter({
                  onlyFavorites: !activeFilter.onlyFavorites,
                  onlyPending: false,
                })
              }
              className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border ${
                activeFilter.onlyFavorites
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${activeFilter.onlyFavorites ? 'fill-amber-400' : ''}`} />
              Favorites
            </button>

            {/* Quick Filter: Pending Placeholders */}
            <button
              type="button"
              onClick={() =>
                setFilter({
                  onlyPending: !activeFilter.onlyPending,
                  onlyFavorites: false,
                })
              }
              className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border ${
                activeFilter.onlyPending
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Show queued prompts waiting for generated images"
            >
              <Clock className="w-3.5 h-3.5" />
              Pending
              {totalPendingCount > 0 && (
                <span className="text-[10px] font-mono px-1 rounded bg-zinc-800 text-zinc-200">
                  {totalPendingCount}
                </span>
              )}
            </button>
          </div>

          {/* Project Selector & Search */}
          <div className="flex items-center gap-2 flex-1 max-w-md justify-end">
            <select
              value={activeFilter.projectId || ''}
              onChange={e => setFilter({ projectId: e.target.value || null })}
              className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
            >
              <option value="">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
              <input
                type="text"
                value={activeFilter.searchQuery}
                onChange={e => setFilter({ searchQuery: e.target.value })}
                placeholder="Search prompt text..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* Gallery Main Container */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-6">
        {/* Pending Placeholders Queue Section */}
        {showPendingSection && (
          <section className="w-full max-w-7xl mx-auto space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-zinc-200">
                  Pending Results Queue
                </h3>
                <Badge variant="secondary" className="text-[10px] font-mono">
                  {pendingRuns.length} waiting
                </Badge>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (confirm(`Remove all ${pendingRuns.length} pending placeholders?`)) {
                    await clearPendingRuns();
                    toast.success('Cleared pending queue');
                  }
                }}
                className="text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                Clear Queue
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
              {pendingRuns.map(run => {
                const isCardDragOver = dragOverRunId === run.id;
                return (
                  <div
                    key={run.id}
                    onDragOver={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragOverRunId(run.id);
                    }}
                    onDragLeave={e => {
                      e.stopPropagation();
                      setDragOverRunId(null);
                    }}
                    onDrop={async e => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragOverRunId(null);
                      setIsDraggingOver(false);
                      const file = Array.from(e.dataTransfer.files).find(f => f.type.startsWith('image/'));
                      if (file) {
                        await handleAttachToRun(file, run.id, run.promptId, run.projectId);
                      }
                    }}
                    className={`group/pending relative rounded-xl border border-dashed overflow-hidden transition-all flex flex-col ${
                      isCardDragOver
                        ? 'border-amber-400 bg-amber-500/10 ring-2 ring-amber-500/30'
                        : 'border-zinc-700 bg-zinc-900/40 hover:border-zinc-500'
                    }`}
                  >
                    {/* Dashed Placeholder Drop Slot */}
                    <label className="aspect-square w-full flex flex-col items-center justify-center p-3 text-center cursor-pointer relative bg-zinc-950/60 hover:bg-zinc-900/60 transition-colors">
                      <input
                        type="file"
                        accept="image/*,.jxl"
                        className="hidden"
                        onChange={async e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            await handleAttachToRun(file, run.id, run.promptId, run.projectId);
                          }
                          e.target.value = '';
                        }}
                      />
                      <Upload className="w-6 h-6 text-zinc-500 group-hover/pending:text-zinc-200 mb-2 transition-colors" />
                      <span className="text-[11px] font-medium text-zinc-300">
                        {isCardDragOver ? 'Drop to attach' : 'Attach Result'}
                      </span>
                      <span className="text-[9px] text-zinc-500 mt-0.5">
                        Click or drop image
                      </span>

                      {/* Model badge */}
                      {run.modelProfile && (
                        <span className="absolute bottom-2 left-2 text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-900/90 text-zinc-300 border border-zinc-700/80">
                          {run.modelProfile}
                        </span>
                      )}

                      {/* Dismiss button */}
                      <button
                        type="button"
                        onClick={async e => {
                          e.preventDefault();
                          e.stopPropagation();
                          await deleteRun(run.id);
                          toast.success('Pending placeholder removed');
                        }}
                        className="absolute top-2 right-2 p-1.5 md:p-1 rounded-md bg-black/70 text-zinc-300 hover:text-rose-400 opacity-100 md:opacity-0 md:group-hover/pending:opacity-100 transition-opacity cursor-pointer"
                        title="Remove placeholder"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </label>

                    {/* Placeholder Details & Quick Actions */}
                    <div className="p-2.5 space-y-1.5 border-t border-zinc-800/70 bg-zinc-900/70 flex-1 flex flex-col justify-between">
                      <div className="space-y-0.5">
                        <div className="text-[11px] font-semibold text-zinc-200 truncate">
                          {run.promptName}
                        </div>
                        <p className="text-[10px] text-zinc-400 line-clamp-2 leading-relaxed">
                          {run.renderedPrompt || 'Empty prompt'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-[10px] text-zinc-500">
                        <span className="font-mono">
                          {new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyRunPrompt(run.renderedPrompt)}
                            className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                            title="Copy queued prompt"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await restoreRunIntoEditor(run);
                              setPrimaryView('browser');
                              toast.success('Restored queued prompt into editor');
                            }}
                            className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                            title="Restore controls into editor"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activeFilter.onlyPending && pendingRuns.length === 0 ? (
          <div className="flex-1 min-h-[40vh] flex flex-col items-center justify-center text-center text-zinc-500 p-6 max-w-md mx-auto my-auto">
            <Clock className="w-10 h-10 mb-3 opacity-25 text-zinc-400" />
            <h3 className="text-sm font-semibold text-zinc-200 mb-1">No Pending Placeholders</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Copy a prompt or click <span className="text-zinc-200 font-medium">Queue Placeholder for Later</span> in the preview panel to save slots for queued generations in Gemini or other tools.
            </p>
          </div>
        ) : !activeFilter.onlyPending && filteredAssets.length === 0 && !showPendingSection ? (
          <div className="flex-1 min-h-[50vh] flex flex-col items-center justify-center text-center text-zinc-500 p-6 max-w-md mx-auto my-auto">
            <ImageIcon className="w-12 h-12 mb-3.5 opacity-25 text-zinc-400 mx-auto" />
            <h3 className="text-sm font-semibold text-zinc-200 mb-1.5 text-center">Visual Gallery is Empty</h3>
            <p className="text-xs max-w-sm text-zinc-400 mb-5 leading-relaxed text-center">
              Copy a prompt in the quick-use view, test it in your generator, and press <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[11px]">Ctrl+V</kbd> or load the example AI generation runs.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button
                size="sm"
                variant="primary"
                onClick={async () => {
                  await seedSampleGalleryData();
                  toast.success('Loaded showcase AI generation examples!');
                }}
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Load Showcase Examples
              </Button>
              <label className="cursor-pointer">
                <input
                  type="file"
                  multiple
                  accept="image/*,.jxl"
                  onChange={async e => {
                    const files = Array.from(e.target.files || []);
                    for (const f of files) await attachAsset(f);
                    toast.success(`Imported ${files.length} images`);
                  }}
                  className="hidden"
                />
                <Button size="sm" variant="secondary" type="button" className="pointer-events-none">
                  <Upload className="w-3.5 h-3.5 mr-1.5" /> Upload Images
                </Button>
              </label>
            </div>
          </div>
        ) : filteredAssets.length > 0 ? (
          <div className="w-full max-w-7xl mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
              {filteredAssets.map(asset => {
                const run = runs.find(r => r.id === asset.runId);
                const isComparing = compareAssetIds.includes(asset.id);

                return (
                  <div
                    key={asset.id}
                    onClick={() => setSelectedAsset(asset)}
                    className={`group/card relative rounded-xl overflow-hidden bg-zinc-900 border transition-all duration-150 cursor-pointer ${
                      isComparing
                        ? 'border-zinc-400 ring-2 ring-zinc-500/40 shadow-lg'
                        : 'border-zinc-800/80 hover:border-zinc-600 hover:shadow-md'
                    }`}
                  >
                    <div className="aspect-square w-full bg-zinc-950 overflow-hidden relative flex items-center justify-center">
                      <BlobImage
                        blob={asset.thumbnailBlob}
                        alt={run?.promptName || 'Generation result'}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover/card:scale-105"
                      />

                      {/* Compare Checkbox */}
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          toggleCompareAsset(asset.id);
                        }}
                        title="Select for side-by-side prompt diff comparison"
                        className={`absolute top-2 left-2 p-1.5 md:p-1 rounded-md backdrop-blur-md transition-all cursor-pointer ${
                          isComparing
                            ? 'bg-zinc-100 text-zinc-950 font-bold'
                            : 'bg-black/60 text-zinc-200 opacity-100 md:opacity-0 md:group-hover/card:opacity-100 hover:bg-black/80'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </button>

                      {/* Favorite Star */}
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          toggleFavoriteAsset(asset.id);
                        }}
                        className={`absolute top-2 right-2 p-1.5 md:p-1 rounded-md backdrop-blur-md transition-all cursor-pointer ${
                          asset.isFavorite
                            ? 'bg-black/70 text-amber-400'
                            : 'bg-black/60 text-zinc-300 opacity-100 md:opacity-0 md:group-hover/card:opacity-100 hover:text-amber-300'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${asset.isFavorite ? 'fill-amber-400' : ''}`} />
                      </button>

                      {/* Model Profile Tag */}
                      {run?.modelProfile && (
                        <span className="absolute bottom-2 left-2 text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-md text-zinc-300 border border-white/10">
                          {run.modelProfile}
                        </span>
                      )}
                    </div>

                    {/* Card Info */}
                    <div className="p-2.5 space-y-1 bg-zinc-900 border-t border-zinc-800/60">
                      <div className="text-[11px] font-semibold text-zinc-200 truncate">
                        {run?.promptName || 'Untitled'}
                      </div>
                      <p className="text-[10px] text-zinc-400 line-clamp-2 leading-relaxed">
                        {run?.renderedPrompt || 'No prompt logged'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Floating Compare Action Bar */}
      {compareAssetIds.length > 0 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 bg-zinc-900/95 backdrop-blur-md border border-zinc-700 rounded-full px-4 py-2 shadow-2xl flex items-center gap-3">
          <span className="text-xs font-semibold text-zinc-200">
            {compareAssetIds.length} {compareAssetIds.length === 1 ? 'image' : 'images'} selected
          </span>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              const firstAsset = assets.find(a => compareAssetIds.includes(a.id));
              if (firstAsset) setSelectedAsset(firstAsset);
            }}
            className="rounded-full text-xs h-7"
          >
            <Columns className="w-3.5 h-3.5 mr-1" /> Compare Prompts Side-by-Side
          </Button>
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer ml-1"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
