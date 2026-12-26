import * as THREE from 'three';
import { BlockId, ItemId } from './types';
import {
  drawPngTile,
  extractSpriteFromPng,
  getCachedWebTextures,
  LoadedWebTexturePack,
  onWebTexturesReady,
} from './webTextures';

// 8x8 tile grid of 16x16px tiles => 128x128px procedural + web PNG atlas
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
  BED_HEAD_TOP = 33,
  BED_HEAD_SIDE = 34,
  BED_HEAD_END = 35,
  MUD = 36,
  MYCELIUM_TOP = 37,
  MYCELIUM_SIDE = 38,
  RED_MUSHROOM_BLOCK = 39,
  BROWN_MUSHROOM_BLOCK = 40,
  MUSHROOM_STEM = 41,
  LILY_PAD = 42,
  STONE_BRICKS = 43,
  BRICKS = 44,
  SANDSTONE = 45,
  CHERRY_PLANKS = 46,
  BIRCH_PLANKS = 47,
  GLOWSTONE = 48,
  SNOW = 49,
  ICE = 50,
  TERRACOTTA = 51,
  RED_SAND = 52,
  CACTUS = 53,
  BLUE_LEAVES = 54,
  MEADOW_GRASS_TOP = 55,
  MEADOW_GRASS_SIDE = 56,
  BLUE_FLOWER = 57,
  YELLOW_FLOWER = 58,
  RED_POPPY = 59,
  WHITE_DAISY = 60,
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
    case BlockId.BED_HEAD:
      if (face === 'top') return TileIndex.BED_HEAD_TOP;
      if (face === 'bottom') return TileIndex.OAK_PLANKS;
      return TileIndex.BED_HEAD_SIDE;
    case BlockId.CHEST:
      if (face === 'top' || face === 'bottom') return TileIndex.CHEST_TOP;
      return TileIndex.CHEST_FRONT;
    case BlockId.DIAMOND_ORE:
      return TileIndex.DIAMOND_ORE;
    case BlockId.DIAMOND_BLOCK:
      return TileIndex.DIAMOND_BLOCK;
    case BlockId.MUD:
      return TileIndex.MUD;
    case BlockId.MYCELIUM:
      if (face === 'top') return TileIndex.MYCELIUM_TOP;
      if (face === 'bottom') return TileIndex.DIRT;
      return TileIndex.MYCELIUM_SIDE;
    case BlockId.RED_MUSHROOM_BLOCK:
      return TileIndex.RED_MUSHROOM_BLOCK;
    case BlockId.BROWN_MUSHROOM_BLOCK:
      return TileIndex.BROWN_MUSHROOM_BLOCK;
    case BlockId.MUSHROOM_STEM:
      return TileIndex.MUSHROOM_STEM;
    case BlockId.LILY_PAD:
      return TileIndex.LILY_PAD;
    case BlockId.STONE_BRICKS:
      return TileIndex.STONE_BRICKS;
    case BlockId.BRICKS:
      return TileIndex.BRICKS;
    case BlockId.SANDSTONE:
      return TileIndex.SANDSTONE;
    case BlockId.CHERRY_PLANKS:
      return TileIndex.CHERRY_PLANKS;
    case BlockId.BIRCH_PLANKS:
      return TileIndex.BIRCH_PLANKS;
    case BlockId.GLOWSTONE:
      return TileIndex.GLOWSTONE;
    case BlockId.SNOW:
      return TileIndex.SNOW;
    case BlockId.ICE:
      return TileIndex.ICE;
    case BlockId.TERRACOTTA:
      return TileIndex.TERRACOTTA;
    case BlockId.RED_SAND:
      return TileIndex.RED_SAND;
    case BlockId.CACTUS:
      return TileIndex.CACTUS;
    case BlockId.BLUE_LEAVES:
      return TileIndex.BLUE_LEAVES;
    case BlockId.MEADOW_GRASS:
      if (face === 'top') return TileIndex.MEADOW_GRASS_TOP;
      if (face === 'bottom') return TileIndex.DIRT;
      return TileIndex.MEADOW_GRASS_SIDE;
    case BlockId.BLUE_FLOWER:
      return TileIndex.BLUE_FLOWER;
    case BlockId.YELLOW_FLOWER:
      return TileIndex.YELLOW_FLOWER;
    case BlockId.RED_POPPY:
      return TileIndex.RED_POPPY;
    case BlockId.WHITE_DAISY:
      return TileIndex.WHITE_DAISY;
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

function drawTileGrid(
  ctx: CanvasRenderingContext2D,
  tileIndex: TileIndex,
  rows: string[],
  palette: Record<string, string>
): void {
  const col = tileIndex % ATLAS_TILES_PER_ROW;
  const row = Math.floor(tileIndex / ATLAS_TILES_PER_ROW);
  const ox = col * TILE_PX;
  const oy = row * TILE_PX;
  for (let y = 0; y < 16; y++) {
    const line = rows[y] ?? '';
    for (let x = 0; x < 16; x++) {
      const ch = line[x];
      if (!ch || ch === '.') continue;
      ctx.fillStyle = palette[ch] || '#ffffff';
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

// Shared authentic 16x16 matrices for blocks & overlays
const GRASS_TOP_MATRIX = [
  'MMLLMMDDMMHHMMLL',
  'MMLMMMDMMMHHMMML',
  'LMMMMHHMMMDMMMML',
  'DMHHMHHMDDMMLLMD',
  'MMHHMMMMMLLMMMDD',
  'MMMMDDMMLLMMHHMM',
  'LLMMDDMMMMMMHHMM',
  'LMMMMMHHMMLLMMMM',
  'MMMMMMHHMMLLMMDD',
  'DDMMLLMMMMMMMHHM',
  'DMMMLLMMHHMMMHHM',
  'MMHHMMMMHHMMDDMM',
  'MMHHMMDDMMMMMLLM',
  'MMMMMDDDMMHHMLLM',
  'LLMMHHMMMMHHMMMM',
  'MMLMHHMMLLMMMMDD',
];
const GRASS_TOP_PALETTE: Record<string, string> = {
  D: '#508B31',
  M: '#63A33F',
  L: '#75B84B',
  H: '#86C958',
};

const DIRT_MATRIX = [
  'MMDMMMBBMLLMMMDM',
  'MMMMBBMMMLLMMMBM',
  'BMMMMMMMPMMBMMMM',
  'MBMLLMMMMMMMBMMM',
  'MMMLLMMBBMMMMMMM',
  'MMMMMMMBBMMLLMMM',
  'MMBMMMMMMMLLMBMM',
  'MMBMMMLLMMMMMBMM',
  'MMMMMMLLMBBMMMMM',
  'PBBBBMMMMBBMMLLM',
  'MMMMMMLLMMMMMLLM',
  'MMLLMMLLMBMMMMMM',
  'MMLLMMMMMBMMBMMM',
  'MMMMMBBMMMMMBMPM',
  'MBMMMBBMMLLMMMMM',
  'MMMMMMMBMLLMMBBM',
];
const DIRT_PALETTE: Record<string, string> = {
  B: '#593D29',
  D: '#6E4B33',
  M: '#866043',
  L: '#996F4E',
  P: '#938A7F',
};

const STONE_MATRIX = [
  'BMMHMMMLLMMBMMMH',
  'MBMMMMLLMMMMBMMM',
  'MMMHHMMMMBMMMMMM',
  'BMMMMMMBMMHHMMBL',
  'MMLLMBMMMMMMMBMM',
  'MLLMMMMHHMMMMMMM',
  'MMMMBMMMMMMLLMMM',
  'MMHHMMBMMMLLMMMB',
  'BMMMMMMMHHMMMMMM',
  'MMMMLLMMMMMBMMHH',
  'MBMLLMMMMBMMMMMM',
  'MMMMMMHHMMMMMLLM',
  'MMBMMMMMMBMMLLMM',
  'BMMMMHHMMMMMMMMB',
  'MMLLMMMMMMBMMHHM',
  'MLLMMMBMMMMMMMBM',
];
const STONE_PALETTE: Record<string, string> = {
  H: '#929292',
  L: '#888888',
  M: '#7D7D7D',
  B: '#6B6B6B',
};

const SAND_MATRIX = [
  'LLMMHHMMMMLLMMHH',
  'LMMMMHHMMLLMMMMH',
  'MMMLLMMMMMMHHMMM',
  'BBMMMMHHMMMHHMLL',
  'BMMMLLHHMMMMMLLM',
  'MMMMLLMMMMBBMMMM',
  'HHMMMMMMLLBBMMLL',
  'HHMMBBMMLLMMMMLL',
  'MMMMBBMMMMHHMMMM',
  'LLMMMMHHMMHHMMBB',
  'LLMMLLHHMMMMMMBB',
  'MMMMLLMMBBMMMMMM',
  'HHMMMMMMBBMMLLMM',
  'HHMMLLMMMMMMLLHH',
  'MMMMLLMMHHMMMMHH',
  'BBMMMMMMMMLLMMMM',
];
const SAND_PALETTE: Record<string, string> = {
  B: '#CBB77F',
  M: '#DECFA0',
  L: '#E6D9AD',
  H: '#EFE5BE',
};

export function buildAtlasCanvas(): HTMLCanvasElement {
  const size = ATLAS_TILES_PER_ROW * TILE_PX;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // 1. Grass Top
  drawTileGrid(ctx, TileIndex.GRASS_TOP, GRASS_TOP_MATRIX, GRASS_TOP_PALETTE);

  // 2. Dirt
  drawTileGrid(ctx, TileIndex.DIRT, DIRT_MATRIX, DIRT_PALETTE);

  // 3. Grass Side — authentic Minecraft grass overhang over dirt matrix
  drawTileGrid(ctx, TileIndex.GRASS_SIDE, DIRT_MATRIX, DIRT_PALETTE);
  drawTileGrid(
    ctx,
    TileIndex.GRASS_SIDE,
    [
      'HHMMLLMMLLMMHHMM',
      'MMLLMMHHMMMMMMLL',
      'DMHHMMLLDDMMLLMD',
      'B.MMB.D.B.MMB.D.',
      '..B...B...B...B.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      ...GRASS_TOP_PALETTE,
      B: '#3F6E25',
    }
  );

  // 4. Stone
  drawTileGrid(ctx, TileIndex.STONE, STONE_MATRIX, STONE_PALETTE);

  // 5. Cobblestone
  drawTileGrid(
    ctx,
    TileIndex.COBBLESTONE,
    [
      'DDDDDDDDDDDDDDDD',
      'DHLLLMDHLLLLLMDD',
      'DLMMBMDLMMLMMBDD',
      'DMBBBMDMBBBBBMDD',
      'DDDDDDDDDDDDDDDD',
      'MLLMDHLLLLMDHLLD',
      'LMBMDLMMMMLBDLMB',
      'MBBMDMBBBBMBDMBB',
      'DDDDDDDDDDDDDDDD',
      'DHLLLLMDHLLLLMMD',
      'DLMMMLBBDLMMMBMD',
      'DMBBBBMBDMBBBBBD',
      'DDDDDDDDDDDDDDDD',
      'LLMDHLLLLMDHLLMD',
      'MBMDLMMLMBDLMMBD',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#4E4E4E',
      B: '#666666',
      M: '#7B7B7B',
      L: '#919191',
      H: '#A6A6A6',
    }
  );

  // 6. Coal Ore
  drawTileGrid(
    ctx,
    TileIndex.COAL_ORE,
    [
      'BMMHMMMLLMMBMMMH',
      'MBMMMMLLMMMMBMMM',
      'MMOCCCMMMBMMMMMM',
      'BMOCCOCBMMHHMMBL',
      'MMOOOCMMMMMMMBMM',
      'MLLMMMMHHMMCCMMM',
      'MMMMBMMMMMCCCCMM',
      'MMHHMMBMMMCOCCMB',
      'BMMMMMMMHHMCCMMM',
      'MMMMLLMMMMMBMMHH',
      'MBMCCCMMMBMMMMMM',
      'MMCOCCCHMMMMMLLM',
      'MMBCCOMMMBMMLLMM',
      'BMMMMHHMMMMMMMMB',
      'MMLLMMMMMMBMMHHM',
      'MLLMMMBMMMMMMMBM',
    ],
    {
      ...STONE_PALETTE,
      C: '#19191C',
      O: '#34353B',
    }
  );

  // 7. Iron Ore
  drawTileGrid(
    ctx,
    TileIndex.IRON_ORE,
    [
      'BMMHMMMLLMMBMMMH',
      'MBMMMMLLMMMMBMMM',
      'MMIIIIMMMBMMMMMM',
      'BMIJIIIBMMHHMMBL',
      'MMDKIIMMMMMMMBMM',
      'MLLMMMMHHMMIIIMM',
      'MMMMBMMMMMIIJJMM',
      'MMHHMMBMMMDIKKMB',
      'BMMMMMMMHHMDIIMM',
      'MMMMLLMMMMMBMMHH',
      'MBMIIIMMMBMMMMMM',
      'MMIJJIIHMMMMMLLM',
      'MMBDIKIMMBMMLLMM',
      'BMMMMHHMMMMMMMMB',
      'MMLLMMMMMMBMMHHM',
      'MLLMMMBMMMMMMMBM',
    ],
    {
      ...STONE_PALETTE,
      I: '#C89B7C',
      J: '#E6BEA3',
      K: '#A6785A',
      D: '#705442',
    }
  );

  // 8. Diamond Ore
  drawTileGrid(
    ctx,
    TileIndex.DIAMOND_ORE,
    [
      'BMMHMMMLLMMBMMMH',
      'MBMMMMLLMMMMBMMM',
      'MMQQCBBBBMMBMMMM',
      'BMQHQQCBMMHHMMBL',
      'MMBCCBMMMMMMMBMM',
      'MLLMMMMHHMMQQCMM',
      'MMMMBMMMMMQHHQMM',
      'MMHHMMBMMMCQQCMB',
      'BMMMMMMMHHMBCMMM',
      'MMMMLLMMMMMBMMHH',
      'MBMQQCMMMBMMMMMM',
      'MMQHHQCHMMMMMLLM',
      'MMBCQQMMMBMMLLMM',
      'BMMMMHHMMMMMMMMB',
      'MMLLMMMMMMBMMHHM',
      'MLLMMMBMMMMMMMBM',
    ],
    {
      ...STONE_PALETTE,
      H: '#BFFDF7',
      Q: '#4EE5D6',
      C: '#259F94',
    }
  );

  // 9. Diamond Block
  drawTileGrid(
    ctx,
    TileIndex.DIAMOND_BLOCK,
    [
      'DDDDDDDDDDDDDDDD',
      'DHHHHHHHHHHHHHBD',
      'DHLLLLLLLLLLLLBD',
      'DHLHHHHHHHHHMLBD',
      'DHLHMMMMMMMMLBBD',
      'DHLHMHHHHMMMLBBD',
      'DHLHMHQQHMMMLBBD',
      'DHLHMQQQQMMMLBBD',
      'DHLHMQQQQMMMLBBD',
      'DHLHMMMMMMMMLBBD',
      'DHLHMMMMMMMMLBBD',
      'DHLMMMMMMMMMLBBD',
      'DHLLLLLLLLLLLBBD',
      'DHBBBBBBBBBBBBBD',
      'DBBBBBBBBBBBBBBD',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#1F9B90',
      B: '#2BBFB1',
      M: '#45DFD1',
      Q: '#5FF2E4',
      L: '#88FAF0',
      H: '#C7FFFA',
    }
  );

  // 10. Oak Log Side — vertical grooved Minecraft oak bark
  drawTileGrid(
    ctx,
    TileIndex.OAK_LOG_SIDE,
    [
      'DMMLBDMMLBDMMLBD',
      'DMMMBDMMMBDMMMBD',
      'BMMMBBMMMBBMMMBB',
      'DMLLBDMMLBDMMLBD',
      'DMMLBDMMMBDMMMBD',
      'BMMMBDMMMBBMMMBD',
      'DMMMBBMMLBDMMLBD',
      'DMLLBDMMLBDMMMBD',
      'DMMMBDMMMBBMMMBB',
      'BMMMBBMMLBDMMLBD',
      'DMMLBDMMLBDMMMBD',
      'DMMMBDMMMBDMMMBD',
      'BMMMBBMMMBBMMMBB',
      'DMLLBDMMLBDMMLBD',
      'DMMMBDMMLBDMMMBD',
      'BMMMBBMMMBBMMMBD',
    ],
    {
      B: '#44301B',
      D: '#543C23',
      M: '#6B4E2D',
      L: '#826139',
    }
  );

  // 11. Oak Log Top
  drawTileGrid(
    ctx,
    TileIndex.OAK_LOG_TOP,
    [
      'BBBBBBBBBBBBBBBB',
      'BDDDDDDDDDDDDDDB',
      'BDLLLLLLLLLLLLDB',
      'BDLMMMMMMMMMMLDB',
      'BDLMDDDDDDDDMLDB',
      'BDLMDLLLLLLDMLDB',
      'BDLMDLMMMMLDMLDB',
      'BDLMDLMDDMLDMLDB',
      'BDLMDLMDDMLDMLDB',
      'BDLMDLMMMMLDMLDB',
      'BDLMDLLLLLLDMLDB',
      'BDLMDDDDDDDDMLDB',
      'BDLMMMMMMMMMMLDB',
      'BDLLLLLLLLLLLLDB',
      'BDDDDDDDDDDDDDDB',
      'BBBBBBBBBBBBBBBB',
    ],
    {
      B: '#4E3921',
      D: '#8D693E',
      M: '#AD824F',
      L: '#C59A62',
    }
  );

  // 12. Birch Log Side
  drawTileGrid(
    ctx,
    TileIndex.BIRCH_LOG_SIDE,
    [
      'WWWLWWWWWLWWWWWW',
      'WWKKKKWWLLWWWKKW',
      'WWWWWWWLWWWWWWWK',
      'KWWWWWWWWWWKKKKW',
      'KKKWWWLWWWWWWWWW',
      'WWWWWWWWLWWWWLWW',
      'WWLLWWWWWWKKKWWW',
      'WWWWKKKKWWWWWWWW',
      'LWWWWWWWWWWWLWWW',
      'WWWWLWWWWKKKKKWW',
      'KKKKWWWWWWWWWWWW',
      'WWWWWWLWWWLWWKKK',
      'WWLWWWWWWWWWWWWW',
      'WWWWKKKWWWWLLWWW',
      'KWWWWWWWLWWWWWWL',
      'WWWLWWWWWWWWWWKK',
    ],
    {
      W: '#E5E2D9',
      L: '#CBC6BB',
      K: '#32312E',
    }
  );

  // 13. Birch Log Top
  drawTileGrid(
    ctx,
    TileIndex.BIRCH_LOG_TOP,
    [
      'BBBBBBBBBBBBBBBB',
      'BWWWWWWWWWWWWWWB',
      'BWLLLLLLLLLLLLWB',
      'BWLMMMMMMMMMMLWB',
      'BWLMBBBBBBBBMLWB',
      'BWLMLLLLLLLBMLWB',
      'BWLMLMMMMLMBMLWB',
      'BWLMLMBBMLMBMLWB',
      'BWLMLMBBMLMBMLWB',
      'BWLMLMMMMLMBMLWB',
      'BWLMBBBBBBBBMLWB',
      'BWLMMMMMMMMMMLWB',
      'BWLLLLLLLLLLLLWB',
      'BWWWWWWWWWWWWWWB',
      'BBBBBBBBBBBBBBBB',
      'BBBBBBBBBBBBBBBB',
    ],
    {
      B: '#43423D',
      W: '#DCD8CE',
      L: '#CCB589',
      M: '#B59B6C',
    }
  );

  // 14. Oak Leaves — authentic high-contrast Minecraft leaf clusters
  const leafMatrix = [
    'LMMDLMMDLMMDLLMD',
    'HHMDMMMDHMMDMMMD',
    'DLLMDMMDLMDDLLMD',
    'MMDLHHMDMMMDHMMD',
    'DMMDLMMDLMMDLMMD',
    'LMMDLLMDHHMDMMMD',
    'HHMDMMMDMMDLMMDL',
    'DLLMDHHMDMMDLMMD',
    'MMDLMMDLHHMDMMMD',
    'DMMDLMMDMMDLMMDL',
    'LMMDLLMDMMMDHHMD',
    'HHMDMMMDLLMDMMDL',
    'DLLMDHHMDMMDLMMD',
    'MMDLMDDMLMMDLMMD',
    'DMMDLMMDHHMDMMMD',
    'LMMDLLMDMMDLMMDL',
  ];
  drawTileGrid(ctx, TileIndex.OAK_LEAVES, leafMatrix, {
    D: '#254C1A',
    M: '#3B752A',
    L: '#509739',
    H: '#67B248',
  });

  // 15. Birch Leaves
  drawTileGrid(ctx, TileIndex.BIRCH_LEAVES, leafMatrix, {
    D: '#3B6428',
    M: '#558B3B',
    L: '#6DA74D',
    H: '#86C062',
  });

  // 16. Oak Planks — iconic 4-row staggered Minecraft wooden planks
  drawTileGrid(
    ctx,
    TileIndex.OAK_PLANKS,
    [
      'DDDDDDDDDDDDDDDD',
      'HLLLLLLDHHHHHHHH',
      'MMMMMMMDMMMMMMMM',
      'SSSSSSSDSSSSSSSS',
      'DDDDDDDDDDDDDDDD',
      'HHHHHHHHHHHHHHLD',
      'MMMMMMMMMMMMMMMD',
      'SSSSSSSSSSSSSSSD',
      'DDDDDDDDDDDDDDDD',
      'HLLDHHHHHHHHHHLL',
      'MMMDMMMMMMMMMMMM',
      'SSSDSSSSSSSSSSSS',
      'DDDDDDDDDDDDDDDD',
      'HHHHHHHHHHLLLDHH',
      'MMMMMMMMMMMMMDMM',
      'SSSSSSSSSSSSSDSS',
    ],
    {
      D: '#6E4B26',
      S: '#986B38',
      M: '#AD7D44',
      L: '#BE8D50',
      H: '#C9985A',
    }
  );

  // 17. Sand
  drawTileGrid(ctx, TileIndex.SAND, SAND_MATRIX, SAND_PALETTE);

  // 18. Water — crisp Minecraft water surface ripples
  drawTileGrid(
    ctx,
    TileIndex.WATER,
    [
      'MMMMMMMMMMMMMMMM',
      'MMLLMMMMMMMMMMMM',
      'MMMMMMLLMMMMMMMM',
      'MMMMMMMMMMMMLLMM',
      'MMMMSSMMMMMMMMMM',
      'MMMMMMMMMMLLMMMM',
      'MMLLMMMMMMMMMMMM',
      'MMMMMMMMMMMMSSMM',
      'MMMMMMLLMMMMMMMM',
      'MMMMMMMMMMMMMMMM',
      'MMMMLLMMMMMMLLMM',
      'MMMMMMMMSSMMMMMM',
      'MMLLMMMMMMMMMMMM',
      'MMMMMMMMMMLLMMMM',
      'MMMMSSMMMMMMMMMM',
      'MMMMMMMMMMMMMMLL',
    ],
    {
      M: 'rgba(54, 126, 202, 0.80)',
      L: 'rgba(118, 190, 246, 0.84)',
      S: 'rgba(40, 102, 174, 0.82)',
    }
  );

  // 19. Glass
  drawTileGrid(
    ctx,
    TileIndex.GLASS,
    [
      'BBBBBBBBBBBBBBBB',
      'BLLLLLLLLLLLLLLB',
      'BLHH..........LB',
      'BLH.H.........LB',
      'BL...H........LB',
      'BL............LB',
      'BL............LB',
      'BL............LB',
      'BL............LB',
      'BL............LB',
      'BL............LB',
      'BL........H...LB',
      'BL.........H.HLB',
      'BL..........HHLB',
      'BLLLLLLLLLLLLLLB',
      'BBBBBBBBBBBBBBBB',
    ],
    {
      B: '#89C8D9',
      L: '#C5EDF7',
      H: '#FFFFFF',
    }
  );

  // 20. Crafting Table Top
  drawTileGrid(
    ctx,
    TileIndex.CRAFTING_TOP,
    [
      'BBBBBBBBBBBBBBBB',
      'BOOOOOOOOOOOOOOB',
      'BODDMMDDDDMMBDDB',
      'BODDDDDDDDDDDDDB',
      'BOMMDMMMMMDMMMMB',
      'BODDMDMMMMDMMMMB',
      'BODDDDDDDDDDDDDB',
      'BOMMDMMMMMDMMMMB',
      'BODDMDMMMMDMMMMB',
      'BODDDDDDDDDDDDDB',
      'BOMMDMMMMMDMMMMB',
      'BODDMDMMMMDMMMMB',
      'BODDDDDDDDDDDDDB',
      'BOMMDMMMMMDMMMMB',
      'BOOOOOOOOOOOOOOB',
      'BBBBBBBBBBBBBBBB',
    ],
    {
      B: '#5B391D',
      O: '#895B32',
      D: '#452A14',
      M: '#BD8B50',
    }
  );

  // 21. Crafting Table Side
  drawTileGrid(
    ctx,
    TileIndex.CRAFTING_SIDE,
    [
      'BBBBBBBBBBBBBBBB',
      'BOOOOOOOOOOOOOOB',
      'BDDDDDDDDDDDDDDB',
      'BMMMMMMBBMMMMMMB',
      'BMMSSMMBBMMHHMMB',
      'BMSSSMMBBMMHHMMB',
      'BMSSSMMBBMMTTMMB',
      'BMSSMMMBBMMTTMMB',
      'BDDDDDDBBDDDDDDB',
      'BMMMMMMBBMMMMMMB',
      'BMMMMMMBBMMMMMMB',
      'BDDDDDDBBDDDDDDB',
      'BMMMMMMBBMMMMMMB',
      'BMMMMMMBBMMMMMMB',
      'BOOOOOOOOOOOOOOB',
      'BBBBBBBBBBBBBBBB',
    ],
    {
      B: '#5B391D',
      O: '#895B32',
      D: '#775029',
      M: '#BD8B50',
      S: '#A3ACB6',
      H: '#44484F',
      T: '#7D5128',
    }
  );

  // 22. Torch Head & Shaft
  drawTilePixels(ctx, TileIndex.TORCH_HEAD, (x, y) => {
    if (x >= 6 && x <= 9 && y >= 6 && y <= 9) return '#FFF6B8';
    if (x >= 4 && x <= 11 && y >= 4 && y <= 11) return '#FFA62B';
    return '#D9641B';
  });
  drawTileGrid(
    ctx,
    TileIndex.TORCH_SHAFT,
    [
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'OOOOOOOOOOOOOOOO',
      'OOOOOOOOOOOOOOOO',
      'CCCCCCCCCCCCCCCC',
      'DDDDDDDDDDDDDDDD',
      'MMMMLLLLMMMMLLLL',
      'MMMMDDDDMMMMDDDD',
      'LLLLMMMMLLLLMMMM',
      'MMMMLLLLMMMMLLLL',
      'DDDDMMMMDDDDMMMM',
      'MMMMLLLLMMMMLLLL',
      'MMMMDDDDMMMMDDDD',
      'LLLLMMMMLLLLMMMM',
      'DDDDMMMMDDDDMMMM',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      Y: '#FFF6BA',
      O: '#FFAB30',
      C: '#2B241E',
      D: '#6E4924',
      M: '#996634',
      L: '#B37C42',
    }
  );

  // 23. Cherry Log Side & Top
  drawTileGrid(
    ctx,
    TileIndex.CHERRY_LOG_SIDE,
    [
      'MMMDMMMDMMMDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMMDLLLLLMMDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMMDMMMDMMLLLLLD',
      'MMMDMMMDMMMDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMLLLLLDMMMDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMMDMMLLLLLDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMMDMMMDMMMDMMMD',
      'MMMDMMMDMMMDMMMD',
    ],
    {
      D: '#351B23',
      M: '#4E2A35',
      L: '#8B5665',
    }
  );
  drawTileGrid(
    ctx,
    TileIndex.CHERRY_LOG_TOP,
    [
      'BBBBBBBBBBBBBBBB',
      'BDDDDDDDDDDDDDDB',
      'BDLLLLLLLLLLLLDB',
      'BDLMMMMMMMMMMLDB',
      'BDLMDDDDDDDDMLDB',
      'BDLMDLLLLLLDMLDB',
      'BDLMDLMMMMLDMLDB',
      'BDLMDLMDDMLDMLDB',
      'BDLMDLMDDMLDMLDB',
      'BDLMDLMMMMLDMLDB',
      'BDLMDLLLLLLDMLDB',
      'BDLMDDDDDDDDMLDB',
      'BDLMMMMMMMMMMLDB',
      'BDLLLLLLLLLLLLDB',
      'BDDDDDDDDDDDDDDB',
      'BBBBBBBBBBBBBBBB',
    ],
    {
      B: '#3A1D26',
      D: '#8D5865',
      M: '#C98F95',
      L: '#E4B5B6',
    }
  );

  // 24. Cherry Blossom Leaves
  drawTileGrid(ctx, TileIndex.CHERRY_LEAVES, leafMatrix, {
    D: '#C55889',
    M: '#E47CA9',
    L: '#F7AACB',
    H: '#FFD4E7',
  });

  // 25. White Wool
  drawTileGrid(
    ctx,
    TileIndex.WHITE_WOOL,
    [
      'LLLLHHHHLLLLHHHH',
      'LMMMLHHHLMMMLHHH',
      'LLLLHHHHLLLLHHHH',
      'HHHHDDDDHHHHLLLL',
      'HHHHLLLLHHHHLLLL',
      'LHHHLMMMLHHHLMMM',
      'HHHHLLLLHHHHLLLL',
      'DDDDHHHHLLLLDDDD',
      'LLLLHHHHLLLLHHHH',
      'LMMMLHHHLMMMLHHH',
      'LLLLHHHHLLLLHHHH',
      'HHHHLLLLDDDDHHHH',
      'HHHHLLLLHHHHLLLL',
      'LHHHLMMMLHHHLMMM',
      'HHHHLLLLHHHHLLLL',
      'LLLLDDDDHHHHLLLL',
    ],
    {
      D: '#D2CFC6',
      M: '#E6E4DC',
      L: '#F2F1EC',
      H: '#FFFFFF',
    }
  );

  // 26. Bed Foot & Head tiles (crisp Minecraft red wool + stitched hem + white pillow + oak wood legs)
  const redBlanketGrid = [
    'DDDDDDDDDDDDDDDD',
    'DLLLLLLLLLLLLLLD',
    'DLMHHMMMMMMMMMLD',
    'DLMMMHHMMMMMMMLD',
    'DLMMMMMMMMHHMMLD',
    'DLMMMMSSMMMMMMLD',
    'DLMHHMMMMMMSSMLD',
    'DLMMMMMMMMMMMMLD',
    'DLMMMHHMMSSMMMLD',
    'DLMMMMMMMMMMMMLD',
    'DLMSSMMMMMMHHMLD',
    'DLMMMMMMMMMMMMLD',
    'DLMMMMHHMMMMMMLD',
    'DLMMMMMMMMSSmmlD'.replace('mml', 'MML'),
    'DLMMMMMMMMMMMMLD',
    'DLMMMMMMMMMMMMLD',
  ];
  drawTileGrid(ctx, TileIndex.BED_TOP, redBlanketGrid, {
    D: '#8E2521',
    L: '#B5332E',
    M: '#C93E38',
    S: '#B02E29',
    H: '#DF554F',
  });

  drawTileGrid(
    ctx,
    TileIndex.BED_SIDE,
    [
      'LLLLLLLLLLLLLLLL',
      'MMMMMMMMMMMMMMMM',
      'MMHHMMMMMMMMHHMM',
      'MMMMMMMMMMMMMMMM',
      'MMMMSSMMMMSSMMMM',
      'DDDDDDDDDDDDDDDD',
      'BBBBBBBBBBBBBBBB',
      'WOOOOOOOOOOOOOOW',
      'WOOOOOOOOOOOOOOW',
      'WDDDDDDDDDDDDDDW',
      'BBBBBBBBBBBBBBBB',
      'BBB..........BBB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BBB..........BBB',
    ],
    {
      L: '#DF554F',
      M: '#C93E38',
      H: '#EA6B65',
      S: '#B02E29',
      D: '#8E2521',
      B: '#6A4420',
      W: '#8D5E2F',
      O: '#B5844A',
    }
  );

  drawTileGrid(
    ctx,
    TileIndex.BED_END,
    [
      'LLLLLLLLLLLLLLLL',
      'MMMMMMMMMMMMMMMM',
      'MMMMSSMMMMSSMMMM',
      'MMMMMMMMMMMMMMMM',
      'DDDDDDDDDDDDDDDD',
      'BBBBBBBBBBBBBBBB',
      'WOOOOOOOOOOOOOOW',
      'WOOOOOOOOOOOOOOW',
      'WDDDDDDDDDDDDDDW',
      'BBBBBBBBBBBBBBBB',
      'BBB..........BBB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BBB..........BBB',
    ],
    {
      L: '#DF554F',
      M: '#C93E38',
      S: '#B02E29',
      D: '#8E2521',
      B: '#6A4420',
      W: '#8D5E2F',
      O: '#B5844A',
    }
  );

  drawTileGrid(
    ctx,
    TileIndex.BED_HEAD_TOP,
    [
      'DMMMMMMMMMMMMMMD',
      'DMHHMMMMMMSSMMMD',
      'DMMMMMMHHMMMMMMD',
      'DDDDDDDDDDDDDDDD',
      'WWWWWWWWWWWWWWWW',
      'SSSSSSSSSSSSSSSS',
      'SPPPPPPPPPPPPPPS',
      'SPWWWWWWWWWWWWPS',
      'SPWHHHHHHHHHHWPS',
      'SPWHHHHHHHHHHWPS',
      'SPWHHHHHHHHHHWPS',
      'SPWWWWWWWWWWWWPS',
      'SPWWWWWWWWWWWWPS',
      'SPPPPPPPPPPPPPPS',
      'SSSSSSSSSSSSSSSS',
      'BBBBBBBBBBBBBBBB',
    ],
    {
      D: '#8E2521',
      M: '#C93E38',
      S: '#CECBC2',
      H: '#FFFFFF',
      W: '#F4F3EE',
      P: '#E4E2DA',
      B: '#6E4823',
    }
  );

  drawTileGrid(
    ctx,
    TileIndex.BED_HEAD_SIDE,
    [
      'HHHHHHHHHHHHHHHH',
      'WWWWWWWWWWWWWWWW',
      'WWWWPPPPWWWWPPPP',
      'WWWWWWWWWWWWWWWW',
      'SSSSSSSSSSSSSSSS',
      'BBBBBBBBBBBBBBBB',
      'WOOOOOOOOOOOOOOW',
      'WOOOOOOOOOOOOOOW',
      'WDDDDDDDDDDDDDDW',
      'BBBBBBBBBBBBBBBB',
      'BBB..........BBB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BBB..........BBB',
    ],
    {
      H: '#FFFFFF',
      W: '#F4F3EE',
      P: '#E4E2DA',
      S: '#CECBC2',
      B: '#6A4420',
      O: '#B5844A',
      D: '#8D5E2F',
    }
  );

  drawTileGrid(
    ctx,
    TileIndex.BED_HEAD_END,
    [
      'SSSSSSSSSSSSSSSS',
      'WWWWWWWWWWWWWWWW',
      'SSSSSSSSSSSSSSSS',
      'BBBBBBBBBBBBBBBB',
      'WOOOOOOOOOOOOOOW',
      'WOOOOOOOOOOOOOOW',
      'WDDDDDDDDDDDDDDW',
      'BBBBBBBBBBBBBBBB',
      'BBB..........BBB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BWB..........BWB',
      'BBB..........BBB',
    ],
    {
      W: '#F4F3EE',
      S: '#CECBC2',
      B: '#6A4420',
      O: '#B5844A',
      D: '#8D5E2F',
    }
  );

  // 27. Chest Top, Front, Side (authentic crisp Minecraft oak & iron-latch chest)
  drawTileGrid(
    ctx,
    TileIndex.CHEST_TOP,
    [
      'DDDDDDDDDDDDDDDD',
      'DBBBBBBBBBBBBBBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBSSSSSSSSSSSSBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBSSSSSSSSSSSSBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBSSSSSSSSSSSSBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBSSSSSSSSSSSSBD',
      'DBBBBBBBBBBBBBBD',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#3B2510',
      B: '#734A21',
      S: '#996A33',
      M: '#B58042',
      L: '#C9924F',
    }
  );

  drawTileGrid(
    ctx,
    TileIndex.CHEST_FRONT,
    [
      'DDDDDDDDDDDDDDDD',
      'DBBBBBBBBBBBBBBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMHHMMMMMBD',
      'DBMMMMMHLMMMMMBD',
      'DKLLLLLHSDDDDDKD',
      'DBMMMMMHSMMMMMBD',
      'DBMMMMMSSLMMMMBD',
      'DBSSSSSDDSSSSSBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBSSSSSSSSSSSSBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBBBBBBBBBBBBBBD',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#3B2510',
      K: '#24160A',
      B: '#734A21',
      S: '#996A33',
      M: '#B58042',
      L: '#C9924F',
      H: '#EDF1F6',
    }
  );

  drawTileGrid(
    ctx,
    TileIndex.CHEST_SIDE,
    [
      'DDDDDDDDDDDDDDDD',
      'DBBBBBBBBBBBBBBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBSSSSSSSSSSSSBD',
      'DKDDDDDDDDDDDDKD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBSSSSSSSSSSSSBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBSSSSSSSSSSSSBD',
      'DBLLLLLLLLLLLLBD',
      'DBMMMMMMMMMMMMBD',
      'DBBBBBBBBBBBBBBD',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#3B2510',
      K: '#24160A',
      B: '#734A21',
      S: '#996A33',
      M: '#B58042',
      L: '#C9924F',
    }
  );

  // 37. Swamp Mud
  drawTileGrid(
    ctx,
    TileIndex.MUD,
    [
      'MMDDDDMMSSDDDDMM',
      'DMDDLLDMSSDDDDDM',
      'DDDDDDDDDDLLDDDD',
      'DDSSDDDDDDDDDDSS',
      'DDDDMMDDDDSSDDDD',
      'SSDDDDDDDDMMDDDD',
      'DDDDLLDDDDDDDDMM',
      'DDDDDDDDSSDDDDDD',
      'MMDDDDDDDDDDLLDD',
      'DDDDSSMMDDDDDDDD',
      'DDDDDDDDDDDDSSDD',
      'DDLLDDDDMMDDDDDD',
      'DDDDDDDDDDDDDDMM',
      'SSDDDDSSDDDDDDDD',
      'DDDDMMDDDDLLDDDD',
      'DDDDDDDDDDDDSSDD',
    ],
    {
      D: '#3B302C',
      M: '#4B3E39',
      S: '#5A4A43',
      L: '#2D2421',
    }
  );

  // 38. Mycelium Top & Side
  drawTileGrid(
    ctx,
    TileIndex.MYCELIUM_TOP,
    [
      'MMLLMMSSMMLLMMSS',
      'MSSMMLLMMSSMMMML',
      'LMSSMMMMDDMMLLMM',
      'MMLLMMSSMMSSMMMM',
      'SSMMMMLLMMMMDDMM',
      'MMDDRRMMSSMMLLMM',
      'LMSSMMLLMMMMSSMM',
      'MMLLMMMMSSMMLLMM',
      'SSMMLLMMSSMMMMDD',
      'MMMMSSMMLLMMSSMM',
      'LLMMDDRRMMMMLLMM',
      'MMSSMMLLMMSSMMMM',
      'SSMMMMSSMMLLMMSS',
      'MMLLMMMMDDRRMMMM',
      'LMSSMMLLMMSSMMLL',
      'MMSSMMMMLLMMSSMM',
    ],
    {
      M: '#6F6271',
      L: '#867888',
      S: '#5D5160',
      D: '#4D414F',
      R: '#998B9A',
    }
  );
  drawTileGrid(
    ctx,
    TileIndex.MYCELIUM_SIDE,
    [
      'MMLLMMSSMMLLMMSS',
      'MSSMMLLMMSSMMMML',
      'LMSSMDSSMDMMLLMM',
      'DDLLDDLLDDDDDDSS',
      'DDDDDDDDDDDDDDDD',
      'DDRDDDDDDDDRDDDD',
      'DDDDDDDDDDDDDDDD',
      'DDDDDRDDDDDDDDDD',
      'DDDDDDDDDDRDDDDD',
      'DRDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDRDD',
      'DDDDDRDDDDDDDDDD',
      'DDDDDDDDDDDRDDDD',
      'DDDRDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD',
      'DDDDDRDDDDDRDDDD',
    ],
    {
      M: '#6F6271',
      L: '#867888',
      S: '#5D5160',
      D: '#865A38',
      R: '#6B462B',
    }
  );

  // 39. Giant Red Mushroom Cap (with cream spots)
  drawTileGrid(
    ctx,
    TileIndex.RED_MUSHROOM_BLOCK,
    [
      'RRRRRRRRRRRRRRRR',
      'RRWWRRRRRRRWWRRR',
      'RWWWRRRRRRWWWRRR',
      'RRWWRRRRRRRWWRRR',
      'RRRRRRRRRRRRRRRR',
      'RRRRRRRWWWRRRRRR',
      'RRRRRRWWWWWRRRRR',
      'RRRRRRRWWWRRRRRR',
      'RRRRRRRRRRRRRRRR',
      'RWWRRRRRRRRRWWWR',
      'WWWWRRRRRRRWWWWR',
      'RWWRRRRRRRRRWWWR',
      'RRRRRRRRRRRRRRRR',
      'RRRRRWWWRRRRRRRR',
      'RRRRRWWWRRRRRRRR',
      'RRRRRRRRRRRRRRRR',
    ],
    {
      R: '#C52926',
      W: '#EFECE3',
    }
  );

  // 40. Giant Brown Mushroom Cap
  drawTileGrid(
    ctx,
    TileIndex.BROWN_MUSHROOM_BLOCK,
    [
      'MMLLLLMMMMLLLLMM',
      'MLMMMMLLLLMMMMLM',
      'MMMMMMMMSSMMMMMM',
      'MMMMSSMMMMMMLLMM',
      'LLMMMMMMLLMMMMMM',
      'MMSSMMMMMMMMSSMM',
      'MMMMMMLLMMMMMMMM',
      'MMLLMMMMMMSSMMMM',
      'MMMMMMMMMMMMLLMM',
      'SSMMMMSSMMMMMMMM',
      'MMMMLLMMMMMMLLMM',
      'MMSSMMMMSSMMMMMM',
      'LLLLMMMMMMLLLLMM',
      'MMMMMMMMSSMMMMMM',
      'MMLLMMMMMMMMLLMM',
      'MMMMSSMMLLMMMMMM',
    ],
    {
      M: '#95704C',
      L: '#A9825A',
      S: '#7C5A3B',
    }
  );

  // 41. Mushroom Stem
  drawTileGrid(
    ctx,
    TileIndex.MUSHROOM_STEM,
    [
      'LLMMLLMMLLMMLLMM',
      'LMSSMLMMLMSSMLMM',
      'LLMMLLMMLLMMLLMM',
      'MMLLMMSSMMLLMMSS',
      'LLMMLLMMLLMMLLMM',
      'LMSSMLMMLMSSMLMM',
      'LLMMLLMMLLMMLLMM',
      'MMLLMMSSMMLLMMSS',
      'LLMMLLMMLLMMLLMM',
      'LMSSMLMMLMSSMLMM',
      'LLMMLLMMLLMMLLMM',
      'MMLLMMSSMMLLMMSS',
      'LLMMLLMMLLMMLLMM',
      'LMSSMLMMLMSSMLMM',
      'LLMMLLMMLLMMLLMM',
      'MMLLMMSSMMLLMMSS',
    ],
    {
      L: '#E1DCD0',
      M: '#D3CCB9',
      S: '#BEB6A2',
    }
  );

  // 42. Lily Pad
  drawTileGrid(
    ctx,
    TileIndex.LILY_PAD,
    [
      '................',
      '.....DDDDDD.....',
      '...DDLLLLLLDD...',
      '..DLLMMMMMMLLD..',
      '.DLMMSSSSSSMMLD.',
      '.DLMMLLLLLLMMLD.',
      'DLMMLLL...MMMLMD',
      'DLMMLL.....MMLMD',
      'DLMMMS....MMMLMD',
      'DLMMMMMMSSMMMLMD',
      '.DLMMMMMMMMMMLD.',
      '.DLMSSSSSSMMMLD.',
      '..DLLMMMMMMLLD..',
      '...DDLLLLLLDD...',
      '.....DDDDDD.....',
      '................',
    ],
    {
      D: '#255D1C',
      M: '#3E842E',
      L: '#56A43E',
      S: '#316F24',
    }
  );

  // 43. Stone Bricks
  drawTileGrid(
    ctx,
    TileIndex.STONE_BRICKS,
    [
      'MMMMMMMMMMMMMMMD',
      'MLHHHHHHHHHHHHMD',
      'MHLMMMMMMMMMMMDD',
      'MHMSSSSMMMMMMSDD',
      'MHMSSSSMMMMMMSDD',
      'MHMSSSSSMMMMMMDD',
      'MHMSSSSSSSSSSMDD',
      'DDDDDDDDDDDDDDDD',
      'HHHHHHMDMLHHHHHH',
      'MMMMMMMDMHLMMMMM',
      'MSSSSMMDMLMMMMMM',
      'MSSSSMMDMLMSSSSM',
      'MSSSSMMDMLMSSSSM',
      'MMSSSMMDMLMSSSSM',
      'DDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#4E5156',
      S: '#6D7177',
      M: '#82868C',
      L: '#969A9F',
      H: '#A5A9AE',
    }
  );

  // 44. Red Bricks
  drawTileGrid(
    ctx,
    TileIndex.BRICKS,
    [
      'RRRRRRDDHHHHHHHH',
      'RMMMMRDDLMMMMMMR',
      'RMMMMRDDLMMMMMMR',
      'DDDDDDDDDDDDDDDD',
      'DDLLLLLLRRDDLLRR',
      'DDMMMMMMRRDDMMRR',
      'DDMMMMSSRRDDMMRR',
      'DDDDDDDDDDDDDDDD',
      'LLLLLLDDHHHHLLRR',
      'MMMMSSDDLMMMMMMR',
      'MMMMMMDDLMMMMMMR',
      'DDDDDDDDDDDDDDDD',
      'DDLLRRDDLLLLLLRR',
      'DDMMRRDDMMSSSSRR',
      'DDMMRRDDMMMMMMRR',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#B9B0A6',
      R: '#7D3B2C',
      S: '#8E4332',
      M: '#A34F3B',
      L: '#B45B45',
      H: '#C06851',
    }
  );

  // 45. Sandstone
  drawTileGrid(
    ctx,
    TileIndex.SANDSTONE,
    [
      'HHHHHHHHHHHHHHHH',
      'HLLLLLLMLMMMMLLH',
      'LMMMMMLMMMMMMMLL',
      'SSSSSSSMSSSMSSSS',
      'MMMMMMMMLLMMMMMM',
      'LMMMMMSSSSMMMMLM',
      'MMMMMLLLLMMMMMMM',
      'DDSSSDDDDSSSDDDD',
      'LMMMMMLMLLLLMLMM',
      'MMSSMMMMMMSSSMMM',
      'MMMMLLMMMMMMMLMM',
      'SSSMMMMMSSSSMMMM',
      'LLLLMMMMMMMLMMMM',
      'MMMMSSSSMMMMSSMM',
      'LMMMMMMMLLMMMMML',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#9D895B',
      S: '#BCA773',
      M: '#D4C08A',
      L: '#DFCFA0',
      H: '#EAE0B8',
    }
  );

  // 46. Cherry Planks
  drawTileGrid(
    ctx,
    TileIndex.CHERRY_PLANKS,
    [
      'HHHHHHHHHHHHHHHD',
      'LMMMMMMMMMLLMMLD',
      'MSSSSMMMMMMSSMMD',
      'DDDDDDDDDDDDDDDD',
      'LLLLLLMHHHLLLLMD',
      'MMMMMMSSSSMMMMMD',
      'MSSMMMMMMMMSMMMD',
      'DDDDDDDDDDDDDDDD',
      'HHHHHLLLLMMMMLMD',
      'MMMMMSSSSMMMMMMD',
      'MMLLMMMMMMMMSSMD',
      'DDDDDDDDDDDDDDDD',
      'LLLLMMHHHHHLLLMD',
      'MMMMMMMMMSSSSMMD',
      'MSSSSMMMMMMMMMMD',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#9B6569',
      S: '#C48B8F',
      M: '#DAA2A6',
      L: '#E7B5B8',
      H: '#F1C7C9',
    }
  );

  // 47. Birch Planks
  drawTileGrid(
    ctx,
    TileIndex.BIRCH_PLANKS,
    [
      'HHHHHHHHHHHHHHHD',
      'LMMMMMMMMMLLMMLD',
      'MSSSSMMMMMMSSMMD',
      'DDDDDDDDDDDDDDDD',
      'LLLLLLMHHHLLLLMD',
      'MMMMMMSSSSMMMMMD',
      'MSSMMMMMMMMSMMMD',
      'DDDDDDDDDDDDDDDD',
      'HHHHHLLLLMMMMLMD',
      'MMMMMSSSSMMMMMMD',
      'MMLLMMMMMMMMSSMD',
      'DDDDDDDDDDDDDDDD',
      'LLLLMMHHHHHLLLMD',
      'MMMMMMMMMSSSSMMD',
      'MSSSSMMMMMMMMMMD',
      'DDDDDDDDDDDDDDDD',
    ],
    {
      D: '#968052',
      S: '#BFA772',
      M: '#D4BD88',
      L: '#E1CD9D',
      H: '#EDE0B7',
    }
  );

  // 48. Glowstone
  drawTileGrid(
    ctx,
    TileIndex.GLOWSTONE,
    [
      'DBBMMLLHHLLMMBBD',
      'BMMLLHHHHHHLLMMB',
      'BMLLHHYYYYHHLLMB',
      'MLHYYYWWWWYYYHLM',
      'MLHYYWWWWWYYYHLM',
      'BLLHYYWWWWYYHLLB',
      'BMMLLHHHHHHLLMMB',
      'DBMMLLBBMMLLMMBD',
      'DBBMMLLHHLLMMBBD',
      'BMMLLHHHHHLLMMBB',
      'MLHHYYYWWYYYHLLM',
      'MLHYYYYWWYYYHLLM',
      'BMLLHYYYYYYHLLMB',
      'BMMLLHHHHHHLLMMB',
      'BMMLLLMMMMLLLMMB',
      'DBBMMMMMMMMMMBBD',
    ],
    {
      D: '#8E6220',
      B: '#B8842B',
      M: '#D9A73E',
      L: '#F0C75E',
      H: '#FAE089',
      Y: '#FFF2B2',
      W: '#FFFFEA',
    }
  );

  // 49. Snow Block
  drawTileGrid(
    ctx,
    TileIndex.SNOW,
    [
      'WWWWWWSSWWWWWWSS',
      'WLLWWWSLLWWWWWLL',
      'WWWWWLLWWWWLWWWW',
      'WSSWWWWWWWWWLLWW',
      'WSLLWWWWLWWWWWWW',
      'WWWWWWWWWWSSWWWW',
      'WWWLWWWWWSLLWWWL',
      'WWWWWWWWWWWWWLLW',
      'WWWWSSWWWWWWWWWW',
      'WWWSLLWWWWWWSSWW',
      'WWWWWWWWWWWSLLWW',
      'WLLWWLWWWWWWWWWW',
      'WWWWWWWWWWLWWWLW',
      'WWSSWWWWWWWWWWWW',
      'WSLLWWWWWWWWSSWW',
      'WWWWWWLWWWWWSLLW',
    ],
    {
      W: '#F2F7FB',
      L: '#E4EDF5',
      S: '#D4E2F0',
    }
  );

  // 50. Glacier Ice (translucent frosty sheen)
  drawTileGrid(
    ctx,
    TileIndex.ICE,
    [
      'BBBBBBWWBBBBBBLL',
      'BMMMMWLLBMMMMMMB',
      'BMLLWLLBMLLMMMMB',
      'BMMLLMMBMMMMLLMB',
      'BMMMMMMBMMMWWMMB',
      'BMMWMMMBMMWWLMMB',
      'BMWWLMMBMWLMMMMB',
      'BMMMMMMBMMMMMMMB',
      'BBLLBBBBBBBBLLBB',
      'BMMMMMMBMMMMMMMB',
      'BMMWMMMBMMLLMMMB',
      'BMWWMMMBMMMMWMMB',
      'BMMLLMMBMMMWWMMB',
      'BMMMMMMBMMLWLMMB',
      'BMMMMLLBMMMMMMMB',
      'BBBBBBBBBBBBBBBB',
    ],
    {
      B: '#70B2DF',
      M: '#8AC5EC',
      L: '#A8D7F5',
      W: '#D9F0FF',
    }
  );

  // 51. Terracotta (warm baked orange clay)
  drawTileGrid(
    ctx,
    TileIndex.TERRACOTTA,
    [
      'MMMMMMMMLLMMMMDD',
      'MMLLMMMMMMMMMMMD',
      'DDDDDDDDSSDDMMMM',
      'MSSSSMMMMMSSSSMM',
      'MMMMMMLLMMMMMMMM',
      'MMLLMMMMMMSSMMDD',
      'MMMMDDDDDDMMMMMM',
      'SSMMMMMMMMMLLMMM',
      'MMMMMLLMMMMMMMMD',
      'DDDDMMMMMMMMSSMM',
      'MMSSMMMMLLMMMMMM',
      'MMMMMLLMMMMMMDDM',
      'MMMMMMMDDDDMMMMM',
      'MLLMMMMMMSSSSMMM',
      'MMMMSSMMMMMMMMLL',
      'MMMMMMMMLLMMDDDD',
    ],
    {
      D: '#9E543A',
      S: '#AC6044',
      M: '#BA6D4F',
      L: '#C97C5B',
    }
  );

  // 52. Red Sand (warm canyon orange-rust grain)
  drawTileGrid(
    ctx,
    TileIndex.RED_SAND,
    [
      'MMLMMMMSSMMMMMLL',
      'MMMMMMMMMLLMMMMM',
      'SSMMLLMMMMMMMMMM',
      'MMMMMMMSMMMMSSMM',
      'MLLMMMMMMMMMMMMM',
      'MMMMSSMMLLMMMMMM',
      'MMMMMMMMMMMLLMMM',
      'MMLLMMMMSSMMMMSS',
      'MMMMMMMMMMMMLLMM',
      'SSSSMMMLLMMMMMMM',
      'MMMMLLMMMMMMSSMM',
      'MMMMMMMMMLLMMMMM',
      'MLLMMSSMMMMMMMMM',
      'MMMMMMMMMMMMLLMM',
      'MMMMMLLMMSSMMMMM',
      'SSMMMMMMMMMMMMLL',
    ],
    {
      S: '#A64F29',
      M: '#C46838',
      L: '#D97E4C',
    }
  );

  // 53. Desert Cactus (ribbed green barrel with light spines)
  drawTileGrid(
    ctx,
    TileIndex.CACTUS,
    [
      'DDGLLGDDGLLGDDGL',
      'DDGMMGDDGMMGDDGM',
      'DDGLLGDWGLLGDDGL',
      'DDGMMGDDGMMGDDGM',
      'DWGLMGDDGMMGDDGM',
      'DDGMMGDDGLLGDWGL',
      'DDGLLGDDGMMGDDGM',
      'DDGMMGDDGLLGDDGL',
      'DDGLLGDWGMMGDDGM',
      'DDGMMGDDGLLGDDGL',
      'DDGLMGDDGMMGDWGM',
      'DWGMMGDDGLLGDDGL',
      'DDGLLGDDGMMGDDGM',
      'DDGMMGDDGLLGDDGL',
      'DDGLLGDDGMMGDDGM',
      'DDGMMGDDGLLGDDGL',
    ],
    {
      D: '#2E5920',
      G: '#447A2F',
      M: '#568E3B',
      L: '#6BA44B',
      W: '#DCE5C2',
    }
  );

  // 54. Azure Blue Leaves (lush shimmering sapphire-sky foliage)
  drawTileGrid(
    ctx,
    TileIndex.BLUE_LEAVES,
    [
      'DMMLLHHBMMLDDMMH',
      'MLHHHBBMLMMLLHBM',
      'MLHBBMMMMHLLHHLM',
      'DDMMLLHHBMMLDDMM',
      'MLLHHHLLMHHBBLLM',
      'BMMLLMMMDMMLLMMD',
      'MLHBBMMLLHHHBBML',
      'DMMLLHHHMMLLHHBM',
      'MLLMMBBDMMLLMMDM',
      'MLHHHBBMLMMLLHBM',
      'BMMLLMMHLLHHBMLM',
      'DDMMLLHHBMMLLHMM',
      'MLHHHBBMLLHHBBML',
      'MLLMMBBDMMLLHHLM',
      'DMMLLHHHMMLLMMDM',
      'MLHBBMMLLHHHBBML',
    ],
    {
      D: '#1F5296',
      M: '#2F75C7',
      L: '#4D9BE6',
      H: '#7CC2F7',
      B: '#B2E0FF',
    }
  );

  // 55. Meadow Grass Top (bright lush emerald-mint turf with subtle wildflower flecks)
  drawTileGrid(
    ctx,
    TileIndex.MEADOW_GRASS_TOP,
    [
      'LMMLLMHHMMLLMMLL',
      'MMHHMMLLMMLLMMHM',
      'LLMMSMMLLMMHHMML',
      'MMLLMMHHMMLLMMLL',
      'HHMMLLMMSSMMLLMM',
      'MMLLMMHHMMLLMHHM',
      'MMSMMLMMLLMMLLMM',
      'LLMMHHMMLMHMMLLM',
      'MMLLMMLLMMHHMMSM',
      'MMHHMMSMMLMMLLMM',
      'LLMMLMMHHMMLLHHM',
      'HMMLMMLLMMSSMMLL',
      'MMLLHHMMLLMMHHMM',
      'SMMLMMHHMMLLMMLL',
      'MMHHMMLLMMHHMMSM',
      'LLMMLMMLLMMLLMMH',
    ],
    {
      S: '#39A150',
      M: '#4CC466',
      L: '#63D477',
      H: '#84E390',
    }
  );

  // 56. Meadow Grass Side (lush overhanging emerald rim over rich soil)
  drawTileGrid(
    ctx,
    TileIndex.MEADOW_GRASS_SIDE,
    [
      'LHHMMLLHHMMLLHHM',
      'MMLLHHMMLLHHMMLL',
      'SSLLMMSSHHLLMMSS',
      'DSSSLLDDSSLLSSDD',
      'BDDDDSSDDDDSSDDD',
      'DDBBDDDDDDDDDDBB',
      'DDDBBDTTDDDDDDBB',
      'DDDDDDDDDBBDDDDD',
      'TDDDDDBBDDDDDTDD',
      'DDBBDDDDDDTTDDDD',
      'DDDDTTDDDDDDBBDD',
      'DDDBBDDDDTTDDDDD',
      'BDDDDDDTTDDDBBDD',
      'DDTTDDDDDDBBDDDD',
      'DDBBDDDDDDDDTTDD',
      'DDDDTTDDBBDDDDDD',
    ],
    {
      S: '#39A150',
      M: '#4CC466',
      L: '#63D477',
      H: '#84E390',
      D: '#7A5234',
      B: '#664329',
      T: '#916644',
    }
  );

  // 57. Azure Bluebell (transparent cutout flower)
  drawTileGrid(
    ctx,
    TileIndex.BLUE_FLOWER,
    [
      '................',
      '......BBBB......',
      '.....BHHWWB.....',
      '....BBHWWBBB....',
      '....BMHHHHMB....',
      '.....BMMMMB.....',
      '......GBBG......',
      '.......GG.......',
      '.....L.GG.L.....',
      '......LGGLL.....',
      '.......GG.......',
      '.......GG..L....',
      '....L..GGLG.....',
      '.....GLGG.......',
      '.......GG.......',
      '.......GG.......',
    ],
    {
      B: '#1E64C8',
      M: '#3E8FF5',
      H: '#7CC6FF',
      W: '#E6F5FF',
      G: '#2D8A3E',
      L: '#52BF5A',
    }
  );

  // 58. Golden Dandelion (transparent cutout flower)
  drawTileGrid(
    ctx,
    TileIndex.YELLOW_FLOWER,
    [
      '................',
      '................',
      '......YYYY......',
      '.....YHHWYY.....',
      '....YYWWWWYY....',
      '....YOHHHOOY....',
      '.....YOOYOY.....',
      '......GGGG......',
      '.......GG.......',
      '.......GG.......',
      '.....L.GG.L.....',
      '......LGGLL.....',
      '.......GG.......',
      '....L..GG.......',
      '.....GLGG.......',
      '.......GG.......',
    ],
    {
      O: '#D9930F',
      Y: '#F5C422',
      H: '#FFE866',
      W: '#FFF8B8',
      G: '#2D8A3E',
      L: '#52BF5A',
    }
  );

  // 59. Scarlet Poppy (transparent cutout flower)
  drawTileGrid(
    ctx,
    TileIndex.RED_POPPY,
    [
      '................',
      '.....RRRRRR.....',
      '....RHHDDHHR....',
      '....RHDKKDHR....',
      '....RHHDDHHR....',
      '.....RRRRRR.....',
      '......RMMR......',
      '.......GG.......',
      '.......GG.......',
      '......LGG.......',
      '.....L.GG.L.....',
      '.......GGL......',
      '.......GG.......',
      '.......GG.......',
      '.....L.GG.......',
      '.......GG.......',
    ],
    {
      K: '#1E1B1B',
      D: '#9E1F1B',
      M: '#C82C26',
      R: '#E64238',
      H: '#FF7666',
      G: '#2D8A3E',
      L: '#52BF5A',
    }
  );

  // 60. Meadow Daisy (transparent cutout flower)
  drawTileGrid(
    ctx,
    TileIndex.WHITE_DAISY,
    [
      '................',
      '.......WW.......',
      '....W.WWWW.W....',
      '...WW.WYYW.WW...',
      '....W.WYOW.W....',
      '.....WWWWWW.....',
      '......SGGS......',
      '.......GG.......',
      '.......GG.L.....',
      '.....L.GGL......',
      '......LGG.......',
      '.......GG.......',
      '.......GG.......',
      '....L..GG.......',
      '.....GLGG.......',
      '.......GG.......',
    ],
    {
      W: '#FFFFFF',
      S: '#DAE4EE',
      Y: '#FFD43B',
      O: '#E69F00',
      G: '#2D8A3E',
      L: '#52BF5A',
    }
  );

  return canvas;
}

const textureReadySubscribers = new Set<() => void>();
let textureRevisionCounter = 0;

export function getTextureRevision(): number {
  return textureRevisionCounter;
}

export function subscribeTextureReady(cb: () => void): () => void {
  textureReadySubscribers.add(cb);
  return () => {
    textureReadySubscribers.delete(cb);
  };
}

function paintTileOrigin(tileIndex: TileIndex): [number, number] {
  const col = tileIndex % ATLAS_TILES_PER_ROW;
  const row = Math.floor(tileIndex / ATLAS_TILES_PER_ROW);
  return [col * TILE_PX, row * TILE_PX];
}

function applyWebPackToAtlas(canvas: HTMLCanvasElement, pack: LoadedWebTexturePack): void {
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const paint = (
    tile: TileIndex,
    img: HTMLImageElement,
    tint?: string,
    compositeOnExisting = false
  ) => {
    const [ox, oy] = paintTileOrigin(tile);
    drawPngTile(ctx, ox, oy, img, tint, compositeOnExisting);
  };

  paint(TileIndex.GRASS_TOP, pack.grassTopOverlay, '#64B23D');
  paint(TileIndex.GRASS_SIDE, pack.grassSideBase);
  paint(TileIndex.DIRT, pack.dirt);
  paint(TileIndex.STONE, pack.stone);
  paint(TileIndex.COBBLESTONE, pack.cobblestone);
  paint(TileIndex.COAL_ORE, pack.coalOre);
  paint(TileIndex.IRON_ORE, pack.ironOre);
  paint(TileIndex.DIAMOND_ORE, pack.diamondOre);
  paint(TileIndex.OAK_LOG_SIDE, pack.oakLogSide);
  paint(TileIndex.OAK_LOG_TOP, pack.logTop);
  paint(TileIndex.OAK_LEAVES, pack.oakLeaves, '#4D9634');
  paint(TileIndex.BIRCH_LEAVES, pack.oakLeaves, '#6EAD44');
  paint(TileIndex.CHERRY_LEAVES, pack.oakLeaves, '#F7A2C0');
  paint(TileIndex.OAK_PLANKS, pack.planks);
  paint(TileIndex.SAND, pack.sand);
  paint(TileIndex.WATER, pack.water);
  paint(TileIndex.GLASS, pack.glass);
  paint(TileIndex.CRAFTING_TOP, pack.craftingTop);
  paint(TileIndex.CRAFTING_SIDE, pack.craftingSide);
  paint(TileIndex.WHITE_WOOL, pack.whiteWool);
  paint(TileIndex.CHEST_TOP, pack.chestTop);
  paint(TileIndex.CHEST_FRONT, pack.chestFront);
  paint(TileIndex.CHEST_SIDE, pack.chestSide);
  paint(TileIndex.MUD, pack.dirt, '#594842');
  paint(TileIndex.MYCELIUM_TOP, pack.grassTopOverlay, '#7B6A7D');
  paint(TileIndex.MYCELIUM_SIDE, pack.dirt);
  paint(TileIndex.MYCELIUM_SIDE, pack.grassSideOverlay, '#7B6A7D', true);
}

let sharedAtlasCanvas: HTMLCanvasElement | null = null;
let sharedAtlasTexture: THREE.CanvasTexture | null = null;
const crackTextureEntries: Array<{ canvas: HTMLCanvasElement; tex: THREE.CanvasTexture }> = [];
const decodedItemSprites = new Map<ItemId, ItemPixelSprite>();
let webPackHookInitialized = false;

function initWebTextureSync(): void {
  if (webPackHookInitialized) return;
  webPackHookInitialized = true;

  onWebTexturesReady((pack) => {
    if (!sharedAtlasCanvas) {
      sharedAtlasCanvas = buildAtlasCanvas();
    }
    applyWebPackToAtlas(sharedAtlasCanvas, pack);
    if (sharedAtlasTexture) {
      sharedAtlasTexture.needsUpdate = true;
    }

    for (let i = 0; i < crackTextureEntries.length && i < pack.cracks.length; i++) {
      const entry = crackTextureEntries[i];
      const cCtx = entry.canvas.getContext('2d')!;
      cCtx.imageSmoothingEnabled = false;
      cCtx.clearRect(0, 0, 16, 16);
      cCtx.drawImage(pack.cracks[i], 0, 0, 16, 16);
      entry.tex.needsUpdate = true;
    }

    decodedItemSprites.set('stick', extractSpriteFromPng(pack.items.stick));
    decodedItemSprites.set('diamond', extractSpriteFromPng(pack.items.diamond));
    decodedItemSprites.set('wood_pickaxe', extractSpriteFromPng(pack.items.woodPickaxe));
    decodedItemSprites.set('stone_pickaxe', extractSpriteFromPng(pack.items.stonePickaxe));
    decodedItemSprites.set('diamond_pickaxe', extractSpriteFromPng(pack.items.diamondPickaxe));
    decodedItemSprites.set('diamond_helmet', extractSpriteFromPng(pack.items.diamondHelmet));
    decodedItemSprites.set('diamond_chestplate', extractSpriteFromPng(pack.items.diamondChestplate));
    decodedItemSprites.set('diamond_leggings', extractSpriteFromPng(pack.items.diamondLeggings));
    decodedItemSprites.set('diamond_boots', extractSpriteFromPng(pack.items.diamondBoots));

    iconCache.clear();
    textureRevisionCounter += 1;
    textureReadySubscribers.forEach((cb) => cb());
  });
}

export function createVoxelAtlasTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  if (!sharedAtlasCanvas) {
    sharedAtlasCanvas = buildAtlasCanvas();
    const existingPack = getCachedWebTextures();
    if (existingPack) applyWebPackToAtlas(sharedAtlasCanvas, existingPack);
  }
  const texture = new THREE.CanvasTexture(sharedAtlasCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  sharedAtlasTexture = texture;
  initWebTextureSync();
  return texture;
}

export function createCrackTextures(): THREE.CanvasTexture[] {
  crackTextureEntries.length = 0;
  const textures: THREE.CanvasTexture[] = [];
  const existingPack = getCachedWebTextures();
  for (let stage = 0; stage < 6; stage++) {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);

    if (existingPack && existingPack.cracks[stage]) {
      ctx.drawImage(existingPack.cracks[stage], 0, 0, 16, 16);
    } else {
      ctx.fillStyle = 'rgba(14, 14, 18, 0.78)';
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
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    crackTextureEntries.push({ canvas, tex });
    textures.push(tex);
  }
  initWebTextureSync();
  return textures;
}

export interface ItemPixelSprite {
  rows: string[];
  palette: Record<string, string>;
  emissiveChars?: string[];
}

export function getItemPixelSprite(itemId: ItemId): ItemPixelSprite | null {
  initWebTextureSync();
  const webSprite = decodedItemSprites.get(itemId);
  if (webSprite) return webSprite;
  switch (itemId) {
    case 'bed':
      return {
        rows: [
          '................',
          '................',
          '................',
          '..WWWW..........',
          '.WWWWWWWRRRRRR..',
          '.WWWWWWWRRRRRRR.',
          '.WWWRRRRRRRRRRR.',
          '.BBBBBBBBBBBBBB.',
          '.BBOOOOOOOOOOBB.',
          '.BB..........BB.',
          '.BB..........BB.',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { W: '#F5F4EE', R: '#C83F3A', O: '#B5844A', B: '#6E4823' },
      };
    case 'diamond':
      return {
        rows: [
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
        palette: { C: '#1F9B90', M: '#4EE5D6', H: '#BFFDF7', S: '#2BBFB1' },
      };
    case 'torch':
      return {
        rows: [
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
        palette: { Y: '#FFF4B0', O: '#FFA026', C: '#312822', W: '#B58148', B: '#7B5228' },
        emissiveChars: ['Y', 'O'],
      };
    case 'stick':
      return {
        rows: [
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
        palette: { W: '#BD884E', B: '#724C25' },
      };
    case 'coal':
      return {
        rows: [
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
        palette: { D: '#15161A', M: '#2B2F36', H: '#4E5461', S: '#1F2228' },
      };
    case 'raw_iron':
      return {
        rows: [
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
        palette: { B: '#70523D', M: '#CA9B7A', H: '#EED4BE', S: '#9E7154' },
      };
    case 'wood_pickaxe':
    case 'stone_pickaxe':
    case 'diamond_pickaxe': {
      const isDiamond = itemId === 'diamond_pickaxe';
      const isStone = itemId === 'stone_pickaxe';
      return {
        rows: [
          '................',
          '.....OOOOOOO....',
          '....OHHMMMMMO...',
          '...OHMS...MMMO..',
          '...OO.....SWMO..',
          '.........SWB.MO.',
          '........SWB..OO.',
          '.......SWB......',
          '......SWB.......',
          '.....SWB........',
          '....SWB.........',
          '...SWB..........',
          '..SWB...........',
          '..OB............',
          '................',
          '................',
        ],
        palette: {
          O: isDiamond ? '#1A7B72' : isStone ? '#3F444B' : '#583A1C',
          H: isDiamond ? '#BFFDF7' : isStone ? '#B4BCC4' : '#D4A56A',
          M: isDiamond ? '#4EE5D6' : isStone ? '#848C96' : '#B5844A',
          S: isDiamond ? '#259F94' : isStone ? '#5E656E' : '#855C30',
          W: '#B8844C',
          B: '#6E4924',
        },
      };
    }
    case 'wood_axe':
    case 'stone_axe':
    case 'diamond_axe': {
      const isDiamond = itemId === 'diamond_axe';
      const isStone = itemId === 'stone_axe';
      return {
        rows: [
          '................',
          '......OOOOOO....',
          '.....OHHMMMSO...',
          '....OHHMMMMSO...',
          '....OHMMS.SWO...',
          '....OOOS.SWB....',
          '........SWB.....',
          '.......SWB......',
          '......SWB.......',
          '.....SWB........',
          '....SWB.........',
          '...SWB..........',
          '..SWB...........',
          '..OB............',
          '................',
          '................',
        ],
        palette: {
          O: isDiamond ? '#1A7B72' : isStone ? '#3F444B' : '#583A1C',
          H: isDiamond ? '#BFFDF7' : isStone ? '#B4BCC4' : '#D4A56A',
          M: isDiamond ? '#4EE5D6' : isStone ? '#848C96' : '#B5844A',
          S: isDiamond ? '#259F94' : isStone ? '#5E656E' : '#855C30',
          W: '#B8844C',
          B: '#6E4924',
        },
      };
    }
    case 'diamond_helmet':
      return {
        rows: [
          '................',
          '................',
          '....OOOOOOOO....',
          '...OHMMMMMMMO...',
          '..OHMMHMMMMMMO..',
          '..OMMO....OMMO..',
          '..OMSO....OSMO..',
          '..OSSO....OSSO..',
          '..OOO......OOO..',
          '................',
          '................',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#1A7B72', H: '#BFFDF7', M: '#4EE5D6', S: '#259F94' },
      };
    case 'diamond_chestplate':
      return {
        rows: [
          '................',
          '..OOO......OOO..',
          '.OHMMO....OMMHO.',
          '.OHMMOOOOOOMMHO.',
          '.OHMMMMMMMMMMHO.',
          '.OSMMMMMMMMMMSO.',
          '..OOMMMMMMMMOO..',
          '...OMMMSSMMMO...',
          '...OMMMSSMMMO...',
          '...OMMMMMMMMO...',
          '...OSSSSSSSSO...',
          '....OOOOOOOO....',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#1A7B72', H: '#BFFDF7', M: '#4EE5D6', S: '#259F94' },
      };
    case 'diamond_leggings':
      return {
        rows: [
          '................',
          '...OOOOOOOOOO...',
          '...OMMMMMMMMO...',
          '...OMMSSMMMSO...',
          '...OMMO..OMMO...',
          '...OMMO..OMMO...',
          '...OMMO..OMMO...',
          '...OMMO..OMMO...',
          '...OMSO..OSMO...',
          '...OSSO..OSSO...',
          '...OSSO..OSSO...',
          '....OO....OO....',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#1A7B72', M: '#4EE5D6', S: '#259F94' },
      };
    case 'diamond_boots':
      return {
        rows: [
          '................',
          '................',
          '................',
          '................',
          '..OOOO....OOOO..',
          '..OMMO....OMMO..',
          '..OMMO....OMMO..',
          '..OMSO....OSMO..',
          '.OOSSO....OSSOO.',
          '.OSSSO....OSSSO.',
          '.OOOOO....OOOOO.',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#1A7B72', M: '#4EE5D6', S: '#259F94' },
      };
    default:
      return null;
  }
}

// Generate crisp 48x48 isometric block & pixel tool icons for React HUD/Inventory slots
const iconCache = new Map<ItemId, string>();

function getTileImageData(tileIndex: TileIndex): CanvasImageSource {
  if (!sharedAtlasCanvas) {
    sharedAtlasCanvas = buildAtlasCanvas();
    const existingPack = getCachedWebTextures();
    if (existingPack) applyWebPackToAtlas(sharedAtlasCanvas, existingPack);
  }
  const c = document.createElement('canvas');
  c.width = TILE_PX;
  c.height = TILE_PX;
  const ctx = c.getContext('2d')!;
  const col = tileIndex % ATLAS_TILES_PER_ROW;
  const row = Math.floor(tileIndex / ATLAS_TILES_PER_ROW);
  ctx.drawImage(
    sharedAtlasCanvas,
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

  ctx.save();
  ctx.translate(24, 6);
  ctx.transform(1, 0.5, -1, 0.5, 0, 0);
  ctx.drawImage(topImg, 0, 0, 16, 16, 0, 0, 16, 16);
  ctx.restore();

  ctx.save();
  ctx.translate(8, 14);
  ctx.transform(1, 0.5, 0, 1.15, 0, 0);
  ctx.drawImage(leftImg, 0, 0, 16, 16, 0, 0, 16, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 0, 16, 16);
  ctx.restore();

  ctx.save();
  ctx.translate(24, 22);
  ctx.transform(1, -0.5, 0, 1.15, 0, 0);
  ctx.drawImage(rightImg, 0, 0, 16, 16, 0, 0, 16, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(0, 0, 16, 16);
  ctx.restore();
}

function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  palette: Record<string, string>
): void {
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

  const sprite = getItemPixelSprite(itemId);
  if (sprite) {
    drawPixelGrid(ctx, sprite.rows, sprite.palette);
  } else {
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
      case 'mud':
        drawIsometricBlockIcon(ctx, TileIndex.MUD, TileIndex.MUD, TileIndex.MUD);
        break;
      case 'mycelium':
        drawIsometricBlockIcon(ctx, TileIndex.MYCELIUM_TOP, TileIndex.MYCELIUM_SIDE, TileIndex.MYCELIUM_SIDE);
        break;
      case 'red_mushroom_block':
        drawIsometricBlockIcon(ctx, TileIndex.RED_MUSHROOM_BLOCK, TileIndex.RED_MUSHROOM_BLOCK, TileIndex.RED_MUSHROOM_BLOCK);
        break;
      case 'brown_mushroom_block':
        drawIsometricBlockIcon(ctx, TileIndex.BROWN_MUSHROOM_BLOCK, TileIndex.BROWN_MUSHROOM_BLOCK, TileIndex.BROWN_MUSHROOM_BLOCK);
        break;
      case 'mushroom_stem':
        drawIsometricBlockIcon(ctx, TileIndex.MUSHROOM_STEM, TileIndex.MUSHROOM_STEM, TileIndex.MUSHROOM_STEM);
        break;
      case 'lily_pad':
        ctx.drawImage(getTileImageData(TileIndex.LILY_PAD), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'stone_bricks':
        drawIsometricBlockIcon(ctx, TileIndex.STONE_BRICKS, TileIndex.STONE_BRICKS, TileIndex.STONE_BRICKS);
        break;
      case 'bricks':
        drawIsometricBlockIcon(ctx, TileIndex.BRICKS, TileIndex.BRICKS, TileIndex.BRICKS);
        break;
      case 'sandstone':
        drawIsometricBlockIcon(ctx, TileIndex.SANDSTONE, TileIndex.SANDSTONE, TileIndex.SANDSTONE);
        break;
      case 'cherry_planks':
        drawIsometricBlockIcon(ctx, TileIndex.CHERRY_PLANKS, TileIndex.CHERRY_PLANKS, TileIndex.CHERRY_PLANKS);
        break;
      case 'birch_planks':
        drawIsometricBlockIcon(ctx, TileIndex.BIRCH_PLANKS, TileIndex.BIRCH_PLANKS, TileIndex.BIRCH_PLANKS);
        break;
      case 'glowstone':
        drawIsometricBlockIcon(ctx, TileIndex.GLOWSTONE, TileIndex.GLOWSTONE, TileIndex.GLOWSTONE);
        break;
      case 'snow':
        drawIsometricBlockIcon(ctx, TileIndex.SNOW, TileIndex.SNOW, TileIndex.SNOW);
        break;
      case 'ice':
        drawIsometricBlockIcon(ctx, TileIndex.ICE, TileIndex.ICE, TileIndex.ICE);
        break;
      case 'terracotta':
        drawIsometricBlockIcon(ctx, TileIndex.TERRACOTTA, TileIndex.TERRACOTTA, TileIndex.TERRACOTTA);
        break;
      case 'red_sand':
        drawIsometricBlockIcon(ctx, TileIndex.RED_SAND, TileIndex.RED_SAND, TileIndex.RED_SAND);
        break;
      case 'cactus':
        drawIsometricBlockIcon(ctx, TileIndex.CACTUS, TileIndex.CACTUS, TileIndex.CACTUS);
        break;
      case 'blue_leaves':
        drawIsometricBlockIcon(ctx, TileIndex.BLUE_LEAVES, TileIndex.BLUE_LEAVES, TileIndex.BLUE_LEAVES);
        break;
      case 'meadow_grass':
        drawIsometricBlockIcon(ctx, TileIndex.MEADOW_GRASS_TOP, TileIndex.MEADOW_GRASS_SIDE, TileIndex.MEADOW_GRASS_SIDE);
        break;
      case 'blue_flower':
        ctx.drawImage(getTileImageData(TileIndex.BLUE_FLOWER), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'yellow_flower':
        ctx.drawImage(getTileImageData(TileIndex.YELLOW_FLOWER), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'red_poppy':
        ctx.drawImage(getTileImageData(TileIndex.RED_POPPY), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'white_daisy':
        ctx.drawImage(getTileImageData(TileIndex.WHITE_DAISY), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
    }
  }

  const url = canvas.toDataURL('image/png');
  iconCache.set(itemId, url);
  return url;
}
