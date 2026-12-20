import React, { useState, useEffect } from 'react';
import { useGalleryStore } from '@/stores/galleryStore';
import { useUIStore } from '@/stores/uiStore';
import { embedMetadataInPNG } from '@/utils/imageMetadata';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BlobImage } from '@/components/ui/BlobImage';
import {
  X,
  Copy,
  Check,
  RotateCcw,
  Download,
  Star,
  Trash2,
  Calendar,
  Sparkles,
  Sliders,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';

export function AssetInspectorModal() {
  const {
    selectedAsset,
    setSelectedAsset,
    runs,
    deleteAsset,
    toggleFavoriteAsset,
    rateAsset,
    updateRunMetadata,
    restoreRunIntoEditor,
  } = useGalleryStore();

  const { setPrimaryView } = useUIStore();
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [seedDraft, setSeedDraft] = useState('');
  const [ratioDraft, setRatioDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');

  const run = selectedAsset ? runs.find(r => r.id === selectedAsset.runId) : undefined;

  useEffect(() => {
    setConfirmingDelete(false);
    setSeedDraft(run?.seed || '');
    setRatioDraft(run?.aspectRatio || '');
    setNotesDraft(run?.notes || '');
  }, [selectedAsset?.id, run?.seed, run?.aspectRatio, run?.notes]);

  useEffect(() => {
    if (!selectedAsset) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedAsset(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedAsset, setSelectedAsset]);

  if (!selectedAsset) return null;

  const handleCopyPrompt = async () => {
    if (!run?.renderedPrompt) return;
    try {
      await navigator.clipboard.writeText(run.renderedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      confetti({ particleCount: 20, spread: 30 });
      toast.success('Prompt copied to clipboard');
    } catch {
      toast.error('Failed to copy');
    }
  };

  const handleRestoreToEditor = async () => {
    if (!run) return;
    await restoreRunIntoEditor(run);
    setSelectedAsset(null);
    setPrimaryView('studio');
    toast.success(`Prompt "${run.promptName}" recipe restored to editor`);
  };

  const handleDownloadWithMetadata = async () => {
    if (!run) return;
    try {
      setIsExporting(true);
      const metadataPayload = {
        prompt: run.renderedPrompt,
        promptName: run.promptName,
        projectName: run.projectName,
        modelProfile: run.modelProfile,
        controlValues: run.controlValues,
        structure: run.structureSnapshot,
        exportedFrom: 'PromptStruct V2',
        timestamp: Date.now(),
      };

      let finalBlob: Blob = selectedAsset.originalBlob;
      let filename = `${run.promptName.replace(/\s+/g, '_')}_${Date.now()}.png`;

      if (selectedAsset.mimeType.includes('png')) {
        finalBlob = await embedMetadataInPNG(selectedAsset.originalBlob, metadataPayload);
      } else {
        filename = `${run.promptName.replace(/\s+/g, '_')}_${Date.now()}.webp`;
      }

      const a = document.createElement('a');
      a.href = URL.createObjectURL(finalBlob);
      a.download = filename;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success('Image downloaded with embedded prompt recipe');
    } catch (err: any) {
      toast.error(`Download failed: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveDetails = async () => {
    if (!run) return;
    await updateRunMetadata(run.id, {
      seed: seedDraft.trim() || undefined,
      aspectRatio: ratioDraft.trim() || undefined,
      notes: notesDraft.trim() || undefined,
    });
    toast.success('Run details saved');
  };

  const handleConfirmDelete = async () => {
    await deleteAsset(selectedAsset.id);
    setSelectedAsset(null);
    setConfirmingDelete(false);
    toast.success('Image deleted');
  };

  return (
    <div
      data-testid="asset-inspector-backdrop"
      onClick={e => {
        if (e.target === e.currentTarget) setSelectedAsset(null);
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 animate-in fade-in duration-200"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={run?.promptName || 'Asset Inspector'}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-5xl max-h-[92vh] md:h-[90vh] flex flex-col md:flex-row overflow-y-auto md:overflow-hidden shadow-2xl"
      >
        {/* Left Side: High-Res Image View */}
        <div className="min-h-[240px] max-h-[42vh] md:max-h-none md:min-h-0 md:flex-1 shrink-0 bg-black/90 flex items-center justify-center p-4 relative overflow-hidden">
          <BlobImage
            blob={selectedAsset.originalBlob}
            alt={run?.promptName || 'Selected generation'}
            className="max-h-full max-w-full object-contain rounded-lg shadow-lg mx-auto"
          />

          {/* Floating Actions on Image */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleFavoriteAsset(selectedAsset.id)}
              className={`p-2 rounded-full backdrop-blur-md transition-all cursor-pointer ${
                selectedAsset.isFavorite
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  : 'bg-black/60 text-zinc-300 hover:text-amber-300'
              }`}
              title="Toggle Favorite"
            >
              <Star className={`w-4 h-4 ${selectedAsset.isFavorite ? 'fill-amber-400' : ''}`} />
            </button>
            <span className="text-xs font-mono px-2 py-1 rounded-full bg-black/60 backdrop-blur-md text-zinc-300 border border-white/10">
              {selectedAsset.width} × {selectedAsset.height} px
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSelectedAsset(null)}
            aria-label="Close Inspector"
            className="md:hidden absolute top-3 right-3 p-2 rounded-full bg-black/70 text-zinc-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Right Side: Metadata Panel */}
        <div className="w-full md:w-96 border-t md:border-t-0 md:border-l border-zinc-800 bg-zinc-900 flex flex-col justify-between md:overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-zinc-100 truncate">{run?.promptName || 'Generation Snapshot'}</h3>
              <p className="text-[11px] text-zinc-400 truncate">{run?.projectName || 'Workspace'}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedAsset(null)}
              aria-label="Close Inspector"
              className="hidden md:block p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Model Profile & Date */}
            <div className="flex flex-wrap items-center gap-2">
              {run?.modelProfile && (
                <Badge variant="secondary" className="text-xs font-mono">
                  {run.modelProfile}
                </Badge>
              )}
              {run?.createdAt && (
                <span className="text-[11px] text-zinc-400 flex items-center gap-1 font-mono">
                  <Calendar className="w-3 h-3" />
                  {new Date(run.createdAt).toLocaleDateString()} {new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>

            {/* Star Rating */}
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
              <span className="text-[11px] font-medium text-zinc-400">Rating</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    title={`Rate ${star} stars`}
                    onClick={() => rateAsset(selectedAsset.id, selectedAsset.rating === star ? 0 : star)}
                    className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        (selectedAsset.rating || 0) >= star
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-zinc-600 hover:text-amber-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Editable Run Metadata (Seed, Aspect Ratio, Notes) */}
            {run && (
              <div className="space-y-2 p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] font-medium text-zinc-400">Seed</span>
                    <input
                      aria-label="Seed"
                      type="text"
                      value={seedDraft}
                      onChange={e => setSeedDraft(e.target.value)}
                      placeholder="e.g. 4242"
                      className="w-full px-2 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-medium text-zinc-400">Aspect Ratio</span>
                    <input
                      aria-label="Aspect Ratio"
                      type="text"
                      value={ratioDraft}
                      onChange={e => setRatioDraft(e.target.value)}
                      placeholder="e.g. 16:9"
                      className="w-full px-2 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-[10px] font-medium text-zinc-400">Notes</span>
                  <textarea
                    aria-label="Notes"
                    rows={2}
                    value={notesDraft}
                    onChange={e => setNotesDraft(e.target.value)}
                    placeholder="What worked or needs tweaking..."
                    className="w-full px-2 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500 resize-y"
                  />
                </label>
                <div className="flex justify-end">
                  <Button size="xs" variant="secondary" onClick={handleSaveDetails} className="h-6 text-[11px]">
                    Save Details
                  </Button>
                </div>
              </div>
            )}

            {/* Prompt Text */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-zinc-300" /> Prompt Used
                </span>
                <Button size="xs" variant="ghost" onClick={handleCopyPrompt} className="h-6 text-[11px]">
                  {copied ? <Check className="w-3 h-3 text-emerald-400 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-200 whitespace-pre-wrap leading-relaxed select-all max-h-48 overflow-y-auto">
                {run?.renderedPrompt || 'No prompt recorded'}
              </div>
            </div>

            {/* Control Recipe */}
            {run?.controlValues && Object.keys(run.controlValues).length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-zinc-300" /> Control Recipe
                </span>
                <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-zinc-950 border border-zinc-800">
                  {Object.entries(run.controlValues).map(([key, val]) => (
                    <div key={key} className="text-[11px] p-1.5 rounded bg-zinc-900 border border-zinc-800">
                      <div className="text-zinc-400 font-medium truncate">{key}:</div>
                      <div className="text-zinc-200 font-mono truncate">{String(val)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="p-4 border-t border-zinc-800 bg-zinc-950/40 space-y-2 shrink-0">
            <Button
              variant="primary"
              size="md"
              onClick={handleRestoreToEditor}
              className="w-full text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Load into Editor & Iterate
            </Button>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownloadWithMetadata}
                disabled={isExporting}
                className="w-full text-xs"
              >
                <Download className="w-3.5 h-3.5 mr-1.5 text-zinc-300" />
                Save with Recipe
              </Button>

              {confirmingDelete ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleConfirmDelete}
                    className="w-full text-[11px]"
                  >
                    Confirm Delete
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setConfirmingDelete(false)}
                    className="w-full text-[11px]"
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmingDelete(true)}
                  className="w-full text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                  Delete
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
