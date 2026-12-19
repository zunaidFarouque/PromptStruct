/**
 * Local Folder Sync helper using the browser File System Access API.
 * Gracefully degrades on browsers that do not implement `showDirectoryPicker`.
 */

export function isFolderSyncSupported(): boolean {
  return typeof window !== 'undefined' && typeof (window as any).showDirectoryPicker === 'function';
}

export async function saveWorkspaceToFolder(
  payload: unknown,
  filename = `PromptStruct_Backup_${new Date().toISOString().slice(0, 10)}.json`
): Promise<{ filename: string; folderName: string }> {
  if (!isFolderSyncSupported()) {
    throw new Error('Local folder sync is not supported in this browser. Use JSON Export instead.');
  }

  const dirHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(JSON.stringify(payload, null, 2));
  await writable.close();

  return {
    filename,
    folderName: dirHandle.name || 'selected folder',
  };
}
