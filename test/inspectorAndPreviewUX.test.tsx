import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('../src/lib/db', async () => {
  const { createMockDb } = await import('./helpers/mockDb');
  return { db: createMockDb(), initializeDatabase: vi.fn() };
});

import { db } from '../src/lib/db';
import { AssetInspectorModal } from '../src/components/gallery/AssetInspectorModal';
import { PreviewPanel } from '../src/components/editor/PreviewPanel';
import { useGalleryStore } from '../src/stores/galleryStore';
import { usePromptStore } from '../src/stores/promptStore';
import { useWorkspaceStore } from '../src/stores/workspaceStore';
import type { Asset, RunRecord } from '../src/types';

describe('AssetInspectorModal & PreviewPanel V2 Enhancements', () => {
  const run: RunRecord = {
    id: 'run_ins_1',
    promptId: 'prompt_ins',
    promptName: 'Inspector Prompt',
    projectId: 'proj_ins',
    projectName: 'Inspector Project',
    versionId: 'v_1',
    renderedPrompt: 'A misty samurai',
    controlValues: {},
    structureSnapshot: [],
    modelProfile: 'Flux.1 Dev',
    seed: '1234',
    aspectRatio: '16:9',
    notes: 'Initial note',
    createdAt: Date.now(),
  };

  const asset: Asset = {
    id: 'asset_ins_1',
    runId: 'run_ins_1',
    promptId: 'prompt_ins',
    projectId: 'proj_ins',
    originalBlob: new Blob(['<svg></svg>'], { type: 'image/svg+xml' }),
    thumbnailBlob: new Blob(['<svg></svg>'], { type: 'image/svg+xml' }),
    mimeType: 'image/svg+xml',
    width: 1024,
    height: 1024,
    sizeBytes: 11,
    isFavorite: false,
    rating: 2,
    createdAt: Date.now(),
  };

  beforeEach(async () => {
    await db.runs.clear();
    await db.assets.clear();
    await db.runs.add(run);
    await db.assets.add(asset);

    useWorkspaceStore.setState({ selectedProjectId: 'proj_ins', selectedPromptId: 'prompt_ins' });
    usePromptStore.setState({
      activePromptId: 'prompt_ins',
      structure: [
        {
          id: 'e_1',
          name: 'Core',
          enabled: true,
          content: 'A {{random:Weather:sunny|stormy}} day',
          autoRemoveEmptyLines: true,
        },
      ],
      controlValues: {},
      variables: {},
      temporarilyUnlinkedElements: [],
      previewMode: 'clean',
    });
    useGalleryStore.setState({
      runs: [run],
      assets: [asset],
      selectedAsset: asset,
    });
  });

  it('edits seed, aspectRatio, notes, rating, and uses inline delete confirmation instead of window.confirm', async () => {
    const confirmSpy = vi.fn();
    (window as any).confirm = confirmSpy;
    render(<AssetInspectorModal />);

    expect(screen.getByDisplayValue('1234')).toBeTruthy();
    expect(screen.getByDisplayValue('16:9')).toBeTruthy();
    expect(screen.getByDisplayValue('Initial note')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Seed'), { target: { value: '9999' } });
    fireEvent.change(screen.getByLabelText('Aspect Ratio'), { target: { value: '4:5' } });
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'Better lighting' } });
    fireEvent.click(screen.getByRole('button', { name: /save details/i }));

    await waitFor(() => {
      const updated = useGalleryStore.getState().runs.find(r => r.id === 'run_ins_1');
      expect(updated?.seed).toBe('9999');
      expect(updated?.aspectRatio).toBe('4:5');
      expect(updated?.notes).toBe('Better lighting');
    });

    // Rate 5 stars
    fireEvent.click(screen.getByTitle('Rate 5 stars'));
    await waitFor(() => {
      expect(useGalleryStore.getState().selectedAsset?.rating).toBe(5);
    });

    // Inline delete confirmation (does NOT call window.confirm)
    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /confirm delete/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }));
    await waitFor(() => {
      expect(useGalleryStore.getState().selectedAsset).toBeNull();
    });
  });

  it('renders Roll & Copy button and optional run metadata fields in PreviewPanel', () => {
    render(<PreviewPanel />);
    expect(screen.getByRole('button', { name: /roll/i })).toBeTruthy();
    expect(screen.getByPlaceholderText('Seed (optional)')).toBeTruthy();
    expect(screen.getByPlaceholderText('Ratio (e.g. 16:9)')).toBeTruthy();
  });
});
