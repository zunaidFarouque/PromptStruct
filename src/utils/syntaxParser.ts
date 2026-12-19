import type { ControlElement, ParsedControl, ControlType } from '@/types';

const TOGGLE_REGEX = /\{\{toggle:([^}]+)\}\}([\s\S]*?)\{\{\/toggle:\1\}\}/g;
const INLINE_CONTROL_REGEX = /\{\{([^:}]+):([^:}]+)(?::([^}]*?))?\}\}/g;

export function parseControlSyntax(content: string): ParsedControl[] {
  const controls: ParsedControl[] = [];
  if (!content || typeof content !== 'string') return controls;

  // 1. Parse top-level toggle blocks
  const toggleMatches = Array.from(content.matchAll(TOGGLE_REGEX));
  for (const match of toggleMatches) {
    const [fullMatch, name, innerContent] = match;
    const startIndex = match.index!;
    const endIndex = startIndex + fullMatch.length;

    controls.push({
      element: {
        type: 'toggle',
        name: name.trim(),
        start: startIndex,
        end: endIndex,
        defaultValue: 'true',
      },
      startIndex,
      endIndex,
      content: innerContent,
    });
  }

  // 2. Parse inline controls outside toggles
  let inlineMatch: RegExpExecArray | null;
  const regex = new RegExp(INLINE_CONTROL_REGEX);

  while ((inlineMatch = regex.exec(content)) !== null) {
    const [fullMatch, rawType, rawName, rawParams = ''] = inlineMatch;
    const startIndex = inlineMatch.index;
    const endIndex = startIndex + fullMatch.length;

    const type = rawType.trim().toLowerCase();
    const name = rawName.trim();

    if (type === 'toggle') continue;

    // Check if inside any toggle block
    const isInsideToggle = controls.some(
      c => c.element.type === 'toggle' && startIndex >= c.startIndex && endIndex <= c.endIndex
    );
    if (isInsideToggle) continue;

    const control = parseInlineControl(type as ControlType, name, rawParams);
    if (control) {
      controls.push({
        element: control,
        startIndex,
        endIndex,
      });
    }
  }

  // 3. Parse nested controls inside toggle blocks
  for (const toggle of [...controls]) {
    if (toggle.element.type === 'toggle' && toggle.content) {
      let nestedMatch: RegExpExecArray | null;
      const nestedRegex = new RegExp(INLINE_CONTROL_REGEX);

      while ((nestedMatch = nestedRegex.exec(toggle.content)) !== null) {
        const [, rawType, rawName, rawParams = ''] = nestedMatch;
        const type = rawType.trim().toLowerCase();
        const name = rawName.trim();

        if (type === 'toggle') continue;

        const control = parseInlineControl(type as ControlType, name, rawParams);
        if (control) {
          const startIndex = toggle.startIndex + nestedMatch.index;
          const endIndex = startIndex + nestedMatch[0].length;
          controls.push({
            element: control,
            startIndex,
            endIndex,
          });
        }
      }
    }
  }

  // 4. Deduplicate controls by name and type
  const uniqueControls = controls.filter((ctrl, index, self) =>
    index === self.findIndex(c => c.element.name === ctrl.element.name && c.element.type === ctrl.element.type)
  );

  return uniqueControls.sort((a, b) => a.startIndex - b.startIndex);
}

function parseInlineControl(type: ControlType, name: string, rawParams: string): ControlElement | null {
  const params = rawParams ? rawParams.split(':').map(p => p.trim()) : [];

  switch (type) {
    case 'text':
      return {
        type: 'text',
        name,
        defaultValue: rawParams ? rawParams.trim() : '',
      };

    case 'select': {
      const options = rawParams ? rawParams.split('|').map(o => o.trim()).filter(Boolean) : [];
      return {
        type: 'select',
        name,
        options,
        defaultValue: options[0] || '',
      };
    }

    case 'slider': {
      const defaultVal = params[0] || '50';
      const min = params[1] ? Number(params[1]) : 0;
      const max = params[2] ? Number(params[2]) : 100;
      const step = params[3] ? Number(params[3]) : 1;
      return {
        type: 'slider',
        name,
        defaultValue: defaultVal,
        min,
        max,
        step,
      };
    }

    case 'multiselect': {
      const options = rawParams ? rawParams.split('|').map(o => o.trim()).filter(Boolean) : [];
      return {
        type: 'multiselect',
        name,
        options,
        defaultValue: options.slice(0, 2).join(', '),
      };
    }

    case 'random': {
      const options = rawParams ? rawParams.split('|').map(o => o.trim()).filter(Boolean) : [];
      return {
        type: 'random',
        name,
        options,
        defaultValue: options[0] || '',
      };
    }

    default:
      return null;
  }
}

/**
 * Evaluates template content given dynamic control values and variable dictionary.
 */
export function renderPrompt(
  content: string,
  controls: ParsedControl[],
  values: Record<string, any> = {},
  variables: Record<string, string> = {}
): string {
  if (!content) return '';

  let result = content;

  // Substitute variables (e.g. #preset_name)
  for (const [varName, varVal] of Object.entries(variables)) {
    if (result.includes(varName)) {
      result = result.replaceAll(varName, varVal || '');
    }
  }

  // Handle toggle blocks
  const toggleControls = controls.filter(c => c.element.type === 'toggle');
  for (const toggle of toggleControls) {
    const isEnabled = values[toggle.element.name] ?? (toggle.element.defaultValue === 'true' || values[toggle.element.name] === undefined);
    const regex = new RegExp(`\\{\\{toggle:${escapeRegExp(toggle.element.name)}\\}\\}([\\s\\S]*?)\\{\\{/toggle:${escapeRegExp(toggle.element.name)}\\}\\}`, 'g');

    result = result.replace(regex, (_, inner) => {
      return isEnabled ? inner : '';
    });
  }

  // Handle inline controls
  const inlineControls = controls.filter(c => c.element.type !== 'toggle');
  for (const ctrl of inlineControls) {
    const { type, name, defaultValue, options } = ctrl.element;
    let chosenVal = values[name];

    if (chosenVal === undefined || chosenVal === null) {
      if (type === 'random' && options && options.length > 0) {
        // Random picker fallback
        chosenVal = options[Math.floor(Math.random() * options.length)];
      } else {
        chosenVal = defaultValue || '';
      }
    }

    if (Array.isArray(chosenVal)) {
      chosenVal = chosenVal.join(', ');
    }

    // Replace all instances of {{type:name...}}
    const pattern = new RegExp(`\\{\\{${type}:${escapeRegExp(name)}(?::[^}]*)?\\}\\}`, 'g');
    result = result.replace(pattern, String(chosenVal));
  }

  return result;
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
