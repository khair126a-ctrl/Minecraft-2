import * as THREE from 'three';
import { soundEngine } from './audio';
import { BLOCK_DEFS, BlockId } from './types';
import { CHUNK_SIZE, chunkKey, VoxelWorld, WATER_Y } from './world';

export type AnimalKind = 'pig' | 'cow' | 'sheep';
export type MobAIState = 'idle' | 'wander' | 'flee';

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
  woolGroup: THREE.Group | null;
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
  walkPhase: number;
  soundCooldown: number;
}

const MAX_ACTIVE_MOBS = 24;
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

export class EntityManager {
  private readonly scene: THREE.Scene;
  private readonly entities: AnimalMobEntity[] = [];
  private readonly pool: Record<AnimalKind, AnimalMobEntity[]> = {
    pig: [],
    cow: [],
    sheep: [],
  };
  private readonly spawnedChunkKeys = new Set<string>();
  private shadowsEnabled = false;
  private nextEntitySeq = 1;

  // Shared geometry & materials (zero GPU allocation churn during chunk streaming)
  private readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  private readonly matPigBody = new THREE.MeshStandardMaterial({
    color: 0xf0a6ae,
    roughness: 0.85,
    metalness: 0.02,
  });
  private readonly matPigSnout = new THREE.MeshStandardMaterial({
    color: 0xdf828d,
    roughness: 0.72,
    metalness: 0.02,
  });
  private readonly matPigDark = new THREE.MeshStandardMaterial({
    color: 0x62323a,
    roughness: 0.9,
    metalness: 0.02,
  });
  private readonly matCowHide = new THREE.MeshStandardMaterial({
    color: 0x4b3626,
    roughness: 0.88,
    metalness: 0.02,
  });
  private readonly matCowPatch = new THREE.MeshStandardMaterial({
    color: 0xece7de,
    roughness: 0.86,
    metalness: 0.02,
  });
  private readonly matCowMuzzle = new THREE.MeshStandardMaterial({
    color: 0xd3b7a6,
    roughness: 0.76,
    metalness: 0.02,
  });
  private readonly matCowHorn = new THREE.MeshStandardMaterial({
    color: 0xc9c1b0,
    roughness: 0.58,
    metalness: 0.05,
  });
  private readonly matSheepWool = new THREE.MeshStandardMaterial({
    color: 0xf3f2ec,
    roughness: 0.94,
    metalness: 0.01,
  });
  private readonly matSheepSkin = new THREE.MeshStandardMaterial({
    color: 0xdfc1ad,
    roughness: 0.82,
    metalness: 0.02,
  });
  private readonly matSheepHoof = new THREE.MeshStandardMaterial({
    color: 0x5c4f47,
    roughness: 0.9,
    metalness: 0.02,
  });
  private readonly matEye = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.35,
    metalness: 0.05,
  });
  private readonly matEyeWhite = new THREE.MeshStandardMaterial({
    color: 0xf7f7f7,
    roughness: 0.45,
    metalness: 0.02,
  });

  constructor(scene: THREE.Scene) {
    this.scene = scene;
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
  }

  private box(
    mat: THREE.Material,
    sx: number,
    sy: number,
    sz: number,
    px: number,
    py: number,
    pz: number
  ): THREE.Mesh {
    const m = new THREE.Mesh(this.unitBox, mat);
    m.scale.set(sx, sy, sz);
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
      // Body + curly tail accent
      root.add(this.box(this.matPigBody, 0.56, 0.46, 0.88, 0, 0.54, 0));
      root.add(this.box(this.matPigSnout, 0.1, 0.1, 0.08, 0, 0.62, -0.46));

      // Head + snout + nostrils + ears + eyes
      head.position.set(0, 0.62, 0.46);
      head.add(this.box(this.matPigBody, 0.44, 0.42, 0.42, 0, 0, 0.12));
      head.add(this.box(this.matPigSnout, 0.24, 0.16, 0.08, 0, -0.05, 0.35));
      head.add(this.box(this.matPigDark, 0.05, 0.05, 0.02, -0.06, -0.04, 0.395));
      head.add(this.box(this.matPigDark, 0.05, 0.05, 0.02, 0.06, -0.04, 0.395));
      head.add(this.box(this.matPigSnout, 0.1, 0.12, 0.06, -0.2, 0.18, 0.08));
      head.add(this.box(this.matPigSnout, 0.1, 0.12, 0.06, 0.2, 0.18, 0.08));
      head.add(this.box(this.matEyeWhite, 0.08, 0.06, 0.02, -0.14, 0.06, 0.335));
      head.add(this.box(this.matEyeWhite, 0.08, 0.06, 0.02, 0.14, 0.06, 0.335));
      head.add(this.box(this.matEye, 0.045, 0.05, 0.025, -0.15, 0.06, 0.34));
      head.add(this.box(this.matEye, 0.045, 0.05, 0.025, 0.15, 0.06, 0.34));
      root.add(head);

      const legOffsets: Array<[number, number]> = [
        [-0.17, 0.28],
        [0.17, 0.28],
        [-0.17, -0.28],
        [0.17, -0.28],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = this.box(this.matPigBody, 0.16, 0.32, 0.16, lx, 0.16, lz);
        root.add(leg);
        legs.push(leg);
      }
    } else if (kind === 'cow') {
      // Cow body + spots + pink udder accent
      root.add(this.box(this.matCowHide, 0.68, 0.62, 1.08, 0, 0.78, 0));
      root.add(this.box(this.matCowPatch, 0.7, 0.24, 0.36, 0, 0.86, 0.14));
      root.add(this.box(this.matCowPatch, 0.7, 0.22, 0.28, 0, 0.7, -0.24));
      root.add(this.box(this.matPigBody, 0.28, 0.1, 0.26, 0, 0.44, -0.26));

      // Head + blaze + muzzle + horns + ears + eyes
      head.position.set(0, 0.94, 0.56);
      head.add(this.box(this.matCowHide, 0.46, 0.46, 0.4, 0, 0, 0.16));
      head.add(this.box(this.matCowPatch, 0.16, 0.18, 0.41, -0.05, 0.08, 0.165));
      head.add(this.box(this.matCowMuzzle, 0.32, 0.18, 0.09, 0, -0.1, 0.38));
      head.add(this.box(this.matCowHorn, 0.07, 0.16, 0.07, -0.22, 0.24, 0.14));
      head.add(this.box(this.matCowHorn, 0.07, 0.16, 0.07, 0.22, 0.24, 0.14));
      head.add(this.box(this.matCowHide, 0.1, 0.09, 0.06, -0.27, 0.1, 0.14));
      head.add(this.box(this.matCowHide, 0.1, 0.09, 0.06, 0.27, 0.1, 0.14));
      head.add(this.box(this.matEye, 0.06, 0.06, 0.02, -0.14, 0.07, 0.365));
      head.add(this.box(this.matEye, 0.06, 0.06, 0.02, 0.14, 0.07, 0.365));
      root.add(head);

      const legOffsets: Array<[number, number]> = [
        [-0.21, 0.35],
        [0.21, 0.35],
        [-0.21, -0.35],
        [0.21, -0.35],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = this.box(this.matCowHide, 0.18, 0.48, 0.18, lx, 0.24, lz);
        root.add(leg);
        legs.push(leg);
      }
    } else {
      // Sheep: inner sheared body + toggleable fluffy wool coat
      root.add(this.box(this.matSheepSkin, 0.48, 0.42, 0.86, 0, 0.64, 0));
      woolGroup = new THREE.Group();
      woolGroup.add(this.box(this.matSheepWool, 0.68, 0.56, 0.98, 0, 0.66, 0));
      root.add(woolGroup);

      // Head + fluffy brow + ears + eyes + muzzle
      head.position.set(0, 0.82, 0.48);
      head.add(this.box(this.matSheepSkin, 0.36, 0.36, 0.38, 0, 0, 0.14));
      head.add(this.box(this.matSheepWool, 0.42, 0.16, 0.34, 0, 0.15, 0.1));
      head.add(this.box(this.matSheepSkin, 0.1, 0.1, 0.06, -0.22, 0.06, 0.08));
      head.add(this.box(this.matSheepSkin, 0.1, 0.1, 0.06, 0.22, 0.06, 0.08));
      head.add(this.box(this.matEyeWhite, 0.08, 0.06, 0.02, -0.11, 0.04, 0.335));
      head.add(this.box(this.matEyeWhite, 0.08, 0.06, 0.02, 0.11, 0.04, 0.335));
      head.add(this.box(this.matEye, 0.045, 0.05, 0.025, -0.1, 0.04, 0.34));
      head.add(this.box(this.matEye, 0.045, 0.05, 0.025, 0.1, 0.04, 0.34));
      root.add(head);

      const legOffsets: Array<[number, number]> = [
        [-0.17, 0.28],
        [0.17, 0.28],
        [-0.17, -0.28],
        [0.17, -0.28],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = this.box(this.matSheepHoof, 0.16, 0.42, 0.16, lx, 0.21, lz);
        root.add(leg);
        legs.push(leg);
      }
    }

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
      walkPhase: 0,
      soundCooldown: 6,
    };
  }

  private acquireEntity(kind: AnimalKind): AnimalMobEntity {
    const reused = this.pool[kind].pop();
    const entity = reused ?? this.createAnimalRig(kind);
    entity.active = true;
    entity.sheared = false;
    entity.regrowTimer = 0;
    if (entity.woolGroup) entity.woolGroup.visible = true;
    entity.root.scale.set(1, 1, 1);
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
    this.spawnedChunkKeys.clear();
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
    const biome = world.getBiomeAt(centerX, centerZ);
    const spawnChanceHash = seededHash(world.seed, cx, cz, 101);
    const isNearOrigin = Math.abs(cx) <= 1 && Math.abs(cz) <= 1;

    let spawnProbability = 0.24;
    if (biome === 'Oak Forest' || biome === 'Cherry Blossom') {
      spawnProbability = 0.36;
    } else if (biome === 'Herobrine') {
      spawnProbability = 0.14;
    } else if (biome === 'Sandy Cove') {
      spawnProbability = 0.16;
    } else if (biome === 'Mountain') {
      spawnProbability = 0.14;
    }

    if (isNearOrigin && (cx !== 0 || cz !== 0)) {
      spawnProbability = Math.max(spawnProbability, 0.58);
    }

    if (spawnChanceHash > spawnProbability) return;

    const herdRoll = seededHash(world.seed, cx, cz, 202);
    const count = herdRoll > 0.58 ? 2 : 1;
    const speciesRoll = seededHash(world.seed, cx, cz, 303);
    const herdKind: AnimalKind =
      biome === 'Sandy Cove'
        ? 'pig'
        : biome === 'Mountain'
          ? speciesRoll < 0.7
            ? 'sheep'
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

      const kind: AnimalKind =
        i === 1 && seededHash(world.seed, cx, cz, 505) > 0.72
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
  }

  public onChunkUnloaded(cx: number, cz: number): void {
    const key = chunkKey(cx, cz);
    this.spawnedChunkKeys.delete(key);
    for (let i = this.entities.length - 1; i >= 0; i--) {
      if (this.entities[i].chunkKey === key) {
        this.despawnAtIndex(i);
      }
    }
  }

  public pokeMobAtRay(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist = 3.8
  ): { hit: boolean; woolDropped: number; kind?: AnimalKind } {
    let closest: AnimalMobEntity | null = null;
    let bestDist = maxDist;

    for (const mob of this.entities) {
      _rayDelta.set(mob.pos.x, mob.pos.y + 0.65, mob.pos.z).sub(origin);
      const proj = _rayDelta.dot(dir);
      if (proj < 0.2 || proj > bestDist) continue;
      const perpSq = _rayDelta.lengthSq() - proj * proj;
      if (perpSq < 0.64) {
        bestDist = proj;
        closest = mob;
      }
    }

    if (!closest) return { hit: false, woolDropped: 0 };
    closest.vel.x = dir.x * 5.0;
    closest.vel.z = dir.z * 5.0;
    closest.vel.y = 4.4;
    closest.aiState = 'flee';
    closest.fleeTimer = 3.2;
    closest.hurtTimer = 0.28;
    closest.stateTimer = 3.2;
    closest.targetYaw = Math.atan2(dir.x, dir.z);

    let woolDropped = 0;
    if (closest.kind === 'sheep' && !closest.sheared) {
      closest.sheared = true;
      closest.regrowTimer = 35;
      if (closest.woolGroup) closest.woolGroup.visible = false;
      woolDropped = Math.random() < 0.45 ? 2 : 1;
    }

    soundEngine.playMobSound(closest.kind);
    return { hit: true, woolDropped, kind: closest.kind };
  }

  public update(dt: number, world: VoxelWorld, playerPos: THREE.Vector3): void {
    const timeSec = performance.now() * 0.002;

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const mob = this.entities[i];
      const curCx = Math.floor(mob.pos.x / CHUNK_SIZE);
      const curCz = Math.floor(mob.pos.z / CHUNK_SIZE);

      // Despawn entity if it crossed into an unloaded chunk or beyond active world radius
      if (!world.hasChunk(curCx, curCz)) {
        this.despawnAtIndex(i);
        continue;
      }
      mob.chunkKey = chunkKey(curCx, curCz);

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
        const s = 1 + Math.sin((mob.hurtTimer / 0.28) * Math.PI) * 0.14;
        mob.root.scale.set(s, 1 / Math.sqrt(s), s);
      } else {
        mob.root.scale.set(1, 1, 1);
      }

      // AI state machine
      if (mob.aiState === 'flee') {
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
      mob.yaw += diff * Math.min(1, dt * (mob.aiState === 'flee' ? 8 : 4.5));

      const isMoving = mob.aiState === 'wander' || mob.aiState === 'flee';
      const baseSpeed = mob.kind === 'pig' ? 1.6 : 1.3;
      const speed = mob.aiState === 'flee' ? baseSpeed * 1.9 : baseSpeed;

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

      // Leg & head animation
      if (isMoving) {
        const strideRate =
          (mob.kind === 'pig' ? 9 : 7) * (mob.aiState === 'flee' ? 1.45 : 1);
        mob.walkPhase += dt * strideRate;
        const swing = Math.sin(mob.walkPhase) * 0.45;
        mob.legs[0].rotation.x = swing;
        mob.legs[1].rotation.x = -swing;
        mob.legs[2].rotation.x = -swing;
        mob.legs[3].rotation.x = swing;
        mob.head.rotation.x = Math.sin(mob.walkPhase * 0.5) * 0.08;
      } else {
        for (const leg of mob.legs) {
          leg.rotation.x *= Math.exp(-10 * dt);
        }
        mob.head.rotation.x = Math.sin(timeSec + mob.walkPhase) * 0.09;
      }
    }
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
    this.unitBox.dispose();
    this.matPigBody.dispose();
    this.matPigSnout.dispose();
    this.matPigDark.dispose();
    this.matCowHide.dispose();
    this.matCowPatch.dispose();
    this.matCowMuzzle.dispose();
    this.matCowHorn.dispose();
    this.matSheepWool.dispose();
    this.matSheepSkin.dispose();
    this.matSheepHoof.dispose();
    this.matEye.dispose();
    this.matEyeWhite.dispose();
  }
}
