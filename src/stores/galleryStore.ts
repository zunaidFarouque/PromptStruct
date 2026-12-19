import { create } from 'zustand';
import { db } from '@/lib/db';
import type { Asset, RunRecord } from '@/types';
import { generateId } from '@/lib/utils';
import { processImageUpload, extractMetadataFromImage } from '@/utils/imageMetadata';
import { generateSampleGalleryData } from '@/utils/sampleAssets';
import { usePromptStore } from './promptStore';
import { useWorkspaceStore } from './workspaceStore';

interface GalleryFilter {
  projectId: string | null;
  promptId: string | null;
  onlyFavorites: boolean;
  onlyPending: boolean;
  searchQuery: string;
}

interface GalleryStoreState {
  assets: Asset[];
  runs: RunRecord[];
  activeFilter: GalleryFilter;
  selectedAsset: Asset | null;
  compareAssetIds: string[];
  isLoading: boolean;

  // Actions
  loadGalleryData: () => Promise<void>;
  setFilter: (filter: Partial<GalleryFilter>) => void;
  setSelectedAsset: (asset: Asset | null) => void;
  toggleCompareAsset: (assetId: string) => void;
  clearCompare: () => void;

  recordRun: (modelProfile?: string, seed?: string, aspectRatio?: string, notes?: string) => Promise<RunRecord>;
  attachAsset: (file: Blob, runId?: string, promptId?: string, projectId?: string) => Promise<Asset>;
  updateRunMetadata: (runId: string, updates: Partial<Pick<RunRecord, 'seed' | 'aspectRatio' | 'notes'>>) => Promise<void>;
  rateAsset: (assetId: string, rating: number) => Promise<void>;
  deleteAsset: (assetId: string) => Promise<void>;
  deleteRun: (runId: string) => Promise<void>;
  clearPendingRuns: () => Promise<void>;
  toggleFavoriteAsset: (assetId: string) => Promise<void>;

  restoreRunIntoEditor: (run: RunRecord) => Promise<void>;
  seedSampleGalleryData: () => Promise<void>;
}

export const useGalleryStore = create<GalleryStoreState>((set, get) => ({
  assets: [],
  runs: [],
  activeFilter: {
    projectId: null,
    promptId: null,
    onlyFavorites: false,
    onlyPending: false,
    searchQuery: '',
  },
  selectedAsset: null,
  compareAssetIds: [],
  isLoading: false,

  loadGalleryData: async () => {
    set({ isLoading: true });
    try {
      const assets = await db.assets.orderBy('createdAt').reverse().toArray();
      const runs = await db.runs.orderBy('createdAt').reverse().toArray();
      set({ assets, runs });
    } finally {
      set({ isLoading: false });
    }
  },

  setFilter: (partial) => {
    set(state => ({
      activeFilter: { ...state.activeFilter, ...partial },
    }));
  },

  setSelectedAsset: (selectedAsset) => set({ selectedAsset }),

  toggleCompareAsset: (assetId) => {
    set(state => {
      const exists = state.compareAssetIds.includes(assetId);
      if (exists) {
        return { compareAssetIds: state.compareAssetIds.filter(id => id !== assetId) };
      }
      if (state.compareAssetIds.length >= 4) {
        // Limit to 4 images max
        return { compareAssetIds: [...state.compareAssetIds.slice(1), assetId] };
      }
      return { compareAssetIds: [...state.compareAssetIds, assetId] };
    });
  },

  clearCompare: () => set({ compareAssetIds: [] }),

  recordRun: async (modelProfile = 'Flux.1 Schnell', seed, aspectRatio = '1:1', notes) => {
    const promptState = usePromptStore.getState();
    const wsState = useWorkspaceStore.getState();

    const activePromptId = promptState.activePromptId || wsState.selectedPromptId;
    if (!activePromptId) throw new Error('No active prompt to record');

    const prompt = await db.prompts.get(activePromptId);
    const project = prompt ? await db.projects.get(prompt.projectId) : null;
    const rendered = promptState.getRenderedPrompt();

    const runRecord: RunRecord = {
      id: generateId('run'),
      promptId: activePromptId,
      promptName: prompt?.name || 'Untitled Prompt',
      projectId: prompt?.projectId || '',
      projectName: project?.name || 'Untitled Project',
      versionId: prompt?.currentVersionId || '',
      renderedPrompt: rendered,
      controlValues: { ...promptState.controlValues },
      structureSnapshot: JSON.parse(JSON.stringify(promptState.structure)),
      modelProfile,
      seed,
      aspectRatio,
      notes,
      createdAt: Date.now(),
    };

    await db.runs.add(runRecord);
    set(state => ({ runs: [runRecord, ...state.runs] }));
    return runRecord;
  },

  attachAsset: async (file, runId, promptId, projectId) => {
    const processed = await processImageUpload(file);
    const metadata = await extractMetadataFromImage(file);

    // If runId not provided, link to the latest run or active prompt
    const promptState = usePromptStore.getState();
    const wsState = useWorkspaceStore.getState();

    const finalPromptId = promptId || promptState.activePromptId || wsState.selectedPromptId || '';
    const prompt = finalPromptId ? await db.prompts.get(finalPromptId) : null;
    const finalProjectId = projectId || prompt?.projectId || wsState.selectedProjectId || '';

    // If metadata contains promptstruct run data and no explicit runId was supplied, reconstruct a RunRecord
    let finalRunId = runId;
    if (!finalRunId) {
      if (metadata && (metadata.prompt || metadata.rawPrompt)) {
        const reconstructedRun: RunRecord = {
          id: generateId('run'),
          promptId: finalPromptId,
          promptName: metadata.promptName || prompt?.name || 'Imported Image Recipe',
          projectId: finalProjectId,
          projectName: metadata.projectName || 'Imported Metadata',
          versionId: prompt?.currentVersionId || '',
          renderedPrompt: String(metadata.prompt || metadata.rawPrompt || ''),
          controlValues: metadata.controlValues || {},
          structureSnapshot: Array.isArray(metadata.structure) ? metadata.structure : [],
          modelProfile: metadata.modelProfile,
          seed: metadata.seed,
          aspectRatio: metadata.aspectRatio,
          notes: metadata.notes,
          createdAt: Date.now(),
        };
        await db.runs.add(reconstructedRun);
        set(state => ({ runs: [reconstructedRun, ...state.runs] }));
        finalRunId = reconstructedRun.id;
      } else {
        // Find latest run for this prompt, or create one
        const existingRuns = await db.runs.where('promptId').equals(finalPromptId).reverse().sortBy('createdAt');
        if (existingRuns.length > 0) {
          finalRunId = existingRuns[0].id;
        } else {
          const newRun = await get().recordRun();
          finalRunId = newRun.id;
        }
      }
    }

    const asset: Asset = {
      id: generateId('asset'),
      runId: finalRunId,
      promptId: finalPromptId,
      projectId: finalProjectId,
      originalBlob: file,
      thumbnailBlob: processed.thumbnailBlob,
      mimeType: file.type || 'image/webp',
      width: processed.width,
      height: processed.height,
      sizeBytes: processed.sizeBytes,
      isFavorite: false,
      createdAt: Date.now(),
    };

    await db.assets.add(asset);
    set(state => ({ assets: [asset, ...state.assets] }));
    return asset;
  },

  updateRunMetadata: async (runId, updates) => {
    const existing = await db.runs.get(runId);
    if (!existing) return;
    await db.runs.update(runId, updates);
    set(state => ({
      runs: state.runs.map(r => (r.id === runId ? { ...r, ...updates } : r)),
    }));
  },

  rateAsset: async (assetId, rating) => {
    const clamped = Math.max(0, Math.min(5, Math.round(rating)));
    const existing = await db.assets.get(assetId);
    if (!existing) return;
    await db.assets.update(assetId, { rating: clamped });
    set(state => ({
      assets: state.assets.map(a => (a.id === assetId ? { ...a, rating: clamped } : a)),
      selectedAsset: state.selectedAsset?.id === assetId ? { ...state.selectedAsset, rating: clamped } : state.selectedAsset,
    }));
  },

  deleteAsset: async (assetId) => {
    await db.assets.delete(assetId);
    set(state => ({
      assets: state.assets.filter(a => a.id !== assetId),
      selectedAsset: state.selectedAsset?.id === assetId ? null : state.selectedAsset,
      compareAssetIds: state.compareAssetIds.filter(id => id !== assetId),
    }));
  },

  deleteRun: async (runId) => {
    await db.runs.delete(runId);
    set(state => ({
      runs: state.runs.filter(r => r.id !== runId),
    }));
  },

  clearPendingRuns: async () => {
    const { assets, runs } = get();
    const attachedRunIds = new Set(assets.map(a => a.runId));
    const pendingIds = runs.filter(r => !attachedRunIds.has(r.id)).map(r => r.id);
    if (pendingIds.length === 0) return;

    await db.runs.bulkDelete(pendingIds);
    const pendingSet = new Set(pendingIds);
    set(state => ({
      runs: state.runs.filter(r => !pendingSet.has(r.id)),
    }));
  },

  toggleFavoriteAsset: async (assetId) => {
    const asset = await db.assets.get(assetId);
    if (!asset) return;
    const isFavorite = !asset.isFavorite;
    await db.assets.update(assetId, { isFavorite });
    set(state => ({
      assets: state.assets.map(a => (a.id === assetId ? { ...a, isFavorite } : a)),
      selectedAsset: state.selectedAsset?.id === assetId ? { ...state.selectedAsset, isFavorite } : state.selectedAsset,
    }));
  },

  restoreRunIntoEditor: async (run) => {
    const wsStore = useWorkspaceStore.getState();
    const promptStore = usePromptStore.getState();

    // Select the prompt and project
    wsStore.setSelectedProjectId(run.projectId);
    wsStore.setSelectedPromptId(run.promptId);

    // Apply the saved structure and control values
    if (run.structureSnapshot && run.structureSnapshot.length > 0) {
      promptStore.updateStructure(JSON.parse(JSON.stringify(run.structureSnapshot)));
    }
    if (run.controlValues) {
      promptStore.setControlValues(run.controlValues);
    }
  },

  seedSampleGalleryData: async () => {
    const { assets, runs } = generateSampleGalleryData(
      'prompt_cyberpunk_agent',
      'proj_cinematic_portraits',
      'Cinematic Character Portraits'
    );
    await db.runs.bulkAdd(runs);
    await db.assets.bulkAdd(assets);
    await get().loadGalleryData();
  },
}));
