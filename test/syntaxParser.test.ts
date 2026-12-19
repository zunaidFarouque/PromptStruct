import { describe, it, expect } from 'vitest';
import { parseControlSyntax, renderPrompt } from '../src/utils/syntaxParser';

describe('syntaxParser', () => {
  it('parses text, select, and slider controls', () => {
    const template = 'A {{text:Subject:cyborg warrior}} in {{select:Lighting:neon|sunlight}} with {{slider:Weight:70:0:100}}% armor.';
    const controls = parseControlSyntax(template);

    expect(controls).toHaveLength(3);
    expect(controls[0].element.type).toBe('text');
    expect(controls[0].element.name).toBe('Subject');
    expect(controls[0].element.defaultValue).toBe('cyborg warrior');

    expect(controls[1].element.type).toBe('select');
    expect(controls[1].element.options).toEqual(['neon', 'sunlight']);

    expect(controls[2].element.type).toBe('slider');
    expect(controls[2].element.min).toBe(0);
    expect(controls[2].element.max).toBe(100);
  });

  it('parses toggle blocks and nested controls', () => {
    const template = '{{toggle:Weather}}in heavy {{select:Condition:rain|snow}}{{/toggle:Weather}}';
    const controls = parseControlSyntax(template);

    expect(controls.length).toBeGreaterThanOrEqual(2);
    const toggle = controls.find(c => c.element.type === 'toggle');
    const nestedSelect = controls.find(c => c.element.name === 'Condition');

    expect(toggle).toBeDefined();
    expect(nestedSelect).toBeDefined();
  });

  it('renders prompt correctly with control values and toggles', () => {
    const template = 'Portrait of {{text:Name:Alice}}, {{toggle:Glow}}with {{select:Color:blue|gold}} aura{{/toggle:Glow}}';
    const controls = parseControlSyntax(template);

    // When toggle is true
    const renderedTrue = renderPrompt(template, controls, {
      Name: 'Kael',
      Glow: true,
      Color: 'blue',
    });
    expect(renderedTrue).toBe('Portrait of Kael, with blue aura');

    // When toggle is false
    const renderedFalse = renderPrompt(template, controls, {
      Name: 'Kael',
      Glow: false,
      Color: 'blue',
    });
    expect(renderedFalse).toBe('Portrait of Kael, ');
  });

  it('supports multiselect and random choice syntax', () => {
    const template = 'Styles: {{multiselect:Tags:vintage|8k|grain}}, Random: {{random:Color:red|blue|green}}';
    const controls = parseControlSyntax(template);

    expect(controls).toHaveLength(2);
    expect(controls[0].element.type).toBe('multiselect');
    expect(controls[1].element.type).toBe('random');

    const rendered = renderPrompt(template, controls, {
      Tags: ['vintage', '8k'],
      Color: 'green',
    });
    expect(rendered).toBe('Styles: vintage, 8k, Random: green');
  });
});
