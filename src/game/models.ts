import * as THREE from 'three';
import { applySkinBoxUVs } from './steve';
import {
  ATLAS_TILES_PER_ROW,
  getBlockTile,
  getItemPixelSprite,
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

  // Real custom painted 3D held mesh for user-created Mod items, Mod blocks, and Mod spawn eggs!
  if (def?.isModEntry) {
    const customUrl = getModIconDataUrl(itemId);
    const img = customUrl ? new Image() : null;
    let tex: THREE.Texture | null = null;
    if (img && customUrl) {
      tex = new THREE.Texture(img);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      img.onload = () => {
        if (tex) tex.needsUpdate = true;
      };
      img.src = customUrl;
    }
    const isBlock = def.modKind === 'block';
    const geo = isBlock
      ? new THREE.BoxGeometry(0.28, 0.28, 0.28)
      : new THREE.BoxGeometry(0.32, 0.32, 0.03);
    const mat = new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : new THREE.Color(def.accentColor || '#38BDF8'),
      map: tex ?? undefined,
      transparent: !isBlock && Boolean(tex),
      alphaTest: !isBlock && tex ? 0.1 : 0,
      emissive: def.modGlowing ? new THREE.Color(def.accentColor || '#FACC15') : new THREE.Color(0x000000),
      emissiveIntensity: def.modGlowing ? 0.35 : 0,
      roughness: isBlock ? 0.78 : 0.45,
      metalness: isBlock ? 0.05 : 0.15,
    });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    if (!isBlock) {
      group.rotation.set(0.08, -0.55, 0.05);
    }
    return group;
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
