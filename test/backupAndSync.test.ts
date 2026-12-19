import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../src/lib/db', async () => {
  const { createMockDb } = await import('./helpers/mockDb');
  return { db: createMockDb(), initializeDatabase: vi.fn() };
});

import { db } from '../src/lib/db';
import {
  buildWorkspaceExport,
  detectImportConflicts,
  importBundleWithStrategy,
} from '../src/utils/backupUtils';
import { isFolderSyncSupported, saveWorkspaceToFolder } from '../src/utils/folderSync';

describe('Backup/Export (promptUIStates + assets) & Conflict Resolution & Folder Sync', () => {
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

    await db.workspaces.add({ id: 'ws_1', name: 'Main WS', createdAt: 1 });
    await db.folders.add({ id: 'f_1', workspaceId: 'ws_1', name: 'Folder A', createdAt: 1 });
    await db.projects.add({ id: 'p_1', folderId: 'f_1', name: 'Project One', tags: [], createdAt: 1, updatedAt: 1 });
    await db.prompts.add({
      id: 'pr_1',
      projectId: 'p_1',
      name: 'Prompt One',
      tags: [],
      currentVersionId: 'v_1',
      createdAt: 1,
      updatedAt: 1,
    });
    await db.versions.add({
      id: 'v_1',
      promptId: 'pr_1',
      structure: [{ id: 'e_1', name: 'Core', enabled: true, content: 'hello', autoRemoveEmptyLines: true }],
      createdAt: 1,
    });
    await db.variables.add({ name: '#cam', value: '50mm', updatedAt: 1 });
    await db.promptUIStates.add({
      promptId: 'pr_1',
      starredControls: { e_1: ['Mood'] },
      starredTextBoxes: ['e_1'],
      uiGlobalControlValues: { Mood: 'dark' },
      uiCollapsedByElementId: {},
      controlPresets: [{ id: 'preset_1', name: 'Dark', controlValues: { Mood: 'dark' }, createdAt: 1 }],
    });
  });

  it('includes promptUIStates in workspace export by default and omits assets unless requested', async () => {
    const basic = await buildWorkspaceExport({ includeAssets: false });
    expect(basic.version).toBe('2.0');
    expect(basic.promptUIStates?.length).toBe(1);
    expect(basic.promptUIStates?.[0].starredTextBoxes).toEqual(['e_1']);
    expect(basic.promptUIStates?.[0].controlPresets?.[0].name).toBe('Dark');
    expect(basic.assets).toBeUndefined();
  });

  it('detects conflicts on existing IDs and respects skip, overwrite, and duplicate strategies', async () => {
    const incoming = {
      version: '2.0',
      projects: [{ id: 'p_1', name: 'Project One Updated', tags: [], createdAt: 1, updatedAt: 2 }],
      prompts: [{ id: 'pr_1', projectId: 'p_1', name: 'Prompt One Updated', tags: [], currentVersionId: 'v_1', createdAt: 1, updatedAt: 2 }],
      versions: [{ id: 'v_1', promptId: 'pr_1', structure: [], createdAt: 2 }],
    };

    const conflicts = await detectImportConflicts(incoming);
    expect(conflicts.length).toBe(2); // p_1 and pr_1

    // SKIP leaves existing untouched
    await importBundleWithStrategy(incoming, 'skip');
    expect((await db.projects.get('p_1'))?.name).toBe('Project One');

    // DUPLICATE creates new records with fresh IDs without overwriting
    await importBundleWithStrategy(incoming, 'duplicate');
    const allProjects = await db.projects.toArray();
    expect(allProjects.length).toBe(2);
    expect(allProjects.some(p => p.name === 'Project One Updated (Copy)')).toBe(true);

    // OVERWRITE updates existing record
    await importBundleWithStrategy(incoming, 'overwrite');
    expect((await db.projects.get('p_1'))?.name).toBe('Project One Updated');
  });

  it('gracefully reports folder sync unsupported when showDirectoryPicker is absent', async () => {
    const original = (window as any).showDirectoryPicker;
    delete (window as any).showDirectoryPicker;
    expect(isFolderSyncSupported()).toBe(false);
    await expect(saveWorkspaceToFolder({ test: 1 }, 'backup.json')).rejects.toThrow(/not supported/i);
    if (original) (window as any).showDirectoryPicker = original;
  });
});
