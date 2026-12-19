import { describe, it, expect } from 'vitest';
import { parseControlSyntax } from '../src/utils/syntaxParser';

describe('Snippet Insertion & Syntax GUI Generation UX', () => {
  it('correctly formats and parses inserted text snippet', () => {
    const snippet = `{{text:Subject:an elite cyber-archaeologist}}`;
    const parsed = parseControlSyntax(snippet);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].element.type).toBe('text');
    expect(parsed[0].element.name).toBe('Subject');
    expect(parsed[0].element.defaultValue).toBe('an elite cyber-archaeologist');
  });

  it('correctly formats and parses inserted select dropdown snippet', () => {
    const snippet = `{{select:Lighting:cinematic chiaroscuro|volumetric fog|neon noir}}`;
    const parsed = parseControlSyntax(snippet);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].element.type).toBe('select');
    expect(parsed[0].element.name).toBe('Lighting');
    expect(parsed[0].element.options).toEqual(['cinematic chiaroscuro', 'volumetric fog', 'neon noir']);
  });

  it('correctly formats and parses inserted slider snippet', () => {
    const snippet = `{{slider:Intensity:75:0:100:5}}`;
    const parsed = parseControlSyntax(snippet);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].element.type).toBe('slider');
    expect(parsed[0].element.name).toBe('Intensity');
    expect(parsed[0].element.defaultValue).toBe('75');
    expect(parsed[0].element.min).toBe(0);
    expect(parsed[0].element.max).toBe(100);
    expect(parsed[0].element.step).toBe(5);
  });

  it('correctly formats and parses inserted toggle block snippet wrapping selected text', () => {
    const selectedText = 'sharp bokeh, anamorphic lens flare';
    const snippet = `{{toggle:Lens FX}}${selectedText}{{/toggle:Lens FX}}`;
    const parsed = parseControlSyntax(snippet);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].element.type).toBe('toggle');
    expect(parsed[0].element.name).toBe('Lens FX');
    expect(parsed[0].content).toBe('sharp bokeh, anamorphic lens flare');
  });

  it('correctly formats and parses inserted multiselect tags snippet', () => {
    const snippet = `{{multiselect:Materials:carbon fiber|titanium|gold filigree}}`;
    const parsed = parseControlSyntax(snippet);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].element.type).toBe('multiselect');
    expect(parsed[0].element.name).toBe('Materials');
    expect(parsed[0].element.options).toEqual(['carbon fiber', 'titanium', 'gold filigree']);
  });

  it('correctly formats and parses inserted random wildcard snippet', () => {
    const snippet = `{{random:Color Accent:neon cyan|amber gold|emerald green}}`;
    const parsed = parseControlSyntax(snippet);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].element.type).toBe('random');
    expect(parsed[0].element.name).toBe('Color Accent');
    expect(parsed[0].element.options).toEqual(['neon cyan', 'amber gold', 'emerald green']);
  });

  it('simulates cursor insertion and end-of-text appending', () => {
    const initialText = 'Portrait of a character';
    const cursor = 23; // end
    const snippetToInsert = '{{text:Detail:wearing dark armor}}';

    const before = initialText.slice(0, cursor);
    const after = initialText.slice(cursor);
    const result = `${before}, ${snippetToInsert}${after}`;

    expect(result).toBe('Portrait of a character, {{text:Detail:wearing dark armor}}');
    const parsed = parseControlSyntax(result);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].element.name).toBe('Detail');
  });
});
