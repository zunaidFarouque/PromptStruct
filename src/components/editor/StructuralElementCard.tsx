import React, { useState, useRef } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { StructuralElement } from '@/types';
import { parseControlSyntax } from '@/utils/syntaxParser';
import { DynamicControlsPanel } from './DynamicControlsPanel';
import { Switch } from '@/components/ui/switch';
import {
  GripVertical,
  Trash2,
  ChevronDown,
  ChevronRight,
  Star,
  Link as LinkIcon,
  Unlink,
  SlidersHorizontal,
  Plus,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StructuralElementCardProps {
  element: StructuralElement;
  onUpdate: (updates: Partial<StructuralElement>) => void;
  onDelete: () => void;
  onToggle: () => void;
  controlValues: Record<string, any>;
  onControlChange: (name: string, value: any) => void;
  starredControls: string[];
  onToggleStarControl: (controlName: string) => void;
  isTextBoxStarred: boolean;
  onToggleStarTextBox: () => void;
  isCollapsedText: boolean;
  isCollapsedControls: boolean;
  onToggleCollapse: (part: 'text' | 'controls') => void;
  isTemporarilyUnlinked: boolean;
  onToggleTemporarilyUnlink: () => void;
  variables: Record<string, string>;
  onLinkVariable: (variableName: string | undefined) => void;
}

export function StructuralElementCard({
  element,
  onUpdate,
  onDelete,
  onToggle,
  controlValues,
  onControlChange,
  starredControls,
  onToggleStarControl,
  isTextBoxStarred,
  onToggleStarTextBox,
  isCollapsedText,
  isCollapsedControls,
  onToggleCollapse,
  isTemporarilyUnlinked,
  onToggleTemporarilyUnlink,
  variables,
  onLinkVariable,
}: StructuralElementCardProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(element.name);
  const [showVarSelect, setShowVarSelect] = useState(false);
  const [showSnippetMenu, setShowSnippetMenu] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: element.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isLinked = Boolean(element.linkedVariable);
  const effectiveContent =
    isLinked && !isTemporarilyUnlinked
      ? variables[element.linkedVariable!] ?? element.content
      : element.content;

  const parsedControls = parseControlSyntax(effectiveContent);

  const insertSnippet = (
    snippetGenerator: (selectedText: string) => {
      text: string;
      cursorOffset?: number;
      cursorSelectionLength?: number;
    }
  ) => {
    const textarea = textareaRef.current;
    const currentContent = effectiveContent || '';

    if (!textarea) {
      const { text } = snippetGenerator('');
      const newContent = currentContent ? `${currentContent} ${text}` : text;
      onUpdate({ content: newContent });
      return;
    }

    const start = textarea.selectionStart ?? currentContent.length;
    const end = textarea.selectionEnd ?? currentContent.length;
    const selectedText = currentContent.slice(start, end);

    const { text: snippet, cursorOffset, cursorSelectionLength } = snippetGenerator(selectedText);

    const before = currentContent.slice(0, start);
    const after = currentContent.slice(end);

    const needsLeadingSpace =
      before.length > 0 &&
      !before.endsWith(' ') &&
      !before.endsWith('\n') &&
      !before.endsWith(',');
    const prefix = needsLeadingSpace ? ' ' : '';
    const newContent = `${before}${prefix}${snippet}${after}`;

    onUpdate({ content: newContent });

    requestAnimationFrame(() => {
      textarea.focus();
      const newCursorStart = start + prefix.length + (cursorOffset ?? snippet.length);
      const newCursorEnd = newCursorStart + (cursorSelectionLength ?? 0);
      textarea.setSelectionRange(newCursorStart, newCursorEnd);
    });
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group/card rounded-xl border transition-all duration-150',
        element.enabled
          ? 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700 shadow-sm'
          : 'bg-zinc-950/40 border-zinc-900 opacity-60',
        isDragging && 'opacity-40 shadow-2xl scale-[1.01] z-30'
      )}
    >
      {/* Card Header Bar */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between px-3 sm:px-3.5 py-2.5 border-b border-zinc-800/60 gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {/* Drag Handle */}
          <button
            {...attributes}
            {...listeners}
            className="p-1 rounded text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 cursor-grab active:cursor-grabbing transition-colors"
            title="Drag to reorder"
          >
            <GripVertical className="w-4 h-4" />
          </button>

          {/* Title */}
          {isEditingTitle ? (
            <input
              type="text"
              value={titleInput}
              autoFocus
              onChange={e => setTitleInput(e.target.value)}
              onBlur={() => {
                setIsEditingTitle(false);
                if (titleInput.trim()) onUpdate({ name: titleInput.trim() });
              }}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  setIsEditingTitle(false);
                  if (titleInput.trim()) onUpdate({ name: titleInput.trim() });
                }
              }}
              className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-500 text-zinc-100 text-xs font-semibold focus:outline-none"
            />
          ) : (
            <span
              onClick={() => setIsEditingTitle(true)}
              className="text-xs font-semibold text-zinc-200 truncate cursor-pointer hover:text-white transition-colors"
              title="Click to rename"
            >
              {element.name}
            </span>
          )}

          {/* Variable Linked Badge */}
          {isLinked && (
            <div className="flex items-center gap-1">
              <span
                className={cn(
                  'text-[10px] font-mono px-2 py-0.5 rounded-full border flex items-center gap-1',
                  isTemporarilyUnlinked
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                )}
                title={element.linkedVariable}
              >
                <LinkIcon className="w-2.5 h-2.5" />
                {element.linkedVariable}
              </span>
              <button
                type="button"
                onClick={onToggleTemporarilyUnlink}
                title={isTemporarilyUnlinked ? 'Reconnect to variable' : 'Temporarily unlink'}
                className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                {isTemporarilyUnlinked ? <LinkIcon className="w-3 h-3 text-amber-400" /> : <Unlink className="w-3 h-3" />}
              </button>
            </div>
          )}

          {/* Controls Count Badge */}
          {parsedControls.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/50">
              {parsedControls.length} {parsedControls.length === 1 ? 'control' : 'controls'}
            </span>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Variable Selector Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowVarSelect(!showVarSelect)}
              className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 cursor-pointer"
              title="Bind to global variable"
            >
              <LinkIcon className="w-3.5 h-3.5" />
            </button>
            {showVarSelect && (
              <div className="absolute right-0 top-full mt-1 w-52 p-2 rounded-lg bg-zinc-900 border border-zinc-700 shadow-xl z-20 space-y-1.5">
                <div className="text-[11px] font-semibold text-zinc-400 px-1">Link Global Variable</div>
                <select
                  value={element.linkedVariable || ''}
                  onChange={e => {
                    onLinkVariable(e.target.value || undefined);
                    setShowVarSelect(false);
                  }}
                  className="w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200"
                >
                  <option value="">(None - Local Content)</option>
                  {Object.keys(variables).map(vName => (
                    <option key={vName} value={vName}>
                      {vName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* On/Off Switch */}
          <Switch
            checked={element.enabled}
            onCheckedChange={onToggle}
            title={element.enabled ? 'Enabled' : 'Disabled'}
          />

          {/* Delete Button */}
          <button
            type="button"
            onClick={onDelete}
            className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
            title="Delete block"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Card Content Body */}
      {element.enabled && (
        <div className="p-3 space-y-3">
          {/* Text Area Section */}
          <div className="relative">
            <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onToggleCollapse('text')}
                className="flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-200 cursor-pointer shrink-0"
              >
                {isCollapsedText ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                Template Text
              </button>

              {/* Snippet Insertion Controls & Star Button */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Quick Snippet Pills for Desktop/Tablet */}
                <div className="hidden sm:flex items-center gap-1">
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() =>
                      insertSnippet(sel => ({
                        text: `{{text:Detail:${sel || 'Enter text here...'}}}`,
                        cursorOffset: 7,
                        cursorSelectionLength: 6,
                      }))
                    }
                    className="px-1.5 py-0.5 rounded bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[10px] font-mono border border-zinc-700/60 transition-colors cursor-pointer flex items-center gap-0.5"
                    title="Insert editable text control: {{text:Field:Default}}"
                  >
                    <Plus className="w-2.5 h-2.5 text-zinc-400" />
                    text
                  </button>

                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() =>
                      insertSnippet(sel => ({
                        text: `{{select:Choice:${sel ? `${sel}|Option 2|Option 3` : 'Option 1|Option 2|Option 3'}}}`,
                        cursorOffset: 9,
                        cursorSelectionLength: 6,
                      }))
                    }
                    className="px-1.5 py-0.5 rounded bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[10px] font-mono border border-zinc-700/60 transition-colors cursor-pointer flex items-center gap-0.5"
                    title="Insert dropdown selector: {{select:Field:Opt1|Opt2}}"
                  >
                    <Plus className="w-2.5 h-2.5 text-zinc-400" />
                    select
                  </button>

                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() =>
                      insertSnippet(() => ({
                        text: `{{slider:Intensity:50:0:100:1}}`,
                        cursorOffset: 9,
                        cursorSelectionLength: 9,
                      }))
                    }
                    className="px-1.5 py-0.5 rounded bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[10px] font-mono border border-zinc-700/60 transition-colors cursor-pointer flex items-center gap-0.5"
                    title="Insert slider control: {{slider:Field:50:0:100:1}}"
                  >
                    <Plus className="w-2.5 h-2.5 text-zinc-400" />
                    slider
                  </button>

                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() =>
                      insertSnippet(sel => ({
                        text: `{{toggle:Feature}}${sel || 'conditional content'}{{/toggle:Feature}}`,
                        cursorOffset: 9,
                        cursorSelectionLength: 7,
                      }))
                    }
                    className="px-1.5 py-0.5 rounded bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[10px] font-mono border border-zinc-700/60 transition-colors cursor-pointer flex items-center gap-0.5"
                    title="Insert conditional toggle: {{toggle:Name}}...{{/toggle:Name}}"
                  >
                    <Plus className="w-2.5 h-2.5 text-zinc-400" />
                    toggle
                  </button>

                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() =>
                      insertSnippet(sel => ({
                        text: `{{multiselect:Tags:${sel || 'tag1|tag2|tag3'}}}`,
                        cursorOffset: 14,
                        cursorSelectionLength: 4,
                      }))
                    }
                    className="px-1.5 py-0.5 rounded bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[10px] font-mono border border-zinc-700/60 transition-colors cursor-pointer flex items-center gap-0.5"
                    title="Insert multi-select tag pills: {{multiselect:Name:tag1|tag2}}"
                  >
                    <Plus className="w-2.5 h-2.5 text-zinc-400" />
                    tags
                  </button>

                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() =>
                      insertSnippet(() => ({
                        text: `{{random:Wildcard:choice1|choice2|choice3}}`,
                        cursorOffset: 9,
                        cursorSelectionLength: 8,
                      }))
                    }
                    className="px-1.5 py-0.5 rounded bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[10px] font-mono border border-zinc-700/60 transition-colors cursor-pointer flex items-center gap-0.5"
                    title="Insert random wildcard picker: {{random:Name:opt1|opt2}}"
                  >
                    <Plus className="w-2.5 h-2.5 text-zinc-400" />
                    random
                  </button>
                </div>

                {/* Dropdown Menu for all controls + variables */}
                <div className="relative">
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => setShowSnippetMenu(!showSnippetMenu)}
                    className="px-2 py-0.5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-[11px] font-medium border border-zinc-700/70 transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                    title="Browse and insert control snippets"
                  >
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>+ Snippet</span>
                    <ChevronDown className="w-3 h-3 text-zinc-500" />
                  </button>

                  {showSnippetMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setShowSnippetMenu(false)}
                      />
                      <div
                        onMouseDown={e => e.preventDefault()}
                        className="absolute right-0 top-full mt-1.5 w-64 p-1.5 rounded-xl bg-zinc-900 border border-zinc-700 shadow-2xl z-30 space-y-1 animate-in fade-in zoom-in-95 duration-100"
                      >
                      <div className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 px-2 pt-1 pb-0.5">
                        Insert Control Snippet
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          insertSnippet(sel => ({
                            text: `{{text:Detail:${sel || 'Enter text here...'}}}`,
                            cursorOffset: 7,
                            cursorSelectionLength: 6,
                          }));
                          setShowSnippetMenu(false);
                        }}
                        className="w-full text-left p-1.5 rounded-lg hover:bg-zinc-800 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-medium text-zinc-200">Text Input</div>
                          <div className="text-[10px] text-zinc-500 font-mono">{"{{text:Name:Default}}"}</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">TEXT</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          insertSnippet(sel => ({
                            text: `{{select:Choice:${sel ? `${sel}|Option 2|Option 3` : 'Option 1|Option 2|Option 3'}}}`,
                            cursorOffset: 9,
                            cursorSelectionLength: 6,
                          }));
                          setShowSnippetMenu(false);
                        }}
                        className="w-full text-left p-1.5 rounded-lg hover:bg-zinc-800 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-medium text-zinc-200">Select Dropdown</div>
                          <div className="text-[10px] text-zinc-500 font-mono">{"{{select:Name:Opt1|Opt2}}"}</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">SELECT</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          insertSnippet(() => ({
                            text: `{{slider:Intensity:50:0:100:1}}`,
                            cursorOffset: 9,
                            cursorSelectionLength: 9,
                          }));
                          setShowSnippetMenu(false);
                        }}
                        className="w-full text-left p-1.5 rounded-lg hover:bg-zinc-800 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-medium text-zinc-200">Slider Range</div>
                          <div className="text-[10px] text-zinc-500 font-mono">{"{{slider:Name:Val:Min:Max:Step}}"}</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">SLIDER</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          insertSnippet(sel => ({
                            text: `{{toggle:Feature}}${sel || 'conditional content'}{{/toggle:Feature}}`,
                            cursorOffset: 9,
                            cursorSelectionLength: 7,
                          }));
                          setShowSnippetMenu(false);
                        }}
                        className="w-full text-left p-1.5 rounded-lg hover:bg-zinc-800 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-medium text-zinc-200">Conditional Toggle</div>
                          <div className="text-[10px] text-zinc-500 font-mono">{"{{toggle:Name}}...{{/toggle:Name}}"}</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">TOGGLE</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          insertSnippet(sel => ({
                            text: `{{multiselect:Tags:${sel || 'tag1|tag2|tag3'}}}`,
                            cursorOffset: 14,
                            cursorSelectionLength: 4,
                          }));
                          setShowSnippetMenu(false);
                        }}
                        className="w-full text-left p-1.5 rounded-lg hover:bg-zinc-800 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-medium text-zinc-200">Multi-Select Tags</div>
                          <div className="text-[10px] text-zinc-500 font-mono">{"{{multiselect:Tags:a|b|c}}"}</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">TAGS</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          insertSnippet(() => ({
                            text: `{{random:Wildcard:choice1|choice2|choice3}}`,
                            cursorOffset: 9,
                            cursorSelectionLength: 8,
                          }));
                          setShowSnippetMenu(false);
                        }}
                        className="w-full text-left p-1.5 rounded-lg hover:bg-zinc-800 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-medium text-zinc-200">Random Wildcard</div>
                          <div className="text-[10px] text-zinc-500 font-mono">{"{{random:Name:opt1|opt2}}"}</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">RANDOM</span>
                      </button>

                      {/* Global Variables */}
                      {Object.keys(variables).length > 0 && (
                        <div className="border-t border-zinc-800 pt-1 mt-1">
                          <div className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 px-2 py-0.5">
                            Global Variables
                          </div>
                          {Object.keys(variables).map(vName => (
                            <button
                              key={vName}
                              type="button"
                              onClick={() => {
                                insertSnippet(() => ({
                                  text: vName,
                                  cursorOffset: vName.length,
                                }));
                                setShowSnippetMenu(false);
                              }}
                              className="w-full text-left p-1.5 rounded-lg hover:bg-zinc-800 transition-colors text-xs font-mono text-amber-300 truncate cursor-pointer"
                            >
                              {vName}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    </>
                  )}
                </div>

                {/* Star Textbox Button */}
                <button
                  type="button"
                  onClick={onToggleStarTextBox}
                  title={isTextBoxStarred ? 'Starred for quick-use' : 'Star this text box for quick-use'}
                  className={cn(
                    'p-1 rounded hover:bg-zinc-800 cursor-pointer transition-colors',
                    isTextBoxStarred ? 'text-amber-400' : 'text-zinc-500 hover:text-amber-300'
                  )}
                >
                  <Star className={cn('w-3.5 h-3.5', isTextBoxStarred && 'fill-amber-400')} />
                </button>
              </div>
            </div>

            {!isCollapsedText && (
              <textarea
                ref={textareaRef}
                value={effectiveContent}
                disabled={isLinked && !isTemporarilyUnlinked}
                onChange={e => onUpdate({ content: e.target.value })}
                rows={3}
                placeholder="Enter prompt snippet, e.g. {{select:Lighting:Neon|Sunlight}}..."
                className={cn(
                  'w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-xs font-mono resize-y leading-relaxed focus:outline-none focus:ring-1 focus:ring-zinc-400',
                  isLinked && !isTemporarilyUnlinked && 'opacity-60 bg-zinc-950/60 cursor-not-allowed'
                )}
              />
            )}
          </div>

          {/* Dynamic Controls Section */}
          {parsedControls.length > 0 && (
            <div className="border-t border-zinc-800/60 pt-2">
              <button
                type="button"
                onClick={() => onToggleCollapse('controls')}
                className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300 hover:text-white mb-2 cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3 text-zinc-400" />
                <span>Interactive Controls ({parsedControls.length})</span>
                {isCollapsedControls ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              {!isCollapsedControls && (
                <DynamicControlsPanel
                  elementId={element.id}
                  controls={parsedControls}
                  controlValues={controlValues}
                  onControlChange={onControlChange}
                  starredControls={starredControls}
                  onToggleStar={onToggleStarControl}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
