import { ChallengeGoals, NullableSlot } from './types';

export type ResolutionScale = 'fast' | 'balanced' | 'high';

export interface PerformanceSettings {
  renderDistance: number; // 2..8 chunks
  shadows: boolean;
  resolutionScale: ResolutionScale;
  lookSensitivity: number; // 0.5..2.0
  autoJump: boolean;
}

export interface SavedWorldRecord {
  id: string;
  name: string;
  seed: number;
  updatedAt: number;
  playerPos: [number, number, number];
  yaw: number;
  pitch: number;
  dayElapsed: number;
  endlessMode: boolean;
  goals: ChallengeGoals;
  selectedHotbarIndex: number;
  hotbar: NullableSlot[];
  bag: NullableSlot[];
  armor?: NullableSlot[];
  chestInventories?: Array<{ key: string; slots: NullableSlot[] }>;
  modifiedChunks: Array<{ key: string; data: Uint8Array }>;
}

export interface SavedWorldSummary {
  id: string;
  name: string;
  seed: number;
  updatedAt: number;
  endlessMode: boolean;
  modifiedChunkCount: number;
}

const SETTINGS_KEY = 'verdant_valley_settings_v1';
const DB_NAME = 'verdant_valley_worlds_db';
const DB_VERSION = 1;
const STORE_NAME = 'worlds';

export function getDefaultSettings(): PerformanceSettings {
  const isTouch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  return {
    renderDistance: isTouch ? 3 : 4,
    shadows: !isTouch,
    resolutionScale: isTouch ? 'balanced' : 'high',
    lookSensitivity: 1.0,
    autoJump: false,
  };
}

export function loadPerformanceSettings(): PerformanceSettings {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PerformanceSettings>;
    return {
      renderDistance: Math.max(
        2,
        Math.min(8, Number(parsed.renderDistance ?? defaults.renderDistance))
      ),
      shadows:
        typeof parsed.shadows === 'boolean' ? parsed.shadows : defaults.shadows,
      resolutionScale:
        parsed.resolutionScale === 'fast' ||
        parsed.resolutionScale === 'balanced' ||
        parsed.resolutionScale === 'high'
          ? parsed.resolutionScale
          : defaults.resolutionScale,
      lookSensitivity: Math.max(
        0.4,
        Math.min(2.2, Number(parsed.lookSensitivity ?? defaults.lookSensitivity))
      ),
      autoJump:
        typeof parsed.autoJump === 'boolean' ? parsed.autoJump : defaults.autoJump,
    };
  } catch {
    return defaults;
  }
}

export function savePerformanceSettings(settings: PerformanceSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function openWorldsDB(): Promise<IDBDatabase> {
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

export async function saveWorldToDB(record: SavedWorldRecord): Promise<void> {
  try {
    const db = await openWorldsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful no-op if IndexedDB is blocked
  }
}

export async function loadWorldFromDB(id: string): Promise<SavedWorldRecord | null> {
  try {
    const db = await openWorldsDB();
    const result = await new Promise<SavedWorldRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as SavedWorldRecord) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function listSavedWorlds(): Promise<SavedWorldSummary[]> {
  try {
    const db = await openWorldsDB();
    const records = await new Promise<SavedWorldRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as SavedWorldRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return records
      .map((r) => ({
        id: r.id,
        name: r.name,
        seed: r.seed,
        updatedAt: r.updatedAt,
        endlessMode: r.endlessMode,
        modifiedChunkCount: r.modifiedChunks?.length ?? 0,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function deleteSavedWorld(id: string): Promise<void> {
  try {
    const db = await openWorldsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}
