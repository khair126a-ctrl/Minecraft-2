import * as THREE from 'three';
import { ATLAS_TILES_PER_ROW, FaceDir, getBlockTile, TileIndex } from './textures';
import { BiomeType, BLOCK_DEFS, BlockId, NullableSlot } from './types';
import { getBiomeStructureCategory, pickStructureForCell, stampStructureDef } from './structures';
import {
  CustomModBiome,
  CustomModDimension,
  CustomModTree,
  findCustomModTreeById,
  getEnabledModBiomes,
  getEnabledModDimensions,
  getModBlockRuntimeId,
  resolveDimensionBlockId,
} from './modStorage';
import { ItemId } from './types';

export const CHUNK_SIZE = 16;
export const WORLD_Y = 96;
export const WATER_Y = 12;
export const NETHER_CENTER_X = 20000;
export const NETHER_CENTER_Z = 20000;
export const NETHER_HALF_SPAN = 900;

export const DIM_ORIGIN_X = 40000;
export const DIM_ORIGIN_Z = 40000;
export const DIM_STRIDE_X = 3000;
export const DIM_HALF_SPAN = 900;

export function getCustomDimCenter(slotIndex: number): [number, number] {
  return [DIM_ORIGIN_X + slotIndex * DIM_STRIDE_X, DIM_ORIGIN_Z];
}

export function findCustomDimensionAt(x: number, z: number): CustomModDimension | null {
  if (Math.abs(z - DIM_ORIGIN_Z) >= DIM_HALF_SPAN) return null;
  const dims = getEnabledModDimensions();
  for (const dim of dims) {
    const [cx, cz] = getCustomDimCenter(dim.slotIndex);
    if (Math.abs(x - cx) < DIM_HALF_SPAN && Math.abs(z - cz) < DIM_HALF_SPAN) {
      return dim;
    }
  }
  return null;
}

export function findCustomBiomeAt(x: number, z: number, seed = 0): CustomModBiome | null {
  if (isInNetherCoords(x, z) || findCustomDimensionAt(x, z)) return null;
  // Keep spawn area vanilla so new players always start in a familiar clearing
  if (Math.hypot(x - 8, z - 8) < 40) return null;
  const biomes = getEnabledModBiomes();
  if (biomes.length === 0) return null;

  // Check biomes using each biome's own unlimited widthBlocks (default 144 blocks wide)
  const totalWeight = biomes.reduce((acc, b) => acc + Math.max(1, Math.min(10, b.rarity || 4)), 0);
  const spawnShare = Math.min(0.72, 0.25 + totalWeight * 0.03);

  for (let idx = 0; idx < biomes.length; idx++) {
    const b = biomes[idx];
    const width = Math.max(16, Math.round(b.widthBlocks || 144));
    const warpAmp = Math.min(28, width * 0.12);
    const warpX = Math.sin(z * (2.4 / Math.max(32, width)) + seed * 0.01 + idx) * warpAmp;
    const warpZ = Math.cos(x * (2.2 / Math.max(32, width)) - seed * 0.01 + idx * 1.7) * warpAmp;
    const cellX = Math.floor((x + warpX) / width);
    const cellZ = Math.floor((z + warpZ) / width);
    let h =
      (seed | 0) ^
      Math.imul(cellX, 0x9e3779b1) ^
      Math.imul(cellZ, 0x85ebca77) ^
      Math.imul(idx + 1, 0x27d4eb2d);
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    const roll = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    const share = (Math.max(1, Math.min(10, b.rarity || 4)) / totalWeight) * spawnShare;
    if (roll < share) {
      return b;
    }
  }
  return null;
}

export function isInNetherCoords(x: number, z: number): boolean {
  return (
    Math.abs(x - NETHER_CENTER_X) < NETHER_HALF_SPAN &&
    Math.abs(z - NETHER_CENTER_Z) < NETHER_HALF_SPAN
  );
}

export type SettlementType =
  | 'village'
  | 'modern_village'
  | 'castle'
  | 'windmill'
  | 'pyramid'
  | 'tower'
  | 'tavern'
  | 'shrine';
export const SETTLEMENT_REGION_CHUNKS = 14;

export type { BiomeType };

export interface VoxelHit {
  bx: number;
  by: number;
  bz: number;
  nx: number;
  ny: number;
  nz: number;
  blockId: BlockId;
  distance: number;
}

/**
 * Converts any real Minecraft seed input (text, positive/negative integer, or 64-bit integer)
 * into a deterministic signed 32-bit integer seed.
 * Empty input generates a fresh random seed.
 */
export function parseMinecraftSeed(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) {
    const r = Math.floor(Math.random() * 0x7ffffffe) + 1;
    return Math.random() < 0.5 ? r : -r;
  }
  if (/^-?\d+$/.test(trimmed)) {
    try {
      const big = BigInt(trimmed);
      const folded = Number((big ^ (big >> 32n)) & 0xffffffffn) | 0;
      return folded;
    } catch {
      // Fall through to string hash
    }
  }
  // Exact Java String.hashCode() used by Minecraft for text seeds
  let h = 0;
  for (let i = 0; i < trimmed.length; i++) {
    h = (Math.imul(31, h) + trimmed.charCodeAt(i)) | 0;
  }
  return h;
}

function mix32(n: number): number {
  let h = n | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}

class SeededNoise {
  private readonly seed: number;
  private readonly offsetX: number;
  private readonly offsetZ: number;

  constructor(seed: number) {
    const s = seed | 0;
    this.seed = s;
    // Per-seed deterministic domain shift so every seed explores a completely distinct region
    this.offsetX = ((mix32(s ^ 0x9e3779b9) % 100000) - 50000) | 0;
    this.offsetZ = ((mix32(s ^ 0x85ebca6b) % 100000) - 50000) | 0;
  }

  public hash(ix: number, iz: number): number {
    let h =
      (this.seed | 0) ^
      Math.imul(ix | 0, 0x9e3779b1) ^
      Math.imul(iz | 0, 0x85ebca77);
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  public value2D(x: number, z: number): number {
    const sx = x + this.offsetX * 0.017;
    const sz = z + this.offsetZ * 0.019;
    const ix = Math.floor(sx);
    const iz = Math.floor(sz);
    const fx = sx - ix;
    const fz = sz - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);

    const a = this.hash(ix, iz);
    const b = this.hash(ix + 1, iz);
    const c = this.hash(ix, iz + 1);
    const d = this.hash(ix + 1, iz + 1);

    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  public fbm(x: number, z: number, octaves = 4): number {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += this.value2D(x * freq, z * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  }
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function parseChunkKey(key: string): [number, number] {
  const [cx, cz] = key.split(',').map(Number);
  return [cx, cz];
}

function floorMod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export const BIOME_SCALE = 0.00014;
export const PLAINS_SCALE = 0.00012;

// Ordered biome ID registry (0..15 match legacy IDs; 16..67 are the 52 new biomes)
const BIOME_NAMES: readonly BiomeType[] = [
  'Oak Forest',          // 0
  'Mountain',            // 1
  'Sandy Cove',          // 2
  'Herobrine',           // 3
  'Cherry Blossom',      // 4
  'Swamp',               // 5
  'Mushroom Island',     // 6
  'Snowy Tundra',        // 7
  'Desert',              // 8
  'Mesa Canyon',         // 9
  'Jungle',              // 10
  'Azure Plains',        // 11
  'Bamboo Jungle',       // 12
  'Crimson Badlands',    // 13
  'Volcanic Basalt',     // 14
  'Deep Ocean',          // 15
  'Alpine Peaks',        // 16
  'Jagged Peaks',        // 17
  'Snowy Peaks',         // 18
  'Frozen Peaks',        // 19
  'Stony Peaks',         // 20
  'Ice Spikes',          // 21
  'Snowy Taiga',         // 22
  'Taiga Forest',        // 23
  'Old Growth Taiga',    // 24
  'Birch Forest',        // 25
  'Dark Forest',         // 26
  'Flower Forest',       // 27
  'Sunflower Plains',    // 28
  'Meadow Hills',        // 29
  'Autumn Woods',        // 30
  'Whispering Grove',    // 31
  'Savanna',             // 32
  'Savanna Plateau',     // 33
  'Redwood Ridge',       // 34
  'Sparse Jungle',       // 35
  'Emerald Rainforest',  // 36
  'Mossy Highlands',     // 37
  'Mangrove Swamp',      // 38
  'Mystic Bog',          // 39
  'Red Desert',          // 40
  'Oasis Dunes',         // 41
  'Shattered Desert',    // 42
  'Sandstone Cliffs',    // 43
  'Eroded Badlands',     // 44
  'Wooded Badlands',     // 45
  'Painted Canyon',      // 46
  'Amber Mesa',          // 47
  'Terracotta Basin',    // 48
  'Obsidian Wastes',     // 49
  'Ash Barrens',         // 50
  'Magma Caldera',       // 51
  'Basalt Columns',      // 52
  'Cinder Hills',        // 53
  'Lush Cavern Surface', // 54
  'Crystal Meadow',      // 55
  'Amethyst Ridge',      // 56
  'Sakura Valley',       // 57
  'Blossom Highlands',   // 58
  'Coral Atoll',         // 59
  'Tropical Lagoon',     // 60
  'Frozen Ocean',        // 61
  'Warm Ocean',          // 62
  'Lukewarm Ocean',      // 63
  'Prismarine Reef',     // 64
  'Shattered Cliffs',    // 65
  'Granite Highlands',   // 66
  'Skyline Ridge',       // 67
  'Only Plains',         // 68
];

const OCEAN_BIOME_SET = new Set([15, 59, 60, 61, 62, 63, 64]);
const PEAK_BIOME_SET = new Set([1, 16, 17, 18, 19, 20, 65, 66, 67]);
const COLD_BIOME_SET = new Set([7, 18, 19, 21, 22, 61]);
const JUNGLE_BIOME_SET = new Set([10, 35, 36]);
const VOLCANIC_BIOME_SET = new Set([14, 49, 50, 51, 52, 53]);
const BADLANDS_BIOME_SET = new Set([9, 13, 44, 45, 46, 47, 48]);
const DESERT_BIOME_SET = new Set([8, 40, 41, 42, 43]);
const SWAMP_BIOME_SET = new Set([5, 38, 39]);
const TAIGA_BIOME_SET = new Set([22, 23, 24, 34]);
const SAKURA_BIOME_SET = new Set([4, 57, 58]);
const FLOWER_BIOME_SET = new Set([0, 4, 11, 27, 28, 29, 57, 58]);
const CRYSTAL_BIOME_SET = new Set([55, 56]);

export function chestKey(x: number, y: number, z: number): string {
  return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
}

export const BED_DIR_VECTORS: ReadonlyArray<[number, number]> = [
  [0, 1],  // 0: Foot -> Head along +Z
  [-1, 0], // 1: Foot -> Head along -X
  [0, -1], // 2: Foot -> Head along -Z
  [1, 0],  // 3: Foot -> Head along +X
];

export function bedFacingKey(x: number, y: number, z: number): string {
  return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
}

export class VoxelWorld {
  public readonly seed: number;
  public readonly spawnPoint = new THREE.Vector3(8.5, 20, 8.5);
  public readonly overlookPoint = new THREE.Vector3(8.5, 18, 4.5);
  private pendingModOverlays: Array<{ x: number; y: number; z: number; itemId: ItemId }> = [];

  public consumePendingModOverlays(): Array<{ x: number; y: number; z: number; itemId: ItemId }> {
    if (this.pendingModOverlays.length === 0) return [];
    const out = this.pendingModOverlays;
    this.pendingModOverlays = [];
    return out;
  }

  private recordModOverlayIfCustom(x: number, y: number, z: number, ref: string): void {
    if (!ref || !ref.startsWith('mod:')) return;
    if (this.pendingModOverlays.length > 1200) return;
    const itemId = getModBlockRuntimeId(ref.slice(4));
    this.pendingModOverlays.push({ x, y, z, itemId });
  }

  private stampCustomTree(
    data: Uint8Array,
    startX: number,
    startZ: number,
    wx: number,
    baseY: number,
    wz: number,
    tree: CustomModTree
  ): void {
    const trunkId = resolveDimensionBlockId(tree.trunkBlock);
    const leavesId = resolveDimensionBlockId(tree.leavesBlock);
    const accentId = tree.accentBlock ? resolveDimensionBlockId(tree.accentBlock) : BlockId.AIR;
    const h = Math.max(3, Math.min(14, Math.round(tree.height || 5)));
    const rad = Math.max(1, Math.min(4, Math.round(tree.canopyRadius || 2)));
    const place = (gx: number, gy: number, gz: number, blockId: BlockId, ref: string) => {
      if (blockId === BlockId.AIR || gy <= 0 || gy >= WORLD_Y) return;
      const lx = gx - startX;
      const lz = gz - startZ;
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return;
      data[this.localIdx(lx, gy, lz)] = blockId;
      this.recordModOverlayIfCustom(gx, gy, gz, ref);
    };

    const trunkH = tree.canopyShape === 'giant' ? Math.max(5, h) : h;
    // Trunk
    for (let dy = 1; dy <= trunkH; dy++) {
      place(wx, baseY + dy, wz, trunkId, tree.trunkBlock);
      if (tree.canopyShape === 'giant') {
        place(wx + 1, baseY + dy, wz, trunkId, tree.trunkBlock);
        place(wx, baseY + dy, wz + 1, trunkId, tree.trunkBlock);
        place(wx + 1, baseY + dy, wz + 1, trunkId, tree.trunkBlock);
      }
    }

    const topY = baseY + trunkH;
    const maybeFruit = (gx: number, gy: number, gz: number) => {
      if (accentId === BlockId.AIR || !tree.accentBlock) return false;
      const r = this.nTree.hash(gx * 37 + gy * 13, gz * 53 - 7);
      if (r > 0.86) {
        place(gx, gy, gz, accentId, tree.accentBlock);
        return true;
      }
      return false;
    };

    if (tree.canopyShape === 'pine') {
      const tiers = Math.max(3, rad + 2);
      for (let t = 0; t < tiers; t++) {
        const y = topY - tiers + t + 2;
        const r = Math.max(0, Math.round(rad * (1 - t / tiers)));
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            if (Math.abs(dx) + Math.abs(dz) > r + (r > 1 ? 1 : 0)) continue;
            if (dx === 0 && dz === 0 && y <= topY) continue;
            if (!maybeFruit(wx + dx, y, wz + dz)) {
              place(wx + dx, y, wz + dz, leavesId, tree.leavesBlock);
            }
          }
        }
      }
      place(wx, topY + 2, wz, leavesId, tree.leavesBlock);
    } else if (tree.canopyShape === 'flat') {
      for (let dy = -1; dy <= 0; dy++) {
        const r = dy === 0 ? rad : Math.max(1, rad - 1);
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            if (Math.hypot(dx, dz) > r + 0.35) continue;
            if (dx === 0 && dz === 0 && dy < 0) continue;
            if (!maybeFruit(wx + dx, topY + dy + 1, wz + dz)) {
              place(wx + dx, topY + dy + 1, wz + dz, leavesId, tree.leavesBlock);
            }
          }
        }
      }
    } else if (tree.canopyShape === 'weeping') {
      for (let dy = -1; dy <= 1; dy++) {
        const r = dy === 1 ? Math.max(1, rad - 1) : rad;
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            if (Math.hypot(dx, dz) > r + 0.4) continue;
            if (!maybeFruit(wx + dx, topY + dy, wz + dz)) {
              place(wx + dx, topY + dy, wz + dz, leavesId, tree.leavesBlock);
            }
            // Hanging vines on outer rim
            if (dy === -1 && Math.abs(Math.hypot(dx, dz) - r) < 0.7) {
              const drop = 1 + Math.floor(this.nTree.hash((wx + dx) * 19, (wz + dz) * 23) * 3);
              for (let v = 1; v <= drop; v++) {
                place(wx + dx, topY - 1 - v, wz + dz, leavesId, tree.leavesBlock);
              }
            }
          }
        }
      }
    } else if (tree.canopyShape === 'giant') {
      const gr = Math.max(2, rad + 1);
      for (let dy = -2; dy <= 2; dy++) {
        const r = dy === 2 ? Math.max(1, gr - 2) : dy === 1 || dy === -2 ? Math.max(1, gr - 1) : gr;
        for (let dx = -r; dx <= r + 1; dx++) {
          for (let dz = -r; dz <= r + 1; dz++) {
            const dist = Math.hypot(dx - 0.5, dz - 0.5);
            if (dist > r + 0.45) continue;
            if (!maybeFruit(wx + dx, topY + dy, wz + dz)) {
              place(wx + dx, topY + dy, wz + dz, leavesId, tree.leavesBlock);
            }
          }
        }
      }
    } else {
      // 'round' default canopy
      for (let dy = -1; dy <= 2; dy++) {
        const r = dy === 2 ? Math.max(0, rad - 2) : dy === 1 ? Math.max(1, rad - 1) : rad;
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            if (Math.abs(dx) === r && Math.abs(dz) === r && r >= 2 && (dy === -1 || dy === 1)) continue;
            if (dy === 2 && Math.abs(dx) + Math.abs(dz) > r) continue;
            if (!maybeFruit(wx + dx, topY + dy, wz + dz)) {
              place(wx + dx, topY + dy, wz + dz, leavesId, tree.leavesBlock);
            }
          }
        }
      }
    }
  }

  private readonly chunks = new Map<string, Uint8Array>();
  private readonly modifiedKeys = new Set<string>();
  private readonly dirtyChunks = new Set<string>();
  private readonly chestInventories = new Map<string, NullableSlot[]>();
  private readonly bedFacings = new Map<string, number>();

  private readonly nHeight: SeededNoise;
  private readonly nBiome: SeededNoise;
  private readonly nOre: SeededNoise;
  private readonly nTree: SeededNoise;

  constructor(
    seed = 4219,
    restoredChunks?: Array<{ key: string; data: Uint8Array }>,
    restoredChests?: Array<{ key: string; slots: NullableSlot[] }>,
    restoredBedFacings?: Array<{ key: string; dir: number }>
  ) {
    this.seed = seed | 0;
    this.nHeight = new SeededNoise(mix32(this.seed ^ 0x11111111) | 0);
    this.nBiome = new SeededNoise(mix32(this.seed ^ 0x2f6e2b1) | 0);
    this.nOre = new SeededNoise(mix32(this.seed ^ 0x5c4b3a29) | 0);
    this.nTree = new SeededNoise(mix32(this.seed ^ 0x7a3d91ef) | 0);

    if (restoredChunks) {
      const expectedLen = CHUNK_SIZE * WORLD_Y * CHUNK_SIZE;
      for (const entry of restoredChunks) {
        if (entry.data.length === expectedLen) {
          this.chunks.set(entry.key, new Uint8Array(entry.data));
        } else {
          // Safely pad legacy smaller-height chunks (e.g. WORLD_Y = 48 -> 96)
          const buf = new Uint8Array(expectedLen);
          buf.set(entry.data.subarray(0, Math.min(entry.data.length, expectedLen)));
          this.chunks.set(entry.key, buf);
        }
        this.modifiedKeys.add(entry.key);
        this.dirtyChunks.add(entry.key);
      }
    }

    if (restoredChests) {
      for (const entry of restoredChests) {
        const cloned = Array.from({ length: 27 }, (_, i) =>
          entry.slots?.[i] ? { ...entry.slots[i]! } : null
        );
        this.chestInventories.set(entry.key, cloned);
      }
    }

    if (restoredBedFacings) {
      for (const entry of restoredBedFacings) {
        const d = Number(entry.dir);
        if (Number.isInteger(d) && d >= 0 && d < 4) {
          this.bedFacings.set(entry.key, d);
        }
      }
    }

    // Pre-generate spawn plateau chunk & compute spawn height
    this.ensureChunk(0, 0);
    const sy = this.getSurfaceY(8, 8);
    this.spawnPoint.set(8.5, sy + 0.1, 8.5);
    this.overlookPoint.set(8.5, sy, 4.5);
  }

  private localIdx(lx: number, y: number, lz: number): number {
    return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
  }

  public getModifiedChunks(): Array<{ key: string; data: Uint8Array }> {
    const out: Array<{ key: string; data: Uint8Array }> = [];
    for (const key of this.modifiedKeys) {
      const data = this.chunks.get(key);
      if (data) {
        out.push({ key, data: new Uint8Array(data) });
      }
    }
    return out;
  }

  public exportChestInventories(): Array<{ key: string; slots: NullableSlot[] }> {
    const out: Array<{ key: string; slots: NullableSlot[] }> = [];
    for (const [key, slots] of this.chestInventories.entries()) {
      out.push({
        key,
        slots: slots.map((s) => (s ? { ...s } : null)),
      });
    }
    return out;
  }

  private generateLootForChest(x: number, y: number, z: number): NullableSlot[] {
    const slots: NullableSlot[] = Array(27).fill(null);
    const roll = (offset: number) => {
      const n =
        Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + this.seed * 0.71 + offset * 41.3) *
        43758.5453;
      return n - Math.floor(n);
    };

    const pool: Array<{ itemId: NonNullable<NullableSlot>['itemId']; min: number; max: number; weight: number }> = [
      { itemId: 'oak_planks', min: 6, max: 18, weight: 0.9 },
      { itemId: 'coal', min: 3, max: 10, weight: 0.85 },
      { itemId: 'raw_iron', min: 2, max: 7, weight: 0.75 },
      { itemId: 'torch', min: 3, max: 8, weight: 0.85 },
      { itemId: 'white_wool', min: 2, max: 5, weight: 0.65 },
      { itemId: 'cobblestone', min: 8, max: 20, weight: 0.75 },
      { itemId: 'stone_pickaxe', min: 1, max: 1, weight: 0.35 },
      { itemId: 'diamond', min: 1, max: 3, weight: 0.24 },
      { itemId: 'diamond_ore', min: 1, max: 2, weight: 0.16 },
    ];

    const used = new Set<number>();
    const itemCount = 5 + Math.floor(roll(1) * 4);
    for (let i = 0; i < itemCount; i++) {
      let idx = Math.floor(roll(10 + i * 3) * 27);
      while (used.has(idx)) idx = (idx + 1) % 27;
      used.add(idx);

      // Pick weighted entry
      const pickRoll = roll(20 + i * 5);
      let chosen = pool[i % pool.length];
      for (let attempt = 0; attempt < pool.length; attempt++) {
        const candidate = pool[Math.floor(roll(30 + i * 7 + attempt) * pool.length)];
        if (pickRoll <= candidate.weight) {
          chosen = candidate;
          break;
        }
      }
      const count =
        chosen.min === chosen.max
          ? chosen.min
          : chosen.min + Math.floor(roll(50 + i * 11) * (chosen.max - chosen.min + 1));
      slots[idx] = { itemId: chosen.itemId, count };
    }

    // Rare bonus diamond armor piece (~12% per generated structure chest)
    if (roll(99) < 0.12) {
      let idx = Math.floor(roll(105) * 27);
      while (used.has(idx)) idx = (idx + 1) % 27;
      slots[idx] = {
        itemId: roll(111) < 0.5 ? 'diamond_boots' : 'diamond_helmet',
        count: 1,
      };
    }

    return slots;
  }

  public getOrCreateChestInventory(x: number, y: number, z: number): NullableSlot[] {
    const key = chestKey(x, y, z);
    const existing = this.chestInventories.get(key);
    if (existing) return existing;
    const created = this.generateLootForChest(x, y, z);
    this.chestInventories.set(key, created);
    return created;
  }

  public initEmptyChest(x: number, y: number, z: number): void {
    this.chestInventories.set(chestKey(x, y, z), Array(27).fill(null));
  }

  public removeChestInventory(x: number, y: number, z: number): NullableSlot[] {
    const key = chestKey(x, y, z);
    const slots = this.chestInventories.get(key) ?? this.generateLootForChest(x, y, z);
    this.chestInventories.delete(key);
    return slots;
  }

  public exportBedFacings(): Array<{ key: string; dir: number }> {
    const out: Array<{ key: string; dir: number }> = [];
    for (const [key, dir] of this.bedFacings.entries()) {
      out.push({ key, dir });
    }
    return out;
  }

  public getBedFacingFromYaw(yaw: number): number {
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    let bestDir = 0;
    let bestDot = -Infinity;
    for (let d = 0; d < BED_DIR_VECTORS.length; d++) {
      const [dx, dz] = BED_DIR_VECTORS[d];
      const dot = fx * dx + fz * dz;
      if (dot > bestDot) {
        bestDot = dot;
        bestDir = d;
      }
    }
    return bestDir;
  }

  public getBedDirAt(x: number, y: number, z: number, blockId: BlockId): number {
    const stored = this.bedFacings.get(bedFacingKey(x, y, z));
    if (stored !== undefined) return stored;

    const partnerId = blockId === BlockId.BED ? BlockId.BED_HEAD : BlockId.BED;
    const sign = blockId === BlockId.BED ? 1 : -1;
    for (let d = 0; d < BED_DIR_VECTORS.length; d++) {
      const [dx, dz] = BED_DIR_VECTORS[d];
      if (this.getBlockIfLoaded(x + dx * sign, y, z + dz * sign) === partnerId) {
        return d;
      }
    }
    return 0;
  }

  public placeBedPair(fx: number, fy: number, fz: number, dir: number): void {
    const safeDir = ((dir % 4) + 4) % 4;
    const [dx, dz] = BED_DIR_VECTORS[safeDir];
    const hx = fx + dx;
    const hz = fz + dz;
    this.bedFacings.set(bedFacingKey(fx, fy, fz), safeDir);
    this.bedFacings.set(bedFacingKey(hx, fy, hz), safeDir);
    this.setBlock(fx, fy, fz, BlockId.BED, true);
    this.setBlock(hx, fy, hz, BlockId.BED_HEAD, true);
  }

  public breakBedPair(x: number, y: number, z: number, blockId: BlockId): void {
    const dir = this.getBedDirAt(x, y, z, blockId);
    const [dx, dz] = BED_DIR_VECTORS[dir];
    const partnerId = blockId === BlockId.BED ? BlockId.BED_HEAD : BlockId.BED;
    const sign = blockId === BlockId.BED ? 1 : -1;
    const px = x + dx * sign;
    const pz = z + dz * sign;

    this.bedFacings.delete(bedFacingKey(x, y, z));
    this.setBlock(x, y, z, BlockId.AIR, true);

    if (this.getBlock(px, y, pz) === partnerId) {
      this.bedFacings.delete(bedFacingKey(px, y, pz));
      this.setBlock(px, y, pz, BlockId.AIR, true);
    } else {
      // Fallback scan for orphaned partner
      for (let d = 0; d < BED_DIR_VECTORS.length; d++) {
        const [ox, oz] = BED_DIR_VECTORS[d];
        const cx = x + ox;
        const cz = z + oz;
        if (this.getBlock(cx, y, cz) === partnerId) {
          this.bedFacings.delete(bedFacingKey(cx, y, cz));
          this.setBlock(cx, y, cz, BlockId.AIR, true);
          break;
        }
      }
    }
  }

  public hasChunk(cx: number, cz: number): boolean {
    return this.chunks.has(chunkKey(cx, cz));
  }

  public ensureChunk(cx: number, cz: number): Uint8Array {
    const key = chunkKey(cx, cz);
    const existing = this.chunks.get(key);
    if (existing) return existing;

    const data = this.generateChunkData(cx, cz);
    this.chunks.set(key, data);
    return data;
  }

  public getBlock(x: number, y: number, z: number): BlockId {
    if (y < 0) return BlockId.STONE;
    if (y >= WORLD_Y) return BlockId.AIR;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.ensureChunk(cx, cz);
    const lx = floorMod(x, CHUNK_SIZE);
    const lz = floorMod(z, CHUNK_SIZE);
    return chunk[this.localIdx(lx, y, lz)] as BlockId;
  }

  private getBlockIfLoaded(x: number, y: number, z: number): BlockId {
    if (y < 0) return BlockId.STONE;
    if (y >= WORLD_Y) return BlockId.AIR;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(chunkKey(cx, cz));
    if (!chunk) return BlockId.AIR;
    const lx = floorMod(x, CHUNK_SIZE);
    const lz = floorMod(z, CHUNK_SIZE);
    return chunk[this.localIdx(lx, y, lz)] as BlockId;
  }

  public setBlock(
    x: number,
    y: number,
    z: number,
    blockId: BlockId,
    markDirty = true
  ): void {
    if (y < 0 || y >= WORLD_Y) return;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const key = chunkKey(cx, cz);
    const chunk = this.ensureChunk(cx, cz);
    const lx = floorMod(x, CHUNK_SIZE);
    const lz = floorMod(z, CHUNK_SIZE);
    chunk[this.localIdx(lx, y, lz)] = blockId;
    this.modifiedKeys.add(key);
    if (markDirty) {
      this.markChunkAndNeighborsDirty(x, z);
    }
  }

  private sampleRawClimate(x: number, z: number): {
    biome: number;
    rawHeight: number;
  } {
    // Huge continent-scale domain warp so every biome spans ~5,000 to 10,000 blocks wide
    const warpX = (this.nBiome.fbm(x * 0.00022 + 3.1, z * 0.00022 - 1.7, 2) - 0.5) * 420;
    const warpZ = (this.nBiome.fbm(x * 0.00022 - 5.2, z * 0.00022 + 2.4, 2) - 0.5) * 420;
    const wx = x + warpX;
    const wz = z + warpZ;

    const stretch = (v: number, gain: number) =>
      Math.max(0, Math.min(1, 0.5 + (v - 0.5) * gain));

    // Giant macro-scale oceans (spanning 5,000+ blocks across)
    const oceanField = this.nBiome.fbm(wx * 0.00014 - 29.4, wz * 0.00014 + 14.8, 2);
    const plainsField = this.nBiome.fbm(wx * PLAINS_SCALE - 17.5, wz * PLAINS_SCALE + 31.2, 2);

    const temp = stretch(this.nBiome.fbm(wx * BIOME_SCALE + 11.3, wz * BIOME_SCALE - 7.1, 2), 2.35);
    const humid = stretch(this.nBiome.fbm(wx * BIOME_SCALE - 23.7, wz * BIOME_SCALE + 19.4, 2), 2.35);
    const weird = stretch(this.nHeight.fbm(wx * BIOME_SCALE + 41.2, wz * BIOME_SCALE + 5.8, 2), 2.35);
    const variant = stretch(this.nTree.fbm(wx * 0.00016 + 7.9, wz * 0.00016 - 13.4, 2), 2.3);

    // Pick among all 69 biomes cleanly across vast macro regions
    let biome = 0;
    const distFromSpawn = Math.hypot(x - 8, z - 8);
    // Dedicated deterministic macro-region for "Only Plains" (biome 68):
    // Guaranteed 5,200–8,800 blocks wide with organically warped edges, kept clear of spawn.
    const ONLY_PLAINS_CELL = 14000;
    const opCellX = Math.floor(x / ONLY_PLAINS_CELL);
    const opCellZ = Math.floor(z / ONLY_PLAINS_CELL);
    const opCenterX =
      opCellX * ONLY_PLAINS_CELL +
      7000 +
      (this.nBiome.hash(opCellX * 97 + 13, opCellZ * 53 - 7) - 0.5) * 2000;
    const opCenterZ =
      opCellZ * ONLY_PLAINS_CELL +
      7000 +
      (this.nBiome.hash(opCellX * 41 - 19, opCellZ * 83 + 23) - 0.5) * 2000;
    const opBaseR = 2900 + this.nBiome.hash(opCellX * 73 + 5, opCellZ * 101 - 11) * 1100;
    const opRx = opBaseR * (0.92 + 0.16 * this.nBiome.hash(opCellX * 31 + 17, opCellZ * 61 - 3));
    const opRz = opBaseR * (0.92 + 0.16 * this.nBiome.hash(opCellX * 59 - 29, opCellZ * 23 + 11));
    const opWarp = (this.nBiome.fbm(x * 0.00045 + 13.7, z * 0.00045 - 9.2, 2) - 0.5) * 0.14;
    const opNormDist = Math.hypot((x - opCenterX) / opRx, (z - opCenterZ) / opRz) + opWarp;
    if (distFromSpawn > 1000 && opNormDist <= 1.0) {
      biome = 68; // Only Plains
    } else if (distFromSpawn > 180 && oceanField > 0.59) {
      if (temp < 0.24) biome = 61;      // Frozen Ocean
      else if (temp > 0.78) biome = variant < 0.34 ? 59 : variant < 0.67 ? 60 : 62; // Coral Atoll / Tropical Lagoon / Warm Ocean
      else if (humid > 0.66) biome = 64; // Prismarine Reef
      else if (weird > 0.55) biome = 63; // Lukewarm Ocean
      else biome = 15;                   // Deep Ocean
    } else if (distFromSpawn < 120 && plainsField > 0.52) {
      biome = 11; // Welcoming Azure Plains near spawn
    } else if (temp < 0.22) {
      // Frigid zone: Peaks, Ice Spikes, Snowy Tundra, Snowy Taiga
      if (weird > 0.78) biome = variant > 0.5 ? 19 : 18;      // Frozen Peaks / Snowy Peaks
      else if (weird > 0.56) biome = variant > 0.5 ? 17 : 16; // Jagged Peaks / Alpine Peaks
      else if (humid > 0.62) biome = variant > 0.5 ? 21 : 22; // Ice Spikes / Snowy Taiga
      else biome = 7;                                          // Snowy Tundra
    } else if (temp < 0.42) {
      // Cool highlands, Taigas, Mountains & Granite ridges
      if (weird > 0.80) biome = variant > 0.66 ? 67 : variant > 0.33 ? 65 : 1; // Skyline Ridge / Shattered Cliffs / Mountain
      else if (weird > 0.64) biome = variant > 0.5 ? 20 : 66;  // Stony Peaks / Granite Highlands
      else if (humid > 0.72) biome = variant > 0.5 ? 34 : 24;  // Redwood Ridge / Old Growth Taiga
      else if (humid > 0.48) biome = variant > 0.5 ? 23 : 37;  // Taiga Forest / Mossy Highlands
      else if (variant > 0.62) biome = 56;                     // Amethyst Ridge
      else if (variant > 0.30) biome = 31;                     // Whispering Grove
      else biome = 3;                                          // Herobrine
    } else if (temp > 0.76) {
      // Hot zone: Deserts, Badlands, Savannas, Jungles
      if (humid < 0.22) {
        biome = variant < 0.25 ? 8 : variant < 0.5 ? 40 : variant < 0.75 ? 42 : 41; // Desert / Red Desert / Shattered Desert / Oasis Dunes
      } else if (humid < 0.38) {
        biome = variant < 0.25 ? 43 : variant < 0.5 ? 9 : variant < 0.75 ? 13 : 46; // Sandstone Cliffs / Mesa Canyon / Crimson Badlands / Painted Canyon
      } else if (humid < 0.52) {
        biome = variant < 0.25 ? 44 : variant < 0.5 ? 45 : variant < 0.75 ? 47 : 48; // Eroded / Wooded Badlands / Amber Mesa / Terracotta Basin
      } else if (humid < 0.66) {
        biome = variant > 0.5 ? 33 : 32; // Savanna Plateau / Savanna
      } else if (humid < 0.82) {
        biome = variant < 0.34 ? 12 : variant < 0.67 ? 35 : 10; // Bamboo Jungle / Sparse Jungle / Jungle
      } else {
        biome = variant > 0.45 ? 36 : 10; // Emerald Rainforest / Jungle
      }
    } else {
      // Temperate zone: Plains, Forests, Sakura, Swamps, Volcanic, Mushroom, Crystal
      if (weird > 0.84) {
        biome = variant < 0.2 ? 14 : variant < 0.4 ? 49 : variant < 0.6 ? 50 : variant < 0.8 ? 51 : variant < 0.9 ? 52 : 53;
      } else if (humid > 0.78) {
        biome = variant < 0.3 ? 5 : variant < 0.55 ? 38 : variant < 0.75 ? 39 : variant < 0.9 ? 6 : 54;
      } else if (humid < 0.22) {
        biome = variant > 0.5 ? 2 : 55; // Sandy Cove / Crystal Meadow
      } else if (weird < 0.24) {
        biome = variant < 0.38 ? 4 : variant < 0.7 ? 57 : 58; // Cherry Blossom / Sakura Valley / Blossom Highlands
      } else if (weird < 0.42) {
        biome = variant < 0.34 ? 11 : variant < 0.68 ? 28 : 29; // Azure Plains / Sunflower Plains / Meadow Hills
      } else if (variant < 0.22) {
        biome = 0;  // Oak Forest
      } else if (variant < 0.42) {
        biome = 25; // Birch Forest
      } else if (variant < 0.62) {
        biome = 26; // Dark Forest
      } else if (variant < 0.82) {
        biome = 27; // Flower Forest
      } else {
        biome = 30; // Autumn Woods
      }
    }

    const baseHills = this.nHeight.fbm(x * 0.018, z * 0.018, 4);
    const megaRange = this.nHeight.fbm(x * 0.0045 + 9.2, z * 0.0045 - 6.4, 3);
    const detail = this.nHeight.fbm(x * 0.068, z * 0.068, 2) * 2.4;

    let rawHeight = 14.5 + baseHills * 8.5 + detail;

    if (PEAK_BIOME_SET.has(biome)) {
      // Dramatic MASSIVE mountains soaring up to y=65..88!
      const ridge1 = 1 - Math.abs(this.nHeight.fbm(x * 0.009 + 7.1, z * 0.009 - 3.3, 4) * 2 - 1);
      const ridge2 = 1 - Math.abs(this.nHeight.fbm(x * 0.028 - 1.4, z * 0.028 + 4.9, 3) * 2 - 1);
      const peakFactor =
        biome === 67 || biome === 17 ? 1.18 :
        biome === 16 || biome === 18 || biome === 19 ? 1.10 :
        biome === 65 ? 1.05 :
        1.0;
      rawHeight =
        24 +
        (Math.pow(ridge1, 1.05) * 44 + Math.pow(megaRange, 1.15) * 16 + ridge2 * 9) * peakFactor;
    } else if (OCEAN_BIOME_SET.has(biome)) {
      const trench = this.nHeight.fbm(x * 0.026 + 12.1, z * 0.026 - 8.4, 2);
      const reefBump = this.nOre.value2D(x * 0.09, z * 0.09) > 0.68 ? 1.8 : 0;
      const shoreBlend = Math.min(1, Math.max(0, (oceanField - 0.59) / 0.045));
      const oceanBed = biome === 59 || biome === 60 ? 5.2 + trench * 3.8 : 1.6 + trench * 2.6 + reefBump;
      rawHeight = 12.2 * (1 - shoreBlend) + oceanBed * shoreBlend;
    } else if (biome === 2) {
      const coveWave = this.nBiome.fbm(x * 0.022 - 2.1, z * 0.022 + 5.7, 3);
      rawHeight = 10.6 + baseHills * 4.5 - (coveWave > 0.52 ? (coveWave - 0.52) * 8.0 : 0);
    } else if (SWAMP_BIOME_SET.has(biome)) {
      const marshDip = this.nBiome.fbm(x * 0.036 + 9.2, z * 0.036 - 4.4, 2);
      rawHeight = 11.4 + baseHills * 3.4 - (marshDip > 0.5 ? (marshDip - 0.5) * 4.2 : 0);
    } else if (biome === 6) {
      rawHeight = 14.0 + baseHills * 5.2 + detail * 0.5;
    } else if (COLD_BIOME_SET.has(biome)) {
      const pond = this.nBiome.fbm(x * 0.024 - 8.1, z * 0.024 + 3.4, 2);
      rawHeight = (biome === 21 ? 15.2 : 14.2) + baseHills * 8.5 + megaRange * 8 - (pond > 0.58 ? (pond - 0.58) * 4.5 : 0);
    } else if (DESERT_BIOME_SET.has(biome)) {
      rawHeight = (biome === 43 ? 22.0 : 13.8) + baseHills * (biome === 42 ? 12.5 : 5.4) + Math.sin(x * 0.08 + z * 0.035) * 1.4;
    } else if (BADLANDS_BIOME_SET.has(biome)) {
      const terrace = Math.round(((baseHills * 18 + megaRange * 12)) / 2.6) * 2.6;
      rawHeight = (biome === 48 ? 15.0 : 19.5) + terrace + detail * 0.35;
    } else if (VOLCANIC_BIOME_SET.has(biome)) {
      const ridge = 1 - Math.abs(this.nHeight.fbm(x * 0.024 + 3.7, z * 0.024 - 6.1, 3) * 2 - 1);
      rawHeight = (biome === 51 ? 17.5 : 16.5) + Math.pow(ridge, 1.2) * 22.0 + megaRange * 10 + detail * 0.7;
    } else if (biome === 33 || biome === 34 || biome === 37 || biome === 58) {
      rawHeight = 18.5 + baseHills * 14.0 + megaRange * 12.0 + detail * 0.8;
    } else if (JUNGLE_BIOME_SET.has(biome) || biome === 12) {
      rawHeight = 15.8 + baseHills * 9.8 + megaRange * 7.5 + detail * 0.9;
    } else if (biome === 11 || biome === 28 || biome === 29) {
      rawHeight = 13.8 + baseHills * 4.6 + detail * 0.45;
    } else if (biome === 68) {
      // Only Plains: smooth gentle rolling hills — not too flat and not too wild, always above WATER_Y
      const rollLarge = this.nHeight.fbm(x * 0.0075 + 3.1, z * 0.0075 - 5.4, 3);
      const rollMed = this.nHeight.fbm(x * 0.022 - 7.3, z * 0.022 + 2.8, 2);
      const rollFine = this.nHeight.fbm(x * 0.052, z * 0.052, 2);
      rawHeight = 14.2 + rollLarge * 10.5 + rollMed * 4.2 + rollFine * 1.1;
    } else if (biome === 54 || biome === 56) {
      rawHeight = 16.5 + baseHills * 10.5 + megaRange * 9.0 + detail * 0.6;
    }

    return { biome, rawHeight };
  }

  private getColumnProfile(x: number, z: number): {
    biome: number;
    surfaceY: number;
  } {
    const center = this.sampleRawClimate(x, z);
    // Smooth 9-point Gaussian blend eliminates harsh cliffs across biome borders
    const s1 = 6;
    const s2 = 10;
    const hN = this.sampleRawClimate(x, z - s1).rawHeight;
    const hS = this.sampleRawClimate(x, z + s1).rawHeight;
    const hE = this.sampleRawClimate(x + s1, z).rawHeight;
    const hW = this.sampleRawClimate(x - s1, z).rawHeight;
    const hNE = this.sampleRawClimate(x + s2, z - s2).rawHeight;
    const hNW = this.sampleRawClimate(x - s2, z - s2).rawHeight;
    const hSE = this.sampleRawClimate(x + s2, z + s2).rawHeight;
    const hSW = this.sampleRawClimate(x - s2, z + s2).rawHeight;
    let height =
      center.rawHeight * 0.28 +
      (hN + hS + hE + hW) * 0.11 +
      (hNE + hNW + hSE + hSW) * 0.07;

    // Gentle flattening right at spawn point so player never spawns on a cliff face, while keeping seed's real biome
    const distToSpawn = Math.hypot(x - 8, z - 8);
    if (distToSpawn < 7.5) {
      const t = Math.max(0, 1 - distToSpawn / 7.5);
      const targetY = Math.max(WATER_Y + 2, center.rawHeight);
      height = height * (1 - t * 0.65) + targetY * (t * 0.65);
    }

    const surfaceY = Math.max(3, Math.min(WORLD_Y - 6, Math.round(height)));
    return { biome: center.biome, surfaceY };
  }

  public getBiomeAt(x: number, z: number): BiomeType {
    if (isInNetherCoords(x, z)) return 'Volcanic Basalt';
    const customDim = findCustomDimensionAt(x, z);
    if (customDim) return customDim.name as BiomeType;
    const customBiome = findCustomBiomeAt(x, z, this.seed);
    if (customBiome) return customBiome.name as BiomeType;
    const { biome } = this.sampleRawClimate(Math.floor(x), Math.floor(z));
    return BIOME_NAMES[biome] ?? 'Oak Forest';
  }

  public findBiomeLocation(
    target: BiomeType,
    fromX: number,
    fromZ: number
  ): { x: number; y: number; z: number } {
    const startX = Math.round(fromX);
    const startZ = Math.round(fromZ);
    const isInteriorMatch = (tx: number, tz: number) =>
      this.getBiomeAt(tx, tz) === target &&
      this.getBiomeAt(tx + 32, tz) === target &&
      this.getBiomeAt(tx - 32, tz) === target &&
      this.getBiomeAt(tx, tz + 32) === target &&
      this.getBiomeAt(tx, tz - 32) === target;

    if (isInteriorMatch(startX, startZ)) {
      const sy = this.getSurfaceY(startX, startZ);
      return { x: startX + 0.5, y: sy + 0.2, z: startZ + 0.5 };
    }

    // Fast coarse spiral across continent-scale 5,000-10,000 block biomes
    for (let r = 512; r <= 48000; r += 640) {
      const steps = Math.max(16, Math.min(32, Math.round((r * Math.PI * 2) / 1400)));
      for (let i = 0; i < steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        const tx = Math.round(startX + Math.cos(ang) * r);
        const tz = Math.round(startZ + Math.sin(ang) * r);
        if (isInteriorMatch(tx, tz)) {
          this.ensureChunk(Math.floor(tx / CHUNK_SIZE), Math.floor(tz / CHUNK_SIZE));
          const sy = this.getSurfaceY(tx, tz);
          return { x: tx + 0.5, y: sy + 0.2, z: tz + 0.5 };
        }
      }
    }

    for (let r = 128; r <= 18000; r += 256) {
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const tx = Math.round(startX + Math.cos(ang) * r);
        const tz = Math.round(startZ + Math.sin(ang) * r);
        if (this.getBiomeAt(tx, tz) === target) {
          this.ensureChunk(Math.floor(tx / CHUNK_SIZE), Math.floor(tz / CHUNK_SIZE));
          const sy = this.getSurfaceY(tx, tz);
          return { x: tx + 0.5, y: sy + 0.2, z: tz + 0.5 };
        }
      }
    }
    const sy = this.getSurfaceY(startX, startZ);
    return { x: startX + 0.5, y: sy + 0.2, z: startZ + 0.5 };
  }

  private getSettlementForRegion(
    rx: number,
    rz: number
  ): {
    type: SettlementType;
    centerX: number;
    centerZ: number;
    baseY: number;
    biome: number;
  } | null {
    // Region (0,0) gets a welcoming village offset slightly away from spawn overlook
    const isOriginRegion = rx === 0 && rz === 0;
    const h = this.nTree.hash(rx * 131 + 17, rz * 197 - 29);
    const localCx = isOriginRegion ? 4 : 3 + Math.floor(this.nTree.hash(rx * 53 + 7, rz * 71 - 3) * (SETTLEMENT_REGION_CHUNKS - 6));
    const localCz = isOriginRegion ? 4 : 3 + Math.floor(this.nTree.hash(rx * 89 - 11, rz * 43 + 19) * (SETTLEMENT_REGION_CHUNKS - 6));
    const scx = rx * SETTLEMENT_REGION_CHUNKS + localCx;
    const scz = rz * SETTLEMENT_REGION_CHUNKS + localCz;
    const centerX = scx * CHUNK_SIZE + 8;
    const centerZ = scz * CHUNK_SIZE + 8;
    const { biome, surfaceY } = this.getColumnProfile(centerX, centerZ);

    // Keep settlements on dry, buildable terrain & avoid burying Modern Villages inside mountains
    const checkRadius = 26;
    const samples = [
      this.getColumnProfile(centerX, centerZ),
      this.getColumnProfile(centerX - checkRadius, centerZ),
      this.getColumnProfile(centerX + checkRadius, centerZ),
      this.getColumnProfile(centerX, centerZ - checkRadius),
      this.getColumnProfile(centerX, centerZ + checkRadius),
      this.getColumnProfile(centerX - 18, centerZ - 18),
      this.getColumnProfile(centerX + 18, centerZ - 18),
      this.getColumnProfile(centerX - 18, centerZ + 18),
      this.getColumnProfile(centerX + 18, centerZ + 18),
    ];
    let minH = surfaceY;
    let maxH = surfaceY;
    let hasBadSlopeBiome = false;
    let touchesOnlyPlains = biome === 68;
    for (const sp of samples) {
      if (sp.surfaceY < minH) minH = sp.surfaceY;
      if (sp.surfaceY > maxH) maxH = sp.surfaceY;
      if (PEAK_BIOME_SET.has(sp.biome) || OCEAN_BIOME_SET.has(sp.biome) || VOLCANIC_BIOME_SET.has(sp.biome)) {
        hasBadSlopeBiome = true;
      }
      if (sp.biome === 68) touchesOnlyPlains = true;
    }
    const slope = maxH - minH;

    // Also reject if the settlement outer footprint (radius ~36) touches Only Plains
    if (!touchesOnlyPlains) {
      const outerR = 36;
      if (
        this.sampleRawClimate(centerX - outerR, centerZ).biome === 68 ||
        this.sampleRawClimate(centerX + outerR, centerZ).biome === 68 ||
        this.sampleRawClimate(centerX, centerZ - outerR).biome === 68 ||
        this.sampleRawClimate(centerX, centerZ + outerR).biome === 68
      ) {
        touchesOnlyPlains = true;
      }
    }

    // Pick a level elevation high enough that surrounding hills won't bury the village
    const baseY = Math.max(WATER_Y + 1, Math.min(WORLD_Y - 26, maxH));
    if (
      touchesOnlyPlains ||
      (!isOriginRegion &&
        (surfaceY < WATER_Y || surfaceY >= WORLD_Y - 24 || VOLCANIC_BIOME_SET.has(biome) || OCEAN_BIOME_SET.has(biome)))
    ) {
      return null;
    }

    let type: SettlementType;
    if (isOriginRegion) {
      type = 'village';
    } else if (biome === 6 || biome === 7 || DESERT_BIOME_SET.has(biome)) {
      if (h > 0.45) type = 'pyramid';
      else if (h > 0.22 && !hasBadSlopeBiome && slope <= 10) type = 'modern_village';
      else type = 'tower';
    } else if (PEAK_BIOME_SET.has(biome) || h > 0.86) {
      type = 'castle';
    } else if (h > 0.72) {
      type = 'tower';
    } else if (h > 0.58) {
      type = 'tavern';
    } else if (h > 0.46) {
      type = 'shrine';
    } else if (h > 0.26 && !hasBadSlopeBiome && slope <= 10) {
      type = 'modern_village';
    } else if (h > 0.16 && (biome === 11 || biome === 0 || SAKURA_BIOME_SET.has(biome))) {
      type = 'windmill';
    } else {
      type = slope > 14 ? 'tower' : 'village';
    }

    return { type, centerX, centerZ, baseY, biome };
  }

  public findSettlementLocation(
    target: SettlementType,
    fromX: number,
    fromZ: number
  ): { x: number; y: number; z: number; type: SettlementType } {
    const startRx = Math.floor(Math.floor(fromX / CHUNK_SIZE) / SETTLEMENT_REGION_CHUNKS);
    const startRz = Math.floor(Math.floor(fromZ / CHUNK_SIZE) / SETTLEMENT_REGION_CHUNKS);

    let foundX = 0;
    let foundY = 0;
    let foundZ = 0;
    let foundDist = Infinity;
    let hasFound = false;
    for (let r = 0; r <= 12; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const s = this.getSettlementForRegion(startRx + dx, startRz + dz);
          if (!s || s.type !== target) continue;
          const d = Math.hypot(s.centerX - fromX, s.centerZ - fromZ);
          if (!hasFound || d < foundDist) {
            hasFound = true;
            foundDist = d;
            foundX = s.centerX + 0.5;
            foundY = s.baseY + 1.2;
            foundZ = s.centerZ + (target === 'castle' ? 19.5 : 8.5);
          }
        }
      }
      if (hasFound) {
        this.ensureChunk(Math.floor(foundX / CHUNK_SIZE), Math.floor(foundZ / CHUNK_SIZE));
        return { x: foundX, y: foundY, z: foundZ, type: target };
      }
    }
    const sy = this.getSurfaceY(fromX, fromZ);
    return { x: fromX + 0.5, y: sy + 0.2, z: fromZ + 0.5, type: target };
  }

  private pickUndergroundBlock(x: number, y: number, z: number, biome: number): BlockId {
    const oreA = this.nOre.value2D(x * 0.42 + y * 0.67, z * 0.42 - y * 0.31);
    const oreB = this.nOre.value2D(x * 0.69 - y * 0.41, z * 0.69 + y * 0.53);
    const patch = this.nOre.value2D(x * 0.14 + y * 0.18, z * 0.14 - y * 0.12);

    // Deepslate strata near the bottom of the world
    if (y <= 6) {
      if (y >= 1 && oreB > 0.925) return BlockId.DEEPSLATE_DIAMOND_ORE;
      if (y >= 2 && oreA > 0.90) return BlockId.DEEPSLATE_GOLD_ORE;
      if (y >= 2 && oreA > 0.84) return BlockId.DEEPSLATE_IRON_ORE;
      return BlockId.DEEPSLATE;
    }

    // Banded Minecraft ores
    if (y <= 11 && oreB > 0.935) return BlockId.DIAMOND_ORE;
    if (y <= 11 && oreA > 0.895 && oreB > 0.52) return BlockId.REDSTONE_ORE;
    if (y <= 15 && oreA > 0.885 && oreB < 0.34) return BlockId.LAPIS_ORE;
    if (PEAK_BIOME_SET.has(biome) && y >= 4 && y <= 52 && oreB > 0.91) return BlockId.EMERALD_ORE;
    if (y <= 16 && oreA > 0.88 && oreB >= 0.34 && oreB <= 0.52) return BlockId.GOLD_ORE;
    if (y <= 28 && oreA > 0.835) return BlockId.IRON_ORE;
    if (y >= 7 && y <= 40 && oreB > 0.865) return BlockId.COPPER_ORE;
    if (oreA > 0.805) return BlockId.COAL_ORE;

    // Natural underground stone variants
    if (patch > 0.84) return BlockId.GRAVEL;
    if (patch > 0.72) return BlockId.GRANITE;
    if (patch < 0.14) return BlockId.DIORITE;
    if (patch < 0.28) return BlockId.ANDESITE;
    return BlockId.STONE;
  }

  public getSurfaceY(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    for (let y = WORLD_Y - 1; y >= 1; y--) {
      const b = this.getBlock(ix, y, iz);
      if (BLOCK_DEFS[b]?.solid) return y + 1;
    }
    return WATER_Y + 1;
  }

  private markChunkAndNeighborsDirty(x: number, z: number): void {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    this.dirtyChunks.add(chunkKey(cx, cz));
    const lx = floorMod(x, CHUNK_SIZE);
    const lz = floorMod(z, CHUNK_SIZE);
    if (lx === 0) this.dirtyChunks.add(chunkKey(cx - 1, cz));
    if (lx === CHUNK_SIZE - 1) this.dirtyChunks.add(chunkKey(cx + 1, cz));
    if (lz === 0) this.dirtyChunks.add(chunkKey(cx, cz - 1));
    if (lz === CHUNK_SIZE - 1) this.dirtyChunks.add(chunkKey(cx, cz + 1));
  }

  public markChunkDirty(cx: number, cz: number): void {
    this.dirtyChunks.add(chunkKey(cx, cz));
  }

  public consumeDirtyChunks(): Array<[number, number]> {
    const list: Array<[number, number]> = [];
    for (const key of this.dirtyChunks) {
      list.push(parseChunkKey(key));
    }
    this.dirtyChunks.clear();
    return list;
  }

  private generateChunkData(cx: number, cz: number): Uint8Array {
    const data = new Uint8Array(CHUNK_SIZE * WORLD_Y * CHUNK_SIZE);
    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    // Dedicated Nether dimension terrain around (NETHER_CENTER_X, NETHER_CENTER_Z)
    if (isInNetherCoords(startX + 8, startZ + 8)) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const z = startZ + lz;
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const x = startX + lx;
          const distCenter = Math.hypot(x - NETHER_CENTER_X, z - NETHER_CENTER_Z);
          const hills = this.nHeight.fbm(x * 0.032 + 4.1, z * 0.032 - 6.7, 3);
          const crag = this.nOre.value2D(x * 0.14, z * 0.14);
          let surfaceY = Math.round(11 + hills * 7 + (crag > 0.72 ? 2 : 0));
          // Keep arrival clearing flat around portal spawn
          if (distCenter < 11) surfaceY = 12;
          surfaceY = Math.max(4, Math.min(24, surfaceY));

          for (let y = 0; y <= surfaceY; y++) {
            let block = BlockId.NETHERRACK;
            if (y === 0) {
              block = BlockId.OBSIDIAN;
            } else if (y === surfaceY && distCenter >= 10) {
              const patch = this.nOre.value2D(x * 0.19 + 8.3, z * 0.19 - 3.1);
              block =
                patch > 0.84
                  ? BlockId.MAGMA_BLOCK
                  : patch > 0.68
                    ? BlockId.BASALT
                    : patch > 0.61
                      ? BlockId.NETHER_BRICKS
                      : BlockId.NETHERRACK;
            } else if (y <= 3) {
              block = crag > 0.5 ? BlockId.BASALT : BlockId.OBSIDIAN;
            }
            data[this.localIdx(lx, y, lz)] = block;
          }

          // Scattered glowing glowstone clusters & occasional basalt spires
          if (distCenter > 10 && surfaceY + 4 < WORLD_Y) {
            const roll = this.nTree.hash(x * 19 + 3, z * 29 - 5);
            if (roll > 0.994) {
              const h = roll > 0.998 ? 4 : 3;
              for (let dy = 1; dy <= h; dy++) {
                data[this.localIdx(lx, surfaceY + dy, lz)] =
                  dy === h ? BlockId.GLOWSTONE : BlockId.BASALT;
              }
            } else if (roll > 0.985 && roll <= 0.988) {
              data[this.localIdx(lx, surfaceY + 1, lz)] = BlockId.FIRE;
            }
          }
        }
      }

      // Nether Fortress bridge/outpost segment (elevated NETHER_BRICKS walkway + pillars + lanterns + loot chest + Boss Altar)
      const fortRoll = this.nTree.hash(cx * 37 + 11, cz * 53 - 7);
      if (Math.hypot(startX + 8 - NETHER_CENTER_X, startZ + 8 - NETHER_CENTER_Z) > 22 && fortRoll > 0.935) {
        const deckY = Math.min(WORLD_Y - 10, 22);
        // Support pillars down to floor
        const corners: Array<[number, number]> = [[2, 2], [13, 2], [2, 13], [13, 13]];
        for (const [px, pz] of corners) {
          for (let py = 3; py <= deckY + 3; py++) {
            data[this.localIdx(px, py, pz)] = BlockId.NETHER_BRICKS;
          }
          data[this.localIdx(px, deckY + 4, pz)] = BlockId.LANTERN;
        }
        // Deck floor & battlements
        for (let lx = 2; lx <= 13; lx++) {
          for (let lz = 2; lz <= 13; lz++) {
            const onEdge = lx === 2 || lx === 13 || lz === 2 || lz === 13;
            data[this.localIdx(lx, deckY, lz)] = BlockId.NETHER_BRICKS;
            for (let airY = deckY + 1; airY <= deckY + 4; airY++) {
              if (!onEdge || airY > deckY + 2) {
                data[this.localIdx(lx, airY, lz)] = BlockId.AIR;
              }
            }
            if (onEdge && ((lx + lz) % 2 === 0)) {
              data[this.localIdx(lx, deckY + 1, lz)] = BlockId.NETHER_BRICKS;
            }
          }
        }
        // Connecting bridge arms across chunk borders
        for (let i = 0; i < CHUNK_SIZE; i++) {
          for (let w = 6; w <= 9; w++) {
            data[this.localIdx(i, deckY, w)] = BlockId.NETHER_BRICKS;
            data[this.localIdx(w, deckY, i)] = BlockId.NETHER_BRICKS;
          }
        }
        // Loot chest & occasional Boss Altar
        data[this.localIdx(7, deckY + 1, 7)] = fortRoll > 0.975 ? BlockId.BOSS_ALTAR : BlockId.CHEST;
        data[this.localIdx(8, deckY + 1, 7)] = BlockId.LANTERN;
      }

      return data;
    }

    // Custom Dimension Generator (Upper / Middle / Lowest layers, portal clearing, islands/hills/flat/cavern)
    const customDim = findCustomDimensionAt(startX + 8, startZ + 8);
    if (customDim) {
      const [dimCx, dimCz] = getCustomDimCenter(customDim.slotIndex);
      const topId = resolveDimensionBlockId(customDim.topBlock);
      const midId = resolveDimensionBlockId(customDim.midBlock);
      const botId = resolveDimensionBlockId(customDim.bottomBlock);
      const accId = resolveDimensionBlockId(customDim.accentBlock);
      const liqId = resolveDimensionBlockId(customDim.liquidBlock);
      const baseH = Math.max(8, Math.min(28, Math.round(customDim.baseHeight || 14)));
      const midDepth = 4;

      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const z = startZ + lz;
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const x = startX + lx;
          const distCenter = Math.hypot(x - dimCx, z - dimCz);
          const n1 = this.nHeight.fbm(x * 0.032 + customDim.slotIndex * 11.3, z * 0.032 - 4.7, 3);
          const n2 = this.nOre.value2D(x * 0.12 + customDim.slotIndex * 5.1, z * 0.12 + 2.3);

          let surfaceY = baseH;
          let minY = 0;

          if (customDim.terrainStyle === 'flat') {
            surfaceY = baseH;
          } else if (customDim.terrainStyle === 'islands') {
            const islandMask = this.nHeight.fbm(x * 0.025 + 2.4, z * 0.025 + 7.1, 2);
            const isSpawnPad = distCenter < 11;
            if (!isSpawnPad && islandMask < -0.05) {
              // Empty sky gap between floating islands
              continue;
            }
            surfaceY = isSpawnPad ? baseH : Math.max(8, Math.min(34, Math.round(baseH + n1 * 7)));
            minY = isSpawnPad ? Math.max(2, baseH - 7) : Math.max(2, surfaceY - 5 - Math.floor(n2 * 4));
          } else {
            surfaceY =
              distCenter < 11
                ? baseH
                : Math.max(5, Math.min(38, Math.round(baseH + n1 * 9 + (n2 > 0.78 ? 2 : 0))));
          }

          for (let y = minY; y <= surfaceY; y++) {
            let block: BlockId;
            if (y === surfaceY) {
              block = distCenter >= 10 && n2 > 0.86 ? accId : topId;
            } else if (y >= surfaceY - midDepth) {
              block = midId;
            } else {
              block = botId;
            }
            data[this.localIdx(lx, y, lz)] = block;
          }

          // Basin liquid fill for hills / cavern
          if (
            (customDim.terrainStyle === 'hills' || customDim.terrainStyle === 'cavern') &&
            liqId !== BlockId.AIR &&
            surfaceY < baseH - 1
          ) {
            for (let y = surfaceY + 1; y <= baseH - 1; y++) {
              data[this.localIdx(lx, y, lz)] = liqId;
            }
          }

          // Cavern roof shell (upper ceiling made of lowest & middle layer blocks)
          if (customDim.terrainStyle === 'cavern') {
            const ceilBottom = Math.min(WORLD_Y - 8, baseH + 14 + Math.round(n1 * 4));
            for (let y = ceilBottom; y <= Math.min(WORLD_Y - 2, ceilBottom + 4); y++) {
              data[this.localIdx(lx, y, lz)] = y === ceilBottom ? accId : y === ceilBottom + 1 ? midId : botId;
            }
          }

          // Surface decorations (pillars / crystals / pools / trees / shrines)
          if (distCenter > 11 && surfaceY + 7 < WORLD_Y) {
            const roll = this.nTree.hash(x * 23 + customDim.slotIndex, z * 31 - 9);
            if (customDim.surfaceDecor === 'pillars' && roll > 0.992) {
              const h = 3 + Math.floor((roll - 0.992) * 500);
              for (let dy = 1; dy <= Math.min(6, h); dy++) {
                data[this.localIdx(lx, surfaceY + dy, lz)] = dy === Math.min(6, h) ? accId : midId;
              }
            } else if (customDim.surfaceDecor === 'crystals' && roll > 0.985) {
              data[this.localIdx(lx, surfaceY + 1, lz)] = accId;
              if (roll > 0.994) data[this.localIdx(lx, surfaceY + 2, lz)] = accId;
            } else if (customDim.surfaceDecor === 'pools' && roll > 0.97 && liqId !== BlockId.AIR) {
              data[this.localIdx(lx, surfaceY, lz)] = liqId;
            } else if (
              (customDim.surfaceDecor === 'trees' || (customDim.treeIds && customDim.treeIds.length > 0)) &&
              lx >= 2 &&
              lx <= CHUNK_SIZE - 3 &&
              lz >= 2 &&
              lz <= CHUNK_SIZE - 3 &&
              ((Math.abs(x) % 6 === 2 && Math.abs(z) % 6 === 2) || roll > 0.992)
            ) {
              const selectedTrees = (customDim.treeIds ?? [])
                .map((tid) => findCustomModTreeById(tid))
                .filter((t): t is CustomModTree => Boolean(t));
              if (selectedTrees.length > 0) {
                const picked = selectedTrees[Math.floor(roll * 10000) % selectedTrees.length];
                const chancePct = Math.max(0, Math.min(100, picked.spawnChance ?? 100));
                if (this.nTree.hash(x * 7 + 3, z * 13 + 5) * 100 <= chancePct) {
                  this.stampCustomTree(data, startX, startZ, x, surfaceY, z, picked);
                }
              } else if (roll > 0.985) {
                const trunkH = 3 + (Math.floor(roll * 1000) % 3);
                for (let dy = 1; dy <= trunkH; dy++) {
                  data[this.localIdx(lx, surfaceY + dy, lz)] = midId;
                }
                for (let dx = -2; dx <= 2; dx++) {
                  for (let dz = -2; dz <= 2; dz++) {
                    const man = Math.abs(dx) + Math.abs(dz);
                    if (man <= 2) {
                      data[this.localIdx(lx + dx, surfaceY + trunkH, lz + dz)] = accId;
                    }
                    if (man <= 1 && surfaceY + trunkH + 1 < WORLD_Y) {
                      data[this.localIdx(lx + dx, surfaceY + trunkH + 1, lz + dz)] = accId;
                    }
                  }
                }
                if (surfaceY + trunkH + 2 < WORLD_Y) {
                  data[this.localIdx(lx, surfaceY + trunkH + 2, lz)] = accId;
                }
              }
            } else if (
              customDim.surfaceDecor === 'shrines' &&
              roll > 0.996 &&
              lx >= 2 &&
              lx <= CHUNK_SIZE - 3 &&
              lz >= 2 &&
              lz <= CHUNK_SIZE - 3
            ) {
              for (let dx = -2; dx <= 2; dx++) {
                for (let dz = -2; dz <= 2; dz++) {
                  data[this.localIdx(lx + dx, surfaceY, lz + dz)] = botId;
                  if (Math.abs(dx) === 2 && Math.abs(dz) === 2) {
                    for (let dy = 1; dy <= 3; dy++) {
                      data[this.localIdx(lx + dx, surfaceY + dy, lz + dz)] = dy === 3 ? accId : midId;
                    }
                  }
                }
              }
              data[this.localIdx(lx, surfaceY + 1, lz)] = BlockId.BOSS_ALTAR;
            }
          }
        }
      }
      return data;
    }

    // 1. Base terrain strata & water
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const z = startZ + lz;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const x = startX + lx;
        const { biome, surfaceY } = this.getColumnProfile(x, z);

        for (let y = 0; y <= surfaceY; y++) {
          let block = BlockId.STONE;

          if (y === 0) {
            block = BlockId.DEEPSLATE;
          } else if (PEAK_BIOME_SET.has(biome)) {
            const pNoise = this.nOre.value2D(x * 0.22 + 2.1, z * 0.22 - 1.4);
            if (biome === 19 || (y === surfaceY && (biome === 18 || biome === 16 || biome === 17 || biome === 67) && surfaceY >= 46)) {
              block = biome === 19 && y >= surfaceY - 2 ? (pNoise > 0.55 ? BlockId.ICE : BlockId.SNOW) : BlockId.SNOW;
            } else if (biome === 66 && y >= surfaceY - 3) {
              block = pNoise > 0.4 ? BlockId.GRANITE : BlockId.DIORITE;
            } else if (y === surfaceY && surfaceY < 28 && pNoise > 0.65) {
              block = biome === 20 || biome === 65 ? BlockId.GRAVEL : BlockId.COBBLESTONE;
            } else if (y === surfaceY && surfaceY >= 30 && pNoise > 0.72) {
              block = BlockId.ANDESITE;
            } else if (y >= surfaceY - 1 && surfaceY >= 24) {
              block = BlockId.STONE;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 2) {
            if (y >= surfaceY - 2) block = BlockId.SAND;
            else if (y >= surfaceY - 4) block = BlockId.DIRT;
            else block = this.pickUndergroundBlock(x, y, z, biome);
          } else if (biome === 3) {
            if (y === surfaceY) {
              const eerie = this.nOre.value2D(x * 0.25, z * 0.25);
              block =
                surfaceY <= WATER_Y + 1
                  ? BlockId.SAND
                  : eerie > 0.80
                    ? BlockId.COBBLESTONE
                    : eerie > 0.66
                      ? BlockId.COARSE_DIRT
                      : BlockId.GRASS;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (SWAMP_BIOME_SET.has(biome)) {
            if (y === surfaceY) {
              const mudPatch = this.nOre.value2D(x * 0.28 + 3.4, z * 0.28 - 2.1);
              block =
                surfaceY < WATER_Y && mudPatch > 0.72
                  ? BlockId.CLAY
                  : surfaceY <= WATER_Y || mudPatch > 0.62
                    ? BlockId.MUD
                    : biome === 39 && mudPatch > 0.45
                      ? BlockId.MOSS_BLOCK
                      : BlockId.GRASS;
            } else if (y >= surfaceY - 3) {
              block = surfaceY <= WATER_Y + 1 ? BlockId.MUD : BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 6) {
            if (y === surfaceY) {
              block = surfaceY <= WATER_Y ? BlockId.DIRT : BlockId.MYCELIUM;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (COLD_BIOME_SET.has(biome) && !OCEAN_BIOME_SET.has(biome)) {
            if (y === surfaceY) {
              block = surfaceY < WATER_Y ? BlockId.GRAVEL : biome === 21 ? (this.nOre.value2D(x * 0.2, z * 0.2) > 0.62 ? BlockId.ICE : BlockId.SNOW) : BlockId.SNOW;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (DESERT_BIOME_SET.has(biome)) {
            const isRed = biome === 40;
            if (y >= surfaceY - 2) {
              block = biome === 43 ? BlockId.SANDSTONE : isRed ? BlockId.RED_SAND : BlockId.SAND;
            } else if (y >= surfaceY - 6) {
              block = isRed ? BlockId.TERRACOTTA : BlockId.SANDSTONE;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (BADLANDS_BIOME_SET.has(biome)) {
            const isCrimson = biome === 13 || biome === 46 || biome === 44;
            if (y === surfaceY && surfaceY <= 25 && !isCrimson) {
              block = BlockId.RED_SAND;
            } else if (y >= surfaceY - 14) {
              const band = floorMod(y + Math.floor(Math.sin(x * 0.06 + z * 0.06) * 1.5), isCrimson ? 4 : 5);
              if (isCrimson) {
                block = band === 0 ? BlockId.RED_SAND : band === 2 ? BlockId.TERRACOTTA : BlockId.RED_TERRACOTTA;
              } else {
                block = band === 0 ? BlockId.SANDSTONE : band === 3 ? BlockId.RED_SAND : BlockId.TERRACOTTA;
              }
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 11 || biome === 28 || biome === 29) {
            if (y === surfaceY) {
              block =
                surfaceY < WATER_Y
                  ? this.nOre.value2D(x * 0.35, z * 0.35) > 0.72
                    ? BlockId.CLAY
                    : BlockId.SAND
                  : BlockId.MEADOW_GRASS;
            } else if (y >= surfaceY - 3) {
              block = surfaceY < WATER_Y ? BlockId.SAND : BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 12 || biome === 36 || biome === 37 || biome === 54) {
            if (y === surfaceY) {
              block = surfaceY <= WATER_Y ? BlockId.SAND : BlockId.MOSS_BLOCK;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (CRYSTAL_BIOME_SET.has(biome)) {
            if (y === surfaceY) {
              const cNoise = this.nOre.value2D(x * 0.25, z * 0.25);
              block = cNoise > 0.78 ? BlockId.AMETHYST_BLOCK : cNoise > 0.65 ? BlockId.DIORITE : biome === 55 ? BlockId.MEADOW_GRASS : BlockId.STONE;
            } else if (y >= surfaceY - 3) {
              block = biome === 56 ? BlockId.DEEPSLATE : BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (VOLCANIC_BIOME_SET.has(biome)) {
            const lavaNoise = this.nOre.value2D(x * 0.24 + y * 0.14, z * 0.24 - y * 0.12);
            if (y === surfaceY) {
              if (biome === 49) block = lavaNoise > 0.55 ? BlockId.OBSIDIAN : BlockId.BASALT;
              else if (biome === 50) block = lavaNoise > 0.72 ? BlockId.GRAVEL : lavaNoise > 0.45 ? BlockId.BASALT : BlockId.DEEPSLATE;
              else if (biome === 51) block = lavaNoise > 0.62 ? BlockId.MAGMA_BLOCK : BlockId.OBSIDIAN;
              else block = lavaNoise > 0.78 ? BlockId.MAGMA_BLOCK : lavaNoise > 0.62 ? BlockId.OBSIDIAN : BlockId.BASALT;
            } else if (y >= surfaceY - 4) {
              block = lavaNoise > 0.74 ? BlockId.OBSIDIAN : BlockId.BASALT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (OCEAN_BIOME_SET.has(biome)) {
            const seaPatch = this.nOre.value2D(x * 0.18 + 4.3, z * 0.18 - 2.7);
            if (y === surfaceY) {
              if (biome === 64) block = seaPatch > 0.45 ? BlockId.PRISMARINE : BlockId.SAND;
              else if (biome === 59 || biome === 60) block = seaPatch > 0.7 ? BlockId.CORAL_BLOCK : BlockId.SAND;
              else block = seaPatch > 0.68 ? BlockId.PRISMARINE : seaPatch > 0.34 ? BlockId.SAND : BlockId.GRAVEL;
            } else if (y >= surfaceY - 2) {
              block = seaPatch > 0.58 ? BlockId.PRISMARINE : BlockId.SAND;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 68) {
            if (y === surfaceY) {
              block = BlockId.GRASS;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else {
            if (y === surfaceY) {
              block = surfaceY <= WATER_Y + 1 ? BlockId.SAND : BlockId.GRASS;
            } else if (y >= surfaceY - 3) {
              block = surfaceY <= WATER_Y + 1 ? BlockId.SAND : BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          }

          data[this.localIdx(lx, y, lz)] = block;
        }

        // Apply Custom Mod Biome strata & custom trees when column is inside an enabled custom biome
        const customBiome = findCustomBiomeAt(x, z, this.seed);
        if (customBiome) {
          const cbTop = resolveDimensionBlockId(customBiome.topBlock);
          const cbMid = resolveDimensionBlockId(customBiome.midBlock);
          const cbBot = resolveDimensionBlockId(customBiome.bottomBlock);
          const cbAcc = resolveDimensionBlockId(customBiome.accentBlock);
          const cbLiq = resolveDimensionBlockId(customBiome.liquidBlock);
          const accentNoise = this.nOre.value2D(x * 0.16 + 4.1, z * 0.16 - 2.3);
          for (let y = 1; y <= surfaceY; y++) {
            if (y === surfaceY) {
              data[this.localIdx(lx, y, lz)] = accentNoise > 0.87 ? cbAcc : cbTop;
            } else if (y >= surfaceY - 3) {
              data[this.localIdx(lx, y, lz)] = cbMid;
            } else if (y < 6) {
              data[this.localIdx(lx, y, lz)] = cbBot;
            }
          }
          if (surfaceY < WATER_Y && cbLiq !== BlockId.AIR) {
            for (let y = surfaceY + 1; y <= WATER_Y; y++) {
              data[this.localIdx(lx, y, lz)] = cbLiq;
            }
          }
          if (
            surfaceY >= WATER_Y &&
            surfaceY + 12 < WORLD_Y &&
            customBiome.treeIds.length > 0 &&
            lx >= 1 &&
            lx <= CHUNK_SIZE - 2 &&
            lz >= 1 &&
            lz <= CHUNK_SIZE - 2 &&
            // Deterministic 5x5 forest grid inside custom biomes so 100% spawnChance
            // visibly fills the biome instead of rarely rolling 1.2% per column.
            ((lx === 3 && lz === 3) ||
              (lx === 11 && lz === 3) ||
              (lx === 7 && lz === 8) ||
              (lx === 3 && lz === 12) ||
              (lx === 12 && lz === 12))
          ) {
            const trees = customBiome.treeIds
              .map((tid) => findCustomModTreeById(tid))
              .filter((t): t is CustomModTree => Boolean(t));
            if (trees.length > 0) {
              const pickHash = this.nTree.hash(x * 23 + 3, z * 31 - 5);
              const chosen = trees[Math.floor(pickHash * trees.length) % trees.length];
              const chancePct = Math.max(0, Math.min(100, chosen.spawnChance ?? 100));
              if (chancePct >= 100 || this.nTree.hash(x * 11 + 7, z * 19 + 13) * 100 <= chancePct) {
                this.stampCustomTree(data, startX, startZ, x, surfaceY, z, chosen);
              }
            }
          }
          continue;
        }

        if (biome !== 68 && surfaceY < WATER_Y) {
          for (let y = surfaceY + 1; y <= WATER_Y; y++) {
            if ((biome === 7 || biome === 61 || biome === 21 || biome === 22) && y === WATER_Y) {
              data[this.localIdx(lx, y, lz)] = BlockId.ICE;
            } else {
              data[this.localIdx(lx, y, lz)] = BlockId.WATER;
            }
          }
          if (
            SWAMP_BIOME_SET.has(biome) &&
            WATER_Y + 1 < WORLD_Y &&
            this.nTree.hash(x * 13 + 5, z * 17 - 3) > 0.90
          ) {
            data[this.localIdx(lx, WATER_Y + 1, lz)] = BlockId.LILY_PAD;
          }
          if (OCEAN_BIOME_SET.has(biome) && surfaceY <= WATER_Y - 3) {
            const reefRoll = this.nTree.hash(x * 23 + 11, z * 31 - 7);
            const reefThreshold = biome === 59 || biome === 62 || biome === 64 ? 0.91 : 0.945;
            if (reefRoll > reefThreshold && surfaceY + 2 < WATER_Y) {
              const reefH = reefRoll > 0.975 ? 2 : 1;
              for (let dy = 1; dy <= reefH; dy++) {
                data[this.localIdx(lx, surfaceY + dy, lz)] =
                  reefRoll > 0.99 && dy === reefH ? BlockId.SEA_LANTERN : BlockId.CORAL_BLOCK;
              }
            }
          }
        }

        if (
          surfaceY >= WATER_Y &&
          surfaceY + 1 < WORLD_Y &&
          FLOWER_BIOME_SET.has(biome)
        ) {
          const patchNoise = this.nTree.value2D(x * 0.085 + 2.3, z * 0.085 - 4.1);
          const flowerRoll = this.nTree.hash(x * 29 + 7, z * 37 - 11);
          const threshold =
            biome === 11 || biome === 27 || biome === 28
              ? patchNoise > 0.50 ? 0.76 : 0.92
              : 0.965;
          if (flowerRoll > threshold) {
            const typeRoll = this.nTree.hash(x * 13 - 5, z * 19 + 3);
            let flowerId = BlockId.BLUE_FLOWER;
            if (biome === 28) {
              flowerId = typeRoll < 0.78 ? BlockId.YELLOW_FLOWER : BlockId.WHITE_DAISY;
            } else if (biome === 11 || biome === 29) {
              if (typeRoll < 0.38) flowerId = BlockId.BLUE_FLOWER;
              else if (typeRoll < 0.64) flowerId = BlockId.WHITE_DAISY;
              else if (typeRoll < 0.84) flowerId = BlockId.YELLOW_FLOWER;
              else flowerId = BlockId.RED_POPPY;
            } else {
              if (typeRoll < 0.35) flowerId = BlockId.YELLOW_FLOWER;
              else if (typeRoll < 0.65) flowerId = BlockId.RED_POPPY;
              else flowerId = BlockId.WHITE_DAISY;
            }
            data[this.localIdx(lx, surfaceY + 1, lz)] = flowerId;
          }
        }
      }
    }

    // 2. Seamless cross-chunk deterministic trees & Giant Mushrooms
    const minCellX = Math.floor((startX - 5) / 4) * 4;
    const maxCellX = Math.floor((startX + CHUNK_SIZE + 5) / 4) * 4;
    const minCellZ = Math.floor((startZ - 5) / 4) * 4;
    const maxCellZ = Math.floor((startZ + CHUNK_SIZE + 5) / 4) * 4;

    for (let gz = minCellZ; gz <= maxCellZ; gz += 4) {
      for (let gx = minCellX; gx <= maxCellX; gx += 4) {
        const tx = gx + Math.floor(this.nTree.value2D(gx * 0.7, gz * 0.7) * 3);
        const tz = gz + Math.floor(this.nTree.value2D(gx * 0.9 + 11, gz * 0.9) * 3);

        // Keep spawn overlook clearing open
        if (Math.hypot(tx - 8, tz - 8) < 6.5) continue;
        // Do not place vanilla trees inside custom mod biomes
        if (findCustomBiomeAt(tx, tz, this.seed)) continue;

        const density = this.nTree.value2D(tx * 0.17, tz * 0.17);
        const { biome, surfaceY } = this.getColumnProfile(tx, tz);
        if (biome === 68 || surfaceY >= WORLD_Y - 22) continue;

        // Ice Spikes (21): towering glacier ice spires
        if (biome === 21) {
          if (surfaceY > WATER_Y && density > 0.52 && tx >= startX && tx < startX + CHUNK_SIZE && tz >= startZ && tz < startZ + CHUNK_SIZE) {
            const lx = tx - startX;
            const lz = tz - startZ;
            const spireH = 7 + Math.floor(this.nTree.hash(tx * 13, tz * 29) * 14);
            for (let y = 1; y <= spireH; y++) {
              if (surfaceY + y < WORLD_Y) data[this.localIdx(lx, surfaceY + y, lz)] = BlockId.ICE;
            }
          }
          continue;
        }

        // Crystal Meadow (55) & Amethyst Ridge (56): glowing amethyst spires
        if (CRYSTAL_BIOME_SET.has(biome)) {
          if (surfaceY > WATER_Y && density > 0.64 && tx >= startX && tx < startX + CHUNK_SIZE && tz >= startZ && tz < startZ + CHUNK_SIZE) {
            const lx = tx - startX;
            const lz = tz - startZ;
            const h = 3 + Math.floor(this.nTree.hash(tx * 11, tz * 17) * 5);
            for (let y = 1; y <= h; y++) {
              if (surfaceY + y < WORLD_Y) {
                data[this.localIdx(lx, surfaceY + y, lz)] = y === h ? BlockId.SEA_LANTERN : BlockId.AMETHYST_BLOCK;
              }
            }
          }
          continue;
        }

        // Basalt Columns / Volcanic spires (52, 51, 49)
        if (biome === 52 || biome === 51 || biome === 49) {
          if (surfaceY > WATER_Y && density > 0.60 && tx >= startX && tx < startX + CHUNK_SIZE && tz >= startZ && tz < startZ + CHUNK_SIZE) {
            const lx = tx - startX;
            const lz = tz - startZ;
            const h = 4 + Math.floor(this.nTree.hash(tx * 17, tz * 31) * 7);
            for (let y = 1; y <= h; y++) {
              if (surfaceY + y < WORLD_Y) {
                data[this.localIdx(lx, surfaceY + y, lz)] =
                  y === h && biome === 51 ? BlockId.MAGMA_BLOCK : biome === 49 ? BlockId.OBSIDIAN : BlockId.BASALT;
              }
            }
          }
          continue;
        }

        // Mushroom Island (6): Giant Red & Brown Mushrooms
        if (biome === 6) {
          if (surfaceY <= WATER_Y || density <= 0.45) continue;
          const isRed = this.nTree.hash(tx * 7 + 3, tz * 11 - 5) > 0.48;
          const capBlock = isRed ? BlockId.RED_MUSHROOM_BLOCK : BlockId.BROWN_MUSHROOM_BLOCK;
          const stemHeight = 4 + Math.floor(this.nTree.value2D(tx * 1.3, tz * 1.3) * 3);
          const baseY = surfaceY + 1;

          if (tx >= startX && tx < startX + CHUNK_SIZE && tz >= startZ && tz < startZ + CHUNK_SIZE) {
            const lx = tx - startX;
            const lz = tz - startZ;
            for (let y = 0; y < stemHeight; y++) {
              if (baseY + y < WORLD_Y) data[this.localIdx(lx, baseY + y, lz)] = BlockId.MUSHROOM_STEM;
            }
          }

          if (isRed) {
            for (let dy = 0; dy <= 2; dy++) {
              const y = baseY + stemHeight - 2 + dy;
              if (y < 0 || y >= WORLD_Y) continue;
              const rad = dy === 2 ? 1 : 2;
              for (let dz = -rad; dz <= rad; dz++) {
                const wz = tz + dz;
                if (wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
                for (let dx = -rad; dx <= rad; dx++) {
                  const wx = tx + dx;
                  if (wx < startX || wx >= startX + CHUNK_SIZE) continue;
                  if (dy < 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
                  if (dy < 2 && Math.abs(dx) <= 1 && Math.abs(dz) <= 1) continue;
                  const idx = this.localIdx(wx - startX, y, wz - startZ);
                  if (data[idx] === BlockId.AIR) data[idx] = capBlock;
                }
              }
            }
          } else {
            const capY = baseY + stemHeight;
            if (capY >= 0 && capY < WORLD_Y) {
              for (let dz = -2; dz <= 2; dz++) {
                const wz = tz + dz;
                if (wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
                for (let dx = -2; dx <= 2; dx++) {
                  const wx = tx + dx;
                  if (wx < startX || wx >= startX + CHUNK_SIZE) continue;
                  if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
                  const idx = this.localIdx(wx - startX, capY, wz - startZ);
                  if (data[idx] === BlockId.AIR) data[idx] = capBlock;
                }
              }
            }
          }
          continue;
        }

        // Desert / Badlands: Cactus pillars
        if (DESERT_BIOME_SET.has(biome) || biome === 9 || biome === 44) {
          if (
            surfaceY > WATER_Y &&
            density > (biome === 8 ? 0.56 : 0.66) &&
            tx >= startX &&
            tx < startX + CHUNK_SIZE &&
            tz >= startZ &&
            tz < startZ + CHUNK_SIZE
          ) {
            const lx = tx - startX;
            const lz = tz - startZ;
            const cactusH = 2 + Math.floor(this.nTree.hash(tx * 17 + 1, tz * 13 + 9) * 3);
            for (let y = 1; y <= cactusH; y++) {
              if (surfaceY + y < WORLD_Y) data[this.localIdx(lx, surfaceY + y, lz)] = BlockId.CACTUS;
            }
          }
          continue;
        }

        // Snowy Tundra (7) & Taigas (22, 23, 24, 34): Layered spruce / mega redwood pines
        if (biome === 7 || TAIGA_BIOME_SET.has(biome)) {
          const isMegaPine = biome === 24 || biome === 34;
          const snowyTop = biome === 7 || biome === 22;
          if (surfaceY <= WATER_Y + 1 || density <= (biome === 7 ? 0.62 : 0.42)) continue;
          const trunkH = isMegaPine
            ? 10 + Math.floor(this.nTree.hash(tx * 19, tz * 23) * 6)
            : 5 + Math.floor(this.nTree.hash(tx * 19, tz * 23) * 4);
          const baseY = surfaceY + 1;
          const trunkSpan = isMegaPine ? 1 : 0;
          for (let ox = 0; ox <= trunkSpan; ox++) {
            for (let oz = 0; oz <= trunkSpan; oz++) {
              const wx = tx + ox;
              const wz = tz + oz;
              if (wx < startX || wx >= startX + CHUNK_SIZE || wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
              const lx = wx - startX;
              const lz = wz - startZ;
              for (let y = 0; y < trunkH; y++) {
                if (baseY + y < WORLD_Y) data[this.localIdx(lx, baseY + y, lz)] = isMegaPine ? BlockId.DARK_OAK_LOG : BlockId.SPRUCE_LOG;
              }
            }
          }
          const tiers: Array<{ dy: number; rad: number; cutCorners: boolean; snow: boolean }> = isMegaPine
            ? [
                { dy: -5, rad: 3, cutCorners: true, snow: false },
                { dy: -4, rad: 2, cutCorners: false, snow: false },
                { dy: -3, rad: 3, cutCorners: true, snow: false },
                { dy: -2, rad: 2, cutCorners: true, snow: false },
                { dy: -1, rad: 1, cutCorners: false, snow: false },
                { dy: 0, rad: 1, cutCorners: true, snow: false },
                { dy: 1, rad: 0, cutCorners: false, snow: false },
              ]
            : [
                { dy: -3, rad: 2, cutCorners: true, snow: false },
                { dy: -2, rad: 1, cutCorners: false, snow: false },
                { dy: -1, rad: 1, cutCorners: true, snow: false },
                { dy: 0, rad: 0, cutCorners: false, snow: false },
                ...(snowyTop ? [{ dy: 1, rad: 0, cutCorners: false, snow: true }] : []),
              ];
          for (const tier of tiers) {
            const y = baseY + trunkH + tier.dy;
            if (y < 0 || y >= WORLD_Y) continue;
            for (let dz = -tier.rad; dz <= tier.rad; dz++) {
              const wz = tz + dz;
              if (wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
              for (let dx = -tier.rad; dx <= tier.rad; dx++) {
                const wx = tx + dx;
                if (wx < startX || wx >= startX + CHUNK_SIZE) continue;
                if (dx >= 0 && dx <= trunkSpan && dz >= 0 && dz <= trunkSpan && tier.dy < 0) continue;
                if (tier.cutCorners && Math.abs(dx) === tier.rad && Math.abs(dz) === tier.rad) continue;
                const idx = this.localIdx(wx - startX, y, wz - startZ);
                if (data[idx] === BlockId.AIR) {
                  data[idx] = tier.snow ? BlockId.SNOW : BlockId.SPRUCE_LEAVES;
                }
              }
            }
          }
          continue;
        }

        // Bamboo Jungle (12): tall Bamboo stalks (6-14 blocks high)
        if (biome === 12) {
          if (
            surfaceY > WATER_Y &&
            density > 0.28 &&
            tx >= startX &&
            tx < startX + CHUNK_SIZE &&
            tz >= startZ &&
            tz < startZ + CHUNK_SIZE
          ) {
            const lx = tx - startX;
            const lz = tz - startZ;
            const bambooH = 6 + Math.floor(this.nTree.hash(tx * 29 + 3, tz * 17 - 9) * 9);
            for (let y = 1; y <= bambooH; y++) {
              if (surfaceY + y < WORLD_Y) data[this.localIdx(lx, surfaceY + y, lz)] = BlockId.BAMBOO;
            }
          }
          continue;
        }

        // Towering Jungle Trees (10, 35, 36) with 2x2 MEGA trunks, wide canopies & drooping vines!
        if (JUNGLE_BIOME_SET.has(biome)) {
          const jMinDens = biome === 35 ? 0.56 : 0.22;
          if (surfaceY < WATER_Y + 1 || density <= jMinDens) continue;
          const isMega = biome === 36 || this.nTree.hash(tx * 31 + 7, tz * 19 - 3) > 0.42;
          const trunkH = isMega
            ? 11 + Math.floor(this.nTree.value2D(tx * 0.9, tz * 0.9) * 8) // 11..18 blocks tall!
            : 8 + Math.floor(this.nTree.value2D(tx * 0.9, tz * 0.9) * 5);
          const baseY = surfaceY + 1;
          const span = isMega ? 1 : 0;

          for (let ox = 0; ox <= span; ox++) {
            for (let oz = 0; oz <= span; oz++) {
              const wx = tx + ox;
              const wz = tz + oz;
              if (wx < startX || wx >= startX + CHUNK_SIZE || wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
              const lx = wx - startX;
              const lz = wz - startZ;
              for (let y = 0; y < trunkH; y++) {
                if (baseY + y < WORLD_Y) data[this.localIdx(lx, baseY + y, lz)] = BlockId.OAK_LOG;
              }
            }
          }

          const crownStart = baseY + trunkH - 2;
          const crownTop = baseY + trunkH + 2;
          const maxRad = isMega ? 4 : 3;
          for (let y = crownStart; y <= crownTop; y++) {
            if (y < 0 || y >= WORLD_Y) continue;
            const radius = y === crownTop ? (isMega ? 2 : 1) : y === crownTop - 1 ? maxRad - 1 : maxRad;
            for (let dz = -radius; dz <= radius + span; dz++) {
              const wz = tz + dz;
              if (wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
              for (let dx = -radius; dx <= radius + span; dx++) {
                const wx = tx + dx;
                if (wx < startX || wx >= startX + CHUNK_SIZE) continue;
                if (dx >= 0 && dx <= span && dz >= 0 && dz <= span && y < baseY + trunkH) continue;
                const dEdge = Math.hypot(dx - span * 0.5, dz - span * 0.5);
                if (dEdge > radius + 0.55) continue;
                const idx = this.localIdx(wx - startX, y, wz - startZ);
                if (data[idx] === BlockId.AIR) data[idx] = BlockId.OAK_LEAVES;

                // Long drooping jungle vines on canopy skirt
                if (
                  y === crownStart &&
                  dEdge >= radius - 0.8 &&
                  this.nTree.hash(wx * 3 + 11, wz * 5 - 7) > 0.52
                ) {
                  const vineLen = 3 + Math.floor(this.nTree.hash(wx * 7, wz * 13) * 4);
                  for (let drop = 1; drop <= vineLen; drop++) {
                    const vy = y - drop;
                    if (vy > WATER_Y + 1) {
                      const vIdx = this.localIdx(wx - startX, vy, wz - startZ);
                      if (data[vIdx] === BlockId.AIR) data[vIdx] = BlockId.OAK_LEAVES;
                    }
                  }
                }
              }
            }
          }
          continue;
        }

        // Standard + New Forest, Blossom, Savanna, Swamp, Dark Oak & Wooded Badlands trees
        const isSwamp = SWAMP_BIOME_SET.has(biome);
        const minSurface = isSwamp ? WATER_Y : WATER_Y + 2;
        if (surfaceY < minSurface) continue;

        const isAllowedTreeBiome =
          biome === 0 || biome === 3 || isSwamp || biome === 11 ||
          SAKURA_BIOME_SET.has(biome) || biome === 25 || biome === 26 || biome === 27 ||
          biome === 30 || biome === 31 || biome === 32 || biome === 33 ||
          biome === 37 || biome === 45 || biome === 54 || biome === 28 || biome === 29;
        if (!isAllowedTreeBiome) continue;

        const minDensity =
          biome === 11 || biome === 28 || biome === 29 ? 0.68 :
          biome === 32 || biome === 33 || biome === 45 ? 0.60 :
          biome === 26 ? 0.26 :
          biome === 3 ? 0.34 :
          SAKURA_BIOME_SET.has(biome) ? 0.36 :
          isSwamp ? 0.44 : 0.38;
        if (density <= minDensity) continue;

        const isHerobrine = biome === 3;
        const isCherry = SAKURA_BIOME_SET.has(biome);
        const isAzure = biome === 11 || biome === 29;
        const isDark = biome === 26;
        const isBirch =
          biome === 25 ||
          (!isHerobrine && !isCherry && !isSwamp && !isAzure && !isDark && this.nTree.value2D(tx * 0.31 + 5, tz * 0.31) > 0.62);

        const logId = isCherry || isAzure
          ? BlockId.CHERRY_LOG
          : isDark || biome === 30
            ? BlockId.DARK_OAK_LOG
            : isBirch
              ? BlockId.BIRCH_LOG
              : BlockId.OAK_LOG;
        const leafId = isAzure
          ? BlockId.BLUE_LEAVES
          : isCherry
            ? BlockId.CHERRY_LEAVES
            : isBirch
              ? BlockId.BIRCH_LEAVES
              : BlockId.OAK_LEAVES;

        const trunkHeight = isDark
          ? 6 + Math.floor(this.nTree.value2D(tx, tz) * 3)
          : isCherry || isAzure || isBirch
            ? 5 + Math.floor(this.nTree.value2D(tx, tz) * 2)
            : 4 + Math.floor(this.nTree.value2D(tx, tz) * 2);

        const baseY = surfaceY + 1;
        const trunkSpan = isDark ? 1 : 0;
        for (let ox = 0; ox <= trunkSpan; ox++) {
          for (let oz = 0; oz <= trunkSpan; oz++) {
            const wx = tx + ox;
            const wz = tz + oz;
            if (wx < startX || wx >= startX + CHUNK_SIZE || wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
            const lx = wx - startX;
            const lz = wz - startZ;
            for (let y = 0; y < trunkHeight; y++) {
              if (baseY + y < WORLD_Y) data[this.localIdx(lx, baseY + y, lz)] = logId;
            }
          }
        }

        if (isHerobrine) continue;

        const isSavanna = biome === 32 || biome === 33;
        const crownStart = baseY + trunkHeight - (isSavanna ? 1 : 2);
        const crownTop = baseY + trunkHeight + (isSavanna ? 0 : 1);
        const maxRad = isCherry || isAzure || isSwamp || isDark || isSavanna ? 3 : 2;
        for (let y = crownStart; y <= crownTop; y++) {
          if (y < 0 || y >= WORLD_Y) continue;
          const radius = y === crownTop ? (isCherry || isAzure || isDark || isSavanna ? 2 : 1) : maxRad;
          for (let dz = -radius; dz <= radius + trunkSpan; dz++) {
            const wz = tz + dz;
            if (wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
            for (let dx = -radius; dx <= radius + trunkSpan; dx++) {
              const wx = tx + dx;
              if (wx < startX || wx >= startX + CHUNK_SIZE) continue;
              if (dx >= 0 && dx <= trunkSpan && dz >= 0 && dz <= trunkSpan && y < baseY + trunkHeight) continue;
              const dist = Math.abs(dx) + Math.abs(dz);
              if (radius >= 2 && dist >= radius * 2 - 1 && this.nTree.value2D(wx, wz + y) < 0.72) continue;
              if (y === crownTop && dist > (isCherry || isAzure || isDark ? 2 : 1)) continue;
              const idx = this.localIdx(wx - startX, y, wz - startZ);
              const cur = data[idx] as BlockId;
              if (
                cur === BlockId.AIR ||
                cur === BlockId.BLUE_FLOWER ||
                cur === BlockId.YELLOW_FLOWER ||
                cur === BlockId.RED_POPPY ||
                cur === BlockId.WHITE_DAISY
              ) {
                data[idx] = leafId;
              }
              if (
                isSwamp &&
                y === crownStart &&
                Math.max(Math.abs(dx), Math.abs(dz)) >= 2 &&
                this.nTree.hash(wx * 3, wz * 5) > 0.60
              ) {
                for (let drop = 1; drop <= 3; drop++) {
                  const vy = y - drop;
                  if (vy > WATER_Y + 1) {
                    const vIdx = this.localIdx(wx - startX, vy, wz - startZ);
                    if (data[vIdx] === BlockId.AIR) data[vIdx] = leafId;
                  }
                }
              }
            }
          }
        }
      }
    }

    // 3. Cross-chunk Macro Settlements (Villages, Medieval Castles & Windmills)
    const stampedSettlement = this.tryStampMacroSettlement(data, cx, cz, startX, startZ);

    // 4. Rare single-chunk lone Structures (drastically reduced to fix block spam)
    if (!stampedSettlement) {
      this.tryStampChunkStructure(data, cx, cz, startX, startZ);
    }

    // 5. Ruined Portals in Overworld (obsidian + crying obsidian arch + magma + loot chest)
    const rpRoll = this.nTree.hash(cx * 71 + 17, cz * 43 - 19);
    const chunkCenterBiome = this.sampleRawClimate(startX + 8, startZ + 8).biome;
    if (!stampedSettlement && chunkCenterBiome !== 68 && (Math.abs(cx) > 1 || Math.abs(cz) > 1) && rpRoll > 0.972) {
      const rx = 6;
      const rz = 7;
      let groundY = -1;
      for (let y = WORLD_Y - 12; y > WATER_Y + 1; y--) {
        const b = data[this.localIdx(rx + 1, y, rz)];
        if (b !== BlockId.AIR && b !== BlockId.WATER && b !== BlockId.OAK_LEAVES && b !== BlockId.BIRCH_LEAVES && b !== BlockId.CHERRY_LEAVES) {
          groundY = y;
          break;
        }
      }
      if (groundY > WATER_Y + 1 && groundY + 7 < WORLD_Y) {
        // Netherrack/magma base patch
        for (let dx = -1; dx <= 4; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            const lx = rx + dx;
            const lz = rz + dz;
            if (lx < 1 || lx >= CHUNK_SIZE - 1 || lz < 1 || lz >= CHUNK_SIZE - 1) continue;
            if (Math.abs(dx - 1.5) + Math.abs(dz) <= 2.9) {
              data[this.localIdx(lx, groundY, lz)] = (dx + dz) % 3 === 0 ? BlockId.MAGMA_BLOCK : BlockId.NETHERRACK;
              data[this.localIdx(lx, groundY + 1, lz)] = BlockId.AIR;
            }
          }
        }
        // Broken Obsidian + Crying Obsidian frame
        const frameCoords: Array<[number, number, BlockId]> = [
          [0, 1, BlockId.OBSIDIAN], [1, 1, BlockId.OBSIDIAN], [2, 1, BlockId.CRYING_OBSIDIAN], [3, 1, BlockId.OBSIDIAN],
          [0, 2, BlockId.OBSIDIAN], [0, 3, BlockId.CRYING_OBSIDIAN], [0, 4, BlockId.OBSIDIAN],
          [3, 2, BlockId.OBSIDIAN], [3, 3, BlockId.OBSIDIAN],
          [0, 5, BlockId.OBSIDIAN], [1, 5, BlockId.CRYING_OBSIDIAN],
        ];
        for (const [fx, fy, bid] of frameCoords) {
          data[this.localIdx(rx + fx, groundY + fy, rz)] = bid;
        }
        data[this.localIdx(rx + 2, groundY + 1, rz + 2)] = BlockId.CHEST;
      }
    }

    return data;
  }

  private tryStampMacroSettlement(
    data: Uint8Array,
    cx: number,
    cz: number,
    startX: number,
    startZ: number
  ): boolean {
    const baseRx = Math.floor(cx / SETTLEMENT_REGION_CHUNKS);
    const baseRz = Math.floor(cz / SETTLEMENT_REGION_CHUNKS);
    let hitAny = false;

    for (let drz = -1; drz <= 1; drz++) {
      for (let drx = -1; drx <= 1; drx++) {
        const s = this.getSettlementForRegion(baseRx + drx, baseRz + drz);
        if (!s) continue;
        const radius =
          s.type === 'modern_village' ? 34 :
          s.type === 'village' ? 32 :
          s.type === 'castle' ? 22 :
          14;
        if (
          startX + CHUNK_SIZE - 1 < s.centerX - radius ||
          startX > s.centerX + radius ||
          startZ + CHUNK_SIZE - 1 < s.centerZ - radius ||
          startZ > s.centerZ + radius
        ) {
          continue;
        }
        hitAny = true;
        this.stampSettlementSlice(data, startX, startZ, s.type, s.centerX, s.centerZ, s.baseY, s.biome);
      }
    }
    return hitAny;
  }

  private stampSettlementSlice(
    data: Uint8Array,
    startX: number,
    startZ: number,
    type: SettlementType,
    cx0: number,
    cz0: number,
    baseY: number,
    biome: number
  ): void {
    const setW = (wx: number, wy: number, wz: number, id: BlockId) => {
      const lx = wx - startX;
      const lz = wz - startZ;
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy < 1 || wy >= WORLD_Y) return;
      data[this.localIdx(lx, wy, lz)] = id;
    };
    const fillGroundTo = (wx: number, wz: number, topY: number, fillId: BlockId) => {
      const lx = wx - startX;
      const lz = wz - startZ;
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return;
      const minY = Math.max(2, topY - 8);
      for (let y = topY - 1; y >= minY; y--) {
        const cur = data[this.localIdx(lx, y, lz)] as BlockId;
        if (cur !== BlockId.AIR && cur !== BlockId.WATER && cur !== BlockId.BLUE_FLOWER && cur !== BlockId.YELLOW_FLOWER && cur !== BlockId.RED_POPPY && cur !== BlockId.WHITE_DAISY && cur !== BlockId.OAK_LEAVES && cur !== BlockId.BLUE_LEAVES && cur !== BlockId.CHERRY_LEAVES && cur !== BlockId.SPRUCE_LEAVES) {
          break;
        }
        data[this.localIdx(lx, y, lz)] = fillId;
      }
    };
    const clearAbove = (wx: number, wz: number, yFrom: number, yTo: number) => {
      for (let y = yFrom; y <= yTo; y++) setW(wx, y, wz, BlockId.AIR);
    };

    const pickMedievalBrick = (wx: number, wy: number, wz: number): BlockId => {
      const r = this.nTree.hash(wx * 17 + wy * 5, wz * 23 - wy * 3);
      if (r > 0.84) return BlockId.MOSSY_STONE_BRICKS;
      if (r > 0.72) return BlockId.CRACKED_STONE_BRICKS;
      return BlockId.STONE_BRICKS;
    };

    // Helper: stamp a crisp cottage/house relative to (hx, hz)
    const stampHouse = (
      hx: number,
      hz: number,
      w: number,
      d: number,
      h: number,
      logId: BlockId,
      plankId: BlockId,
      roofId: BlockId,
      doorSide: 'south' | 'north' | 'east' | 'west',
      hasBed: boolean,
      hasChest: boolean,
      hasBooks: boolean
    ) => {
      for (let dz = -1; dz <= d; dz++) {
        for (let dx = -1; dx <= w; dx++) {
          const wx = hx + dx;
          const wz = hz + dz;
          clearAbove(wx, wz, baseY + 1, baseY + h + 4);
        }
      }
      for (let dz = 0; dz < d; dz++) {
        for (let dx = 0; dx < w; dx++) {
          const wx = hx + dx;
          const wz = hz + dz;
          setW(wx, baseY, wz, BlockId.COBBLESTONE);
          fillGroundTo(wx, wz, baseY, BlockId.COBBLESTONE);
          const isCorner = (dx === 0 || dx === w - 1) && (dz === 0 || dz === d - 1);
          const isWall = dx === 0 || dx === w - 1 || dz === 0 || dz === d - 1;
          if (isWall) {
            for (let y = 1; y <= h; y++) {
              const isDoor =
                y <= 2 &&
                ((doorSide === 'south' && dz === d - 1 && dx === Math.floor(w / 2)) ||
                  (doorSide === 'north' && dz === 0 && dx === Math.floor(w / 2)) ||
                  (doorSide === 'east' && dx === w - 1 && dz === Math.floor(d / 2)) ||
                  (doorSide === 'west' && dx === 0 && dz === Math.floor(d / 2)));
              if (isDoor) {
                setW(wx, baseY + y, wz, BlockId.AIR);
                continue;
              }
              const isWin =
                y === 2 &&
                !isCorner &&
                ((dx === Math.floor(w / 2) && (dz === 0 || dz === d - 1)) ||
                  (dz === Math.floor(d / 2) && (dx === 0 || dx === w - 1)));
              if (isWin) setW(wx, baseY + y, wz, BlockId.GLASS);
              else setW(wx, baseY + y, wz, isCorner ? logId : y === 1 ? BlockId.COBBLESTONE : plankId);
            }
          }
        }
      }
      // Pitched timber roof
      for (let step = 0; step <= Math.ceil(w / 2); step++) {
        for (let dz = -1; dz <= d; dz++) {
          const lx = hx - 1 + step;
          const rx = hx + w - step;
          const ry = baseY + h + step;
          if (lx <= rx) {
            setW(lx, ry, hz + dz, roofId);
            setW(rx, ry, hz + dz, roofId);
            for (let mx = lx + 1; mx < rx; mx++) {
              setW(mx, ry, hz + dz, dz === 0 || dz === d - 1 ? plankId : BlockId.AIR);
            }
          }
        }
      }
      setW(hx + Math.floor(w / 2), baseY + h, hz + Math.floor(d / 2), BlockId.LANTERN);
      if (hasBed) setW(hx + 1, baseY + 1, hz + 1, BlockId.BED);
      if (hasChest) setW(hx + w - 2, baseY + 1, hz + 1, BlockId.CHEST);
      if (hasBooks) setW(hx + 1, baseY + 1, hz + d - 2, BlockId.BOOKSHELF);
      setW(hx + w - 2, baseY + 1, hz + d - 2, BlockId.CRAFTING_TABLE);
      setW(hx + 1, baseY + 1, hz + 2, BlockId.BARREL);
    };

    // Helper: stamp a sleek 2-story Modern Villa with panoramic glass, overhanging roof & optional outdoor pool
    const stampModernVilla = (
      hx: number,
      hz: number,
      w: number,
      d: number,
      stories: number,
      doorSide: 'south' | 'north' | 'east' | 'west',
      hasPool: boolean
    ) => {
      const floorH = 4;
      const totalH = stories * floorH;
      for (let dz = -2; dz <= d + (hasPool ? 5 : 2); dz++) {
        for (let dx = -2; dx <= w + 2; dx++) {
          clearAbove(hx + dx, hz + dz, baseY + 1, baseY + totalH + 4);
        }
      }
      for (let dz = 0; dz < d; dz++) {
        for (let dx = 0; dx < w; dx++) {
          const wx = hx + dx;
          const wz = hz + dz;
          setW(wx, baseY, wz, BlockId.SMOOTH_STONE);
          fillGroundTo(wx, wz, baseY, BlockId.STONE_BRICKS);
          const isEdge = dx === 0 || dx === w - 1 || dz === 0 || dz === d - 1;
          const isCorner = (dx === 0 || dx === w - 1) && (dz === 0 || dz === d - 1);

          for (let s = 0; s < stories; s++) {
            const fy = baseY + s * floorH;
            if (s > 0) {
              setW(wx, fy, wz, isEdge ? BlockId.BASALT : BlockId.OAK_PLANKS);
            }
            if (isEdge) {
              for (let y = 1; y < floorH; y++) {
                const isDoor =
                  s === 0 &&
                  y <= 2 &&
                  ((doorSide === 'south' && dz === d - 1 && (dx === Math.floor(w / 2) || dx === Math.floor(w / 2) - 1)) ||
                    (doorSide === 'north' && dz === 0 && (dx === Math.floor(w / 2) || dx === Math.floor(w / 2) - 1)) ||
                    (doorSide === 'east' && dx === w - 1 && (dz === Math.floor(d / 2) || dz === Math.floor(d / 2) - 1)) ||
                    (doorSide === 'west' && dx === 0 && (dz === Math.floor(d / 2) || dz === Math.floor(d / 2) - 1)));
                if (isDoor) {
                  setW(wx, fy + y, wz, BlockId.AIR);
                } else if (isCorner) {
                  setW(wx, fy + y, wz, BlockId.BASALT);
                } else if (y === 2 || (y === 1 && !((dx === 1 || dx === w - 2) && (dz === 1 || dz === d - 2)))) {
                  const isWindowBand =
                    ((dz === 0 || dz === d - 1) && dx >= 2 && dx <= w - 3) ||
                    ((dx === 0 || dx === w - 1) && dz >= 2 && dz <= d - 3);
                  setW(wx, fy + y, wz, isWindowBand ? BlockId.GLASS : BlockId.QUARTZ_BLOCK);
                } else {
                  setW(wx, fy + y, wz, BlockId.QUARTZ_BLOCK);
                }
              }
            }
          }
          // Recessed glowing ceiling lights on each story
          if (!isEdge && dx % 4 === 2 && dz % 4 === 2) {
            setW(wx, baseY + floorH - 1, wz, BlockId.SEA_LANTERN);
            if (stories > 1) setW(wx, baseY + totalH, wz, BlockId.SEA_LANTERN);
          }
        }
      }
      // Cantilevered flat overhanging roof + dark basalt trim fascia
      for (let dz = -1; dz <= d; dz++) {
        for (let dx = -1; dx <= w; dx++) {
          const isRim = dx === -1 || dx === w || dz === -1 || dz === d;
          setW(hx + dx, baseY + totalH, hz + dz, isRim ? BlockId.BASALT : BlockId.QUARTZ_BLOCK);
        }
      }
      // Interior furnishing
      setW(hx + 2, baseY + 1, hz + 2, BlockId.BED);
      setW(hx + 3, baseY + 1, hz + 2, BlockId.BED);
      setW(hx + w - 3, baseY + 1, hz + 2, BlockId.CHEST);
      setW(hx + w - 4, baseY + 1, hz + 2, BlockId.BARREL);
      setW(hx + w - 3, baseY + 1, hz + d - 3, BlockId.CRAFTING_TABLE);
      for (let bx = 2; bx <= 5; bx++) {
        setW(hx + bx, baseY + 1, hz + d - 2, BlockId.BOOKSHELF);
      }
      if (stories > 1) {
        // Interior stairway opening + steps up to 2nd floor
        for (let i = 0; i < floorH; i++) {
          setW(hx + w - 2, baseY + 1 + i, hz + 3 + i, BlockId.QUARTZ_BLOCK);
          setW(hx + w - 2, baseY + floorH, hz + 3 + i, BlockId.AIR);
        }
        setW(hx + 2, baseY + floorH + 1, hz + 2, BlockId.BED);
        setW(hx + w - 3, baseY + floorH + 1, hz + d - 3, BlockId.BOOKSHELF);
        setW(hx + w - 4, baseY + floorH + 1, hz + d - 3, BlockId.CHEST);
      }
      // Optional luxury outdoor swimming pool
      if (hasPool) {
        const py0 = hz + d + 1;
        for (let dz = 0; dz <= 4; dz++) {
          for (let dx = 1; dx < w - 1; dx++) {
            const wx = hx + dx;
            const wz = py0 + dz;
            const rim = dz === 0 || dz === 4 || dx === 1 || dx === w - 2;
            fillGroundTo(wx, wz, baseY, BlockId.STONE_BRICKS);
            if (rim) {
              setW(wx, baseY, wz, BlockId.QUARTZ_BLOCK);
            } else {
              setW(wx, baseY - 1, wz, (dx + dz) % 3 === 0 ? BlockId.SEA_LANTERN : BlockId.PRISMARINE);
              setW(wx, baseY, wz, BlockId.WATER);
            }
          }
        }
      }
    };

    if (type === 'modern_village') {
      // Clear full overhead sky volume across the modern village footprint so terrain never buries villas/roads
      for (let wz = cz0 - 30; wz <= cz0 + 30; wz++) {
        for (let wx = cx0 - 30; wx <= cx0 + 30; wx++) {
          if (wx < startX || wx >= startX + CHUNK_SIZE || wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
          clearAbove(wx, wz, baseY + 1, Math.min(WORLD_Y - 1, baseY + 24));
        }
      }
      // Wide sleek modern boulevards + glowing Sea Lantern streetlamps
      for (let d = -30; d <= 30; d++) {
        for (let t = -2; t <= 2; t++) {
          const roadBlock = Math.abs(t) === 2 ? BlockId.SMOOTH_STONE : t === 0 && (d & 3) === 0 ? BlockId.QUARTZ_BLOCK : BlockId.BASALT;
          setW(cx0 + d, baseY, cz0 + t, roadBlock);
          fillGroundTo(cx0 + d, cz0 + t, baseY, BlockId.STONE_BRICKS);
          clearAbove(cx0 + d, cz0 + t, baseY + 1, baseY + 14);
          setW(cx0 + t, baseY, cz0 + d, roadBlock);
          fillGroundTo(cx0 + t, cz0 + d, baseY, BlockId.STONE_BRICKS);
          clearAbove(cx0 + t, cz0 + d, baseY + 1, baseY + 14);
        }
      }
      // Architectural streetlamps
      const lamps: Array<[number, number]> = [[-10, -3], [10, -3], [-3, 10], [3, -10], [20, 3], [-20, -3], [3, 22], [-3, -22]];
      for (const [lx, lz] of lamps) {
        setW(cx0 + lx, baseY + 1, cz0 + lz, BlockId.BASALT);
        setW(cx0 + lx, baseY + 2, cz0 + lz, BlockId.IRON_BARS);
        setW(cx0 + lx, baseY + 3, cz0 + lz, BlockId.IRON_BARS);
        setW(cx0 + lx, baseY + 4, cz0 + lz, BlockId.SEA_LANTERN);
      }
      // Central Quartz & Prismarine Fountain Plaza
      for (let dz = -4; dz <= 4; dz++) {
        for (let dx = -4; dx <= 4; dx++) {
          fillGroundTo(cx0 + dx, cz0 + dz, baseY, BlockId.STONE_BRICKS);
          clearAbove(cx0 + dx, cz0 + dz, baseY + 1, baseY + 8);
          const rim = Math.abs(dx) === 4 || Math.abs(dz) === 4;
          const inner = Math.abs(dx) <= 2 && Math.abs(dz) <= 2;
          if (dx === 0 && dz === 0) {
            setW(cx0, baseY, cz0, BlockId.SEA_LANTERN);
            setW(cx0, baseY + 1, cz0, BlockId.QUARTZ_BLOCK);
            setW(cx0, baseY + 2, cz0, BlockId.SEA_LANTERN);
            setW(cx0, baseY + 3, cz0, BlockId.WATER);
          } else if (inner) {
            setW(cx0 + dx, baseY - 1, cz0 + dz, BlockId.PRISMARINE);
            setW(cx0 + dx, baseY, cz0 + dz, BlockId.WATER);
          } else {
            setW(cx0 + dx, baseY, cz0 + dz, rim ? BlockId.SMOOTH_STONE : BlockId.QUARTZ_BLOCK);
          }
        }
      }
      // 3 HUGE sleek 2-story Modern Villas with panoramic glass & pools!
      stampModernVilla(cx0 - 22, cz0 - 18, 16, 11, 2, 'south', true);
      stampModernVilla(cx0 + 6, cz0 - 19, 18, 12, 2, 'south', true);
      stampModernVilla(cx0 - 21, cz0 + 6, 15, 11, 2, 'north', false);
      stampModernVilla(cx0 + 6, cz0 + 6, 16, 10, 2, 'north', true);
      return;
    }

    if (type === 'village') {
      const logId =
        COLD_BIOME_SET.has(biome) || TAIGA_BIOME_SET.has(biome) ? BlockId.SPRUCE_LOG :
        SAKURA_BIOME_SET.has(biome) || biome === 11 ? BlockId.CHERRY_LOG :
        DESERT_BIOME_SET.has(biome) ? BlockId.SANDSTONE :
        SWAMP_BIOME_SET.has(biome) || JUNGLE_BIOME_SET.has(biome) ? BlockId.DARK_OAK_LOG :
        BlockId.OAK_LOG;
      const plankId =
        COLD_BIOME_SET.has(biome) || TAIGA_BIOME_SET.has(biome) ? BlockId.SPRUCE_PLANKS :
        SAKURA_BIOME_SET.has(biome) || biome === 11 ? BlockId.CHERRY_PLANKS :
        DESERT_BIOME_SET.has(biome) ? BlockId.CHISELED_SANDSTONE :
        SWAMP_BIOME_SET.has(biome) || JUNGLE_BIOME_SET.has(biome) ? BlockId.DARK_OAK_PLANKS :
        BlockId.OAK_PLANKS;
      const roofId =
        COLD_BIOME_SET.has(biome) || TAIGA_BIOME_SET.has(biome) ? BlockId.SPRUCE_PLANKS :
        biome === 11 ? BlockId.DARK_OAK_PLANKS :
        SAKURA_BIOME_SET.has(biome) ? BlockId.CHERRY_PLANKS :
        DESERT_BIOME_SET.has(biome) ? BlockId.SANDSTONE :
        BlockId.SPRUCE_PLANKS;

      // Longer wider crossroads + lantern lamp posts
      for (let d = -26; d <= 26; d++) {
        for (let t = -2; t <= 2; t++) {
          const pathBlock = Math.abs(t) === 2 ? BlockId.COBBLESTONE : (d & 3) === 0 ? BlockId.GRAVEL : BlockId.DIRT_PATH;
          setW(cx0 + d, baseY, cz0 + t, pathBlock);
          fillGroundTo(cx0 + d, cz0 + t, baseY, BlockId.DIRT);
          clearAbove(cx0 + d, cz0 + t, baseY + 1, baseY + 7);
          setW(cx0 + t, baseY, cz0 + d, pathBlock);
          fillGroundTo(cx0 + t, cz0 + d, baseY, BlockId.DIRT);
          clearAbove(cx0 + t, cz0 + d, baseY + 1, baseY + 7);
        }
      }
      const lampPos: Array<[number, number]> = [[-8, -3], [8, -3], [-3, 8], [3, -8], [18, 3], [-18, -3], [3, 18], [-3, -18]];
      for (const [lx, lz] of lampPos) {
        setW(cx0 + lx, baseY + 1, cz0 + lz, BlockId.COBBLESTONE);
        setW(cx0 + lx, baseY + 2, cz0 + lz, logId);
        setW(cx0 + lx, baseY + 3, cz0 + lz, logId);
        setW(cx0 + lx, baseY + 4, cz0 + lz, BlockId.LANTERN);
      }

      // Grand central village well + bell pavilion
      for (let dz = -3; dz <= 3; dz++) {
        for (let dx = -3; dx <= 3; dx++) {
          setW(cx0 + dx, baseY, cz0 + dz, BlockId.COBBLESTONE);
          fillGroundTo(cx0 + dx, cz0 + dz, baseY, BlockId.COBBLESTONE);
          clearAbove(cx0 + dx, cz0 + dz, baseY + 1, baseY + 7);
          const isRim = Math.abs(dx) === 3 || Math.abs(dz) === 3;
          if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) {
            setW(cx0 + dx, baseY, cz0 + dz, BlockId.WATER);
          } else if (Math.abs(dx) === 3 && Math.abs(dz) === 3) {
            setW(cx0 + dx, baseY + 1, cz0 + dz, BlockId.COBBLESTONE);
            setW(cx0 + dx, baseY + 2, cz0 + dz, logId);
            setW(cx0 + dx, baseY + 3, cz0 + dz, logId);
            setW(cx0 + dx, baseY + 4, cz0 + dz, logId);
          } else if (isRim) {
            setW(cx0 + dx, baseY + 1, cz0 + dz, BlockId.MOSSY_COBBLESTONE);
          }
          setW(cx0 + dx, baseY + 5, cz0 + dz, roofId);
        }
      }
      setW(cx0, baseY + 4, cz0, BlockId.BELL);

      // 4 MUCH BIGGER, LONGER, better-looking village houses!
      stampHouse(cx0 - 18, cz0 - 14, 13, 9, 4, logId, plankId, roofId, 'south', true, true, true);
      stampHouse(cx0 + 5, cz0 - 15, 14, 10, 5, logId, plankId, roofId, 'south', true, true, true);
      stampHouse(cx0 - 17, cz0 + 5, 12, 9, 4, logId, plankId, roofId, 'north', true, true, true);

      // Expanded Blacksmith Forge & Workshop (SE corner)
      for (let dz = 5; dz <= 14; dz++) {
        for (let dx = 5; dx <= 16; dx++) {
          const wx = cx0 + dx;
          const wz = cz0 + dz;
          clearAbove(wx, wz, baseY + 1, baseY + 9);
          setW(wx, baseY, wz, BlockId.COBBLESTONE);
          fillGroundTo(wx, wz, baseY, BlockId.COBBLESTONE);
          const isBack = dx === 16 || dz === 14;
          if (isBack) {
            for (let y = 1; y <= 4; y++) setW(wx, baseY + y, wz, pickMedievalBrick(wx, y, wz));
          }
          setW(wx, baseY + 5, wz, BlockId.STONE_BRICKS);
        }
      }
      setW(cx0 + 5, baseY + 1, cz0 + 5, BlockId.COBBLESTONE);
      setW(cx0 + 5, baseY + 2, cz0 + 5, logId);
      setW(cx0 + 5, baseY + 3, cz0 + 5, logId);
      setW(cx0 + 5, baseY + 4, cz0 + 5, logId);
      setW(cx0 + 13, baseY + 1, cz0 + 11, BlockId.GLOWSTONE);
      setW(cx0 + 13, baseY + 2, cz0 + 11, BlockId.IRON_BARS);
      setW(cx0 + 8, baseY + 1, cz0 + 13, BlockId.CHEST);
      setW(cx0 + 7, baseY + 1, cz0 + 13, BlockId.BARREL);
      setW(cx0 + 14, baseY + 6, cz0 + 12, BlockId.COBBLESTONE);
      setW(cx0 + 14, baseY + 7, cz0 + 12, BlockId.COBBLESTONE);
      setW(cx0 + 6, baseY + 1, cz0 + 6, BlockId.LANTERN);

      // Large Irrigated Village Farm Plot (SW outside road)
      for (let dz = 16; dz <= 24; dz++) {
        for (let dx = -16; dx <= -4; dx++) {
          const wx = cx0 + dx;
          const wz = cz0 + dz;
          fillGroundTo(wx, wz, baseY, BlockId.DIRT);
          clearAbove(wx, wz, baseY + 1, baseY + 4);
          const border = dx === -16 || dx === -4 || dz === 16 || dz === 24;
          if (border) {
            setW(wx, baseY, wz, logId);
          } else if (dx === -10 || dx === -9) {
            setW(wx, baseY, wz, BlockId.WATER);
          } else {
            setW(wx, baseY, wz, BlockId.FARMLAND);
            setW(wx, baseY + 1, wz, BlockId.WHEAT_CROP);
          }
        }
      }
      setW(cx0 - 18, baseY + 1, cz0 + 18, BlockId.HAY_BALE);
      setW(cx0 - 18, baseY + 1, cz0 + 19, BlockId.HAY_BALE);
      setW(cx0 - 18, baseY + 2, cz0 + 18, BlockId.HAY_BALE);
      setW(cx0 - 2, baseY + 1, cz0 + 18, BlockId.PUMPKIN);
      setW(cx0 - 2, baseY + 1, cz0 + 21, BlockId.MELON);
      return;
    }

    if (type === 'castle') {
      const r = 14;
      // Clear courtyard & level cobble plaza
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const wx = cx0 + dx;
          const wz = cz0 + dz;
          clearAbove(wx, wz, baseY + 1, baseY + 14);
          const floorBlk = (Math.abs(dx) + Math.abs(dz)) % 5 === 0 ? BlockId.MOSSY_COBBLESTONE : BlockId.COBBLESTONE;
          setW(wx, baseY, wz, floorBlk);
          fillGroundTo(wx, wz, baseY, BlockId.DEEPSLATE);
        }
      }
      // Outer Curtain Walls with Battlements
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const onWall = Math.abs(dx) === r || Math.abs(dz) === r;
          const onWalk = Math.abs(dx) === r - 1 || Math.abs(dz) === r - 1;
          if (!onWall && !onWalk) continue;
          const wx = cx0 + dx;
          const wz = cz0 + dz;
          const isGate = dz === r && Math.abs(dx) <= 2;
          for (let y = 1; y <= 5; y++) {
            if (isGate && y <= 3) {
              setW(wx, baseY + y, wz, y === 3 && onWall ? BlockId.IRON_BARS : BlockId.AIR);
            } else {
              setW(wx, baseY + y, wz, pickMedievalBrick(wx, y, wz));
            }
          }
          if (onWall && (dx + dz) % 2 === 0 && !isGate) {
            setW(wx, baseY + 6, wz, BlockId.STONE_BRICKS);
          }
        }
      }
      // 4 Corner Watchtowers
      const towers: Array<[number, number]> = [[-r, -r], [r, -r], [-r, r], [r, r]];
      for (const [tx, tz] of towers) {
        for (let dz = -2; dz <= 2; dz++) {
          for (let dx = -2; dx <= 2; dx++) {
            const wx = cx0 + tx + dx;
            const wz = cz0 + tz + dz;
            const isEdge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
            fillGroundTo(wx, wz, baseY, BlockId.STONE_BRICKS);
            for (let y = 1; y <= 8; y++) {
              if (isEdge) {
                if ((y === 4 || y === 6) && (dx === 0 || dz === 0)) setW(wx, baseY + y, wz, BlockId.IRON_BARS);
                else setW(wx, baseY + y, wz, pickMedievalBrick(wx, y, wz));
              } else {
                setW(wx, baseY + y, wz, BlockId.AIR);
              }
            }
            setW(wx, baseY + 8, wz, BlockId.DARK_OAK_PLANKS);
            if (isEdge && (Math.abs(dx) === 2 && Math.abs(dz) === 2 || (dx + dz) % 2 === 0)) {
              setW(wx, baseY + 9, wz, BlockId.STONE_BRICKS);
            }
          }
        }
        setW(cx0 + tx, baseY + 9, cz0 + tz, BlockId.LANTERN);
      }
      // Gatehouse lanterns
      setW(cx0 - 3, baseY + 3, cz0 + r + 1, BlockId.LANTERN);
      setW(cx0 + 3, baseY + 3, cz0 + r + 1, BlockId.LANTERN);
      // Central Medieval Keep (11x11)
      for (let dz = -5; dz <= 5; dz++) {
        for (let dx = -5; dx <= 5; dx++) {
          const wx = cx0 + dx;
          const wz = cz0 + dz;
          const isWall = Math.abs(dx) === 5 || Math.abs(dz) === 5;
          const isDoor = dz === 5 && Math.abs(dx) <= 1;
          setW(wx, baseY, wz, BlockId.DARK_OAK_PLANKS);
          for (let y = 1; y <= 9; y++) {
            if (isWall) {
              if (isDoor && y <= 3) setW(wx, baseY + y, wz, BlockId.AIR);
              else if ((y === 3 || y === 7) && (dx === 0 || dz === 0) && !(dz === 5 && y === 3)) {
                setW(wx, baseY + y, wz, BlockId.GLASS);
              } else {
                setW(wx, baseY + y, wz, pickMedievalBrick(wx, y, wz));
              }
            } else if (y === 5) {
              setW(wx, baseY + y, wz, BlockId.SPRUCE_PLANKS);
            } else {
              setW(wx, baseY + y, wz, BlockId.AIR);
            }
          }
          setW(wx, baseY + 9, wz, BlockId.DARK_OAK_PLANKS);
          if (isWall && (dx + dz) % 2 === 0) setW(wx, baseY + 10, wz, BlockId.STONE_BRICKS);
        }
      }
      // Keep interior treasure, library & lighting
      for (let dx = -3; dx <= 3; dx++) {
        setW(cx0 + dx, baseY + 1, cz0 - 4, BlockId.BOOKSHELF);
        setW(cx0 + dx, baseY + 2, cz0 - 4, BlockId.BOOKSHELF);
      }
      setW(cx0, baseY + 1, cz0 - 3, BlockId.GOLD_BLOCK);
      setW(cx0 - 1, baseY + 1, cz0 - 3, BlockId.IRON_BLOCK);
      setW(cx0 + 1, baseY + 1, cz0 - 3, BlockId.CHEST);
      setW(cx0 - 3, baseY + 1, cz0, BlockId.CRAFTING_TABLE);
      setW(cx0 + 3, baseY + 1, cz0, BlockId.BARREL);
      setW(cx0 + 3, baseY + 1, cz0 + 1, BlockId.BARREL);
      setW(cx0 - 3, baseY + 1, cz0 + 3, BlockId.BED);
      setW(cx0, baseY + 4, cz0, BlockId.LANTERN);
      setW(cx0, baseY + 8, cz0, BlockId.LANTERN);
      setW(cx0 - 6, baseY + 1, cz0 + 9, BlockId.HAY_BALE);
      setW(cx0 - 7, baseY + 1, cz0 + 9, BlockId.HAY_BALE);
      setW(cx0 + 6, baseY + 1, cz0 + 9, BlockId.BELL);
      return;
    }

    if (type === 'windmill') {
      // Medieval Windmill & Wheat Farm
      for (let dz = -9; dz <= 9; dz++) {
        for (let dx = -9; dx <= 9; dx++) {
          const wx = cx0 + dx;
          const wz = cz0 + dz;
          const dist = Math.hypot(dx, dz);
          if (dist > 3.6 && dist < 8.5) {
            fillGroundTo(wx, wz, baseY, BlockId.DIRT);
            clearAbove(wx, wz, baseY + 1, baseY + 3);
            setW(wx, baseY, wz, dx === 0 && dz > 0 ? BlockId.DIRT_PATH : BlockId.FARMLAND);
            if (!(dx === 0 && dz > 0)) setW(wx, baseY + 1, wz, BlockId.WHEAT_CROP);
          }
        }
      }
      for (let y = 0; y <= 11; y++) {
        const rad = y < 4 ? 3 : 2;
        for (let dz = -rad; dz <= rad; dz++) {
          for (let dx = -rad; dx <= rad; dx++) {
            const wx = cx0 + dx;
            const wz = cz0 + dz;
            if (y === 0) {
              setW(wx, baseY, wz, BlockId.COBBLESTONE);
              fillGroundTo(wx, wz, baseY, BlockId.COBBLESTONE);
            } else {
              const isEdge = Math.abs(dx) === rad || Math.abs(dz) === rad;
              const isDoor = dz === rad && dx === 0 && y <= 2;
              if (isEdge && !isDoor) {
                setW(wx, baseY + y, wz, y < 4 ? pickMedievalBrick(wx, y, wz) : BlockId.SPRUCE_PLANKS);
              } else {
                setW(wx, baseY + y, wz, BlockId.AIR);
              }
            }
          }
        }
      }
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) setW(cx0 + dx, baseY + 12, cz0 + dz, BlockId.DARK_OAK_PLANKS);
      }
      setW(cx0, baseY + 13, cz0, BlockId.LANTERN);
      for (let s = -6; s <= 6; s++) {
        setW(cx0 + s, baseY + 9, cz0 + 3, s === 0 ? BlockId.DARK_OAK_LOG : BlockId.SPRUCE_PLANKS);
        if (s !== 0) setW(cx0 + s, baseY + 10, cz0 + 3, BlockId.WHITE_WOOL);
        setW(cx0, baseY + 9 + s, cz0 + 3, s === 0 ? BlockId.DARK_OAK_LOG : BlockId.SPRUCE_PLANKS);
        if (s !== 0) setW(cx0 + 1, baseY + 9 + s, cz0 + 3, BlockId.WHITE_WOOL);
      }
      setW(cx0 - 1, baseY + 1, cz0 - 1, BlockId.CHEST);
      setW(cx0 + 1, baseY + 1, cz0 - 1, BlockId.BARREL);
      setW(cx0 + 2, baseY + 1, cz0 + 4, BlockId.HAY_BALE);
      setW(cx0 - 2, baseY + 1, cz0 + 4, BlockId.JACK_O_LANTERN);
      return;
    }

    if (type === 'pyramid') {
      // Desert Pyramid / Sandstone Temple with Twin Towers & Treasure Chamber
      const baseR = 9;
      for (let dz = -baseR; dz <= baseR; dz++) {
        for (let dx = -baseR; dx <= baseR; dx++) {
          fillGroundTo(cx0 + dx, cz0 + dz, baseY, BlockId.SANDSTONE);
          clearAbove(cx0 + dx, cz0 + dz, baseY + 1, baseY + 14);
        }
      }
      for (let layer = 0; layer <= 8; layer++) {
        const r = baseR - layer;
        for (let dz = -r; dz <= r; dz++) {
          for (let dx = -r; dx <= r; dx++) {
            const isEdge = Math.abs(dx) === r || Math.abs(dz) === r;
            if (!isEdge && layer < 8) {
              setW(cx0 + dx, baseY + layer, cz0 + dz, layer === 0 ? BlockId.SANDSTONE : BlockId.AIR);
            } else {
              const band = layer % 3 === 1 && Math.abs(dx) % 2 === 0 && Math.abs(dz) % 2 === 0;
              setW(
                cx0 + dx,
                baseY + layer,
                cz0 + dz,
                band ? BlockId.TERRACOTTA : layer === 8 ? BlockId.CHISELED_SANDSTONE : BlockId.SANDSTONE
              );
            }
          }
        }
      }
      // Entrance arch on South side
      for (let y = 1; y <= 3; y++) {
        for (let dx = -1; dx <= 1; dx++) {
          setW(cx0 + dx, baseY + y, cz0 + baseR, BlockId.AIR);
          setW(cx0 + dx, baseY + y, cz0 + baseR - 1, BlockId.AIR);
          setW(cx0 + dx, baseY + y, cz0 + baseR - 2, BlockId.AIR);
        }
      }
      // Twin Front Obelisk Towers
      for (const side of [-1, 1]) {
        const tx = cx0 + side * 7;
        const tz = cz0 + 7;
        for (let y = 1; y <= 9; y++) {
          for (let dz = -1; dz <= 1; dz++) {
            for (let dx = -1; dx <= 1; dx++) {
              const isCol = Math.abs(dx) === 1 || Math.abs(dz) === 1;
              if (y === 9) setW(tx + dx, baseY + y, tz + dz, BlockId.CHISELED_SANDSTONE);
              else if (isCol) setW(tx + dx, baseY + y, tz + dz, y === 5 ? BlockId.TERRACOTTA : BlockId.SANDSTONE);
              else setW(tx + dx, baseY + y, tz + dz, BlockId.AIR);
            }
          }
        }
        setW(tx, baseY + 10, tz, BlockId.LANTERN);
      }
      // Treasure shrine inside
      setW(cx0, baseY + 1, cz0, BlockId.GOLD_BLOCK);
      setW(cx0 - 2, baseY + 1, cz0 - 2, BlockId.CHEST);
      setW(cx0 + 2, baseY + 1, cz0 - 2, BlockId.CHEST);
      setW(cx0, baseY + 2, cz0, BlockId.LANTERN);
      return;
    }

    if (type === 'tower') {
      // Pillager-style Stone & Dark Oak Watchtower Outpost
      for (let dz = -6; dz <= 6; dz++) {
        for (let dx = -6; dx <= 6; dx++) {
          fillGroundTo(cx0 + dx, cz0 + dz, baseY, BlockId.COBBLESTONE);
          clearAbove(cx0 + dx, cz0 + dz, baseY + 1, baseY + 18);
          if (Math.hypot(dx, dz) < 5.5) setW(cx0 + dx, baseY, cz0 + dz, BlockId.COBBLESTONE);
        }
      }
      for (let y = 1; y <= 13; y++) {
        const rad = y < 10 ? 3 : 4;
        for (let dz = -rad; dz <= rad; dz++) {
          for (let dx = -rad; dx <= rad; dx++) {
            const isWall = Math.abs(dx) === rad || Math.abs(dz) === rad;
            const isCorner = Math.abs(dx) === rad && Math.abs(dz) === rad;
            const isDoor = dz === rad && dx === 0 && y <= 2;
            const isFloor = y === 5 || y === 10;
            if (isFloor && !isWall) {
              setW(cx0 + dx, baseY + y, cz0 + dz, BlockId.DARK_OAK_PLANKS);
            } else if (isWall && !isDoor) {
              if (y === 13) {
                setW(cx0 + dx, baseY + y, cz0 + dz, (dx + dz) % 2 === 0 ? BlockId.STONE_BRICKS : BlockId.AIR);
              } else if ((y === 7 || y === 11) && (dx === 0 || dz === 0)) {
                setW(cx0 + dx, baseY + y, cz0 + dz, BlockId.IRON_BARS);
              } else if (isCorner && y < 10) {
                setW(cx0 + dx, baseY + y, cz0 + dz, BlockId.DARK_OAK_LOG);
              } else {
                setW(cx0 + dx, baseY + y, cz0 + dz, y < 5 ? pickMedievalBrick(cx0 + dx, y, cz0 + dz) : BlockId.SPRUCE_PLANKS);
              }
            } else {
              setW(cx0 + dx, baseY + y, cz0 + dz, BlockId.AIR);
            }
          }
        }
      }
      // Roof overhang & lookout lantern
      for (let dz = -4; dz <= 4; dz++) {
        for (let dx = -4; dx <= 4; dx++) {
          if (Math.abs(dx) === 4 || Math.abs(dz) === 4) {
            setW(cx0 + dx, baseY + 14, cz0 + dz, BlockId.DARK_OAK_PLANKS);
          }
        }
      }
      setW(cx0, baseY + 11, cz0, BlockId.CHEST);
      setW(cx0 - 1, baseY + 1, cz0 - 1, BlockId.BARREL);
      setW(cx0 + 1, baseY + 1, cz0 - 1, BlockId.CRAFTING_TABLE);
      setW(cx0, baseY + 14, cz0, BlockId.LANTERN);
      setW(cx0 - 4, baseY + 14, cz0 + 4, BlockId.TORCH);
      setW(cx0 + 4, baseY + 14, cz0 + 4, BlockId.TORCH);
      setW(cx0 - 4, baseY + 14, cz0 - 4, BlockId.TORCH);
      setW(cx0 + 4, baseY + 14, cz0 - 4, BlockId.TORCH);
      return;
    }

    if (type === 'tavern') {
      // Cozy Medieval Timber Tavern with Courtyard & Glowing Lantern Porch
      for (let dz = -7; dz <= 8; dz++) {
        for (let dx = -8; dx <= 8; dx++) {
          fillGroundTo(cx0 + dx, cz0 + dz, baseY, BlockId.DIRT);
          clearAbove(cx0 + dx, cz0 + dz, baseY + 1, baseY + 13);
          setW(cx0 + dx, baseY, cz0 + dz, dz > 4 ? BlockId.COBBLESTONE : BlockId.OAK_PLANKS);
        }
      }
      for (let dz = -5; dz <= 4; dz++) {
        for (let dx = -6; dx <= 6; dx++) {
          const isWall = Math.abs(dx) === 6 || dz === -5 || dz === 4;
          const isCorner = Math.abs(dx) === 6 && (dz === -5 || dz === 4);
          const isDoor = dz === 4 && Math.abs(dx) <= 1;
          for (let y = 1; y <= 6; y++) {
            if (isWall && !(isDoor && y <= 2)) {
              if (isCorner) setW(cx0 + dx, baseY + y, cz0 + dz, BlockId.DARK_OAK_LOG);
              else if (y === 1) setW(cx0 + dx, baseY + y, cz0 + dz, pickMedievalBrick(cx0 + dx, y, cz0 + dz));
              else if ((y === 3 || y === 4) && (dx === -3 || dx === 3 || dz === -1 || dz === 0)) {
                setW(cx0 + dx, baseY + y, cz0 + dz, BlockId.GLASS);
              } else {
                setW(cx0 + dx, baseY + y, cz0 + dz, y === 5 ? BlockId.DARK_OAK_PLANKS : BlockId.SPRUCE_PLANKS);
              }
            } else {
              setW(cx0 + dx, baseY + y, cz0 + dz, BlockId.AIR);
            }
          }
        }
      }
      // Pitched gable roof
      for (let r = 0; r <= 5; r++) {
        for (let dx = -7; dx <= 7; dx++) {
          setW(cx0 + dx, baseY + 6 + r, cz0 - 5 + r, BlockId.DARK_OAK_PLANKS);
          setW(cx0 + dx, baseY + 6 + r, cz0 + 4 - r, BlockId.DARK_OAK_PLANKS);
        }
      }
      // Warm interior bar, barrels, beds, lanterns & porch hay
      for (let dx = -4; dx <= 4; dx++) setW(cx0 + dx, baseY + 1, cz0 - 2, BlockId.OAK_PLANKS);
      setW(cx0 - 4, baseY + 1, cz0 - 4, BlockId.BARREL);
      setW(cx0 - 3, baseY + 1, cz0 - 4, BlockId.BARREL);
      setW(cx0 + 4, baseY + 1, cz0 - 4, BlockId.CRAFTING_TABLE);
      setW(cx0 + 4, baseY + 1, cz0 + 2, BlockId.BED);
      setW(cx0 - 4, baseY + 1, cz0 + 2, BlockId.CHEST);
      setW(cx0, baseY + 4, cz0, BlockId.LANTERN);
      setW(cx0 - 2, baseY + 2, cz0 + 5, BlockId.LANTERN);
      setW(cx0 + 2, baseY + 2, cz0 + 5, BlockId.LANTERN);
      setW(cx0 - 5, baseY + 1, cz0 + 6, BlockId.HAY_BALE);
      setW(cx0 + 5, baseY + 1, cz0 + 6, BlockId.BELL);
      return;
    }

    // Ancient Mossy Stone Shrine with Amethyst/Emerald Altar
    for (let dz = -5; dz <= 5; dz++) {
      for (let dx = -5; dx <= 5; dx++) {
        fillGroundTo(cx0 + dx, cz0 + dz, baseY, BlockId.MOSSY_COBBLESTONE);
        clearAbove(cx0 + dx, cz0 + dz, baseY + 1, baseY + 10);
        const dist = Math.hypot(dx, dz);
        if (dist <= 4.6) {
          setW(cx0 + dx, baseY, cz0 + dz, dist < 2.2 ? BlockId.MOSSY_STONE_BRICKS : BlockId.MOSSY_COBBLESTONE);
        }
      }
    }
    const pillars: Array<[number, number]> = [[-3, -3], [3, -3], [-3, 3], [3, 3]];
    for (const [px, pz] of pillars) {
      for (let y = 1; y <= 5; y++) {
        setW(cx0 + px, baseY + y, cz0 + pz, y === 5 ? BlockId.MOSSY_STONE_BRICKS : BlockId.STONE_BRICKS);
      }
      setW(cx0 + px, baseY + 6, cz0 + pz, BlockId.LANTERN);
    }
    for (let d = -3; d <= 3; d++) {
      setW(cx0 + d, baseY + 5, cz0 - 3, BlockId.STONE_BRICKS);
      setW(cx0 + d, baseY + 5, cz0 + 3, BlockId.STONE_BRICKS);
      setW(cx0 - 3, baseY + 5, cz0 + d, BlockId.STONE_BRICKS);
      setW(cx0 + 3, baseY + 5, cz0 + d, BlockId.STONE_BRICKS);
    }
    setW(cx0, baseY + 1, cz0, BlockId.EMERALD_BLOCK);
    setW(cx0, baseY + 2, cz0, BlockId.AMETHYST_BLOCK);
    setW(cx0, baseY + 3, cz0, BlockId.LANTERN);
    setW(cx0 - 1, baseY + 1, cz0 - 1, BlockId.CHEST);
  }

  private tryStampChunkStructure(
    data: Uint8Array,
    cx: number,
    cz: number,
    startX: number,
    startZ: number
  ): void {
    if (cx === 0 && cz === 0) return;

    // Guarantee NO structure ever overlaps a macro village / modern village / castle
    const baseRx = Math.floor(cx / SETTLEMENT_REGION_CHUNKS);
    const baseRz = Math.floor(cz / SETTLEMENT_REGION_CHUNKS);
    for (let drz = -1; drz <= 1; drz++) {
      for (let drx = -1; drx <= 1; drx++) {
        const s = this.getSettlementForRegion(baseRx + drx, baseRz + drz);
        if (!s) continue;
        const sRadius =
          s.type === 'modern_village' ? 34 :
          s.type === 'village' ? 32 :
          s.type === 'castle' ? 22 :
          14;
        const buffer = sRadius + 18;
        if (
          startX + CHUNK_SIZE - 1 >= s.centerX - buffer &&
          startX <= s.centerX + buffer &&
          startZ + CHUNK_SIZE - 1 >= s.centerZ - buffer &&
          startZ <= s.centerZ + buffer
        ) {
          return;
        }
      }
    }

    const nearStarterLandmark = cx === 1 && cz === 0;
    // Non-overlapping 3x3 chunk macro-cell grid: at most ONE structure can ever spawn per 48x48 block cell
    if (!nearStarterLandmark) {
      const cellX = Math.floor(cx / 3);
      const cellZ = Math.floor(cz / 3);
      const pickLocalX = Math.floor(this.nTree.hash(cellX * 97 + 11, cellZ * 53 - 7) * 3);
      const pickLocalZ = Math.floor(this.nTree.hash(cellX * 41 - 19, cellZ * 83 + 23) * 3);
      if (floorMod(cx, 3) !== pickLocalX || floorMod(cz, 3) !== pickLocalZ) return;
      const cellRoll = this.nTree.hash(cellX * 193 + 31, cellZ * 157 - 17);
      if (cellRoll > 0.24) return;
    }

    const centerX = startX + 8;
    const centerZ = startZ + 8;
    const { biome, surfaceY } = this.getColumnProfile(centerX, centerZ);
    if (biome === 68) return;
    const isSwamp = biome === 5;
    if ((!isSwamp && surfaceY <= WATER_Y) || surfaceY >= WORLD_Y - 22) return;

    const floorY = isSwamp ? Math.max(WATER_Y + 1, surfaceY + 1) : surfaceY;
    const setLocal = (lx: number, y: number, lz: number, id: BlockId) => {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 1 || y >= WORLD_Y) {
        return;
      }
      data[this.localIdx(lx, y, lz)] = id;
    };
    const isAirOrWater = (lx: number, y: number, lz: number): boolean => {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 1 || y >= WORLD_Y) {
        return false;
      }
      const b = data[this.localIdx(lx, y, lz)] as BlockId;
      return b === BlockId.AIR || b === BlockId.WATER || b === BlockId.LILY_PAD || b === BlockId.OAK_LEAVES || b === BlockId.BIRCH_LEAVES || b === BlockId.CHERRY_LEAVES;
    };
    const anchorSupportDown = (lx: number, topY: number, lz: number, blockId: BlockId) => {
      const minY = Math.max(2, topY - 12);
      for (let y = topY - 1; y >= minY; y--) {
        if (!isAirOrWater(lx, y, lz)) break;
        setLocal(lx, y, lz, blockId);
      }
    };

    // Spawn from the 440+ rarity-weighted Minecraft structures registry (skip starter cabin)
    if (!nearStarterLandmark) {
      const rarityHash = this.nTree.hash(cx * 271 + 43, cz * 307 - 61);
      const biomeCat = getBiomeStructureCategory(biome);
      const def = pickStructureForCell(rarityHash, biomeCat);
      stampStructureDef(
        (wx, wy, wz, id) => setLocal(wx - startX, wy, wz - startZ, id),
        (wx, wz, topY, support) => anchorSupportDown(wx - startX, topY, wz - startZ, support),
        (wx, wz, minY, maxY) => {
          const lx = wx - startX;
          const lz = wz - startZ;
          for (let y = minY; y <= maxY; y++) setLocal(lx, y, lz, BlockId.AIR);
        },
        def,
        centerX,
        centerZ,
        floorY
      );
      return;
    }

    // Clear padded bounding volume so trees/leaves never clip inside structures
    for (let lz = 4; lz <= 11; lz++) {
      for (let lx = 4; lx <= 11; lx++) {
        for (let y = floorY + 1; y <= floorY + 7; y++) {
          setLocal(lx, y, lz, BlockId.AIR);
        }
      }
    }

    const supportBlock =
      biome === 1 ? BlockId.STONE_BRICKS :
      biome === 2 || biome === 8 ? BlockId.SANDSTONE :
      biome === 5 ? BlockId.OAK_LOG :
      biome === 6 ? BlockId.MUSHROOM_STEM :
      biome === 7 ? BlockId.SNOW :
      biome === 9 ? BlockId.TERRACOTTA :
      BlockId.COBBLESTONE;

    const floorBlock =
      biome === 1 ? BlockId.STONE_BRICKS :
      biome === 2 || biome === 8 ? BlockId.SANDSTONE :
      biome === 4 || biome === 11 ? BlockId.CHERRY_PLANKS :
      biome === 6 ? BlockId.MUSHROOM_STEM :
      biome === 7 ? BlockId.SNOW :
      biome === 9 ? BlockId.TERRACOTTA :
      BlockId.OAK_PLANKS;

    // Grounded foundation deck anchored cleanly down onto sloped terrain
    for (let lz = 5; lz <= 10; lz++) {
      for (let lx = 5; lx <= 10; lx++) {
        setLocal(lx, floorY, lz, floorBlock);
        const isCorner = (lx === 5 || lx === 10) && (lz === 5 || lz === 10);
        if (biome === 5) {
          if (isCorner) anchorSupportDown(lx, floorY, lz, BlockId.OAK_LOG);
        } else {
          anchorSupportDown(lx, floorY, lz, supportBlock);
        }
      }
    }

    // Welcoming stepped front porch for starter landmark & cabins
    if (biome === 0 || biome === 4 || nearStarterLandmark) {
      for (let lx = 7; lx <= 8; lx++) {
        setLocal(lx, floorY, 11, biome === 4 ? BlockId.CHERRY_PLANKS : BlockId.OAK_PLANKS);
        anchorSupportDown(lx, floorY, 11, BlockId.COBBLESTONE);
      }
    }

    if (biome === 1) {
      // 1. Stone Brick Watchtower (Mountain)
      for (let h = 1; h <= 6; h++) {
        for (let lz = 5; lz <= 10; lz++) {
          for (let lx = 5; lx <= 10; lx++) {
            const isWall = lx === 5 || lx === 10 || lz === 5 || lz === 10;
            if (!isWall) continue;
            if (lz === 10 && (lx === 7 || lx === 8) && h <= 2) continue;
            if ((h === 3 || h === 5) && ((lx === 5 || lx === 10) && (lz === 7 || lz === 8))) {
              setLocal(lx, floorY + h, lz, BlockId.GLASS);
            } else {
              setLocal(lx, floorY + h, lz, BlockId.STONE_BRICKS);
            }
          }
        }
      }
      // Crenellated battlement roof
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          setLocal(lx, floorY + 6, lz, BlockId.STONE_BRICKS);
          const isEdge = lx === 5 || lx === 10 || lz === 5 || lz === 10;
          if (isEdge && (lx + lz) % 2 === 0) {
            setLocal(lx, floorY + 7, lz, BlockId.COBBLESTONE);
          }
        }
      }
      setLocal(7, floorY + 6, 7, BlockId.GLOWSTONE);
      setLocal(6, floorY + 1, 6, BlockId.CHEST);
      setLocal(9, floorY + 1, 6, BlockId.CRAFTING_TABLE);
      setLocal(7, floorY + 1, 6, BlockId.TORCH);
      setLocal(6, floorY + 2, 11, BlockId.TORCH);
      setLocal(9, floorY + 2, 11, BlockId.TORCH);
    } else if (biome === 2) {
      // 2. Sandstone Cove Shrine (Sandy Cove)
      const pillars: Array<[number, number]> = [[5, 5], [10, 5], [5, 10], [10, 10]];
      for (const [px, pz] of pillars) {
        for (let h = 1; h <= 4; h++) {
          setLocal(px, floorY + h, pz, BlockId.SANDSTONE);
        }
      }
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          setLocal(lx, floorY + 4, lz, BlockId.SANDSTONE);
        }
      }
      for (let lz = 6; lz <= 9; lz++) {
        for (let lx = 6; lx <= 9; lx++) {
          setLocal(lx, floorY + 5, lz, BlockId.SANDSTONE);
        }
      }
      setLocal(7, floorY + 5, 7, BlockId.GLOWSTONE);
      setLocal(8, floorY + 5, 8, BlockId.GLOWSTONE);
      setLocal(7, floorY + 1, 7, BlockId.CHEST);
      setLocal(8, floorY + 1, 7, BlockId.CRAFTING_TABLE);
      setLocal(6, floorY + 1, 8, BlockId.TORCH);
      setLocal(9, floorY + 1, 8, BlockId.TORCH);
    } else if (biome === 5) {
      // 3. Swamp Witch Hut on Oak Log Stilts (Swamp)
      for (let h = 1; h <= 3; h++) {
        for (let lz = 5; lz <= 10; lz++) {
          for (let lx = 5; lx <= 10; lx++) {
            const isCorner = (lx === 5 || lx === 10) && (lz === 5 || lz === 10);
            const isWall = lx === 5 || lx === 10 || lz === 5 || lz === 10;
            if (!isWall) continue;
            if (lz === 10 && (lx === 7 || lx === 8) && h <= 2) continue;
            if (h === 2 && (lx === 5 || lx === 10) && (lz === 7 || lz === 8)) {
              setLocal(lx, floorY + h, lz, BlockId.GLASS);
            } else {
              setLocal(lx, floorY + h, lz, isCorner ? BlockId.OAK_LOG : BlockId.OAK_PLANKS);
            }
          }
        }
      }
      for (let lz = 4; lz <= 11; lz++) {
        for (let lx = 4; lx <= 11; lx++) {
          setLocal(lx, floorY + 4, lz, BlockId.MUD);
        }
      }
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          setLocal(lx, floorY + 5, lz, BlockId.OAK_PLANKS);
        }
      }
      setLocal(6, floorY + 1, 6, BlockId.CRAFTING_TABLE);
      setLocal(9, floorY + 1, 6, BlockId.CHEST);
      setLocal(7, floorY + 1, 6, BlockId.TORCH);
    } else if (biome === 6) {
      // 4. Giant Mushroom Cottage (Mushroom Island)
      for (let h = 1; h <= 3; h++) {
        for (let lz = 5; lz <= 10; lz++) {
          for (let lx = 5; lx <= 10; lx++) {
            const isWall = lx === 5 || lx === 10 || lz === 5 || lz === 10;
            if (!isWall) continue;
            if (lz === 10 && (lx === 7 || lx === 8) && h <= 2) continue;
            if (h === 2 && (lx === 5 || lx === 10) && (lz === 7 || lz === 8)) {
              setLocal(lx, floorY + h, lz, BlockId.GLASS);
            } else {
              setLocal(lx, floorY + h, lz, BlockId.MUSHROOM_STEM);
            }
          }
        }
      }
      for (let lz = 4; lz <= 11; lz++) {
        for (let lx = 4; lx <= 11; lx++) {
          const isExtremeCorner = (lx === 4 || lx === 11) && (lz === 4 || lz === 11);
          if (!isExtremeCorner) setLocal(lx, floorY + 4, lz, BlockId.RED_MUSHROOM_BLOCK);
        }
      }
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          setLocal(lx, floorY + 5, lz, BlockId.RED_MUSHROOM_BLOCK);
        }
      }
      setLocal(7, floorY + 4, 7, BlockId.GLOWSTONE);
      setLocal(6, floorY + 1, 6, BlockId.CHEST);
      setLocal(9, floorY + 1, 6, BlockId.BED);
      setLocal(8, floorY + 1, 6, BlockId.CRAFTING_TABLE);
    } else if (biome === 7) {
      // Snowy Tundra Igloo
      for (let h = 1; h <= 3; h++) {
        for (let lz = 5; lz <= 10; lz++) {
          for (let lx = 5; lx <= 10; lx++) {
            const isWall = lx === 5 || lx === 10 || lz === 5 || lz === 10;
            if (!isWall) continue;
            if (lz === 10 && (lx === 7 || lx === 8) && h <= 2) continue;
            if (h === 2 && (lx === 5 || lx === 10) && (lz === 7 || lz === 8)) {
              setLocal(lx, floorY + h, lz, BlockId.GLASS);
            } else {
              setLocal(lx, floorY + h, lz, BlockId.SNOW);
            }
          }
        }
      }
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          setLocal(lx, floorY + 4, lz, BlockId.SNOW);
        }
      }
      for (let lz = 6; lz <= 9; lz++) {
        for (let lx = 6; lx <= 9; lx++) {
          setLocal(lx, floorY + 5, lz, BlockId.SNOW);
        }
      }
      setLocal(7, floorY + 4, 7, BlockId.GLOWSTONE);
      setLocal(6, floorY + 1, 6, BlockId.CHEST);
      setLocal(9, floorY + 1, 6, BlockId.BED);
      setLocal(8, floorY + 1, 6, BlockId.CRAFTING_TABLE);
    } else if (biome === 8 || biome === 9) {
      // Desert Sandstone Temple / Mesa Clay Outpost
      const wallBlk = biome === 9 ? BlockId.TERRACOTTA : BlockId.SANDSTONE;
      const trimBlk = biome === 9 ? BlockId.SANDSTONE : BlockId.TERRACOTTA;
      for (let h = 1; h <= 4; h++) {
        for (let lz = 5; lz <= 10; lz++) {
          for (let lx = 5; lx <= 10; lx++) {
            const isCorner = (lx === 5 || lx === 10) && (lz === 5 || lz === 10);
            const isWall = lx === 5 || lx === 10 || lz === 5 || lz === 10;
            if (!isWall) continue;
            if (lz === 10 && (lx === 7 || lx === 8) && h <= 2) continue;
            setLocal(lx, floorY + h, lz, isCorner || h === 2 ? trimBlk : wallBlk);
          }
        }
      }
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          setLocal(lx, floorY + 5, lz, wallBlk);
        }
      }
      for (let lz = 6; lz <= 9; lz++) {
        for (let lx = 6; lx <= 9; lx++) {
          setLocal(lx, floorY + 6, lz, trimBlk);
        }
      }
      setLocal(7, floorY + 5, 7, BlockId.GLOWSTONE);
      setLocal(8, floorY + 5, 8, BlockId.GLOWSTONE);
      setLocal(7, floorY + 1, 6, BlockId.CHEST);
      setLocal(8, floorY + 1, 6, BlockId.CRAFTING_TABLE);
      setLocal(6, floorY + 1, 9, BlockId.TORCH);
      setLocal(9, floorY + 1, 9, BlockId.TORCH);
    } else {
      // 5. Oak / Cherry / Azure Plains Timber Cottage with overhanging pitched roof
      const plankBlock = biome === 4 || biome === 11 ? BlockId.CHERRY_PLANKS : BlockId.OAK_PLANKS;
      const logBlock = biome === 4 || biome === 11 ? BlockId.CHERRY_LOG : BlockId.OAK_LOG;
      const roofBlock = biome === 11 ? BlockId.BLUE_LEAVES : biome === 4 ? BlockId.CHERRY_PLANKS : BlockId.BIRCH_PLANKS;
      for (let h = 1; h <= 3; h++) {
        for (let lz = 5; lz <= 10; lz++) {
          for (let lx = 5; lx <= 10; lx++) {
            const isCorner = (lx === 5 || lx === 10) && (lz === 5 || lz === 10);
            const isWall = lx === 5 || lx === 10 || lz === 5 || lz === 10;
            if (!isWall) continue;
            if (lz === 10 && (lx === 7 || lx === 8) && h <= 2) continue;
            if (h === 2 && ((lx === 5 || lx === 10) && (lz === 7 || lz === 8) || (lz === 5 && (lx === 7 || lx === 8)))) {
              setLocal(lx, floorY + h, lz, BlockId.GLASS);
            } else {
              setLocal(lx, floorY + h, lz, isCorner ? logBlock : plankBlock);
            }
          }
        }
      }
      // Overhanging pitched timber roof
      for (let lz = 4; lz <= 11; lz++) {
        for (let lx = 4; lx <= 11; lx++) {
          setLocal(lx, floorY + 4, lz, roofBlock);
        }
      }
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          setLocal(lx, floorY + 5, lz, roofBlock);
        }
      }
      // Interior chest, crafting table, bed & warm porch torches
      setLocal(6, floorY + 1, 6, BlockId.CHEST);
      setLocal(9, floorY + 1, 6, BlockId.CRAFTING_TABLE);
      setLocal(6, floorY + 1, 8, BlockId.BED);
      setLocal(7, floorY + 1, 6, BlockId.TORCH);
      setLocal(6, floorY + 1, 11, BlockId.TORCH);
      setLocal(9, floorY + 1, 11, BlockId.TORCH);
    }
  }

  public unloadUnmodifiedChunk(cx: number, cz: number): void {
    const key = chunkKey(cx, cz);
    if (!this.modifiedKeys.has(key)) {
      this.chunks.delete(key);
    }
  }

  public pruneDistantUnmodifiedChunks(centerCx: number, centerCz: number, keepRadius: number): void {
    for (const key of this.chunks.keys()) {
      if (this.modifiedKeys.has(key)) continue;
      const [cx, cz] = parseChunkKey(key);
      if (Math.max(Math.abs(cx - centerCx), Math.abs(cz - centerCz)) > keepRadius) {
        this.chunks.delete(key);
      }
    }
  }

  public raycastVoxel(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDist = 5.5,
    includeLiquid = false
  ): VoxelHit | null {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = direction.x > 0 ? 1 : -1;
    const stepY = direction.y > 0 ? 1 : -1;
    const stepZ = direction.z > 0 ? 1 : -1;

    const tDeltaX = direction.x !== 0 ? Math.abs(1 / direction.x) : 1e9;
    const tDeltaY = direction.y !== 0 ? Math.abs(1 / direction.y) : 1e9;
    const tDeltaZ = direction.z !== 0 ? Math.abs(1 / direction.z) : 1e9;

    let tMaxX =
      direction.x > 0
        ? (x + 1 - origin.x) * tDeltaX
        : (origin.x - x) * tDeltaX;
    let tMaxY =
      direction.y > 0
        ? (y + 1 - origin.y) * tDeltaY
        : (origin.y - y) * tDeltaY;
    let tMaxZ =
      direction.z > 0
        ? (z + 1 - origin.z) * tDeltaZ
        : (origin.z - z) * tDeltaZ;

    let nx = 0;
    let ny = 0;
    let nz = 0;
    let dist = 0;

    for (let i = 0; i < 64; i++) {
      if (y >= 0 && y < WORLD_Y) {
        const blockId = this.getBlock(x, y, z);
        if (blockId !== BlockId.AIR && (includeLiquid || blockId !== BlockId.WATER)) {
          return { bx: x, by: y, bz: z, nx, ny, nz, blockId, distance: dist };
        }
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          dist = tMaxX;
          x += stepX;
          tMaxX += tDeltaX;
          nx = -stepX;
          ny = 0;
          nz = 0;
        } else {
          dist = tMaxZ;
          z += stepZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          dist = tMaxY;
          y += stepY;
          tMaxY += tDeltaY;
          nx = 0;
          ny = -stepY;
          nz = 0;
        } else {
          dist = tMaxZ;
          z += stepZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      }

      if (dist > maxDist) break;
    }

    return null;
  }

  public buildChunkGeometries(
    cx: number,
    cz: number
  ): {
    opaque: THREE.BufferGeometry;
    transparent: THREE.BufferGeometry;
    flora: THREE.BufferGeometry;
    torches: Array<{ x: number; y: number; z: number }>;
  } {
    const chunk = this.ensureChunk(cx, cz);
    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    const opPos: number[] = [];
    const opNorm: number[] = [];
    const opUv: number[] = [];
    const opCol: number[] = [];
    const opIdx: number[] = [];

    const trPos: number[] = [];
    const trNorm: number[] = [];
    const trUv: number[] = [];
    const trCol: number[] = [];
    const trIdx: number[] = [];

    const flPos: number[] = [];
    const flNorm: number[] = [];
    const flUv: number[] = [];
    const flCol: number[] = [];
    const flIdx: number[] = [];

    const torches: Array<{ x: number; y: number; z: number }> = [];

    const pushCrossPlant = (x: number, y: number, z: number, tile: TileIndex) => {
      const tCol = tile % ATLAS_TILES_PER_ROW;
      const tRow = Math.floor(tile / ATLAS_TILES_PER_ROW);
      const eps = 0.002;
      const u0 = tCol / ATLAS_TILES_PER_ROW + eps;
      const u1 = (tCol + 1) / ATLAS_TILES_PER_ROW - eps;
      const v1 = 1 - tRow / ATLAS_TILES_PER_ROW - eps;
      const v0 = 1 - (tRow + 1) / ATLAS_TILES_PER_ROW + eps;

      // Subtle deterministic jitter so flower meadows look organic, never grid-locked
      const ox = (this.nTree.hash(x * 7 + 11, z * 13 - 3) - 0.5) * 0.24;
      const oz = (this.nTree.hash(x * 19 - 5, z * 23 + 9) - 0.5) * 0.24;
      const r = 0.34;
      const h = 0.72;
      const cx0 = x + 0.5 + ox;
      const cz0 = z + 0.5 + oz;
      const shade = 0.96 + (this.nTree.hash(x * 3, z * 5) - 0.5) * 0.08;

      const addQuad = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => {
        const base = flPos.length / 3;
        flPos.push(
          ax, y, az,
          bx, y, bz,
          bx, y + h, bz,
          ax, y + h, az
        );
        for (let i = 0; i < 4; i++) {
          flNorm.push(nx, 0.25, nz);
          flCol.push(shade, shade, shade);
        }
        flUv.push(u0, v0, u1, v0, u1, v1, u0, v1);
        flIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      };

      addQuad(cx0 - r, cz0 - r, cx0 + r, cz0 + r, -0.707, 0.707);
      addQuad(cx0 - r, cz0 + r, cx0 + r, cz0 - r, 0.707, 0.707);
    };

    const pushFace = (
      isTransparent: boolean,
      x: number,
      y: number,
      z: number,
      corners: number[][],
      normal: [number, number, number],
      tile: TileIndex,
      ao: [number, number, number, number],
      shade: number
    ) => {
      const pos = isTransparent ? trPos : opPos;
      const norm = isTransparent ? trNorm : opNorm;
      const uv = isTransparent ? trUv : opUv;
      const col = isTransparent ? trCol : opCol;
      const idx = isTransparent ? trIdx : opIdx;

      const baseVertex = pos.length / 3;
      const tCol = tile % ATLAS_TILES_PER_ROW;
      const tRow = Math.floor(tile / ATLAS_TILES_PER_ROW);
      const eps = 0.002;
      const u0 = tCol / ATLAS_TILES_PER_ROW + eps;
      const u1 = (tCol + 1) / ATLAS_TILES_PER_ROW - eps;
      const v1 = 1 - tRow / ATLAS_TILES_PER_ROW - eps;
      const v0 = 1 - (tRow + 1) / ATLAS_TILES_PER_ROW + eps;

      const uvs: [number, number][] = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ];

      for (let i = 0; i < 4; i++) {
        pos.push(x + corners[i][0], y + corners[i][1], z + corners[i][2]);
        norm.push(normal[0], normal[1], normal[2]);
        uv.push(uvs[i][0], uvs[i][1]);
        const c = shade * ao[i];
        col.push(c, c, c);
      }

      if (ao[0] + ao[2] > ao[1] + ao[3]) {
        idx.push(
          baseVertex,
          baseVertex + 1,
          baseVertex + 2,
          baseVertex,
          baseVertex + 2,
          baseVertex + 3
        );
      } else {
        idx.push(
          baseVertex + 1,
          baseVertex + 2,
          baseVertex + 3,
          baseVertex + 1,
          baseVertex + 3,
          baseVertex
        );
      }
    };

    // Fast neighbor lookup (avoid generating far neighbor chunks just for boundary culling)
    const fastGet = (wx: number, wy: number, wz: number): BlockId => {
      if (
        wx >= startX &&
        wx < startX + CHUNK_SIZE &&
        wz >= startZ &&
        wz < startZ + CHUNK_SIZE &&
        wy >= 0 &&
        wy < WORLD_Y
      ) {
        return chunk[this.localIdx(wx - startX, wy, wz - startZ)] as BlockId;
      }
      return this.getBlockIfLoaded(wx, wy, wz);
    };

    const isSolidOpaque = (x: number, y: number, z: number): boolean => {
      const b = fastGet(x, y, z);
      const def = BLOCK_DEFS[b];
      return Boolean(def && b !== BlockId.AIR && !def.transparent);
    };

    const vertexAO = (s1: boolean, s2: boolean, corner: boolean): number => {
      if (s1 && s2) return 0.72;
      const occ = (s1 ? 1 : 0) + (s2 ? 1 : 0) + (corner ? 1 : 0);
      return 1.0 - occ * 0.085;
    };

    for (let y = 0; y < WORLD_Y; y++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const z = startZ + lz;
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const x = startX + lx;
          const blockId = chunk[this.localIdx(lx, y, lz)] as BlockId;
          if (blockId === BlockId.AIR) continue;

          if (blockId === BlockId.TORCH) {
            torches.push({ x, y, z });
            const w = 0.14;
            const h = 0.68;
            const x0 = 0.5 - w;
            const x1 = 0.5 + w;
            const z0 = 0.5 - w;
            const z1 = 0.5 + w;
            pushFace(false, x, y, z, [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], [0, 1, 0], TileIndex.TORCH_HEAD, [1, 1, 1, 1], 1.15);
            pushFace(false, x, y, z, [[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], [0, 0, 1], TileIndex.TORCH_SHAFT, [1, 1, 1, 1], 1.05);
            pushFace(false, x, y, z, [[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]], [0, 0, -1], TileIndex.TORCH_SHAFT, [1, 1, 1, 1], 1.05);
            pushFace(false, x, y, z, [[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]], [1, 0, 0], TileIndex.TORCH_SHAFT, [1, 1, 1, 1], 1.0);
            pushFace(false, x, y, z, [[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], [-1, 0, 0], TileIndex.TORCH_SHAFT, [1, 1, 1, 1], 1.0);
            continue;
          }

          const pushBox = (
            x0: number, y0: number, z0: number,
            x1: number, y1: number, z1: number,
            topTile: TileIndex, sideTile: TileIndex, botTile: TileIndex = sideTile
          ) => {
            pushFace(false, x, y, z, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], topTile, [1, 1, 1, 1], 1.0);
            pushFace(false, x, y, z, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], botTile, [1, 1, 1, 1], 0.65);
            pushFace(false, x, y, z, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], sideTile, [1, 1, 1, 1], 0.9);
            pushFace(false, x, y, z, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], sideTile, [1, 1, 1, 1], 0.9);
            pushFace(false, x, y, z, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], sideTile, [1, 1, 1, 1], 0.8);
            pushFace(false, x, y, z, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], sideTile, [1, 1, 1, 1], 0.8);
          };

          if (blockId === BlockId.OAK_SLAB) {
            pushBox(0, 0, 0, 1, 0.5, 1, TileIndex.OAK_PLANKS, TileIndex.OAK_PLANKS);
            continue;
          }
          if (blockId === BlockId.OAK_STAIRS) {
            pushBox(0, 0, 0, 1, 0.5, 1, TileIndex.OAK_PLANKS, TileIndex.OAK_PLANKS);
            pushBox(0, 0.5, 0, 1, 1.0, 0.5, TileIndex.OAK_PLANKS, TileIndex.OAK_PLANKS);
            continue;
          }
          if (blockId === BlockId.OAK_FENCE) {
            pushBox(0.375, 0, 0.375, 0.625, 1, 0.625, TileIndex.OAK_PLANKS, TileIndex.OAK_PLANKS);
            pushBox(0.05, 0.3, 0.44, 0.95, 0.46, 0.56, TileIndex.OAK_PLANKS, TileIndex.OAK_PLANKS);
            pushBox(0.05, 0.68, 0.44, 0.95, 0.84, 0.56, TileIndex.OAK_PLANKS, TileIndex.OAK_PLANKS);
            continue;
          }
          if (blockId === BlockId.OAK_DOOR) {
            pushBox(0, 0, 0.42, 1, 1, 0.58, TileIndex.OAK_PLANKS, TileIndex.OAK_DOOR);
            continue;
          }
          if (blockId === BlockId.OAK_TRAPDOOR) {
            pushBox(0, 0, 0, 1, 0.18, 1, TileIndex.OAK_TRAPDOOR, TileIndex.OAK_PLANKS);
            continue;
          }
          if (blockId === BlockId.RAIL) {
            pushFace(false, x, y, z, [[0, 0.05, 1], [1, 0.05, 1], [1, 0.05, 0], [0, 0.05, 0]], [0, 1, 0], TileIndex.RAIL, [1, 1, 1, 1], 1.0);
            continue;
          }
          if (blockId === BlockId.LEVER) {
            pushBox(0.32, 0, 0.32, 0.68, 0.22, 0.68, TileIndex.COBBLESTONE, TileIndex.COBBLESTONE);
            pushBox(0.45, 0.2, 0.45, 0.55, 0.68, 0.55, TileIndex.LEVER, TileIndex.LEVER);
            continue;
          }
          if (blockId === BlockId.BREWING_STAND) {
            pushBox(0.15, 0, 0.15, 0.85, 0.16, 0.85, TileIndex.COBBLESTONE, TileIndex.COBBLESTONE);
            pushBox(0.42, 0.16, 0.42, 0.58, 0.92, 0.58, TileIndex.BREWING_STAND, TileIndex.BREWING_STAND);
            pushBox(0.18, 0.45, 0.46, 0.82, 0.56, 0.54, TileIndex.BREWING_STAND, TileIndex.BREWING_STAND);
            continue;
          }

          if (blockId === BlockId.BED || blockId === BlockId.BED_HEAD) {
            const isHead = blockId === BlockId.BED_HEAD;
            const dir = this.getBedDirAt(x, y, z, blockId);
            const [dx, dz] = BED_DIR_VECTORS[dir];
            const partnerId = isHead ? BlockId.BED : BlockId.BED_HEAD;
            const sign = isHead ? -1 : 1;
            const hasPartner = fastGet(x + dx * sign, y, z + dz * sign) === partnerId;

            const h = 0.56;
            const pad = 0.02;
            const lx0 = pad;
            const lx1 = 1 - pad;
            const lz0 = isHead && hasPartner ? 0 : pad;
            const lz1 = !isHead && hasPartner ? 1 : 1 - pad;

            const rotXZ = (lx: number, lz: number): [number, number] => {
              if (dir === 1) return [1 - lz, lx];
              if (dir === 2) return [1 - lx, 1 - lz];
              if (dir === 3) return [lz, 1 - lx];
              return [lx, lz];
            };
            const rotNormal = (nx: number, nz: number): [number, number, number] => {
              if (dir === 1) return [-nz, 0, nx];
              if (dir === 2) return [-nx, 0, -nz];
              if (dir === 3) return [nz, 0, -nx];
              return [nx, 0, nz];
            };
            const pushBedFace = (
              localCorners: [number, number, number][],
              nx: number,
              ny: number,
              nz: number,
              tile: TileIndex,
              shade: number
            ) => {
              const worldCorners = localCorners.map(([cxLocal, cyLocal, czLocal]) => {
                const [rx, rz] = rotXZ(cxLocal, czLocal);
                return [rx, cyLocal, rz];
              });
              const norm: [number, number, number] =
                ny !== 0 ? [0, ny, 0] : rotNormal(nx, nz);
              pushFace(false, x, y, z, worldCorners, norm, tile, [1, 1, 1, 1], shade);
            };

            const topTile = isHead ? TileIndex.BED_HEAD_TOP : TileIndex.BED_TOP;
            const sideTile = isHead ? TileIndex.BED_HEAD_SIDE : TileIndex.BED_SIDE;
            const endTile = isHead ? TileIndex.BED_HEAD_END : TileIndex.BED_END;

            // Top & Bottom
            pushBedFace(
              [[lx0, h, lz1], [lx1, h, lz1], [lx1, h, lz0], [lx0, h, lz0]],
              0, 1, 0, topTile, 1.0
            );
            pushBedFace(
              [[lx0, 0, lz0], [lx1, 0, lz0], [lx1, 0, lz1], [lx0, 0, lz1]],
              0, -1, 0, TileIndex.OAK_PLANKS, 0.65
            );
            // +lz end (Head outer headboard)
            if (isHead || !hasPartner) {
              pushBedFace(
                [[lx0, 0, lz1], [lx1, 0, lz1], [lx1, h, lz1], [lx0, h, lz1]],
                0, 0, 1, endTile, 0.92
              );
            }
            // -lz end (Foot outer footboard)
            if (!isHead || !hasPartner) {
              pushBedFace(
                [[lx1, 0, lz0], [lx0, 0, lz0], [lx0, h, lz0], [lx1, h, lz0]],
                0, 0, -1, endTile, 0.92
              );
            }
            // +lx and -lx sides
            pushBedFace(
              [[lx1, 0, lz1], [lx1, 0, lz0], [lx1, h, lz0], [lx1, h, lz1]],
              1, 0, 0, sideTile, 0.86
            );
            pushBedFace(
              [[lx0, 0, lz0], [lx0, 0, lz1], [lx0, h, lz1], [lx0, h, lz0]],
              -1, 0, 0, sideTile, 0.86
            );
            continue;
          }

          if (blockId === BlockId.CHEST) {
            const m = 0.06;
            const x0 = m;
            const x1 = 1 - m;
            const z0 = m;
            const z1 = 1 - m;
            const h = 0.88;
            pushFace(false, x, y, z, [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], [0, 1, 0], TileIndex.CHEST_TOP, [1, 1, 1, 1], 1.0);
            pushFace(false, x, y, z, [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], [0, -1, 0], TileIndex.CHEST_TOP, [1, 1, 1, 1], 0.65);
            pushFace(false, x, y, z, [[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], [0, 0, 1], TileIndex.CHEST_FRONT, [1, 1, 1, 1], 0.96);
            pushFace(false, x, y, z, [[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]], [0, 0, -1], TileIndex.CHEST_SIDE, [1, 1, 1, 1], 0.88);
            pushFace(false, x, y, z, [[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]], [1, 0, 0], TileIndex.CHEST_SIDE, [1, 1, 1, 1], 0.86);
            pushFace(false, x, y, z, [[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], [-1, 0, 0], TileIndex.CHEST_SIDE, [1, 1, 1, 1], 0.86);
            continue;
          }

          if (blockId === BlockId.LILY_PAD) {
            const onWater = fastGet(x, y - 1, z) === BlockId.WATER;
            const py = onWater ? -0.06 : 0.04;
            pushFace(
              true,
              x,
              y,
              z,
              [[0.04, py, 0.96], [0.96, py, 0.96], [0.96, py, 0.04], [0.04, py, 0.04]],
              [0, 1, 0],
              TileIndex.LILY_PAD,
              [1, 1, 1, 1],
              1.0
            );
            continue;
          }

          if (
            blockId === BlockId.BLUE_FLOWER ||
            blockId === BlockId.YELLOW_FLOWER ||
            blockId === BlockId.RED_POPPY ||
            blockId === BlockId.WHITE_DAISY ||
            blockId === BlockId.WHEAT_CROP ||
            blockId === BlockId.LANTERN ||
            blockId === BlockId.FIRE
          ) {
            if (blockId === BlockId.LANTERN || blockId === BlockId.FIRE) {
              torches.push({ x, y, z });
            }
            pushCrossPlant(x, y, z, getBlockTile(blockId, 'side'));
            continue;
          }

          if (blockId === BlockId.NETHER_PORTAL) {
            torches.push({ x, y, z });
            const hasObsOrPortalX =
              fastGet(x - 1, y, z) === BlockId.OBSIDIAN ||
              fastGet(x + 1, y, z) === BlockId.OBSIDIAN ||
              fastGet(x - 1, y, z) === BlockId.NETHER_PORTAL ||
              fastGet(x + 1, y, z) === BlockId.NETHER_PORTAL;
            if (hasObsOrPortalX) {
              // Plane parallel to X axis
              pushFace(
                true,
                x, y, z,
                [[0, 0, 0.5], [1, 0, 0.5], [1, 1, 0.5], [0, 1, 0.5]],
                [0, 0, 1],
                TileIndex.NETHER_PORTAL,
                [1, 1, 1, 1],
                1.35
              );
            } else {
              // Plane parallel to Z axis
              pushFace(
                true,
                x, y, z,
                [[0.5, 0, 0], [0.5, 0, 1], [0.5, 1, 1], [0.5, 1, 0]],
                [1, 0, 0],
                TileIndex.NETHER_PORTAL,
                [1, 1, 1, 1],
                1.35
              );
            }
            continue;
          }

          const def = BLOCK_DEFS[blockId];
          if (!def) continue;
          const isGlow = blockId === BlockId.GLOWSTONE || blockId === BlockId.JACK_O_LANTERN;
          if (isGlow) {
            torches.push({ x, y, z });
          }
          const isTrans = def.transparent;
          const isWater = blockId === BlockId.WATER;
          const aboveBlock = isWater ? fastGet(x, y + 1, z) : BlockId.AIR;
          const topY =
            isWater && aboveBlock !== BlockId.WATER && aboveBlock !== BlockId.ICE ? 0.88 : 1;

          const shouldRenderFace = (nx: number, ny: number, nz: number): boolean => {
            const nb = fastGet(x + nx, y + ny, z + nz);
            if (nb === BlockId.AIR || nb === BlockId.TORCH) return true;
            const nDef = BLOCK_DEFS[nb];
            if (!nDef) return true;
            if (isWater) {
              return nb !== BlockId.WATER && nDef.transparent;
            }
            if (isTrans) {
              return nb !== blockId && nDef.transparent;
            }
            return nDef.transparent;
          };

          const faceTile = (face: FaceDir) => getBlockTile(blockId, face);

          if (shouldRenderFace(0, 1, 0)) {
            const ao: [number, number, number, number] = isTrans || isGlow
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x - 1, y + 1, z), isSolidOpaque(x, y + 1, z + 1), isSolidOpaque(x - 1, y + 1, z + 1)),
                  vertexAO(isSolidOpaque(x + 1, y + 1, z), isSolidOpaque(x, y + 1, z + 1), isSolidOpaque(x + 1, y + 1, z + 1)),
                  vertexAO(isSolidOpaque(x + 1, y + 1, z), isSolidOpaque(x, y + 1, z - 1), isSolidOpaque(x + 1, y + 1, z - 1)),
                  vertexAO(isSolidOpaque(x - 1, y + 1, z), isSolidOpaque(x, y + 1, z - 1), isSolidOpaque(x - 1, y + 1, z - 1)),
                ];
            pushFace(isTrans, x, y, z, [[0, topY, 1], [1, topY, 1], [1, topY, 0], [0, topY, 0]], [0, 1, 0], faceTile('top'), ao, isGlow ? 1.25 : 1.0);
          }

          if (y > 0 && shouldRenderFace(0, -1, 0)) {
            pushFace(isTrans, x, y, z, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [0, -1, 0], faceTile('bottom'), [1, 1, 1, 1], isGlow ? 1.15 : 0.68);
          }

          if (shouldRenderFace(1, 0, 0)) {
            const ao: [number, number, number, number] = isTrans || isGlow
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x + 1, y - 1, z), isSolidOpaque(x + 1, y, z + 1), isSolidOpaque(x + 1, y - 1, z + 1)),
                  vertexAO(isSolidOpaque(x + 1, y - 1, z), isSolidOpaque(x + 1, y, z - 1), isSolidOpaque(x + 1, y - 1, z - 1)),
                  vertexAO(isSolidOpaque(x + 1, y + 1, z), isSolidOpaque(x + 1, y, z - 1), isSolidOpaque(x + 1, y + 1, z - 1)),
                  vertexAO(isSolidOpaque(x + 1, y + 1, z), isSolidOpaque(x + 1, y, z + 1), isSolidOpaque(x + 1, y + 1, z + 1)),
                ];
            pushFace(isTrans, x, y, z, [[1, 0, 1], [1, 0, 0], [1, topY, 0], [1, topY, 1]], [1, 0, 0], faceTile('side'), ao, isGlow ? 1.2 : 0.88);
          }

          if (shouldRenderFace(-1, 0, 0)) {
            const ao: [number, number, number, number] = isTrans || isGlow
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x - 1, y - 1, z), isSolidOpaque(x - 1, y, z - 1), isSolidOpaque(x - 1, y - 1, z - 1)),
                  vertexAO(isSolidOpaque(x - 1, y - 1, z), isSolidOpaque(x - 1, y, z + 1), isSolidOpaque(x - 1, y - 1, z + 1)),
                  vertexAO(isSolidOpaque(x - 1, y + 1, z), isSolidOpaque(x - 1, y, z + 1), isSolidOpaque(x - 1, y + 1, z + 1)),
                  vertexAO(isSolidOpaque(x - 1, y + 1, z), isSolidOpaque(x - 1, y, z - 1), isSolidOpaque(x - 1, y + 1, z - 1)),
                ];
            pushFace(isTrans, x, y, z, [[0, 0, 0], [0, 0, 1], [0, topY, 1], [0, topY, 0]], [-1, 0, 0], faceTile('side'), ao, isGlow ? 1.2 : 0.88);
          }

          if (shouldRenderFace(0, 0, 1)) {
            const ao: [number, number, number, number] = isTrans || isGlow
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x, y - 1, z + 1), isSolidOpaque(x - 1, y, z + 1), isSolidOpaque(x - 1, y - 1, z + 1)),
                  vertexAO(isSolidOpaque(x, y - 1, z + 1), isSolidOpaque(x + 1, y, z + 1), isSolidOpaque(x + 1, y - 1, z + 1)),
                  vertexAO(isSolidOpaque(x, y + 1, z + 1), isSolidOpaque(x + 1, y, z + 1), isSolidOpaque(x + 1, y + 1, z + 1)),
                  vertexAO(isSolidOpaque(x, y + 1, z + 1), isSolidOpaque(x - 1, y, z + 1), isSolidOpaque(x - 1, y + 1, z + 1)),
                ];
            pushFace(isTrans, x, y, z, [[0, 0, 1], [1, 0, 1], [1, topY, 1], [0, topY, 1]], [0, 0, 1], faceTile('side'), ao, isGlow ? 1.22 : 0.93);
          }

          if (shouldRenderFace(0, 0, -1)) {
            const ao: [number, number, number, number] = isTrans || isGlow
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x, y - 1, z - 1), isSolidOpaque(x + 1, y, z - 1), isSolidOpaque(x + 1, y - 1, z - 1)),
                  vertexAO(isSolidOpaque(x, y - 1, z - 1), isSolidOpaque(x - 1, y, z - 1), isSolidOpaque(x - 1, y - 1, z - 1)),
                  vertexAO(isSolidOpaque(x, y + 1, z - 1), isSolidOpaque(x - 1, y, z - 1), isSolidOpaque(x - 1, y + 1, z - 1)),
                  vertexAO(isSolidOpaque(x, y + 1, z - 1), isSolidOpaque(x + 1, y, z - 1), isSolidOpaque(x + 1, y + 1, z - 1)),
                ];
            pushFace(isTrans, x, y, z, [[1, 0, 0], [0, 0, 0], [0, topY, 0], [1, topY, 0]], [0, 0, -1], faceTile('side'), ao, isGlow ? 1.22 : 0.93);
          }
        }
      }
    }

    const toGeo = (
      pos: number[],
      norm: number[],
      uv: number[],
      col: number[],
      idx: number[]
    ) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeBoundingSphere();
      return geo;
    };

    return {
      opaque: toGeo(opPos, opNorm, opUv, opCol, opIdx),
      transparent: toGeo(trPos, trNorm, trUv, trCol, trIdx),
      flora: toGeo(flPos, flNorm, flUv, flCol, flIdx),
      torches,
    };
  }
}
