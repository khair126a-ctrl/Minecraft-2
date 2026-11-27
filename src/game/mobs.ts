import * as THREE from 'three';
import { soundEngine } from './audio';
import { BLOCK_DEFS, BlockId } from './types';
import { VoxelWorld, WATER_Y } from './world';

export type MobKind = 'pig' | 'cow';

interface MobEntity {
  kind: MobKind;
  group: THREE.Group;
  head: THREE.Group;
  legs: THREE.Mesh[];
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  targetYaw: number;
  walkPhase: number;
  moveTimer: number;
  idleTimer: number;
  soundCooldown: number;
  moving: boolean;
}

const _mobDir = new THREE.Vector3();

export class MobManager {
  private scene: THREE.Scene;
  private mobs: MobEntity[] = [];
  private unitBox = new THREE.BoxGeometry(1, 1, 1);

  // Shared materials to minimize WebGL memory & draw state churn on mobile
  private matPigBody = new THREE.MeshLambertMaterial({ color: 0xf0a6ae });
  private matPigSnout = new THREE.MeshLambertMaterial({ color: 0xdf828d });
  private matPigDark = new THREE.MeshLambertMaterial({ color: 0x62323a });
  private matCowHide = new THREE.MeshLambertMaterial({ color: 0x4b3626 });
  private matCowPatch = new THREE.MeshLambertMaterial({ color: 0xece7de });
  private matCowMuzzle = new THREE.MeshLambertMaterial({ color: 0xd3b7a6 });
  private matCowHorn = new THREE.MeshLambertMaterial({ color: 0xc9c1b0 });
  private matEye = new THREE.MeshLambertMaterial({ color: 0x16181d });
  private matEyeWhite = new THREE.MeshLambertMaterial({ color: 0xf7f7f7 });

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    for (let i = 0; i < 6; i++) {
      this.mobs.push(this.createMob('pig'));
      this.mobs.push(this.createMob('cow'));
    }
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
    return m;
  }

  private createMob(kind: MobKind): MobEntity {
    const group = new THREE.Group();
    const head = new THREE.Group();
    const legs: THREE.Mesh[] = [];

    if (kind === 'pig') {
      // Body
      group.add(this.box(this.matPigBody, 0.56, 0.46, 0.88, 0, 0.54, 0));

      // Head + snout + eyes
      head.position.set(0, 0.62, 0.46);
      head.add(this.box(this.matPigBody, 0.44, 0.42, 0.42, 0, 0, 0.12));
      head.add(this.box(this.matPigSnout, 0.24, 0.16, 0.08, 0, -0.05, 0.35));
      head.add(this.box(this.matPigDark, 0.05, 0.05, 0.02, -0.06, -0.04, 0.395));
      head.add(this.box(this.matPigDark, 0.05, 0.05, 0.02, 0.06, -0.04, 0.395));
      head.add(this.box(this.matEyeWhite, 0.08, 0.06, 0.02, -0.14, 0.06, 0.335));
      head.add(this.box(this.matEyeWhite, 0.08, 0.06, 0.02, 0.14, 0.06, 0.335));
      head.add(this.box(this.matEye, 0.045, 0.05, 0.025, -0.15, 0.06, 0.34));
      head.add(this.box(this.matEye, 0.045, 0.05, 0.025, 0.15, 0.06, 0.34));
      group.add(head);

      // 4 legs
      const legOffsets: Array<[number, number]> = [
        [-0.17, 0.28],
        [0.17, 0.28],
        [-0.17, -0.28],
        [0.17, -0.28],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = this.box(this.matPigBody, 0.16, 0.32, 0.16, lx, 0.16, lz);
        group.add(leg);
        legs.push(leg);
      }
    } else {
      // Cow body + white spots
      group.add(this.box(this.matCowHide, 0.68, 0.62, 1.08, 0, 0.78, 0));
      group.add(this.box(this.matCowPatch, 0.7, 0.24, 0.36, 0, 0.86, 0.14));
      group.add(this.box(this.matCowPatch, 0.7, 0.22, 0.28, 0, 0.7, -0.24));

      // Head + horns + muzzle + eyes
      head.position.set(0, 0.94, 0.56);
      head.add(this.box(this.matCowHide, 0.46, 0.46, 0.4, 0, 0, 0.16));
      head.add(this.box(this.matCowPatch, 0.16, 0.18, 0.41, -0.05, 0.08, 0.165));
      head.add(this.box(this.matCowMuzzle, 0.32, 0.18, 0.09, 0, -0.1, 0.38));
      head.add(this.box(this.matCowHorn, 0.07, 0.16, 0.07, -0.22, 0.24, 0.14));
      head.add(this.box(this.matCowHorn, 0.07, 0.16, 0.07, 0.22, 0.24, 0.14));
      head.add(this.box(this.matEye, 0.06, 0.06, 0.02, -0.14, 0.07, 0.365));
      head.add(this.box(this.matEye, 0.06, 0.06, 0.02, 0.14, 0.07, 0.365));
      group.add(head);

      const legOffsets: Array<[number, number]> = [
        [-0.21, 0.35],
        [0.21, 0.35],
        [-0.21, -0.35],
        [0.21, -0.35],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = this.box(this.matCowHide, 0.18, 0.48, 0.18, lx, 0.24, lz);
        group.add(leg);
        legs.push(leg);
      }
    }

    this.scene.add(group);
    return {
      kind,
      group,
      head,
      legs,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      targetYaw: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * 6,
      moveTimer: 1 + Math.random() * 2,
      idleTimer: Math.random() * 2,
      soundCooldown: 4 + Math.random() * 10,
      moving: false,
    };
  }

  private findSpawnSpotNear(
    world: VoxelWorld,
    cx: number,
    cz: number,
    minR: number,
    maxR: number
  ): THREE.Vector3 | null {
    for (let attempt = 0; attempt < 14; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = minR + Math.random() * (maxR - minR);
      const tx = Math.floor(cx + Math.cos(ang) * dist);
      const tz = Math.floor(cz + Math.sin(ang) * dist);
      const sy = world.getSurfaceY(tx, tz);
      if (sy <= WATER_Y + 1) continue;
      const topBlock = world.getBlock(tx, sy - 1, tz);
      if (topBlock === BlockId.WATER || topBlock === BlockId.AIR) continue;
      return new THREE.Vector3(tx + 0.5, sy, tz + 0.5);
    }
    return null;
  }

  public populateAround(world: VoxelWorld, px: number, pz: number): void {
    for (const mob of this.mobs) {
      const spot = this.findSpawnSpotNear(world, px, pz, 10, 34);
      if (spot) {
        mob.pos.copy(spot);
      } else {
        const sy = world.getSurfaceY(px + 8, pz + 8);
        mob.pos.set(px + 8, sy, pz + 8);
      }
      mob.vel.set(0, 0, 0);
      mob.group.position.copy(mob.pos);
    }
  }

  public pokeMobAtRay(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist = 3.6
  ): boolean {
    let closest: MobEntity | null = null;
    let bestDist = maxDist;

    for (const mob of this.mobs) {
      _mobDir.set(mob.pos.x, mob.pos.y + 0.65, mob.pos.z).sub(origin);
      const proj = _mobDir.dot(dir);
      if (proj < 0.2 || proj > bestDist) continue;
      const perpSq = _mobDir.lengthSq() - proj * proj;
      if (perpSq < 0.62) {
        bestDist = proj;
        closest = mob;
      }
    }

    if (!closest) return false;
    closest.vel.x = dir.x * 4.5;
    closest.vel.z = dir.z * 4.5;
    closest.vel.y = 4.2;
    closest.moving = true;
    closest.moveTimer = 2.4;
    closest.targetYaw = Math.atan2(dir.x, dir.z);
    soundEngine.playMobSound(closest.kind);
    return true;
  }

  public update(dt: number, world: VoxelWorld, playerPos: THREE.Vector3): void {
    for (const mob of this.mobs) {
      const distSq =
        (mob.pos.x - playerPos.x) * (mob.pos.x - playerPos.x) +
        (mob.pos.z - playerPos.z) * (mob.pos.z - playerPos.z);

      // Recycle mobs that wander too far away
      if (distSq > 58 * 58) {
        const spot = this.findSpawnSpotNear(world, playerPos.x, playerPos.z, 16, 36);
        if (spot) {
          mob.pos.copy(spot);
          mob.vel.set(0, 0, 0);
        }
      }

      // Ambient sound occasionally when nearby
      mob.soundCooldown -= dt;
      if (mob.soundCooldown <= 0) {
        mob.soundCooldown = 8 + Math.random() * 14;
        if (distSq < 18 * 18 && Math.random() < 0.45) {
          soundEngine.playMobSound(mob.kind);
        }
      }

      // Wander state machine
      if (mob.moving) {
        mob.moveTimer -= dt;
        if (mob.moveTimer <= 0) {
          mob.moving = false;
          mob.idleTimer = 1.4 + Math.random() * 2.8;
        }
      } else {
        mob.idleTimer -= dt;
        if (mob.idleTimer <= 0) {
          mob.moving = true;
          mob.moveTimer = 1.5 + Math.random() * 3.0;
          mob.targetYaw = mob.yaw + (Math.random() - 0.5) * 2.4;
        }
      }

      // Smooth yaw turn
      let diff = mob.targetYaw - mob.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      mob.yaw += diff * Math.min(1, dt * 4.5);

      const speed = mob.kind === 'pig' ? 1.55 : 1.25;
      if (mob.moving) {
        const vx = Math.sin(mob.yaw) * speed;
        const vz = Math.cos(mob.yaw) * speed;
        const nx = mob.pos.x + vx * dt;
        const nz = mob.pos.z + vz * dt;
        const aheadX = Math.floor(mob.pos.x + Math.sin(mob.yaw) * 0.65);
        const aheadZ = Math.floor(mob.pos.z + Math.cos(mob.yaw) * 0.65);
        const curY = Math.floor(mob.pos.y + 0.1);

        const blockFeet = world.getBlock(aheadX, curY, aheadZ);
        const blockAbove = world.getBlock(aheadX, curY + 1, aheadZ);
        const blockBelow = world.getBlock(aheadX, curY - 1, aheadZ);
        const feetSolid = Boolean(BLOCK_DEFS[blockFeet]?.solid);
        const aboveSolid = Boolean(BLOCK_DEFS[blockAbove]?.solid);

        if (blockFeet === BlockId.WATER || blockBelow === BlockId.WATER) {
          // Turn away from water
          mob.targetYaw += Math.PI * 0.75;
        } else if (!feetSolid && !aboveSolid) {
          mob.pos.x = nx;
          mob.pos.z = nz;
        } else if (feetSolid && !aboveSolid) {
          // Step up onto 1-block ledge
          mob.pos.x = nx;
          mob.pos.z = nz;
          if (mob.vel.y <= 0.1) {
            mob.vel.y = 5.4;
          }
        } else {
          mob.targetYaw += Math.PI * (0.6 + Math.random() * 0.6);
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

      mob.group.position.copy(mob.pos);
      mob.group.rotation.y = mob.yaw;

      // Leg & head animation
      if (mob.moving) {
        mob.walkPhase += dt * (mob.kind === 'pig' ? 9 : 7);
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
        mob.head.rotation.x = Math.sin(performance.now() * 0.002 + mob.walkPhase) * 0.08;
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
    for (const mob of this.mobs) {
      this.scene.remove(mob.group);
    }
    this.mobs = [];
    this.unitBox.dispose();
    this.matPigBody.dispose();
    this.matPigSnout.dispose();
    this.matPigDark.dispose();
    this.matCowHide.dispose();
    this.matCowPatch.dispose();
    this.matCowMuzzle.dispose();
    this.matCowHorn.dispose();
    this.matEye.dispose();
    this.matEyeWhite.dispose();
  }
}
