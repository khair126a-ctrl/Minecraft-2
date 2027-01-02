import * as THREE from 'three';
import { applySkinBoxUVs } from './steve';
import {
  ATLAS_TILES_PER_ROW,
  getBlockTile,
  getItemPixelSprite,
  getModBlockFaces,
  getModIconDataUrl,
  ItemPixelSprite,
  TileIndex,
} from './textures';
import { BlockId, ITEM_DEFS, ItemId, NullableSlot } from './types';

// Composite 9-part Waystone Campfire Landmark sitting flush on overlook ground (bottom-center pivot y=0)
export function createOverlookCampfireGroup(): {
  group: THREE.Group;
  emberMesh: THREE.Mesh;
  flameMesh: THREE.Mesh;
  fireLight: THREE.PointLight;
} {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6f7680,
    roughness: 0.92,
    metalness: 0.05,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4728,
    roughness: 0.85,
    metalness: 0.02,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc29349,
    roughness: 0.35,
    metalness: 0.85,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6b1a,
    emissive: 0xff5a12,
    emissiveIntensity: 1.4,
    roughness: 0.7,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffd266,
    emissive: 0xffa629,
    emissiveIntensity: 1.8,
    roughness: 0.4,
  });

  // 1. Stone hearth ring (6 stones)
  const stoneGeo = new THREE.DodecahedronGeometry(0.18, 0);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const stone = new THREE.Mesh(stoneGeo, stoneMat);
    stone.position.set(Math.cos(angle) * 0.42, 0.09, Math.sin(angle) * 0.42);
    stone.scale.set(1.15, 0.65, 0.95);
    stone.rotation.set(i * 0.4, angle, 0.2);
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);
  }

  // 2. Crossed firewood logs
  const logGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.68, 7);
  const logA = new THREE.Mesh(logGeo, woodMat);
  logA.position.set(0, 0.08, 0);
  logA.rotation.set(Math.PI / 2 - 0.14, 0.5, 0);
  logA.castShadow = true;
  group.add(logA);

  const logB = new THREE.Mesh(logGeo, woodMat);
  logB.position.set(0, 0.1, 0);
  logB.rotation.set(Math.PI / 2 + 0.12, -0.65, 0);
  logB.castShadow = true;
  group.add(logB);

  // 3. Glowing ember bed
  const emberMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.07, 8),
    emberMat
  );
  emberMesh.position.set(0, 0.04, 0);
  group.add(emberMesh);

  // 4. Inner flame tip
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.28, 6),
    flameMat
  );
  flameMesh.position.set(0, 0.2, 0);
  group.add(flameMesh);

  // 5. Timber lantern post beside campfire
  const postBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.14, 0.32),
    stoneMat
  );
  postBase.position.set(0.82, 0.07, -0.35);
  postBase.castShadow = true;
  postBase.receiveShadow = true;
  group.add(postBase);

  const postPole = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.55, 0.14),
    woodMat
  );
  postPole.position.set(0.82, 0.85, -0.35);
  postPole.castShadow = true;
  group.add(postPole);

  const crossArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.1, 0.1),
    woodMat
  );
  crossArm.position.set(0.62, 1.56, -0.35);
  crossArm.castShadow = true;
  group.add(crossArm);

  // 6. Hanging lantern (brass cap + glowing core)
  const lanternCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.12, 4),
    brassMat
  );
  lanternCap.position.set(0.42, 1.43, -0.35);
  lanternCap.rotation.y = Math.PI / 4;
  group.add(lanternCap);

  const lanternCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.18, 0.14),
    flameMat
  );
  lanternCore.position.set(0.42, 1.29, -0.35);
  group.add(lanternCore);

  const fireLight = new THREE.PointLight(0xff9f45, 2.2, 14, 1.8);
  fireLight.position.set(0.2, 0.85, -0.15);
  group.add(fireLight);

  return { group, emberMesh, flameMesh, fireLight };
}

function createTexturedBlockGeometry(blockId: BlockId, size = 0.26): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(size, size, size);
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute;

  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z
  const faceTiles: TileIndex[] =
    blockId === BlockId.CHEST
      ? [
          TileIndex.CHEST_SIDE,
          TileIndex.CHEST_SIDE,
          TileIndex.CHEST_TOP,
          TileIndex.CHEST_TOP,
          TileIndex.CHEST_FRONT,
          TileIndex.CHEST_SIDE,
        ]
      : [
          getBlockTile(blockId, 'side'),
          getBlockTile(blockId, 'side'),
          getBlockTile(blockId, 'top'),
          getBlockTile(blockId, 'bottom'),
          getBlockTile(blockId, 'side'),
          getBlockTile(blockId, 'side'),
        ];

  const eps = 0.002;
  for (let face = 0; face < 6; face++) {
    const tile = faceTiles[face];
    const col = tile % ATLAS_TILES_PER_ROW;
    const row = Math.floor(tile / ATLAS_TILES_PER_ROW);
    const u0 = col / ATLAS_TILES_PER_ROW + eps;
    const u1 = (col + 1) / ATLAS_TILES_PER_ROW - eps;
    const v1 = 1 - row / ATLAS_TILES_PER_ROW - eps;
    const v0 = 1 - (row + 1) / ATLAS_TILES_PER_ROW + eps;

    const base = face * 4;
    uvAttr.setXY(base + 0, u0, v1);
    uvAttr.setXY(base + 1, u1, v1);
    uvAttr.setXY(base + 2, u0, v0);
    uvAttr.setXY(base + 3, u1, v0);
  }
  uvAttr.needsUpdate = true;
  return geo;
}

const _tmpColor = new THREE.Color();

function buildExtrudedPixelGeometry(
  sprite: ItemPixelSprite,
  pxSize: number,
  depth: number,
  emissiveOnly: boolean
): THREE.BufferGeometry | null {
  const pos: number[] = [];
  const norm: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];

  const rows = sprite.rows;
  const emissiveSet = new Set(sprite.emissiveChars ?? []);

  const isIncluded = (x: number, y: number): boolean => {
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return false;
    const ch = rows[y]?.[x];
    if (!ch || ch === '.') return false;
    const isEmissive = emissiveSet.has(ch);
    return emissiveOnly ? isEmissive : !isEmissive;
  };

  const pushQuad = (
    c0: [number, number, number],
    c1: [number, number, number],
    c2: [number, number, number],
    c3: [number, number, number],
    n: [number, number, number],
    r: number,
    g: number,
    b: number
  ) => {
    const base = pos.length / 3;
    pos.push(...c0, ...c1, ...c2, ...c3);
    norm.push(...n, ...n, ...n, ...n);
    col.push(r, g, b, r, g, b, r, g, b, r, g, b);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  const hx = pxSize * 0.5;
  const hy = pxSize * 0.5;
  const hz = depth * 0.5;

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (!isIncluded(x, y)) continue;
      const ch = rows[y][x];
      _tmpColor.set(sprite.palette[ch] || '#ffffff');
      const r = _tmpColor.r;
      const g = _tmpColor.g;
      const b = _tmpColor.b;

      const cx = (x - 7.5) * pxSize;
      const cy = (7.5 - y) * pxSize;
      const x0 = cx - hx;
      const x1 = cx + hx;
      const y0 = cy - hy;
      const y1 = cy + hy;

      // Front (+Z) & Back (-Z) always exposed
      pushQuad([x0, y0, hz], [x1, y0, hz], [x1, y1, hz], [x0, y1, hz], [0, 0, 1], r, g, b);
      pushQuad([x1, y0, -hz], [x0, y0, -hz], [x0, y1, -hz], [x1, y1, -hz], [0, 0, -1], r, g, b);

      // Perimeter sides only if neighbor pixel isn't included
      if (!isIncluded(x + 1, y)) {
        pushQuad([x1, y0, hz], [x1, y0, -hz], [x1, y1, -hz], [x1, y1, hz], [1, 0, 0], r * 0.88, g * 0.88, b * 0.88);
      }
      if (!isIncluded(x - 1, y)) {
        pushQuad([x0, y0, -hz], [x0, y0, hz], [x0, y1, hz], [x0, y1, -hz], [-1, 0, 0], r * 0.88, g * 0.88, b * 0.88);
      }
      if (!isIncluded(x, y - 1)) {
        pushQuad([x0, y1, hz], [x1, y1, hz], [x1, y1, -hz], [x0, y1, -hz], [0, 1, 0], r, g, b);
      }
      if (!isIncluded(x, y + 1)) {
        pushQuad([x0, y0, -hz], [x1, y0, -hz], [x1, y0, hz], [x0, y0, hz], [0, -1, 0], r * 0.72, g * 0.72, b * 0.72);
      }
    }
  }

  if (pos.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

function mkBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

function buildCustom3dItemModel(
  itemId: ItemId,
  def: (typeof ITEM_DEFS)[ItemId]
): THREE.Group | null {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x7c502b, roughness: 0.85, metalness: 0.04 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x4b2f18, roughness: 0.88, metalness: 0.04 });
  const iron = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.78 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.75 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.88 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.36, metalness: 0.82 });
  const rope = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.92, metalness: 0.0 });
  const accentHex = def?.accentColor || '#cbd5e1';
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.28,
    metalness: 0.48,
    emissive: def?.modGlowing ? new THREE.Color(accentHex) : new THREE.Color(0x000000),
    emissiveIntensity: def?.modGlowing ? 0.55 : 0,
  });

  switch (itemId) {
    case 'bow': {
      g.add(mkBox(0.04, 0.22, 0.045, wood, 0.04, 0, 0));
      g.add(mkBox(0.036, 0.16, 0.04, wood, 0.015, 0.16, 0, 0, 0, 0.35));
      g.add(mkBox(0.032, 0.14, 0.035, darkWood, -0.04, 0.28, 0, 0, 0, 0.72));
      g.add(mkBox(0.036, 0.16, 0.04, wood, 0.015, -0.16, 0, 0, 0, -0.35));
      g.add(mkBox(0.032, 0.14, 0.035, darkWood, -0.04, -0.28, 0, 0, 0, -0.72));
      g.add(mkBox(0.012, 0.62, 0.012, rope, -0.08, 0, 0));
      g.rotation.set(0.08, -0.75, 0.12);
      return g;
    }
    case 'crossbow': {
      g.add(mkBox(0.055, 0.055, 0.36, darkWood, 0, -0.02, 0));
      g.add(mkBox(0.048, 0.07, 0.14, wood, 0, -0.04, 0.14, 0.22, 0, 0));
      g.add(mkBox(0.18, 0.038, 0.045, darkSteel, -0.12, 0.0, -0.13, 0, 0.35, 0));
      g.add(mkBox(0.18, 0.038, 0.045, darkSteel, 0.12, 0.0, -0.13, 0, -0.35, 0));
      g.add(mkBox(0.4, 0.01, 0.01, rope, 0, 0.005, -0.06));
      g.add(mkBox(0.035, 0.035, 0.04, gold, 0, -0.06, -0.02));
      g.add(mkBox(0.022, 0.022, 0.28, wood, 0, 0.025, -0.11));
      g.add(mkBox(0.045, 0.018, 0.06, iron, 0, 0.025, -0.26));
      g.rotation.set(0.06, -0.28, 0.02);
      return g;
    }
    case 'arrow': {
      g.add(mkBox(0.022, 0.42, 0.022, wood, 0, 0, 0));
      g.add(mkBox(0.055, 0.08, 0.022, iron, 0, 0.22, 0));
      g.add(mkBox(0.022, 0.08, 0.055, iron, 0, 0.22, 0));
      g.add(mkBox(0.07, 0.08, 0.012, rope, 0, -0.18, 0));
      g.add(mkBox(0.012, 0.08, 0.07, rope, 0, -0.18, 0));
      g.rotation.set(0.15, -0.4, -0.52);
      return g;
    }
    case 'shield': {
      g.add(mkBox(0.28, 0.44, 0.035, wood, 0, 0, 0));
      g.add(mkBox(0.31, 0.04, 0.048, darkSteel, 0, 0.21, 0));
      g.add(mkBox(0.31, 0.04, 0.048, darkSteel, 0, -0.21, 0));
      g.add(mkBox(0.035, 0.44, 0.048, darkSteel, -0.135, 0, 0));
      g.add(mkBox(0.035, 0.44, 0.048, darkSteel, 0.135, 0, 0));
      g.add(mkBox(0.09, 0.11, 0.055, iron, 0, 0.02, 0.015));
      g.add(mkBox(0.06, 0.12, 0.05, darkWood, 0, 0, -0.04));
      g.rotation.set(0.08, -0.45, 0.04);
      return g;
    }
    case 'spyglass': {
      g.add(mkBox(0.065, 0.065, 0.14, brass, 0, 0, 0.08));
      g.add(mkBox(0.082, 0.082, 0.12, gold, 0, 0, -0.04));
      g.add(mkBox(0.096, 0.096, 0.06, brass, 0, 0, -0.12));
      const lensMat = new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.55,
        roughness: 0.12,
        metalness: 0.25,
      });
      g.add(mkBox(0.072, 0.072, 0.02, lensMat, 0, 0, -0.155));
      g.rotation.set(0.18, -0.42, 0.12);
      return g;
    }
    case 'fishing_rod': {
      g.add(mkBox(0.04, 0.2, 0.04, darkWood, 0, -0.14, 0));
      g.add(mkBox(0.028, 0.38, 0.028, wood, 0, 0.12, -0.06, -0.22, 0, 0));
      g.add(mkBox(0.055, 0.055, 0.045, iron, 0.035, -0.09, 0));
      g.add(mkBox(0.008, 0.28, 0.008, rope, 0, 0.15, -0.15));
      g.add(mkBox(0.032, 0.015, 0.015, iron, -0.015, 0.01, -0.15));
      g.rotation.set(0.12, -0.5, 0.08);
      return g;
    }
    case 'trident': {
      const seaMat = new THREE.MeshStandardMaterial({
        color: 0x14b8a6,
        emissive: 0x0d9488,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.65,
      });
      g.add(mkBox(0.03, 0.54, 0.03, seaMat, 0, -0.04, 0));
      g.add(mkBox(0.18, 0.035, 0.035, seaMat, 0, 0.22, 0));
      g.add(mkBox(0.028, 0.19, 0.028, iron, 0, 0.31, 0));
      g.add(mkBox(0.024, 0.15, 0.024, iron, -0.078, 0.29, 0));
      g.add(mkBox(0.024, 0.15, 0.024, iron, 0.078, 0.29, 0));
      g.rotation.set(0.16, -0.45, -0.12);
      return g;
    }
    case 'mace': {
      g.add(mkBox(0.036, 0.4, 0.036, brass, 0, -0.06, 0));
      g.add(mkBox(0.058, 0.04, 0.058, darkSteel, 0, -0.25, 0));
      g.add(mkBox(0.16, 0.16, 0.16, darkSteel, 0, 0.2, 0));
      g.add(mkBox(0.19, 0.06, 0.06, iron, 0, 0.2, 0));
      g.add(mkBox(0.06, 0.06, 0.19, iron, 0, 0.2, 0));
      g.add(mkBox(0.06, 0.19, 0.06, iron, 0, 0.2, 0));
      g.rotation.set(0.12, -0.65, -0.14);
      return g;
    }
    case 'spear': {
      g.add(mkBox(0.028, 0.56, 0.028, wood, 0, -0.05, 0));
      g.add(mkBox(0.048, 0.032, 0.048, darkSteel, 0, 0.22, 0));
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.19, 4), iron);
      tip.position.set(0, 0.32, 0);
      tip.rotation.y = Math.PI / 4;
      g.add(tip);
      g.rotation.set(0.18, -0.4, -0.18);
      return g;
    }
    case 'amethyst_staff': {
      g.add(mkBox(0.032, 0.48, 0.032, darkWood, 0, -0.06, 0));
      g.add(mkBox(0.075, 0.045, 0.075, gold, 0, 0.18, 0));
      g.add(mkBox(0.024, 0.07, 0.024, gold, -0.04, 0.22, 0, 0, 0, 0.35));
      g.add(mkBox(0.024, 0.07, 0.024, gold, 0.04, 0.22, 0, 0, 0, -0.35));
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat);
      orb.position.set(0, 0.28, 0);
      g.add(orb);
      g.rotation.set(0.12, -0.5, -0.1);
      return g;
    }
    case 'totem_of_undying': {
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.7 });
      g.add(mkBox(0.14, 0.16, 0.055, gold, 0, 0.02, 0));
      g.add(mkBox(0.18, 0.13, 0.065, gold, 0, 0.14, 0));
      g.add(mkBox(0.32, 0.06, 0.045, brass, 0, 0.06, 0));
      g.add(mkBox(0.1, 0.1, 0.045, brass, 0, -0.1, 0));
      g.add(mkBox(0.03, 0.032, 0.015, eyeMat, -0.042, 0.145, 0.034));
      g.add(mkBox(0.03, 0.032, 0.015, eyeMat, 0.042, 0.145, 0.034));
      g.rotation.set(0.06, -0.45, 0.04);
      return g;
    }
    case 'battleaxe': {
      g.add(mkBox(0.034, 0.5, 0.034, darkWood, 0, -0.04, 0));
      g.add(mkBox(0.06, 0.07, 0.06, darkSteel, 0, 0.17, 0));
      g.add(mkBox(0.13, 0.18, 0.025, iron, -0.085, 0.17, 0));
      g.add(mkBox(0.13, 0.18, 0.025, iron, 0.085, 0.17, 0));
      g.add(mkBox(0.03, 0.22, 0.02, rope, -0.15, 0.17, 0));
      g.add(mkBox(0.03, 0.22, 0.02, rope, 0.15, 0.17, 0));
      g.rotation.set(0.1, -0.8, -0.12);
      return g;
    }
    case 'warhammer': {
      g.add(mkBox(0.036, 0.48, 0.036, darkWood, 0, -0.06, 0));
      g.add(mkBox(0.24, 0.13, 0.13, darkSteel, 0, 0.19, 0));
      g.add(mkBox(0.03, 0.15, 0.15, gold, -0.12, 0.19, 0));
      g.add(mkBox(0.03, 0.15, 0.15, gold, 0.12, 0.19, 0));
      g.rotation.set(0.12, -0.75, -0.16);
      return g;
    }
    case 'katana': {
      g.add(mkBox(0.026, 0.14, 0.026, darkSteel, 0, -0.18, 0));
      g.add(mkBox(0.085, 0.018, 0.085, gold, 0, -0.1, 0));
      g.add(mkBox(0.018, 0.26, 0.036, iron, 0, 0.04, 0));
      g.add(mkBox(0.016, 0.22, 0.03, rope, 0, 0.26, 0.02, -0.16, 0, 0));
      g.rotation.set(0.14, -0.55, -0.08);
      return g;
    }
    case 'scythe': {
      g.add(mkBox(0.028, 0.56, 0.028, darkWood, 0, -0.04, 0));
      g.add(mkBox(0.05, 0.05, 0.05, gold, 0, 0.23, 0));
      g.add(mkBox(0.24, 0.05, 0.022, accentMat, 0.12, 0.24, 0, 0, 0, -0.12));
      g.add(mkBox(0.16, 0.036, 0.02, iron, 0.27, 0.17, 0, 0, 0, -0.68));
      g.rotation.set(0.12, -0.65, -0.1);
      return g;
    }
    case 'elytra': {
      const wingMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.25 });
      g.add(mkBox(0.08, 0.08, 0.05, darkSteel, 0, 0.08, 0));
      g.add(mkBox(0.14, 0.34, 0.025, wingMat, -0.09, -0.04, 0, 0, 0.25, -0.22));
      g.add(mkBox(0.14, 0.34, 0.025, wingMat, 0.09, -0.04, 0, 0, -0.25, 0.22));
      g.rotation.set(0.1, -0.5, 0.05);
      return g;
    }
    case 'ender_pearl': {
      const pearlMat = new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.6,
        roughness: 0.14,
        metalness: 0.35,
      });
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), pearlMat));
      return g;
    }
    case 'fire_charge': {
      const magmaMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.0,
        roughness: 0.35,
      });
      g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), magmaMat));
      return g;
    }
    case 'compass': {
      const dialMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.4 });
      g.add(mkBox(0.22, 0.22, 0.048, iron, 0, 0, 0));
      g.add(mkBox(0.16, 0.16, 0.056, dialMat, 0, 0, 0));
      g.add(mkBox(0.032, 0.08, 0.064, redMat, 0, 0.03, 0));
      g.rotation.set(0.22, -0.45, 0.05);
      return g;
    }
    case 'clock': {
      const skyMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35 });
      g.add(mkBox(0.22, 0.22, 0.048, gold, 0, 0, 0));
      g.add(mkBox(0.15, 0.08, 0.056, skyMat, 0, 0.035, 0));
      g.add(mkBox(0.15, 0.075, 0.056, darkSteel, 0, -0.04, 0));
      g.add(mkBox(0.045, 0.045, 0.064, gold, 0, 0.03, 0));
      g.rotation.set(0.22, -0.45, 0.05);
      return g;
    }
    case 'blaze_rod': {
      const rodMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      });
      g.add(mkBox(0.045, 0.44, 0.045, rodMat, 0, 0, 0));
      g.add(mkBox(0.075, 0.03, 0.075, gold, 0, 0.12, 0));
      g.add(mkBox(0.075, 0.03, 0.075, gold, 0, -0.08, 0));
      g.rotation.set(0.14, -0.48, -0.2);
      return g;
    }
    case 'blaze_powder': {
      const dustMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        roughness: 0.4,
      });
      g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), dustMat));
      const p2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), gold);
      p2.position.set(0.07, -0.04, 0.02);
      const p3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), dustMat);
      p3.position.set(-0.065, 0.03, -0.02);
      g.add(p2, p3);
      return g;
    }
    case 'enchanted_golden_apple': {
      const enchantMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xc026d3,
        emissiveIntensity: 0.42,
        roughness: 0.18,
        metalness: 0.78,
      });
      g.add(mkBox(0.2, 0.2, 0.18, enchantMat, 0, -0.01, 0));
      g.add(mkBox(0.03, 0.075, 0.03, darkWood, 0, 0.12, 0));
      g.add(mkBox(0.07, 0.03, 0.03, new THREE.MeshStandardMaterial({ color: 0x4ade80 }), 0.045, 0.125, 0, 0, 0, 0.35));
      return g;
    }
    default: {
      // Rich 3D models for Netherite, Emerald, Amethyst, Ruby & Sapphire tools/swords
      if (
        itemId.startsWith('netherite_') ||
        itemId.startsWith('emerald_') ||
        itemId.startsWith('amethyst_') ||
        itemId.startsWith('ruby_') ||
        itemId.startsWith('sapphire_')
      ) {
        if (def?.toolKind === 'sword') {
          g.add(mkBox(0.032, 0.14, 0.032, darkWood, 0, -0.18, 0));
          g.add(mkBox(0.14, 0.032, 0.045, accentMat, 0, -0.095, 0));
          g.add(mkBox(0.056, 0.36, 0.024, accentMat, 0, 0.1, 0));
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), accentMat);
          tip.position.set(0, 0.32, 0);
          tip.rotation.y = Math.PI / 4;
          tip.scale.set(1, 1, 0.45);
          g.add(tip);
          g.rotation.set(0.12, -0.55, -0.1);
          return g;
        }
        if (def?.toolKind === 'pickaxe') {
          g.add(mkBox(0.032, 0.42, 0.032, wood, 0, -0.04, 0));
          g.add(mkBox(0.28, 0.055, 0.048, accentMat, 0, 0.15, 0));
          g.add(mkBox(0.055, 0.11, 0.042, accentMat, -0.14, 0.11, 0, 0, 0, 0.42));
          g.add(mkBox(0.055, 0.11, 0.042, accentMat, 0.14, 0.11, 0, 0, 0, -0.42));
          g.rotation.set(0.12, -1.15, -0.16);
          return g;
        }
        if (def?.toolKind === 'axe') {
          g.add(mkBox(0.032, 0.42, 0.032, wood, 0, -0.04, 0));
          g.add(mkBox(0.14, 0.14, 0.042, accentMat, 0.06, 0.13, 0));
          g.add(mkBox(0.045, 0.17, 0.025, accentMat, 0.125, 0.12, 0));
          g.rotation.set(0.12, -1.05, -0.16);
          return g;
        }
        if (def?.toolKind === 'shovel') {
          g.add(mkBox(0.03, 0.36, 0.03, wood, 0, -0.07, 0));
          g.add(mkBox(0.11, 0.14, 0.028, accentMat, 0, 0.16, 0));
          g.rotation.set(0.12, -0.85, -0.14);
          return g;
        }
      }
      return null;
    }
  }
}

// Composite textured first-person & third-person held item / Classic Steve bare arm
export function buildHeldItemMesh(
  slot: NullableSlot,
  atlasTexture: THREE.Texture,
  steveSkinTexture?: THREE.Texture
): THREE.Group {
  const group = new THREE.Group();

  if (!slot) {
    // Classic Steve textured Right Arm (4x12x4 proportions)
    const armGeo = new THREE.BoxGeometry(0.13, 0.39, 0.13);
    if (steveSkinTexture) {
      applySkinBoxUVs(armGeo, [
        { x: 40, y: 20, w: 4, h: 12 }, // +X Right
        { x: 48, y: 20, w: 4, h: 12 }, // -X Left
        { x: 44, y: 16, w: 4, h: 4 }, // +Y Top
        { x: 48, y: 16, w: 4, h: 4 }, // -Y Bottom
        { x: 52, y: 20, w: 4, h: 12 }, // +Z Back
        { x: 44, y: 20, w: 4, h: 12 }, // -Z Front
      ]);
      const armMat = new THREE.MeshStandardMaterial({
        map: steveSkinTexture,
        roughness: 0.85,
        metalness: 0.02,
      });
      const armMesh = new THREE.Mesh(armGeo, armMat);
      // Orient Steve's forearm forward toward center-screen like Minecraft first-person hand
      armMesh.rotation.set(Math.PI * 0.44, 0.18, 0.12);
      armMesh.position.set(0.02, -0.04, -0.02);
      group.add(armMesh);
      return group;
    }

    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x00aaaa, roughness: 0.86 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0bc94, roughness: 0.8 });
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.2), sleeveMat);
    sleeve.position.set(0, -0.02, 0.12);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.24), skinMat);
    forearm.position.set(0, 0, -0.09);
    group.add(sleeve, forearm);
    return group;
  }

  const itemId: ItemId = slot.itemId;
  const def = ITEM_DEFS[itemId];

  // Real custom painted 3D held mesh for user-created Mod items, Mod blocks (all 6 sides!), and Mod spawn eggs!
  if (def?.isModEntry) {
    const isBlock = def.modKind === 'block';
    const makeTexMat = (url: string | null | undefined, forFlatItem = false): THREE.MeshStandardMaterial => {
      let tex: THREE.Texture | null = null;
      if (url) {
        const img = new Image();
        tex = new THREE.Texture(img);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.flipY = true;
        const syncTex = () => {
          if (tex && img.complete && img.naturalWidth > 0) {
            tex.needsUpdate = true;
          }
        };
        img.onload = syncTex;
        img.src = url;
        syncTex();
      }
      return new THREE.MeshStandardMaterial({
        color: tex ? 0xffffff : new THREE.Color(def.accentColor || '#38BDF8'),
        map: tex ?? undefined,
        side: forFlatItem ? THREE.DoubleSide : THREE.FrontSide,
        transparent: false,
        alphaTest: forFlatItem && tex ? 0.45 : 0,
        depthWrite: true,
        emissive: def.modGlowing ? new THREE.Color(def.accentColor || '#FACC15') : new THREE.Color(0x000000),
        emissiveIntensity: def.modGlowing ? 0.35 : 0,
        roughness: isBlock ? 0.78 : 0.42,
        metalness: isBlock ? 0.05 : 0.14,
      });
    };

    if (isBlock) {
      const faces = getModBlockFaces(itemId);
      const fallbackUrl = getModIconDataUrl(itemId);
      const geo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
      if (faces) {
        // THREE.BoxGeometry face order: +X (east), -X (west), +Y (top), -Y (bottom), +Z (south), -Z (north)
        const mats = [
          makeTexMat(faces.east || fallbackUrl),
          makeTexMat(faces.west || fallbackUrl),
          makeTexMat(faces.top || fallbackUrl),
          makeTexMat(faces.bottom || fallbackUrl),
          makeTexMat(faces.south || fallbackUrl),
          makeTexMat(faces.north || fallbackUrl),
        ];
        const mesh = new THREE.Mesh(geo, mats);
        group.add(mesh);
      } else {
        const mesh = new THREE.Mesh(geo, makeTexMat(fallbackUrl));
        group.add(mesh);
      }
      group.rotation.set(0.14, -0.58, 0.04);
      return group;
    }

    // Use a clean double-sided plane instead of a stretched thin BoxGeometry so painted
    // custom swords, pickaxes, axes, and items never smear or glitch on the edges.
    const customUrl = getModIconDataUrl(itemId);
    const mat = makeTexMat(customUrl, true);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), mat);
    group.add(plane);
    if (def.toolKind === 'pickaxe' || def.toolKind === 'axe' || def.toolKind === 'shovel') {
      group.rotation.set(0.08, -1.15, -0.14);
      group.position.set(0.02, 0.04, -0.02);
    } else if (def.toolKind === 'sword') {
      group.rotation.set(0.08, -0.55, -0.06);
      group.position.set(0.01, 0.04, -0.02);
    } else {
      group.rotation.set(0.08, -0.48, 0.04);
    }
    return group;
  }

  // Dedicated multi-part 3D held models for bows, shields, weapons, relics, and gem/netherite tools
  const custom3d = buildCustom3dItemModel(itemId, def);
  if (custom3d) {
    return custom3d;
  }

  // Extruded 3D pixel-art sprite for Tools, Bed icon-in-hand, Torch, Stick, Diamond, Coal, Raw Iron, and Armor
  const sprite = getItemPixelSprite(itemId);
  if (sprite) {
    const isDiamond =
      itemId === 'diamond' ||
      itemId === 'diamond_pickaxe' ||
      itemId === 'diamond_axe' ||
      def.category === 'armor';
    const pxSize = itemId === 'bed' ? 0.021 : 0.026;
    const depth = itemId === 'bed' ? 0.032 : 0.028;

    const baseGeo = buildExtrudedPixelGeometry(sprite, pxSize, depth, false);
    if (baseGeo) {
      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: isDiamond ? 0.28 : 0.72,
        metalness: isDiamond ? 0.35 : 0.06,
      });
      group.add(new THREE.Mesh(baseGeo, mat));
    }

    if (sprite.emissiveChars && sprite.emissiveChars.length > 0) {
      const glowGeo = buildExtrudedPixelGeometry(sprite, pxSize, depth * 1.08, true);
      if (glowGeo) {
        const glowMat = new THREE.MeshStandardMaterial({
          vertexColors: true,
          emissive: 0xff8c1a,
          emissiveIntensity: 1.4,
          roughness: 0.35,
        });
        group.add(new THREE.Mesh(glowGeo, glowMat));
      }
    }

    if (def.toolKind === 'pickaxe' || def.toolKind === 'axe' || itemId === 'stick') {
      group.rotation.set(0.12, -1.25, -0.18);
      group.position.set(0.02, 0.04, -0.04);
    } else if (itemId === 'torch') {
      group.rotation.set(0.18, -0.35, 0.12);
      group.position.set(0.0, 0.02, -0.02);
    } else {
      group.rotation.set(0.08, -0.55, 0.05);
    }
    return group;
  }

  // Placeable full blocks (Grass, Dirt, Stone, Planks, Crafting Table, Chest, Wool, Diamond Block, Glass, etc.)
  if (def.placeBlock !== undefined) {
    const isTrans = def.placeBlock === BlockId.GLASS;
    const blockMat = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      roughness: isTrans ? 0.15 : 0.86,
      metalness: isTrans ? 0.1 : 0.04,
      transparent: isTrans,
      opacity: isTrans ? 0.72 : 1,
    });
    const blockMesh = new THREE.Mesh(
      createTexturedBlockGeometry(def.placeBlock, 0.25),
      blockMat
    );
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.252, 0.252, 0.252)),
      new THREE.LineBasicMaterial({ color: 0x1a1c20, transparent: true, opacity: 0.32 })
    );
    group.add(blockMesh, edges);
    group.rotation.set(0.12, -0.58, 0.04);
    return group;
  }

  return group;
}
