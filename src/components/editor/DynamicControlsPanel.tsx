import React from 'react';
import type { ParsedControl } from '@/types';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Star, Dices } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DynamicControlsPanelProps {
  elementId: string;
  controls: ParsedControl[];
  controlValues: Record<string, any>;
  onControlChange: (name: string, value: any) => void;
  starredControls: string[];
  onToggleStar: (controlName: string) => void;
  compact?: boolean;
}

export function DynamicControlsPanel({
  elementId,
  controls,
  controlValues,
  onControlChange,
  starredControls,
  onToggleStar,
  compact = false,
}: DynamicControlsPanelProps) {
  if (controls.length === 0) return null;

  return (
    <div className={cn('space-y-2.5', compact ? 'text-xs' : 'text-sm')}>
      {controls.map(ctrl => {
        const { type, name, defaultValue, options, min = 0, max = 100, step = 1 } = ctrl.element;
        const isStarred = starredControls.includes(name);
        const currentValue = controlValues[name] !== undefined ? controlValues[name] : defaultValue;

        return (
          <div
            key={`${elementId}_${name}`}
            className="group/ctrl relative flex flex-col gap-1.5 p-2 rounded-lg bg-zinc-900 border border-zinc-800/80 hover:border-zinc-700 transition-all"
          >
            {/* Header: Type Badge, Name + Star Toggle */}
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-zinc-300 flex items-center gap-1.5">
                <span className="text-[10px] uppercase font-mono px-1 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/50">
                  {type}
                </span>
                {name}
              </span>
              <button
                type="button"
                onClick={() => onToggleStar(name)}
                title={isStarred ? 'Remove from quick-use favorites' : 'Star for quick-use'}
                className={cn(
                  'p-1 rounded hover:bg-zinc-800 transition-colors cursor-pointer',
                  isStarred
                    ? 'text-amber-400 opacity-100'
                    : 'text-zinc-500 opacity-0 group-hover/ctrl:opacity-100 hover:text-amber-300'
                )}
              >
                <Star className={cn('w-3.5 h-3.5', isStarred && 'fill-amber-400')} />
              </button>
            </div>

            {/* Inputs */}
            {type === 'text' && (
              <input
                type="text"
                value={currentValue ?? ''}
                onChange={e => onControlChange(name, e.target.value)}
                placeholder="Enter value..."
                className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400 font-sans"
              />
            )}

            {type === 'select' && (
              <select
                value={currentValue ?? ''}
                onChange={e => onControlChange(name, e.target.value)}
                className="w-full px-2 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400"
              >
                {(options || []).map(opt => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {type === 'slider' && (
              <div className="flex items-center gap-3 pt-0.5">
                <Slider
                  value={[Number(currentValue ?? defaultValue ?? 50)]}
                  min={min}
                  max={max}
                  step={step}
                  onValueChange={([val]) => onControlChange(name, String(val))}
                  className="flex-1"
                />
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-200 min-w-10 text-center font-medium">
                  {currentValue ?? defaultValue}
                </span>
              </div>
            )}

            {type === 'toggle' && (
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-xs text-zinc-400">
                  {currentValue ? 'Included in prompt' : 'Excluded from prompt'}
                </span>
                <Switch
                  checked={Boolean(currentValue)}
                  onCheckedChange={checked => onControlChange(name, checked)}
                />
              </div>
            )}

            {type === 'multiselect' && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {(options || []).map(tag => {
                  const activeList = Array.isArray(currentValue)
                    ? currentValue
                    : typeof currentValue === 'string'
                    ? currentValue.split(',').map(s => s.trim())
                    : [];
                  const isSelected = activeList.includes(tag);

                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        const updated = isSelected
                          ? activeList.filter(t => t !== tag)
                          : [...activeList, tag];
                        onControlChange(name, updated);
                      }}
                      className={cn(
                        'px-2 py-0.5 rounded text-xs transition-all border cursor-pointer',
                        isSelected
                          ? 'bg-zinc-100 text-zinc-950 font-semibold border-zinc-200'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      )}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}

            {type === 'random' && (
              <div className="flex items-center gap-2 pt-0.5">
                <select
                  value={currentValue ?? ''}
                  onChange={e => onControlChange(name, e.target.value)}
                  className="flex-1 px-2 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400"
                >
                  {(options || []).map(opt => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <Button
                  size="xs"
                  variant="secondary"
                  title="Roll random choice"
                  onClick={() => {
                    if (options && options.length > 0) {
                      const pick = options[Math.floor(Math.random() * options.length)];
                      onControlChange(name, pick);
                    }
                  }}
                  className="h-7 px-2 shrink-0"
                >
                  <Dices className="w-3.5 h-3.5 text-zinc-300" />
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
