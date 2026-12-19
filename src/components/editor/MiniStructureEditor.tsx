import React from 'react';
import { usePromptStore } from '@/stores/promptStore';
import { parseControlSyntax } from '@/utils/syntaxParser';
import { DynamicControlsPanel } from './DynamicControlsPanel';
import { Switch } from '@/components/ui/switch';
import { Star } from 'lucide-react';

export function MiniStructureEditor() {
  const {
    structure,
    controlValues,
    starredControls,
    starredTextBoxes,
    setControlValue,
    toggleStarControl,
    toggleStarTextBox,
    updateElement,
    toggleElement,
    temporarilyUnlinkedElements,
    variables,
  } = usePromptStore();

  const elementsWithStars = structure.filter(elem => {
    const hasStarredControls = starredControls[elem.id]?.length > 0;
    const hasStarredText = starredTextBoxes.includes(elem.id);
    return hasStarredControls || hasStarredText;
  });

  if (elementsWithStars.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center text-zinc-500">
        <Star className="w-8 h-8 mb-2 opacity-30 text-amber-400" />
        <h4 className="text-xs font-semibold text-zinc-300 mb-1">No Starred Controls Yet</h4>
        <p className="text-[11px] max-w-xs text-zinc-400">
          In the full editor, star any control or text box (<Star className="w-3 h-3 inline text-amber-400" />) to pin it here for rapid tweaking without touching source blocks.
        </p>
      </div>
    );
  }

  return (
    <div className="p-3.5 space-y-3 overflow-y-auto max-h-full">
      <div className="flex items-center justify-between text-xs text-zinc-400 pb-1.5 border-b border-zinc-800">
        <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Quick-Use Variables
        </span>
        <span className="text-[10px] font-mono text-zinc-500">
          {elementsWithStars.length} {elementsWithStars.length === 1 ? 'block' : 'blocks'}
        </span>
      </div>

      {elementsWithStars.map(element => {
        const isLinked = Boolean(element.linkedVariable);
        const effectiveContent =
          isLinked && !temporarilyUnlinkedElements.includes(element.id)
            ? variables[element.linkedVariable!] ?? element.content
            : element.content;

        const allControls = parseControlSyntax(effectiveContent);
        const starredNames = starredControls[element.id] || [];
        const starredControlObjects = allControls.filter(c => starredNames.includes(c.element.name));
        const hasStarredText = starredTextBoxes.includes(element.id);

        return (
          <div
            key={element.id}
            className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 space-y-2.5 shadow-xs"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-200 truncate">{element.name}</span>
              <Switch checked={element.enabled} onCheckedChange={() => toggleElement(element.id)} />
            </div>

            {/* Starred Text Box */}
            {hasStarredText && (
              <div className="space-y-1">
                <div className="text-[10px] text-zinc-400 flex items-center justify-between">
                  <span>Pinned Template Text</span>
                  <button
                    type="button"
                    onClick={() => toggleStarTextBox(element.id)}
                    className="text-amber-400 hover:text-amber-300 text-[10px] cursor-pointer"
                  >
                    Unpin
                  </button>
                </div>
                <textarea
                  value={effectiveContent}
                  onChange={e => updateElement(element.id, { content: e.target.value })}
                  rows={2}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-zinc-200 resize-none focus:outline-none focus:ring-1 focus:ring-zinc-400"
                />
              </div>
            )}

            {/* Starred Dynamic Controls */}
            {starredControlObjects.length > 0 && (
              <DynamicControlsPanel
                elementId={element.id}
                controls={starredControlObjects}
                controlValues={controlValues}
                onControlChange={setControlValue}
                starredControls={starredNames}
                onToggleStar={name => toggleStarControl(element.id, name)}
                compact
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
