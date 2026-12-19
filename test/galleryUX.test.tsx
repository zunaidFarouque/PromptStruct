import { describe, it, expect, beforeEach } from 'vitest';
import { useGalleryStore } from '../src/stores/galleryStore';
import { usePromptStore } from '../src/stores/promptStore';
import { useWorkspaceStore } from '../src/stores/workspaceStore';
import { generateSampleGalleryData } from '../src/utils/sampleAssets';
import type { RunRecord, StructuralElement } from '../src/types';

describe('Gallery & Run History UX', () => {
  const sampleStructure: StructuralElement[] = [
    {
      id: 'elem_gallery_1',
      name: 'Hero Subject',
      enabled: true,
      content: 'Hero with {{select:Weapon:blade|bow}}',
      autoRemoveEmptyLines: true,
    },
  ];

  beforeEach(() => {
    usePromptStore.setState({
      activePromptId: 'prompt_101',
      structure: sampleStructure,
      controlValues: { Weapon: 'blade' },
      previewMode: 'clean',
    });

    useWorkspaceStore.setState({
      selectedProjectId: 'proj_202',
      selectedPromptId: 'prompt_101',
    });

    useGalleryStore.setState({
      assets: [],
      runs: [],
      compareAssetIds: [],
    });
  });

  it('restores run recipe (structure + controls) directly back into editor store', async () => {
    // Current editor has 'blade'
    expect(usePromptStore.getState().controlValues.Weapon).toBe('blade');

    // Simulate past run generated with 'bow'
    const pastRun: RunRecord = {
      id: 'run_past_1',
      promptId: 'prompt_101',
      promptName: 'Hero Archer',
      projectId: 'proj_202',
      projectName: 'Fantasy Project',
      versionId: 'ver_1',
      renderedPrompt: 'Hero with bow',
      controlValues: { Weapon: 'bow' },
      structureSnapshot: sampleStructure,
      modelProfile: 'Flux.1 Schnell',
      createdAt: Date.now() - 50000,
    };

    // User clicks "Load into Editor & Iterate" from gallery inspector
    await useGalleryStore.getState().restoreRunIntoEditor(pastRun);

    // Verify editor store immediately took the restored values
    expect(usePromptStore.getState().controlValues.Weapon).toBe('bow');
    expect(useWorkspaceStore.getState().selectedProjectId).toBe('proj_202');
    expect(useWorkspaceStore.getState().selectedPromptId).toBe('prompt_101');
  });

  it('toggles assets for side-by-side comparison up to max 4', () => {
    const { toggleCompareAsset, clearCompare } = useGalleryStore.getState();

    toggleCompareAsset('asset_1');
    toggleCompareAsset('asset_2');
    expect(useGalleryStore.getState().compareAssetIds).toEqual(['asset_1', 'asset_2']);

    // Toggling existing unchecks it
    toggleCompareAsset('asset_1');
    expect(useGalleryStore.getState().compareAssetIds).toEqual(['asset_2']);

    // Adding up to 4
    toggleCompareAsset('asset_3');
    toggleCompareAsset('asset_4');
    toggleCompareAsset('asset_5');
    expect(useGalleryStore.getState().compareAssetIds.length).toBeLessThanOrEqual(4);

    clearCompare();
    expect(useGalleryStore.getState().compareAssetIds).toEqual([]);
  });

  it('generates rich sample showcase gallery assets with distinct model profiles', () => {
    const { assets, runs } = generateSampleGalleryData('prompt_cyberpunk_agent', 'proj_cinematic_portraits', 'Cinematic Character Portraits');

    expect(assets).toHaveLength(4);
    expect(runs).toHaveLength(4);

    // Assert that each asset has valid blobs and metadata
    for (const asset of assets) {
      expect(asset.originalBlob).toBeDefined();
      expect(asset.thumbnailBlob).toBeDefined();
      expect(asset.width).toBe(800);
      expect(asset.height).toBe(800);
      expect(asset.mimeType).toBe('image/svg+xml');
    }

    // Assert diverse model profiles exist
    const models = runs.map(r => r.modelProfile);
    expect(models).toContain('Flux.1 Dev');
    expect(models).toContain('Midjourney v6.1');
    expect(models).toContain('SDXL Turbo');
    expect(models).toContain('Flux.1 Schnell');

    // Assert favorite flags exist
    const favorites = assets.filter(a => a.isFavorite);
    expect(favorites.length).toBeGreaterThan(0);
  });
});
