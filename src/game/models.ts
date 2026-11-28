import * as THREE from 'three';
import { ATLAS_TILES_PER_ROW, getBlockTile } from './textures';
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

  // BoxGeometry face order in Three.js: +X(0..3), -X(4..7), +Y(8..11), -Y(12..15), +Z(16..19), -Z(20..23)
  const faceTiles = [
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

// Composite 3-6 part first-person held item / hand view-model
export function buildHeldItemMesh(
  slot: NullableSlot,
  atlasTexture: THREE.Texture
): THREE.Group {
  const group = new THREE.Group();

  if (!slot) {
    // Bare explorer forearm + cuff + hand (3 parts)
    const armMat = new THREE.MeshStandardMaterial({
      color: 0xd9a782,
      roughness: 0.72,
      metalness: 0.02,
    });
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x3b6e5c,
      roughness: 0.9,
      metalness: 0.02,
    });
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.28), sleeveMat);
    sleeve.position.set(0, -0.02, 0.14);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.22), armMat);
    forearm.position.set(0, 0, -0.04);
    const knuckles = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.09), armMat);
    knuckles.position.set(0, 0.01, -0.15);
    group.add(sleeve, forearm, knuckles);
    return group;
  }

  const itemId: ItemId = slot.itemId;
  const def = ITEM_DEFS[itemId];

  // If it's a placeable full block (not torch)
  if (def.placeBlock !== undefined && def.placeBlock !== BlockId.TORCH) {
    const isTrans = def.placeBlock === BlockId.GLASS;
    const blockMat = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      roughness: isTrans ? 0.15 : 0.82,
      metalness: isTrans ? 0.1 : 0.04,
      transparent: isTrans,
      opacity: isTrans ? 0.72 : 1,
    });
    const blockMesh = new THREE.Mesh(
      createTexturedBlockGeometry(def.placeBlock, 0.25),
      blockMat
    );
    // Subtle dark bevel edge frame + small gripping hand underneath (3 parts total)
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.252, 0.252, 0.252)),
      new THREE.LineBasicMaterial({ color: 0x1a1c20, transparent: true, opacity: 0.35 })
    );
    const hand = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.08, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xd9a782, roughness: 0.75 })
    );
    hand.position.set(-0.04, -0.13, 0.06);
    group.add(blockMesh, edges, hand);
    group.rotation.set(0.1, -0.45, 0.05);
    return group;
  }

  // Torch held in hand (4 parts)
  if (itemId === 'torch') {
    const stickMat = new THREE.MeshStandardMaterial({ color: 0x8a5b32, roughness: 0.85 });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x2c2824, roughness: 0.9 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xffd269,
      emissive: 0xff8c1a,
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), stickMat);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.06, 0.068), coalMat);
    collar.position.y = 0.17;
    const flame = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.085, 0.072), glowMat);
    flame.position.y = 0.23;
    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xd9a782, roughness: 0.75 })
    );
    grip.position.set(0, -0.1, 0.05);
    group.add(shaft, collar, flame, grip);
    group.rotation.set(0.28, -0.25, 0.14);
    return group;
  }

  // Pickaxes & Axes (4-5 part composite tool rig, including Diamond tier)
  if (def.toolKind === 'pickaxe' || def.toolKind === 'axe') {
    const isDiamond = def.toolTier === 4;
    const isStone = def.toolTier === 2;
    const headMat = new THREE.MeshStandardMaterial({
      color: isDiamond ? 0x45d9cb : isStone ? 0x87909b : 0xb8844c,
      roughness: isDiamond ? 0.22 : isStone ? 0.55 : 0.78,
      metalness: isDiamond ? 0.45 : isStone ? 0.22 : 0.04,
      emissive: isDiamond ? 0x104f4a : 0x000000,
      emissiveIntensity: isDiamond ? 0.45 : 0,
    });
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x7e532b, roughness: 0.86 });
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.92 });
    const collarMat = new THREE.MeshStandardMaterial({
      color: isDiamond ? 0x9bfbf1 : 0x4f5660,
      roughness: 0.35,
      metalness: 0.55,
    });

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.46, 0.042), shaftMat);
    const gripWrap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.12, 0.052), wrapMat);
    gripWrap.position.y = -0.15;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.05, 0.058), collarMat);
    collar.position.y = 0.18;
    group.add(shaft, gripWrap, collar);

    if (def.toolKind === 'pickaxe') {
      const centerHub = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.08), headMat);
      centerHub.position.y = 0.22;
      const frontSpike = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.052, 0.16), headMat);
      frontSpike.position.set(0, 0.20, -0.1);
      frontSpike.rotation.x = 0.28;
      const backSpike = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.052, 0.16), headMat);
      backSpike.position.set(0, 0.20, 0.1);
      backSpike.rotation.x = -0.28;
      group.add(centerHub, frontSpike, backSpike);
    } else {
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.09, 0.09), headMat);
      spine.position.set(0, 0.21, -0.03);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.15, 0.13), headMat);
      blade.position.set(0, 0.19, -0.11);
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.16, 0.04),
        new THREE.MeshStandardMaterial({
          color: isDiamond ? 0xb5fff7 : isStone ? 0xb4bdc7 : 0xd4a56a,
          roughness: isDiamond ? 0.18 : 0.35,
          metalness: isDiamond ? 0.55 : isStone ? 0.35 : 0.08,
        })
      );
      edge.position.set(0, 0.19, -0.17);
      group.add(spine, blade, edge);
    }

    group.rotation.set(0.35, -0.25, 0.15);
    return group;
  }

  // Armor pieces held in hand (stylized diamond plate + grip)
  if (def.category === 'armor') {
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x45d9cb,
      roughness: 0.24,
      metalness: 0.45,
      emissive: 0x104f4a,
      emissiveIntensity: 0.35,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xa6fff6,
      roughness: 0.2,
      metalness: 0.6,
    });
    const bodyPlate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.08), armorMat);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.09), trimMat);
    trim.position.y = 0.06;
    const hand = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xd9a782, roughness: 0.75 })
    );
    hand.position.set(0, -0.11, 0.05);
    group.add(bodyPlate, trim, hand);
    group.rotation.set(0.15, -0.35, 0.08);
    return group;
  }

  // Materials (stick, coal, raw_iron, diamond) -> 3-part sculpted item
  const isDiamondGem = itemId === 'diamond';
  const mat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: isDiamondGem ? 0.15 : itemId === 'raw_iron' ? 0.45 : 0.8,
    metalness: isDiamondGem ? 0.5 : itemId === 'raw_iron' ? 0.65 : 0.05,
    emissive: isDiamondGem ? 0x176e66 : 0x000000,
    emissiveIntensity: isDiamondGem ? 0.45 : 0,
  });
  if (itemId === 'stick') {
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.34, 6), mat);
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.08, 6), mat);
    s2.position.set(0.02, 0.07, 0);
    s2.rotation.z = -0.5;
    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.07, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xd9a782, roughness: 0.75 })
    );
    grip.position.set(0, -0.1, 0.04);
    group.add(s1, s2, grip);
    group.rotation.set(0.32, -0.2, 0.18);
  } else if (isDiamondGem) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), mat);
    const facet = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), mat);
    facet.position.set(0.05, 0.04, -0.02);
    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xd9a782, roughness: 0.75 })
    );
    grip.position.set(0, -0.1, 0.04);
    group.add(gem, facet, grip);
    group.rotation.set(0.2, -0.35, 0.1);
  } else {
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), mat);
    const chipA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), mat);
    chipA.position.set(0.05, 0.04, -0.02);
    const chipB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.045, 0), mat);
    chipB.position.set(-0.04, -0.03, 0.04);
    group.add(core, chipA, chipB);
    group.rotation.set(0.2, -0.35, 0.1);
  }
  return group;
}
