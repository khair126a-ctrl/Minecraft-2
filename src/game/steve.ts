import * as THREE from 'three';
import { BbsBoneId, BbsBonePose, BbsGizmoMode, BbsSkinPreset } from './bbsTypes';
import { buildHeldItemMesh } from './models';
import { ITEM_DEFS, NullableSlot } from './types';
import { getCachedWebTextures, onWebTexturesReady } from './webTextures';

import { M2sModelPart } from './skinModelTypes';

export const CHARACTER_SCALE = 1.0;
const PX = 1.8 / 32; // 32px tall => 1.8 blocks tall (classic Minecraft player height)

export interface FaceRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BoxFaceRegions = [FaceRect, FaceRect, FaceRect, FaceRect, FaceRect, FaceRect];

export function applySkinBoxUVs(geo: THREE.BoxGeometry, regions: BoxFaceRegions): void {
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

function drawSkinGrid(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  rows: string[],
  palette: Record<string, string>
): void {
  for (let y = 0; y < rows.length; y++) {
    const line = rows[y];
    for (let x = 0; x < line.length; x++) {
      const ch = line[x];
      if (!ch || ch === '.') continue;
      ctx.fillStyle = palette[ch] || '#ffffff';
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function buildClassicSteveSkinCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  const P: Record<string, string> = {
    // Hair
    H: '#2B1B10',
    h: '#352215',
    K: '#23150C',
    // Skin
    S: '#F0BC94',
    s: '#E3AA82',
    d: '#D49870',
    n: '#B97F5A',
    m: '#9D6648',
    // Eyes & Goatee
    W: '#FFFFFF',
    E: '#4942A8',
    G: '#6B3B22',
    g: '#582F1A',
    // Cyan Shirt
    C: '#00AAAA',
    c: '#009797',
    L: '#0CBDBD',
    D: '#007E82',
    // Denim Jeans
    J: '#333F9D',
    j: '#2B3589',
    B: '#232B73',
    l: '#3F4CB5',
    // Gray Boots
    T: '#58585C',
    t: '#444448',
    b: '#353538',
  };

  // 1. HEAD (8x8x8)
  // Top (8,0)
  drawSkinGrid(
    ctx,
    8,
    0,
    [
      'HhHHhHHH',
      'HHKHHhHH',
      'hHHHHKHH',
      'HHHHhHHH',
      'HKHHHhHH',
      'HHHHKHHH',
      'HhHHHHhH',
      'HHHKHHHH',
    ],
    P
  );
  // Bottom / Chin (16,0)
  drawSkinGrid(
    ctx,
    16,
    0,
    [
      'dddddddd',
      'dssssssd',
      'dsSSSSsd',
      'dsSSSSsd',
      'dsSSSSsd',
      'dssssssd',
      'dssssssd',
      'dddddddd',
    ],
    P
  );
  // Back of head (24,8)
  drawSkinGrid(
    ctx,
    24,
    8,
    [
      'HhHHhHHH',
      'HHKHHhHH',
      'hHHHHKHH',
      'HHhHHHHH',
      'HKHHHhHH',
      'HHHHKHHH',
      'HhHHhHHH',
      'KKHKHHKK',
    ],
    P
  );
  // Right side of head (0,8): x=0 is Back (+Z), x=7 is Front (-Z)
  drawSkinGrid(
    ctx,
    0,
    8,
    [
      'HhHHhHHH',
      'HHKHHhHH',
      'hHHHhHKH',
      'HHhHHsss',
      'HKHHsSSs',
      'HHHsSSSs',
      'HhhsSSSs',
      'KKHsddds',
    ],
    P
  );
  // Left side of head (16,8): x=0 is Front (-Z), x=7 is Back (+Z)
  drawSkinGrid(
    ctx,
    16,
    8,
    [
      'HHHhHHhH',
      'HHhHHKHH',
      'HKHhHHHH',
      'sssHHhHH',
      'sSSsHHKH',
      'sSSSsHHH',
      'sSSsshhH',
      'sdddsHKK',
    ],
    P
  );
  // Front face (8,8): exact Classic Steve pixel layout
  drawSkinGrid(
    ctx,
    8,
    8,
    [
      'HHhHHhHH',
      'hHKHHKHH',
      'HssssssH',
      'sSSSSSSs',
      'sWEssEWs',
      'ssSnnSss',
      'sSGmmGSs',
      'sdGggGds',
    ],
    P
  );

  // 2. TORSO (8x12x4)
  // Top shoulders (20,16) & Bottom waist (28,16)
  drawSkinGrid(
    ctx,
    20,
    16,
    ['CCCCCCCC', 'CLLLLLLC', 'cCCCCCCc', 'cccccccc'],
    P
  );
  drawSkinGrid(
    ctx,
    28,
    16,
    ['JJJJJJJJ', 'JjJJJJjJ', 'jjJJJJjj', 'BBBBBBBB'],
    P
  );
  // Front torso (20,20): V-neck collar, classic shading & bottom denim tuck
  drawSkinGrid(
    ctx,
    20,
    20,
    [
      'LCssssCL',
      'CCsddsCC',
      'cCCCCCCc',
      'CDCCCCDC',
      'cCCCCCCc',
      'CCLLLLCC',
      'cCCCCCCc',
      'CDCCCCDC',
      'cCCCCCCc',
      'DDDDDDDD',
      'jjCCCCjj',
      'BBBBBBBB',
    ],
    P
  );
  // Back torso (32,20)
  drawSkinGrid(
    ctx,
    32,
    20,
    [
      'LCCCCCCL',
      'CCCCCCCC',
      'cCCCCCCc',
      'CDCCCCDC',
      'cCCCCCCc',
      'CCLLLLCC',
      'cCCCCCCc',
      'CDCCCCDC',
      'cCCCCCCc',
      'DDDDDDDD',
      'jjjCCjjj',
      'BBBBBBBB',
    ],
    P
  );
  // Right & Left torso sides (16,20) and (28,20)
  for (const sx of [16, 28]) {
    drawSkinGrid(
      ctx,
      sx,
      20,
      [
        'LCCL',
        'CCCC',
        'cCCc',
        'CDDC',
        'cCCc',
        'CCCC',
        'cCCc',
        'CDDC',
        'cCCc',
        'DDDD',
        'jjjj',
        'BBBB',
      ],
      P
    );
  }

  // 3. RIGHT ARM (40,16) & LEFT ARM (32,48)
  const paintArm = (bx: number, by: number) => {
    // Top shoulder (bx+4, by) & bottom hand (bx+8, by)
    drawSkinGrid(ctx, bx + 4, by, ['LCCL', 'CCCC', 'cCCc', 'DDDD'], P);
    drawSkinGrid(ctx, bx + 8, by, ['dddd', 'dssd', 'dssd', 'dddd'], P);
    // 4 vertical faces around arm: Right(bx,by+4), Front(bx+4,by+4), Left(bx+8,by+4), Back(bx+12,by+4)
    for (let f = 0; f < 4; f++) {
      drawSkinGrid(
        ctx,
        bx + f * 4,
        by + 4,
        [
          'LCCL',
          'CCCC',
          'cCCc',
          'DDDD',
          'sSSs',
          'sSSs',
          'sSSs',
          'sSSs',
          'sSSs',
          'sSSs',
          'ssss',
          'dddd',
        ],
        P
      );
    }
  };
  paintArm(40, 16);
  paintArm(32, 48);

  // 4. RIGHT LEG (0,16) & LEFT LEG (16,48)
  const paintLeg = (bx: number, by: number) => {
    drawSkinGrid(ctx, bx + 4, by, ['BBBB', 'JJJJ', 'jJJj', 'BBBB'], P);
    drawSkinGrid(ctx, bx + 8, by, ['bbbb', 'bttb', 'bttb', 'bbbb'], P);
    for (let f = 0; f < 4; f++) {
      drawSkinGrid(
        ctx,
        bx + f * 4,
        by + 4,
        [
          'BBBB',
          'JlJJ',
          'JlJJ',
          'JjJJ',
          'JlJJ',
          'JJjJ',
          'JlJJ',
          'JjJJ',
          'JlJJ',
          'jjjj',
          'TTTT',
          'tbbt',
        ],
        P
      );
    }
  };
  paintLeg(0, 16);
  paintLeg(16, 48);

  return canvas;
}


export interface SteveAnimationState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  horizSpeed: number;
  onGround: boolean;
  inWater: boolean;
  sprinting: boolean;
  crouching: boolean;
  flying?: boolean;
  swingTimer: number;
  elapsedSec: number;
  poseOverride?: BbsBonePose | null;
}

function tintShirtAndPants(
  ctx: CanvasRenderingContext2D,
  shirtMain: string,
  shirtDark: string,
  pantsMain: string,
  pantsDark: string
): void {
  const fillRegion = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  // Torso front/back/sides & shoulders
  fillRegion(16, 20, 24, 9, shirtMain);
  fillRegion(20, 16, 8, 4, shirtMain);
  fillRegion(16, 29, 24, 1, shirtDark);
  // Keep Steve's skin V-neck visible
  ctx.fillStyle = '#F0BC94';
  ctx.fillRect(22, 20, 4, 1);
  ctx.fillRect(23, 21, 2, 1);
  // Arms sleeves (top 4px)
  fillRegion(40, 20, 16, 4, shirtMain);
  fillRegion(44, 16, 4, 4, shirtMain);
  fillRegion(32, 52, 16, 4, shirtMain);
  fillRegion(36, 48, 4, 4, shirtMain);
  // Pants waist + legs
  fillRegion(16, 30, 24, 2, pantsDark);
  fillRegion(28, 16, 8, 4, pantsDark);
  fillRegion(0, 20, 16, 10, pantsMain);
  fillRegion(4, 16, 4, 4, pantsDark);
  fillRegion(16, 52, 16, 10, pantsMain);
  fillRegion(20, 48, 4, 4, pantsDark);
}

function draw64Or32SkinImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);
  const w = img.naturalWidth || img.width || 64;
  const h = img.naturalHeight || img.height || 64;
  ctx.imageSmoothingEnabled = false;
  if (Math.abs(w / Math.max(1, h) - 2) < 0.15) {
    // Legacy 2:1 skin (64x32 or 128x64) -> duplicate right limbs onto left limbs
    ctx.drawImage(img, 0, 0, w, h, 0, 0, 64, 32);
    ctx.drawImage(img, 0, h * 0.5, w * 0.25, h * 0.5, 16, 48, 16, 16);
    ctx.drawImage(img, w * (40 / 64), h * 0.5, w * 0.25, h * 0.5, 32, 48, 16, 16);
  } else {
    ctx.drawImage(img, 0, 0, w, h, 0, 0, 64, 64);
  }
}

export class SteveCharacterRig {
  public readonly root = new THREE.Group();
  public readonly skinTexture: THREE.CanvasTexture;

  private readonly bodyTiltGroup = new THREE.Group();
  private readonly upperBodyPivot = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly rightArmPivot = new THREE.Group();
  private readonly leftArmPivot = new THREE.Group();
  private readonly rightLegPivot = new THREE.Group();
  private readonly leftLegPivot = new THREE.Group();
  private readonly heldMount = new THREE.Group();
  private readonly armorSlotGroups: Record<'helmet' | 'chestplate' | 'leggings' | 'boots', THREE.Mesh[]> = {
    helmet: [],
    chestplate: [],
    leggings: [],
    boots: [],
  };
  private readonly armorMaterials: Record<string, THREE.MeshStandardMaterial> = {};
  private readonly armorAccentMaterials: Record<string, THREE.MeshStandardMaterial> = {};
  private readonly armorTextures: THREE.CanvasTexture[] = [];
  private readonly outerLayerMeshes: THREE.Mesh[] = [];
  private readonly customPartMeshes: THREE.Mesh[] = [];
  private readonly boneMeshes: Record<BbsBoneId, THREE.Mesh> = {} as Record<BbsBoneId, THREE.Mesh>;
  private readonly boneHighlightLine: THREE.LineSegments;
  private labelSprite: THREE.Sprite | null = null;
  private labelTexture: THREE.CanvasTexture | null = null;
  private currentLabel = '';

  private readonly skinCanvas: HTMLCanvasElement;
  private readonly skinMaterial: THREE.MeshStandardMaterial;
  private readonly outerSkinMaterial: THREE.MeshStandardMaterial;
  private secondLayerVisible = true;
  private readonly unsubWebTex: () => void;
  private heldItemMesh: THREE.Group | null = null;
  private heldKey = '';
  private walkPhase = 0;
  private swimTilt = 0;
  private crouchBlend = 0;
  private moveWeight = 0;
  private skinPreset: BbsSkinPreset = 'steve';
  private customSkinDataUrl = '';
  private customSkinImg: HTMLImageElement | null = null;
  private shadowsEnabled = false;

  // Damageable actor state (enabled via BBS Actors "Damageable" toggle)
  public hp = 20;
  public maxHp = 20;
  public hurtTimer = 0;
  public dying = false;
  public deathTimer = 0;
  private hurtOffsetX = 0;
  private hurtOffsetZ = 0;
  private hurtVelX = 0;
  private hurtVelZ = 0;
  private frustumDisabled = false;

  constructor(shadowsEnabled: boolean) {
    this.shadowsEnabled = shadowsEnabled;
    this.skinCanvas = buildClassicSteveSkinCanvas();
    this.skinTexture = new THREE.CanvasTexture(this.skinCanvas);
    this.skinTexture.colorSpace = THREE.SRGBColorSpace;
    this.skinTexture.magFilter = THREE.NearestFilter;
    this.skinTexture.minFilter = THREE.NearestFilter;
    this.skinTexture.generateMipmaps = false;
    this.skinTexture.needsUpdate = true;

    this.redrawSkin();

    this.unsubWebTex = onWebTexturesReady(() => {
      if (this.skinPreset !== 'custom') {
        this.redrawSkin();
      }
    });

    this.skinMaterial = new THREE.MeshStandardMaterial({
      map: this.skinTexture,
      roughness: 0.86,
      metalness: 0.02,
    });
    this.outerSkinMaterial = new THREE.MeshStandardMaterial({
      map: this.skinTexture,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.02,
    });

    this.root.scale.setScalar(CHARACTER_SCALE);

    // Pelvis / waist pivot sits at top of legs (12px)
    this.bodyTiltGroup.position.set(0, 12 * PX, 0);
    this.root.add(this.bodyTiltGroup);
    this.bodyTiltGroup.add(this.upperBodyPivot);

    // Torso (8x12x4 px)
    const torsoGeo = new THREE.BoxGeometry(8 * PX, 12 * PX, 4 * PX);
    applySkinBoxUVs(torsoGeo, [
      { x: 16, y: 20, w: 4, h: 12 }, // +X Right
      { x: 28, y: 20, w: 4, h: 12 }, // -X Left
      { x: 20, y: 16, w: 8, h: 4 }, // +Y Top
      { x: 28, y: 16, w: 8, h: 4 }, // -Y Bottom
      { x: 32, y: 20, w: 8, h: 12 }, // +Z Back
      { x: 20, y: 20, w: 8, h: 12 }, // -Z Front
    ]);
    const torsoMesh = new THREE.Mesh(torsoGeo, this.skinMaterial);
    torsoMesh.position.set(0, 6 * PX, 0);
    torsoMesh.userData.bbsBone = 'torso';
    this.boneMeshes.torso = torsoMesh;
    this.upperBodyPivot.add(torsoMesh);

    // Head (8x8x8 px) pivoted at neck (top of torso = +12px)
    this.headPivot.position.set(0, 12 * PX, 0);
    const headGeo = new THREE.BoxGeometry(8 * PX, 8 * PX, 8 * PX);
    applySkinBoxUVs(headGeo, [
      { x: 0, y: 8, w: 8, h: 8 }, // +X Right
      { x: 16, y: 8, w: 8, h: 8 }, // -X Left
      { x: 8, y: 0, w: 8, h: 8 }, // +Y Top
      { x: 16, y: 0, w: 8, h: 8 }, // -Y Bottom
      { x: 24, y: 8, w: 8, h: 8 }, // +Z Back
      { x: 8, y: 8, w: 8, h: 8 }, // -Z Front
    ]);
    const headMesh = new THREE.Mesh(headGeo, this.skinMaterial);
    headMesh.position.set(0, 4 * PX, 0);
    headMesh.userData.bbsBone = 'head';
    this.boneMeshes.head = headMesh;
    this.headPivot.add(headMesh);
    this.upperBodyPivot.add(this.headPivot);

    // Right Arm (4x12x4 px) at +X shoulder
    this.rightArmPivot.position.set(6 * PX, 10 * PX, 0);
    const rArmGeo = new THREE.BoxGeometry(4 * PX, 12 * PX, 4 * PX);
    applySkinBoxUVs(rArmGeo, [
      { x: 40, y: 20, w: 4, h: 12 }, // +X Right
      { x: 48, y: 20, w: 4, h: 12 }, // -X Left
      { x: 44, y: 16, w: 4, h: 4 }, // +Y Top
      { x: 48, y: 16, w: 4, h: 4 }, // -Y Bottom
      { x: 52, y: 20, w: 4, h: 12 }, // +Z Back
      { x: 44, y: 20, w: 4, h: 12 }, // -Z Front
    ]);
    const rArmMesh = new THREE.Mesh(rArmGeo, this.skinMaterial);
    rArmMesh.position.set(0, -4 * PX, 0);
    rArmMesh.userData.bbsBone = 'rightArm';
    this.boneMeshes.rightArm = rArmMesh;
    this.rightArmPivot.add(rArmMesh);
    this.heldMount.position.set(0, -9.8 * PX, -2.0 * PX);
    this.heldMount.rotation.set(-0.92, 0, 0);
    this.heldMount.scale.setScalar(0.62);
    this.rightArmPivot.add(this.heldMount);
    this.upperBodyPivot.add(this.rightArmPivot);

    // Left Arm (4x12x4 px) at -X shoulder
    this.leftArmPivot.position.set(-6 * PX, 10 * PX, 0);
    const lArmGeo = new THREE.BoxGeometry(4 * PX, 12 * PX, 4 * PX);
    applySkinBoxUVs(lArmGeo, [
      { x: 32, y: 52, w: 4, h: 12 }, // +X Right
      { x: 40, y: 52, w: 4, h: 12 }, // -X Left
      { x: 36, y: 48, w: 4, h: 4 }, // +Y Top
      { x: 40, y: 48, w: 4, h: 4 }, // -Y Bottom
      { x: 44, y: 52, w: 4, h: 12 }, // +Z Back
      { x: 36, y: 52, w: 4, h: 12 }, // -Z Front
    ]);
    const lArmMesh = new THREE.Mesh(lArmGeo, this.skinMaterial);
    lArmMesh.position.set(0, -4 * PX, 0);
    lArmMesh.userData.bbsBone = 'leftArm';
    this.boneMeshes.leftArm = lArmMesh;
    this.leftArmPivot.add(lArmMesh);
    this.upperBodyPivot.add(this.leftArmPivot);

    // Right Leg (4x12x4 px) at +X hip
    this.rightLegPivot.position.set(2 * PX, 0, 0);
    const rLegGeo = new THREE.BoxGeometry(4 * PX, 12 * PX, 4 * PX);
    applySkinBoxUVs(rLegGeo, [
      { x: 0, y: 20, w: 4, h: 12 }, // +X Right
      { x: 8, y: 20, w: 4, h: 12 }, // -X Left
      { x: 4, y: 16, w: 4, h: 4 }, // +Y Top
      { x: 8, y: 16, w: 4, h: 4 }, // -Y Bottom
      { x: 12, y: 20, w: 4, h: 12 }, // +Z Back
      { x: 4, y: 20, w: 4, h: 12 }, // -Z Front
    ]);
    const rLegMesh = new THREE.Mesh(rLegGeo, this.skinMaterial);
    rLegMesh.position.set(0, -6 * PX, 0);
    rLegMesh.userData.bbsBone = 'rightLeg';
    this.boneMeshes.rightLeg = rLegMesh;
    this.rightLegPivot.add(rLegMesh);
    this.bodyTiltGroup.add(this.rightLegPivot);

    // Left Leg (4x12x4 px) at -X hip
    this.leftLegPivot.position.set(-2 * PX, 0, 0);
    const lLegGeo = new THREE.BoxGeometry(4 * PX, 12 * PX, 4 * PX);
    applySkinBoxUVs(lLegGeo, [
      { x: 16, y: 52, w: 4, h: 12 }, // +X Right
      { x: 24, y: 52, w: 4, h: 12 }, // -X Left
      { x: 20, y: 48, w: 4, h: 4 }, // +Y Top
      { x: 24, y: 48, w: 4, h: 4 }, // -Y Bottom
      { x: 28, y: 52, w: 4, h: 12 }, // +Z Back
      { x: 20, y: 52, w: 4, h: 12 }, // -Z Front
    ]);
    const lLegMesh = new THREE.Mesh(lLegGeo, this.skinMaterial);
    lLegMesh.position.set(0, -6 * PX, 0);
    lLegMesh.userData.bbsBone = 'leftLeg';
    this.boneMeshes.leftLeg = lLegMesh;
    this.leftLegPivot.add(lLegMesh);
    this.bodyTiltGroup.add(this.leftLegPivot);

    // Crisp selection outline shown on the active body part while animating
    const hlGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    this.boneHighlightLine = new THREE.LineSegments(
      hlGeo,
      new THREE.LineBasicMaterial({
        color: 0xf2b138,
        depthTest: false,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.boneHighlightLine.renderOrder = 999;
    this.boneHighlightLine.visible = false;

    // Sculpted independent Minecraft Armor Sets (Helmet, Chestplate+Pauldrons, Leggings+Kneepads, Boots)
    const buildArmorPlateTexture = (baseHex: string, lightHex: string, darkHex: string, trimHex: string): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 16, 16);
      // Beveled border shading
      ctx.fillStyle = lightHex;
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(2, 2, 12, 1);
      ctx.fillStyle = darkHex;
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(2, 13, 12, 1);
      // Diagonal metallic sheen band
      ctx.fillStyle = lightHex;
      ctx.fillRect(3, 3, 2, 1);
      ctx.fillRect(4, 4, 2, 1);
      ctx.fillRect(5, 5, 2, 1);
      ctx.fillRect(10, 9, 2, 1);
      // Corner rivets + subtle seam lines
      ctx.fillStyle = trimHex;
      ctx.fillRect(1, 1, 2, 2);
      ctx.fillRect(13, 1, 2, 2);
      ctx.fillRect(1, 13, 2, 2);
      ctx.fillRect(13, 13, 2, 2);
      ctx.fillStyle = darkHex;
      ctx.fillRect(7, 2, 2, 12);
      ctx.fillRect(2, 7, 12, 1);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      this.armorTextures.push(tex);
      return tex;
    };

    const tiers: Record<string, { base: string; light: string; dark: string; trim: string; metal: number; rough: number }> = {
      iron:      { base: '#C8CFD6', light: '#F1F5F9', dark: '#6E7884', trim: '#94A0AD', metal: 0.76, rough: 0.30 },
      gold:      { base: '#EFC334', light: '#FFF39A', dark: '#9B6B0C', trim: '#C88D16', metal: 0.82, rough: 0.24 },
      diamond:   { base: '#30D8CE', light: '#99FFF8', dark: '#147A7C', trim: '#1FA9AA', metal: 0.58, rough: 0.22 },
      netherite: { base: '#494246', light: '#746A70', dark: '#241F22', trim: '#5B4D54', metal: 0.68, rough: 0.36 },
      chainmail: { base: '#8D959E', light: '#BAC2CA', dark: '#545B63', trim: '#3D434A', metal: 0.80, rough: 0.42 },
      leather:   { base: '#8B5734', light: '#B4794E', dark: '#53301A', trim: '#6B4022', metal: 0.08, rough: 0.78 },
      emerald:   { base: '#22C55E', light: '#86EFAC', dark: '#14532D', trim: '#16A34A', metal: 0.62, rough: 0.24 },
      sapphire:  { base: '#2563EB', light: '#93C5FD', dark: '#1E3A8A', trim: '#3B82F6', metal: 0.66, rough: 0.22 },
      amethyst:  { base: '#A855F7', light: '#E9D5FF', dark: '#581C87', trim: '#9333EA', metal: 0.56, rough: 0.26 },
      obsidian:  { base: '#2E1A47', light: '#6B21A8', dark: '#140821', trim: '#4C1D95', metal: 0.72, rough: 0.30 },
      ruby:      { base: '#E11D48', light: '#FDA4AF', dark: '#881337', trim: '#F43F5E', metal: 0.65, rough: 0.24 },
      elytra:    { base: '#64748B', light: '#CBD5E1', dark: '#334155', trim: '#475569', metal: 0.25, rough: 0.68 },
    };
    for (const [key, t] of Object.entries(tiers)) {
      const tex = buildArmorPlateTexture(t.base, t.light, t.dark, t.trim);
      this.armorMaterials[key] = new THREE.MeshStandardMaterial({
        map: tex,
        metalness: t.metal,
        roughness: t.rough,
      });
      this.armorAccentMaterials[key] = new THREE.MeshStandardMaterial({
        color: new THREE.Color(t.dark),
        metalness: Math.min(0.9, t.metal + 0.08),
        roughness: Math.max(0.18, t.rough - 0.06),
      });
    }

    const addArmorPiece = (
      slot: 'helmet' | 'chestplate' | 'leggings' | 'boots',
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      px: number,
      py: number,
      pz: number,
      accent = false
    ) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w * PX, h * PX, d * PX),
        accent ? this.armorAccentMaterials.diamond : this.armorMaterials.diamond
      );
      m.position.set(px * PX, py * PX, pz * PX);
      m.visible = false;
      m.userData.armorAccent = accent;
      parent.add(m);
      this.armorSlotGroups[slot].push(m);
    };

    // HELMET: crown cap, brow visor, cheek guards, back neck plate, nose guard & top crest
    addArmorPiece('helmet', this.headPivot, 9.2, 3.6, 9.2, 0, 7.0, 0);          // Crown shell
    addArmorPiece('helmet', this.headPivot, 9.5, 1.4, 9.5, 0, 5.5, -0.1, true);  // Brow visor band
    addArmorPiece('helmet', this.headPivot, 1.1, 4.6, 8.8, 4.2, 3.4, 0.2);       // Right cheek guard
    addArmorPiece('helmet', this.headPivot, 1.1, 4.6, 8.8, -4.2, 3.4, 0.2);      // Left cheek guard
    addArmorPiece('helmet', this.headPivot, 9.2, 5.4, 1.2, 0, 3.2, 4.1);         // Back neck guard
    addArmorPiece('helmet', this.headPivot, 1.6, 2.7, 1.1, 0, 4.4, -4.5, true);  // Front nose guard
    addArmorPiece('helmet', this.headPivot, 1.6, 1.2, 8.4, 0, 8.9, 0.1, true);   // Top knight crest

    // CHESTPLATE: front/back torso plates, collar trim, belt & buckle + shoulder pauldrons & bracers
    addArmorPiece('chestplate', this.upperBodyPivot, 9.0, 10.6, 4.9, 0, 6.7, 0);           // Core cuirass
    addArmorPiece('chestplate', this.upperBodyPivot, 7.4, 4.2, 1.0, 0, 8.4, -2.5, true);   // Front pectoral relief
    addArmorPiece('chestplate', this.upperBodyPivot, 2.0, 7.8, 1.1, 0, 6.8, -2.6);         // Center sternum ridge
    addArmorPiece('chestplate', this.upperBodyPivot, 7.0, 5.0, 0.9, 0, 7.8, 2.5, true);    // Backplate relief
    addArmorPiece('chestplate', this.upperBodyPivot, 9.2, 1.3, 5.2, 0, 11.4, 0, true);     // Collar rim
    addArmorPiece('chestplate', this.upperBodyPivot, 9.1, 1.5, 5.1, 0, 1.5, 0, true);      // Waist belt
    addArmorPiece('chestplate', this.upperBodyPivot, 2.2, 1.9, 0.9, 0, 1.5, -2.6);         // Center buckle
    addArmorPiece('chestplate', this.rightArmPivot, 5.3, 4.6, 5.3, 0.2, 0.2, 0);           // Right shoulder pauldron
    addArmorPiece('chestplate', this.rightArmPivot, 5.6, 1.2, 5.6, 0.3, 1.8, 0, true);     // Right pauldron flange
    addArmorPiece('chestplate', this.rightArmPivot, 4.8, 3.0, 4.8, 0, -5.2, 0, true);      // Right arm bracer
    addArmorPiece('chestplate', this.leftArmPivot, 5.3, 4.6, 5.3, -0.2, 0.2, 0);           // Left shoulder pauldron
    addArmorPiece('chestplate', this.leftArmPivot, 5.6, 1.2, 5.6, -0.3, 1.8, 0, true);     // Left pauldron flange
    addArmorPiece('chestplate', this.leftArmPivot, 4.8, 3.0, 4.8, 0, -5.2, 0, true);       // Left arm bracer

    // LEGGINGS: hip belt/tassets + left/right thigh greaves & sculpted knee guards
    addArmorPiece('leggings', this.upperBodyPivot, 8.7, 2.2, 4.8, 0, 0.5, 0);              // Hip waistband
    addArmorPiece('leggings', this.upperBodyPivot, 2.2, 2.8, 0.8, 0, -0.4, -2.4, true);    // Front center tabard
    addArmorPiece('leggings', this.rightLegPivot, 4.8, 7.6, 4.8, 0, -3.8, 0);              // Right thigh greave
    addArmorPiece('leggings', this.rightLegPivot, 3.2, 2.2, 0.9, 0, -6.2, -2.5, true);     // Right knee pad
    addArmorPiece('leggings', this.leftLegPivot, 4.8, 7.6, 4.8, 0, -3.8, 0);               // Left thigh greave
    addArmorPiece('leggings', this.leftLegPivot, 3.2, 2.2, 0.9, 0, -6.2, -2.5, true);      // Left knee pad

    // BOOTS: cuffed ankle armor, thicker soles & armored toe-caps
    addArmorPiece('boots', this.rightLegPivot, 5.0, 3.2, 5.0, 0, -10.4, 0);                // Right boot shaft
    addArmorPiece('boots', this.rightLegPivot, 5.3, 1.0, 5.3, 0, -8.7, 0, true);           // Right cuff rim
    addArmorPiece('boots', this.rightLegPivot, 5.1, 1.1, 1.6, 0, -11.4, -2.5, true);       // Right toe-cap
    addArmorPiece('boots', this.leftLegPivot, 5.0, 3.2, 5.0, 0, -10.4, 0);                 // Left boot shaft
    addArmorPiece('boots', this.leftLegPivot, 5.3, 1.0, 5.3, 0, -8.7, 0, true);            // Left cuff rim
    addArmorPiece('boots', this.leftLegPivot, 5.1, 1.1, 1.6, 0, -11.4, -2.5, true);        // Left toe-cap

    // Second Layer (Hat, Jacket, Sleeves, Pants Overlay — standard 64x64 Minecraft UVs)
    const addOuterLayerBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      py: number,
      regions: BoxFaceRegions
    ) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      applySkinBoxUVs(geo, regions);
      const m = new THREE.Mesh(geo, this.outerSkinMaterial);
      m.position.set(0, py, 0);
      m.visible = this.secondLayerVisible;
      parent.add(m);
      this.outerLayerMeshes.push(m);
    };

    // Hat / Head overlay
    addOuterLayerBox(this.headPivot, 8.9 * PX, 8.9 * PX, 8.9 * PX, 4 * PX, [
      { x: 32, y: 8, w: 8, h: 8 }, // +X Right
      { x: 48, y: 8, w: 8, h: 8 }, // -X Left
      { x: 40, y: 0, w: 8, h: 8 }, // +Y Top
      { x: 48, y: 0, w: 8, h: 8 }, // -Y Bottom
      { x: 56, y: 8, w: 8, h: 8 }, // +Z Back
      { x: 40, y: 8, w: 8, h: 8 }, // -Z Front
    ]);
    // Jacket / Torso overlay
    addOuterLayerBox(this.upperBodyPivot, 8.5 * PX, 12.5 * PX, 4.5 * PX, 6 * PX, [
      { x: 16, y: 36, w: 4, h: 12 }, // +X Right
      { x: 28, y: 36, w: 4, h: 12 }, // -X Left
      { x: 20, y: 32, w: 8, h: 4 }, // +Y Top
      { x: 28, y: 32, w: 8, h: 4 }, // -Y Bottom
      { x: 32, y: 36, w: 8, h: 12 }, // +Z Back
      { x: 20, y: 36, w: 8, h: 12 }, // -Z Front
    ]);
    // Right Sleeve overlay
    addOuterLayerBox(this.rightArmPivot, 4.5 * PX, 12.5 * PX, 4.5 * PX, -4 * PX, [
      { x: 40, y: 36, w: 4, h: 12 }, // +X Right
      { x: 48, y: 36, w: 4, h: 12 }, // -X Left
      { x: 44, y: 32, w: 4, h: 4 }, // +Y Top
      { x: 48, y: 32, w: 4, h: 4 }, // -Y Bottom
      { x: 52, y: 36, w: 4, h: 12 }, // +Z Back
      { x: 44, y: 36, w: 4, h: 12 }, // -Z Front
    ]);
    // Left Sleeve overlay
    addOuterLayerBox(this.leftArmPivot, 4.5 * PX, 12.5 * PX, 4.5 * PX, -4 * PX, [
      { x: 48, y: 52, w: 4, h: 12 }, // +X Right
      { x: 56, y: 52, w: 4, h: 12 }, // -X Left
      { x: 52, y: 48, w: 4, h: 4 }, // +Y Top
      { x: 56, y: 48, w: 4, h: 4 }, // -Y Bottom
      { x: 60, y: 52, w: 4, h: 12 }, // +Z Back
      { x: 52, y: 52, w: 4, h: 12 }, // -Z Front
    ]);
    // Right Pant overlay
    addOuterLayerBox(this.rightLegPivot, 4.5 * PX, 12.5 * PX, 4.5 * PX, -6 * PX, [
      { x: 0, y: 36, w: 4, h: 12 }, // +X Right
      { x: 8, y: 36, w: 4, h: 12 }, // -X Left
      { x: 4, y: 32, w: 4, h: 4 }, // +Y Top
      { x: 8, y: 32, w: 4, h: 4 }, // -Y Bottom
      { x: 12, y: 36, w: 4, h: 12 }, // +Z Back
      { x: 4, y: 36, w: 4, h: 12 }, // -Z Front
    ]);
    // Left Pant overlay
    addOuterLayerBox(this.leftLegPivot, 4.5 * PX, 12.5 * PX, 4.5 * PX, -6 * PX, [
      { x: 0, y: 52, w: 4, h: 12 }, // +X Right
      { x: 8, y: 52, w: 4, h: 12 }, // -X Left
      { x: 4, y: 48, w: 4, h: 4 }, // +Y Top
      { x: 8, y: 48, w: 4, h: 4 }, // -Y Bottom
      { x: 12, y: 52, w: 4, h: 12 }, // +Z Back
      { x: 4, y: 52, w: 4, h: 12 }, // -Z Front
    ]);

    this.setShadowsEnabled(shadowsEnabled);
    this.root.visible = false;
  }

  private redrawSkin(): void {
    const ctx = this.skinCanvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 64, 64);

    if (this.skinPreset === 'custom' && this.customSkinImg) {
      draw64Or32SkinImage(ctx, this.customSkinImg);
      this.skinTexture.needsUpdate = true;
      return;
    }

    const pack = getCachedWebTextures();
    if (pack?.steve) {
      draw64Or32SkinImage(ctx, pack.steve);
    } else {
      const base = buildClassicSteveSkinCanvas();
      ctx.drawImage(base, 0, 0);
    }

    if (this.skinPreset === 'herobrine') {
      // Glowing white eyes on Steve face
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(9, 12, 2, 1);
      ctx.fillRect(13, 12, 2, 1);
    } else if (this.skinPreset === 'builder') {
      tintShirtAndPants(ctx, '#D97B29', '#A85814', '#384664', '#263047');
    } else if (this.skinPreset === 'shadow') {
      tintShirtAndPants(ctx, '#262B36', '#161A22', '#17191F', '#0E1014');
      ctx.fillStyle = '#53D4FF';
      ctx.fillRect(10, 12, 1, 1);
      ctx.fillRect(13, 12, 1, 1);
    } else if (this.skinPreset === 'crimson') {
      tintShirtAndPants(ctx, '#B32E3A', '#7E1B24', '#2B2B36', '#1A1A22');
    }

    this.skinTexture.needsUpdate = true;
  }

  public setSkin(preset: BbsSkinPreset, customDataUrl?: string, force = false): void {
    const nextUrl = customDataUrl ?? '';
    if (!force && preset === this.skinPreset && nextUrl === this.customSkinDataUrl) return;
    this.skinPreset = preset;
    this.customSkinDataUrl = nextUrl;

    if (preset === 'custom' && nextUrl) {
      const img = new Image();
      const applyCustom = () => {
        if (this.skinPreset === 'custom' && this.customSkinDataUrl === nextUrl) {
          this.customSkinImg = img;
          this.redrawSkin();
        }
      };
      img.onload = applyCustom;
      img.onerror = () => {
        if (this.skinPreset === 'custom' && this.customSkinDataUrl === nextUrl) {
          this.customSkinImg = null;
          this.skinPreset = 'steve';
          this.redrawSkin();
        }
      };
      img.src = nextUrl;
      if (img.complete && img.naturalWidth > 0) {
        applyCustom();
      }
      return;
    }

    this.customSkinImg = null;
    this.redrawSkin();
  }

  public getBonePivot(bone: BbsBoneId, mode: BbsGizmoMode = 'rotate'): THREE.Group {
    switch (bone) {
      case 'head':
        return this.headPivot;
      case 'torso':
        // Moving the torso moves the entire body (head, torso, arms & legs) together
        return mode === 'translate' ? this.bodyTiltGroup : this.upperBodyPivot;
      case 'rightArm':
        return this.rightArmPivot;
      case 'leftArm':
        return this.leftArmPivot;
      case 'rightLeg':
        return this.rightLegPivot;
      case 'leftLeg':
        return this.leftLegPivot;
    }
  }

  public getRaycastMeshes(actorId?: string): THREE.Mesh[] {
    const list = Object.values(this.boneMeshes);
    if (actorId) {
      for (const m of list) m.userData.bbsActorId = actorId;
    }
    return list;
  }

  public setSelectedBoneHighlight(bone: BbsBoneId | null): void {
    if (!bone) {
      this.boneHighlightLine.visible = false;
      this.boneHighlightLine.parent?.remove(this.boneHighlightLine);
      return;
    }
    const mesh = this.boneMeshes[bone];
    if (!mesh) return;
    if (this.boneHighlightLine.parent !== mesh) {
      mesh.add(this.boneHighlightLine);
    }
    const sizeMap: Record<BbsBoneId, [number, number, number]> = {
      head: [8.4 * PX, 8.4 * PX, 8.4 * PX],
      torso: [8.4 * PX, 12.4 * PX, 4.4 * PX],
      rightArm: [4.4 * PX, 12.4 * PX, 4.4 * PX],
      leftArm: [4.4 * PX, 12.4 * PX, 4.4 * PX],
      rightLeg: [4.4 * PX, 12.4 * PX, 4.4 * PX],
      leftLeg: [4.4 * PX, 12.4 * PX, 4.4 * PX],
    };
    const [sx, sy, sz] = sizeMap[bone];
    this.boneHighlightLine.scale.set(sx, sy, sz);
    this.boneHighlightLine.visible = true;
  }

  private getArmorTierFromItemId(itemId: string): string {
    if (itemId.startsWith('netherite_')) return 'netherite';
    if (itemId.startsWith('gold_') || itemId === 'royal_crown') return 'gold';
    if (itemId.startsWith('iron_')) return 'iron';
    if (itemId.startsWith('chainmail_')) return 'chainmail';
    if (itemId.startsWith('leather_')) return 'leather';
    if (itemId.startsWith('emerald_')) return 'emerald';
    if (itemId.startsWith('sapphire_')) return 'sapphire';
    if (itemId.startsWith('amethyst_')) return 'amethyst';
    if (itemId.startsWith('obsidian_')) return 'obsidian';
    if (itemId.startsWith('ruby_')) return 'ruby';
    if (itemId === 'elytra') return 'elytra';
    return 'diamond';
  }

  public setEquippedArmor(slots: ReadonlyArray<NullableSlot> | null | undefined): void {
    const keys: ReadonlyArray<'helmet' | 'chestplate' | 'leggings' | 'boots'> = [
      'helmet',
      'chestplate',
      'leggings',
      'boots',
    ];
    for (let i = 0; i < 4; i++) {
      const slot = slots?.[i] ?? null;
      const key = keys[i];
      const meshes = this.armorSlotGroups[key];
      if (!slot) {
        for (const m of meshes) m.visible = false;
        continue;
      }
      const tier = this.getArmorTierFromItemId(slot.itemId);
      const baseMat = this.armorMaterials[tier] ?? this.armorMaterials.diamond;
      const accentMat = this.armorAccentMaterials[tier] ?? this.armorAccentMaterials.diamond;
      for (const m of meshes) {
        m.material = m.userData.armorAccent ? accentMat : baseMat;
        m.visible = true;
      }
    }
  }

  public setArmorVisible(visible: boolean): void {
    const keys: ReadonlyArray<'helmet' | 'chestplate' | 'leggings' | 'boots'> = [
      'helmet',
      'chestplate',
      'leggings',
      'boots',
    ];
    for (const key of keys) {
      for (const m of this.armorSlotGroups[key]) {
        m.material = m.userData.armorAccent
          ? this.armorAccentMaterials.diamond
          : this.armorMaterials.diamond;
        m.visible = visible;
      }
    }
  }

  public setSecondLayerVisible(visible: boolean): void {
    this.secondLayerVisible = visible;
    for (const m of this.outerLayerMeshes) {
      m.visible = visible;
    }
  }

  public setCustomModelParts(parts: M2sModelPart[]): void {
    for (const m of this.customPartMeshes) {
      m.parent?.remove(m);
      m.geometry?.dispose();
      const mat = m.material;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    }
    this.customPartMeshes.length = 0;

    for (const p of parts) {
      const parent = this.getBonePivot(p.parentBone, 'rotate');
      const sx = Math.max(0.25, p.sx) * PX;
      const sy = Math.max(0.25, p.sy) * PX;
      const sz = Math.max(0.25, p.sz) * PX;

      let geo: THREE.BufferGeometry;
      if (p.shape === 'pyramid') {
        const cone = new THREE.ConeGeometry(0.5, 1, 4);
        cone.rotateY(Math.PI / 4);
        cone.scale(sx * Math.SQRT2, sy, sz * Math.SQRT2);
        geo = cone;
      } else {
        geo = new THREE.BoxGeometry(sx, sy, sz);
      }

      const opacity = typeof p.opacity === 'number' ? Math.max(0.1, Math.min(1, p.opacity)) : 1;
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(p.color || '#F2B138'),
        roughness: 0.72,
        metalness: 0.08,
        transparent: opacity < 0.99,
        opacity,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.px * PX, p.py * PX, p.pz * PX);
      mesh.rotation.set(
        THREE.MathUtils.degToRad(p.rx || 0),
        THREE.MathUtils.degToRad(p.ry || 0),
        THREE.MathUtils.degToRad(p.rz || 0)
      );
      mesh.castShadow = this.shadowsEnabled;
      mesh.receiveShadow = this.shadowsEnabled;
      mesh.frustumCulled = false;
      mesh.userData.m2sPartId = p.id;
      parent.add(mesh);
      this.customPartMeshes.push(mesh);
    }
  }

  public getCustomPartMesh(id: string): THREE.Mesh | null {
    return this.customPartMeshes.find((m) => m.userData.m2sPartId === id) ?? null;
  }

  public setLabel(text: string): void {
    if (text === this.currentLabel) return;
    this.currentLabel = text;
    if (!text) {
      if (this.labelSprite) this.labelSprite.visible = false;
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 48;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 24px ui-monospace, SFMono-Regular, monospace';
    const measured = Math.min(240, Math.max(64, ctx.measureText(text).width + 24));
    ctx.fillStyle = 'rgba(14, 16, 22, 0.72)';
    ctx.fillRect((256 - measured) / 2, 8, measured, 32);
    ctx.fillStyle = '#F4F1EA';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 25, 228);

    this.labelTexture?.dispose();
    this.labelTexture = new THREE.CanvasTexture(canvas);
    this.labelTexture.colorSpace = THREE.SRGBColorSpace;

    if (!this.labelSprite) {
      this.labelSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.labelTexture,
          transparent: true,
          depthTest: false,
        })
      );
      this.labelSprite.position.set(0, 35.5 * PX, 0);
      this.labelSprite.scale.set(1.6, 0.3, 1);
      this.root.add(this.labelSprite);
    } else {
      (this.labelSprite.material as THREE.SpriteMaterial).map = this.labelTexture;
      (this.labelSprite.material as THREE.SpriteMaterial).needsUpdate = true;
    }
    this.labelSprite.visible = true;
  }

  public setLabelVisible(visible: boolean): void {
    if (this.labelSprite) {
      this.labelSprite.visible = visible && this.currentLabel.length > 0;
    }
  }

  public setShadowsEnabled(enabled: boolean): void {
    this.shadowsEnabled = enabled;
    this.root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = enabled;
        child.receiveShadow = enabled;
      }
    });
  }

  public setHeldItem(slot: NullableSlot, atlasTexture: THREE.Texture, force = false): void {
    const key = slot ? slot.itemId : 'empty';
    if (!force && key === this.heldKey) return;
    this.heldKey = key;

    if (this.heldItemMesh) {
      this.heldMount.remove(this.heldItemMesh);
      this.heldItemMesh.traverse((child) => {
        const renderable = child as THREE.Mesh | THREE.Line;
        if ((renderable as THREE.Mesh).isMesh || (renderable as THREE.Line).isLine) {
          renderable.geometry?.dispose();
          const mat = renderable.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      this.heldItemMesh = null;
    }

    if (slot) {
      const def = ITEM_DEFS[slot.itemId];
      const isBlock = def?.placeBlock !== undefined;
      const isToolOrWeapon =
        Boolean(def?.toolKind) ||
        def?.category === 'tool' ||
        Boolean(def?.isModEntry && !isBlock);
      if (isBlock) {
        this.heldMount.rotation.set(-0.32, 0, 0);
        this.heldMount.position.set(0, -9.6 * PX, -2.4 * PX);
      } else if (isToolOrWeapon) {
        this.heldMount.rotation.set(-0.95, 0, 0);
        this.heldMount.position.set(0, -10.2 * PX, -1.8 * PX);
      } else {
        this.heldMount.rotation.set(-0.55, 0, 0);
        this.heldMount.position.set(0, -9.8 * PX, -2.2 * PX);
      }
      this.heldItemMesh = buildHeldItemMesh(slot, atlasTexture, this.skinTexture);
      if (isToolOrWeapon) {
        this.heldItemMesh.position.set(0, 0.14, 0);
      }
      this.heldItemMesh.traverse((child) => {
        child.frustumCulled = false;
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = this.shadowsEnabled;
        }
      });
      this.heldMount.add(this.heldItemMesh);
    }
  }

  public triggerHurt(
    dmg: number,
    knockX = 0,
    knockZ = 0
  ): { killed: boolean; hp: number; maxHp: number } {
    if (this.dying) return { killed: false, hp: 0, maxHp: this.maxHp };
    this.hp = Math.max(0, this.hp - Math.max(1, dmg));
    this.hurtTimer = 0.34;
    this.hurtVelX = knockX * 3.2;
    this.hurtVelZ = knockZ * 3.2;
    if (this.hp <= 0) {
      this.dying = true;
      this.deathTimer = 0;
      return { killed: true, hp: 0, maxHp: this.maxHp };
    }
    return { killed: false, hp: this.hp, maxHp: this.maxHp };
  }

  public resetHealth(): void {
    this.hp = this.maxHp;
    this.hurtTimer = 0;
    this.dying = false;
    this.deathTimer = 0;
    this.hurtOffsetX = 0;
    this.hurtOffsetZ = 0;
    this.hurtVelX = 0;
    this.hurtVelZ = 0;
    this.root.rotation.z = 0;
    this.skinMaterial.emissive.setHex(0x000000);
    this.skinMaterial.emissiveIntensity = 0;
  }

  public update(dt: number, state: SteveAnimationState): void {
    // Tick Minecraft-style hurt flash, knockback spring, and sideways death fall
    if (this.hurtTimer > 0) {
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      const t = this.hurtTimer / 0.34;
      this.skinMaterial.emissive.setHex(0xff1e1e);
      this.skinMaterial.emissiveIntensity = t * 0.85;
    } else if (this.dying) {
      this.skinMaterial.emissive.setHex(0xff1e1e);
      this.skinMaterial.emissiveIntensity = 0.4;
    } else if (this.skinMaterial.emissiveIntensity > 0) {
      this.skinMaterial.emissive.setHex(0x000000);
      this.skinMaterial.emissiveIntensity = 0;
    }

    if (Math.abs(this.hurtOffsetX) > 0.001 || Math.abs(this.hurtVelX) > 0.001) {
      this.hurtOffsetX += this.hurtVelX * dt;
      this.hurtVelX = THREE.MathUtils.damp(this.hurtVelX, 0, 12, dt);
      this.hurtOffsetX = THREE.MathUtils.damp(this.hurtOffsetX, 0, 6, dt);
    } else {
      this.hurtOffsetX = 0;
    }
    if (Math.abs(this.hurtOffsetZ) > 0.001 || Math.abs(this.hurtVelZ) > 0.001) {
      this.hurtOffsetZ += this.hurtVelZ * dt;
      this.hurtVelZ = THREE.MathUtils.damp(this.hurtVelZ, 0, 12, dt);
      this.hurtOffsetZ = THREE.MathUtils.damp(this.hurtOffsetZ, 0, 6, dt);
    } else {
      this.hurtOffsetZ = 0;
    }

    if (this.dying) {
      this.deathTimer = Math.min(0.45, this.deathTimer + dt);
      const p = this.deathTimer / 0.45;
      const eased = 1 - Math.pow(1 - p, 2);
      this.root.rotation.z = eased * (Math.PI * 0.48);
    } else if (this.root.rotation.z !== 0) {
      this.root.rotation.z = 0;
    }

    this.root.position.set(
      state.x + this.hurtOffsetX,
      state.y,
      state.z + this.hurtOffsetZ
    );
    this.root.rotation.y = state.yaw;

    // Ensure bone meshes/armor are never frustum-culled when animated far from rest origin
    if (!this.frustumDisabled) {
      this.frustumDisabled = true;
      this.root.traverse((child) => {
        child.frustumCulled = false;
      });
    }

    // Direct BBS bone pose editor override (rotation + position + scale per bone)
    if (state.poseOverride) {
      const p = state.poseOverride;
      const fin = (v: number | undefined, fb = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
      const bp = p.bonePos;
      const bs = p.boneScale;
      const torsoPitch = fin(p.torsoPitch, 0);
      const torsoYaw = fin(p.torsoYaw, 0);
      const torsoRoll = fin(p.torsoRoll, 0);
      const crouchHipShift = Math.max(0, -torsoPitch) * 3.8 * PX;

      const addP = (bone: BbsBoneId, bx: number, by: number, bz: number): [number, number, number] => {
        const o = bp?.[bone];
        return o ? [bx + fin(o[0], 0), by + fin(o[1], 0), bz + fin(o[2], 0)] : [bx, by, bz];
      };
      const applyS = (bone: BbsBoneId, pivot: THREE.Group) => {
        const s = bs?.[bone];
        if (s) {
          pivot.scale.set(
            Math.max(0.05, fin(s[0], 1)),
            Math.max(0.05, fin(s[1], 1)),
            Math.max(0.05, fin(s[2], 1))
          );
        } else {
          pivot.scale.set(1, 1, 1);
        }
      };

      // Moving torso shifts bodyTiltGroup so head, torso, arms & legs all move together
      const torsoOffset = bp?.torso;
      const bodyTx = torsoOffset ? fin(torsoOffset[0], 0) : 0;
      const bodyTy = torsoOffset ? fin(torsoOffset[1], 0) : 0;
      const bodyTz = torsoOffset ? fin(torsoOffset[2], 0) : 0;
      this.bodyTiltGroup.position.set(bodyTx, 12 * PX + fin(p.bodyY, 0) + bodyTy, bodyTz);
      this.bodyTiltGroup.rotation.set(fin(p.bodyPitch, 0), fin(p.bodyYaw, 0), 0);

      this.upperBodyPivot.position.set(0, -Math.abs(torsoPitch) * 0.9 * PX, crouchHipShift);
      this.upperBodyPivot.rotation.set(torsoPitch, torsoYaw, torsoRoll);
      applyS('torso', this.upperBodyPivot);

      const [hx, hy, hz] = addP('head', 0, (12 - Math.max(0, -torsoPitch) * 1.4) * PX, 0);
      this.headPivot.position.set(hx, hy, hz);
      this.headPivot.rotation.set(fin(p.headPitch, 0), fin(p.headYaw, 0), fin(p.headRoll, 0));
      applyS('head', this.headPivot);

      const [rax, ray, raz] = addP('rightArm', 6 * PX, 10 * PX, 0);
      this.rightArmPivot.position.set(rax, ray, raz);
      this.rightArmPivot.rotation.set(fin(p.rArmX, 0), fin(p.rArmY, 0), fin(p.rArmZ, 0));
      applyS('rightArm', this.rightArmPivot);

      const [lax, lay, laz] = addP('leftArm', -6 * PX, 10 * PX, 0);
      this.leftArmPivot.position.set(lax, lay, laz);
      this.leftArmPivot.rotation.set(fin(p.lArmX, 0), fin(p.lArmY, 0), fin(p.lArmZ, 0));
      applyS('leftArm', this.leftArmPivot);

      const [rlx, rly, rlz] = addP('rightLeg', 2 * PX, 0, crouchHipShift);
      this.rightLegPivot.position.set(rlx, rly, rlz);
      this.rightLegPivot.rotation.set(fin(p.rLegX, 0), 0, fin(p.rLegZ, 0));
      applyS('rightLeg', this.rightLegPivot);

      const [llx, lly, llz] = addP('leftLeg', -2 * PX, 0, crouchHipShift);
      this.leftLegPivot.position.set(llx, lly, llz);
      this.leftLegPivot.rotation.set(fin(p.lLegX, 0), 0, fin(p.lLegZ, 0));
      applyS('leftLeg', this.leftLegPivot);
      return;
    }

    // Reset scales/rest positions when returning to normal animation mode
    this.upperBodyPivot.scale.set(1, 1, 1);
    this.headPivot.scale.set(1, 1, 1);
    this.rightArmPivot.scale.set(1, 1, 1);
    this.leftArmPivot.scale.set(1, 1, 1);
    this.rightLegPivot.scale.set(1, 1, 1);
    this.leftLegPivot.scale.set(1, 1, 1);
    this.rightArmPivot.position.set(6 * PX, 10 * PX, 0);
    this.leftArmPivot.position.set(-6 * PX, 10 * PX, 0);

    // Crouch / Sneak blend & swim / flight pitch lean
    const isFlying = Boolean(state.flying && !state.onGround && !state.inWater);
    const targetCrouch = state.crouching && !state.inWater && !isFlying ? 1 : 0;
    this.crouchBlend = THREE.MathUtils.damp(this.crouchBlend, targetCrouch, 20, dt);

    const flyLean = isFlying
      ? -Math.min(0.45, state.horizSpeed * 0.028)
      : 0;
    const targetSwimTilt = state.inWater ? -0.62 : flyLean;
    this.swimTilt = THREE.MathUtils.damp(this.swimTilt, targetSwimTilt, 10, dt);

    const sprintLean =
      state.sprinting && !state.crouching && !state.inWater && !isFlying && state.horizSpeed > 1.2
        ? -0.11
        : 0;
    const upperForwardLean = sprintLean - this.crouchBlend * 0.5;
    const crouchHipZ = this.crouchBlend * 2.0 * PX;

    // Keep boots planted squarely at y = 0 while leaning torso at the waist
    this.bodyTiltGroup.position.set(0, 12 * PX, 0);
    this.bodyTiltGroup.rotation.set(this.swimTilt, 0, 0);
    this.upperBodyPivot.rotation.x = upperForwardLean;
    this.upperBodyPivot.rotation.y = 0;
    this.upperBodyPivot.rotation.z = 0;
    this.upperBodyPivot.position.set(0, -this.crouchBlend * 0.65 * PX, crouchHipZ);
    this.headPivot.position.set(0, (12 - this.crouchBlend * 1.1) * PX, 0);
    this.rightLegPivot.position.set(2 * PX, 0, crouchHipZ);
    this.leftLegPivot.position.set(-2 * PX, 0, crouchHipZ);
    this.rightLegPivot.rotation.z = 0;
    this.leftLegPivot.rotation.z = 0;

    // Head pitch tracking compensated fully for torso lean so Steve looks forward
    const headPitch = THREE.MathUtils.clamp(
      state.pitch - this.swimTilt * 0.78 - upperForwardLean,
      -0.9,
      0.9
    );
    this.headPivot.rotation.set(headPitch, 0, 0);

    const moving = state.horizSpeed > 0.2;
    this.moveWeight = THREE.MathUtils.damp(this.moveWeight, moving ? 1 : 0, 22, dt);

    if (moving) {
      const cadenceMult = state.inWater
        ? 1.55
        : state.crouching
          ? 2.2
          : state.sprinting
            ? 2.45
            : 2.15;
      this.walkPhase += dt * Math.max(2.6, state.horizSpeed) * cadenceMult;
    }

    const idleBreathX = Math.sin(state.elapsedSec * 1.65) * 0.042;
    const idleSpreadZ = Math.cos(state.elapsedSec * 1.25) * 0.025 + 0.045;

    let rLegX = 0;
    let lLegX = 0;
    let rArmX = idleBreathX;
    let lArmX = -idleBreathX;
    let rArmY = 0;
    let rArmZ = idleSpreadZ;
    let lArmZ = -idleSpreadZ;
    let upperYaw = 0;

    if (state.inWater) {
      const paddle = Math.sin(state.elapsedSec * 7.2 + this.walkPhase * 0.55);
      rLegX = paddle * 0.68;
      lLegX = -paddle * 0.68;
      rArmX = 0.85 + paddle * 0.72;
      lArmX = 0.85 - paddle * 0.72;
      rArmZ = 0.24;
      lArmZ = -0.24;
    } else if (isFlying) {
      const hoverBob = Math.sin(state.elapsedSec * 2.8) * 0.08;
      const speedTilt = Math.min(0.35, state.horizSpeed * 0.02);
      rLegX = 0.14 + speedTilt + hoverBob * 0.5;
      lLegX = 0.04 + speedTilt * 0.85 - hoverBob * 0.5;
      rArmX = 0.12 + speedTilt * 0.65 - hoverBob * 0.4;
      lArmX = 0.12 + speedTilt * 0.65 + hoverBob * 0.4;
      rArmZ = 0.24 + speedTilt * 0.2;
      lArmZ = -0.24 - speedTilt * 0.2;
    } else if (!state.onGround) {
      const airSwing = Math.cos(this.walkPhase) * Math.min(0.42, state.horizSpeed * 0.08);
      rLegX = 0.28 + airSwing;
      lLegX = -0.28 - airSwing;
      rArmX = -0.42 - airSwing;
      lArmX = -0.42 + airSwing;
      rArmZ = 0.18;
      lArmZ = -0.18;
    } else {
      const speedNorm = THREE.MathUtils.clamp(state.horizSpeed / 4.8, 0.25, 1.38);
      const crouchAtten = 1 - this.crouchBlend * 0.38;
      const amp = 0.92 * speedNorm * crouchAtten * this.moveWeight;
      const swing = Math.cos(this.walkPhase);
      rLegX = swing * amp;
      lLegX = -swing * amp;
      rArmX = idleBreathX * (1 - this.moveWeight) - swing * amp * 0.94;
      lArmX = -idleBreathX * (1 - this.moveWeight) + swing * amp * 0.94;
      rArmZ = idleSpreadZ * (1 - this.moveWeight * 0.5);
      lArmZ = -idleSpreadZ * (1 - this.moveWeight * 0.5);
    }

    if (this.crouchBlend > 0.02 && !state.inWater) {
      // Counter-rotate arms past torso forward lean (-0.5) so arms hang naturally down/forward
      rArmX += 0.64 * this.crouchBlend;
      lArmX += 0.64 * this.crouchBlend;
      rArmZ += 0.06 * this.crouchBlend;
      lArmZ -= 0.06 * this.crouchBlend;
    }

    if (this.heldItemMesh && !state.inWater) {
      rArmX += 0.26;
    }

    if (state.swingTimer > 0) {
      const p = 1 - state.swingTimer;
      const chop = Math.sin(p * Math.PI);
      rArmX += chop * 1.55;
      rArmY += chop * 0.45;
      rArmZ -= chop * 0.36;
      upperYaw += chop * 0.15;
    }

    const limbRate = state.swingTimer > 0 ? 32 : 24;
    this.rightLegPivot.rotation.x = THREE.MathUtils.damp(
      this.rightLegPivot.rotation.x,
      rLegX,
      limbRate,
      dt
    );
    this.leftLegPivot.rotation.x = THREE.MathUtils.damp(
      this.leftLegPivot.rotation.x,
      lLegX,
      limbRate,
      dt
    );
    this.rightArmPivot.rotation.x = THREE.MathUtils.damp(
      this.rightArmPivot.rotation.x,
      rArmX,
      limbRate,
      dt
    );
    this.rightArmPivot.rotation.y = THREE.MathUtils.damp(
      this.rightArmPivot.rotation.y,
      rArmY,
      limbRate,
      dt
    );
    this.leftArmPivot.rotation.x = THREE.MathUtils.damp(
      this.leftArmPivot.rotation.x,
      lArmX,
      limbRate,
      dt
    );
    this.rightArmPivot.rotation.z = THREE.MathUtils.damp(
      this.rightArmPivot.rotation.z,
      rArmZ,
      limbRate,
      dt
    );
    this.leftArmPivot.rotation.z = THREE.MathUtils.damp(
      this.leftArmPivot.rotation.z,
      lArmZ,
      limbRate,
      dt
    );
    this.upperBodyPivot.rotation.y = THREE.MathUtils.damp(
      this.upperBodyPivot.rotation.y,
      upperYaw,
      limbRate,
      dt
    );
  }

  public dispose(): void {
    this.unsubWebTex();
    this.setHeldItem(null, this.skinTexture);
    this.labelTexture?.dispose();
    if (this.labelSprite) {
      (this.labelSprite.material as THREE.SpriteMaterial).dispose();
      this.labelSprite = null;
    }
    const disposedMats = new Set<THREE.Material>();
    this.root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).geometry?.dispose();
        const m = (child as THREE.Mesh).material;
        if (m && !Array.isArray(m) && !disposedMats.has(m)) {
          disposedMats.add(m);
          m.dispose();
        }
      }
    });
    this.setCustomModelParts([]);
    for (const tex of this.armorTextures) tex.dispose();
    this.armorTextures.length = 0;
    this.skinMaterial.dispose();
    this.outerSkinMaterial.dispose();
    this.skinTexture.dispose();
  }
}
