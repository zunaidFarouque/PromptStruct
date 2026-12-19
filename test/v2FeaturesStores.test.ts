import { describe, it, expect, beforeEach, vi } from 'vitest';

const { mockDb } = vi.hoisted(() => ({
  mockDb: null as any,
}));

vi.mock('../src/lib/db', async () => {
  const { createMockDb } = await import('./helpers/mockDb');
  const instance = createMockDb();
  return { db: instance, initializeDatabase: vi.fn() };
});

vi.mock('../src/utils/imageMetadata', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/utils/imageMetadata')>();
  return {
    ...actual,
    processImageUpload: vi.fn(async (file: Blob) => ({
      thumbnailBlob: file,
      width: 512,
      height: 512,
      sizeBytes: file.size,
    })),
  };
});

import { db } from '../src/lib/db';
import { usePromptStore } from '../src/stores/promptStore';
import { useGalleryStore } from '../src/stores/galleryStore';
import { useWorkspaceStore } from '../src/stores/workspaceStore';
import { embedMetadataInPNG } from '../src/utils/imageMetadata';
import type { StructuralElement, RunRecord, Asset } from '../src/types';

// Minimal valid 1x1 PNG bytes for PNG metadata round-trip tests
function createMinimalPngBlob(): Blob {
  const bytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG signature
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, // IHDR length + type
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde, // bit depth/color + CRC
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, // IEND
    0xae, 0x42, 0x60, 0x82,
  ]);
  return new Blob([bytes], { type: 'image/png' });
}

describe('V2 Store Features (Undo/Redo, Snapshots, Presets, Reroll, Run Metadata, Rating)', () => {
  const baseStructure: StructuralElement[] = [
    {
      id: 'elem_1',
      name: 'Subject',
      enabled: true,
      content: 'A {{random:Mood:sunny|rainy|foggy}} portrait with {{text:Hero:wanderer}}',
      autoRemoveEmptyLines: true,
    },
    {
      id: 'elem_2',
      name: 'Style',
      enabled: true,
      content: '{{select:Lens:35mm|50mm|85mm}} cinematic',
      autoRemoveEmptyLines: true,
    },
  ];

  beforeEach(async () => {
    await db.workspaces.clear();
    await db.folders.clear();
    await db.projects.clear();
    await db.prompts.clear();
    await db.versions.clear();
    await db.runs.clear();
    await db.assets.clear();
    await db.variables.clear();
    await db.promptUIStates.clear();

    await db.projects.add({
      id: 'proj_t',
      name: 'Test Project',
      tags: ['test'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await db.prompts.add({
      id: 'prompt_t',
      projectId: 'proj_t',
      name: 'Test Prompt',
      tags: ['portrait'],
      currentVersionId: 'ver_initial',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await db.versions.add({
      id: 'ver_initial',
      promptId: 'prompt_t',
      structure: JSON.parse(JSON.stringify(baseStructure)),
      isAutoSave: false,
      createdAt: Date.now() - 5000,
    });

    useWorkspaceStore.setState({
      projects: [],
      prompts: [],
      selectedProjectId: 'proj_t',
      selectedPromptId: 'prompt_t',
    });

    await usePromptStore.getState().loadPrompt('prompt_t');
    await useGalleryStore.getState().loadGalleryData();
  });

  it('supports undo and redo for structure mutations', () => {
    const store = usePromptStore.getState();
    expect(store.past.length).toBe(0);
    expect(store.future.length).toBe(0);

    // Toggle element enabled -> pushes to past
    usePromptStore.getState().toggleElement('elem_1');
    expect(usePromptStore.getState().structure[0].enabled).toBe(false);
    expect(usePromptStore.getState().past.length).toBe(1);

    // Add element -> pushes to past
    usePromptStore.getState().addElement({ name: 'Lighting', content: 'neon' });
    expect(usePromptStore.getState().structure.length).toBe(3);
    expect(usePromptStore.getState().past.length).toBe(2);

    // Undo add
    usePromptStore.getState().undo();
    expect(usePromptStore.getState().structure.length).toBe(2);
    expect(usePromptStore.getState().structure[0].enabled).toBe(false);
    expect(usePromptStore.getState().future.length).toBe(1);

    // Undo toggle
    usePromptStore.getState().undo();
    expect(usePromptStore.getState().structure[0].enabled).toBe(true);
    expect(usePromptStore.getState().past.length).toBe(0);
    expect(usePromptStore.getState().future.length).toBe(2);

    // Redo toggle
    usePromptStore.getState().redo();
    expect(usePromptStore.getState().structure[0].enabled).toBe(false);
    expect(usePromptStore.getState().future.length).toBe(1);
  });

  it('saves, lists, and restores prompt version snapshots', async () => {
    const snap1 = await usePromptStore.getState().saveSnapshot();
    expect(snap1).toBeTruthy();

    // Mutate structure after snapshot
    usePromptStore.getState().updateElement('elem_1', { content: 'Modified content' });
    await usePromptStore.getState().savePromptNow();
    expect(usePromptStore.getState().structure[0].content).toBe('Modified content');

    await usePromptStore.getState().loadVersions('prompt_t');
    expect(usePromptStore.getState().versions.length).toBeGreaterThanOrEqual(2);

    // Restore original snapshot
    await usePromptStore.getState().restoreVersion(snap1!.id);
    expect(usePromptStore.getState().structure[0].content).toContain('{{random:Mood:sunny|rainy|foggy}}');
  });

  it('saves, loads, and deletes named control presets per prompt', async () => {
    usePromptStore.getState().setControlValues({ Hero: 'cyber-monk', Lens: '85mm' });
    const preset = usePromptStore.getState().saveControlPreset('Noir Setup');
    expect(preset.name).toBe('Noir Setup');
    expect(usePromptStore.getState().controlPresets.length).toBe(1);

    // Change control values and reload preset
    usePromptStore.getState().setControlValues({ Hero: 'pilot', Lens: '35mm' });
    expect(usePromptStore.getState().controlValues.Hero).toBe('pilot');

    usePromptStore.getState().loadControlPreset(preset.id);
    expect(usePromptStore.getState().controlValues.Hero).toBe('cyber-monk');
    expect(usePromptStore.getState().controlValues.Lens).toBe('85mm');

    // Delete preset
    usePromptStore.getState().deleteControlPreset(preset.id);
    expect(usePromptStore.getState().controlPresets.length).toBe(0);
  });

  it('rerolls {{random:...}} controls into valid options', () => {
    const rolled = usePromptStore.getState().rerollRandomControls();
    expect(rolled.Mood).toBeDefined();
    expect(['sunny', 'rainy', 'foggy']).toContain(rolled.Mood);
    expect(usePromptStore.getState().controlValues.Mood).toBe(rolled.Mood);
  });

  it('updates run metadata (seed, aspectRatio, notes) and asset star rating', async () => {
    const run: RunRecord = {
      id: 'run_meta_1',
      promptId: 'prompt_t',
      promptName: 'Test Prompt',
      projectId: 'proj_t',
      projectName: 'Test Project',
      versionId: 'ver_initial',
      renderedPrompt: 'rendered',
      controlValues: {},
      structureSnapshot: baseStructure,
      createdAt: Date.now(),
    };
    const asset: Asset = {
      id: 'asset_meta_1',
      runId: 'run_meta_1',
      promptId: 'prompt_t',
      projectId: 'proj_t',
      originalBlob: createMinimalPngBlob(),
      thumbnailBlob: createMinimalPngBlob(),
      mimeType: 'image/png',
      width: 1,
      height: 1,
      sizeBytes: 42,
      isFavorite: false,
      rating: 0,
      createdAt: Date.now(),
    };
    await db.runs.add(run);
    await db.assets.add(asset);
    await useGalleryStore.getState().loadGalleryData();
    useGalleryStore.getState().setSelectedAsset(asset);

    await useGalleryStore.getState().updateRunMetadata('run_meta_1', {
      seed: '424242',
      aspectRatio: '16:9',
      notes: 'Crisp rim light',
    });

    const updatedRun = await db.runs.get('run_meta_1');
    expect(updatedRun?.seed).toBe('424242');
    expect(updatedRun?.aspectRatio).toBe('16:9');
    expect(updatedRun?.notes).toBe('Crisp rim light');

    await useGalleryStore.getState().rateAsset('asset_meta_1', 4);
    const updatedAsset = await db.assets.get('asset_meta_1');
    expect(updatedAsset?.rating).toBe(4);
    expect(useGalleryStore.getState().selectedAsset?.rating).toBe(4);
  });

  it('reconstructs a RunRecord from embedded PromptStruct PNG metadata on attachAsset', async () => {
    const rawPng = createMinimalPngBlob();
    const embeddedPng = await embedMetadataInPNG(rawPng, {
      prompt: 'Embedded neon samurai portrait',
      promptName: 'Imported Samurai',
      projectName: 'External Pack',
      modelProfile: 'Flux.1 Dev',
      seed: '998877',
      aspectRatio: '3:4',
      controlValues: { Mood: 'foggy' },
      structure: baseStructure,
      exportedFrom: 'PromptStruct V2',
    });

    const asset = await useGalleryStore.getState().attachAsset(embeddedPng);
    const run = await db.runs.get(asset.runId);
    expect(run).toBeDefined();
    expect(run?.renderedPrompt).toBe('Embedded neon samurai portrait');
    expect(run?.promptName).toBe('Imported Samurai');
    expect(run?.modelProfile).toBe('Flux.1 Dev');
    expect(run?.seed).toBe('998877');
    expect(run?.aspectRatio).toBe('3:4');
  });
});
