import React, { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { usePromptStore } from '@/stores/promptStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useUIStore } from '@/stores/uiStore';
import { StructuralElementCard } from './StructuralElementCard';
import { PreviewPanel } from './PreviewPanel';
import { MiniGalleryStrip } from '@/components/gallery/MiniGalleryStrip';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { Button } from '@/components/ui/button';
import {
  Plus,
  Save,
  Check,
  ChevronLeft,
  Sparkles,
  PanelRight,
  Undo2,
  Redo2,
  History,
  Bookmark,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export function PromptStudio() {
  const {
    structure,
    controlValues,
    starredControls,
    starredTextBoxes,
    collapsedCards,
    temporarilyUnlinkedElements,
    controlPresets,
    variables,
    past,
    future,
    isDirty,
    addElement,
    updateElement,
    removeElement,
    toggleElement,
    reorderElements,
    undo,
    redo,
    setControlValue,
    saveControlPreset,
    loadControlPreset,
    deleteControlPreset,
    toggleStarControl,
    toggleStarTextBox,
    toggleCardCollapse,
    linkElementToVariable,
    toggleTemporarilyUnlink,
    savePromptNow,
  } = usePromptStore();

  const { selectedPromptId, prompts } = useWorkspaceStore();
  const {
    setPrimaryView,
    showStudioPreview,
    toggleStudioPreview,
    showMiniGallery,
    setIsVersionHistoryOpen,
  } = useUIStore();

  const [presetName, setPresetName] = useState('');
  const [mobileStudioTab, setMobileStudioTab] = useState<'blocks' | 'preview'>('blocks');
  const isDesktop = useIsDesktop();

  // Undo/Redo keyboard shortcuts (skipped when typing inside inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const handleSavePreset = () => {
    if (!presetName.trim()) return;
    saveControlPreset(presetName.trim());
    toast.success(`Saved preset "${presetName.trim()}"`);
    setPresetName('');
  };

  const activePrompt = prompts.find(p => p.id === selectedPromptId);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = structure.findIndex(item => item.id === active.id);
      const newIndex = structure.findIndex(item => item.id === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        reorderElements(oldIndex, newIndex);
      }
    }
  };

  const handleManualSave = async () => {
    await savePromptNow();
    toast.success('Prompt structure saved');
  };

  if (!activePrompt) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center text-zinc-500 bg-zinc-950">
        <Sparkles className="w-10 h-10 mb-3 opacity-20 text-zinc-400" />
        <h3 className="text-base font-semibold text-zinc-300 mb-1">No Prompt Selected</h3>
        <p className="text-xs max-w-sm text-zinc-500 mb-4">
          Select or create a prompt to start editing its structural blocks.
        </p>
        <Button variant="secondary" size="sm" onClick={() => setPrimaryView('browser')}>
          <ChevronLeft className="w-4 h-4 mr-1" /> Return to Browser
        </Button>
      </div>
    );
  }

  const StructuralBlocksContent = (
    <div className="p-4 sm:p-5 space-y-3.5 max-w-4xl mx-auto">
      {/* Control Presets Bar */}
      <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-zinc-900/50 border border-zinc-800/80">
        <span className="text-[11px] font-medium text-zinc-400 flex items-center gap-1 shrink-0">
          <Bookmark className="w-3.5 h-3.5 text-zinc-400" /> Presets:
        </span>
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          {controlPresets.map(preset => (
            <div
              key={preset.id}
              className="flex items-center rounded-md bg-zinc-950 border border-zinc-800 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => {
                  loadControlPreset(preset.id);
                  toast.success(`Applied preset "${preset.name}"`);
                }}
                className="px-2 py-0.5 text-[11px] text-zinc-200 hover:bg-zinc-800 cursor-pointer"
              >
                {preset.name}
              </button>
              <button
                type="button"
                title={`Delete preset ${preset.name}`}
                onClick={() => deleteControlPreset(preset.id)}
                className="px-1 py-0.5 text-zinc-500 hover:text-red-400 hover:bg-zinc-900 cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            type="text"
            value={presetName}
            onChange={e => setPresetName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleSavePreset();
            }}
            placeholder="Preset name..."
            className="w-28 px-2 py-1 rounded-md bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          />
          <Button size="xs" variant="secondary" onClick={handleSavePreset} disabled={!presetName.trim()} className="h-6 text-[11px]">
            Save Preset
          </Button>
        </div>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={structure.map(e => e.id)} strategy={verticalListSortingStrategy}>
          {structure.map(element => (
            <StructuralElementCard
              key={element.id}
              element={element}
              onUpdate={updates => updateElement(element.id, updates)}
              onDelete={() => removeElement(element.id)}
              onToggle={() => toggleElement(element.id)}
              controlValues={controlValues}
              onControlChange={setControlValue}
              starredControls={starredControls[element.id] || []}
              onToggleStarControl={name => toggleStarControl(element.id, name)}
              isTextBoxStarred={starredTextBoxes.includes(element.id)}
              onToggleStarTextBox={() => toggleStarTextBox(element.id)}
              isCollapsedText={collapsedCards[element.id]?.text || false}
              isCollapsedControls={collapsedCards[element.id]?.controls || false}
              onToggleCollapse={part => toggleCardCollapse(element.id, part)}
              isTemporarilyUnlinked={temporarilyUnlinkedElements.includes(element.id)}
              onToggleTemporarilyUnlink={() => toggleTemporarilyUnlink(element.id)}
              variables={variables}
              onLinkVariable={vName => linkElementToVariable(element.id, vName)}
            />
          ))}
        </SortableContext>
      </DndContext>

      {/* Quick Add Presets Bar */}
      <div className="pt-3 border-t border-zinc-800/60 flex flex-wrap gap-2 items-center justify-between">
        <span className="text-xs text-zinc-400 font-medium flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-zinc-300" /> Add Block:
        </span>
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="xs"
            variant="secondary"
            onClick={() =>
              addElement({
                name: 'Subject & Pose',
                content: '{{text:Subject:A high-fashion model}}, {{select:Pose:standing confident|looking over shoulder|sitting relaxed}}',
              })
            }
          >
            + Subject
          </Button>
          <Button
            size="xs"
            variant="secondary"
            onClick={() =>
              addElement({
                name: 'Lighting & Mood',
                content: '{{select:Lighting:volumetric golden hour sun|moody studio rim light|dark neon shadows}}, {{slider:Haze:60:0:100}}% fog',
              })
            }
          >
            + Lighting
          </Button>
          <Button
            size="xs"
            variant="secondary"
            onClick={() =>
              addElement({
                name: 'Camera & Optics',
                content: 'shot on 50mm f/1.2 lens, shallow depth of field, sharp focus, 8k resolution',
              })
            }
          >
            + Optics
          </Button>
          <Button
            size="xs"
            variant="secondary"
            onClick={() =>
              addElement({
                name: 'Negative Restrictions',
                content: '{{toggle:Enable Negative}}blurry, bad anatomy, deformed hands, watermark, low quality{{/toggle:Enable Negative}}',
              })
            }
          >
            + Negative
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => addElement({ name: 'Custom Section' })}
          >
            + Custom
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full w-full flex flex-col bg-zinc-950 overflow-hidden">
      {/* Studio Top Navigation Bar */}
      <div className="flex items-center justify-between px-3 md:px-4 py-2 border-b border-zinc-800/80 bg-zinc-900/50 gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setPrimaryView('browser')}
            aria-label="Back to Browser"
            className="text-xs h-8 px-2 md:px-2.5 shrink-0"
          >
            <ChevronLeft className="w-4 h-4 md:mr-1" />
            <span className="hidden md:inline">Back to Browser</span>
          </Button>

          <div className="h-4 w-px bg-zinc-800 hidden sm:block" />

          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-xs font-bold text-zinc-100 truncate">{activePrompt.name}</h2>
            {isDirty ? (
              <span className="hidden sm:inline text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 shrink-0">
                Unsaved
              </span>
            ) : (
              <span className="hidden sm:flex text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 items-center gap-1 shrink-0">
                <Check className="w-2.5 h-2.5 text-emerald-400" /> Saved
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-2 md:p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="p-2 md:p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsVersionHistoryOpen(true)}
            title="Version History & Snapshots"
            aria-label="Version History"
            className="p-2 md:p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
          </button>

          <Button
            size="sm"
            variant={isDirty ? 'primary' : 'secondary'}
            onClick={handleManualSave}
            aria-label="Save prompt structure"
            className="text-xs h-8 px-2.5 md:px-3"
          >
            <Save className="w-3.5 h-3.5 sm:mr-1" />
            <span className="hidden sm:inline">Save</span>
          </Button>

          <button
            type="button"
            onClick={toggleStudioPreview}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer hidden md:block ${
              showStudioPreview
                ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
                : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-200'
            }`}
            title={showStudioPreview ? 'Hide Output Preview' : 'Show Output Preview'}
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Blocks / Preview Segmented Switcher */}
      <div className="md:hidden grid grid-cols-2 gap-1 p-1.5 bg-zinc-950 border-b border-zinc-800/80 shrink-0">
        <button
          type="button"
          onClick={() => setMobileStudioTab('blocks')}
          className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            mobileStudioTab === 'blocks'
              ? 'bg-zinc-100 text-zinc-950 font-semibold'
              : 'text-zinc-400 hover:text-zinc-200 bg-zinc-900/60'
          }`}
        >
          Blocks ({structure.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileStudioTab('preview')}
          className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            mobileStudioTab === 'preview'
              ? 'bg-zinc-100 text-zinc-950 font-semibold'
              : 'text-zinc-400 hover:text-zinc-200 bg-zinc-900/60'
          }`}
        >
          Preview & Copy
        </button>
      </div>

      {/* Main Studio Body */}
      <div className="flex-1 overflow-hidden">
        {!isDesktop ? (
          mobileStudioTab === 'blocks' ? (
            <div className="h-full w-full overflow-y-auto">
              {StructuralBlocksContent}
            </div>
          ) : (
            <div className="h-full w-full overflow-hidden">
              <PreviewPanel />
            </div>
          )
        ) : showStudioPreview ? (
          <ResizablePanelGroup
            direction="horizontal"
            autoSaveId="ps2-studio-panels-v2"
            className="h-full w-full"
          >
            <ResizablePanel
              id="studio-blocks-panel"
              order={1}
              defaultSize={65}
              minSize={40}
              style={{ overflow: 'hidden' }}
            >
              <div className="h-full w-full overflow-y-auto">
                {StructuralBlocksContent}
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle id="handle-studio-split" />
            <ResizablePanel
              id="studio-preview-panel"
              order={2}
              defaultSize={35}
              minSize={25}
              style={{ overflow: 'hidden' }}
            >
              <PreviewPanel />
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          /* Full width blocks editor */
          <div className="h-full w-full overflow-y-auto">
            {StructuralBlocksContent}
          </div>
        )}
      </div>

      {/* Docked Mini Gallery (if toggled visible) */}
      {showMiniGallery && <MiniGalleryStrip />}
    </div>
  );
}
