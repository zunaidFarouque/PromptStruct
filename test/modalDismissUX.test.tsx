import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { CommandPalette } from '../src/components/modals/CommandPalette';
import { AssetInspectorModal } from '../src/components/gallery/AssetInspectorModal';
import { useUIStore } from '../src/stores/uiStore';
import { useGalleryStore } from '../src/stores/galleryStore';
import { useWorkspaceStore } from '../src/stores/workspaceStore';
import type { Asset } from '../src/types';

describe('Modal Outside-Click & Escape Dismiss UX', () => {
  const sampleAsset: Asset = {
    id: 'asset_modal_1',
    runId: 'run_modal_1',
    promptId: 'prompt_1',
    projectId: 'proj_1',
    originalBlob: new Blob(['<svg></svg>'], { type: 'image/svg+xml' }),
    thumbnailBlob: new Blob(['<svg></svg>'], { type: 'image/svg+xml' }),
    mimeType: 'image/svg+xml',
    width: 800,
    height: 800,
    sizeBytes: 11,
    isFavorite: false,
    createdAt: Date.now(),
  };

  beforeEach(() => {
    useUIStore.setState({ isCommandPaletteOpen: true });
    useWorkspaceStore.setState({ prompts: [] });
    useGalleryStore.setState({
      selectedAsset: sampleAsset,
      runs: [],
      assets: [sampleAsset],
    });
  });

  it('closes CommandPalette when clicking backdrop, not when clicking inside', () => {
    render(<CommandPalette />);

    const input = screen.getByPlaceholderText('Type a command or jump to prompt...');
    fireEvent.click(input);
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(true);

    const backdrop = screen.getByTestId('command-palette-backdrop');
    fireEvent.click(backdrop);
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);
  });

  it('closes AssetInspectorModal when clicking backdrop or pressing Escape', () => {
    render(<AssetInspectorModal />);

    // Clicking inside does not dismiss
    const copyButton = screen.getByText('Copy');
    fireEvent.click(copyButton);
    expect(useGalleryStore.getState().selectedAsset).not.toBeNull();

    // Clicking outside backdrop dismisses
    const backdrop = screen.getByTestId('asset-inspector-backdrop');
    fireEvent.click(backdrop);
    expect(useGalleryStore.getState().selectedAsset).toBeNull();

    // Re-open and verify Escape key dismisses
    act(() => {
      useGalleryStore.setState({ selectedAsset: sampleAsset });
    });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useGalleryStore.getState().selectedAsset).toBeNull();
  });
});
