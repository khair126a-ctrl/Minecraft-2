import { ChallengeGoals, NullableSlot } from './types';

export type ResolutionScale = 'fast' | 'balanced' | 'high';

export type ControlButtonId = 'joy' | 'jump' | 'mine' | 'place' | 'crouch' | 'sprint';
export type CustomControlLayout = Partial<Record<ControlButtonId, { x: number; y: number }>>;

export interface PerformanceSettings {
  renderDistance: number; // 2..8 chunks
  shadows: boolean;
  resolutionScale: ResolutionScale;
  lookSensitivity: number; // 0.4..2.2
  fov: number; // 50..120 degrees
  gamma: number; // 0.4..1.35 brightness/exposure multiplier (darker default)
  autoJump: boolean;
  showPovButton: boolean;
  showEmoteButton: boolean;
  showBbsButton: boolean;
  showBuilderButton: boolean;
  shaderPreset: string;
  texturePack: string;
  // Custom controls settings
  controlScale: number; // 0.7..1.4
  controlOpacity: number; // 0.35..1.0
  invertY: boolean;
  swapControls: boolean;
  autoSprint: boolean;
  showSprintButton: boolean;
  customControlLayout?: CustomControlLayout;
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
  isCreative?: boolean;
  health?: number;
  hunger?: number;
  goals: ChallengeGoals;
  selectedHotbarIndex: number;
  hotbar: NullableSlot[];
  bag: NullableSlot[];
  armor?: NullableSlot[];
  chestInventories?: Array<{ key: string; slots: NullableSlot[] }>;
  bedFacings?: Array<{ key: string; dir: number }>;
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

const SETTINGS_KEY = 'verdant_valley_settings_v2';
const LEGACY_SETTINGS_KEY = 'verdant_valley_settings_v1';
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
    resolutionScale: 'high',
    lookSensitivity: 1.0,
    fov: 70,
    gamma: 0.76,
    autoJump: false,
    showPovButton: false,
    showEmoteButton: true,
    showBbsButton: true,
    showBuilderButton: true,
    shaderPreset: 'default',
    texturePack: 'classic_hd',
    controlScale: 1.0,
    controlOpacity: 0.9,
    invertY: false,
    swapControls: false,
    autoSprint: false,
    showSprintButton: true,
    customControlLayout: undefined,
  };
}

export function loadPerformanceSettings(): PerformanceSettings {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      // One-time upgrade from v1: preserve user controls while boosting resolution to sharp native
      const legacyRaw = localStorage.getItem(LEGACY_SETTINGS_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Partial<PerformanceSettings>;
        const migrated: PerformanceSettings = {
          ...defaults,
          renderDistance: Math.max(
            2,
            Math.min(8, Number(legacy.renderDistance ?? defaults.renderDistance))
          ),
          shadows:
            typeof legacy.shadows === 'boolean' ? legacy.shadows : defaults.shadows,
          resolutionScale: 'high',
          lookSensitivity: Math.max(
            0.4,
            Math.min(2.2, Number(legacy.lookSensitivity ?? defaults.lookSensitivity))
          ),
          autoJump:
            typeof legacy.autoJump === 'boolean' ? legacy.autoJump : defaults.autoJump,
          showPovButton:
            typeof legacy.showPovButton === 'boolean'
              ? legacy.showPovButton
              : defaults.showPovButton,
          showEmoteButton:
            typeof legacy.showEmoteButton === 'boolean'
              ? legacy.showEmoteButton
              : defaults.showEmoteButton,
          showBbsButton:
            typeof legacy.showBbsButton === 'boolean'
              ? legacy.showBbsButton
              : defaults.showBbsButton,
          showBuilderButton:
            typeof legacy.showBuilderButton === 'boolean'
              ? legacy.showBuilderButton
              : defaults.showBuilderButton,
        };
        savePerformanceSettings(migrated);
        return migrated;
      }
      return defaults;
    }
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
      fov: Math.max(
        50,
        Math.min(120, Math.round(Number(parsed.fov ?? defaults.fov)))
      ),
      gamma: Math.max(
        0.4,
        Math.min(1.35, Number(parsed.gamma ?? defaults.gamma))
      ),
      autoJump:
        typeof parsed.autoJump === 'boolean' ? parsed.autoJump : defaults.autoJump,
      showPovButton:
        typeof parsed.showPovButton === 'boolean'
          ? parsed.showPovButton
          : defaults.showPovButton,
      showEmoteButton:
        typeof parsed.showEmoteButton === 'boolean'
          ? parsed.showEmoteButton
          : defaults.showEmoteButton,
      showBbsButton:
        typeof parsed.showBbsButton === 'boolean'
          ? parsed.showBbsButton
          : defaults.showBbsButton,
      showBuilderButton:
        typeof parsed.showBuilderButton === 'boolean'
          ? parsed.showBuilderButton
          : defaults.showBuilderButton,
      shaderPreset:
        typeof parsed.shaderPreset === 'string' && parsed.shaderPreset.length > 0
          ? parsed.shaderPreset
          : defaults.shaderPreset,
      texturePack:
        typeof parsed.texturePack === 'string' && parsed.texturePack.length > 0
          ? parsed.texturePack
          : defaults.texturePack,
      controlScale: Math.max(
        0.7,
        Math.min(1.4, Number(parsed.controlScale ?? defaults.controlScale))
      ),
      controlOpacity: Math.max(
        0.35,
        Math.min(1.0, Number(parsed.controlOpacity ?? defaults.controlOpacity))
      ),
      invertY:
        typeof parsed.invertY === 'boolean' ? parsed.invertY : defaults.invertY,
      swapControls:
        typeof parsed.swapControls === 'boolean'
          ? parsed.swapControls
          : defaults.swapControls,
      autoSprint:
        typeof parsed.autoSprint === 'boolean' ? parsed.autoSprint : defaults.autoSprint,
      showSprintButton:
        typeof parsed.showSprintButton === 'boolean'
          ? parsed.showSprintButton
          : defaults.showSprintButton,
      customControlLayout:
        parsed.customControlLayout && typeof parsed.customControlLayout === 'object'
          ? parsed.customControlLayout
          : undefined,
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

export async function renameSavedWorld(id: string, newName: string): Promise<void> {
  const clean = newName.trim().slice(0, 40);
  if (!clean) return;
  try {
    const db = await openWorldsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const rec = getReq.result as SavedWorldRecord | undefined;
        if (rec) {
          rec.name = clean;
          store.put(rec);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}
