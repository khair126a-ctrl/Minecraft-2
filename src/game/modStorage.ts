import {
  clearModIconDataUrls,
  notifyTextureSubscribers,
  setModBlockFaces,
  setModIconDataUrl,
} from './textures';
import {
  ArmorSlotKind,
  BlockId,
  ITEM_DEFS,
  ItemDefinition,
  ItemId,
  ToolKind,
} from './types';

export type CustomModItemKind =
  | 'sword'
  | 'pickaxe'
  | 'axe'
  | 'shovel'
  | 'armor'
  | 'bow'
  | 'food'
  | 'item';

export type ModRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type ModEffect =
  | 'none'
  | 'fire_aspect'
  | 'glow'
  | 'knockback'
  | 'haste'
  | 'speed'
  | 'jump_boost'
  | 'regen';

export type ModStepSound = 'stone' | 'wood' | 'grass' | 'glass' | 'metal';

export type ModMobBehavior = 'passive' | 'neutral' | 'hostile';

export type BlockFaceKey = 'top' | 'bottom' | 'north' | 'south' | 'east' | 'west';

export interface CustomBlockFaces {
  top?: string;
  bottom?: string;
  north?: string;
  south?: string;
  east?: string;
  west?: string;
}

export interface CustomModBlock {
  id: string;
  name: string;
  textureDataUrl?: string;
  faceTextures?: CustomBlockFaces;
  color: string;
  solid: boolean;
  glowing: boolean;
  hardness: number;
  lightLevel?: number;
  flammable?: boolean;
  stepSound?: ModStepSound;
  stackSize?: number;
  baseBlockId: BlockId; // underlying voxel collision/lighting proxy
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
  rarity?: ModRarity;
  effect?: ModEffect;
  stackSize?: number;
  description: string;
  proxyItemId: ItemId; // legacy reference kept for backward compatibility
}

export interface CustomMobPart {
  id: string;
  name: string;
  size: [number, number, number];
  pos: [number, number, number];
  rot: [number, number, number];
  color: string;
  glow?: boolean;
}

export interface CustomMobLootEntry {
  itemRef: string;
  chance: number; // 1..100
  min: number;
  max: number;
}

export interface CustomModMob {
  id: string;
  name: string;
  behavior: ModMobBehavior;
  maxHp: number;
  attackDamage: number;
  speed: number;
  scale: number;
  dropItemRef: string;
  color: string;
  textureDataUrl?: string;
  spawnBiomes?: string[];
  spawnChance?: number; // 1..100
  lootTable?: CustomMobLootEntry[];
  modelParts?: CustomMobPart[];
}

export interface M2mobFile {
  format: 'm2mob';
  version: 1;
  mob: CustomModMob;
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

export type DimensionTerrainStyle = 'hills' | 'islands' | 'flat' | 'cavern';
export type DimensionSurfaceDecor = 'none' | 'pillars' | 'crystals' | 'pools' | 'trees' | 'shrines';
export type DimensionTimeLock = 'cycle' | 'day' | 'sunset' | 'night';
export type DimensionMobPool = 'none' | 'passive' | 'nether';
export type DimensionParticleType =
  | 'none'
  | 'sparkles'
  | 'ash'
  | 'embers'
  | 'snow'
  | 'spores'
  | 'void';

export type TreeCanopyShape = 'round' | 'pine' | 'flat' | 'giant' | 'weeping';

export interface CustomModTree {
  id: string;
  name: string;
  trunkBlock: string; // vanilla block itemId or "mod:<blockId>"
  leavesBlock: string; // vanilla block itemId or "mod:<blockId>"
  accentBlock?: string; // optional glowing/fruit block inside canopy
  height: number; // 3..14
  canopyRadius: number; // 1..4
  canopyShape: TreeCanopyShape;
  spawnChance: number; // 5..100
  glowingLeaves?: boolean;
}

export interface CustomModBiome {
  id: string;
  name: string;
  topBlock: string;
  midBlock: string;
  bottomBlock: string;
  liquidBlock: string;
  accentBlock: string;
  skyColor: string;
  fogColor: string;
  fogPercent: number; // 0..100
  particleType: DimensionParticleType;
  particleDensity: number; // 0..100
  particleColor?: string;
  treeIds: string[];
  mobPool: DimensionMobPool;
  rarity: number; // 1..10 (higher = more common)
  widthBlocks?: number; // width of each biome region in blocks (>= 16, no upper limit)
  enabled: boolean;
}

export interface CustomModDimension {
  id: string;
  name: string;
  slotIndex: number; // 0..15 maps to dedicated region in world coords
  topBlock: string; // vanilla block itemId or "mod:<blockId>"
  midBlock: string; // middle layer block
  bottomBlock: string; // lowest layer block
  accentBlock: string; // decor / pillars / crystal patch block
  liquidBlock: string; // 'air' | 'water' | 'magma_block' | etc.
  portalFrameRef: string; // vanilla block itemId or "mod:<blockId>"
  portalColor: string;
  skyColor: string;
  fogColor: string;
  fogPercent?: number; // 0..100
  particleType?: DimensionParticleType;
  particleDensity?: number; // 0..100
  particleColor?: string;
  treeIds?: string[];
  terrainStyle: DimensionTerrainStyle;
  surfaceDecor: DimensionSurfaceDecor;
  baseHeight: number; // 8..28
  gravityScale: number; // 0.3..1.8
  timeLock: DimensionTimeLock;
  mobPool: DimensionMobPool;
  description?: string;
}

export interface M2dimFile {
  format: 'm2dim';
  version: 1;
  dimension: CustomModDimension;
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
  mobs?: CustomModMob[];
  recipes?: CustomModRecipe[];
  dimensions?: CustomModDimension[];
  trees?: CustomModTree[];
  biomes?: CustomModBiome[];
}

export interface M2modPackFile {
  format: 'm2mod';
  version: 1;
  mod: UserMod;
}

export const MOD_RARITY_META: Record<ModRarity, { label: string; color: string; border: string }> = {
  common: { label: 'Common', color: '#CBD5E1', border: '#64748B' },
  uncommon: { label: 'Uncommon', color: '#4ADE80', border: '#16A34A' },
  rare: { label: 'Rare', color: '#38BDF8', border: '#0284C7' },
  epic: { label: 'Epic', color: '#C084FC', border: '#9333EA' },
  legendary: { label: 'Legendary', color: '#FACC15', border: '#CA8A04' },
};

export const MOD_EFFECT_META: Record<ModEffect, string> = {
  none: 'None',
  fire_aspect: 'Fire Aspect',
  glow: 'Enchanted Glow',
  knockback: 'Knockback',
  haste: 'Mining Haste',
  speed: 'Swiftness',
  jump_boost: 'Jump Boost',
  regen: 'Regeneration',
};

const MODS_KEY = 'minecraft2_user_mods_v1';

export const getModItemRuntimeId = (id: string): ItemId => `mod_item_${id}`;
export const getModBlockRuntimeId = (id: string): ItemId => `mod_block_${id}`;
export const getModEggRuntimeId = (id: string): ItemId => `mod_egg_${id}`;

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
    mobs: Array.isArray(m.mobs) ? m.mobs : [],
    recipes: Array.isArray(m.recipes) ? m.recipes : [],
    dimensions: Array.isArray(m.dimensions) ? m.dimensions : [],
    trees: Array.isArray(m.trees) ? m.trees : [],
    biomes: Array.isArray(m.biomes) ? m.biomes : [],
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
    syncEnabledModsIntoGame(mods);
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

/** Generate a crisp 16×16 pixel-art fallback icon when a mod entry has no custom painted texture yet. */
export function buildFallbackModIcon(kind: string, hexColor: string): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const c = hexColor || '#38BDF8';

  if (kind === 'block') {
    for (let y = 1; y < 15; y++) {
      for (let x = 1; x < 15; x++) {
        const edge = x === 1 || y === 1 || x === 14 || y === 14;
        ctx.fillStyle = edge ? 'rgba(0,0,0,0.45)' : c;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(2, 2, 11, 2);
    ctx.fillRect(2, 2, 2, 11);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(3, 12, 11, 2);
    return canvas.toDataURL('image/png');
  }

  if (kind === 'egg') {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(5, 2, 6, 12);
    ctx.fillRect(4, 4, 8, 9);
    ctx.fillRect(3, 6, 10, 6);
    ctx.fillStyle = c;
    ctx.fillRect(5, 5, 2, 2);
    ctx.fillRect(9, 7, 2, 3);
    ctx.fillRect(6, 10, 2, 2);
    return canvas.toDataURL('image/png');
  }

  if (kind === 'sword') {
    ctx.fillStyle = '#6B4423';
    ctx.fillRect(2, 12, 2, 2);
    ctx.fillRect(3, 11, 2, 2);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(4, 9, 4, 1);
    ctx.fillRect(6, 9, 1, 4);
    ctx.fillStyle = c;
    for (let i = 0; i < 7; i++) {
      ctx.fillRect(6 + i, 9 - i, 2, 2);
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(12, 2, 2, 2);
    return canvas.toDataURL('image/png');
  }

  if (kind === 'pickaxe') {
    ctx.fillStyle = '#784F2A';
    for (let i = 0; i < 9; i++) ctx.fillRect(3 + i, 12 - i, 1, 2);
    ctx.fillStyle = c;
    ctx.fillRect(4, 2, 9, 2);
    ctx.fillRect(11, 3, 2, 8);
    ctx.fillRect(3, 3, 2, 2);
    return canvas.toDataURL('image/png');
  }

  if (kind === 'axe') {
    ctx.fillStyle = '#784F2A';
    for (let i = 0; i < 9; i++) ctx.fillRect(3 + i, 12 - i, 1, 2);
    ctx.fillStyle = c;
    ctx.fillRect(6, 2, 6, 5);
    ctx.fillRect(8, 7, 4, 2);
    return canvas.toDataURL('image/png');
  }

  if (kind === 'armor') {
    ctx.fillStyle = c;
    ctx.fillRect(2, 3, 12, 4);
    ctx.fillRect(4, 7, 8, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(4, 4, 3, 2);
    return canvas.toDataURL('image/png');
  }

  // Gem / food / generic item diamond
  ctx.fillStyle = c;
  ctx.fillRect(5, 3, 6, 10);
  ctx.fillRect(3, 5, 10, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(5, 5, 3, 3);
  return canvas.toDataURL('image/png');
}

const registeredModIds = new Set<string>();

/** Register ALL enabled mod items, mod blocks, and mod spawn eggs directly into ITEM_DEFS + texture registry. */
export function syncEnabledModsIntoGame(modsInput?: UserMod[]): ItemId[] {
  // Remove previously registered mod entries cleanly
  for (const prevId of registeredModIds) {
    delete (ITEM_DEFS as Record<string, ItemDefinition>)[prevId];
  }
  registeredModIds.clear();
  clearModIconDataUrls();

  const mods = (modsInput ?? loadUserMods()).filter((m) => m.enabled);
  const addedIds: ItemId[] = [];

  for (const mod of mods) {
    for (const item of mod.items) {
      const runtimeId = getModItemRuntimeId(item.id);
      const isTool =
        item.kind === 'sword' ||
        item.kind === 'pickaxe' ||
        item.kind === 'axe' ||
        item.kind === 'shovel' ||
        item.kind === 'bow';
      const toolKind: ToolKind | undefined =
        item.kind === 'sword' || item.kind === 'bow'
          ? 'sword'
          : item.kind === 'pickaxe'
            ? 'pickaxe'
            : item.kind === 'axe'
              ? 'axe'
              : item.kind === 'shovel'
                ? 'shovel'
                : undefined;
      const category: ItemDefinition['category'] =
        item.kind === 'armor'
          ? 'armor'
          : item.kind === 'food'
            ? 'food'
            : isTool
              ? 'tool'
              : 'material';
      const maxStack =
        item.stackSize ?? (isTool || item.kind === 'armor' ? 1 : 64);

      const effectLabel =
        item.effect && item.effect !== 'none'
          ? ` · ${MOD_EFFECT_META[item.effect]}`
          : '';
      const def: ItemDefinition = {
        id: runtimeId,
        name: item.name,
        category,
        maxStack: Math.max(1, Math.min(64, maxStack)),
        toolKind,
        toolTier: isTool ? 5 : undefined,
        speedMultiplier: isTool ? Math.max(1, item.speedMultiplier * 5) : undefined,
        armorSlot: item.kind === 'armor' ? item.armorSlot ?? 'chestplate' : undefined,
        armorPoints: item.kind === 'armor' ? item.defense ?? 6 : undefined,
        accentColor: item.color,
        description: `${item.description || `${mod.name} custom ${item.kind}`}${effectLabel}`,
        isModEntry: true,
        modRarity: item.rarity ?? 'rare',
        modEffect: item.effect ?? 'none',
        modKind: item.kind,
        modAttackDamage: item.kind === 'bow' ? item.rangedPower ?? 12 : item.damage,
        modHunger: item.kind === 'food' ? item.hungerRestore : undefined,
        modHealth: item.kind === 'food' ? item.healthRestore : undefined,
        modGlowing: item.effect === 'glow' || item.effect === 'fire_aspect',
      };
      (ITEM_DEFS as Record<string, ItemDefinition>)[runtimeId] = def;
      registeredModIds.add(runtimeId);
      setModIconDataUrl(
        runtimeId,
        item.textureDataUrl || buildFallbackModIcon(item.kind, item.color)
      );
      addedIds.push(runtimeId);
    }

    for (const block of mod.blocks) {
      const runtimeId = getModBlockRuntimeId(block.id);
      const def: ItemDefinition = {
        id: runtimeId,
        name: block.name,
        category: 'block',
        maxStack: Math.max(1, Math.min(64, block.stackSize ?? 64)),
        placeBlock: block.baseBlockId,
        accentColor: block.color,
        description: `${mod.name} custom block${block.glowing ? ' · Emits Light' : ''}`,
        isModEntry: true,
        modRarity: block.glowing ? 'uncommon' : 'common',
        modKind: 'block',
        modGlowing: block.glowing,
      };
      (ITEM_DEFS as Record<string, ItemDefinition>)[runtimeId] = def;
      registeredModIds.add(runtimeId);
      const fallbackIcon = block.textureDataUrl || buildFallbackModIcon('block', block.color);
      const primaryIcon =
        block.faceTextures?.north ||
        block.faceTextures?.top ||
        block.faceTextures?.south ||
        fallbackIcon;
      setModIconDataUrl(runtimeId, primaryIcon);
      setModBlockFaces(runtimeId, {
        top: block.faceTextures?.top || primaryIcon,
        bottom: block.faceTextures?.bottom || primaryIcon,
        north: block.faceTextures?.north || primaryIcon,
        south: block.faceTextures?.south || primaryIcon,
        east: block.faceTextures?.east || primaryIcon,
        west: block.faceTextures?.west || primaryIcon,
      });
      addedIds.push(runtimeId);
    }

    for (const mob of mod.mobs ?? []) {
      const runtimeId = getModEggRuntimeId(mob.id);
      const def: ItemDefinition = {
        id: runtimeId,
        name: `${mob.name} Egg`,
        category: 'material',
        maxStack: 16,
        accentColor: mob.color,
        description: `Spawns ${mob.name} (${mob.behavior} · ${mob.maxHp} HP) from ${mod.name}`,
        isModEntry: true,
        modRarity: mob.behavior === 'hostile' ? 'epic' : 'uncommon',
        modKind: 'egg',
      };
      (ITEM_DEFS as Record<string, ItemDefinition>)[runtimeId] = def;
      registeredModIds.add(runtimeId);
      setModIconDataUrl(
        runtimeId,
        mob.textureDataUrl || buildFallbackModIcon('egg', mob.color)
      );
      addedIds.push(runtimeId);
    }
  }

  notifyTextureSubscribers();
  return addedIds;
}

export function getRegisteredModItemIds(): ItemId[] {
  return Array.from(registeredModIds) as ItemId[];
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

export const MOD_ITEM_TEMPLATES: Array<Omit<CustomModItem, 'id' | 'proxyItemId'>> = [
  {
    name: 'Inferno Blade',
    kind: 'sword',
    color: '#F97316',
    damage: 16,
    durability: 1200,
    speedMultiplier: 2.2,
    hungerRestore: 0,
    healthRestore: 0,
    rarity: 'legendary',
    effect: 'fire_aspect',
    description: 'Sets foes ablaze with fiery strikes.',
  },
  {
    name: 'Crystal Chestplate',
    kind: 'armor',
    color: '#38BDF8',
    damage: 0,
    durability: 1500,
    speedMultiplier: 1,
    hungerRestore: 0,
    healthRestore: 0,
    armorSlot: 'chestplate',
    defense: 11,
    rarity: 'epic',
    effect: 'glow',
    description: 'Shimmering crystalline battle armor.',
  },
  {
    name: 'Sunberry',
    kind: 'food',
    color: '#FACC15',
    damage: 0,
    durability: 1,
    speedMultiplier: 1,
    hungerRestore: 10,
    healthRestore: 8,
    rarity: 'rare',
    effect: 'regen',
    description: 'Glowing golden fruit that restores health fast.',
  },
  {
    name: 'Storm Pickaxe',
    kind: 'pickaxe',
    color: '#6366F1',
    damage: 6,
    durability: 1800,
    speedMultiplier: 3.0,
    hungerRestore: 0,
    healthRestore: 0,
    rarity: 'epic',
    effect: 'haste',
    description: 'Electrified mining pickaxe.',
  },
];

export const MOD_BLOCK_TEMPLATES: Array<Omit<CustomModBlock, 'id' | 'baseBlockId'>> = [
  {
    name: 'Starlight Ore',
    color: '#A855F7',
    solid: true,
    glowing: true,
    hardness: 3.5,
    lightLevel: 12,
    stepSound: 'glass',
    flammable: false,
    stackSize: 64,
  },
  {
    name: 'Jade Brick',
    color: '#10B981',
    solid: true,
    glowing: false,
    hardness: 2.2,
    lightLevel: 0,
    stepSound: 'stone',
    flammable: false,
    stackSize: 64,
  },
];

export const MOD_SPAWN_BIOME_OPTIONS = [
  'Nether',
  'Azure Plains',
  'Oak Forest',
  'Cherry Blossom',
  'Desert',
  'Snowy Tundra',
  'Mountain',
  'Jungle',
  'Swamp',
  'Mesa Canyon',
  'Deep Ocean',
] as const;

export const cloneMobParts = (parts: CustomMobPart[]): CustomMobPart[] =>
  parts.map((p) => ({
    ...p,
    id: makeModId('part'),
    size: [...p.size] as [number, number, number],
    pos: [...p.pos] as [number, number, number],
    rot: [...p.rot] as [number, number, number],
  }));

export const MOB_MODEL_PRESETS: Record<
  'zombie' | 'zombified_piglin' | 'iron_golem' | 'slime' | 'crawler' | 'dragon',
  {
    label: string;
    behavior: ModMobBehavior;
    maxHp: number;
    attackDamage: number;
    speed: number;
    color: string;
    spawnBiomes: string[];
    dropItemRef: string;
    parts: CustomMobPart[];
  }
> = {
  zombie: {
    label: 'Zombie',
    behavior: 'hostile',
    maxHp: 20,
    attackDamage: 4,
    speed: 1.7,
    color: '#4F7E44',
    spawnBiomes: ['Nether'],
    dropItemRef: 'rotten_flesh',
    parts: [
      { id: 'z_head', name: 'Head', size: [0.46, 0.46, 0.46], pos: [0, 1.62, 0], rot: [0, 0, 0], color: '#4F7E44' },
      { id: 'z_body', name: 'Torso', size: [0.46, 0.68, 0.24], pos: [0, 1.04, 0], rot: [0, 0, 0], color: '#1E758A' },
      { id: 'z_arm_l', name: 'Left Arm', size: [0.2, 0.62, 0.2], pos: [-0.34, 1.24, 0.24], rot: [-1.35, 0, 0], color: '#4F7E44' },
      { id: 'z_arm_r', name: 'Right Arm', size: [0.2, 0.62, 0.2], pos: [0.34, 1.24, 0.24], rot: [-1.35, 0, 0], color: '#4F7E44' },
      { id: 'z_leg_l', name: 'Left Leg', size: [0.21, 0.68, 0.21], pos: [-0.12, 0.34, 0], rot: [0, 0, 0], color: '#363C7A' },
      { id: 'z_leg_r', name: 'Right Leg', size: [0.21, 0.68, 0.21], pos: [0.12, 0.34, 0], rot: [0, 0, 0], color: '#363C7A' },
    ],
  },
  zombified_piglin: {
    label: 'Zombified Piglin',
    behavior: 'neutral',
    maxHp: 22,
    attackDamage: 5,
    speed: 2.0,
    color: '#C98A95',
    spawnBiomes: ['Nether'],
    dropItemRef: 'gold_nugget',
    parts: [
      { id: 'p_head', name: 'Head', size: [0.48, 0.46, 0.46], pos: [0, 1.62, 0], rot: [0, 0, 0], color: '#C98A95' },
      { id: 'p_snout', name: 'Snout', size: [0.24, 0.16, 0.08], pos: [0, 1.54, 0.25], rot: [0, 0, 0], color: '#E8A5B2' },
      { id: 'p_ear_l', name: 'Left Ear', size: [0.06, 0.24, 0.18], pos: [-0.28, 1.66, 0], rot: [0, 0, 0.25], color: '#6A8F3D' },
      { id: 'p_ear_r', name: 'Right Ear', size: [0.06, 0.24, 0.18], pos: [0.28, 1.66, 0], rot: [0, 0, -0.25], color: '#C98A95' },
      { id: 'p_body', name: 'Torso', size: [0.46, 0.68, 0.24], pos: [0, 1.04, 0], rot: [0, 0, 0], color: '#6B4833' },
      { id: 'p_arm_l', name: 'Left Arm', size: [0.2, 0.62, 0.2], pos: [-0.34, 1.24, 0.22], rot: [-1.25, 0, 0], color: '#6A8F3D' },
      { id: 'p_arm_r', name: 'Right Arm', size: [0.2, 0.62, 0.2], pos: [0.34, 1.24, 0.22], rot: [-1.25, 0, 0], color: '#C98A95' },
      { id: 'p_sword', name: 'Golden Sword', size: [0.07, 0.68, 0.12], pos: [0.34, 1.38, 0.68], rot: [0.25, 0, 0], color: '#FACC15', glow: true },
      { id: 'p_leg_l', name: 'Left Leg', size: [0.21, 0.68, 0.21], pos: [-0.12, 0.34, 0], rot: [0, 0, 0], color: '#4A3122' },
      { id: 'p_leg_r', name: 'Right Leg', size: [0.21, 0.68, 0.21], pos: [0.12, 0.34, 0], rot: [0, 0, 0], color: '#4A3122' },
    ],
  },
  iron_golem: {
    label: 'Iron Golem',
    behavior: 'neutral',
    maxHp: 80,
    attackDamage: 12,
    speed: 1.0,
    color: '#CBD5E1',
    spawnBiomes: ['Azure Plains', 'Oak Forest'],
    dropItemRef: 'iron_ingot',
    parts: [
      { id: 'g_head', name: 'Head', size: [0.46, 0.56, 0.44], pos: [0, 2.08, 0.08], rot: [0, 0, 0], color: '#E2E8F0' },
      { id: 'g_nose', name: 'Nose', size: [0.12, 0.22, 0.14], pos: [0, 1.98, 0.34], rot: [0, 0, 0], color: '#94A3B8' },
      { id: 'g_chest', name: 'Chest', size: [0.98, 0.72, 0.52], pos: [0, 1.44, 0], rot: [0, 0, 0], color: '#CBD5E1' },
      { id: 'g_waist', name: 'Waist', size: [0.54, 0.36, 0.32], pos: [0, 0.9, 0], rot: [0, 0, 0], color: '#94A3B8' },
      { id: 'g_arm_l', name: 'Left Arm', size: [0.24, 1.32, 0.28], pos: [-0.62, 1.12, 0], rot: [0, 0, 0.08], color: '#CBD5E1' },
      { id: 'g_arm_r', name: 'Right Arm', size: [0.24, 1.32, 0.28], pos: [0.62, 1.12, 0], rot: [0, 0, -0.08], color: '#CBD5E1' },
      { id: 'g_leg_l', name: 'Left Leg', size: [0.28, 0.74, 0.28], pos: [-0.22, 0.37, 0], rot: [0, 0, 0], color: '#94A3B8' },
      { id: 'g_leg_r', name: 'Right Leg', size: [0.28, 0.74, 0.28], pos: [0.22, 0.37, 0], rot: [0, 0, 0], color: '#94A3B8' },
    ],
  },
  slime: {
    label: 'Ruby Slime',
    behavior: 'hostile',
    maxHp: 24,
    attackDamage: 5,
    speed: 1.4,
    color: '#E11D48',
    spawnBiomes: ['Swamp', 'Nether'],
    dropItemRef: 'ruby',
    parts: [
      { id: 's_core', name: 'Inner Core', size: [0.58, 0.58, 0.58], pos: [0, 0.5, 0], rot: [0, 0, 0], color: '#FB7185', glow: true },
      { id: 's_outer', name: 'Gel Body', size: [0.92, 0.88, 0.92], pos: [0, 0.44, 0], rot: [0, 0, 0], color: '#BE123C' },
      { id: 's_eye_l', name: 'Left Eye', size: [0.16, 0.16, 0.08], pos: [-0.22, 0.58, 0.46], rot: [0, 0, 0], color: '#111827' },
      { id: 's_eye_r', name: 'Right Eye', size: [0.16, 0.16, 0.08], pos: [0.22, 0.58, 0.46], rot: [0, 0, 0], color: '#111827' },
    ],
  },
  crawler: {
    label: 'Shadow Crawler',
    behavior: 'hostile',
    maxHp: 28,
    attackDamage: 6,
    speed: 2.3,
    color: '#7C3AED',
    spawnBiomes: ['Nether', 'Mountain'],
    dropItemRef: 'crying_obsidian',
    parts: [
      { id: 'c_head', name: 'Head', size: [0.5, 0.42, 0.48], pos: [0, 0.62, 0.5], rot: [0, 0, 0], color: '#5B21B6' },
      { id: 'c_eye_l', name: 'Eye L', size: [0.12, 0.1, 0.06], pos: [-0.14, 0.66, 0.74], rot: [0, 0, 0], color: '#FACC15', glow: true },
      { id: 'c_eye_r', name: 'Eye R', size: [0.12, 0.1, 0.06], pos: [0.14, 0.66, 0.74], rot: [0, 0, 0], color: '#FACC15', glow: true },
      { id: 'c_body', name: 'Shell', size: [0.68, 0.42, 0.86], pos: [0, 0.58, -0.08], rot: [0, 0, 0], color: '#3B0764' },
      { id: 'c_leg1', name: 'Leg FL', size: [0.65, 0.12, 0.14], pos: [-0.54, 0.36, 0.24], rot: [0, 0.3, 0.6], color: '#7C3AED' },
      { id: 'c_leg2', name: 'Leg FR', size: [0.65, 0.12, 0.14], pos: [0.54, 0.36, 0.24], rot: [0, -0.3, -0.6], color: '#7C3AED' },
      { id: 'c_leg3', name: 'Leg BL', size: [0.65, 0.12, 0.14], pos: [-0.54, 0.36, -0.32], rot: [0, -0.3, 0.6], color: '#7C3AED' },
      { id: 'c_leg4', name: 'Leg BR', size: [0.65, 0.12, 0.14], pos: [0.54, 0.36, -0.32], rot: [0, 0.3, -0.6], color: '#7C3AED' },
    ],
  },
  dragon: {
    label: 'Winged Drake',
    behavior: 'hostile',
    maxHp: 120,
    attackDamage: 14,
    speed: 2.5,
    color: '#1E293B',
    spawnBiomes: ['Nether', 'Mountain'],
    dropItemRef: 'netherite_scrap',
    parts: [
      { id: 'd_body', name: 'Body', size: [0.76, 0.62, 1.38], pos: [0, 1.15, 0], rot: [0, 0, 0], color: '#1E293B' },
      { id: 'd_neck', name: 'Neck', size: [0.34, 0.36, 0.66], pos: [0, 1.48, 0.88], rot: [-0.35, 0, 0], color: '#334155' },
      { id: 'd_head', name: 'Head', size: [0.46, 0.4, 0.56], pos: [0, 1.68, 1.34], rot: [0, 0, 0], color: '#0F172A' },
      { id: 'd_horn_l', name: 'Horn L', size: [0.09, 0.32, 0.09], pos: [-0.16, 1.98, 1.18], rot: [-0.5, 0, 0.2], color: '#FACC15' },
      { id: 'd_horn_r', name: 'Horn R', size: [0.09, 0.32, 0.09], pos: [0.16, 1.98, 1.18], rot: [-0.5, 0, -0.2], color: '#FACC15' },
      { id: 'd_wing_l', name: 'Wing L', size: [1.55, 0.08, 0.82], pos: [-1.1, 1.48, 0.08], rot: [0, 0.15, 0.32], color: '#7E22CE', glow: true },
      { id: 'd_wing_r', name: 'Wing R', size: [1.55, 0.08, 0.82], pos: [1.1, 1.48, 0.08], rot: [0, -0.15, -0.32], color: '#7E22CE', glow: true },
      { id: 'd_tail', name: 'Tail', size: [0.24, 0.24, 1.15], pos: [0, 1.05, -1.16], rot: [-0.18, 0, 0], color: '#334155' },
      { id: 'd_leg_l', name: 'Leg L', size: [0.24, 0.84, 0.24], pos: [-0.28, 0.42, 0.22], rot: [0, 0, 0], color: '#0F172A' },
      { id: 'd_leg_r', name: 'Leg R', size: [0.24, 0.84, 0.24], pos: [0.28, 0.42, 0.22], rot: [0, 0, 0], color: '#0F172A' },
    ],
  },
};

export function serializeMobFile(mob: CustomModMob): string {
  const payload: M2mobFile = { format: 'm2mob', version: 1, mob };
  return JSON.stringify(payload, null, 2);
}

export function parseMobFileJson(text: string): { ok: true; mob: CustomModMob } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text);
    const raw = parsed?.format === 'm2mob' && parsed?.mob ? parsed.mob : parsed;
    if (!raw || typeof raw.name !== 'string' || !raw.name.trim()) {
      return { ok: false, error: 'Invalid .m2mob file: mob name missing.' };
    }
    const mob: CustomModMob = {
      id: makeModId('mob'),
      name: raw.name.slice(0, 32),
      behavior: raw.behavior === 'hostile' || raw.behavior === 'neutral' ? raw.behavior : 'passive',
      maxHp: Math.max(1, Math.min(500, Number(raw.maxHp) || 20)),
      attackDamage: Math.max(0, Math.min(100, Number(raw.attackDamage) || 0)),
      speed: Math.max(0.2, Math.min(5, Number(raw.speed) || 1.2)),
      scale: Math.max(0.4, Math.min(4, Number(raw.scale) || 1)),
      dropItemRef: typeof raw.dropItemRef === 'string' && raw.dropItemRef ? raw.dropItemRef : 'ruby',
      color: typeof raw.color === 'string' ? raw.color : '#E11D48',
      textureDataUrl: typeof raw.textureDataUrl === 'string' ? raw.textureDataUrl : undefined,
      spawnBiomes: Array.isArray(raw.spawnBiomes) ? raw.spawnBiomes.filter((b: unknown) => typeof b === 'string') : ['Azure Plains'],
      spawnChance: Math.max(1, Math.min(100, Number(raw.spawnChance) || 35)),
      lootTable: Array.isArray(raw.lootTable) ? raw.lootTable : [],
      modelParts: Array.isArray(raw.modelParts) ? raw.modelParts : cloneMobParts(MOB_MODEL_PRESETS.zombie.parts),
    };
    return { ok: true, mob };
  } catch {
    return { ok: false, error: 'Could not read .m2mob file. Invalid JSON.' };
  }
}

export function downloadMobFile(mob: CustomModMob): void {
  const safeName = mob.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom-mob';
  const blob = new Blob([serializeMobFile(mob)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.m2mob`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const MOD_MOB_TEMPLATES: Array<Omit<CustomModMob, 'id'>> = [
  {
    name: 'Ruby Slime',
    behavior: 'hostile',
    maxHp: 24,
    attackDamage: 5,
    speed: 1.2,
    scale: 1.0,
    dropItemRef: 'ruby',
    color: '#E11D48',
    spawnBiomes: ['Nether', 'Swamp'],
    spawnChance: 40,
    modelParts: MOB_MODEL_PRESETS.slime.parts,
  },
  {
    name: 'Nether Guard',
    behavior: 'neutral',
    maxHp: 32,
    attackDamage: 6,
    speed: 1.9,
    scale: 1.05,
    dropItemRef: 'gold_nugget',
    color: '#C98A95',
    spawnBiomes: ['Nether'],
    spawnChance: 45,
    modelParts: MOB_MODEL_PRESETS.zombified_piglin.parts,
  },
  {
    name: 'Winged Drake',
    behavior: 'hostile',
    maxHp: 120,
    attackDamage: 14,
    speed: 2.5,
    scale: 1.2,
    dropItemRef: 'netherite_scrap',
    color: '#7E22CE',
    spawnBiomes: ['Nether', 'Mountain'],
    spawnChance: 15,
    modelParts: MOB_MODEL_PRESETS.dragon.parts,
  },
];

export const DIMENSION_PORTAL_BLOCK_REFS: Array<{ ref: string; label: string }> = [
  { ref: 'obsidian', label: 'Obsidian' },
  { ref: 'crying_obsidian', label: 'Crying Obsidian' },
  { ref: 'prismarine', label: 'Prismarine' },
  { ref: 'prismarine_bricks', label: 'Prismarine Bricks' },
  { ref: 'dark_prismarine', label: 'Dark Prismarine' },
  { ref: 'ruby_block', label: 'Ruby Block' },
  { ref: 'sapphire_block', label: 'Sapphire Block' },
  { ref: 'emerald_bricks', label: 'Emerald Bricks' },
  { ref: 'netherite_block', label: 'Netherite Block' },
  { ref: 'gilded_blackstone', label: 'Gilded Blackstone' },
  { ref: 'basalt_bricks', label: 'Basalt Bricks' },
  { ref: 'chiseled_quartz', label: 'Chiseled Quartz' },
  { ref: 'amethyst_block', label: 'Amethyst Block' },
  { ref: 'gold_block', label: 'Gold Block' },
  { ref: 'diamond_block', label: 'Diamond Block' },
  { ref: 'glowstone', label: 'Glowstone' },
];

export const MOD_DIMENSION_PRESETS: Array<Omit<CustomModDimension, 'id' | 'slotIndex'>> = [
  {
    name: 'Prismarine Realm',
    topBlock: 'prismarine_bricks',
    midBlock: 'prismarine',
    bottomBlock: 'dark_prismarine',
    accentBlock: 'glowstone',
    liquidBlock: 'water',
    portalFrameRef: 'prismarine',
    portalColor: '#2DD4BF',
    skyColor: '#0D4F63',
    fogColor: '#083344',
    terrainStyle: 'hills',
    surfaceDecor: 'pillars',
    baseHeight: 14,
    gravityScale: 0.75,
    timeLock: 'day',
    mobPool: 'none',
    description: 'Oceanic prismarine temple highlands.',
  },
  {
    name: 'Crystal Sky Islands',
    topBlock: 'amethyst_block',
    midBlock: 'chiseled_quartz',
    bottomBlock: 'crying_obsidian',
    accentBlock: 'glowstone',
    liquidBlock: 'air',
    portalFrameRef: 'crying_obsidian',
    portalColor: '#C084FC',
    skyColor: '#2E1065',
    fogColor: '#4C1D95',
    terrainStyle: 'islands',
    surfaceDecor: 'crystals',
    baseHeight: 18,
    gravityScale: 0.45,
    timeLock: 'sunset',
    mobPool: 'none',
    description: 'Low-gravity floating amethyst islands.',
  },
  {
    name: 'Obsidian Wastes',
    topBlock: 'gilded_blackstone',
    midBlock: 'basalt_bricks',
    bottomBlock: 'obsidian',
    accentBlock: 'magma_block',
    liquidBlock: 'magma_block',
    portalFrameRef: 'gilded_blackstone',
    portalColor: '#F59E0B',
    skyColor: '#27120A',
    fogColor: '#3B180B',
    terrainStyle: 'hills',
    surfaceDecor: 'pillars',
    baseHeight: 13,
    gravityScale: 1.0,
    timeLock: 'night',
    mobPool: 'nether',
    description: 'Volcanic gold-veined fortress plains.',
  },
  {
    name: 'Emerald Highlands',
    topBlock: 'emerald_bricks',
    midBlock: 'mossy_cobblestone',
    bottomBlock: 'deepslate',
    accentBlock: 'gold_block',
    liquidBlock: 'water',
    portalFrameRef: 'emerald_bricks',
    portalColor: '#4ADE80',
    skyColor: '#134E4A',
    fogColor: '#0F766E',
    terrainStyle: 'hills',
    surfaceDecor: 'crystals',
    baseHeight: 16,
    gravityScale: 0.9,
    timeLock: 'day',
    mobPool: 'passive',
    description: 'Lush jewel-built sky gardens with peaceful wildlife.',
  },
  {
    name: 'Ruby Cavern',
    topBlock: 'ruby_block',
    midBlock: 'nether_bricks',
    bottomBlock: 'netherite_block',
    accentBlock: 'glowstone',
    liquidBlock: 'air',
    portalFrameRef: 'ruby_block',
    portalColor: '#FB7185',
    skyColor: '#4C0519',
    fogColor: '#3B0712',
    terrainStyle: 'cavern',
    surfaceDecor: 'crystals',
    baseHeight: 12,
    gravityScale: 1.0,
    timeLock: 'night',
    mobPool: 'nether',
    description: 'Enclosed crimson crystal cave dimension.',
  },
  {
    name: 'Golden Citadel',
    topBlock: 'chiseled_quartz',
    midBlock: 'gold_block',
    bottomBlock: 'sapphire_block',
    accentBlock: 'diamond_block',
    liquidBlock: 'air',
    portalFrameRef: 'sapphire_block',
    portalColor: '#38BDF8',
    skyColor: '#1E3A8A',
    fogColor: '#3B82F6',
    terrainStyle: 'flat',
    surfaceDecor: 'pillars',
    baseHeight: 12,
    gravityScale: 0.85,
    timeLock: 'day',
    mobPool: 'passive',
    description: 'Clean flat quartz builder realm framed in gold.',
  },
];

export function resolveDimensionBlockId(ref: string): BlockId {
  if (!ref || ref === 'air') return BlockId.AIR;
  if (ref === 'water') return BlockId.WATER;
  if (ref.startsWith('mod:')) {
    const modBlockId = ref.slice(4);
    const runtimeDef = ITEM_DEFS[getModBlockRuntimeId(modBlockId)];
    if (runtimeDef?.placeBlock !== undefined) return runtimeDef.placeBlock;
    // Search all mods if not yet synced
    const mods = loadUserMods();
    for (const m of mods) {
      const found = m.blocks.find((b) => b.id === modBlockId);
      if (found) return found.baseBlockId;
    }
    return BlockId.AMETHYST_BLOCK;
  }
  const def = ITEM_DEFS[ref as ItemId];
  if (def?.placeBlock !== undefined) return def.placeBlock;
  return BlockId.STONE;
}

export function getEnabledModMobs(): CustomModMob[] {
  const mods = loadUserMods().filter((m) => m.enabled);
  const out: CustomModMob[] = [];
  for (const mod of mods) {
    for (const mob of mod.mobs ?? []) out.push(mob);
  }
  return out;
}

export function getEnabledModRecipes(): CustomModRecipe[] {
  const mods = loadUserMods().filter((m) => m.enabled);
  const out: CustomModRecipe[] = [];
  for (const mod of mods) {
    for (const rec of mod.recipes ?? []) out.push(rec);
  }
  return out;
}

export function resolveModItemRef(ref: string): ItemId | null {
  if (!ref) return null;
  if (ref.startsWith('mod:')) {
    const rawId = ref.slice(4);
    const itemKey = getModItemRuntimeId(rawId);
    if (ITEM_DEFS[itemKey]) return itemKey;
    const blockKey = getModBlockRuntimeId(rawId);
    if (ITEM_DEFS[blockKey]) return blockKey;
    return null;
  }
  return ITEM_DEFS[ref as ItemId] ? (ref as ItemId) : null;
}

export function getEnabledModDimensions(): CustomModDimension[] {
  const mods = loadUserMods().filter((m) => m.enabled);
  const out: CustomModDimension[] = [];
  for (const mod of mods) {
    for (const dim of mod.dimensions ?? []) {
      out.push(dim);
    }
  }
  return out;
}

export function getEnabledModTrees(): CustomModTree[] {
  const mods = loadUserMods().filter((m) => m.enabled);
  const out: CustomModTree[] = [];
  for (const mod of mods) {
    for (const tree of mod.trees ?? []) {
      out.push(tree);
    }
  }
  return out;
}

export function getEnabledModBiomes(): CustomModBiome[] {
  const mods = loadUserMods().filter((m) => m.enabled);
  const out: CustomModBiome[] = [];
  for (const mod of mods) {
    for (const biome of mod.biomes ?? []) {
      if (biome.enabled !== false) out.push(biome);
    }
  }
  return out;
}

export function findCustomModTreeById(id: string): CustomModTree | undefined {
  const enabled = getEnabledModTrees().find((t) => t.id === id);
  if (enabled) return enabled;
  // Also allow matching trees from the same saved library if user edited directly
  for (const mod of loadUserMods()) {
    const found = (mod.trees ?? []).find((t) => t.id === id);
    if (found) return found;
  }
  return undefined;
}

export const DIMENSION_PARTICLE_PRESETS: Array<{
  id: DimensionParticleType;
  label: string;
  defaultColor: string;
}> = [
  { id: 'sparkles', label: 'Portal Sparkles', defaultColor: '#C084FC' },
  { id: 'ash', label: 'Drifting Ash', defaultColor: '#CBD5E1' },
  { id: 'embers', label: 'Rising Embers', defaultColor: '#FB923C' },
  { id: 'snow', label: 'Snow Flakes', defaultColor: '#F8FAFC' },
  { id: 'spores', label: 'Glowing Spores', defaultColor: '#4ADE80' },
  { id: 'void', label: 'Void Dust', defaultColor: '#A78BFA' },
  { id: 'none', label: 'None', defaultColor: '#FFFFFF' },
];

export function getNextDimensionSlotIndex(modsInput?: UserMod[]): number {
  const mods = modsInput ?? loadUserMods();
  const used = new Set<number>();
  for (const m of mods) {
    for (const d of m.dimensions ?? []) {
      if (typeof d.slotIndex === 'number') used.add(d.slotIndex);
    }
  }
  for (let i = 0; i < 16; i++) {
    if (!used.has(i)) return i;
  }
  return used.size % 16;
}

export function serializeDimensionFile(dimension: CustomModDimension): string {
  const payload: M2dimFile = { format: 'm2dim', version: 1, dimension };
  return JSON.stringify(payload, null, 2);
}

export function parseDimensionFileJson(
  text: string
): { ok: true; dimension: CustomModDimension } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text);
    const raw = parsed?.format === 'm2dim' && parsed?.dimension ? parsed.dimension : parsed;
    if (!raw || typeof raw.name !== 'string' || !raw.name.trim()) {
      return { ok: false, error: 'Invalid .m2dim file: dimension name missing.' };
    }
    const validParticles: DimensionParticleType[] = [
      'none',
      'sparkles',
      'ash',
      'embers',
      'snow',
      'spores',
      'void',
    ];
    const dim: CustomModDimension = {
      id: makeModId('dim'),
      name: raw.name.slice(0, 32),
      slotIndex: getNextDimensionSlotIndex(),
      topBlock: typeof raw.topBlock === 'string' && raw.topBlock ? raw.topBlock : 'prismarine_bricks',
      midBlock: typeof raw.midBlock === 'string' && raw.midBlock ? raw.midBlock : 'prismarine',
      bottomBlock: typeof raw.bottomBlock === 'string' && raw.bottomBlock ? raw.bottomBlock : 'dark_prismarine',
      accentBlock: typeof raw.accentBlock === 'string' && raw.accentBlock ? raw.accentBlock : 'glowstone',
      liquidBlock: typeof raw.liquidBlock === 'string' ? raw.liquidBlock : 'air',
      portalFrameRef: typeof raw.portalFrameRef === 'string' && raw.portalFrameRef ? raw.portalFrameRef : 'obsidian',
      portalColor: typeof raw.portalColor === 'string' ? raw.portalColor : '#A855F7',
      skyColor: typeof raw.skyColor === 'string' ? raw.skyColor : '#1E1B4B',
      fogColor: typeof raw.fogColor === 'string' ? raw.fogColor : '#312E81',
      fogPercent:
        typeof raw.fogPercent === 'number'
          ? Math.max(0, Math.min(100, Math.round(raw.fogPercent)))
          : 35,
      particleType: validParticles.includes(raw.particleType) ? raw.particleType : 'sparkles',
      particleDensity:
        typeof raw.particleDensity === 'number'
          ? Math.max(0, Math.min(100, Math.round(raw.particleDensity)))
          : 55,
      particleColor: typeof raw.particleColor === 'string' ? raw.particleColor : undefined,
      treeIds: Array.isArray(raw.treeIds)
        ? raw.treeIds.filter((x: unknown): x is string => typeof x === 'string')
        : [],
      terrainStyle:
        raw.terrainStyle === 'islands' || raw.terrainStyle === 'flat' || raw.terrainStyle === 'cavern'
          ? raw.terrainStyle
          : 'hills',
      surfaceDecor:
        raw.surfaceDecor === 'pillars' ||
        raw.surfaceDecor === 'crystals' ||
        raw.surfaceDecor === 'pools' ||
        raw.surfaceDecor === 'trees' ||
        raw.surfaceDecor === 'shrines'
          ? raw.surfaceDecor
          : 'none',
      baseHeight: Math.max(8, Math.min(28, Number(raw.baseHeight) || 14)),
      gravityScale: Math.max(0.3, Math.min(1.8, Number(raw.gravityScale) || 1.0)),
      timeLock:
        raw.timeLock === 'day' || raw.timeLock === 'sunset' || raw.timeLock === 'night'
          ? raw.timeLock
          : 'cycle',
      mobPool:
        raw.mobPool === 'passive' || raw.mobPool === 'nether' ? raw.mobPool : 'none',
      description: typeof raw.description === 'string' ? raw.description.slice(0, 140) : '',
    };
    return { ok: true, dimension: dim };
  } catch {
    return { ok: false, error: 'Could not read .m2dim file. Invalid JSON.' };
  }
}

export function downloadDimensionFile(dimension: CustomModDimension): void {
  const safeName =
    dimension.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
    'custom-dimension';
  const blob = new Blob([serializeDimensionFile(dimension)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.m2dim`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
