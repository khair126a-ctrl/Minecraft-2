import { ArmorSlotKind, BlockId, ItemId } from './types';

export type CustomModItemKind =
  | 'sword'
  | 'pickaxe'
  | 'axe'
  | 'shovel'
  | 'armor'
  | 'bow'
  | 'food'
  | 'item';

export interface CustomModBlock {
  id: string;
  name: string;
  textureDataUrl?: string;
  color: string;
  solid: boolean;
  glowing: boolean;
  hardness: number;
  baseBlockId: BlockId; // underlying block behavior/proxy for placement in voxel world
}

export interface CustomModItem {
  id: string;
  name: string;
  kind: CustomModItemKind;
  textureDataUrl?: string;
  color: string;
  damage: number;
  durability: number;
  speedMultiplier: number;
  hungerRestore: number;
  healthRestore: number;
  armorSlot?: ArmorSlotKind;
  defense?: number;
  rangedPower?: number;
  description: string;
  proxyItemId: ItemId; // real item slot backing in inventory/world
}

export interface CustomModRecipe {
  id: string;
  name: string;
  /** 9-slot 3×3 crafting grid; each slot is empty string, core ItemId, or "mod:<id>" */
  grid: string[];
  outputRef: string; // "mod:<id>" or core ItemId
  outputName: string;
  outputCount: number;
}

export interface UserMod {
  id: string;
  name: string;
  author: string;
  description: string;
  version: string;
  iconDataUrl?: string;
  enabled: boolean;
  createdAt: number;
  updatedAt: number;
  blocks: CustomModBlock[];
  items: CustomModItem[];
  recipes?: CustomModRecipe[];
}

export interface M2modPackFile {
  format: 'm2mod';
  version: 1;
  mod: UserMod;
}

const MODS_KEY = 'minecraft2_user_mods_v1';

export function makeModId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function normalizeMod(raw: unknown): UserMod | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Partial<UserMod>;
  if (typeof m.id !== 'string' || typeof m.name !== 'string' || !m.name.trim()) return null;
  const now = Date.now();
  return {
    id: m.id,
    name: m.name.slice(0, 40),
    author: typeof m.author === 'string' && m.author.trim() ? m.author.slice(0, 28) : 'Player',
    description: typeof m.description === 'string' ? m.description.slice(0, 180) : '',
    version: typeof m.version === 'string' && m.version.trim() ? m.version.slice(0, 16) : '1.0.0',
    iconDataUrl: typeof m.iconDataUrl === 'string' ? m.iconDataUrl : undefined,
    enabled: Boolean(m.enabled ?? true),
    createdAt: typeof m.createdAt === 'number' ? m.createdAt : now,
    updatedAt: typeof m.updatedAt === 'number' ? m.updatedAt : now,
    blocks: Array.isArray(m.blocks) ? m.blocks : [],
    items: Array.isArray(m.items) ? m.items : [],
    recipes: Array.isArray(m.recipes) ? m.recipes : [],
  };
}

export function loadUserMods(): UserMod[] {
  try {
    const raw = localStorage.getItem(MODS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeMod).filter((m): m is UserMod => Boolean(m));
  } catch {
    return [];
  }
}

export function saveUserMods(mods: UserMod[]): boolean {
  try {
    localStorage.setItem(MODS_KEY, JSON.stringify(mods));
    window.dispatchEvent(new CustomEvent('minecraft2-mods-updated'));
    return true;
  } catch {
    return false;
  }
}

export function getProxyItemForModKind(
  kind: CustomModItemKind,
  armorSlot?: ArmorSlotKind
): ItemId {
  switch (kind) {
    case 'sword':
      return 'diamond_sword';
    case 'pickaxe':
      return 'diamond_pickaxe';
    case 'axe':
      return 'diamond_axe';
    case 'shovel':
      return 'diamond_shovel';
    case 'armor':
      if (armorSlot === 'helmet') return 'diamond_helmet';
      if (armorSlot === 'leggings') return 'diamond_leggings';
      if (armorSlot === 'boots') return 'diamond_boots';
      return 'diamond_chestplate';
    case 'bow':
      return 'iron_sword';
    case 'food':
      return 'apple';
    case 'item':
    default:
      return 'amethyst_shard';
  }
}

export function getProxyBlockForModBlock(solid: boolean, glowing: boolean): BlockId {
  if (glowing) return BlockId.GLOWSTONE;
  if (!solid) return BlockId.BLUE_FLOWER;
  return BlockId.AMETHYST_BLOCK;
}

export function downscaleTextureDataUrl(file: File, maxSize = 64): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read texture image.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const w = Math.min(maxSize, Math.max(8, img.naturalWidth || 32));
        const h = Math.min(maxSize, Math.max(8, img.naturalHeight || 32));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function serializeModPack(mod: UserMod): string {
  const payload: M2modPackFile = {
    format: 'm2mod',
    version: 1,
    mod,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseModPackJson(text: string): { ok: true; mod: UserMod } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text);
    const rawMod = parsed?.format === 'm2mod' && parsed?.mod ? parsed.mod : parsed;
    const mod = normalizeMod(rawMod);
    if (!mod) return { ok: false, error: 'Invalid .m2mod file: mod name or structure missing.' };
    // Assign a fresh ID on import so importing never overwrites an existing pack accidentally
    const fresh: UserMod = {
      ...mod,
      id: makeModId('mod'),
      updatedAt: Date.now(),
    };
    return { ok: true, mod: fresh };
  } catch {
    return { ok: false, error: 'Could not read .m2mod file. Make sure it is valid JSON.' };
  }
}

export function downloadModPackFile(mod: UserMod): void {
  const safeName = mod.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mod-pack';
  const blob = new Blob([serializeModPack(mod)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.m2mod`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function getEnabledModItems(): Array<{ modName: string; item: CustomModItem }> {
  const mods = loadUserMods().filter((m) => m.enabled);
  const out: Array<{ modName: string; item: CustomModItem }> = [];
  for (const mod of mods) {
    for (const item of mod.items) {
      out.push({ modName: mod.name, item });
    }
  }
  return out;
}

export function getEnabledModBlocks(): Array<{ modName: string; block: CustomModBlock }> {
  const mods = loadUserMods().filter((m) => m.enabled);
  const out: Array<{ modName: string; block: CustomModBlock }> = [];
  for (const mod of mods) {
    for (const block of mod.blocks) {
      out.push({ modName: mod.name, block });
    }
  }
  return out;
}
