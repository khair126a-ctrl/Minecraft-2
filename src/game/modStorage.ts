import { BlockId, ItemId } from './types';

export type CustomModItemKind = 'sword' | 'pickaxe' | 'axe' | 'shovel' | 'food' | 'item';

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
  description: string;
  proxyItemId: ItemId; // real item slot backing in inventory/world
}

export interface UserMod {
  id: string;
  name: string;
  author: string;
  description: string;
  version: string;
  enabled: boolean;
  createdAt: number;
  updatedAt: number;
  blocks: CustomModBlock[];
  items: CustomModItem[];
}

const MODS_KEY = 'minecraft2_user_mods_v1';

export function makeModId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function loadUserMods(): UserMod[] {
  try {
    const raw = localStorage.getItem(MODS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((m): m is UserMod => Boolean(m && typeof m.id === 'string' && typeof m.name === 'string'));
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

export function getProxyItemForModKind(kind: CustomModItemKind): ItemId {
  switch (kind) {
    case 'sword':
      return 'diamond_sword';
    case 'pickaxe':
      return 'diamond_pickaxe';
    case 'axe':
      return 'diamond_axe';
    case 'shovel':
      return 'diamond_shovel';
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
