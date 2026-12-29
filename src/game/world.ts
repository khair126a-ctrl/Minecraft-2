import * as THREE from 'three';
import { ATLAS_TILES_PER_ROW, FaceDir, getBlockTile, TileIndex } from './textures';
import { BiomeType, BLOCK_DEFS, BlockId, NullableSlot } from './types';

export const CHUNK_SIZE = 16;
export const WORLD_Y = 48;
export const WATER_Y = 12;
export const NETHER_CENTER_X = 20000;
export const NETHER_CENTER_Z = 20000;
export const NETHER_HALF_SPAN = 900;

export function isInNetherCoords(x: number, z: number): boolean {
  return (
    Math.abs(x - NETHER_CENTER_X) < NETHER_HALF_SPAN &&
    Math.abs(z - NETHER_CENTER_Z) < NETHER_HALF_SPAN
  );
}

export type SettlementType =
  | 'village'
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

export const BIOME_SCALE = 0.0018;
export const PLAINS_SCALE = 0.00085;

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
      for (const entry of restoredChunks) {
        this.chunks.set(entry.key, new Uint8Array(entry.data));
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
    // Giant macro-scale Azure Plains continent field (~1,200+ block average, up to ~8,000-10,000 max)
    const px = x + (this.nBiome.fbm(x * 0.00045 + 5.7, z * 0.00045 - 2.3, 1) - 0.5) * 140;
    const pz = z + (this.nBiome.fbm(x * 0.00045 - 4.1, z * 0.00045 + 6.9, 1) - 0.5) * 140;
    const plainsField = this.nBiome.fbm(px * PLAINS_SCALE - 17.5, pz * PLAINS_SCALE + 31.2, 2);

    // Large sweeping domain-warped climate fields (~220+ block biomes, zero confetti speckles)
    const warpX = (this.nBiome.fbm(x * 0.0014 + 3.1, z * 0.0014 - 1.7, 1) - 0.5) * 32;
    const warpZ = (this.nBiome.fbm(x * 0.0014 - 5.2, z * 0.0014 + 2.4, 1) - 0.5) * 32;
    const wx = x + warpX;
    const wz = z + warpZ;

    // Stretch 2-octave fbm values around 0.5 into a clean [0..1] climate range
    const stretch = (v: number, gain: number) =>
      Math.max(0, Math.min(1, 0.5 + (v - 0.5) * gain));

    // Giant macro-scale Deep Ocean field for wide, deep oceans & reefs
    const oceanField = this.nBiome.fbm(
      x * 0.0021 - 29.4,
      z * 0.0021 + 14.8,
      2
    );

    // Balanced non-overlapping climate partition covering all 16 biomes:
    // 0: Oak Forest, 1: Mountain, 2: Sandy Cove, 3: Herobrine, 4: Cherry Blossom,
    // 5: Swamp, 6: Mushroom Island, 7: Snowy Tundra, 8: Desert, 9: Mesa Canyon,
    // 10: Jungle, 11: Azure Plains, 12: Bamboo Jungle, 13: Crimson Badlands,
    // 14: Volcanic Basalt, 15: Deep Ocean
    let biome = 0;
    const distFromSpawn = Math.hypot(x - 8, z - 8);
    if (distFromSpawn > 42 && oceanField > 0.545) {
      biome = 15; // Big Deep Ocean
    } else if (plainsField > 0.565) {
      biome = 11; // Giant Azure Plains
    } else {
      const temp = stretch(
        this.nBiome.fbm(wx * BIOME_SCALE + 11.3, wz * BIOME_SCALE - 7.1, 2),
        2.1
      );
      const humid = stretch(
        this.nBiome.fbm(wx * BIOME_SCALE - 23.7, wz * BIOME_SCALE + 19.4, 2),
        2.1
      );
      const weird = stretch(
        this.nHeight.fbm(wx * BIOME_SCALE + 41.2, wz * BIOME_SCALE + 5.8, 2),
        2.1
      );

      if (temp < 0.25) {
        biome = weird > 0.64 ? 1 : 7; // Cold: Mountain peaks / Snowy Tundra
      } else if (temp > 0.72) {
        if (humid < 0.26) biome = 8; // Hot & Dry: Desert
        else if (humid < 0.44) biome = 13; // Hot & Crimson: Crimson Badlands
        else if (humid < 0.60) biome = 9; // Hot & Arid: Mesa Canyon
        else if (humid < 0.78) biome = 12; // Hot & Wet: Bamboo Jungle
        else biome = 10; // Hot & Wet: Jungle
      } else if (humid < 0.28) {
        biome = weird > 0.58 ? 14 : weird > 0.34 ? 3 : 2; // Volcanic Basalt / Herobrine / Sandy Cove
      } else if (humid > 0.68) {
        biome = weird < 0.45 ? 6 : 5; // Mushroom Island / Swamp
      } else if (weird > 0.72) {
        biome = 1; // Mountain
      } else if (weird < 0.34) {
        biome = 4; // Cherry Blossom
      } else {
        biome = 0; // Oak Forest
      }
    }

    const baseHills = this.nHeight.fbm(x * 0.022, z * 0.022, 4);
    const detail = this.nHeight.fbm(x * 0.072, z * 0.072, 2) * 2.2;

    let rawHeight = 14.5 + baseHills * 7.2 + detail;
    if (biome === 1) {
      const ridge1 = 1 - Math.abs(this.nHeight.fbm(x * 0.022 + 7.1, z * 0.022 - 3.3, 3) * 2 - 1);
      const ridge2 = 1 - Math.abs(this.nHeight.fbm(x * 0.055 - 1.4, z * 0.055 + 4.9, 2) * 2 - 1);
      rawHeight = 20.5 + Math.pow(ridge1, 1.15) * 14.5 + ridge2 * 4.5;
    } else if (biome === 2) {
      const coveWave = this.nBiome.fbm(x * 0.024 - 2.1, z * 0.024 + 5.7, 3);
      rawHeight = 10.6 + baseHills * 4.2 - (coveWave > 0.52 ? (coveWave - 0.52) * 7.8 : 0);
    } else if (biome === 3) {
      rawHeight = 15.0 + baseHills * 6.5 + detail * 0.8;
    } else if (biome === 4) {
      rawHeight = 15.2 + baseHills * 6.8 + detail * 0.6;
    } else if (biome === 5) {
      // Swamp: low marshy basins around water level (WATER_Y = 12)
      const marshDip = this.nBiome.fbm(x * 0.04 + 9.2, z * 0.04 - 4.4, 2);
      rawHeight = 11.4 + baseHills * 3.1 - (marshDip > 0.5 ? (marshDip - 0.5) * 3.8 : 0);
    } else if (biome === 6) {
      // Mushroom Island: gently raised fungal terrace
      rawHeight = 13.8 + baseHills * 4.8 + detail * 0.45;
    } else if (biome === 7) {
      // Snowy Tundra: broad smooth snow plains with gentle frozen ponds
      const pond = this.nBiome.fbm(x * 0.028 - 8.1, z * 0.028 + 3.4, 2);
      rawHeight = 13.6 + baseHills * 4.4 + detail * 0.35 - (pond > 0.55 ? (pond - 0.55) * 4.8 : 0);
    } else if (biome === 8) {
      // Desert: sweeping dunes
      rawHeight = 13.2 + baseHills * 4.8 + Math.sin(x * 0.09 + z * 0.04) * 1.1;
    } else if (biome === 9) {
      // Mesa Canyon: terraced red terracotta plateaus
      rawHeight = 17.5 + Math.round((baseHills * 10.5) / 2.2) * 2.2 + detail * 0.35;
    } else if (biome === 10) {
      // Jungle: lush undulating hills
      rawHeight = 15.4 + baseHills * 6.8 + detail * 0.9;
    } else if (biome === 11) {
      // Azure Plains: sweeping sunlit emerald meadows & gentle rolling slopes
      rawHeight = 13.8 + baseHills * 3.8 + detail * 0.42;
    } else if (biome === 12) {
      // Bamboo Jungle: rolling moss hills
      rawHeight = 14.8 + baseHills * 5.6 + detail * 0.65;
    } else if (biome === 13) {
      // Crimson Badlands: dramatic stepped red clay mesas
      rawHeight = 18.2 + Math.round((baseHills * 11.5) / 2.5) * 2.5 + detail * 0.4;
    } else if (biome === 14) {
      // Volcanic Basalt: rugged obsidian/basalt peaks & glowing magma fissures
      const ridge = 1 - Math.abs(this.nHeight.fbm(x * 0.03 + 3.7, z * 0.03 - 6.1, 2) * 2 - 1);
      rawHeight = 15.6 + Math.pow(ridge, 1.3) * 10.5 + detail * 0.7;
    } else if (biome === 15) {
      // Deep Ocean: broad, deep ocean floor (depth 7..10 blocks below WATER_Y=12)
      const trench = this.nHeight.fbm(x * 0.032 + 12.1, z * 0.032 - 8.4, 2);
      const reefBump = this.nOre.value2D(x * 0.09, z * 0.09) > 0.7 ? 1.4 : 0;
      const shoreBlend = Math.min(1, Math.max(0, (oceanField - 0.545) / 0.05));
      const oceanBed = 1.6 + trench * 2.1 + reefBump;
      rawHeight = 12.2 * (1 - shoreBlend) + oceanBed * shoreBlend;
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
    const { biome } = this.sampleRawClimate(Math.floor(x), Math.floor(z));
    if (biome === 1) return 'Mountain';
    if (biome === 2) return 'Sandy Cove';
    if (biome === 3) return 'Herobrine';
    if (biome === 4) return 'Cherry Blossom';
    if (biome === 5) return 'Swamp';
    if (biome === 6) return 'Mushroom Island';
    if (biome === 7) return 'Snowy Tundra';
    if (biome === 8) return 'Desert';
    if (biome === 9) return 'Mesa Canyon';
    if (biome === 10) return 'Jungle';
    if (biome === 11) return 'Azure Plains';
    if (biome === 12) return 'Bamboo Jungle';
    if (biome === 13) return 'Crimson Badlands';
    if (biome === 14) return 'Volcanic Basalt';
    if (biome === 15) return 'Deep Ocean';
    return 'Oak Forest';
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
      this.getBiomeAt(tx + 16, tz) === target &&
      this.getBiomeAt(tx - 16, tz) === target &&
      this.getBiomeAt(tx, tz + 16) === target &&
      this.getBiomeAt(tx, tz - 16) === target;

    if (isInteriorMatch(startX, startZ)) {
      const sy = this.getSurfaceY(startX, startZ);
      return { x: startX + 0.5, y: sy + 0.2, z: startZ + 0.5 };
    }

    // Radial spiral scan across huge continent-scale climate field
    for (let r = 48; r <= 7200; r += 64) {
      const steps = Math.max(18, Math.min(72, Math.round((r * Math.PI * 2) / 80)));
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

    for (let r = 24; r <= 4000; r += 32) {
      for (let i = 0; i < 32; i++) {
        const ang = (i / 32) * Math.PI * 2;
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

    // Keep settlements on dry, buildable terrain
    const baseY = Math.max(WATER_Y + 1, Math.min(WORLD_Y - 18, surfaceY));
    if (!isOriginRegion && (surfaceY < WATER_Y || surfaceY >= WORLD_Y - 16 || biome === 14 || biome === 15)) {
      return null;
    }

    let type: SettlementType;
    if (isOriginRegion) {
      type = 'village';
    } else if (biome === 6 || biome === 7) {
      type = h > 0.35 ? 'pyramid' : 'tower';
    } else if (biome === 1 || h > 0.84) {
      type = 'castle';
    } else if (h > 0.70) {
      type = 'tower';
    } else if (h > 0.56) {
      type = 'tavern';
    } else if (h > 0.42) {
      type = 'shrine';
    } else if (h > 0.24 && (biome === 11 || biome === 0 || biome === 4)) {
      type = 'windmill';
    } else {
      type = 'village';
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
    if (biome === 1 && y >= 4 && y <= 22 && oreB > 0.915) return BlockId.EMERALD_ORE;
    if (y <= 16 && oreA > 0.88 && oreB >= 0.34 && oreB <= 0.52) return BlockId.GOLD_ORE;
    if (y <= 24 && oreA > 0.835) return BlockId.IRON_ORE;
    if (y >= 7 && y <= 28 && oreB > 0.865) return BlockId.COPPER_ORE;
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
          } else if (biome === 1) {
            if (
              y === surfaceY &&
              surfaceY < 22 &&
              this.nOre.value2D(x * 0.3, z * 0.3) > 0.72
            ) {
              block = BlockId.COBBLESTONE;
            } else if (
              y === surfaceY &&
              surfaceY >= 24 &&
              this.nOre.value2D(x * 0.18 + 2.1, z * 0.18 - 1.4) > 0.74
            ) {
              block = BlockId.ANDESITE;
            } else if (y >= surfaceY - 1 && surfaceY >= 22) {
              block = BlockId.STONE;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 2) {
            if (y >= surfaceY - 2) block = BlockId.SAND;
            else if (y >= surfaceY - 4) block = BlockId.DIRT;
            else block = this.pickUndergroundBlock(x, y, z, biome);
          } else if (biome === 3) {
            // Herobrine biome: grass/dirt with occasional cobble & coarse dirt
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
          } else if (biome === 5) {
            // Swamp strata: mud basins, clay beds & grassy banks
            if (y === surfaceY) {
              const mudPatch = this.nOre.value2D(x * 0.28 + 3.4, z * 0.28 - 2.1);
              block =
                surfaceY < WATER_Y && mudPatch > 0.72
                  ? BlockId.CLAY
                  : surfaceY <= WATER_Y || mudPatch > 0.62
                    ? BlockId.MUD
                    : BlockId.GRASS;
            } else if (y >= surfaceY - 3) {
              block = surfaceY <= WATER_Y + 1 ? BlockId.MUD : BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 6) {
            // Mushroom Island strata: purple-gray Mycelium turf
            if (y === surfaceY) {
              block = surfaceY <= WATER_Y ? BlockId.DIRT : BlockId.MYCELIUM;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 7) {
            // Snowy Tundra: crisp Snow cap right down to frozen shorelines
            if (y === surfaceY) {
              block = surfaceY < WATER_Y ? BlockId.GRAVEL : BlockId.SNOW;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 8) {
            // Desert: deep Sand over Sandstone strata
            if (y >= surfaceY - 2) block = BlockId.SAND;
            else if (y >= surfaceY - 6) block = BlockId.SANDSTONE;
            else block = this.pickUndergroundBlock(x, y, z, biome);
          } else if (biome === 9) {
            // Mesa Canyon: Red Sand surface & banded Terracotta / Sandstone cliffs
            if (y === surfaceY && surfaceY <= 23) {
              block = BlockId.RED_SAND;
            } else if (y >= surfaceY - 10) {
              const band = floorMod(y + Math.floor(Math.sin(x * 0.06 + z * 0.06) * 1.4), 5);
              block = band === 0 ? BlockId.SANDSTONE : band === 3 ? BlockId.RED_SAND : BlockId.TERRACOTTA;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 11) {
            // Azure Plains: lush emerald Meadow Grass turf over rich Dirt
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
          } else if (biome === 12) {
            // Bamboo Jungle: rich Moss turf over Dirt
            if (y === surfaceY) {
              block = surfaceY <= WATER_Y ? BlockId.SAND : BlockId.MOSS_BLOCK;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 13) {
            // Crimson Badlands: layered Red Terracotta & Red Sand cliffs
            if (y >= surfaceY - 10) {
              const band = floorMod(y + Math.floor(Math.sin(x * 0.08 - z * 0.07) * 1.5), 4);
              block = band === 0 ? BlockId.RED_SAND : band === 2 ? BlockId.TERRACOTTA : BlockId.RED_TERRACOTTA;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 14) {
            // Volcanic Basalt: Basalt spires, Obsidian crust & glowing Magma fissures
            const lavaNoise = this.nOre.value2D(x * 0.24 + y * 0.14, z * 0.24 - y * 0.12);
            if (y === surfaceY) {
              block = lavaNoise > 0.78 ? BlockId.MAGMA_BLOCK : lavaNoise > 0.62 ? BlockId.OBSIDIAN : BlockId.BASALT;
            } else if (y >= surfaceY - 4) {
              block = lavaNoise > 0.74 ? BlockId.OBSIDIAN : BlockId.BASALT;
            } else {
              block = this.pickUndergroundBlock(x, y, z, biome);
            }
          } else if (biome === 15) {
            // Deep Ocean seafloor: Prismarine, Sand & Gravel
            const seaPatch = this.nOre.value2D(x * 0.18 + 4.3, z * 0.18 - 2.7);
            if (y === surfaceY) {
              block = seaPatch > 0.68 ? BlockId.PRISMARINE : seaPatch > 0.34 ? BlockId.SAND : BlockId.GRAVEL;
            } else if (y >= surfaceY - 2) {
              block = seaPatch > 0.58 ? BlockId.PRISMARINE : BlockId.SAND;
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

        if (surfaceY < WATER_Y) {
          for (let y = surfaceY + 1; y <= WATER_Y; y++) {
            // Freeze top water layer into Glacier Ice in Snowy Tundra
            if (biome === 7 && y === WATER_Y) {
              data[this.localIdx(lx, y, lz)] = BlockId.ICE;
            } else {
              data[this.localIdx(lx, y, lz)] = BlockId.WATER;
            }
          }
          // Floating lily pads on Swamp water pools
          if (
            biome === 5 &&
            WATER_Y + 1 < WORLD_Y &&
            this.nTree.hash(x * 13 + 5, z * 17 - 3) > 0.91
          ) {
            data[this.localIdx(lx, WATER_Y + 1, lz)] = BlockId.LILY_PAD;
          }
          // Coral Reefs & glowing Sea Lanterns inside Deep Ocean
          if (biome === 15 && surfaceY <= WATER_Y - 3) {
            const reefRoll = this.nTree.hash(x * 23 + 11, z * 31 - 7);
            if (reefRoll > 0.945 && surfaceY + 2 < WATER_Y) {
              const reefH = reefRoll > 0.98 ? 2 : 1;
              for (let dy = 1; dy <= reefH; dy++) {
                data[this.localIdx(lx, surfaceY + dy, lz)] =
                  reefRoll > 0.992 && dy === reefH ? BlockId.SEA_LANTERN : BlockId.CORAL_BLOCK;
              }
            }
          }
        }

        // Lush wildflower clusters blooming across Azure Plains (and gentle scattered flowers in Oak/Cherry)
        if (
          surfaceY >= WATER_Y &&
          surfaceY + 1 < WORLD_Y &&
          (biome === 11 || biome === 0 || biome === 4)
        ) {
          const patchNoise = this.nTree.value2D(x * 0.085 + 2.3, z * 0.085 - 4.1);
          const flowerRoll = this.nTree.hash(x * 29 + 7, z * 37 - 11);
          const threshold = biome === 11 ? (patchNoise > 0.52 ? 0.78 : 0.94) : 0.975;
          if (flowerRoll > threshold) {
            const typeRoll = this.nTree.hash(x * 13 - 5, z * 19 + 3);
            let flowerId = BlockId.BLUE_FLOWER;
            if (biome === 11) {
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

        const density = this.nTree.value2D(tx * 0.17, tz * 0.17);
        const { biome, surfaceY } = this.getColumnProfile(tx, tz);
        if (surfaceY >= WORLD_Y - 10) continue;

        // Mushroom Island (6): Giant Red & Brown Mushrooms
        if (biome === 6) {
          if (surfaceY <= WATER_Y || density <= 0.45) continue;
          const isRed = this.nTree.hash(tx * 7 + 3, tz * 11 - 5) > 0.48;
          const capBlock = isRed ? BlockId.RED_MUSHROOM_BLOCK : BlockId.BROWN_MUSHROOM_BLOCK;
          const stemHeight = 4 + Math.floor(this.nTree.value2D(tx * 1.3, tz * 1.3) * 3);
          const baseY = surfaceY + 1;

          if (
            tx >= startX &&
            tx < startX + CHUNK_SIZE &&
            tz >= startZ &&
            tz < startZ + CHUNK_SIZE
          ) {
            const lx = tx - startX;
            const lz = tz - startZ;
            for (let y = 0; y < stemHeight; y++) {
              if (baseY + y < WORLD_Y) {
                data[this.localIdx(lx, baseY + y, lz)] = BlockId.MUSHROOM_STEM;
              }
            }
          }

          if (isRed) {
            // Domed red mushroom cap: 3x3 top + hollow 5x5 skirt layers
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
            // Broad flat brown mushroom cap: 5x5 canopy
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

        // Desert (8) & Mesa Canyon (9): Cactus pillars
        if (biome === 8 || biome === 9) {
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
              if (surfaceY + y < WORLD_Y) {
                data[this.localIdx(lx, surfaceY + y, lz)] = BlockId.CACTUS;
              }
            }
          }
          continue;
        }

        // Snowy Tundra (7): Solid layered spruce pines with grounded snow cap
        if (biome === 7) {
          if (surfaceY <= WATER_Y + 1 || density <= 0.62) continue;
          const trunkH = 5 + Math.floor(this.nTree.hash(tx * 19, tz * 23) * 2);
          const baseY = surfaceY + 1;
          if (
            tx >= startX &&
            tx < startX + CHUNK_SIZE &&
            tz >= startZ &&
            tz < startZ + CHUNK_SIZE
          ) {
            const lx = tx - startX;
            const lz = tz - startZ;
            for (let y = 0; y < trunkH; y++) {
              if (baseY + y < WORLD_Y) data[this.localIdx(lx, baseY + y, lz)] = BlockId.SPRUCE_LOG;
            }
          }
          const tiers: Array<{ dy: number; rad: number; cutCorners: boolean; snow: boolean }> = [
            { dy: -3, rad: 2, cutCorners: true, snow: false },
            { dy: -2, rad: 1, cutCorners: false, snow: false },
            { dy: -1, rad: 1, cutCorners: true, snow: false },
            { dy: 0, rad: 0, cutCorners: false, snow: false },
            { dy: 1, rad: 0, cutCorners: false, snow: true },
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
                if (dx === 0 && dz === 0 && tier.dy < 0) continue;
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

        // Bamboo Jungle (12): tall Bamboo stalks (6-12 blocks high)
        if (biome === 12) {
          if (
            surfaceY > WATER_Y &&
            density > 0.30 &&
            tx >= startX &&
            tx < startX + CHUNK_SIZE &&
            tz >= startZ &&
            tz < startZ + CHUNK_SIZE
          ) {
            const lx = tx - startX;
            const lz = tz - startZ;
            const bambooH = 6 + Math.floor(this.nTree.hash(tx * 29 + 3, tz * 17 - 9) * 7);
            for (let y = 1; y <= bambooH; y++) {
              if (surfaceY + y < WORLD_Y) {
                data[this.localIdx(lx, surfaceY + y, lz)] = BlockId.BAMBOO;
              }
            }
          }
          continue;
        }

        // Swamp (5) allows trees on mudbanks right down to WATER_Y
        const minSurface = biome === 5 ? WATER_Y : WATER_Y + 2;
        if (surfaceY < minSurface) continue;
        if (biome !== 0 && biome !== 3 && biome !== 4 && biome !== 5 && biome !== 10 && biome !== 11) continue;

        const minDensity =
          biome === 11 ? 0.68 : biome === 10 ? 0.28 : biome === 3 ? 0.34 : biome === 4 ? 0.42 : biome === 5 ? 0.46 : 0.4;
        if (density <= minDensity) continue;

        const isHerobrine = biome === 3;
        const isCherry = biome === 4;
        const isSwamp = biome === 5;
        const isJungle = biome === 10;
        const isAzure = biome === 11;
        const isBirch =
          !isHerobrine &&
          !isCherry &&
          !isSwamp &&
          !isJungle &&
          !isAzure &&
          this.nTree.value2D(tx * 0.31 + 5, tz * 0.31) > 0.62;

        const logId = isCherry || isAzure
          ? BlockId.CHERRY_LOG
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

        const trunkHeight = isJungle
          ? 7 + Math.floor(this.nTree.value2D(tx, tz) * 4)
          : isCherry || isAzure
            ? 5 + Math.floor(this.nTree.value2D(tx, tz) * 2)
            : isBirch
              ? 5 + Math.floor(this.nTree.value2D(tx, tz) * 2)
              : 4 + Math.floor(this.nTree.value2D(tx, tz) * 2);

        const baseY = surfaceY + 1;
        // Write trunk blocks inside this chunk
        if (
          tx >= startX &&
          tx < startX + CHUNK_SIZE &&
          tz >= startZ &&
          tz < startZ + CHUNK_SIZE
        ) {
          const lx = tx - startX;
          const lz = tz - startZ;
          for (let y = 0; y < trunkHeight; y++) {
            if (baseY + y < WORLD_Y) {
              data[this.localIdx(lx, baseY + y, lz)] = logId;
            }
          }
        }

        // Herobrine biome: NO leaves on oak trees!
        if (isHerobrine) continue;

        // Write canopy leaves clipped to this chunk
        const crownStart = baseY + trunkHeight - 2;
        const crownTop = baseY + trunkHeight + 1;
        const maxRad = isCherry || isAzure || isSwamp || isJungle ? 3 : 2;
        for (let y = crownStart; y <= crownTop; y++) {
          if (y < 0 || y >= WORLD_Y) continue;
          const radius = y === crownTop ? (isCherry || isAzure || isJungle ? 2 : 1) : maxRad;
          for (let dz = -radius; dz <= radius; dz++) {
            const wz = tz + dz;
            if (wz < startZ || wz >= startZ + CHUNK_SIZE) continue;
            for (let dx = -radius; dx <= radius; dx++) {
              const wx = tx + dx;
              if (wx < startX || wx >= startX + CHUNK_SIZE) continue;
              if (dx === 0 && dz === 0 && y < baseY + trunkHeight) continue;
              const dist = Math.abs(dx) + Math.abs(dz);
              if (
                radius >= 2 &&
                dist >= radius * 2 - 1 &&
                this.nTree.value2D(wx, wz + y) < 0.72
              )
                continue;
              if (y === crownTop && dist > (isCherry || isAzure || isJungle ? 2 : 1)) continue;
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
              // Swamp & Jungle drooping leaf vines on canopy perimeter
              if (
                (isSwamp || isJungle) &&
                y === crownStart &&
                Math.max(Math.abs(dx), Math.abs(dz)) >= 2 &&
                this.nTree.hash(wx * 3, wz * 5) > (isJungle ? 0.56 : 0.62)
              ) {
                const vineLen = isJungle ? 3 : 2;
                for (let drop = 1; drop <= vineLen; drop++) {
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
        const radius = s.type === 'castle' ? 20 : s.type === 'village' ? 21 : 12;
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

    if (type === 'village') {
      const logId =
        biome === 7 ? BlockId.SPRUCE_LOG :
        biome === 4 || biome === 11 ? BlockId.CHERRY_LOG :
        biome === 8 ? BlockId.SANDSTONE :
        biome === 5 || biome === 10 ? BlockId.DARK_OAK_LOG :
        BlockId.OAK_LOG;
      const plankId =
        biome === 7 ? BlockId.SPRUCE_PLANKS :
        biome === 4 || biome === 11 ? BlockId.CHERRY_PLANKS :
        biome === 8 ? BlockId.CHISELED_SANDSTONE :
        biome === 5 || biome === 10 ? BlockId.DARK_OAK_PLANKS :
        BlockId.OAK_PLANKS;
      const roofId =
        biome === 7 ? BlockId.SPRUCE_PLANKS :
        biome === 11 ? BlockId.DARK_OAK_PLANKS :
        biome === 4 ? BlockId.CHERRY_PLANKS :
        biome === 8 ? BlockId.SANDSTONE :
        BlockId.SPRUCE_PLANKS;

      // Crossroad dirt/gravel paths + lantern lamp posts
      for (let d = -18; d <= 18; d++) {
        for (let t = -1; t <= 1; t++) {
          const pathBlock = Math.abs(t) === 1 && (d & 3) === 0 ? BlockId.GRAVEL : BlockId.DIRT_PATH;
          setW(cx0 + d, baseY, cz0 + t, pathBlock);
          fillGroundTo(cx0 + d, cz0 + t, baseY, BlockId.DIRT);
          clearAbove(cx0 + d, cz0 + t, baseY + 1, baseY + 6);
          setW(cx0 + t, baseY, cz0 + d, pathBlock);
          fillGroundTo(cx0 + t, cz0 + d, baseY, BlockId.DIRT);
          clearAbove(cx0 + t, cz0 + d, baseY + 1, baseY + 6);
        }
      }
      // Street lanterns
      const lampPos: Array<[number, number]> = [[-6, -2], [6, -2], [-2, 6], [2, -6], [12, 2], [-12, -2]];
      for (const [lx, lz] of lampPos) {
        setW(cx0 + lx, baseY + 1, cz0 + lz, BlockId.COBBLESTONE);
        setW(cx0 + lx, baseY + 2, cz0 + lz, logId);
        setW(cx0 + lx, baseY + 3, cz0 + lz, logId);
        setW(cx0 + lx, baseY + 4, cz0 + lz, BlockId.LANTERN);
      }

      // Central village well + bell
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          setW(cx0 + dx, baseY, cz0 + dz, BlockId.COBBLESTONE);
          fillGroundTo(cx0 + dx, cz0 + dz, baseY, BlockId.COBBLESTONE);
          clearAbove(cx0 + dx, cz0 + dz, baseY + 1, baseY + 6);
          const isRim = Math.abs(dx) === 2 || Math.abs(dz) === 2;
          if (!isRim) {
            setW(cx0 + dx, baseY, cz0 + dz, BlockId.WATER);
          } else if (Math.abs(dx) === 2 && Math.abs(dz) === 2) {
            setW(cx0 + dx, baseY + 1, cz0 + dz, BlockId.COBBLESTONE);
            setW(cx0 + dx, baseY + 2, cz0 + dz, logId);
            setW(cx0 + dx, baseY + 3, cz0 + dz, logId);
          } else {
            setW(cx0 + dx, baseY + 1, cz0 + dz, BlockId.MOSSY_COBBLESTONE);
          }
          setW(cx0 + dx, baseY + 4, cz0 + dz, roofId);
        }
      }
      setW(cx0, baseY + 3, cz0, BlockId.BELL);

      // 3 Village cottages + Blacksmith Forge
      stampHouse(cx0 - 11, cz0 - 10, 7, 6, 3, logId, plankId, roofId, 'south', true, true, true);
      stampHouse(cx0 + 5, cz0 - 10, 7, 6, 3, logId, plankId, roofId, 'south', true, true, false);
      stampHouse(cx0 - 11, cz0 + 5, 7, 6, 3, logId, plankId, roofId, 'north', false, true, true);

      // Blacksmith forge (NE/SE corner)
      for (let dz = 4; dz <= 10; dz++) {
        for (let dx = 4; dx <= 11; dx++) {
          const wx = cx0 + dx;
          const wz = cz0 + dz;
          clearAbove(wx, wz, baseY + 1, baseY + 7);
          setW(wx, baseY, wz, BlockId.COBBLESTONE);
          fillGroundTo(wx, wz, baseY, BlockId.COBBLESTONE);
          const isBack = dx === 11 || dz === 10;
          if (isBack) {
            for (let y = 1; y <= 3; y++) setW(wx, baseY + y, wz, pickMedievalBrick(wx, y, wz));
          }
          setW(wx, baseY + 4, wz, BlockId.STONE_BRICKS);
        }
      }
      setW(cx0 + 4, baseY + 1, cz0 + 4, BlockId.COBBLESTONE);
      setW(cx0 + 4, baseY + 2, cz0 + 4, logId);
      setW(cx0 + 4, baseY + 3, cz0 + 4, logId);
      setW(cx0 + 9, baseY + 1, cz0 + 8, BlockId.GLOWSTONE);
      setW(cx0 + 9, baseY + 2, cz0 + 8, BlockId.IRON_BARS);
      setW(cx0 + 6, baseY + 1, cz0 + 9, BlockId.CHEST);
      setW(cx0 + 5, baseY + 1, cz0 + 9, BlockId.BARREL);
      setW(cx0 + 10, baseY + 5, cz0 + 9, BlockId.COBBLESTONE);
      setW(cx0 + 10, baseY + 6, cz0 + 9, BlockId.COBBLESTONE);
      setW(cx0 + 5, baseY + 1, cz0 + 5, BlockId.LANTERN);

      // Village Farm Plot (SW outside road)
      for (let dz = 12; dz <= 17; dz++) {
        for (let dx = -10; dx <= -3; dx++) {
          const wx = cx0 + dx;
          const wz = cz0 + dz;
          fillGroundTo(wx, wz, baseY, BlockId.DIRT);
          clearAbove(wx, wz, baseY + 1, baseY + 4);
          const border = dx === -10 || dx === -3 || dz === 12 || dz === 17;
          if (border) {
            setW(wx, baseY, wz, logId);
          } else if (dx === -6 || dx === -7) {
            setW(wx, baseY, wz, BlockId.WATER);
          } else {
            setW(wx, baseY, wz, BlockId.FARMLAND);
            setW(wx, baseY + 1, wz, BlockId.WHEAT_CROP);
          }
        }
      }
      // Hay bales, pumpkins & melons
      setW(cx0 - 12, baseY + 1, cz0 + 13, BlockId.HAY_BALE);
      setW(cx0 - 12, baseY + 1, cz0 + 14, BlockId.HAY_BALE);
      setW(cx0 - 12, baseY + 2, cz0 + 13, BlockId.HAY_BALE);
      setW(cx0 - 1, baseY + 1, cz0 + 13, BlockId.PUMPKIN);
      setW(cx0 - 1, baseY + 1, cz0 + 15, BlockId.MELON);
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

    const nearStarterLandmark = cx === 1 && cz === 0;
    // Checkerboard spacing + rare 1.8% roll stops chaotic block/structure spam
    if (!nearStarterLandmark) {
      if (floorMod(cx, 2) !== 0 || floorMod(cz, 2) !== 0) return;
      const structRoll = this.nTree.hash(cx * 31 + 7, cz * 31 - 13);
      if (structRoll > 0.018) return;
    }

    const centerX = startX + 8;
    const centerZ = startZ + 8;
    const { biome, surfaceY } = this.getColumnProfile(centerX, centerZ);
    const isSwamp = biome === 5;
    if ((!isSwamp && surfaceY <= WATER_Y) || surfaceY >= WORLD_Y - 12) return;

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
