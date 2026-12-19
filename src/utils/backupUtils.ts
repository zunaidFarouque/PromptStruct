import { db } from '@/lib/db';
import { generateId } from '@/lib/utils';
import type {
  WorkspaceExport,
  ImportConflict,
  ImportConflictStrategy,
  Asset,
  Project,
  Prompt,
  Version,
} from '@/types';

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to encode blob'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string, fallbackMime = 'image/webp'): Promise<Blob> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  if (blob.type) return blob;
  return new Blob([blob], { type: fallbackMime });
}

export async function buildWorkspaceExport(options?: {
  includeAssets?: boolean;
}): Promise<WorkspaceExport> {
  const includeAssets = options?.includeAssets ?? false;

  const workspace = (await db.workspaces.toArray())[0];
  const folders = await db.folders.toArray();
  const projects = await db.projects.toArray();
  const prompts = await db.prompts.toArray();
  const versions = await db.versions.toArray();
  const allVars = await db.variables.toArray();
  const runs = await db.runs.toArray();
  const promptUIStates = await db.promptUIStates.toArray();

  const varMap: Record<string, string> = {};
  allVars.forEach(v => {
    varMap[v.name] = v.value;
  });

  const payload: WorkspaceExport = {
    version: '2.0',
    workspace,
    folders,
    projects,
    prompts,
    versions,
    variables: varMap,
    runs,
    promptUIStates,
    exportedAt: new Date().toISOString(),
  };

  if (includeAssets) {
    const allAssets = await db.assets.toArray();
    payload.assets = await Promise.all(
      allAssets.map(async asset => {
        const { originalBlob, thumbnailBlob, ...rest } = asset;
        const dataUrl = await blobToDataUrl(originalBlob);
        const thumbnailDataUrl = await blobToDataUrl(thumbnailBlob);
        return { ...rest, dataUrl, thumbnailDataUrl };
      })
    );
  }

  return payload;
}

export async function detectImportConflicts(data: any): Promise<ImportConflict[]> {
  const conflicts: ImportConflict[] = [];

  const incomingProjects: Project[] = Array.isArray(data?.projects)
    ? data.projects
    : data?.project
    ? [data.project]
    : [];

  for (const proj of incomingProjects) {
    if (!proj?.id) continue;
    const existing = await db.projects.get(proj.id);
    if (existing) {
      conflicts.push({
        id: proj.id,
        name: proj.name || proj.id,
        type: 'project',
        resolution: 'overwrite',
      });
    }
  }

  const incomingPrompts: Prompt[] = Array.isArray(data?.prompts)
    ? data.prompts
    : data?.prompt
    ? [data.prompt]
    : [];

  for (const prompt of incomingPrompts) {
    if (!prompt?.id) continue;
    const existing = await db.prompts.get(prompt.id);
    if (existing) {
      conflicts.push({
        id: prompt.id,
        name: prompt.name || prompt.id,
        type: 'prompt',
        resolution: 'overwrite',
      });
    }
  }

  return conflicts;
}

export interface ImportSummary {
  projectsImported: number;
  promptsImported: number;
  versionsImported: number;
  uiStatesImported: number;
  assetsImported: number;
  skipped: number;
}

export async function importBundleWithStrategy(
  data: any,
  strategy: ImportConflictStrategy = 'overwrite'
): Promise<ImportSummary> {
  const summary: ImportSummary = {
    projectsImported: 0,
    promptsImported: 0,
    versionsImported: 0,
    uiStatesImported: 0,
    assetsImported: 0,
    skipped: 0,
  };

  if (!data || typeof data !== 'object') {
    throw new Error('Unrecognized JSON format');
  }

  const projectIdMap = new Map<string, string>();
  const promptIdMap = new Map<string, string>();
  const versionIdMap = new Map<string, string>();

  // Folders
  if (Array.isArray(data.folders)) {
    for (const f of data.folders) {
      await db.folders.put(f);
    }
  }

  // Projects
  const incomingProjects: Project[] = Array.isArray(data.projects)
    ? data.projects
    : data.project
    ? [data.project]
    : [];

  for (const proj of incomingProjects) {
    const existing = await db.projects.get(proj.id);
    if (existing && strategy === 'skip') {
      summary.skipped++;
      continue;
    }
    if (existing && strategy === 'duplicate') {
      const newId = generateId('proj');
      projectIdMap.set(proj.id, newId);
      await db.projects.put({
        ...proj,
        id: newId,
        name: `${proj.name} (Copy)`,
        updatedAt: Date.now(),
      });
      summary.projectsImported++;
    } else {
      await db.projects.put(proj);
      summary.projectsImported++;
    }
  }

  // Prompts
  const incomingPrompts: Prompt[] = Array.isArray(data.prompts)
    ? data.prompts
    : data.prompt
    ? [data.prompt]
    : [];

  for (const pr of incomingPrompts) {
    const existing = await db.prompts.get(pr.id);
    if (existing && strategy === 'skip') {
      summary.skipped++;
      continue;
    }
    const targetProjectId = projectIdMap.get(pr.projectId) || pr.projectId;
    if (existing && strategy === 'duplicate') {
      const newPromptId = generateId('prompt');
      const newVerId = generateId('ver');
      promptIdMap.set(pr.id, newPromptId);
      versionIdMap.set(pr.currentVersionId, newVerId);
      await db.prompts.put({
        ...pr,
        id: newPromptId,
        projectId: targetProjectId,
        name: `${pr.name} (Copy)`,
        currentVersionId: newVerId,
        updatedAt: Date.now(),
      });
      summary.promptsImported++;
    } else {
      await db.prompts.put({ ...pr, projectId: targetProjectId });
      summary.promptsImported++;
    }
  }

  // Versions
  const incomingVersions: Version[] = Array.isArray(data.versions) ? data.versions : [];
  for (const v of incomingVersions) {
    const mappedPromptId = promptIdMap.get(v.promptId);
    const mappedVersionId = versionIdMap.get(v.id);
    if (mappedPromptId && mappedVersionId) {
      await db.versions.put({ ...v, id: mappedVersionId, promptId: mappedPromptId });
      summary.versionsImported++;
    } else if (strategy === 'skip') {
      const existing = await db.versions.get(v.id);
      if (existing) {
        summary.skipped++;
        continue;
      }
      await db.versions.put(v);
      summary.versionsImported++;
    } else {
      await db.versions.put(mappedPromptId ? { ...v, id: generateId('ver'), promptId: mappedPromptId } : v);
      summary.versionsImported++;
    }
  }

  // Variables
  if (data.variables && typeof data.variables === 'object') {
    for (const [k, v] of Object.entries(data.variables)) {
      if (strategy === 'skip') {
        const existing = await db.variables.get(k);
        if (existing) continue;
      }
      await db.variables.put({ name: k, value: String(v), updatedAt: Date.now() });
    }
  }

  // Runs
  if (Array.isArray(data.runs)) {
    for (const r of data.runs) {
      const mappedProjectId = projectIdMap.get(r.projectId) || r.projectId;
      const mappedPromptId = promptIdMap.get(r.promptId) || r.promptId;
      if (strategy === 'skip') {
        const existing = await db.runs.get(r.id);
        if (existing) continue;
      }
      await db.runs.put({
        ...r,
        id: strategy === 'duplicate' && promptIdMap.has(r.promptId) ? generateId('run') : r.id,
        projectId: mappedProjectId,
        promptId: mappedPromptId,
      });
    }
  }

  // Prompt UI States (starred controls, saved control values, presets)
  if (Array.isArray(data.promptUIStates)) {
    for (const uiState of data.promptUIStates) {
      const targetPromptId = promptIdMap.get(uiState.promptId) || uiState.promptId;
      if (strategy === 'skip') {
        const existing = await db.promptUIStates.get(targetPromptId);
        if (existing) continue;
      }
      await db.promptUIStates.put({ ...uiState, promptId: targetPromptId });
      summary.uiStatesImported++;
    }
  }

  // Optional embedded assets (base64 data URLs)
  if (Array.isArray(data.assets)) {
    for (const rawAsset of data.assets) {
      if (!rawAsset?.dataUrl) continue;
      if (strategy === 'skip') {
        const existing = await db.assets.get(rawAsset.id);
        if (existing) continue;
      }
      const { dataUrl, thumbnailDataUrl, ...rest } = rawAsset;
      const originalBlob = await dataUrlToBlob(dataUrl, rawAsset.mimeType || 'image/png');
      const thumbnailBlob = thumbnailDataUrl
        ? await dataUrlToBlob(thumbnailDataUrl, 'image/webp')
        : originalBlob;

      const asset: Asset = {
        ...(rest as Omit<Asset, 'originalBlob' | 'thumbnailBlob'>),
        id: strategy === 'duplicate' ? generateId('asset') : rest.id,
        projectId: projectIdMap.get(rest.projectId) || rest.projectId,
        promptId: promptIdMap.get(rest.promptId) || rest.promptId,
        originalBlob,
        thumbnailBlob,
      };
      await db.assets.put(asset);
      summary.assetsImported++;
    }
  }

  return summary;
}
