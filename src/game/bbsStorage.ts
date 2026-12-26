import { BbsProject } from './bbsTypes';

const DB_NAME = 'minecraft2_bbs_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects';
const ACTIVE_KEY = 'minecraft2_bbs_active_project_id';

function openBbsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function getActiveBbsProjectId(worldId?: string): string | null {
  try {
    const key = worldId ? `${ACTIVE_KEY}:${worldId}` : ACTIVE_KEY;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setActiveBbsProjectId(id: string, worldId?: string): void {
  try {
    const key = worldId ? `${ACTIVE_KEY}:${worldId}` : ACTIVE_KEY;
    if (!id) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, id);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function saveBbsProject(project: BbsProject): Promise<void> {
  try {
    const db = await openBbsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ ...project, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful no-op
  }
}

export async function loadAllBbsProjects(): Promise<BbsProject[]> {
  try {
    const db = await openBbsDB();
    const rows = await new Promise<BbsProject[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as BbsProject[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function deleteBbsProject(id: string): Promise<void> {
  try {
    const db = await openBbsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}
