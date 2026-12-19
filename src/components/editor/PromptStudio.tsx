import React from 'react';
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
import { Button } from '@/components/ui/button';
import {
  Plus,
  Save,
  Check,
  ChevronLeft,
  Sparkles,
  Eye,
  PanelRight,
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
    variables,
    isDirty,
    addElement,
    updateElement,
    removeElement,
    toggleElement,
    reorderElements,
    setControlValue,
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
  } = useUIStore();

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
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800/80 bg-zinc-900/50 gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setPrimaryView('browser')}
            className="text-xs h-7.5 px-2.5"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Browser
          </Button>

          <div className="h-4 w-px bg-zinc-800 hidden sm:block" />

          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-xs font-bold text-zinc-100 truncate">{activePrompt.name}</h2>
            {isDirty ? (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
                Unsaved
              </span>
            ) : (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 flex items-center gap-1">
                <Check className="w-2.5 h-2.5 text-emerald-400" /> Saved
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant={isDirty ? 'primary' : 'secondary'}
            onClick={handleManualSave}
            className="text-xs h-7.5 px-3"
          >
            <Save className="w-3.5 h-3.5 mr-1" />
            Save
          </Button>

          <button
            type="button"
            onClick={toggleStudioPreview}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer hidden lg:block ${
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

      {/* Main Studio Body: Resizable Split with Persistence */}
      <div className="flex-1 overflow-hidden">
        {showStudioPreview ? (
          <ResizablePanelGroup
            direction="horizontal"
            autoSaveId="ps2-studio-panels"
            className="h-full w-full"
          >
            <ResizablePanel defaultSize={65} minSize={40} style={{ overflow: 'hidden' }}>
              <div className="h-full w-full overflow-y-auto">
                {StructuralBlocksContent}
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={35} minSize={25} style={{ overflow: 'hidden' }}>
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
