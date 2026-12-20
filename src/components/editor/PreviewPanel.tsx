import React, { useState } from 'react';
import { usePromptStore } from '@/stores/promptStore';
import { useGalleryStore } from '@/stores/galleryStore';
import { useUIStore } from '@/stores/uiStore';
import { TARGET_GENERATORS } from '@/constants/generators';
import { estimateTokenCount } from '@/utils/textSanitizer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Copy,
  Check,
  Sparkles,
  Upload,
  Clock,
  Dices,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';

export function PreviewPanel() {
  const { previewMode, setPreviewMode, getRenderedPrompt, rerollRandomControls } = usePromptStore();
  const { recordRun, attachAsset, assets, runs } = useGalleryStore();
  const { selectedGenerator, setSelectedGenerator, setPrimaryView } = useUIStore();

  const [copied, setCopied] = useState(false);
  const [isLoggingRun, setIsLoggingRun] = useState(false);
  const [seed, setSeed] = useState('');
  const [aspectRatio, setAspectRatio] = useState('');
  const [notes, setNotes] = useState('');

  const attachedRunIds = new Set(assets.map(a => a.runId));
  const pendingCount = runs.filter(r => !attachedRunIds.has(r.id)).length;

  const renderedPrompt = getRenderedPrompt();
  const tokenCount = estimateTokenCount(renderedPrompt);

  const handleCopy = async () => {
    if (!renderedPrompt) return;
    try {
      await navigator.clipboard.writeText(renderedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);

      confetti({
        particleCount: 20,
        spread: 35,
        origin: { y: 0.8 },
      });

      await recordRun(
        selectedGenerator,
        seed.trim() || undefined,
        aspectRatio.trim() || undefined,
        notes.trim() || undefined
      );
      toast.success(`Prompt copied & queued as placeholder (${selectedGenerator})`);
    } catch {
      toast.error('Failed to copy prompt');
    }
  };

  const handleRollAndCopy = async () => {
    const rolled = rerollRandomControls();
    const nextPrompt = getRenderedPrompt();
    if (!nextPrompt) return;
    try {
      await navigator.clipboard.writeText(nextPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      await recordRun(
        selectedGenerator,
        seed.trim() || undefined,
        aspectRatio.trim() || undefined,
        notes.trim() || undefined
      );
      const count = Object.keys(rolled).length;
      toast.success(
        count > 0
          ? `Rerolled ${count} random control(s) & copied`
          : 'Copied prompt (no {{random:...}} controls found)'
      );
    } catch {
      toast.error('Failed to copy prompt');
    }
  };

  const handleQueuePlaceholder = async () => {
    if (!renderedPrompt) return;
    try {
      setIsLoggingRun(true);
      await recordRun(
        selectedGenerator,
        seed.trim() || undefined,
        aspectRatio.trim() || undefined,
        notes.trim() || undefined
      );
      toast.success(`Added placeholder to Gallery queue (${selectedGenerator})`);
    } catch (err: any) {
      toast.error(`Failed to queue placeholder: ${err.message}`);
    } finally {
      setIsLoggingRun(false);
    }
  };

  const handleManualImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsLoggingRun(true);
      const run = await recordRun(selectedGenerator);
      await attachAsset(file, run.id);
      toast.success('Image attached & added to Gallery!');
    } catch (err: any) {
      toast.error(`Error attaching image: ${err.message}`);
    } finally {
      setIsLoggingRun(false);
      e.target.value = '';
    }
  };

  return (
    <div className="h-full flex flex-col bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-zinc-800/80 bg-zinc-900/40 gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-zinc-300" /> Output Preview
          </span>
          <Badge variant="secondary" className="text-[10px] font-mono">
            ~{tokenCount} tokens
          </Badge>
        </div>

        {/* Clean / Raw Switcher */}
        <div className="flex items-center rounded-lg bg-zinc-900 p-0.5 border border-zinc-800 text-[11px]">
          <button
            type="button"
            onClick={() => setPreviewMode('clean')}
            className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
              previewMode === 'clean'
                ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Clean
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('raw')}
            className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
              previewMode === 'raw'
                ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Raw
          </button>
        </div>
      </div>

      {/* Output Content Area */}
      <div className="flex-1 p-3 overflow-y-auto">
        <div className="h-full rounded-xl bg-zinc-900/60 border border-zinc-800 p-3.5 flex flex-col justify-between">
          <div className="flex-1 overflow-y-auto">
            {renderedPrompt ? (
              <pre className="text-xs font-mono text-zinc-100 whitespace-pre-wrap leading-relaxed select-all">
                {renderedPrompt}
              </pre>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-xs">
                No active content to preview. Enable at least one structural block.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Model Selector & Action Footer */}
      <div className="p-3 border-t border-zinc-800/80 bg-zinc-900/40 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-zinc-400 font-medium">Target Generator:</span>
          <select
            value={selectedGenerator}
            onChange={e => setSelectedGenerator(e.target.value)}
            aria-label="Target Generator"
            className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 font-medium focus:outline-none focus:ring-1 focus:ring-zinc-500"
          >
            {TARGET_GENERATORS.map(generator => (
              <option key={generator} value={generator}>
                {generator}
              </option>
            ))}
          </select>
        </div>

        {/* Optional Run Metadata */}
        <div className="grid grid-cols-2 gap-1.5">
          <input
            type="text"
            value={seed}
            onChange={e => setSeed(e.target.value)}
            placeholder="Seed (optional)"
            className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          />
          <input
            type="text"
            value={aspectRatio}
            onChange={e => setAspectRatio(e.target.value)}
            placeholder="Ratio (e.g. 16:9)"
            className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          />
        </div>
        <input
          type="text"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Run notes (optional)"
          className="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        />

        {/* Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="primary"
            size="md"
            onClick={handleCopy}
            disabled={!renderedPrompt}
            className="w-full text-xs"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-1 text-zinc-950" /> Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-1" /> Copy Clean Prompt
              </>
            )}
          </Button>

          <label className="cursor-pointer">
            <input
              type="file"
              accept="image/*,.jxl"
              onChange={handleManualImageUpload}
              className="hidden"
            />
            <Button
              variant="secondary"
              size="md"
              type="button"
              disabled={isLoggingRun}
              className="w-full text-xs pointer-events-none"
            >
              <Upload className="w-4 h-4 mr-1 text-zinc-300" />
              Attach Result
            </Button>
          </label>
        </div>

        {/* Explicit Roll & Queue Placeholder Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRollAndCopy}
            disabled={!renderedPrompt}
            className="text-[11px] h-7.5 shrink-0"
            title="Reroll {{random:...}} controls and copy prompt"
          >
            <Dices className="w-3.5 h-3.5 mr-1 text-zinc-300" />
            Roll & Copy
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleQueuePlaceholder}
            disabled={!renderedPrompt || isLoggingRun}
            className="flex-1 text-[11px] min-h-[34px] sm:h-7.5 border-dashed border-zinc-700 text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100 whitespace-nowrap"
            title="Save a pending slot in Gallery so you can attach the generated image later"
          >
            <Clock className="w-3.5 h-3.5 mr-1.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">Queue Placeholder for Later</span>
            <span className="sm:hidden">Queue Later</span>
          </Button>

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={() => setPrimaryView('gallery')}
              className="px-2.5 h-7.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 text-[11px] font-mono shrink-0 transition-colors cursor-pointer"
              title="Open Gallery to attach results to pending placeholders"
            >
              {pendingCount} pending
            </button>
          )}
        </div>

        <div className="hidden md:block text-[10px] text-center text-zinc-500">
          Tip: Press <kbd className="px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">Ctrl+V</kbd> anywhere to paste generated images directly
        </div>
      </div>
    </div>
  );
}
