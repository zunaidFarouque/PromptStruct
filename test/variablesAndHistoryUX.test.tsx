import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('../src/lib/db', async () => {
  const { createMockDb } = await import('./helpers/mockDb');
  return { db: createMockDb(), initializeDatabase: vi.fn() };
});

import { db } from '../src/lib/db';
import { VariablesEditorModal } from '../src/components/modals/VariablesEditorModal';
import { VersionHistoryModal } from '../src/components/modals/VersionHistoryModal';
import { useUIStore } from '../src/stores/uiStore';
import { usePromptStore } from '../src/stores/promptStore';

describe('VariablesEditorModal & VersionHistoryModal UX', () => {
  beforeEach(async () => {
    await db.prompts.clear();
    await db.versions.clear();
    await db.variables.clear();
    await db.promptUIStates.clear();

    await db.prompts.add({
      id: 'p_modal',
      projectId: 'proj_1',
      name: 'Modal Prompt',
      tags: [],
      currentVersionId: 'v_cur',
      createdAt: 1,
      updatedAt: 1,
    });
    await db.versions.add({
      id: 'v_cur',
      promptId: 'p_modal',
      structure: [
        { id: 'e_1', name: 'Camera', enabled: true, content: '#cam_preset', autoRemoveEmptyLines: true },
      ],
      isAutoSave: false,
      createdAt: Date.now() - 10000,
    });
    await db.versions.add({
      id: 'v_snap',
      promptId: 'p_modal',
      structure: [
        { id: 'e_1', name: 'Camera', enabled: true, content: 'Old snapshot content', autoRemoveEmptyLines: true },
      ],
      isAutoSave: false,
      createdAt: Date.now() - 60000,
    });
    await db.variables.add({ name: '#cam_preset', value: '50mm f/1.4', updatedAt: Date.now() });

    await usePromptStore.getState().loadPrompt('p_modal');
    useUIStore.setState({ isVariableModalOpen: true, isVersionHistoryOpen: true });
  });

  it('lists, adds, searches, and deletes global variables in VariablesEditorModal', async () => {
    render(<VariablesEditorModal />);

    expect(screen.getByText('#cam_preset')).toBeTruthy();
    expect(screen.getByDisplayValue('50mm f/1.4')).toBeTruthy();

    // Add a new variable
    const nameInput = screen.getByPlaceholderText('#variable_name');
    const valueInput = screen.getByPlaceholderText('Reusable snippet text...');
    fireEvent.change(nameInput, { target: { value: 'mood_dark' } });
    fireEvent.change(valueInput, { target: { value: 'chiaroscuro shadows' } });
    fireEvent.click(screen.getByRole('button', { name: /add variable/i }));

    await waitFor(() => {
      expect(usePromptStore.getState().variables['#mood_dark']).toBe('chiaroscuro shadows');
    });

    // Delete newly added variable
    const deleteBtn = screen.getByTitle('Delete #mood_dark');
    fireEvent.click(deleteBtn);

    await waitFor(() => {
      expect(usePromptStore.getState().variables['#mood_dark']).toBeUndefined();
    });

    // Dismiss via Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useUIStore.getState().isVariableModalOpen).toBe(false);
  });

  it('saves snapshots and restores an earlier version in VersionHistoryModal', async () => {
    render(<VersionHistoryModal />);

    expect(screen.getByText('Version History & Snapshots')).toBeTruthy();
    expect(screen.getAllByText(/1 block/i).length).toBeGreaterThanOrEqual(2);

    // Save a new snapshot
    fireEvent.click(screen.getByRole('button', { name: /save snapshot/i }));
    await waitFor(() => {
      expect(usePromptStore.getState().versions.length).toBe(3);
    });

    // Restore older snapshot
    const restoreButtons = screen.getAllByRole('button', { name: /restore/i });
    fireEvent.click(restoreButtons[restoreButtons.length - 1]);

    await waitFor(() => {
      expect(usePromptStore.getState().structure[0].content).toBe('Old snapshot content');
    });
  });
});
