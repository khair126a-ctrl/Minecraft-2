import * as THREE from 'three';
import { soundEngine } from './audio';
import { CustomModMob, getEnabledModMobs, resolveModItemRef } from './modStorage';
import { BLOCK_DEFS, BlockId, ItemId } from './types';
import { CHUNK_SIZE, chunkKey, findCustomDimensionAt, isInNetherCoords, VoxelWorld, WATER_Y } from './world';

export type SpecialMobKind = 'blaze' | 'creeper' | 'skeleton' | 'dimension_boss' | 'villager' | 'wolf' | 'cat' | 'custom';

export interface MobDropItem {
  itemId: ItemId;
  count: number;
}

export interface MobUpdateEvent {
  playerDamage: number;
  attackerName: string;
  explosions: Array<{ x: number; y: number; z: number; radius: number }>;
  enemyProjectiles: Array<{
    kind: 'fireball' | 'arrow';
    origin: THREE.Vector3;
    dir: THREE.Vector3;
    damage: number;
  }>;
}

interface SpecialMobEntity {
  id: string;
  kind: SpecialMobKind;
  name: string;
  chunkKey: string;
  root: THREE.Group;
  orbitGroup?: THREE.Group;
  legs: THREE.Mesh[];
  meshes: THREE.Mesh[];
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  targetYaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackDamage: number;
  behavior: 'passive' | 'neutral' | 'hostile';
  aggro: boolean;
  hurtTimer: number;
  attackCooldown: number;
  fuseTimer: number;
  stateTimer: number;
  walkPhase: number;
  dying: boolean;
  deathTimer: number;
  bossColor: string;
  hoverHeight: number;
  hitRadius: number;
  hitHeight: number;
  customMob?: CustomModMob;
  tamed?: boolean;
  collarMesh?: THREE.Mesh;
  phase2?: boolean;
  shockwaveTimer?: number;
}

export type AnimalKind = 'pig' | 'cow' | 'sheep' | 'zombie' | 'zombified_piglin';
export type MobAIState = 'idle' | 'wander' | 'flee' | 'chase';

export interface AnimalMobEntity {
  id: string;
  type: 'mob';
  kind: AnimalKind;
  active: boolean;
  chunkKey: string;
  spawnChunkKey: string;
  root: THREE.Group;
  head: THREE.Group;
  legs: THREE.Mesh[];
  arms?: THREE.Mesh[];
  woolGroup: THREE.Group | null;
  aggro?: boolean;
  attackCooldown?: number;
  sheared: boolean;
  regrowTimer: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  targetYaw: number;
  aiState: MobAIState;
  stateTimer: number;
  fleeTimer: number;
  hurtTimer: number;
  hp: number;
  maxHp: number;
  dying: boolean;
  deathTimer: number;
  meshes: THREE.Mesh[];
  isHurtMat: boolean;
  walkPhase: number;
  soundCooldown: number;
}

interface TexRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type BoxRegions = [TexRect, TexRect, TexRect, TexRect, TexRect, TexRect];

function applyMobBoxUVs(geo: THREE.BoxGeometry, regions: BoxRegions): void {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const inset = 0.08;
  for (let face = 0; face < 6; face++) {
    const r = regions[face];
    const u0 = (r.x + inset) / 64;
    const u1 = (r.x + r.w - inset) / 64;
    const v1 = 1 - (r.y + inset) / 64;
    const v0 = 1 - (r.y + r.h - inset) / 64;

    const base = face * 4;
    uv.setXY(base + 0, u0, v1);
    uv.setXY(base + 1, u1, v1);
    uv.setXY(base + 2, u0, v0);
    uv.setXY(base + 3, u1, v0);
  }
  uv.needsUpdate = true;
}

function drawMobGrid(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  rows: string[],
  palette: Record<string, string>
): void {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      ctx.fillStyle = palette[ch] || '#ffffff';
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function createMobCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);
  return { canvas, ctx };
}

function createPixelTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function buildPigTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createMobCanvas();
  const P: Record<string, string> = {
    L: '#F6BCC2',
    M: '#F0A4AC',
    S: '#E48D97',
    D: '#D47681',
    W: '#FFFFFF',
    K: '#17171B',
    N: '#5A2229',
    C: '#F7C9CE',
  };

  // Pig body (0,0,16,16)
  drawMobGrid(
    ctx,
    0,
    0,
    [
      'MMLLLLLLLLLLLLMM',
      'MLLLLLLLLLLLLLLM',
      'MLMMMMMMMMMMMMLM',
      'MMMMMMMMMMMMMMMM',
      'MMLLMMMMMMLLMMMM',
      'MMMMMMMMMMMMMMMM',
      'MMMMMMSSMMMMMMMM',
      'MMMMMMMMMMMMSSMM',
      'MMSSMMMMMMMMMMMM',
      'MMMMMMMMMMLLMMMM',
      'MMMMMMMMMMMMMMMM',
      'SSSSMMMMMMMMSSSS',
      'SSSSSSSSSSSSSSSS',
      'SDDDDDDDDDDDDDDS',
      'DDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD',
    ],
    P
  );

  // Pig Face (+Z) at (16,0,8,8) — classic Minecraft outward-set pig eyes
  drawMobGrid(
    ctx,
    16,
    0,
    [
      'MLLLLLLM',
      'MMMMMMMM',
      'MMMMMMMM',
      'KWMMMMWK',
      'MMMMMMMM',
      'SSMMMMSS',
      'SSMMMMSS',
      'DDDDDDDD',
    ],
    P
  );

  // Head sides/top (24,0,8,8)
  drawMobGrid(
    ctx,
    24,
    0,
    [
      'MLLLLLLM',
      'MLMMMMLM',
      'MMMMMMMM',
      'MMMMMMMM',
      'MMSSMMMM',
      'MMMMMMMM',
      'SSSSSSSS',
      'DDDDDDDD',
    ],
    P
  );

  // Snout (32,0,8,8)
  drawMobGrid(
    ctx,
    32,
    0,
    [
      'CCCCCCCC',
      'CLLLLLLC',
      'CLCCCCLC',
      'CNCCCCNC',
      'CNCCCCNC',
      'CLLLLLLC',
      'CSSSSSSC',
      'DDDDDDDD',
    ],
    P
  );

  // Legs (40,0,4,8)
  drawMobGrid(
    ctx,
    40,
    0,
    ['MLLM', 'MMMM', 'MMMM', 'SMMS', 'SSSS', 'SSSS', 'DDDD', 'NNNN'],
    P
  );

  // Tail (48,0,4,4)
  drawMobGrid(ctx, 48, 0, ['DDDD', 'DSSD', 'DSSD', 'DDDD'], P);

  return createPixelTexture(canvas);
}

function buildCowTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createMobCanvas();
  const P: Record<string, string> = {
    B: '#493122',
    D: '#3B271A',
    L: '#593D2B',
    W: '#EFECE6',
    w: '#DED8CE',
    K: '#17171A',
    E: '#FFFFFF',
    M: '#DEC3B4',
    m: '#C8A897',
    N: '#4A3428',
    H: '#CFC6B4',
    h: '#8A8070',
    U: '#EEA5AD',
    u: '#DD8B94',
  };

  // Cow hide with patches (0,0,16,16)
  drawMobGrid(
    ctx,
    0,
    0,
    [
      'BBBBBBBBBBBWWWBB',
      'BLLBBBBBBBBWWWwB',
      'BBWWWWwBBBBBBBBw',
      'BBWWWWwBBBBBBBBB',
      'BBWWWWwBBBLLBBBB',
      'BBBwwwBBBBBBBBBB',
      'BBBBBBBBBBBBBBBB',
      'BBBBBBBBWWWWWWBB',
      'BBBBBBBBWWWWWWwB',
      'BBLLBBBBWWWWWWwB',
      'BBBBBBBBBBwwwBBB',
      'BBBBBBBBBBBBBBBB',
      'BDDDDDDDDDDDDDDB',
      'DDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD',
    ],
    P
  );

  // Cow back/belly (16,0,16,12) + udder (16,12,16,4)
  drawMobGrid(
    ctx,
    16,
    0,
    [
      'BBBBBBBBBBBBBBBB',
      'BBWWWWBBBBBBBBBB',
      'BBWWWWwBBBBLLBBB',
      'BBWWWWwBBBBBBBBB',
      'BBBwwwBBBBBBBBBB',
      'BBBBBBBBBBBWWWBB',
      'BBBBBBBBBBBWWWwB',
      'BBBBBBBBBBBBBBBB',
      'DDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD',
      'UUUUUUUUUUUUUUUU',
      'UuUUUUUuUuUUUUuU',
      'UUUUUUUUUUUUUUUU',
      'uuuuuuuuuuuuuuuu',
    ],
    P
  );

  // Cow Face (+Z) at (32,0,8,8)
  drawMobGrid(
    ctx,
    32,
    0,
    [
      'BWWWBBBB',
      'BWWwBBBB',
      'KEBwBBEK',
      'KBBBBBBK',
      'BBBBBBBB',
      'BBDDDDDB',
      'DDDDDDDD',
      'DDDDDDDD',
    ],
    P
  );

  // Cow head sides (40,0,8,8)
  drawMobGrid(
    ctx,
    40,
    0,
    [
      'BBBBBBBB',
      'BWWwBBBB',
      'BWWwBBBB',
      'BBBBBBBB',
      'BBLLBBBB',
      'BBBBBBBB',
      'DDDDDDDD',
      'DDDDDDDD',
    ],
    P
  );

  // Cow Muzzle (48,0,8,8)
  drawMobGrid(
    ctx,
    48,
    0,
    [
      'MMMMMMMM',
      'MMmMMmMM',
      'MNMMMMNM',
      'MNMMMMNM',
      'MMMMMMMM',
      'mmmmmmmm',
      'mNNNNNNm',
      'mmmmmmmm',
    ],
    P
  );

  // Horns (0,16,4,8)
  drawMobGrid(
    ctx,
    0,
    16,
    ['HHHH', 'HHHH', 'HHHH', 'HHHH', 'hhhh', 'hhhh', 'DDDD', 'DDDD'],
    P
  );

  // Cow Legs (8,16,4,10)
  drawMobGrid(
    ctx,
    8,
    16,
    [
      'BBBB',
      'BBBB',
      'BWWB',
      'BWWB',
      'BBBB',
      'BBBB',
      'DDDD',
      'DDDD',
      'KKKK',
      'KKKK',
    ],
    P
  );

  return createPixelTexture(canvas);
}

function buildSheepTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createMobCanvas();
  const P: Record<string, string> = {
    H: '#FFFFFF',
    W: '#F4F3EE',
    L: '#E9E6DF',
    D: '#D3CFC5',
    S: '#E4C2AA',
    s: '#D5B096',
    N: '#D69982',
    E: '#FFFFFF',
    K: '#17171B',
    F: '#584A42',
  };

  // Fluffy Wool (0,0,16,16)
  drawMobGrid(
    ctx,
    0,
    0,
    [
      'LLLLHHHHLLLLHHHH',
      'LWWWLHHHLWWWLHHH',
      'LLLLHHHHLLLLHHHH',
      'HHHHDDDDHHHHLLLL',
      'HHHHLLLLHHHHLLLL',
      'LHHHLWWWLHHHLWWW',
      'HHHHLLLLHHHHLLLL',
      'DDDDHHHHLLLLDDDD',
      'LLLLHHHHLLLLHHHH',
      'LWWWLHHHLWWWLHHH',
      'LLLLHHHHLLLLHHHH',
      'HHHHLLLLDDDDHHHH',
      'HHHHLLLLHHHHLLLL',
      'LHHHLWWWLHHHLWWW',
      'HHHHLLLLHHHHLLLL',
      'LLLLDDDDHHHHLLLL',
    ],
    P
  );

  // Sheared pale body skin with wool stubble (16,0,16,16)
  drawMobGrid(
    ctx,
    16,
    0,
    [
      'SSSSSSSSSSSSSSSS',
      'SSWWSSSSSSSSSSSS',
      'SSWWSSSSSSSSLLSS',
      'SSSSSSSSSSSSSSSS',
      'SSSSSSSSSWWSSSSS',
      'SSSSSSSSSWWSSSSS',
      'SSSLLSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSWWSS',
      'SSWWSSSSSSSSWWSS',
      'SSWWSSSSSSSSSSSS',
      'SSSSSSSSSSLLSSSS',
      'ssssssssssssssss',
      'ssssssssssssssss',
      'ssssssssssssssss',
      'ssssssssssssssss',
    ],
    P
  );

  // Sheep Face (+Z) at (32,0,8,8)
  drawMobGrid(
    ctx,
    32,
    0,
    [
      'LWWWHWWL',
      'WLLWWLLW',
      'SSSSSSSS',
      'EKSSSSKE',
      'SSSSSSSS',
      'ssNNNNss',
      'ssNssNss',
      'ssssssss',
    ],
    P
  );

  // Sheep Head sides (40,0,8,8)
  drawMobGrid(
    ctx,
    40,
    0,
    [
      'LWWWHWWL',
      'WLLWWLLW',
      'SSSSSSSS',
      'SSSSSSSS',
      'SSSSSSSS',
      'SSSSSSSS',
      'ssssssss',
      'ssssssss',
    ],
    P
  );

  // Sheep Legs (48,0,4,10)
  drawMobGrid(
    ctx,
    48,
    0,
    [
      'WWWW',
      'LLLL',
      'DDDD',
      'SSSS',
      'SSSS',
      'SSSS',
      'ssss',
      'ssss',
      'FFFF',
      'FFFF',
    ],
    P
  );

  return createPixelTexture(canvas);
}

function makeTexturedBoxGeo(
  w: number,
  h: number,
  d: number,
  regions: BoxRegions
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  applyMobBoxUVs(geo, regions);
  return geo;
}

function buildZombieTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  // Fill rotting skin base
  ctx.fillStyle = '#4B7A42';
  ctx.fillRect(0, 0, 64, 64);
  // Subtle blotches
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3E6837' : '#5E8E52';
    ctx.fillRect((i * 11) % 60, (i * 7) % 60, 4, 4);
  }
  // Face front region (0..16, 0..16)
  ctx.fillStyle = '#4F7E44';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#33522C';
  ctx.fillRect(0, 0, 16, 4); // dark hair
  ctx.fillStyle = '#182414';
  ctx.fillRect(3, 6, 4, 2); // left eye
  ctx.fillRect(9, 6, 4, 2); // right eye
  ctx.fillStyle = '#2B4225';
  ctx.fillRect(6, 9, 4, 2); // nose
  ctx.fillStyle = '#1E2E1A';
  ctx.fillRect(5, 12, 6, 2); // mouth
  // Shirt region (16..32, 0..16)
  ctx.fillStyle = '#1E758A';
  ctx.fillRect(16, 0, 16, 16);
  ctx.fillStyle = '#165A6A';
  ctx.fillRect(18, 8, 5, 8);
  ctx.fillRect(26, 2, 4, 6);
  // Pants region (32..48, 0..16)
  ctx.fillStyle = '#363C7A';
  ctx.fillRect(32, 0, 16, 16);
  ctx.fillStyle = '#282D5C';
  ctx.fillRect(34, 10, 12, 6);
  return createPixelTexture(canvas);
}

function buildZombifiedPiglinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  // Rotten pink base
  ctx.fillStyle = '#C98A95';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#5C7B3A' : '#B57480';
    ctx.fillRect((i * 13) % 60, (i * 9) % 60, 4, 3);
  }
  // Face front region (0..16, 0..16): half piglin pink, half rotting green/bone
  ctx.fillStyle = '#D99BA6';
  ctx.fillRect(0, 0, 10, 16);
  ctx.fillStyle = '#6A8F3D';
  ctx.fillRect(9, 0, 7, 16);
  ctx.fillStyle = '#E6E0CE';
  ctx.fillRect(11, 2, 3, 5); // exposed skull
  ctx.fillStyle = '#1C1414';
  ctx.fillRect(2, 5, 3, 2); // eye
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(10, 5, 2, 2); // eerie glowing eye
  ctx.fillStyle = '#E8A5B2';
  ctx.fillRect(4, 8, 8, 5); // snout
  ctx.fillStyle = '#522E35';
  ctx.fillRect(5, 10, 2, 2);
  ctx.fillRect(9, 10, 2, 2);
  // Tattered brown-gold rib torso (16..32, 0..16)
  ctx.fillStyle = '#6B4833';
  ctx.fillRect(16, 0, 16, 16);
  ctx.fillStyle = '#DFD6C0';
  ctx.fillRect(19, 3, 10, 2);
  ctx.fillRect(19, 7, 10, 2);
  ctx.fillStyle = '#5B7F38';
  ctx.fillRect(26, 2, 5, 12);
  // Loincloth / legs (32..48, 0..16)
  ctx.fillStyle = '#4A3122';
  ctx.fillRect(32, 0, 16, 16);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(32, 0, 16, 3);
  return createPixelTexture(canvas);
}

const MAX_ACTIVE_MOBS = 28;
const _rayDelta = new THREE.Vector3();

function seededHash(seed: number, a: number, b: number, c: number): number {
  const n =
    Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + seed * 19.19) * 43758.5453123;
  return n - Math.floor(n);
}

function isLeafOrWater(blockId: BlockId): boolean {
  return (
    blockId === BlockId.WATER ||
    blockId === BlockId.AIR ||
    blockId === BlockId.OAK_LEAVES ||
    blockId === BlockId.BIRCH_LEAVES ||
    blockId === BlockId.CHERRY_LEAVES
  );
}

interface SpeciesGeometries {
  parts: Record<string, THREE.BoxGeometry>;
}

export class EntityManager {
  private readonly scene: THREE.Scene;
  private readonly entities: AnimalMobEntity[] = [];
  private readonly pool: Record<AnimalKind, AnimalMobEntity[]> = {
    pig: [],
    cow: [],
    sheep: [],
    zombie: [],
    zombified_piglin: [],
  };
  private readonly spawnedChunkKeys = new Set<string>();
  private readonly specialMobs: SpecialMobEntity[] = [];
  private shadowsEnabled = false;
  private nextEntitySeq = 1;

  // Shared textured mob materials & cached per-part UV-mapped geometries
  private readonly texPig: THREE.CanvasTexture;
  private readonly texCow: THREE.CanvasTexture;
  private readonly texSheep: THREE.CanvasTexture;
  private readonly texZombie: THREE.CanvasTexture;
  private readonly texPiglin: THREE.CanvasTexture;
  private readonly matPig: THREE.MeshStandardMaterial;
  private readonly matCow: THREE.MeshStandardMaterial;
  private readonly matSheep: THREE.MeshStandardMaterial;
  private readonly matZombie: THREE.MeshStandardMaterial;
  private readonly matPiglin: THREE.MeshStandardMaterial;
  private readonly matGoldSword: THREE.MeshStandardMaterial;
  private readonly hurtMatPig: THREE.MeshStandardMaterial;
  private readonly hurtMatCow: THREE.MeshStandardMaterial;
  private readonly hurtMatSheep: THREE.MeshStandardMaterial;
  private readonly hurtMatZombie: THREE.MeshStandardMaterial;
  private readonly hurtMatPiglin: THREE.MeshStandardMaterial;
  private readonly geos: Record<AnimalKind, SpeciesGeometries>;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    this.texPig = buildPigTexture();
    this.texCow = buildCowTexture();
    this.texSheep = buildSheepTexture();
    this.texZombie = buildZombieTexture();
    this.texPiglin = buildZombifiedPiglinTexture();

    this.matPig = new THREE.MeshStandardMaterial({
      map: this.texPig,
      roughness: 0.85,
      metalness: 0.02,
    });
    this.matCow = new THREE.MeshStandardMaterial({
      map: this.texCow,
      roughness: 0.86,
      metalness: 0.02,
    });
    this.matSheep = new THREE.MeshStandardMaterial({
      map: this.texSheep,
      roughness: 0.9,
      metalness: 0.01,
    });
    this.matZombie = new THREE.MeshStandardMaterial({
      map: this.texZombie,
      roughness: 0.88,
      metalness: 0.02,
    });
    this.matPiglin = new THREE.MeshStandardMaterial({
      map: this.texPiglin,
      roughness: 0.85,
      metalness: 0.04,
    });
    this.matGoldSword = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FACC15'),
      metalness: 0.72,
      roughness: 0.25,
    });

    // Shared Minecraft-style red damage flash materials (zero per-mob allocations)
    const makeHurtMat = (map: THREE.CanvasTexture) =>
      new THREE.MeshStandardMaterial({
        map,
        color: new THREE.Color(0xff5a5a),
        emissive: new THREE.Color(0xc81414),
        emissiveIntensity: 0.72,
        roughness: 0.82,
        metalness: 0.0,
      });
    this.hurtMatPig = makeHurtMat(this.texPig);
    this.hurtMatCow = makeHurtMat(this.texCow);
    this.hurtMatSheep = makeHurtMat(this.texSheep);
    this.hurtMatZombie = makeHurtMat(this.texZombie);
    this.hurtMatPiglin = makeHurtMat(this.texPiglin);

    const pigBodyRect: TexRect = { x: 0, y: 0, w: 16, h: 16 };
    const pigSideHeadRect: TexRect = { x: 24, y: 0, w: 8, h: 8 };
    const pigSnoutRect: TexRect = { x: 32, y: 0, w: 8, h: 8 };
    const pigLegRect: TexRect = { x: 40, y: 0, w: 4, h: 8 };
    const pigTailRect: TexRect = { x: 48, y: 0, w: 4, h: 4 };

    const cowBodyRect: TexRect = { x: 0, y: 0, w: 16, h: 16 };
    const cowBackRect: TexRect = { x: 16, y: 0, w: 16, h: 12 };
    const cowUdderRect: TexRect = { x: 16, y: 12, w: 16, h: 4 };
    const cowHeadSideRect: TexRect = { x: 40, y: 0, w: 8, h: 8 };
    const cowMuzzleRect: TexRect = { x: 48, y: 0, w: 8, h: 8 };
    const cowHornRect: TexRect = { x: 0, y: 16, w: 4, h: 8 };
    const cowLegRect: TexRect = { x: 8, y: 16, w: 4, h: 10 };

    const sheepWoolRect: TexRect = { x: 0, y: 0, w: 16, h: 16 };
    const sheepSkinRect: TexRect = { x: 16, y: 0, w: 16, h: 16 };
    const sheepHeadSideRect: TexRect = { x: 40, y: 0, w: 8, h: 8 };
    const sheepLegRect: TexRect = { x: 48, y: 0, w: 4, h: 10 };

    this.geos = {
      pig: {
        parts: {
          body: makeTexturedBoxGeo(0.56, 0.46, 0.88, [
            pigBodyRect,
            pigBodyRect,
            pigBodyRect,
            pigBodyRect,
            pigBodyRect,
            pigBodyRect,
          ]),
          tail: makeTexturedBoxGeo(0.1, 0.1, 0.08, [
            pigTailRect,
            pigTailRect,
            pigTailRect,
            pigTailRect,
            pigTailRect,
            pigTailRect,
          ]),
          head: makeTexturedBoxGeo(0.44, 0.42, 0.42, [
            pigSideHeadRect,
            pigSideHeadRect,
            pigSideHeadRect,
            pigSideHeadRect,
            { x: 16, y: 0, w: 8, h: 8 }, // +Z Front face
            pigSideHeadRect,
          ]),
          snout: makeTexturedBoxGeo(0.24, 0.16, 0.09, [
            pigSideHeadRect,
            pigSideHeadRect,
            pigSideHeadRect,
            pigSideHeadRect,
            pigSnoutRect, // +Z Front snout nostrils
            pigSideHeadRect,
          ]),
          ear: makeTexturedBoxGeo(0.09, 0.12, 0.06, [
            pigSideHeadRect,
            pigSideHeadRect,
            pigSideHeadRect,
            pigSideHeadRect,
            pigSideHeadRect,
            pigSideHeadRect,
          ]),
          leg: makeTexturedBoxGeo(0.16, 0.32, 0.16, [
            pigLegRect,
            pigLegRect,
            pigBodyRect,
            pigTailRect,
            pigLegRect,
            pigLegRect,
          ]),
        },
      },
      cow: {
        parts: {
          body: makeTexturedBoxGeo(0.68, 0.62, 1.08, [
            cowBodyRect,
            cowBodyRect,
            cowBodyRect,
            cowBackRect,
            cowBackRect,
            cowBackRect,
          ]),
          udder: makeTexturedBoxGeo(0.28, 0.1, 0.26, [
            cowUdderRect,
            cowUdderRect,
            cowUdderRect,
            cowUdderRect,
            cowUdderRect,
            cowUdderRect,
          ]),
          head: makeTexturedBoxGeo(0.46, 0.46, 0.4, [
            cowHeadSideRect,
            cowHeadSideRect,
            cowHeadSideRect,
            cowHeadSideRect,
            { x: 32, y: 0, w: 8, h: 8 }, // +Z Front face
            cowHeadSideRect,
          ]),
          muzzle: makeTexturedBoxGeo(0.32, 0.18, 0.09, [
            cowMuzzleRect,
            cowMuzzleRect,
            cowMuzzleRect,
            cowMuzzleRect,
            cowMuzzleRect,
            cowMuzzleRect,
          ]),
          horn: makeTexturedBoxGeo(0.07, 0.16, 0.07, [
            cowHornRect,
            cowHornRect,
            cowHornRect,
            cowHornRect,
            cowHornRect,
            cowHornRect,
          ]),
          ear: makeTexturedBoxGeo(0.1, 0.09, 0.06, [
            cowHeadSideRect,
            cowHeadSideRect,
            cowHeadSideRect,
            cowHeadSideRect,
            cowHeadSideRect,
            cowHeadSideRect,
          ]),
          leg: makeTexturedBoxGeo(0.18, 0.48, 0.18, [
            cowLegRect,
            cowLegRect,
            cowBackRect,
            { x: 8, y: 24, w: 4, h: 2 },
            cowLegRect,
            cowLegRect,
          ]),
        },
      },
      sheep: {
        parts: {
          skinBody: makeTexturedBoxGeo(0.48, 0.42, 0.86, [
            sheepSkinRect,
            sheepSkinRect,
            sheepSkinRect,
            sheepSkinRect,
            sheepSkinRect,
            sheepSkinRect,
          ]),
          woolBody: makeTexturedBoxGeo(0.68, 0.56, 0.98, [
            sheepWoolRect,
            sheepWoolRect,
            sheepWoolRect,
            sheepWoolRect,
            sheepWoolRect,
            sheepWoolRect,
          ]),
          head: makeTexturedBoxGeo(0.36, 0.36, 0.38, [
            sheepHeadSideRect,
            sheepHeadSideRect,
            sheepWoolRect,
            sheepHeadSideRect,
            { x: 32, y: 0, w: 8, h: 8 }, // +Z Front face
            sheepHeadSideRect,
          ]),
          browWool: makeTexturedBoxGeo(0.42, 0.15, 0.34, [
            sheepWoolRect,
            sheepWoolRect,
            sheepWoolRect,
            sheepWoolRect,
            sheepWoolRect,
            sheepWoolRect,
          ]),
          ear: makeTexturedBoxGeo(0.1, 0.1, 0.06, [
            sheepHeadSideRect,
            sheepHeadSideRect,
            sheepHeadSideRect,
            sheepHeadSideRect,
            sheepHeadSideRect,
            sheepHeadSideRect,
          ]),
          leg: makeTexturedBoxGeo(0.16, 0.42, 0.16, [
            sheepLegRect,
            sheepLegRect,
            sheepWoolRect,
            { x: 48, y: 8, w: 4, h: 2 },
            sheepLegRect,
            sheepLegRect,
          ]),
        },
      },
      zombie: {
        parts: {
          head: makeTexturedBoxGeo(0.46, 0.46, 0.46, [
            { x: 0, y: 0, w: 16, h: 16 },
            { x: 0, y: 0, w: 16, h: 16 },
            { x: 0, y: 0, w: 16, h: 4 },
            { x: 0, y: 12, w: 16, h: 4 },
            { x: 0, y: 0, w: 16, h: 16 },
            { x: 0, y: 0, w: 16, h: 16 },
          ]),
          body: makeTexturedBoxGeo(0.46, 0.68, 0.24, [
            { x: 16, y: 0, w: 16, h: 16 },
            { x: 16, y: 0, w: 16, h: 16 },
            { x: 16, y: 0, w: 16, h: 4 },
            { x: 16, y: 12, w: 16, h: 4 },
            { x: 16, y: 0, w: 16, h: 16 },
            { x: 16, y: 0, w: 16, h: 16 },
          ]),
          arm: makeTexturedBoxGeo(0.2, 0.64, 0.2, [
            { x: 0, y: 16, w: 8, h: 16 },
            { x: 0, y: 16, w: 8, h: 16 },
            { x: 16, y: 0, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 16 },
            { x: 0, y: 16, w: 8, h: 16 },
          ]),
          leg: makeTexturedBoxGeo(0.21, 0.68, 0.21, [
            { x: 32, y: 0, w: 16, h: 16 },
            { x: 32, y: 0, w: 16, h: 16 },
            { x: 32, y: 0, w: 16, h: 4 },
            { x: 32, y: 12, w: 16, h: 4 },
            { x: 32, y: 0, w: 16, h: 16 },
            { x: 32, y: 0, w: 16, h: 16 },
          ]),
        },
      },
      zombified_piglin: {
        parts: {
          head: makeTexturedBoxGeo(0.48, 0.46, 0.46, [
            { x: 0, y: 0, w: 16, h: 16 },
            { x: 0, y: 0, w: 16, h: 16 },
            { x: 0, y: 0, w: 16, h: 4 },
            { x: 0, y: 12, w: 16, h: 4 },
            { x: 0, y: 0, w: 16, h: 16 },
            { x: 0, y: 0, w: 16, h: 16 },
          ]),
          snout: makeTexturedBoxGeo(0.24, 0.16, 0.08, [
            { x: 4, y: 8, w: 8, h: 5 },
            { x: 4, y: 8, w: 8, h: 5 },
            { x: 4, y: 8, w: 8, h: 2 },
            { x: 4, y: 11, w: 8, h: 2 },
            { x: 4, y: 8, w: 8, h: 5 },
            { x: 4, y: 8, w: 8, h: 5 },
          ]),
          ear: makeTexturedBoxGeo(0.06, 0.24, 0.18, [
            { x: 0, y: 16, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 8 },
          ]),
          body: makeTexturedBoxGeo(0.46, 0.68, 0.24, [
            { x: 16, y: 0, w: 16, h: 16 },
            { x: 16, y: 0, w: 16, h: 16 },
            { x: 16, y: 0, w: 16, h: 4 },
            { x: 16, y: 12, w: 16, h: 4 },
            { x: 16, y: 0, w: 16, h: 16 },
            { x: 16, y: 0, w: 16, h: 16 },
          ]),
          arm: makeTexturedBoxGeo(0.2, 0.64, 0.2, [
            { x: 0, y: 16, w: 8, h: 16 },
            { x: 0, y: 16, w: 8, h: 16 },
            { x: 16, y: 0, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 8 },
            { x: 0, y: 16, w: 8, h: 16 },
            { x: 0, y: 16, w: 8, h: 16 },
          ]),
          leg: makeTexturedBoxGeo(0.21, 0.68, 0.21, [
            { x: 32, y: 0, w: 16, h: 16 },
            { x: 32, y: 0, w: 16, h: 16 },
            { x: 32, y: 0, w: 16, h: 4 },
            { x: 32, y: 12, w: 16, h: 4 },
            { x: 32, y: 0, w: 16, h: 16 },
            { x: 32, y: 0, w: 16, h: 16 },
          ]),
          swordBlade: new THREE.BoxGeometry(0.06, 0.54, 0.1),
        },
      },
    };
  }

  public getActiveCount(): number {
    return this.entities.length;
  }

  public setShadowsEnabled(enabled: boolean): void {
    this.shadowsEnabled = enabled;
    const apply = (e: AnimalMobEntity) => {
      e.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = enabled;
          obj.receiveShadow = enabled;
        }
      });
    };
    for (const e of this.entities) apply(e);
    for (const e of this.pool.pig) apply(e);
    for (const e of this.pool.cow) apply(e);
    for (const e of this.pool.sheep) apply(e);
    for (const e of this.pool.zombie) apply(e);
    for (const e of this.pool.zombified_piglin) apply(e);
  }

  private partMesh(
    geo: THREE.BoxGeometry,
    mat: THREE.Material,
    px: number,
    py: number,
    pz: number
  ): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.castShadow = this.shadowsEnabled;
    m.receiveShadow = this.shadowsEnabled;
    return m;
  }

  private createAnimalRig(kind: AnimalKind): AnimalMobEntity {
    const root = new THREE.Group();
    const head = new THREE.Group();
    const legs: THREE.Mesh[] = [];
    let woolGroup: THREE.Group | null = null;

    if (kind === 'pig') {
      const g = this.geos.pig.parts;
      root.add(this.partMesh(g.body, this.matPig, 0, 0.54, 0));
      root.add(this.partMesh(g.tail, this.matPig, 0, 0.62, -0.46));

      head.position.set(0, 0.62, 0.46);
      head.add(this.partMesh(g.head, this.matPig, 0, 0, 0.12));
      head.add(this.partMesh(g.snout, this.matPig, 0, -0.05, 0.355));
      head.add(this.partMesh(g.ear, this.matPig, -0.2, 0.17, 0.08));
      head.add(this.partMesh(g.ear, this.matPig, 0.2, 0.17, 0.08));
      root.add(head);

      const legOffsets: Array<[number, number]> = [
        [-0.17, 0.28],
        [0.17, 0.28],
        [-0.17, -0.28],
        [0.17, -0.28],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = this.partMesh(g.leg, this.matPig, lx, 0.16, lz);
        root.add(leg);
        legs.push(leg);
      }
    } else if (kind === 'cow') {
      const g = this.geos.cow.parts;
      root.add(this.partMesh(g.body, this.matCow, 0, 0.78, 0));
      root.add(this.partMesh(g.udder, this.matCow, 0, 0.44, -0.26));

      head.position.set(0, 0.94, 0.56);
      head.add(this.partMesh(g.head, this.matCow, 0, 0, 0.16));
      head.add(this.partMesh(g.muzzle, this.matCow, 0, -0.1, 0.38));
      head.add(this.partMesh(g.horn, this.matCow, -0.22, 0.24, 0.14));
      head.add(this.partMesh(g.horn, this.matCow, 0.22, 0.24, 0.14));
      head.add(this.partMesh(g.ear, this.matCow, -0.27, 0.1, 0.14));
      head.add(this.partMesh(g.ear, this.matCow, 0.27, 0.1, 0.14));
      root.add(head);

      const legOffsets: Array<[number, number]> = [
        [-0.21, 0.35],
        [0.21, 0.35],
        [-0.21, -0.35],
        [0.21, -0.35],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = this.partMesh(g.leg, this.matCow, lx, 0.24, lz);
        root.add(leg);
        legs.push(leg);
      }
    } else if (kind === 'sheep') {
      const g = this.geos.sheep.parts;
      root.add(this.partMesh(g.skinBody, this.matSheep, 0, 0.64, 0));
      woolGroup = new THREE.Group();
      woolGroup.add(this.partMesh(g.woolBody, this.matSheep, 0, 0.66, 0));
      root.add(woolGroup);

      head.position.set(0, 0.82, 0.48);
      head.add(this.partMesh(g.head, this.matSheep, 0, 0, 0.14));
      head.add(this.partMesh(g.browWool, this.matSheep, 0, 0.15, 0.1));
      head.add(this.partMesh(g.ear, this.matSheep, -0.22, 0.06, 0.08));
      head.add(this.partMesh(g.ear, this.matSheep, 0.22, 0.06, 0.08));
      root.add(head);

      const legOffsets: Array<[number, number]> = [
        [-0.17, 0.28],
        [0.17, 0.28],
        [-0.17, -0.28],
        [0.17, -0.28],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = this.partMesh(g.leg, this.matSheep, lx, 0.21, lz);
        root.add(leg);
        legs.push(leg);
      }
    } else if (kind === 'zombie' || kind === 'zombified_piglin') {
      const isPiglin = kind === 'zombified_piglin';
      const g = this.geos[kind].parts;
      const mat = isPiglin ? this.matPiglin : this.matZombie;

      root.add(this.partMesh(g.body, mat, 0, 1.02, 0));

      head.position.set(0, 1.38, 0);
      head.add(this.partMesh(g.head, mat, 0, 0.23, 0));
      if (isPiglin) {
        head.add(this.partMesh(g.snout, mat, 0, 0.16, 0.25));
        const leftEar = this.partMesh(g.ear, mat, -0.27, 0.28, 0);
        leftEar.rotation.z = 0.25;
        const rightEar = this.partMesh(g.ear, mat, 0.27, 0.28, 0);
        rightEar.rotation.z = -0.25;
        head.add(leftEar, rightEar);
      }
      root.add(head);

      const leftArm = this.partMesh(g.arm, mat, -0.34, 1.24, 0.24);
      leftArm.rotation.x = -Math.PI * 0.42;
      const rightArm = this.partMesh(g.arm, mat, 0.34, 1.24, 0.24);
      rightArm.rotation.x = -Math.PI * 0.42;
      if (isPiglin && g.swordBlade) {
        const sword = new THREE.Mesh(g.swordBlade, this.matGoldSword);
        sword.position.set(0, -0.3, 0.22);
        sword.rotation.x = Math.PI * 0.38;
        sword.castShadow = this.shadowsEnabled;
        sword.receiveShadow = this.shadowsEnabled;
        rightArm.add(sword);
      }
      root.add(leftArm, rightArm);

      const leftLeg = this.partMesh(g.leg, mat, -0.12, 0.34, 0);
      const rightLeg = this.partMesh(g.leg, mat, 0.12, 0.34, 0);
      root.add(leftLeg, rightLeg);
      legs.push(leftLeg, rightLeg);

      const meshes: THREE.Mesh[] = [];
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material !== this.matGoldSword) {
          meshes.push(obj);
        }
      });
      const maxHp = isPiglin ? 20 : 18;
      return {
        id: '',
        type: 'mob',
        kind,
        active: false,
        chunkKey: '',
        spawnChunkKey: '',
        root,
        head,
        legs,
        arms: [leftArm, rightArm],
        woolGroup: null,
        aggro: kind === 'zombie',
        attackCooldown: 0,
        sheared: false,
        regrowTimer: 0,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        yaw: 0,
        targetYaw: 0,
        aiState: 'wander',
        stateTimer: 1,
        fleeTimer: 0,
        hurtTimer: 0,
        hp: maxHp,
        maxHp,
        dying: false,
        deathTimer: 0,
        meshes,
        isHurtMat: false,
        walkPhase: 0,
        soundCooldown: 6,
      };
    }

    const meshes: THREE.Mesh[] = [];
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) meshes.push(obj);
    });
    const maxHp = kind === 'sheep' ? 8 : 10;

    return {
      id: '',
      type: 'mob',
      kind,
      active: false,
      chunkKey: '',
      spawnChunkKey: '',
      root,
      head,
      legs,
      woolGroup,
      sheared: false,
      regrowTimer: 0,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      yaw: 0,
      targetYaw: 0,
      aiState: 'idle',
      stateTimer: 1,
      fleeTimer: 0,
      hurtTimer: 0,
      hp: maxHp,
      maxHp,
      dying: false,
      deathTimer: 0,
      meshes,
      isHurtMat: false,
      walkPhase: 0,
      soundCooldown: 6,
    };
  }

  private setMobHurtMaterial(mob: AnimalMobEntity, hurt: boolean): void {
    if (mob.isHurtMat === hurt) return;
    mob.isHurtMat = hurt;
    const mat =
      mob.kind === 'pig'
        ? hurt ? this.hurtMatPig : this.matPig
        : mob.kind === 'cow'
          ? hurt ? this.hurtMatCow : this.matCow
          : mob.kind === 'zombie'
            ? hurt ? this.hurtMatZombie : this.matZombie
            : mob.kind === 'zombified_piglin'
              ? hurt ? this.hurtMatPiglin : this.matPiglin
              : hurt ? this.hurtMatSheep : this.matSheep;
    for (const m of mob.meshes) {
      m.material = mat;
    }
  }

  private acquireEntity(kind: AnimalKind): AnimalMobEntity {
    const reused = this.pool[kind].pop();
    const entity = reused ?? this.createAnimalRig(kind);
    entity.active = true;
    entity.sheared = false;
    entity.regrowTimer = 0;
    entity.aggro = kind === 'zombie';
    entity.attackCooldown = 0;
    entity.hp = entity.maxHp;
    entity.dying = false;
    entity.deathTimer = 0;
    entity.hurtTimer = 0;
    this.setMobHurtMaterial(entity, false);
    if (entity.woolGroup) entity.woolGroup.visible = true;
    entity.root.scale.set(1, 1, 1);
    entity.root.rotation.set(0, 0, 0);
    this.scene.add(entity.root);
    return entity;
  }

  private releaseEntity(entity: AnimalMobEntity): void {
    if (!entity.active) return;
    entity.active = false;
    this.scene.remove(entity.root);
    this.pool[entity.kind].push(entity);
  }

  private despawnAtIndex(index: number): void {
    const entity = this.entities[index];
    if (!entity) return;
    this.releaseEntity(entity);
    const last = this.entities.length - 1;
    if (index !== last) {
      this.entities[index] = this.entities[last];
    }
    this.entities.pop();
  }

  public clearAll(): void {
    for (const entity of this.entities) {
      this.releaseEntity(entity);
    }
    this.entities.length = 0;
    for (const sm of this.specialMobs) {
      this.disposeSpecialMob(sm);
    }
    this.specialMobs.length = 0;
    this.spawnedChunkKeys.clear();
  }

  private disposeSpecialMob(sm: SpecialMobEntity): void {
    this.scene.remove(sm.root);
    sm.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  private setSpecialHurt(sm: SpecialMobEntity, hurt: boolean): void {
    for (const m of sm.meshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      if (!mat || !('emissive' in mat)) continue;
      if (hurt) {
        if (m.userData.origEmissive === undefined) {
          m.userData.origEmissive = mat.emissive.getHex();
          m.userData.origEmissiveInt = mat.emissiveIntensity;
        }
        mat.emissive.setHex(0xff2222);
        mat.emissiveIntensity = 0.72;
      } else if (m.userData.origEmissive !== undefined) {
        mat.emissive.setHex(m.userData.origEmissive);
        mat.emissiveIntensity = m.userData.origEmissiveInt ?? 0;
      }
    }
  }

  private makeBoxPart(
    w: number,
    h: number,
    d: number,
    color: string,
    x: number,
    y: number,
    z: number,
    emissive = false
  ): THREE.Mesh {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: emissive ? 0.35 : 0.8,
      metalness: emissive ? 0.15 : 0.05,
      emissive: emissive ? color : '#000000',
      emissiveIntensity: emissive ? 0.75 : 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = this.shadowsEnabled;
    return mesh;
  }

  private buildSpecialMob(
    kind: SpecialMobKind,
    pos: THREE.Vector3,
    ck: string,
    opts?: { name?: string; color?: string; customMob?: CustomModMob }
  ): SpecialMobEntity {
    const root = new THREE.Group();
    const legs: THREE.Mesh[] = [];
    let orbitGroup: THREE.Group | undefined;
    let maxHp = 20;
    let speed = 2.0;
    let attackDamage = 3;
    let behavior: 'passive' | 'neutral' | 'hostile' = 'hostile';
    let name = opts?.name ?? kind;
    let bossColor = opts?.color ?? '#A855F7';
    let hoverHeight = 0;
    let hitRadius = 0.9;
    let hitHeight = 1.1;

    if (kind === 'blaze') {
      name = 'Blaze';
      maxHp = 20;
      speed = 1.65;
      attackDamage = 4;
      hoverHeight = 1.35;
      hitHeight = 1.4;
      const core = this.makeBoxPart(0.55, 0.55, 0.55, '#F59E0B', 0, 1.35, 0, true);
      const eyeL = this.makeBoxPart(0.11, 0.08, 0.06, '#FEF08A', -0.14, 1.38, 0.28, true);
      const eyeR = this.makeBoxPart(0.11, 0.08, 0.06, '#FEF08A', 0.14, 1.38, 0.28, true);
      root.add(core, eyeL, eyeR);
      orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 1.0, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i < 4 ? 0.56 : 0.36;
        const yOff = i < 4 ? 0.1 : -0.45;
        const rod = this.makeBoxPart(0.11, 0.65, 0.11, '#FBBF24', Math.cos(a) * r, yOff, Math.sin(a) * r, true);
        orbitGroup.add(rod);
      }
      root.add(orbitGroup);
    } else if (kind === 'creeper') {
      name = 'Creeper';
      maxHp = 18;
      speed = 2.05;
      attackDamage = 8;
      hitHeight = 1.0;
      root.add(this.makeBoxPart(0.52, 0.82, 0.32, '#22C55E', 0, 0.86, 0));
      root.add(this.makeBoxPart(0.52, 0.52, 0.52, '#4ADE80', 0, 1.52, 0));
      root.add(this.makeBoxPart(0.12, 0.12, 0.04, '#111827', -0.13, 1.6, 0.26));
      root.add(this.makeBoxPart(0.12, 0.12, 0.04, '#111827', 0.13, 1.6, 0.26));
      root.add(this.makeBoxPart(0.16, 0.14, 0.04, '#111827', 0, 1.44, 0.26));
      root.add(this.makeBoxPart(0.08, 0.12, 0.04, '#111827', -0.1, 1.38, 0.26));
      root.add(this.makeBoxPart(0.08, 0.12, 0.04, '#111827', 0.1, 1.38, 0.26));
      const offsets: Array<[number, number]> = [[-0.17, 0.2], [0.17, 0.2], [-0.17, -0.2], [0.17, -0.2]];
      for (const [lx, lz] of offsets) {
        const leg = this.makeBoxPart(0.22, 0.45, 0.22, '#16A34A', lx, 0.22, lz);
        root.add(leg);
        legs.push(leg);
      }
    } else if (kind === 'skeleton') {
      name = 'Skeleton';
      maxHp = 16;
      speed = 1.95;
      attackDamage = 3;
      hitHeight = 1.15;
      root.add(this.makeBoxPart(0.46, 0.72, 0.26, '#E5E7EB', 0, 1.06, 0));
      root.add(this.makeBoxPart(0.46, 0.46, 0.46, '#F3F4F6', 0, 1.66, 0));
      root.add(this.makeBoxPart(0.1, 0.08, 0.04, '#111827', -0.11, 1.7, 0.23));
      root.add(this.makeBoxPart(0.1, 0.08, 0.04, '#111827', 0.11, 1.7, 0.23));
      root.add(this.makeBoxPart(0.18, 0.05, 0.04, '#1F2937', 0, 1.54, 0.23));
      const armL = this.makeBoxPart(0.14, 0.68, 0.14, '#D1D5DB', -0.32, 1.06, 0.12);
      const armR = this.makeBoxPart(0.14, 0.68, 0.14, '#D1D5DB', 0.32, 1.06, 0.18);
      armL.rotation.x = -Math.PI * 0.42;
      armR.rotation.x = -Math.PI * 0.42;
      const bow = this.makeBoxPart(0.08, 0.72, 0.12, '#92400E', 0.34, 1.14, 0.44);
      root.add(armL, armR, bow);
      const legL = this.makeBoxPart(0.15, 0.72, 0.15, '#D1D5DB', -0.12, 0.36, 0);
      const legR = this.makeBoxPart(0.15, 0.72, 0.15, '#D1D5DB', 0.12, 0.36, 0);
      root.add(legL, legR);
      legs.push(legL, legR);
    } else if (kind === 'dimension_boss') {
      maxHp = 220;
      speed = 2.45;
      attackDamage = 7;
      hitRadius = 1.65;
      hitHeight = 2.2;
      root.add(this.makeBoxPart(1.15, 1.55, 0.72, '#1E1B4B', 0, 1.75, 0));
      root.add(this.makeBoxPart(0.85, 0.85, 0.85, '#312E81', 0, 2.95, 0));
      // Glowing eyes & rune chest core
      root.add(this.makeBoxPart(0.5, 0.5, 0.16, bossColor, 0, 1.9, 0.36, true));
      root.add(this.makeBoxPart(0.2, 0.14, 0.08, bossColor, -0.2, 3.05, 0.44, true));
      root.add(this.makeBoxPart(0.2, 0.14, 0.08, bossColor, 0.2, 3.05, 0.44, true));
      // Golden Crown
      root.add(this.makeBoxPart(0.95, 0.2, 0.95, '#FACC15', 0, 3.45, 0, true));
      root.add(this.makeBoxPart(0.2, 0.32, 0.2, '#FDE047', -0.35, 3.68, 0.35, true));
      root.add(this.makeBoxPart(0.2, 0.38, 0.2, '#FDE047', 0, 3.72, 0.38, true));
      root.add(this.makeBoxPart(0.2, 0.32, 0.2, '#FDE047', 0.35, 3.68, 0.35, true));
      // Arms & Pauldrons
      root.add(this.makeBoxPart(0.58, 0.42, 0.62, bossColor, -0.82, 2.38, 0, true));
      root.add(this.makeBoxPart(0.58, 0.42, 0.62, bossColor, 0.82, 2.38, 0, true));
      root.add(this.makeBoxPart(0.4, 1.32, 0.4, '#3730A3', -0.82, 1.56, 0));
      root.add(this.makeBoxPart(0.4, 1.32, 0.4, '#3730A3', 0.82, 1.56, 0));
      const legL = this.makeBoxPart(0.44, 1.0, 0.46, '#1E1B4B', -0.3, 0.5, 0);
      const legR = this.makeBoxPart(0.44, 1.0, 0.46, '#1E1B4B', 0.3, 0.5, 0);
      root.add(legL, legR);
      legs.push(legL, legR);
      orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 2.2, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        orbitGroup.add(this.makeBoxPart(0.24, 0.55, 0.24, bossColor, Math.cos(a) * 1.85, Math.sin(i * 2) * 0.4, Math.sin(a) * 1.85, true));
      }
      root.add(orbitGroup);
    } else if (kind === 'villager') {
      name = 'Villager';
      maxHp = 24;
      speed = 1.25;
      attackDamage = 0;
      behavior = 'passive';
      bossColor = '#10B981';
      hitRadius = 0.72;
      hitHeight = 1.25;
      // Robe body & apron
      root.add(this.makeBoxPart(0.56, 1.02, 0.36, '#7C4A27', 0, 0.72, 0));
      root.add(this.makeBoxPart(0.58, 0.14, 0.38, '#10B981', 0, 0.96, 0));
      // Folded arms
      root.add(this.makeBoxPart(0.68, 0.24, 0.26, '#5E361A', 0, 1.02, 0.22));
      // Head, unibrow, green eyes, classic big nose
      root.add(this.makeBoxPart(0.48, 0.56, 0.48, '#D8A382', 0, 1.54, 0));
      root.add(this.makeBoxPart(0.42, 0.08, 0.05, '#4A2C18', 0, 1.66, 0.25));
      root.add(this.makeBoxPart(0.09, 0.08, 0.05, '#10B981', -0.12, 1.58, 0.25));
      root.add(this.makeBoxPart(0.09, 0.08, 0.05, '#10B981', 0.12, 1.58, 0.25));
      root.add(this.makeBoxPart(0.14, 0.24, 0.16, '#C28A68', 0, 1.46, 0.31));
      const legL = this.makeBoxPart(0.22, 0.38, 0.24, '#4A2E1B', -0.14, 0.19, 0);
      const legR = this.makeBoxPart(0.22, 0.38, 0.24, '#4A2E1B', 0.14, 0.19, 0);
      root.add(legL, legR);
      legs.push(legL, legR);
    } else if (kind === 'wolf') {
      name = 'Wolf';
      maxHp = 18;
      speed = 2.65;
      attackDamage = 4;
      behavior = 'neutral';
      bossColor = '#E2E8F0';
      hitRadius = 0.7;
      hitHeight = 0.55;
      root.add(this.makeBoxPart(0.42, 0.38, 0.72, '#CBD5E1', 0, 0.52, -0.04));
      root.add(this.makeBoxPart(0.48, 0.44, 0.36, '#E2E8F0', 0, 0.56, 0.22));
      root.add(this.makeBoxPart(0.36, 0.34, 0.34, '#E2E8F0', 0, 0.62, 0.52));
      root.add(this.makeBoxPart(0.18, 0.16, 0.22, '#94A3B8', 0, 0.54, 0.74));
      root.add(this.makeBoxPart(0.08, 0.14, 0.08, '#94A3B8', -0.12, 0.84, 0.48));
      root.add(this.makeBoxPart(0.08, 0.14, 0.08, '#94A3B8', 0.12, 0.84, 0.48));
      root.add(this.makeBoxPart(0.07, 0.07, 0.04, '#111827', -0.1, 0.66, 0.7));
      root.add(this.makeBoxPart(0.07, 0.07, 0.04, '#111827', 0.1, 0.66, 0.7));
      root.add(this.makeBoxPart(0.1, 0.1, 0.48, '#CBD5E1', 0, 0.62, -0.58));
      const collar = this.makeBoxPart(0.44, 0.12, 0.14, '#EF4444', 0, 0.58, 0.36, true);
      collar.visible = false;
      root.add(collar);
      root.userData.collarMesh = collar;
      const wLegs: Array<[number, number]> = [[-0.14, 0.22], [0.14, 0.22], [-0.14, -0.26], [0.14, -0.26]];
      for (const [lx, lz] of wLegs) {
        const l = this.makeBoxPart(0.12, 0.36, 0.12, '#94A3B8', lx, 0.18, lz);
        root.add(l);
        legs.push(l);
      }
    } else if (kind === 'cat') {
      name = 'Cat';
      maxHp = 12;
      speed = 2.55;
      attackDamage = 0;
      behavior = 'passive';
      bossColor = '#F59E0B';
      hitRadius = 0.6;
      hitHeight = 0.42;
      root.add(this.makeBoxPart(0.28, 0.26, 0.58, '#F59E0B', 0, 0.34, 0));
      root.add(this.makeBoxPart(0.28, 0.24, 0.24, '#FBBF24', 0, 0.42, 0.36));
      root.add(this.makeBoxPart(0.14, 0.1, 0.12, '#FDE68A', 0, 0.36, 0.5));
      root.add(this.makeBoxPart(0.07, 0.12, 0.06, '#D97706', -0.09, 0.57, 0.36));
      root.add(this.makeBoxPart(0.07, 0.12, 0.06, '#D97706', 0.09, 0.57, 0.36));
      root.add(this.makeBoxPart(0.06, 0.06, 0.04, '#10B981', -0.07, 0.44, 0.49));
      root.add(this.makeBoxPart(0.06, 0.06, 0.04, '#10B981', 0.07, 0.44, 0.49));
      root.add(this.makeBoxPart(0.07, 0.07, 0.42, '#D97706', 0, 0.46, -0.44));
      const collar = this.makeBoxPart(0.32, 0.08, 0.1, '#EF4444', 0, 0.38, 0.24, true);
      collar.visible = false;
      root.add(collar);
      root.userData.collarMesh = collar;
      const cLegs: Array<[number, number]> = [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]];
      for (const [lx, lz] of cLegs) {
        const l = this.makeBoxPart(0.08, 0.24, 0.08, '#D97706', lx, 0.12, lz);
        root.add(l);
        legs.push(l);
      }
    } else if (kind === 'custom' && opts?.customMob) {
      const cm = opts.customMob;
      name = cm.name;
      maxHp = Math.max(4, cm.maxHp || 16);
      speed = Math.max(0.6, Math.min(4.2, cm.speed || 1.8));
      attackDamage = Math.max(1, cm.attackDamage || 3);
      behavior = cm.behavior;
      bossColor = cm.color || '#38BDF8';
      const sc = Math.max(0.4, Math.min(3.0, cm.scale || 1));
      const parts = cm.modelParts && cm.modelParts.length > 0
        ? cm.modelParts
        : [
            { id: 'b', name: 'Body', size: [0.6, 0.7, 0.4] as [number, number, number], pos: [0, 0.8, 0] as [number, number, number], rot: [0, 0, 0] as [number, number, number], color: bossColor },
            { id: 'h', name: 'Head', size: [0.45, 0.45, 0.45] as [number, number, number], pos: [0, 1.4, 0] as [number, number, number], rot: [0, 0, 0] as [number, number, number], color: bossColor },
          ];
      for (const p of parts) {
        const mesh = this.makeBoxPart(
          Math.max(0.05, p.size[0]),
          Math.max(0.05, p.size[1]),
          Math.max(0.05, p.size[2]),
          p.color || bossColor,
          p.pos[0],
          p.pos[1],
          p.pos[2],
          Boolean(p.glow)
        );
        mesh.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
        root.add(mesh);
        if (p.name.toLowerCase().includes('leg')) legs.push(mesh);
      }
      root.scale.set(sc, sc, sc);
      hitRadius = 0.85 * sc;
      hitHeight = 1.0 * sc;
    }

    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes.push(o);
    });
    root.position.copy(pos);
    this.scene.add(root);

    const sm: SpecialMobEntity = {
      id: `sm_${this.nextEntitySeq++}`,
      kind,
      name,
      chunkKey: ck,
      root,
      orbitGroup,
      legs,
      meshes,
      pos: pos.clone(),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      targetYaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      speed,
      attackDamage,
      behavior,
      aggro: behavior === 'hostile',
      hurtTimer: 0,
      attackCooldown: 1.2,
      fuseTimer: 0,
      stateTimer: 2,
      walkPhase: Math.random() * Math.PI * 2,
      dying: false,
      deathTimer: 0,
      bossColor,
      hoverHeight,
      hitRadius,
      hitHeight,
      customMob: opts?.customMob,
      tamed: false,
      collarMesh: root.userData.collarMesh as THREE.Mesh | undefined,
      phase2: false,
      shockwaveTimer: 4.5,
    };
    this.specialMobs.push(sm);
    return sm;
  }

  public ensureSpawnVillager(x: number, y: number, z: number): void {
    const existing = this.specialMobs.find((m) => m.kind === 'villager' && !m.dying && m.pos.distanceTo(new THREE.Vector3(x, y, z)) < 16);
    if (existing) return;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    this.buildSpecialMob('villager', new THREE.Vector3(x, y, z), chunkKey(cx, cz));
  }

  public interactEntityAtRay(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    heldItemId: ItemId | null,
    maxDist = 4.6
  ): { hit: boolean; kind?: 'villager' | 'wolf' | 'cat'; tamed?: boolean; alreadyTamed?: boolean; name?: string } {
    let best: SpecialMobEntity | null = null;
    let bestDist = maxDist;
    for (const sm of this.specialMobs) {
      if (sm.dying) continue;
      if (sm.kind !== 'villager' && sm.kind !== 'wolf' && sm.kind !== 'cat') continue;
      _rayDelta.set(sm.pos.x, sm.pos.y + sm.hitHeight * 0.85, sm.pos.z).sub(origin);
      const proj = _rayDelta.dot(dir);
      if (proj < 0.2 || proj > bestDist) continue;
      const perpSq = _rayDelta.lengthSq() - proj * proj;
      if (perpSq < (sm.hitRadius + 0.2) * (sm.hitRadius + 0.2)) {
        bestDist = proj;
        best = sm;
      }
    }
    if (!best) return { hit: false };
    if (best.kind === 'villager') {
      return { hit: true, kind: 'villager', name: best.name };
    }
    if (best.kind === 'wolf' && heldItemId === 'bone') {
      if (best.tamed) return { hit: true, kind: 'wolf', alreadyTamed: true, name: 'Wolf' };
      best.tamed = true;
      best.aggro = false;
      best.name = 'Tamed Wolf';
      if (best.collarMesh) best.collarMesh.visible = true;
      soundEngine.playMobSound('pig');
      return { hit: true, kind: 'wolf', tamed: true, name: 'Wolf' };
    }
    if (best.kind === 'cat' && heldItemId === 'raw_fish') {
      if (best.tamed) return { hit: true, kind: 'cat', alreadyTamed: true, name: 'Cat' };
      best.tamed = true;
      best.name = 'Tamed Cat';
      if (best.collarMesh) best.collarMesh.visible = true;
      soundEngine.playMobSound('sheep');
      return { hit: true, kind: 'cat', tamed: true, name: 'Cat' };
    }
    return { hit: false };
  }

  public spawnBossAt(x: number, y: number, z: number, name: string, color: string): void {
    // Only allow one active boss at a time to keep HUD crisp
    const existing = this.specialMobs.find((m) => m.kind === 'dimension_boss' && !m.dying);
    if (existing) {
      existing.pos.set(x, y + 1, z);
      existing.hp = existing.maxHp;
      existing.name = name;
      existing.phase2 = false;
      existing.speed = 2.45;
      return;
    }
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    this.buildSpecialMob('dimension_boss', new THREE.Vector3(x, y + 1, z), chunkKey(cx, cz), { name, color });
  }

  public getActiveBossSnapshot(): { name: string; hp: number; maxHp: number; color: string; phase2?: boolean } | null {
    const boss = this.specialMobs.find((m) => m.kind === 'dimension_boss' && !m.dying);
    if (!boss) return null;
    return {
      name: boss.name,
      hp: boss.hp,
      maxHp: boss.maxHp,
      color: boss.phase2 ? '#EF4444' : boss.bossColor,
      phase2: Boolean(boss.phase2),
    };
  }

  private getDropsForSpecialMob(sm: SpecialMobEntity): MobDropItem[] {
    if (sm.kind === 'blaze') return [{ itemId: 'blaze_rod', count: 1 + (Math.random() < 0.5 ? 1 : 0) }];
    if (sm.kind === 'skeleton') {
      return [
        { itemId: 'bone', count: 1 + (Math.random() < 0.6 ? 1 : 0) },
        { itemId: 'arrow', count: 2 + Math.floor(Math.random() * 3) },
      ];
    }
    if (sm.kind === 'creeper') {
      return [{ itemId: 'coal', count: 1 + (Math.random() < 0.5 ? 1 : 0) }];
    }
    if (sm.kind === 'dimension_boss') {
      return [
        { itemId: 'totem_of_undying', count: 1 },
        { itemId: 'netherite_ingot', count: 3 },
        { itemId: 'enchanted_golden_apple', count: 2 },
        { itemId: 'diamond', count: 6 },
      ];
    }
    if (sm.kind === 'custom' && sm.customMob) {
      const drops: MobDropItem[] = [];
      const table = sm.customMob.lootTable ?? [];
      for (const entry of table) {
        if (Math.random() * 100 <= entry.chance) {
          const itemId = resolveModItemRef(entry.itemRef);
          if (itemId) {
            const count = entry.min + Math.floor(Math.random() * Math.max(1, entry.max - entry.min + 1));
            drops.push({ itemId, count });
          }
        }
      }
      if (drops.length === 0 && sm.customMob.dropItemRef) {
        const itemId = resolveModItemRef(sm.customMob.dropItemRef);
        if (itemId) drops.push({ itemId, count: 1 });
      }
      return drops;
    }
    return [];
  }

  public damageMobsInRadius(center: THREE.Vector3, radius: number, damage: number): MobDropItem[] {
    const drops: MobDropItem[] = [];
    const rSq = radius * radius;
    for (const mob of this.entities) {
      if (mob.dying) continue;
      if (mob.pos.distanceToSquared(center) <= rSq) {
        mob.hp = Math.max(0, mob.hp - damage);
        mob.hurtTimer = 0.28;
        this.setMobHurtMaterial(mob, true);
        if (mob.hp <= 0) {
          mob.dying = true;
          mob.deathTimer = 0.55;
          if (mob.kind === 'zombie') drops.push({ itemId: 'rotten_flesh', count: 1 });
          else if (mob.kind === 'zombified_piglin') drops.push({ itemId: 'gold_nugget', count: 2 });
          else if (mob.kind === 'cow') drops.push({ itemId: 'raw_beef', count: 1 });
          else if (mob.kind === 'pig') drops.push({ itemId: 'raw_porkchop', count: 1 });
          else if (mob.kind === 'sheep') drops.push({ itemId: 'white_wool', count: 1 });
        }
      }
    }
    for (const sm of this.specialMobs) {
      if (sm.dying) continue;
      if (sm.pos.distanceToSquared(center) <= rSq) {
        sm.hp = Math.max(0, sm.hp - damage);
        sm.hurtTimer = 0.28;
        sm.aggro = true;
        this.setSpecialHurt(sm, true);
        if (sm.hp <= 0) {
          sm.dying = true;
          sm.deathTimer = 0.65;
          drops.push(...this.getDropsForSpecialMob(sm));
        }
      }
    }
    return drops;
  }

  private findSpawnPositionInChunk(
    world: VoxelWorld,
    cx: number,
    cz: number,
    seedOffset: number
  ): THREE.Vector3 | null {
    const baseX = cx * CHUNK_SIZE;
    const baseZ = cz * CHUNK_SIZE;

    for (let attempt = 0; attempt < 8; attempt++) {
      const lx =
        2 +
        Math.floor(seededHash(world.seed, cx, cz, seedOffset + attempt * 2) * 12);
      const lz =
        2 +
        Math.floor(
          seededHash(world.seed, cx, cz, seedOffset + attempt * 2 + 1) * 12
        );
      const wx = baseX + lx;
      const wz = baseZ + lz;
      if (cx === 0 && cz === 0 && Math.hypot(wx - 8, wz - 8) < 4) continue;
      const sy = world.getSurfaceY(wx, wz);
      if (sy <= WATER_Y + 1 || sy >= 44) continue;

      const groundBlock = world.getBlock(wx, sy - 1, wz);
      if (
        !BLOCK_DEFS[groundBlock]?.solid ||
        isLeafOrWater(groundBlock) ||
        groundBlock === BlockId.BED ||
        groundBlock === BlockId.BED_HEAD ||
        groundBlock === BlockId.CHEST ||
        groundBlock === BlockId.OAK_PLANKS ||
        groundBlock === BlockId.CRAFTING_TABLE
      ) {
        continue;
      }
      if (
        world.getBlock(wx, sy, wz) !== BlockId.AIR ||
        world.getBlock(wx, sy + 1, wz) !== BlockId.AIR
      ) {
        continue;
      }
      return new THREE.Vector3(wx + 0.5, sy, wz + 0.5);
    }
    return null;
  }

  public onChunkLoaded(world: VoxelWorld, cx: number, cz: number): void {
    const key = chunkKey(cx, cz);
    if (this.spawnedChunkKeys.has(key)) return;
    this.spawnedChunkKeys.add(key);

    if (this.entities.length >= MAX_ACTIVE_MOBS) return;

    const centerX = cx * CHUNK_SIZE + 8;
    const centerZ = cz * CHUNK_SIZE + 8;
    const customDim = world.getBiomeAt(centerX, centerZ);
    const inNether = isInNetherCoords(centerX, centerZ);
    const dimCfg = findCustomDimensionAt(centerX, centerZ);
    if (dimCfg && dimCfg.mobPool === 'none') return;
    const useNetherMobs = inNether || dimCfg?.mobPool === 'nether';
    const biome = customDim;
    if (biome === 'Only Plains') return;
    const spawnChanceHash = seededHash(world.seed, cx, cz, 101);
    const isNearOrigin = Math.abs(cx) <= 1 && Math.abs(cz) <= 1;

    let spawnProbability = useNetherMobs ? 0.68 : 0.24;
    if (!useNetherMobs) {
      if (biome === 'Azure Plains' || biome === 'Oak Forest' || biome === 'Cherry Blossom' || biome === 'Jungle') {
        spawnProbability = biome === 'Azure Plains' ? 0.42 : 0.36;
      } else if (biome === 'Snowy Tundra') {
        spawnProbability = 0.22;
      } else if (biome === 'Herobrine' || biome === 'Desert' || biome === 'Mesa Canyon') {
        spawnProbability = 0.12;
      } else if (biome === 'Sandy Cove') {
        spawnProbability = 0.16;
      } else if (biome === 'Mountain') {
        spawnProbability = 0.14;
      }
      if (isNearOrigin && (cx !== 0 || cz !== 0)) {
        spawnProbability = Math.max(spawnProbability, 0.58);
      }
    }

    if (spawnChanceHash > spawnProbability) return;

    const herdRoll = seededHash(world.seed, cx, cz, 202);
    const count = useNetherMobs ? (herdRoll > 0.35 ? 2 : 1) : herdRoll > 0.58 ? 2 : 1;
    const speciesRoll = seededHash(world.seed, cx, cz, 303);
    // In the Nether (or Nether-mob custom dimensions), ONLY Zombies and Zombified Piglins spawn!
    const herdKind: AnimalKind = useNetherMobs
      ? speciesRoll < 0.46
        ? 'zombie'
        : 'zombified_piglin'
      : biome === 'Sandy Cove' || biome === 'Desert' || biome === 'Mesa Canyon'
        ? 'pig'
        : biome === 'Mountain' || biome === 'Snowy Tundra'
          ? speciesRoll < 0.72
            ? 'sheep'
            : 'cow'
          : biome === 'Jungle'
            ? speciesRoll < 0.5
              ? 'pig'
              : 'cow'
            : speciesRoll < 0.34
              ? 'pig'
              : speciesRoll < 0.67
                ? 'cow'
                : 'sheep';

    for (let i = 0; i < count; i++) {
      if (this.entities.length >= MAX_ACTIVE_MOBS) break;
      const pos = this.findSpawnPositionInChunk(world, cx, cz, 400 + i * 20);
      if (!pos) continue;

      const kind: AnimalKind = inNether
        ? i === 1 && seededHash(world.seed, cx, cz, 505) > 0.55
          ? herdKind === 'zombie'
            ? 'zombified_piglin'
            : 'zombie'
          : herdKind
        : i === 1 && seededHash(world.seed, cx, cz, 505) > 0.72
          ? herdKind === 'sheep'
            ? 'cow'
            : 'sheep'
          : herdKind;

      const entity = this.acquireEntity(kind);
      entity.id = `mob_${key}_${this.nextEntitySeq++}`;
      entity.chunkKey = key;
      entity.spawnChunkKey = key;
      entity.pos.copy(pos);
      entity.vel.set(0, 0, 0);
      entity.yaw = seededHash(world.seed, cx, cz, 600 + i) * Math.PI * 2;
      entity.targetYaw = entity.yaw;
      entity.aiState = 'wander';
      entity.stateTimer = 1.5 + Math.random() * 2.5;
      entity.fleeTimer = 0;
      entity.hurtTimer = 0;
      entity.walkPhase = Math.random() * Math.PI * 2;
      entity.soundCooldown = 5 + Math.random() * 11;
      entity.root.position.copy(entity.pos);
      entity.root.rotation.y = entity.yaw;

      this.entities.push(entity);
    }

    // Spawn special mobs (Blaze, Skeleton, Creeper), Villagers, Wolves, Cats, and user Custom Mod Mobs naturally
    if (this.specialMobs.length < 24 && !isNearOrigin) {
      const spRoll = seededHash(world.seed, cx, cz, 777);
      const spPos = this.findSpawnPositionInChunk(world, cx, cz, 820);
      if (spPos) {
        if (useNetherMobs && spRoll < 0.34) {
          this.buildSpecialMob(spRoll < 0.22 ? 'blaze' : 'skeleton', spPos, key);
        } else if (!useNetherMobs && !dimCfg) {
          if (spRoll < 0.20) {
            this.buildSpecialMob(spRoll < 0.11 ? 'creeper' : 'skeleton', spPos, key);
          } else if (spRoll > 0.84) {
            this.buildSpecialMob(spRoll > 0.93 ? 'cat' : 'wolf', spPos, key);
          } else if (spRoll > 0.78 && spRoll <= 0.84) {
            this.buildSpecialMob('villager', spPos, key);
          }
        }
      }
      // Natural Custom Mod Mob spawning using user-created 3D Box Editor models
      const modMobs = getEnabledModMobs();
      if (modMobs.length > 0 && seededHash(world.seed, cx, cz, 912) < 0.28) {
        const candidate = modMobs[Math.floor(seededHash(world.seed, cx, cz, 919) * modMobs.length)];
        const chance = (candidate.spawnChance ?? 35) / 100;
        const allowedBiomes = candidate.spawnBiomes ?? [];
        const biomeMatch =
          allowedBiomes.length === 0 ||
          allowedBiomes.some((b) => biome.toLowerCase().includes(b.toLowerCase()));
        if (biomeMatch && seededHash(world.seed, cx, cz, 925) <= chance) {
          const cmPos = this.findSpawnPositionInChunk(world, cx, cz, 940);
          if (cmPos) {
            this.buildSpecialMob('custom', cmPos, key, { customMob: candidate });
          }
        }
      }
    }
  }

  public onChunkUnloaded(cx: number, cz: number): void {
    const key = chunkKey(cx, cz);
    this.spawnedChunkKeys.delete(key);
    for (let i = this.entities.length - 1; i >= 0; i--) {
      if (this.entities[i].chunkKey === key) {
        this.despawnAtIndex(i);
      }
    }
    for (let i = this.specialMobs.length - 1; i >= 0; i--) {
      const sm = this.specialMobs[i];
      if (sm.chunkKey === key && sm.kind !== 'dimension_boss') {
        this.disposeSpecialMob(sm);
        this.specialMobs.splice(i, 1);
      }
    }
  }

  public pokeMobAtRay(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist = 4.2,
    damage = 2
  ): {
    hit: boolean;
    killed: boolean;
    woolDropped: number;
    meatDropped: number;
    leatherDropped: number;
    rottenFleshDropped?: number;
    goldNuggetDropped?: number;
    extraDrops?: MobDropItem[];
    mobName?: string;
    kind?: AnimalKind | SpecialMobKind;
    pos?: THREE.Vector3;
  } {
    let closest: AnimalMobEntity | null = null;
    let closestSpecial: SpecialMobEntity | null = null;
    let bestDist = maxDist;

    for (const mob of this.entities) {
      if (mob.dying) continue;
      const isHumanoid = mob.kind === 'zombie' || mob.kind === 'zombified_piglin';
      _rayDelta.set(mob.pos.x, mob.pos.y + (isHumanoid ? 1.0 : 0.65), mob.pos.z).sub(origin);
      const proj = _rayDelta.dot(dir);
      if (proj < 0.2 || proj > bestDist) continue;
      const perpSq = _rayDelta.lengthSq() - proj * proj;
      if (perpSq < (isHumanoid ? 0.92 : 0.68)) {
        bestDist = proj;
        closest = mob;
        closestSpecial = null;
      }
    }

    for (const sm of this.specialMobs) {
      if (sm.dying) continue;
      _rayDelta.set(sm.pos.x, sm.pos.y + sm.hitHeight, sm.pos.z).sub(origin);
      const proj = _rayDelta.dot(dir);
      if (proj < 0.2 || proj > bestDist) continue;
      const perpSq = _rayDelta.lengthSq() - proj * proj;
      if (perpSq < sm.hitRadius * sm.hitRadius) {
        bestDist = proj;
        closestSpecial = sm;
        closest = null;
      }
    }

    if (closestSpecial) {
      closestSpecial.vel.x = dir.x * (closestSpecial.kind === 'dimension_boss' ? 1.6 : 4.8);
      closestSpecial.vel.z = dir.z * (closestSpecial.kind === 'dimension_boss' ? 1.6 : 4.8);
      closestSpecial.vel.y = closestSpecial.kind === 'dimension_boss' ? 2.0 : 4.0;
      closestSpecial.hurtTimer = 0.28;
      closestSpecial.aggro = closestSpecial.behavior !== 'passive';
      closestSpecial.hp = Math.max(0, closestSpecial.hp - Math.max(1, damage));
      this.setSpecialHurt(closestSpecial, true);
      let killed = false;
      let extraDrops: MobDropItem[] = [];
      if (closestSpecial.hp <= 0) {
        killed = true;
        closestSpecial.dying = true;
        closestSpecial.deathTimer = 0.65;
        extraDrops = this.getDropsForSpecialMob(closestSpecial);
      }
      soundEngine.playMobSound('zombie');
      return {
        hit: true,
        killed,
        woolDropped: 0,
        meatDropped: 0,
        leatherDropped: 0,
        extraDrops,
        mobName: closestSpecial.name,
        kind: closestSpecial.kind,
        pos: closestSpecial.pos.clone(),
      };
    }

    if (!closest) {
      return { hit: false, killed: false, woolDropped: 0, meatDropped: 0, leatherDropped: 0 };
    }
    const isNetherMob = closest.kind === 'zombie' || closest.kind === 'zombified_piglin';
    closest.vel.x = dir.x * 5.2;
    closest.vel.z = dir.z * 5.2;
    closest.vel.y = 4.4;
    if (isNetherMob) {
      closest.aggro = true;
      closest.aiState = 'chase';
    } else {
      closest.aiState = 'flee';
      closest.fleeTimer = 3.2;
    }
    closest.hurtTimer = 0.28;
    closest.stateTimer = 3.2;
    closest.targetYaw = Math.atan2(dir.x, dir.z);
    closest.hp = Math.max(0, closest.hp - Math.max(1, damage));
    this.setMobHurtMaterial(closest, true);

    let woolDropped = 0;
    let meatDropped = 0;
    let leatherDropped = 0;
    let rottenFleshDropped = 0;
    let goldNuggetDropped = 0;
    let killed = false;

    if (closest.hp <= 0) {
      killed = true;
      closest.dying = true;
      closest.deathTimer = 0.55;
      closest.hurtTimer = 0.55;
      if (closest.kind === 'zombie') {
        rottenFleshDropped = 1 + (Math.random() < 0.6 ? 1 : 0);
      } else if (closest.kind === 'zombified_piglin') {
        rottenFleshDropped = 1;
        goldNuggetDropped = 1 + Math.floor(Math.random() * 3);
      } else {
        meatDropped = 1 + (Math.random() < 0.5 ? 1 : 0);
        if (closest.kind === 'cow') {
          leatherDropped = 1 + (Math.random() < 0.45 ? 1 : 0);
        } else if (closest.kind === 'sheep' && !closest.sheared) {
          closest.sheared = true;
          if (closest.woolGroup) closest.woolGroup.visible = false;
          woolDropped = 1;
        }
      }
    } else if (closest.kind === 'sheep' && !closest.sheared) {
      closest.sheared = true;
      closest.regrowTimer = 35;
      if (closest.woolGroup) closest.woolGroup.visible = false;
      woolDropped = Math.random() < 0.45 ? 2 : 1;
    }

    soundEngine.playMobSound(closest.kind);
    return {
      hit: true,
      killed,
      woolDropped,
      meatDropped,
      leatherDropped,
      rottenFleshDropped,
      goldNuggetDropped,
      kind: closest.kind,
      pos: closest.pos.clone(),
    };
  }

  public update(
    dt: number,
    world: VoxelWorld,
    playerPos: THREE.Vector3
  ): MobUpdateEvent {
    const timeSec = performance.now() * 0.002;
    let playerDamage = 0;
    let attackerName = '';
    const explosions: Array<{ x: number; y: number; z: number; radius: number }> = [];
    const enemyProjectiles: Array<{
      kind: 'fireball' | 'arrow';
      origin: THREE.Vector3;
      dir: THREE.Vector3;
      damage: number;
    }> = [];

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const mob = this.entities[i];
      const curCx = Math.floor(mob.pos.x / CHUNK_SIZE);
      const curCz = Math.floor(mob.pos.z / CHUNK_SIZE);

      // Despawn entity if it crossed into an unloaded chunk or beyond active world radius
      if (!world.hasChunk(curCx, curCz)) {
        this.despawnAtIndex(i);
        continue;
      }
      // Guarantee NO normal passive animals (pig/cow/sheep) ever exist in the Nether
      const isPassive = mob.kind === 'pig' || mob.kind === 'cow' || mob.kind === 'sheep';
      if (isPassive && isInNetherCoords(mob.pos.x, mob.pos.z)) {
        this.despawnAtIndex(i);
        continue;
      }
      mob.chunkKey = chunkKey(curCx, curCz);

      // Handle Minecraft-style death fall animation (red flash + tip sideways)
      if (mob.dying) {
        mob.deathTimer -= dt;
        this.setMobHurtMaterial(mob, true);
        const fallProgress = THREE.MathUtils.clamp(1 - mob.deathTimer / 0.55, 0, 1);
        const eased = fallProgress * fallProgress;
        mob.vel.y -= 20 * dt;
        mob.pos.y += mob.vel.y * dt;
        const groundY = this.getLocalGroundY(world, mob.pos.x, mob.pos.y, mob.pos.z);
        if (mob.pos.y <= groundY) {
          mob.pos.y = groundY;
          mob.vel.y = 0;
        }
        mob.pos.x += mob.vel.x * dt;
        mob.pos.z += mob.vel.z * dt;
        mob.vel.x *= Math.exp(-7 * dt);
        mob.vel.z *= Math.exp(-7 * dt);
        mob.root.position.set(mob.pos.x, mob.pos.y + eased * 0.25, mob.pos.z);
        mob.root.rotation.set(0, mob.yaw, eased * (Math.PI / 2));
        if (mob.deathTimer <= 0) {
          this.despawnAtIndex(i);
        }
        continue;
      }

      if (mob.kind === 'sheep' && mob.sheared) {
        mob.regrowTimer -= dt;
        if (mob.regrowTimer <= 0) {
          mob.sheared = false;
          if (mob.woolGroup) mob.woolGroup.visible = true;
        }
      }

      const dxPlayer = mob.pos.x - playerPos.x;
      const dzPlayer = mob.pos.z - playerPos.z;
      const distSq = dxPlayer * dxPlayer + dzPlayer * dzPlayer;

      // Ambient sound occasionally when near the player
      mob.soundCooldown -= dt;
      if (mob.soundCooldown <= 0) {
        mob.soundCooldown = 8 + Math.random() * 14;
        if (distSq < 18 * 18 && Math.random() < 0.45) {
          soundEngine.playMobSound(mob.kind);
        }
      }

      if (mob.hurtTimer > 0) {
        mob.hurtTimer = Math.max(0, mob.hurtTimer - dt);
        this.setMobHurtMaterial(mob, true);
        const s = 1 + Math.sin((mob.hurtTimer / 0.28) * Math.PI) * 0.14;
        mob.root.scale.set(s, 1 / Math.sqrt(s), s);
      } else {
        this.setMobHurtMaterial(mob, false);
        mob.root.scale.set(1, 1, 1);
      }

      const isNetherMob = mob.kind === 'zombie' || mob.kind === 'zombified_piglin';
      if (mob.attackCooldown && mob.attackCooldown > 0) {
        mob.attackCooldown = Math.max(0, mob.attackCooldown - dt);
      }

      // AI state machine
      if (isNetherMob) {
        const shouldChase =
          mob.kind === 'zombie'
            ? distSq < 16 * 16
            : Boolean(mob.aggro) && distSq < 22 * 22;
        if (shouldChase) {
          mob.aiState = 'chase';
          mob.targetYaw = Math.atan2(playerPos.x - mob.pos.x, playerPos.z - mob.pos.z);
          if (distSq < 1.9 * 1.9 && (mob.attackCooldown ?? 0) <= 0) {
            mob.attackCooldown = mob.kind === 'zombified_piglin' ? 0.95 : 1.15;
            playerDamage += mob.kind === 'zombified_piglin' ? 4 : 3;
            attackerName = mob.kind === 'zombified_piglin' ? 'Zombified Piglin' : 'Zombie';
          }
        } else if (mob.aiState === 'chase') {
          mob.aiState = 'idle';
          mob.stateTimer = 1.4;
        } else if (mob.aiState === 'wander') {
          mob.stateTimer -= dt;
          if (mob.stateTimer <= 0) {
            mob.aiState = 'idle';
            mob.stateTimer = 1.4 + Math.random() * 2.5;
          }
        } else {
          mob.stateTimer -= dt;
          if (mob.stateTimer <= 0) {
            mob.aiState = 'wander';
            mob.stateTimer = 2.0 + Math.random() * 3.0;
            mob.targetYaw = mob.yaw + (Math.random() - 0.5) * 2.4;
          }
        }
      } else if (mob.aiState === 'flee') {
        mob.fleeTimer -= dt;
        if (mob.fleeTimer <= 0) {
          mob.aiState = 'idle';
          mob.stateTimer = 1.2 + Math.random() * 2.0;
        }
      } else if (mob.aiState === 'wander') {
        mob.stateTimer -= dt;
        if (mob.stateTimer <= 0) {
          mob.aiState = 'idle';
          mob.stateTimer = 1.4 + Math.random() * 2.8;
        }
      } else {
        mob.stateTimer -= dt;
        if (mob.stateTimer <= 0) {
          mob.aiState = 'wander';
          mob.stateTimer = 1.6 + Math.random() * 3.0;
          mob.targetYaw = mob.yaw + (Math.random() - 0.5) * 2.4;
        }
      }

      // Smooth yaw interpolation
      let diff = mob.targetYaw - mob.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      mob.yaw += diff * Math.min(1, dt * (mob.aiState === 'flee' || mob.aiState === 'chase' ? 8 : 4.5));

      const isMoving =
        mob.aiState === 'wander' ||
        mob.aiState === 'flee' ||
        (mob.aiState === 'chase' && distSq > 1.4 * 1.4);
      const baseSpeed =
        mob.kind === 'pig' ? 1.6 : mob.kind === 'zombified_piglin' ? 2.1 : mob.kind === 'zombie' ? 1.75 : 1.3;
      const speed = mob.aiState === 'flee' ? baseSpeed * 1.9 : mob.aiState === 'chase' ? baseSpeed * 1.35 : baseSpeed;

      if (isMoving) {
        const vx = Math.sin(mob.yaw) * speed;
        const vz = Math.cos(mob.yaw) * speed;
        const nx = mob.pos.x + vx * dt;
        const nz = mob.pos.z + vz * dt;
        const aheadX = Math.floor(mob.pos.x + Math.sin(mob.yaw) * 0.7);
        const aheadZ = Math.floor(mob.pos.z + Math.cos(mob.yaw) * 0.7);
        const curY = Math.floor(mob.pos.y + 0.1);

        const blockFeet = world.getBlock(aheadX, curY, aheadZ);
        const blockAbove = world.getBlock(aheadX, curY + 1, aheadZ);
        const blockBelow1 = world.getBlock(aheadX, curY - 1, aheadZ);
        const blockBelow2 = world.getBlock(aheadX, curY - 2, aheadZ);
        const blockBelow3 = world.getBlock(aheadX, curY - 3, aheadZ);
        const feetSolid = Boolean(BLOCK_DEFS[blockFeet]?.solid);
        const aboveSolid = Boolean(BLOCK_DEFS[blockAbove]?.solid);
        const cliffAhead =
          !BLOCK_DEFS[blockBelow1]?.solid &&
          !BLOCK_DEFS[blockBelow2]?.solid &&
          !BLOCK_DEFS[blockBelow3]?.solid;

        if (
          blockFeet === BlockId.WATER ||
          blockBelow1 === BlockId.WATER ||
          (cliffAhead && mob.aiState !== 'flee')
        ) {
          mob.targetYaw += Math.PI * (0.65 + Math.random() * 0.5);
        } else if (!feetSolid && !aboveSolid) {
          mob.pos.x = nx;
          mob.pos.z = nz;
        } else if (feetSolid && !aboveSolid) {
          mob.pos.x = nx;
          mob.pos.z = nz;
          if (mob.vel.y <= 0.1) {
            mob.vel.y = 5.4;
          }
        } else {
          mob.targetYaw += Math.PI * (0.6 + Math.random() * 0.6);
        }
      }

      // Soft separation from other mobs so herds spread naturally
      for (let j = i - 1; j >= 0; j--) {
        const other = this.entities[j];
        const sx = mob.pos.x - other.pos.x;
        const sz = mob.pos.z - other.pos.z;
        const sdSq = sx * sx + sz * sz;
        if (sdSq > 0.0001 && sdSq < 0.85 * 0.85) {
          const sd = Math.sqrt(sdSq);
          const push = (0.85 - sd) * 1.8 * dt;
          const px = (sx / sd) * push;
          const pz = (sz / sd) * push;
          mob.pos.x += px;
          mob.pos.z += pz;
          other.pos.x -= px;
          other.pos.z -= pz;
        }
      }

      // Apply knockback & gravity
      if (Math.abs(mob.vel.x) > 0.05 || Math.abs(mob.vel.z) > 0.05) {
        mob.pos.x += mob.vel.x * dt;
        mob.pos.z += mob.vel.z * dt;
        mob.vel.x *= Math.exp(-6 * dt);
        mob.vel.z *= Math.exp(-6 * dt);
      }

      mob.vel.y -= 20 * dt;
      mob.pos.y += mob.vel.y * dt;

      const groundY = this.getLocalGroundY(world, mob.pos.x, mob.pos.y, mob.pos.z);
      if (mob.pos.y <= groundY) {
        mob.pos.y = groundY;
        mob.vel.y = 0;
      }

      mob.root.position.copy(mob.pos);
      mob.root.rotation.y = mob.yaw;

      // Leg, arm & head animation
      if (isMoving) {
        const strideRate =
          (mob.kind === 'pig' ? 9 : 7) * (mob.aiState === 'flee' || mob.aiState === 'chase' ? 1.45 : 1);
        mob.walkPhase += dt * strideRate;
        const swing = Math.sin(mob.walkPhase) * 0.45;
        mob.legs[0].rotation.x = swing;
        if (mob.legs[1]) mob.legs[1].rotation.x = -swing;
        if (mob.legs[2]) mob.legs[2].rotation.x = -swing;
        if (mob.legs[3]) mob.legs[3].rotation.x = swing;
        if (mob.arms && mob.arms.length === 2) {
          const lunge = mob.aiState === 'chase' ? Math.sin(mob.walkPhase * 1.5) * 0.16 : 0;
          mob.arms[0].rotation.x = -Math.PI * 0.42 + lunge;
          mob.arms[1].rotation.x = -Math.PI * 0.42 - lunge;
        }
        mob.head.rotation.x = Math.sin(mob.walkPhase * 0.5) * 0.08;
      } else {
        for (const leg of mob.legs) {
          leg.rotation.x *= Math.exp(-10 * dt);
        }
        mob.head.rotation.x = Math.sin(timeSec + mob.walkPhase) * 0.09;
      }
    }

    // Update Blaze, Creeper, Skeleton, Dimension Guardian Boss, and Custom Mod Mobs
    for (let i = this.specialMobs.length - 1; i >= 0; i--) {
      const sm = this.specialMobs[i];
      if (sm.dying) {
        sm.deathTimer -= dt;
        const p = THREE.MathUtils.clamp(1 - sm.deathTimer / 0.65, 0, 1);
        sm.root.rotation.z = p * (Math.PI / 2);
        if (sm.deathTimer <= 0) {
          this.disposeSpecialMob(sm);
          this.specialMobs.splice(i, 1);
        }
        continue;
      }

      if (sm.hurtTimer > 0) {
        sm.hurtTimer = Math.max(0, sm.hurtTimer - dt);
        this.setSpecialHurt(sm, true);
      } else {
        this.setSpecialHurt(sm, false);
      }
      sm.attackCooldown = Math.max(0, sm.attackCooldown - dt);

      const dx = playerPos.x - sm.pos.x;
      const dz = playerPos.z - sm.pos.z;
      const dist = Math.hypot(dx, dz);

      // Boss Phase 2 transformation at <= 50% HP
      if (sm.kind === 'dimension_boss' && !sm.phase2 && sm.hp <= sm.maxHp * 0.5) {
        sm.phase2 = true;
        sm.speed = 3.45;
        sm.attackDamage = 10;
        sm.shockwaveTimer = 1.6;
        for (const m of sm.meshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && mat.emissive && mat.emissiveIntensity > 0.2) {
            mat.color.set('#EF4444');
            mat.emissive.set('#DC2626');
            mat.emissiveIntensity = 1.15;
          }
        }
        explosions.push({ x: sm.pos.x, y: sm.pos.y + 0.6, z: sm.pos.z, radius: 2.2 });
      }

      if (sm.orbitGroup) {
        sm.orbitGroup.rotation.y += dt * (sm.kind === 'dimension_boss' ? (sm.phase2 ? 3.8 : 1.8) : 2.5);
      }

      // Tamed Wolf & Cat follow AI + Wolf guards player against hostile mobs
      if (sm.tamed && (sm.kind === 'wolf' || sm.kind === 'cat')) {
        let targetEnemy: SpecialMobEntity | null = null;
        if (sm.kind === 'wolf') {
          let bestEnemyDist = 11;
          for (const other of this.specialMobs) {
            if (other.dying || other === sm || other.tamed || other.behavior !== 'hostile') continue;
            const ed = Math.hypot(other.pos.x - sm.pos.x, other.pos.z - sm.pos.z);
            if (ed < bestEnemyDist) {
              bestEnemyDist = ed;
              targetEnemy = other;
            }
          }
        }
        const goalX = targetEnemy ? targetEnemy.pos.x : playerPos.x;
        const goalZ = targetEnemy ? targetEnemy.pos.z : playerPos.z;
        const gdx = goalX - sm.pos.x;
        const gdz = goalZ - sm.pos.z;
        const gdist = Math.hypot(gdx, gdz);
        const stopAt = targetEnemy ? 1.5 : 3.4;
        if (gdist > 26 && !targetEnemy) {
          sm.pos.set(playerPos.x + 1.8, playerPos.y + 0.5, playerPos.z + 1.8);
        } else if (gdist > stopAt) {
          sm.targetYaw = Math.atan2(gdx, gdz);
          sm.yaw += (sm.targetYaw - sm.yaw) * Math.min(1, dt * 7);
          const nx = sm.pos.x + Math.sin(sm.yaw) * sm.speed * dt;
          const nz = sm.pos.z + Math.cos(sm.yaw) * sm.speed * dt;
          const curY = Math.floor(sm.pos.y + 0.2);
          const feetSolid = Boolean(BLOCK_DEFS[world.getBlock(Math.floor(nx), curY, Math.floor(nz))]?.solid);
          const headSolid = Boolean(BLOCK_DEFS[world.getBlock(Math.floor(nx), curY + 1, Math.floor(nz))]?.solid);
          if (!feetSolid && !headSolid) {
            sm.pos.x = nx;
            sm.pos.z = nz;
          } else if (feetSolid && !headSolid && sm.vel.y <= 0.1) {
            sm.vel.y = 5.4;
          }
          sm.walkPhase += dt * 10;
          const swing = Math.sin(sm.walkPhase) * 0.5;
          sm.legs.forEach((leg, li) => {
            leg.rotation.x = li % 2 === 0 ? swing : -swing;
          });
        }
        if (targetEnemy && gdist < 2.2 && sm.attackCooldown <= 0) {
          sm.attackCooldown = 0.85;
          targetEnemy.hp = Math.max(0, targetEnemy.hp - 4);
          targetEnemy.hurtTimer = 0.28;
          this.setSpecialHurt(targetEnemy, true);
          if (targetEnemy.hp <= 0) {
            targetEnemy.dying = true;
            targetEnemy.deathTimer = 0.65;
          }
        }
        sm.pos.y += sm.vel.y * dt;
        sm.vel.y -= 20 * dt;
        const gY = this.getLocalGroundY(world, sm.pos.x, sm.pos.y, sm.pos.z);
        if (sm.pos.y <= gY) {
          sm.pos.y = gY;
          sm.vel.y = 0;
        }
        sm.root.position.copy(sm.pos);
        sm.root.rotation.y = sm.yaw;
        continue;
      }

      const aggroRange = sm.kind === 'dimension_boss' ? 42 : 20;
      const shouldChase = sm.aggro && dist < aggroRange;

      if (sm.kind === 'dimension_boss' && sm.phase2 && shouldChase) {
        sm.shockwaveTimer = (sm.shockwaveTimer ?? 3.5) - dt;
        if (sm.shockwaveTimer <= 0) {
          sm.shockwaveTimer = 4.2;
          const baseDir = new THREE.Vector3(dx, 0.2, dz).normalize();
          for (const spread of [-0.28, 0, 0.28]) {
            const d = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
            enemyProjectiles.push({
              kind: 'fireball',
              origin: new THREE.Vector3(sm.pos.x, sm.pos.y + 2.1, sm.pos.z),
              dir: d,
              damage: 5,
            });
          }
          explosions.push({ x: sm.pos.x, y: sm.pos.y + 0.5, z: sm.pos.z, radius: 1.8 });
        }
      }

      if (shouldChase) {
        sm.targetYaw = Math.atan2(dx, dz);
        let diff = sm.targetYaw - sm.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        sm.yaw += diff * Math.min(1, dt * 6.5);

        if (sm.kind === 'creeper') {
          if (dist < 3.4) {
            sm.fuseTimer += dt;
            const pulse = 1 + Math.sin(sm.fuseTimer * 28) * 0.14;
            sm.root.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
            if (sm.fuseTimer > 1.35) {
              explosions.push({ x: sm.pos.x, y: sm.pos.y + 0.5, z: sm.pos.z, radius: 3.6 });
              this.disposeSpecialMob(sm);
              this.specialMobs.splice(i, 1);
              continue;
            }
          } else {
            sm.fuseTimer = Math.max(0, sm.fuseTimer - dt * 1.4);
            sm.root.scale.set(1, 1, 1);
          }
        } else if (sm.kind === 'blaze' || sm.kind === 'skeleton') {
          if (dist < 18 && dist > 2.5 && sm.attackCooldown <= 0) {
            sm.attackCooldown = sm.kind === 'blaze' ? 2.4 : 2.2;
            const from = new THREE.Vector3(sm.pos.x, sm.pos.y + (sm.kind === 'blaze' ? 1.35 : 1.45), sm.pos.z);
            const to = new THREE.Vector3(playerPos.x, playerPos.y + 1.1, playerPos.z);
            enemyProjectiles.push({
              kind: sm.kind === 'blaze' ? 'fireball' : 'arrow',
              origin: from,
              dir: to.sub(from).normalize(),
              damage: sm.attackDamage,
            });
          }
        } else if (dist < (sm.kind === 'dimension_boss' ? 3.2 : 2.0) && sm.attackCooldown <= 0) {
          sm.attackCooldown = sm.kind === 'dimension_boss' ? 1.25 : 1.1;
          playerDamage += sm.attackDamage;
          attackerName = sm.name;
        }

        const stopDist = sm.kind === 'blaze' || sm.kind === 'skeleton' ? 6.5 : sm.kind === 'dimension_boss' ? 2.2 : 1.5;
        if (dist > stopDist) {
          const nx = sm.pos.x + Math.sin(sm.yaw) * sm.speed * dt;
          const nz = sm.pos.z + Math.cos(sm.yaw) * sm.speed * dt;
          const curY = Math.floor(sm.pos.y + 0.2);
          const feetSolid = Boolean(BLOCK_DEFS[world.getBlock(Math.floor(nx), curY, Math.floor(nz))]?.solid);
          const headSolid = Boolean(BLOCK_DEFS[world.getBlock(Math.floor(nx), curY + 1, Math.floor(nz))]?.solid);
          if (!feetSolid && !headSolid) {
            sm.pos.x = nx;
            sm.pos.z = nz;
          } else if (feetSolid && !headSolid && sm.vel.y <= 0.1) {
            sm.vel.y = 5.6;
          }
          sm.walkPhase += dt * 7;
          const swing = Math.sin(sm.walkPhase) * 0.45;
          sm.legs.forEach((leg, li) => {
            leg.rotation.x = li % 2 === 0 ? swing : -swing;
          });
        }
      } else {
        sm.stateTimer -= dt;
        if (sm.stateTimer <= 0) {
          sm.stateTimer = 2.0 + Math.random() * 2.5;
          sm.targetYaw += (Math.random() - 0.5) * 2.2;
        }
        sm.yaw += (sm.targetYaw - sm.yaw) * Math.min(1, dt * 3);
      }

      sm.pos.x += sm.vel.x * dt;
      sm.pos.z += sm.vel.z * dt;
      sm.vel.x *= Math.exp(-6 * dt);
      sm.vel.z *= Math.exp(-6 * dt);
      sm.vel.y -= (sm.hoverHeight > 0 ? 4 : 20) * dt;
      sm.pos.y += sm.vel.y * dt;

      const gY = this.getLocalGroundY(world, sm.pos.x, sm.pos.y, sm.pos.z) + sm.hoverHeight * (0.25 + 0.12 * Math.sin(timeSec * 2 + sm.walkPhase));
      if (sm.pos.y <= gY) {
        sm.pos.y = gY;
        sm.vel.y = 0;
      }
      sm.root.position.copy(sm.pos);
      sm.root.rotation.y = sm.yaw;
    }

    return { playerDamage, attackerName, explosions, enemyProjectiles };
  }

  private getLocalGroundY(
    world: VoxelWorld,
    x: number,
    curY: number,
    z: number
  ): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const topCheck = Math.min(46, Math.floor(curY + 1.2));
    for (let y = topCheck; y >= 1; y--) {
      const b = world.getBlock(ix, y, iz);
      if (BLOCK_DEFS[b]?.solid) return y + 1;
    }
    return WATER_Y + 1;
  }

  public dispose(): void {
    this.clearAll();
    this.pool.pig.length = 0;
    this.pool.cow.length = 0;
    this.pool.sheep.length = 0;
    this.pool.zombie.length = 0;
    this.pool.zombified_piglin.length = 0;
    for (const species of Object.values(this.geos)) {
      for (const geo of Object.values(species.parts)) {
        geo.dispose();
      }
    }
    this.matPig.dispose();
    this.matCow.dispose();
    this.matSheep.dispose();
    this.matZombie.dispose();
    this.matPiglin.dispose();
    this.matGoldSword.dispose();
    this.hurtMatPig.dispose();
    this.hurtMatCow.dispose();
    this.hurtMatSheep.dispose();
    this.hurtMatZombie.dispose();
    this.hurtMatPiglin.dispose();
    this.texPig.dispose();
    this.texCow.dispose();
    this.texSheep.dispose();
    this.texZombie.dispose();
    this.texPiglin.dispose();
  }
}
