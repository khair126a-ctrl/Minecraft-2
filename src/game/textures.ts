import * as THREE from 'three';
import { BlockId, ItemId } from './types';

// 8x8 tile grid of 16x16px tiles => 128x128px procedural atlas
export const ATLAS_TILES_PER_ROW = 8;
export const TILE_PX = 16;

export enum TileIndex {
  GRASS_TOP = 0,
  GRASS_SIDE = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  COAL_ORE = 5,
  IRON_ORE = 6,
  OAK_LOG_SIDE = 7,
  OAK_LOG_TOP = 8,
  BIRCH_LOG_SIDE = 9,
  BIRCH_LOG_TOP = 10,
  OAK_LEAVES = 11,
  BIRCH_LEAVES = 12,
  OAK_PLANKS = 13,
  SAND = 14,
  WATER = 15,
  GLASS = 16,
  CRAFTING_TOP = 17,
  CRAFTING_SIDE = 18,
  TORCH_HEAD = 19,
  TORCH_SHAFT = 20,
  CHERRY_LOG_SIDE = 21,
  CHERRY_LOG_TOP = 22,
  CHERRY_LEAVES = 23,
  WHITE_WOOL = 24,
  BED_TOP = 25,
  BED_SIDE = 26,
  BED_END = 27,
  CHEST_TOP = 28,
  CHEST_FRONT = 29,
  CHEST_SIDE = 30,
  DIAMOND_ORE = 31,
  DIAMOND_BLOCK = 32,
}

export type FaceDir = 'top' | 'bottom' | 'side';

export function getBlockTile(blockId: BlockId, face: FaceDir): TileIndex {
  switch (blockId) {
    case BlockId.GRASS:
      if (face === 'top') return TileIndex.GRASS_TOP;
      if (face === 'bottom') return TileIndex.DIRT;
      return TileIndex.GRASS_SIDE;
    case BlockId.DIRT:
      return TileIndex.DIRT;
    case BlockId.STONE:
      return TileIndex.STONE;
    case BlockId.COBBLESTONE:
      return TileIndex.COBBLESTONE;
    case BlockId.COAL_ORE:
      return TileIndex.COAL_ORE;
    case BlockId.IRON_ORE:
      return TileIndex.IRON_ORE;
    case BlockId.OAK_LOG:
      return face === 'side' ? TileIndex.OAK_LOG_SIDE : TileIndex.OAK_LOG_TOP;
    case BlockId.BIRCH_LOG:
      return face === 'side' ? TileIndex.BIRCH_LOG_SIDE : TileIndex.BIRCH_LOG_TOP;
    case BlockId.OAK_LEAVES:
      return TileIndex.OAK_LEAVES;
    case BlockId.BIRCH_LEAVES:
      return TileIndex.BIRCH_LEAVES;
    case BlockId.OAK_PLANKS:
      return TileIndex.OAK_PLANKS;
    case BlockId.SAND:
      return TileIndex.SAND;
    case BlockId.WATER:
      return TileIndex.WATER;
    case BlockId.GLASS:
      return TileIndex.GLASS;
    case BlockId.CRAFTING_TABLE:
      if (face === 'top') return TileIndex.CRAFTING_TOP;
      if (face === 'bottom') return TileIndex.OAK_PLANKS;
      return TileIndex.CRAFTING_SIDE;
    case BlockId.TORCH:
      return face === 'top' ? TileIndex.TORCH_HEAD : TileIndex.TORCH_SHAFT;
    case BlockId.CHERRY_LOG:
      return face === 'side' ? TileIndex.CHERRY_LOG_SIDE : TileIndex.CHERRY_LOG_TOP;
    case BlockId.CHERRY_LEAVES:
      return TileIndex.CHERRY_LEAVES;
    case BlockId.WHITE_WOOL:
      return TileIndex.WHITE_WOOL;
    case BlockId.BED:
      if (face === 'top') return TileIndex.BED_TOP;
      if (face === 'bottom') return TileIndex.OAK_PLANKS;
      return TileIndex.BED_SIDE;
    case BlockId.CHEST:
      if (face === 'top' || face === 'bottom') return TileIndex.CHEST_TOP;
      return TileIndex.CHEST_FRONT;
    case BlockId.DIAMOND_ORE:
      return TileIndex.DIAMOND_ORE;
    case BlockId.DIAMOND_BLOCK:
      return TileIndex.DIAMOND_BLOCK;
    default:
      return TileIndex.STONE;
  }
}

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function drawTilePixels(
  ctx: CanvasRenderingContext2D,
  tileIndex: TileIndex,
  paintFn: (x: number, y: number) => string
): void {
  const col = tileIndex % ATLAS_TILES_PER_ROW;
  const row = Math.floor(tileIndex / ATLAS_TILES_PER_ROW);
  const ox = col * TILE_PX;
  const oy = row * TILE_PX;
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      ctx.fillStyle = paintFn(x, y);
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function shadeHex(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) + delta));
  return `rgb(${r},${g},${b})`;
}

export function buildAtlasCanvas(): HTMLCanvasElement {
  const size = ATLAS_TILES_PER_ROW * TILE_PX;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Grass top
  drawTilePixels(ctx, TileIndex.GRASS_TOP, (x, y) => {
    const r = hash2D(x, y, 1);
    if (r < 0.18) return '#4B8638';
    if (r < 0.45) return '#5B9A47';
    if (r < 0.78) return '#67A850';
    return '#74B65B';
  });

  // Dirt
  drawTilePixels(ctx, TileIndex.DIRT, (x, y) => {
    const r = hash2D(x, y, 2);
    if (r < 0.14) return '#6A4428';
    if (r < 0.45) return '#7E5434';
    if (r < 0.82) return '#8B5E3C';
    return '#9A6B46';
  });

  // Grass side (grass overhang on dirt)
  drawTilePixels(ctx, TileIndex.GRASS_SIDE, (x, y) => {
    const edge = 3 + Math.floor(hash2D(x, 0, 3) * 3);
    if (y < edge) {
      const r = hash2D(x, y, 4);
      return r < 0.4 ? '#549040' : '#68A950';
    }
    if (y === edge && hash2D(x, y, 5) < 0.5) return '#487E36';
    const r = hash2D(x, y, 2);
    if (r < 0.16) return '#6A4428';
    if (r < 0.55) return '#825736';
    return '#926441';
  });

  // Stone
  drawTilePixels(ctx, TileIndex.STONE, (x, y) => {
    const r = hash2D(x, y, 6);
    const band = Math.sin((x + y * 2) * 0.55) * 6;
    return shadeHex('#7D8590', Math.round((r - 0.5) * 26 + band));
  });

  // Cobblestone
  drawTilePixels(ctx, TileIndex.COBBLESTONE, (x, y) => {
    const mortar =
      y % 5 === 0 ||
      (x + (Math.floor(y / 5) % 2) * 4) % 8 === 0;
    if (mortar) return '#4E545C';
    const cellSeed = Math.floor(x / 4) + Math.floor(y / 5) * 7;
    const tone = (hash2D(cellSeed, 1, 7) - 0.5) * 24 + (hash2D(x, y, 8) - 0.5) * 14;
    return shadeHex('#777F89', Math.round(tone));
  });

  // Coal Ore
  drawTilePixels(ctx, TileIndex.COAL_ORE, (x, y) => {
    const speck =
      (x >= 3 && x <= 5 && y >= 3 && y <= 5) ||
      (x >= 10 && x <= 12 && y >= 5 && y <= 8) ||
      (x >= 5 && x <= 8 && y >= 10 && y <= 13);
    if (speck && hash2D(x, y, 9) > 0.2) return '#22262C';
    return shadeHex('#7A828C', Math.round((hash2D(x, y, 6) - 0.5) * 24));
  });

  // Iron Ore
  drawTilePixels(ctx, TileIndex.IRON_ORE, (x, y) => {
    const speck =
      (x >= 3 && x <= 6 && y >= 3 && y <= 5) ||
      (x >= 9 && x <= 12 && y >= 7 && y <= 10) ||
      (x >= 4 && x <= 7 && y >= 11 && y <= 13);
    if (speck && hash2D(x, y, 10) > 0.22) {
      return hash2D(x, y, 11) > 0.5 ? '#D4A582' : '#B07F5B';
    }
    return shadeHex('#7B838D', Math.round((hash2D(x, y, 6) - 0.5) * 24));
  });

  // Oak Log Side
  drawTilePixels(ctx, TileIndex.OAK_LOG_SIDE, (x, y) => {
    const groove = x % 4 === 0 || (x % 4 === 2 && hash2D(x, y, 12) < 0.45);
    const base = groove ? '#5A3D22' : '#785230';
    return shadeHex(base, Math.round((hash2D(x, Math.floor(y / 2), 13) - 0.5) * 18));
  });

  // Oak Log Top (rings)
  drawTilePixels(ctx, TileIndex.OAK_LOG_TOP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#583B20';
    if (x === 1 || x === 14 || y === 1 || y === 14) return '#6F4B2B';
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    const ring = Math.floor(d) % 2 === 0;
    return ring ? '#BA8B57' : '#9F7141';
  });

  // Birch Log Side
  drawTilePixels(ctx, TileIndex.BIRCH_LOG_SIDE, (x, y) => {
    const mark =
      ((y === 3 || y === 4) && x >= 2 && x <= 7) ||
      ((y === 9 || y === 10) && x >= 8 && x <= 14) ||
      (y === 13 && x >= 3 && x <= 6);
    if (mark && hash2D(x, y, 14) > 0.15) return '#393937';
    return shadeHex('#DFDBD0', Math.round((hash2D(x, y, 15) - 0.5) * 14));
  });

  // Birch Log Top
  drawTilePixels(ctx, TileIndex.BIRCH_LOG_TOP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#4A4945';
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    return Math.floor(d) % 2 === 0 ? '#D4BD91' : '#BDA375';
  });

  // Oak Leaves
  drawTilePixels(ctx, TileIndex.OAK_LEAVES, (x, y) => {
    const r = hash2D(x, y, 16);
    if (r < 0.2) return '#2F6424';
    if (r < 0.52) return '#427E32';
    if (r < 0.82) return '#52933E';
    return '#65A84E';
  });

  // Birch Leaves
  drawTilePixels(ctx, TileIndex.BIRCH_LEAVES, (x, y) => {
    const r = hash2D(x, y, 17);
    if (r < 0.22) return '#4B7D34';
    if (r < 0.56) return '#649C47';
    if (r < 0.85) return '#7BB35B';
    return '#8EC36B';
  });

  // Oak Planks
  drawTilePixels(ctx, TileIndex.OAK_PLANKS, (x, y) => {
    const seamY = y % 4 === 0;
    const seamX = (Math.floor(y / 4) % 2 === 0 && x === 8) || (Math.floor(y / 4) % 2 === 1 && x === 0);
    if (seamY || seamX) return '#7E5830';
    return shadeHex('#BE8E54', Math.round((hash2D(x, Math.floor(y / 4), 18) - 0.5) * 20));
  });

  // Sand
  drawTilePixels(ctx, TileIndex.SAND, (x, y) => {
    const r = hash2D(x, y, 19);
    if (r < 0.2) return '#CEB87B';
    if (r < 0.65) return '#DEC98F';
    return '#E8D5A0';
  });

  // Water
  drawTilePixels(ctx, TileIndex.WATER, (x, y) => {
    const wave = Math.sin((x + y) * 0.6) * 0.5 + 0.5;
    return wave > 0.72 ? 'rgba(104, 175, 224, 0.84)' : 'rgba(56, 128, 186, 0.80)';
  });

  // Glass
  drawTilePixels(ctx, TileIndex.GLASS, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#9CD3E6';
    if ((x === 2 && y === 2) || (x === 3 && y === 2) || (x === 2 && y === 3)) return '#F3FCFF';
    if (x === 12 && y === 12) return '#DDF6FF';
    return 'rgba(182, 228, 244, 0.36)';
  });

  // Crafting Table Top
  drawTilePixels(ctx, TileIndex.CRAFTING_TOP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#6C4927';
    if (x >= 2 && x <= 13 && y >= 2 && y <= 13) {
      if (x === 6 || x === 10 || y === 6 || y === 10) return '#59391B';
      return '#B7864D';
    }
    return '#8C5F35';
  });

  // Crafting Table Side
  drawTilePixels(ctx, TileIndex.CRAFTING_SIDE, (x, y) => {
    if (y <= 3) return '#6B4725';
    if (x >= 4 && x <= 6 && y >= 6 && y <= 11) return '#8B939D'; // tool silhouette
    if (x >= 9 && x <= 11 && y >= 6 && y <= 11) return '#5E3D1E';
    return y % 4 === 0 ? '#7E5830' : '#B98A52';
  });

  // Torch Head
  drawTilePixels(ctx, TileIndex.TORCH_HEAD, (x, y) => {
    const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
    if (d < 3.5) return '#FFF4B8';
    if (d < 6) return '#FFAE34';
    return '#E56A1F';
  });

  // Torch Shaft
  drawTilePixels(ctx, TileIndex.TORCH_SHAFT, (x, y) => {
    if (y < 4) return y < 2 ? '#FFF1A8' : '#FF9E2C';
    if (y < 6) return '#42372C';
    return shadeHex('#966838', Math.round((hash2D(x, y, 22) - 0.5) * 14));
  });

  // Cherry Log Side
  drawTilePixels(ctx, TileIndex.CHERRY_LOG_SIDE, (x, y) => {
    const lenticel =
      ((y === 3 || y === 10) && x >= 3 && x <= 7) ||
      ((y === 6 || y === 13) && x >= 9 && x <= 13);
    if (lenticel) return '#784A57';
    const groove = x % 4 === 1;
    const base = groove ? '#3C2029' : '#532F3A';
    return shadeHex(base, Math.round((hash2D(x, Math.floor(y / 2), 24) - 0.5) * 14));
  });

  // Cherry Log Top
  drawTilePixels(ctx, TileIndex.CHERRY_LOG_TOP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#3D2129';
    if (x === 1 || x === 14 || y === 1 || y === 14) return '#56323C';
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    return Math.floor(d) % 2 === 0 ? '#E3B4B3' : '#CC9698';
  });

  // Cherry Blossom Leaves
  drawTilePixels(ctx, TileIndex.CHERRY_LEAVES, (x, y) => {
    const r = hash2D(x, y, 25);
    if (r < 0.2) return '#D96D9C';
    if (r < 0.52) return '#EE92B9';
    if (r < 0.82) return '#F9B6D3';
    return '#FFD9EA';
  });

  // White Wool
  drawTilePixels(ctx, TileIndex.WHITE_WOOL, (x, y) => {
    const r = hash2D(x, y, 26);
    if (r < 0.16) return '#DAD7CF';
    if (r < 0.5) return '#ECEAE3';
    if (r < 0.85) return '#F5F4F0';
    return '#FFFFFF';
  });

  // Bed Top (pillow on y=0..4, red blanket on y=5..15)
  drawTilePixels(ctx, TileIndex.BED_TOP, (x, y) => {
    if (y === 0 || y === 15 || x === 0 || x === 15) return '#8B352D';
    if (y <= 4) {
      return y === 4 ? '#D6D2C9' : shadeHex('#F4F2ED', Math.round((hash2D(x, y, 27) - 0.5) * 12));
    }
    if (y === 5) return '#EDEDEA';
    const r = hash2D(x, y, 28);
    return r < 0.25 ? '#B63733' : r < 0.72 ? '#C8433E' : '#DA554F';
  });

  // Bed Side (blanket trim + oak frame + corner legs)
  drawTilePixels(ctx, TileIndex.BED_SIDE, (x, y) => {
    if (y <= 6) {
      if (x <= 4) return y === 6 ? '#D6D2C9' : '#ECEAE4';
      return y === 6 ? '#A6322E' : '#C8433E';
    }
    if (y <= 11) {
      return x === 0 || x === 15 ? '#7E542D' : '#AD7B48';
    }
    if (x <= 2 || x >= 13) return '#6F4824';
    return '#3F2814';
  });

  // Bed End (headboard / footboard wood & blanket)
  drawTilePixels(ctx, TileIndex.BED_END, (x, y) => {
    if (y <= 5) return y === 5 ? '#9E312D' : '#C8433E';
    if (y <= 11) return '#9A6C3D';
    if (x <= 2 || x >= 13) return '#6F4824';
    return '#3F2814';
  });

  // Chest Top
  drawTilePixels(ctx, TileIndex.CHEST_TOP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#5A3A1B';
    if (x === 1 || x === 14 || y === 1 || y === 14) return '#8B5E30';
    return shadeHex('#B37F43', Math.round((hash2D(x, Math.floor(y / 3), 29) - 0.5) * 16));
  });

  // Chest Front (dark lid seam + silver latch)
  drawTilePixels(ctx, TileIndex.CHEST_FRONT, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#5A3A1B';
    if (x >= 7 && x <= 8 && y >= 4 && y <= 8) {
      return y === 5 || y === 6 ? '#F2F4F8' : '#A9B2BD';
    }
    if (y === 5) return '#3E2712';
    return shadeHex('#B37F43', Math.round((hash2D(x, Math.floor(y / 3), 30) - 0.5) * 16));
  });

  // Chest Side
  drawTilePixels(ctx, TileIndex.CHEST_SIDE, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#5A3A1B';
    if (y === 5) return '#3E2712';
    return shadeHex('#AC793E', Math.round((hash2D(x, Math.floor(y / 3), 31) - 0.5) * 16));
  });

  // Diamond Ore
  drawTilePixels(ctx, TileIndex.DIAMOND_ORE, (x, y) => {
    const speck =
      (x >= 2 && x <= 5 && y >= 3 && y <= 5) ||
      (x >= 10 && x <= 13 && y >= 4 && y <= 7) ||
      (x >= 4 && x <= 7 && y >= 10 && y <= 13) ||
      (x >= 10 && x <= 12 && y >= 10 && y <= 12);
    if (speck && hash2D(x, y, 32) > 0.22) {
      return hash2D(x, y, 33) > 0.55 ? '#9BFBF1' : '#35C9BC';
    }
    return shadeHex('#78808A', Math.round((hash2D(x, y, 6) - 0.5) * 24));
  });

  // Diamond Block
  drawTilePixels(ctx, TileIndex.DIAMOND_BLOCK, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#2CA69B';
    if (x === 1 || x === 14 || y === 1 || y === 14) return '#67EDE0';
    if ((x >= 3 && x <= 6 && y >= 3 && y <= 5) || (x === 7 && y === 4)) return '#C4FFFA';
    return shadeHex('#4CE0D2', Math.round((hash2D(x, y, 34) - 0.5) * 18));
  });

  return canvas;
}

export function createVoxelAtlasTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = buildAtlasCanvas();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

export function createCrackTextures(): THREE.CanvasTexture[] {
  const textures: THREE.CanvasTexture[] = [];
  for (let stage = 0; stage < 6; stage++) {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = 'rgba(16, 16, 20, 0.72)';

    const lines = 2 + stage * 3;
    for (let i = 0; i < lines; i++) {
      let cx = 8 + Math.round((hash2D(i, stage, 31) - 0.5) * 6);
      let cy = 8 + Math.round((hash2D(stage, i, 32) - 0.5) * 6);
      const len = 2 + stage;
      for (let s = 0; s < len; s++) {
        ctx.fillRect(Math.max(0, Math.min(15, cx)), Math.max(0, Math.min(15, cy)), 1, 1);
        cx += hash2D(s, i, 33) > 0.5 ? 1 : -1;
        cy += hash2D(i, s, 34) > 0.5 ? 1 : -1;
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    textures.push(tex);
  }
  return textures;
}

// Generate crisp 48x48 isometric block & pixel tool icons for React HUD/Inventory slots
const iconCache = new Map<ItemId, string>();
let cachedAtlas: HTMLCanvasElement | null = null;

function getTileImageData(tileIndex: TileIndex): CanvasImageSource {
  if (!cachedAtlas) cachedAtlas = buildAtlasCanvas();
  const c = document.createElement('canvas');
  c.width = TILE_PX;
  c.height = TILE_PX;
  const ctx = c.getContext('2d')!;
  const col = tileIndex % ATLAS_TILES_PER_ROW;
  const row = Math.floor(tileIndex / ATLAS_TILES_PER_ROW);
  ctx.drawImage(
    cachedAtlas,
    col * TILE_PX,
    row * TILE_PX,
    TILE_PX,
    TILE_PX,
    0,
    0,
    TILE_PX,
    TILE_PX
  );
  return c;
}

function drawIsometricBlockIcon(
  ctx: CanvasRenderingContext2D,
  topTile: TileIndex,
  leftTile: TileIndex,
  rightTile: TileIndex
): void {
  const topImg = getTileImageData(topTile);
  const leftImg = getTileImageData(leftTile);
  const rightImg = getTileImageData(rightTile);

  ctx.imageSmoothingEnabled = false;

  // Top diamond
  ctx.save();
  ctx.translate(24, 6);
  ctx.transform(1, 0.5, -1, 0.5, 0, 0);
  ctx.drawImage(topImg, 0, 0, 16, 16, 0, 0, 16, 16);
  ctx.restore();

  // Left face (darker)
  ctx.save();
  ctx.translate(8, 14);
  ctx.transform(1, 0.5, 0, 1.15, 0, 0);
  ctx.drawImage(leftImg, 0, 0, 16, 16, 0, 0, 16, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 0, 16, 16);
  ctx.restore();

  // Right face (darkest)
  ctx.save();
  ctx.translate(24, 22);
  ctx.transform(1, -0.5, 0, 1.15, 0, 0);
  ctx.drawImage(rightImg, 0, 0, 16, 16, 0, 0, 16, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(0, 0, 16, 16);
  ctx.restore();
}

function drawPixelGrid(ctx: CanvasRenderingContext2D, rows: string[], palette: Record<string, string>): void {
  const scale = 3; // 16 * 3 = 48
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch] || '#ffffff';
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
}

export function getItemIconDataUrl(itemId: ItemId): string {
  const existing = iconCache.get(itemId);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  switch (itemId) {
    case 'grass':
      drawIsometricBlockIcon(ctx, TileIndex.GRASS_TOP, TileIndex.GRASS_SIDE, TileIndex.GRASS_SIDE);
      break;
    case 'dirt':
      drawIsometricBlockIcon(ctx, TileIndex.DIRT, TileIndex.DIRT, TileIndex.DIRT);
      break;
    case 'stone':
      drawIsometricBlockIcon(ctx, TileIndex.STONE, TileIndex.STONE, TileIndex.STONE);
      break;
    case 'cobblestone':
      drawIsometricBlockIcon(ctx, TileIndex.COBBLESTONE, TileIndex.COBBLESTONE, TileIndex.COBBLESTONE);
      break;
    case 'coal_ore':
      drawIsometricBlockIcon(ctx, TileIndex.COAL_ORE, TileIndex.COAL_ORE, TileIndex.COAL_ORE);
      break;
    case 'iron_ore':
      drawIsometricBlockIcon(ctx, TileIndex.IRON_ORE, TileIndex.IRON_ORE, TileIndex.IRON_ORE);
      break;
    case 'oak_log':
      drawIsometricBlockIcon(ctx, TileIndex.OAK_LOG_TOP, TileIndex.OAK_LOG_SIDE, TileIndex.OAK_LOG_SIDE);
      break;
    case 'birch_log':
      drawIsometricBlockIcon(ctx, TileIndex.BIRCH_LOG_TOP, TileIndex.BIRCH_LOG_SIDE, TileIndex.BIRCH_LOG_SIDE);
      break;
    case 'cherry_log':
      drawIsometricBlockIcon(ctx, TileIndex.CHERRY_LOG_TOP, TileIndex.CHERRY_LOG_SIDE, TileIndex.CHERRY_LOG_SIDE);
      break;
    case 'oak_leaves':
      drawIsometricBlockIcon(ctx, TileIndex.OAK_LEAVES, TileIndex.OAK_LEAVES, TileIndex.OAK_LEAVES);
      break;
    case 'birch_leaves':
      drawIsometricBlockIcon(ctx, TileIndex.BIRCH_LEAVES, TileIndex.BIRCH_LEAVES, TileIndex.BIRCH_LEAVES);
      break;
    case 'cherry_leaves':
      drawIsometricBlockIcon(ctx, TileIndex.CHERRY_LEAVES, TileIndex.CHERRY_LEAVES, TileIndex.CHERRY_LEAVES);
      break;
    case 'oak_planks':
      drawIsometricBlockIcon(ctx, TileIndex.OAK_PLANKS, TileIndex.OAK_PLANKS, TileIndex.OAK_PLANKS);
      break;
    case 'sand':
      drawIsometricBlockIcon(ctx, TileIndex.SAND, TileIndex.SAND, TileIndex.SAND);
      break;
    case 'glass':
      drawIsometricBlockIcon(ctx, TileIndex.GLASS, TileIndex.GLASS, TileIndex.GLASS);
      break;
    case 'crafting_table':
      drawIsometricBlockIcon(ctx, TileIndex.CRAFTING_TOP, TileIndex.CRAFTING_SIDE, TileIndex.CRAFTING_SIDE);
      break;
    case 'white_wool':
      drawIsometricBlockIcon(ctx, TileIndex.WHITE_WOOL, TileIndex.WHITE_WOOL, TileIndex.WHITE_WOOL);
      break;
    case 'diamond_ore':
      drawIsometricBlockIcon(ctx, TileIndex.DIAMOND_ORE, TileIndex.DIAMOND_ORE, TileIndex.DIAMOND_ORE);
      break;
    case 'diamond_block':
      drawIsometricBlockIcon(ctx, TileIndex.DIAMOND_BLOCK, TileIndex.DIAMOND_BLOCK, TileIndex.DIAMOND_BLOCK);
      break;
    case 'chest':
      drawIsometricBlockIcon(ctx, TileIndex.CHEST_TOP, TileIndex.CHEST_FRONT, TileIndex.CHEST_SIDE);
      break;
    case 'bed':
      drawPixelGrid(
        ctx,
        [
          '................',
          '................',
          '................',
          '...WWWW.........',
          '..WWWWWWWRRRRR..',
          '..WWWWWWWRRRRRR.',
          '..WWWRRRRRRRRRR.',
          '..BBBBBBBBBBBBB.',
          '..BBOOOOOOOOOBB.',
          '..BB.........BB.',
          '..BB.........BB.',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        { W: '#F5F4EE', R: '#C8433E', O: '#B58148', B: '#6E4823' }
      );
      break;
    case 'diamond':
      drawPixelGrid(
        ctx,
        [
          '................',
          '................',
          '.....CCCCCC.....',
          '....CHHHHMMC....',
          '...CHHHHMMMMC...',
          '...CHHHMMMMMC...',
          '...CHMMMMMMMC...',
          '....CMMMMMMC....',
          '....CMMMSSSC....',
          '.....CSSSSC.....',
          '......CCCC......',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        { C: '#228F85', M: '#45D9CB', H: '#AEFFF7', S: '#2EB3A7' }
      );
      break;
    case 'torch':
      drawPixelGrid(
        ctx,
        [
          '................',
          '.......YY.......',
          '......YYYY......',
          '......YOOY......',
          '......OOOO......',
          '.......CC.......',
          '.......WW.......',
          '.......WB.......',
          '.......WW.......',
          '.......WB.......',
          '.......WW.......',
          '.......WB.......',
          '.......WW.......',
          '.......BB.......',
          '................',
          '................',
        ],
        { Y: '#FFF2A6', O: '#FF9829', C: '#382D24', W: '#B07B45', B: '#7B5027' }
      );
      break;
    case 'stick':
      drawPixelGrid(
        ctx,
        [
          '................',
          '............WW..',
          '...........WWB..',
          '..........WWB...',
          '.........WWB....',
          '........WWB.....',
          '.......WWB......',
          '......WWB.......',
          '.....WWB........',
          '....WWB.........',
          '...WWB..........',
          '..WWB...........',
          '..BB............',
          '................',
          '................',
          '................',
        ],
        { W: '#BD884E', B: '#7A5128' }
      );
      break;
    case 'coal':
      drawPixelGrid(
        ctx,
        [
          '................',
          '................',
          '.....DDDDDD.....',
          '....DMMMMMMD....',
          '...DMMHHHMMMD...',
          '...DMHHMMMMMD...',
          '...DMMMMMMMMD...',
          '...DMMMMSSMMD...',
          '....DMMSSSSMD...',
          '.....DSSSSSD....',
          '......DDDDD.....',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        { D: '#1A1C21', M: '#2F343D', H: '#4E5563', S: '#23272E' }
      );
      break;
    case 'raw_iron':
      drawPixelGrid(
        ctx,
        [
          '................',
          '................',
          '.....BBBBBB.....',
          '....BMMMMMMB....',
          '...BMHHHHMMMB...',
          '...BMHHMMSSMB...',
          '...BMMMMSSSSB...',
          '....BMSSSSSB....',
          '.....BBBBBB.....',
          '................',
          '................',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        { B: '#73533D', M: '#C99B7A', H: '#EBD0BA', S: '#9E7356' }
      );
      break;
    case 'wood_pickaxe':
    case 'stone_pickaxe':
    case 'diamond_pickaxe': {
      const isDiamond = itemId === 'diamond_pickaxe';
      const isStone = itemId === 'stone_pickaxe';
      drawPixelGrid(
        ctx,
        [
          '................',
          '.....HHHHHHH....',
          '....HHMMMMMMH...',
          '...HMMS....MMH..',
          '............SMH.',
          '..........SW.MH.',
          '.........SWB..H.',
          '........SWB.....',
          '.......SWB......',
          '......SWB.......',
          '.....SWB........',
          '....SWB.........',
          '...SWB..........',
          '..WB............',
          '................',
          '................',
        ],
        {
          H: isDiamond ? '#9BFBF1' : isStone ? '#AEB6BF' : '#D4A56A',
          M: isDiamond ? '#45D9CB' : isStone ? '#7D8590' : '#B5844A',
          S: isDiamond ? '#229A8F' : isStone ? '#565D66' : '#855C30',
          W: '#B8844C',
          B: '#744D26',
        }
      );
      break;
    }
    case 'wood_axe':
    case 'stone_axe':
    case 'diamond_axe': {
      const isDiamond = itemId === 'diamond_axe';
      const isStone = itemId === 'stone_axe';
      drawPixelGrid(
        ctx,
        [
          '................',
          '......HHHHH.....',
          '.....HHMMMMH....',
          '....HHMMMMMMH...',
          '....HMMS..MMH...',
          '....HMS..SWB....',
          '........SWB.....',
          '.......SWB......',
          '......SWB.......',
          '.....SWB........',
          '....SWB.........',
          '...SWB..........',
          '..SWB...........',
          '..WB............',
          '................',
          '................',
        ],
        {
          H: isDiamond ? '#9BFBF1' : isStone ? '#B4BCC4' : '#D4A56A',
          M: isDiamond ? '#45D9CB' : isStone ? '#7D8590' : '#B5844A',
          S: isDiamond ? '#229A8F' : isStone ? '#565D66' : '#855C30',
          W: '#B8844C',
          B: '#744D26',
        }
      );
      break;
    }
    case 'diamond_helmet':
      drawPixelGrid(
        ctx,
        [
          '................',
          '................',
          '....HHHHHHHH....',
          '...HHMMMMMMMH...',
          '..HMMMHMMMMMMH..',
          '..HMM......MMH..',
          '..HMS......SMH..',
          '..HSS......SSH..',
          '..H..........H..',
          '................',
          '................',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        { H: '#9BFBF1', M: '#45D9CB', S: '#229A8F' }
      );
      break;
    case 'diamond_chestplate':
      drawPixelGrid(
        ctx,
        [
          '................',
          '..HHH......HHH..',
          '.HMMMH....HMMMH.',
          '.HMMHHHHHHHHMMH.',
          '.HMMHHHHHHHHMMH.',
          '.HSMMMMMMMMMMSH.',
          '...HMMMMMMMMH...',
          '...HMMMMSSMMH...',
          '...HMMMMSSMMH...',
          '...HMMMMMMMMH...',
          '...HSSSSSSSSSH..',
          '....HHHHHHHHH...',
          '................',
          '................',
          '................',
          '................',
        ],
        { H: '#9BFBF1', M: '#45D9CB', S: '#229A8F' }
      );
      break;
    case 'diamond_leggings':
      drawPixelGrid(
        ctx,
        [
          '................',
          '...HHHHHHHHHH...',
          '...HMMMMMMMMH...',
          '...HMMSSSSMMH...',
          '...HMMH..HMMH...',
          '...HMMH..HMMH...',
          '...HMMH..HMMH...',
          '...HMMH..HMMH...',
          '...HMSH..HSMH...',
          '...HSSH..HSSH...',
          '...HSSH..HSSH...',
          '....HH....HH....',
          '................',
          '................',
          '................',
          '................',
        ],
        { H: '#9BFBF1', M: '#45D9CB', S: '#229A8F' }
      );
      break;
    case 'diamond_boots':
      drawPixelGrid(
        ctx,
        [
          '................',
          '................',
          '................',
          '................',
          '..HHHH....HHHH..',
          '..HMMH....HMMH..',
          '..HMMH....HMMH..',
          '..HMSH....HSMH..',
          '.HHSSH....HSSHH.',
          '.HSSSH....HSSSH.',
          '.HHHHH....HHHHH.',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        { H: '#9BFBF1', M: '#45D9CB', S: '#229A8F' }
      );
      break;
  }

  const url = canvas.toDataURL('image/png');
  iconCache.set(itemId, url);
  return url;
}
