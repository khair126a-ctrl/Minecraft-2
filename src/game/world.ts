import * as THREE from 'three';
import { ATLAS_TILES_PER_ROW, FaceDir, getBlockTile, TileIndex } from './textures';
import { BiomeType, BLOCK_DEFS, BlockId, NullableSlot } from './types';

export const CHUNK_SIZE = 16;
export const WORLD_Y = 48;
export const WATER_Y = 12;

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

class SeededNoise {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  public hash(ix: number, iz: number): number {
    const n = Math.sin(ix * 127.1 + iz * 311.7 + this.seed * 19.19) * 43758.5453;
    return n - Math.floor(n);
  }

  public value2D(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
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

export const BIOME_CELL_SIZE = 512;

export function chestKey(x: number, y: number, z: number): string {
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

  private readonly nHeight: SeededNoise;
  private readonly nBiome: SeededNoise;
  private readonly nOre: SeededNoise;
  private readonly nTree: SeededNoise;

  constructor(
    seed = 4219,
    restoredChunks?: Array<{ key: string; data: Uint8Array }>,
    restoredChests?: Array<{ key: string; slots: NullableSlot[] }>
  ) {
    this.seed = seed;
    this.nHeight = new SeededNoise(seed);
    this.nBiome = new SeededNoise(seed + 137);
    this.nOre = new SeededNoise(seed + 503);
    this.nTree = new SeededNoise(seed + 911);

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

  private getColumnProfile(x: number, z: number): {
    biome: number;
    surfaceY: number;
  } {
    // Huge organic domain-warped biome zones (~512-block regions)
    const warpX = (this.nBiome.fbm(x * 0.0032 + 3.1, z * 0.0032 - 1.7, 2) - 0.5) * 135;
    const warpZ = (this.nBiome.fbm(x * 0.0032 - 5.2, z * 0.0032 + 2.4, 2) - 0.5) * 135;
    const cellX = Math.floor((x + warpX) / BIOME_CELL_SIZE);
    const cellZ = Math.floor((z + warpZ) / BIOME_CELL_SIZE);

    let biome = 0; // 0: Oak Forest, 1: Mountain, 2: Sandy Cove, 3: Herobrine, 4: Cherry Blossom
    const distToSpawn = Math.hypot(x - 8, z - 8);
    if (distToSpawn < 36 || (cellX === 0 && cellZ === 0)) {
      biome = 0;
    } else {
      const h = this.nBiome.hash(cellX, cellZ);
      if (h < 0.02) biome = 3; // Herobrine (~2% ultra-rare)
      else if (h < 0.34) biome = 0; // Oak Forest
      else if (h < 0.60) biome = 4; // Cherry Blossom
      else if (h < 0.82) biome = 1; // Mountain
      else biome = 2; // Sandy Cove
    }

    const baseHills = this.nHeight.fbm(x * 0.028, z * 0.028, 4);
    const detail = this.nHeight.fbm(x * 0.085, z * 0.085, 2) * 3.5;

    let height = 14 + baseHills * 9.5 + detail;
    if (biome === 1) {
      // Mountain: towering ridged peaks ONLY (no flat valleys)
      const ridge1 = 1 - Math.abs(this.nHeight.fbm(x * 0.022 + 7.1, z * 0.022 - 3.3, 3) * 2 - 1);
      const ridge2 = 1 - Math.abs(this.nHeight.fbm(x * 0.055 - 1.4, z * 0.055 + 4.9, 2) * 2 - 1);
      height = 21 + Math.pow(ridge1, 1.15) * 16 + ridge2 * 5.5;
    } else if (biome === 2) {
      const coveWave = this.nBiome.fbm(x * 0.024 - 2.1, z * 0.024 + 5.7, 3);
      height = 9.5 + baseHills * 5.2 - (coveWave > 0.54 ? (coveWave - 0.54) * 10 : 0);
    } else if (biome === 3) {
      // Herobrine: slightly eerie rolling hillocks
      height = 14.5 + baseHills * 8 + detail * 0.9;
    } else if (biome === 4) {
      // Cherry Blossom: scenic sunlit rolling grove
      height = 15 + baseHills * 8.5 + detail * 0.7;
    }

    if (distToSpawn < 10) {
      const t = Math.max(0, 1 - distToSpawn / 10);
      height = height * (1 - t) + 16 * t;
    }

    const surfaceY = Math.max(3, Math.min(WORLD_Y - 6, Math.round(height)));
    return { biome, surfaceY };
  }

  public getBiomeAt(x: number, z: number): BiomeType {
    const { biome } = this.getColumnProfile(Math.floor(x), Math.floor(z));
    if (biome === 1) return 'Mountain';
    if (biome === 2) return 'Sandy Cove';
    if (biome === 3) return 'Herobrine';
    if (biome === 4) return 'Cherry Blossom';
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
      this.getBiomeAt(tx + 12, tz) === target &&
      this.getBiomeAt(tx - 12, tz) === target &&
      this.getBiomeAt(tx, tz + 12) === target &&
      this.getBiomeAt(tx, tz - 12) === target;

    if (isInteriorMatch(startX, startZ)) {
      const sy = this.getSurfaceY(startX, startZ);
      return { x: startX + 0.5, y: sy + 0.2, z: startZ + 0.5 };
    }

    // Fast macro-cell center search outward (handles huge ~512-block biomes & 2% ultra-rare Herobrine)
    const originCellX = Math.floor(startX / BIOME_CELL_SIZE);
    const originCellZ = Math.floor(startZ / BIOME_CELL_SIZE);
    for (let ring = 0; ring <= 24; ring++) {
      for (let dz = -ring; dz <= ring; dz++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
          const cx = originCellX + dx;
          const cz = originCellZ + dz;
          const tx = cx * BIOME_CELL_SIZE + Math.floor(BIOME_CELL_SIZE * 0.5);
          const tz = cz * BIOME_CELL_SIZE + Math.floor(BIOME_CELL_SIZE * 0.5);
          if (isInteriorMatch(tx, tz)) {
            this.ensureChunk(Math.floor(tx / CHUNK_SIZE), Math.floor(tz / CHUNK_SIZE));
            const sy = this.getSurfaceY(tx, tz);
            return { x: tx + 0.5, y: sy + 0.2, z: tz + 0.5 };
          }
        }
      }
    }

    // Fallback spiral scan
    for (let r = 64; r <= 4000; r += 64) {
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

    return {
      x: this.spawnPoint.x,
      y: this.spawnPoint.y,
      z: this.spawnPoint.z,
    };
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

    // 1. Base terrain strata & water
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const z = startZ + lz;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const x = startX + lx;
        const { biome, surfaceY } = this.getColumnProfile(x, z);

        for (let y = 0; y <= surfaceY; y++) {
          let block = BlockId.STONE;

          if (y === 0) {
            block = BlockId.STONE;
          } else if (biome === 1) {
            const oreVal = this.nOre.value2D(x * 0.45 + y * 0.7, z * 0.45 - y * 0.3);
            const diaVal = this.nOre.value2D(x * 0.71 - y * 0.4, z * 0.71 + y * 0.5);
            if (y >= 2 && y <= 14 && y < surfaceY - 2 && diaVal > 0.915) {
              block = BlockId.DIAMOND_ORE;
            } else if (y < surfaceY - 1 && oreVal > 0.80) {
              block = y > 16 && oreVal > 0.90 ? BlockId.IRON_ORE : BlockId.COAL_ORE;
            } else if (
              y === surfaceY &&
              surfaceY < 22 &&
              this.nOre.value2D(x * 0.3, z * 0.3) > 0.72
            ) {
              block = BlockId.COBBLESTONE;
            } else {
              block = BlockId.STONE;
            }
          } else if (biome === 2) {
            if (y >= surfaceY - 2) block = BlockId.SAND;
            else if (y >= surfaceY - 4) block = BlockId.DIRT;
            else {
              const diaVal = this.nOre.value2D(x * 0.71 - y * 0.4, z * 0.71 + y * 0.5);
              block = y >= 2 && y <= 12 && diaVal > 0.92 ? BlockId.DIAMOND_ORE : BlockId.STONE;
            }
          } else if (biome === 3) {
            // Herobrine biome: grass/dirt with occasional cobble & coal patches
            if (y === surfaceY) {
              const eerie = this.nOre.value2D(x * 0.25, z * 0.25);
              block =
                surfaceY <= WATER_Y + 1
                  ? BlockId.SAND
                  : eerie > 0.78
                    ? BlockId.COBBLESTONE
                    : BlockId.GRASS;
            } else if (y >= surfaceY - 3) {
              block = BlockId.DIRT;
            } else {
              const oreVal = this.nOre.value2D(x * 0.5 + y * 0.6, z * 0.5 + y * 0.4);
              const diaVal = this.nOre.value2D(x * 0.71 - y * 0.4, z * 0.71 + y * 0.5);
              if (y >= 2 && y <= 14 && diaVal > 0.915) block = BlockId.DIAMOND_ORE;
              else block = oreVal > 0.83 ? BlockId.COAL_ORE : BlockId.STONE;
            }
          } else {
            if (y === surfaceY) {
              block = surfaceY <= WATER_Y + 1 ? BlockId.SAND : BlockId.GRASS;
            } else if (y >= surfaceY - 3) {
              block = surfaceY <= WATER_Y + 1 ? BlockId.SAND : BlockId.DIRT;
            } else {
              const oreVal = this.nOre.value2D(x * 0.5 + y * 0.6, z * 0.5 + y * 0.4);
              const diaVal = this.nOre.value2D(x * 0.71 - y * 0.4, z * 0.71 + y * 0.5);
              if (y >= 2 && y <= 14 && diaVal > 0.918) {
                block = BlockId.DIAMOND_ORE;
              } else if (oreVal > 0.84) {
                block = y < 10 ? BlockId.IRON_ORE : BlockId.COAL_ORE;
              } else {
                block = BlockId.STONE;
              }
            }
          }

          data[this.localIdx(lx, y, lz)] = block;
        }

        if (surfaceY < WATER_Y) {
          for (let y = surfaceY + 1; y <= WATER_Y; y++) {
            data[this.localIdx(lx, y, lz)] = BlockId.WATER;
          }
        }

        // Surface coal/cobble boulders on Mountain biome
        if (
          biome === 1 &&
          surfaceY > WATER_Y + 2 &&
          surfaceY < WORLD_Y - 5 &&
          floorMod(x, 6) === 0 &&
          floorMod(z, 6) === 0 &&
          this.nOre.value2D(x * 0.4, z * 0.4) > 0.66
        ) {
          data[this.localIdx(lx, surfaceY + 1, lz)] = BlockId.COAL_ORE;
        }
      }
    }

    // 2. Seamless cross-chunk deterministic trees (Oak Forest, Herobrine leafless oaks, Cherry Blossom)
    const minCellX = Math.floor((startX - 4) / 4) * 4;
    const maxCellX = Math.floor((startX + CHUNK_SIZE + 4) / 4) * 4;
    const minCellZ = Math.floor((startZ - 4) / 4) * 4;
    const maxCellZ = Math.floor((startZ + CHUNK_SIZE + 4) / 4) * 4;

    for (let gz = minCellZ; gz <= maxCellZ; gz += 4) {
      for (let gx = minCellX; gx <= maxCellX; gx += 4) {
        const tx = gx + Math.floor(this.nTree.value2D(gx * 0.7, gz * 0.7) * 3);
        const tz = gz + Math.floor(this.nTree.value2D(gx * 0.9 + 11, gz * 0.9) * 3);

        // Keep spawn overlook clearing open
        if (Math.hypot(tx - 8, tz - 8) < 6.5) continue;

        const density = this.nTree.value2D(tx * 0.17, tz * 0.17);
        const { biome, surfaceY } = this.getColumnProfile(tx, tz);
        if (surfaceY <= WATER_Y + 1 || surfaceY >= WORLD_Y - 9) continue;

        // Only Oak Forest (0), Herobrine (3), and Cherry Blossom (4) grow trees (Mountain has none!)
        if (biome !== 0 && biome !== 3 && biome !== 4) continue;
        const minDensity = biome === 3 ? 0.34 : biome === 4 ? 0.42 : 0.4;
        if (density <= minDensity) continue;

        const isHerobrine = biome === 3;
        const isCherry = biome === 4;
        const isBirch =
          !isHerobrine && !isCherry && this.nTree.value2D(tx * 0.31 + 5, tz * 0.31) > 0.62;

        const logId = isCherry
          ? BlockId.CHERRY_LOG
          : isBirch
            ? BlockId.BIRCH_LOG
            : BlockId.OAK_LOG;
        const leafId = isCherry
          ? BlockId.CHERRY_LEAVES
          : isBirch
            ? BlockId.BIRCH_LEAVES
            : BlockId.OAK_LEAVES;

        const trunkHeight = isCherry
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
        const maxRad = isCherry ? 3 : 2;
        for (let y = crownStart; y <= crownTop; y++) {
          if (y < 0 || y >= WORLD_Y) continue;
          const radius = y === crownTop ? (isCherry ? 2 : 1) : maxRad;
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
              if (y === crownTop && dist > (isCherry ? 2 : 1)) continue;
              const idx = this.localIdx(wx - startX, y, wz - startZ);
              if (data[idx] === BlockId.AIR) {
                data[idx] = leafId;
              }
            }
          }
        }
      }
    }

    // 3. Deterministic single-chunk Structures with Loot Chests
    this.tryStampChunkStructure(data, cx, cz, startX, startZ);

    return data;
  }

  private tryStampChunkStructure(
    data: Uint8Array,
    cx: number,
    cz: number,
    startX: number,
    startZ: number
  ): void {
    if (cx === 0 && cz === 0) return;

    const structRoll = this.nTree.hash(cx * 31 + 7, cz * 31 - 13);
    const nearStarterLandmark = Math.abs(cx) <= 1 && Math.abs(cz) <= 1 && cx === 1 && cz === 0;
    if (!nearStarterLandmark && structRoll > 0.085) return;

    const centerX = startX + 8;
    const centerZ = startZ + 8;
    const { biome, surfaceY } = this.getColumnProfile(centerX, centerZ);
    if (surfaceY <= WATER_Y + 1 || surfaceY >= WORLD_Y - 10) return;

    const floorY = surfaceY;
    const setLocal = (lx: number, y: number, lz: number, id: BlockId) => {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 1 || y >= WORLD_Y) {
        return;
      }
      data[this.localIdx(lx, y, lz)] = id;
    };

    // Foundation pad + clear headroom inside [5..10]
    for (let lz = 5; lz <= 10; lz++) {
      for (let lx = 5; lx <= 10; lx++) {
        for (let y = floorY - 2; y < floorY; y++) {
          setLocal(lx, y, lz, BlockId.COBBLESTONE);
        }
        setLocal(lx, floorY, lz, biome === 1 ? BlockId.COBBLESTONE : BlockId.OAK_PLANKS);
        for (let y = floorY + 1; y <= floorY + 5; y++) {
          setLocal(lx, y, lz, BlockId.AIR);
        }
      }
    }

    const kind = Math.floor(this.nOre.hash(cx + 19, cz - 23) * 3);
    if (biome === 1 || kind === 1) {
      // Stone Shrine / Mountain Watchpost
      const pillars: Array<[number, number]> = [
        [5, 5],
        [10, 5],
        [5, 10],
        [10, 10],
      ];
      for (const [px, pz] of pillars) {
        for (let h = 1; h <= 4; h++) {
          setLocal(px, floorY + h, pz, BlockId.COBBLESTONE);
        }
      }
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          if (lx === 5 || lx === 10 || lz === 5 || lz === 10) {
            setLocal(lx, floorY + 4, lz, BlockId.COBBLESTONE);
          } else {
            setLocal(lx, floorY + 4, lz, BlockId.OAK_PLANKS);
          }
        }
      }
      setLocal(7, floorY + 1, 7, BlockId.CHEST);
      setLocal(8, floorY + 1, 7, BlockId.CRAFTING_TABLE);
      setLocal(6, floorY + 1, 8, BlockId.TORCH);
      setLocal(9, floorY + 1, 8, BlockId.TORCH);
    } else {
      // Oak Timber Cabin with doorway on +Z (lz=10, lx=7..8)
      for (let h = 1; h <= 3; h++) {
        for (let lz = 5; lz <= 10; lz++) {
          for (let lx = 5; lx <= 10; lx++) {
            const isCorner = (lx === 5 || lx === 10) && (lz === 5 || lz === 10);
            const isWall = lx === 5 || lx === 10 || lz === 5 || lz === 10;
            if (!isWall) continue;
            // Doorway opening facing +Z
            if (lz === 10 && (lx === 7 || lx === 8) && h <= 2) continue;
            // Windows on side walls at eye height
            if (h === 2 && (lx === 5 || lx === 10) && (lz === 7 || lz === 8)) {
              setLocal(lx, floorY + h, lz, BlockId.GLASS);
            } else {
              setLocal(lx, floorY + h, lz, isCorner ? BlockId.OAK_LOG : BlockId.OAK_PLANKS);
            }
          }
        }
      }
      // Roof
      for (let lz = 5; lz <= 10; lz++) {
        for (let lx = 5; lx <= 10; lx++) {
          setLocal(lx, floorY + 4, lz, BlockId.OAK_PLANKS);
        }
      }
      // Interior chest, crafting table & torch
      setLocal(6, floorY + 1, 6, BlockId.CHEST);
      setLocal(9, floorY + 1, 6, BlockId.CRAFTING_TABLE);
      setLocal(7, floorY + 1, 6, BlockId.TORCH);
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
    maxDist = 5.5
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
        if (blockId !== BlockId.AIR && blockId !== BlockId.WATER) {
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

    const torches: Array<{ x: number; y: number; z: number }> = [];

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
      if (s1 && s2) return 0.58;
      const occ = (s1 ? 1 : 0) + (s2 ? 1 : 0) + (corner ? 1 : 0);
      return 1.0 - occ * 0.13;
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

          if (blockId === BlockId.BED) {
            const h = 0.56;
            const pad = 0.02;
            const x0 = pad;
            const x1 = 1 - pad;
            const z0 = pad;
            const z1 = 1 - pad;
            pushFace(false, x, y, z, [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], [0, 1, 0], TileIndex.BED_TOP, [1, 1, 1, 1], 1.0);
            pushFace(false, x, y, z, [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], [0, -1, 0], TileIndex.OAK_PLANKS, [1, 1, 1, 1], 0.65);
            pushFace(false, x, y, z, [[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], [0, 0, 1], TileIndex.BED_END, [1, 1, 1, 1], 0.92);
            pushFace(false, x, y, z, [[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]], [0, 0, -1], TileIndex.BED_END, [1, 1, 1, 1], 0.92);
            pushFace(false, x, y, z, [[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]], [1, 0, 0], TileIndex.BED_SIDE, [1, 1, 1, 1], 0.86);
            pushFace(false, x, y, z, [[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], [-1, 0, 0], TileIndex.BED_SIDE, [1, 1, 1, 1], 0.86);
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

          const def = BLOCK_DEFS[blockId];
          if (!def) continue;
          const isTrans = def.transparent;
          const isWater = blockId === BlockId.WATER;
          const topY = isWater && fastGet(x, y + 1, z) !== BlockId.WATER ? 0.88 : 1;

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
            const ao: [number, number, number, number] = isTrans
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x - 1, y + 1, z), isSolidOpaque(x, y + 1, z + 1), isSolidOpaque(x - 1, y + 1, z + 1)),
                  vertexAO(isSolidOpaque(x + 1, y + 1, z), isSolidOpaque(x, y + 1, z + 1), isSolidOpaque(x + 1, y + 1, z + 1)),
                  vertexAO(isSolidOpaque(x + 1, y + 1, z), isSolidOpaque(x, y + 1, z - 1), isSolidOpaque(x + 1, y + 1, z - 1)),
                  vertexAO(isSolidOpaque(x - 1, y + 1, z), isSolidOpaque(x, y + 1, z - 1), isSolidOpaque(x - 1, y + 1, z - 1)),
                ];
            pushFace(isTrans, x, y, z, [[0, topY, 1], [1, topY, 1], [1, topY, 0], [0, topY, 0]], [0, 1, 0], faceTile('top'), ao, 1.0);
          }

          if (y > 0 && shouldRenderFace(0, -1, 0)) {
            pushFace(isTrans, x, y, z, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [0, -1, 0], faceTile('bottom'), [1, 1, 1, 1], 0.65);
          }

          if (shouldRenderFace(1, 0, 0)) {
            const ao: [number, number, number, number] = isTrans
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x + 1, y - 1, z), isSolidOpaque(x + 1, y, z + 1), isSolidOpaque(x + 1, y - 1, z + 1)),
                  vertexAO(isSolidOpaque(x + 1, y - 1, z), isSolidOpaque(x + 1, y, z - 1), isSolidOpaque(x + 1, y - 1, z - 1)),
                  vertexAO(isSolidOpaque(x + 1, y + 1, z), isSolidOpaque(x + 1, y, z - 1), isSolidOpaque(x + 1, y + 1, z - 1)),
                  vertexAO(isSolidOpaque(x + 1, y + 1, z), isSolidOpaque(x + 1, y, z + 1), isSolidOpaque(x + 1, y + 1, z + 1)),
                ];
            pushFace(isTrans, x, y, z, [[1, 0, 1], [1, 0, 0], [1, topY, 0], [1, topY, 1]], [1, 0, 0], faceTile('side'), ao, 0.86);
          }

          if (shouldRenderFace(-1, 0, 0)) {
            const ao: [number, number, number, number] = isTrans
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x - 1, y - 1, z), isSolidOpaque(x - 1, y, z - 1), isSolidOpaque(x - 1, y - 1, z - 1)),
                  vertexAO(isSolidOpaque(x - 1, y - 1, z), isSolidOpaque(x - 1, y, z + 1), isSolidOpaque(x - 1, y - 1, z + 1)),
                  vertexAO(isSolidOpaque(x - 1, y + 1, z), isSolidOpaque(x - 1, y, z + 1), isSolidOpaque(x - 1, y + 1, z + 1)),
                  vertexAO(isSolidOpaque(x - 1, y + 1, z), isSolidOpaque(x - 1, y, z - 1), isSolidOpaque(x - 1, y + 1, z - 1)),
                ];
            pushFace(isTrans, x, y, z, [[0, 0, 0], [0, 0, 1], [0, topY, 1], [0, topY, 0]], [-1, 0, 0], faceTile('side'), ao, 0.86);
          }

          if (shouldRenderFace(0, 0, 1)) {
            const ao: [number, number, number, number] = isTrans
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x, y - 1, z + 1), isSolidOpaque(x - 1, y, z + 1), isSolidOpaque(x - 1, y - 1, z + 1)),
                  vertexAO(isSolidOpaque(x, y - 1, z + 1), isSolidOpaque(x + 1, y, z + 1), isSolidOpaque(x + 1, y - 1, z + 1)),
                  vertexAO(isSolidOpaque(x, y + 1, z + 1), isSolidOpaque(x + 1, y, z + 1), isSolidOpaque(x + 1, y + 1, z + 1)),
                  vertexAO(isSolidOpaque(x, y + 1, z + 1), isSolidOpaque(x - 1, y, z + 1), isSolidOpaque(x - 1, y + 1, z + 1)),
                ];
            pushFace(isTrans, x, y, z, [[0, 0, 1], [1, 0, 1], [1, topY, 1], [0, topY, 1]], [0, 0, 1], faceTile('side'), ao, 0.92);
          }

          if (shouldRenderFace(0, 0, -1)) {
            const ao: [number, number, number, number] = isTrans
              ? [1, 1, 1, 1]
              : [
                  vertexAO(isSolidOpaque(x, y - 1, z - 1), isSolidOpaque(x + 1, y, z - 1), isSolidOpaque(x + 1, y - 1, z - 1)),
                  vertexAO(isSolidOpaque(x, y - 1, z - 1), isSolidOpaque(x - 1, y, z - 1), isSolidOpaque(x - 1, y - 1, z - 1)),
                  vertexAO(isSolidOpaque(x, y + 1, z - 1), isSolidOpaque(x - 1, y, z - 1), isSolidOpaque(x - 1, y + 1, z - 1)),
                  vertexAO(isSolidOpaque(x, y + 1, z - 1), isSolidOpaque(x + 1, y, z - 1), isSolidOpaque(x + 1, y + 1, z - 1)),
                ];
            pushFace(isTrans, x, y, z, [[1, 0, 0], [0, 0, 0], [0, topY, 0], [1, topY, 0]], [0, 0, -1], faceTile('side'), ao, 0.92);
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
      torches,
    };
  }
}
