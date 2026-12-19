import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { MiniStructureEditor } from '../src/components/editor/MiniStructureEditor';
import { DynamicControlsPanel } from '../src/components/editor/DynamicControlsPanel';
import { usePromptStore } from '../src/stores/promptStore';
import { parseControlSyntax } from '../src/utils/syntaxParser';

describe('Star System & Quick-Use Mini-Editor UX', () => {
  const elementId = 'elem_test_1';
  const elementContent = 'Portrait of {{text:Character:cyber warrior}} with {{select:Aura:blue|gold|crimson}} aura and {{slider:Intensity:80:0:100}}% power.';

  beforeEach(() => {
    usePromptStore.setState({
      activePromptId: 'prompt_test',
      structure: [
        {
          id: elementId,
          name: 'Main Character Block',
          enabled: true,
          content: elementContent,
          autoRemoveEmptyLines: true,
        },
      ],
      controlValues: {
        Character: 'cyber warrior',
        Aura: 'blue',
        Intensity: '80',
      },
      starredControls: {},
      starredTextBoxes: [],
      collapsedCards: {},
      temporarilyUnlinkedElements: [],
      variables: {},
      previewMode: 'clean',
      isDirty: false,
    });
  });

  it('shows "No Starred Controls" empty state when nothing is starred', () => {
    render(<MiniStructureEditor />);
    expect(screen.getByText('No Starred Controls Yet')).toBeDefined();
  });

  it('renders star buttons on dynamic controls and allows toggling favorites', () => {
    const controls = parseControlSyntax(elementContent);
    let starred: string[] = [];

    const handleToggleStar = (name: string) => {
      starred = starred.includes(name) ? starred.filter(n => n !== name) : [...starred, name];
    };

    const { rerender } = render(
      <DynamicControlsPanel
        elementId={elementId}
        controls={controls}
        controlValues={{ Character: 'cyber warrior', Aura: 'blue', Intensity: '80' }}
        onControlChange={() => {}}
        starredControls={starred}
        onToggleStar={handleToggleStar}
      />
    );

    // Find star button for first control (Character)
    const starBtns = screen.getAllByTitle('Star for quick-use');
    fireEvent.click(starBtns[0]);
    expect(starred).toContain('Character');

    // Rerender with starred state
    rerender(
      <DynamicControlsPanel
        elementId={elementId}
        controls={controls}
        controlValues={{ Character: 'cyber warrior', Aura: 'blue', Intensity: '80' }}
        onControlChange={() => {}}
        starredControls={['Character']}
        onToggleStar={handleToggleStar}
      />
    );

    expect(screen.getByTitle('Remove from quick-use favorites')).toBeDefined();
  });

  it('renders ONLY starred controls in MiniStructureEditor and updates preview when changed', () => {
    // Star only 'Aura' (dropdown)
    usePromptStore.setState({
      starredControls: {
        [elementId]: ['Aura'],
      },
    });

    render(<MiniStructureEditor />);

    // Aura should be rendered in MiniStructureEditor
    expect(screen.getByText('Aura')).toBeDefined();
    // Character and Intensity should NOT be rendered in MiniStructureEditor
    expect(screen.queryByText('Character')).toBeNull();
    expect(screen.queryByText('Intensity')).toBeNull();

    // Change dropdown value to 'crimson'
    const select = screen.getByDisplayValue('blue') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'crimson' } });

    // Verify store and live prompt updated immediately
    expect(usePromptStore.getState().controlValues.Aura).toBe('crimson');
    const rendered = usePromptStore.getState().getRenderedPrompt();
    expect(rendered).toContain('crimson aura');
  });
});
