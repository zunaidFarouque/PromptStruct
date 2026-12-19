import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TARGET_GENERATORS } from '../src/constants/generators';
import { useUIStore } from '../src/stores/uiStore';
import { useGalleryStore } from '../src/stores/galleryStore';
import { usePromptStore } from '../src/stores/promptStore';
import { useWorkspaceStore } from '../src/stores/workspaceStore';
import { PreviewPanel } from '../src/components/editor/PreviewPanel';
import { GalleryView } from '../src/components/gallery/GalleryView';
import { MiniGalleryStrip } from '../src/components/gallery/MiniGalleryStrip';
import type { RunRecord, Asset } from '../src/types';

describe('Gemini Generator & Pending Results Queue UX', () => {
  const samplePendingRun: RunRecord = {
    id: 'run_pending_gemini_1',
    promptId: 'prompt_cyberpunk_agent',
    promptName: 'Cyberpunk Operative',
    projectId: 'proj_cinematic_portraits',
    projectName: 'Cinematic Portraits',
    versionId: 'ver_1',
    renderedPrompt: 'A cinematic portrait generated with Gemini',
    controlValues: { Lighting: 'neon' },
    structureSnapshot: [],
    modelProfile: 'Gemini',
    createdAt: Date.now(),
  };

  const sampleAttachedRun: RunRecord = {
    id: 'run_attached_1',
    promptId: 'prompt_cyberpunk_agent',
    promptName: 'Completed Portrait',
    projectId: 'proj_cinematic_portraits',
    projectName: 'Cinematic Portraits',
    versionId: 'ver_1',
    renderedPrompt: 'A completed image run',
    controlValues: {},
    structureSnapshot: [],
    modelProfile: 'Flux.1 Dev',
    createdAt: Date.now() - 10000,
  };

  const sampleAsset: Asset = {
    id: 'asset_attached_1',
    runId: 'run_attached_1',
    promptId: 'prompt_cyberpunk_agent',
    projectId: 'proj_cinematic_portraits',
    originalBlob: new Blob(['<svg></svg>'], { type: 'image/svg+xml' }),
    thumbnailBlob: new Blob(['<svg></svg>'], { type: 'image/svg+xml' }),
    mimeType: 'image/svg+xml',
    width: 800,
    height: 800,
    sizeBytes: 11,
    isFavorite: false,
    createdAt: Date.now() - 10000,
  };

  beforeEach(() => {
    useUIStore.setState({
      selectedGenerator: 'Gemini',
      showGalleryFilters: true,
      showMiniGallery: true,
    });

    useWorkspaceStore.setState({
      projects: [
        {
          id: 'proj_cinematic_portraits',
          folderId: 'folder_1',
          name: 'Cinematic Portraits',
          tags: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ],
      selectedProjectId: 'proj_cinematic_portraits',
      selectedPromptId: 'prompt_cyberpunk_agent',
    });

    usePromptStore.setState({
      activePromptId: 'prompt_cyberpunk_agent',
      structure: [
        {
          id: 'elem_1',
          name: 'Core',
          enabled: true,
          content: 'A cinematic portrait generated with Gemini',
          autoRemoveEmptyLines: true,
        },
      ],
      controlValues: {},
      previewMode: 'clean',
    });

    useGalleryStore.setState({
      runs: [samplePendingRun, sampleAttachedRun],
      assets: [sampleAsset],
      activeFilter: {
        projectId: null,
        promptId: null,
        onlyFavorites: false,
        onlyPending: false,
        searchQuery: '',
      },
      compareAssetIds: [],
    });
  });

  it('includes Gemini in TARGET_GENERATORS constant', () => {
    expect(TARGET_GENERATORS).toContain('Gemini');
  });

  it('renders Gemini option and Queue Placeholder button in PreviewPanel', () => {
    render(<PreviewPanel />);

    const select = screen.getByLabelText('Target Generator') as HTMLSelectElement;
    expect(select.value).toBe('Gemini');

    const geminiOption = Array.from(select.options).find(o => o.value === 'Gemini');
    expect(geminiOption).toBeDefined();

    // Queue button and pending badge
    expect(screen.getByText('Queue Placeholder for Later')).toBeTruthy();
    expect(screen.getByText('1 pending')).toBeTruthy();

    // Switching generator updates UI store
    fireEvent.change(select, { target: { value: 'Midjourney v6.1' } });
    expect(useUIStore.getState().selectedGenerator).toBe('Midjourney v6.1');
  });

  it('shows Pending Results Queue placeholder cards in GalleryView and filters by Pending', () => {
    render(<GalleryView />);

    expect(screen.getByText('Pending Results Queue')).toBeTruthy();
    expect(screen.getByText('1 waiting')).toBeTruthy();
    expect(screen.getByText('Cyberpunk Operative')).toBeTruthy();
    expect(screen.getByText('Completed Portrait')).toBeTruthy();

    // Filter to Pending only
    const pendingFilterButton = screen.getByTitle('Show queued prompts waiting for generated images');
    fireEvent.click(pendingFilterButton);

    expect(useGalleryStore.getState().activeFilter.onlyPending).toBe(true);
    expect(screen.getByText('Pending Results Queue')).toBeTruthy();
    expect(screen.queryByText('Completed Portrait')).toBeNull();
  });

  it('shows pending placeholder slot and count in MiniGalleryStrip for active prompt', () => {
    render(<MiniGalleryStrip />);

    expect(screen.getByText('1 pending')).toBeTruthy();
    expect(screen.getByTitle('Pending slot (Gemini) — click to attach result')).toBeTruthy();
  });
});
