import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

vi.mock('../src/lib/db', async () => {
  const { createMockDb } = await import('./helpers/mockDb');
  return { db: createMockDb(), initializeDatabase: vi.fn() };
});

import { CommandPalette } from '../src/components/modals/CommandPalette';
import { PromptStudio } from '../src/components/editor/PromptStudio';
import { useUIStore } from '../src/stores/uiStore';
import { useWorkspaceStore } from '../src/stores/workspaceStore';
import { usePromptStore } from '../src/stores/promptStore';

describe('CommandPalette Keyboard Nav & PromptStudio Undo/Redo/Presets', () => {
  beforeEach(() => {
    useUIStore.setState({
      isCommandPaletteOpen: true,
      isVariableModalOpen: false,
      isVersionHistoryOpen: false,
      isImportExportModalOpen: false,
      primaryView: 'browser',
      showStudioPreview: false,
      showMiniGallery: false,
    });
    useWorkspaceStore.setState({
      selectedProjectId: 'proj_1',
      selectedPromptId: 'p_1',
      prompts: [
        {
          id: 'p_1',
          projectId: 'proj_1',
          name: 'Portrait Master',
          tags: ['cinematic', 'neon'],
          currentVersionId: 'v_1',
          createdAt: 1,
          updatedAt: 1,
        },
      ],
    });
    usePromptStore.setState({
      activePromptId: 'p_1',
      structure: [
        {
          id: 'e_1',
          name: 'Subject',
          enabled: true,
          content: 'A {{text:Hero:knight}}',
          autoRemoveEmptyLines: true,
        },
      ],
      controlValues: { Hero: 'knight' },
      controlPresets: [],
      past: [],
      future: [],
      variables: {},
      starredControls: {},
      starredTextBoxes: [],
      collapsedCards: {},
      temporarilyUnlinkedElements: [],
    });
  });

  it('filters prompts by tag and supports ArrowDown/Enter navigation in CommandPalette', () => {
    render(<CommandPalette />);

    const input = screen.getByPlaceholderText('Type a command or jump to prompt...');
    fireEvent.change(input, { target: { value: 'neon' } });
    expect(screen.getByText('Portrait Master')).toBeTruthy();

    // Verify actions exist when query cleared
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getByText('Open Global Variables Manager')).toBeTruthy();
    expect(screen.getByText('Open Version History & Snapshots')).toBeTruthy();

    // Navigate with ArrowDown and press Enter on first item (Quick-Use & Browser)
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);
  });

  it('renders Undo/Redo, History, and Control Presets bar in PromptStudio', () => {
    render(<PromptStudio />);

    // History button opens VersionHistoryModal
    fireEvent.click(screen.getByTitle('Version History & Snapshots'));
    expect(useUIStore.getState().isVersionHistoryOpen).toBe(true);

    // Save a control preset
    const presetInput = screen.getByPlaceholderText('Preset name...');
    fireEvent.change(presetInput, { target: { value: 'Golden' } });
    fireEvent.click(screen.getByRole('button', { name: /save preset/i }));
    expect(usePromptStore.getState().controlPresets.length).toBe(1);
    expect(screen.getByText('Golden')).toBeTruthy();

    // Undo/Redo buttons work
    act(() => {
      usePromptStore.getState().addElement({ name: 'Extra', content: 'x' });
    });
    expect(usePromptStore.getState().structure.length).toBe(2);
    fireEvent.click(screen.getByTitle('Undo (Ctrl+Z)'));
    expect(usePromptStore.getState().structure.length).toBe(1);
    fireEvent.click(screen.getByTitle('Redo (Ctrl+Y)'));
    expect(usePromptStore.getState().structure.length).toBe(2);
  });
});
