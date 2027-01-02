import * as THREE from 'three';
import { BlockId, ITEM_DEFS, ItemId } from './types';
import {
  drawPngTile,
  extractSpriteFromPng,
  getCachedWebTextures,
  LoadedWebTexturePack,
  onWebTexturesReady,
} from './webTextures';
import { buildPbrAtlasesFromBase, PbrAtlasCanvases } from './pbrAtlas';
import { getTexturePack, TexturePackDef } from './visualPresets';

// 16x16 tile grid of 16x16px tiles => 256x256px procedural + web PNG atlas (256 slots)
export const ATLAS_TILES_PER_ROW = 16;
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
  // Ultimate Update Tiles (61..119)
  GOLD_ORE = 61,
  REDSTONE_ORE = 62,
  LAPIS_ORE = 63,
  EMERALD_ORE = 64,
  COPPER_ORE = 65,
  DEEPSLATE = 66,
  DEEPSLATE_IRON_ORE = 67,
  DEEPSLATE_GOLD_ORE = 68,
  DEEPSLATE_DIAMOND_ORE = 69,
  MOSSY_COBBLESTONE = 70,
  MOSSY_STONE_BRICKS = 71,
  CRACKED_STONE_BRICKS = 72,
  SMOOTH_STONE = 73,
  GRANITE = 74,
  DIORITE = 75,
  ANDESITE = 76,
  CHISELED_SANDSTONE = 77,
  GRAVEL = 78,
  CLAY = 79,
  DIRT_PATH_TOP = 80,
  DIRT_PATH_SIDE = 81,
  COARSE_DIRT = 82,
  FARMLAND = 83,
  OBSIDIAN = 84,
  NETHERRACK = 85,
  NETHER_BRICKS = 86,
  BASALT = 87,
  QUARTZ_BLOCK = 88,
  AMETHYST_BLOCK = 89,
  GOLD_BLOCK = 90,
  IRON_BLOCK = 91,
  EMERALD_BLOCK = 92,
  LAPIS_BLOCK = 93,
  REDSTONE_BLOCK = 94,
  COPPER_BLOCK = 95,
  SPRUCE_LOG_SIDE = 96,
  SPRUCE_LOG_TOP = 97,
  SPRUCE_PLANKS = 98,
  SPRUCE_LEAVES = 99,
  DARK_OAK_LOG_SIDE = 100,
  DARK_OAK_LOG_TOP = 101,
  DARK_OAK_PLANKS = 102,
  BOOKSHELF = 103,
  HAY_BALE_TOP = 104,
  HAY_BALE_SIDE = 105,
  BARREL_TOP = 106,
  BARREL_SIDE = 107,
  LANTERN = 108,
  IRON_BARS = 109,
  PUMPKIN_SIDE = 110,
  PUMPKIN_TOP = 111,
  JACK_O_LANTERN = 112,
  MELON_SIDE = 113,
  MELON_TOP = 114,
  TNT_SIDE = 115,
  TNT_TOP = 116,
  WHEAT_CROP = 117,
  BELL = 118,
  // 4 New Biomes & Ocean Update Tiles (119..125)
  BAMBOO = 119,
  MOSS_BLOCK = 120,
  RED_TERRACOTTA = 121,
  MAGMA_BLOCK = 122,
  PRISMARINE = 123,
  CORAL_BLOCK = 124,
  SEA_LANTERN = 125,
  // Fire & Nether Portal Update Tiles (126..127)
  FIRE = 126,
  NETHER_PORTAL = 127,
  // Anvil & New Blocks Update Tiles (128..140)
  ANVIL_SIDE = 128,
  ANVIL_TOP = 129,
  RUBY_BLOCK = 130,
  SAPPHIRE_BLOCK = 131,
  NETHERITE_BLOCK = 132,
  EMERALD_BRICKS = 133,
  GILDED_BLACKSTONE = 134,
  CRYING_OBSIDIAN = 135,
  BASALT_BRICKS = 136,
  ANCIENT_DEBRIS = 137,
  CHISELED_QUARTZ = 138,
  PRISMARINE_BRICKS = 139,
  DARK_PRISMARINE = 140,
  // Interactive Stations, Doors & Boss Altar (141..147)
  FURNACE_FRONT = 141,
  FURNACE_SIDE = 142,
  FURNACE_TOP = 143,
  OAK_DOOR = 144,
  OAK_TRAPDOOR = 145,
  BOSS_ALTAR_SIDE = 146,
  BOSS_ALTAR_TOP = 147,
  // Brewing, Rails & Redstone Tiles (148..154)
  BREWING_STAND = 148,
  RAIL = 149,
  LEVER = 150,
  REDSTONE_LAMP = 151,
  REDSTONE_LAMP_ON = 152,
  PISTON_SIDE = 153,
  PISTON_TOP = 154,
  // Builder & Functional Blocks Update (155..169)
  BOUNCE_PAD_TOP = 155,
  BOUNCE_PAD_SIDE = 156,
  SPEED_PATH_TOP = 157,
  SPEED_PATH_SIDE = 158,
  CONCRETE_WHITE = 159,
  CONCRETE_RED = 160,
  CONCRETE_BLUE = 161,
  CONCRETE_YELLOW = 162,
  CONCRETE_GREEN = 163,
  CONCRETE_BLACK = 164,
  POLISHED_DEEPSLATE = 165,
  CALCITE = 166,
  TUFF = 167,
  COPPER_GRATE = 168,
  NEON_LAMP_CYAN = 169,
  NEON_LAMP_MAGENTA = 170,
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
    // Ultimate Update blocks
    case BlockId.GOLD_ORE: return TileIndex.GOLD_ORE;
    case BlockId.REDSTONE_ORE: return TileIndex.REDSTONE_ORE;
    case BlockId.LAPIS_ORE: return TileIndex.LAPIS_ORE;
    case BlockId.EMERALD_ORE: return TileIndex.EMERALD_ORE;
    case BlockId.COPPER_ORE: return TileIndex.COPPER_ORE;
    case BlockId.DEEPSLATE: return TileIndex.DEEPSLATE;
    case BlockId.DEEPSLATE_IRON_ORE: return TileIndex.DEEPSLATE_IRON_ORE;
    case BlockId.DEEPSLATE_GOLD_ORE: return TileIndex.DEEPSLATE_GOLD_ORE;
    case BlockId.DEEPSLATE_DIAMOND_ORE: return TileIndex.DEEPSLATE_DIAMOND_ORE;
    case BlockId.MOSSY_COBBLESTONE: return TileIndex.MOSSY_COBBLESTONE;
    case BlockId.MOSSY_STONE_BRICKS: return TileIndex.MOSSY_STONE_BRICKS;
    case BlockId.CRACKED_STONE_BRICKS: return TileIndex.CRACKED_STONE_BRICKS;
    case BlockId.SMOOTH_STONE: return TileIndex.SMOOTH_STONE;
    case BlockId.GRANITE: return TileIndex.GRANITE;
    case BlockId.DIORITE: return TileIndex.DIORITE;
    case BlockId.ANDESITE: return TileIndex.ANDESITE;
    case BlockId.CHISELED_SANDSTONE: return TileIndex.CHISELED_SANDSTONE;
    case BlockId.GRAVEL: return TileIndex.GRAVEL;
    case BlockId.CLAY: return TileIndex.CLAY;
    case BlockId.DIRT_PATH:
      if (face === 'top') return TileIndex.DIRT_PATH_TOP;
      if (face === 'bottom') return TileIndex.DIRT;
      return TileIndex.DIRT_PATH_SIDE;
    case BlockId.COARSE_DIRT: return TileIndex.COARSE_DIRT;
    case BlockId.FARMLAND:
      return face === 'top' ? TileIndex.FARMLAND : TileIndex.DIRT;
    case BlockId.OBSIDIAN: return TileIndex.OBSIDIAN;
    case BlockId.NETHERRACK: return TileIndex.NETHERRACK;
    case BlockId.NETHER_BRICKS: return TileIndex.NETHER_BRICKS;
    case BlockId.BASALT: return TileIndex.BASALT;
    case BlockId.QUARTZ_BLOCK: return TileIndex.QUARTZ_BLOCK;
    case BlockId.AMETHYST_BLOCK: return TileIndex.AMETHYST_BLOCK;
    case BlockId.GOLD_BLOCK: return TileIndex.GOLD_BLOCK;
    case BlockId.IRON_BLOCK: return TileIndex.IRON_BLOCK;
    case BlockId.EMERALD_BLOCK: return TileIndex.EMERALD_BLOCK;
    case BlockId.LAPIS_BLOCK: return TileIndex.LAPIS_BLOCK;
    case BlockId.REDSTONE_BLOCK: return TileIndex.REDSTONE_BLOCK;
    case BlockId.COPPER_BLOCK: return TileIndex.COPPER_BLOCK;
    case BlockId.SPRUCE_LOG:
      return face === 'side' ? TileIndex.SPRUCE_LOG_SIDE : TileIndex.SPRUCE_LOG_TOP;
    case BlockId.SPRUCE_PLANKS: return TileIndex.SPRUCE_PLANKS;
    case BlockId.SPRUCE_LEAVES: return TileIndex.SPRUCE_LEAVES;
    case BlockId.DARK_OAK_LOG:
      return face === 'side' ? TileIndex.DARK_OAK_LOG_SIDE : TileIndex.DARK_OAK_LOG_TOP;
    case BlockId.DARK_OAK_PLANKS: return TileIndex.DARK_OAK_PLANKS;
    case BlockId.BOOKSHELF:
      return face === 'side' ? TileIndex.BOOKSHELF : TileIndex.OAK_PLANKS;
    case BlockId.HAY_BALE:
      return face === 'side' ? TileIndex.HAY_BALE_SIDE : TileIndex.HAY_BALE_TOP;
    case BlockId.BARREL:
      return face === 'side' ? TileIndex.BARREL_SIDE : TileIndex.BARREL_TOP;
    case BlockId.LANTERN: return TileIndex.LANTERN;
    case BlockId.IRON_BARS: return TileIndex.IRON_BARS;
    case BlockId.PUMPKIN:
      return face === 'side' ? TileIndex.PUMPKIN_SIDE : TileIndex.PUMPKIN_TOP;
    case BlockId.JACK_O_LANTERN:
      return face === 'side' ? TileIndex.JACK_O_LANTERN : TileIndex.PUMPKIN_TOP;
    case BlockId.MELON:
      return face === 'side' ? TileIndex.MELON_SIDE : TileIndex.MELON_TOP;
    case BlockId.TNT:
      return face === 'side' ? TileIndex.TNT_SIDE : TileIndex.TNT_TOP;
    case BlockId.WHEAT_CROP: return TileIndex.WHEAT_CROP;
    case BlockId.BELL: return TileIndex.BELL;
    case BlockId.BAMBOO: return TileIndex.BAMBOO;
    case BlockId.MOSS_BLOCK: return TileIndex.MOSS_BLOCK;
    case BlockId.RED_TERRACOTTA: return TileIndex.RED_TERRACOTTA;
    case BlockId.MAGMA_BLOCK: return TileIndex.MAGMA_BLOCK;
    case BlockId.PRISMARINE: return TileIndex.PRISMARINE;
    case BlockId.CORAL_BLOCK: return TileIndex.CORAL_BLOCK;
    case BlockId.SEA_LANTERN: return TileIndex.SEA_LANTERN;
    case BlockId.FIRE: return TileIndex.FIRE;
    case BlockId.NETHER_PORTAL: return TileIndex.NETHER_PORTAL;
    case BlockId.ANVIL:
      return face === 'top' || face === 'bottom' ? TileIndex.ANVIL_TOP : TileIndex.ANVIL_SIDE;
    case BlockId.RUBY_BLOCK: return TileIndex.RUBY_BLOCK;
    case BlockId.SAPPHIRE_BLOCK: return TileIndex.SAPPHIRE_BLOCK;
    case BlockId.NETHERITE_BLOCK: return TileIndex.NETHERITE_BLOCK;
    case BlockId.EMERALD_BRICKS: return TileIndex.EMERALD_BRICKS;
    case BlockId.GILDED_BLACKSTONE: return TileIndex.GILDED_BLACKSTONE;
    case BlockId.CRYING_OBSIDIAN: return TileIndex.CRYING_OBSIDIAN;
    case BlockId.BASALT_BRICKS: return TileIndex.BASALT_BRICKS;
    case BlockId.ANCIENT_DEBRIS: return TileIndex.ANCIENT_DEBRIS;
    case BlockId.CHISELED_QUARTZ: return TileIndex.CHISELED_QUARTZ;
    case BlockId.PRISMARINE_BRICKS: return TileIndex.PRISMARINE_BRICKS;
    case BlockId.DARK_PRISMARINE: return TileIndex.DARK_PRISMARINE;
    case BlockId.FURNACE:
      if (face === 'top' || face === 'bottom') return TileIndex.FURNACE_TOP;
      return TileIndex.FURNACE_FRONT;
    case BlockId.OAK_DOOR: return TileIndex.OAK_DOOR;
    case BlockId.OAK_SLAB:
    case BlockId.OAK_STAIRS:
    case BlockId.OAK_FENCE:
      return TileIndex.OAK_PLANKS;
    case BlockId.OAK_TRAPDOOR: return TileIndex.OAK_TRAPDOOR;
    case BlockId.BOSS_ALTAR:
      return face === 'top' || face === 'bottom' ? TileIndex.BOSS_ALTAR_TOP : TileIndex.BOSS_ALTAR_SIDE;
    case BlockId.BREWING_STAND: return TileIndex.BREWING_STAND;
    case BlockId.RAIL: return TileIndex.RAIL;
    case BlockId.LEVER: return TileIndex.LEVER;
    case BlockId.REDSTONE_LAMP: return TileIndex.REDSTONE_LAMP;
    case BlockId.REDSTONE_LAMP_ON: return TileIndex.REDSTONE_LAMP_ON;
    case BlockId.PISTON:
      return face === 'top' ? TileIndex.PISTON_TOP : TileIndex.PISTON_SIDE;
    case BlockId.BOUNCE_PAD:
      return face === 'top' ? TileIndex.BOUNCE_PAD_TOP : TileIndex.BOUNCE_PAD_SIDE;
    case BlockId.SPEED_PATH:
      return face === 'top' ? TileIndex.SPEED_PATH_TOP : TileIndex.SPEED_PATH_SIDE;
    case BlockId.CONCRETE_WHITE: return TileIndex.CONCRETE_WHITE;
    case BlockId.CONCRETE_RED: return TileIndex.CONCRETE_RED;
    case BlockId.CONCRETE_BLUE: return TileIndex.CONCRETE_BLUE;
    case BlockId.CONCRETE_YELLOW: return TileIndex.CONCRETE_YELLOW;
    case BlockId.CONCRETE_GREEN: return TileIndex.CONCRETE_GREEN;
    case BlockId.CONCRETE_BLACK: return TileIndex.CONCRETE_BLACK;
    case BlockId.POLISHED_DEEPSLATE: return TileIndex.POLISHED_DEEPSLATE;
    case BlockId.CALCITE: return TileIndex.CALCITE;
    case BlockId.TUFF: return TileIndex.TUFF;
    case BlockId.COPPER_GRATE: return TileIndex.COPPER_GRATE;
    case BlockId.NEON_LAMP_CYAN: return TileIndex.NEON_LAMP_CYAN;
    case BlockId.NEON_LAMP_MAGENTA: return TileIndex.NEON_LAMP_MAGENTA;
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
  D: '#27511C',
  M: '#316323',
  L: '#3C752A',
  H: '#478532',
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
      M: 'rgba(26, 92, 174, 0.96)',
      L: 'rgba(66, 146, 224, 0.95)',
      S: 'rgba(16, 66, 138, 0.98)',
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
      S: '#1D4D23',
      M: '#26612D',
      L: '#307438',
      H: '#3D8745',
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
      S: '#1D4D23',
      M: '#26612D',
      L: '#307438',
      H: '#3D8745',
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

  // ---- Ultimate Update Procedural 16x16 Pixel-Art Tiles (61..118) ----
  const paintNoisy = (tile: TileIndex, palette: string[], seed: number) => {
    drawTilePixels(ctx, tile, (x, y) => {
      const h = hash2D(x, y, seed);
      return palette[Math.min(palette.length - 1, Math.floor(h * palette.length))];
    });
  };
  const paintOre = (
    tile: TileIndex,
    basePalette: string[],
    oreColors: string[],
    seed: number
  ) => {
    paintNoisy(tile, basePalette, seed);
    const col = tile % ATLAS_TILES_PER_ROW;
    const row = Math.floor(tile / ATLAS_TILES_PER_ROW);
    const ox = col * TILE_PX;
    const oy = row * TILE_PX;
    const blobs: Array<[number, number]> = [
      [3, 3], [4, 3], [3, 4], [10, 4], [11, 4], [11, 5],
      [6, 8], [7, 8], [7, 9], [12, 11], [13, 11], [3, 12], [4, 12], [4, 13],
    ];
    for (let i = 0; i < blobs.length; i++) {
      const [bx, by] = blobs[i];
      const jx = (bx + Math.floor(seed)) % 14 + 1;
      const jy = (by + Math.floor(seed * 3)) % 14 + 1;
      ctx.fillStyle = oreColors[i % oreColors.length];
      ctx.fillRect(ox + jx, oy + jy, 1, 1);
    }
  };
  const paintBricks = (
    tile: TileIndex,
    brickPalette: string[],
    mortar: string,
    seed: number,
    moss?: string[],
    cracked = false
  ) => {
    drawTilePixels(ctx, tile, (x, y) => {
      const isRowEdge = y % 4 === 0;
      const rowIdx = Math.floor(y / 4);
      const offset = rowIdx % 2 === 0 ? 0 : 4;
      const isColEdge = (x + offset) % 8 === 0;
      if (isRowEdge || isColEdge) return mortar;
      if (cracked && ((x === 5 && y >= 5 && y <= 10) || (x === 11 && y >= 1 && y <= 6) || (y === 9 && x >= 6 && x <= 9))) {
        return '#3A3A3A';
      }
      if (moss && hash2D(x, y, seed + 19) > 0.72) {
        return moss[Math.floor(hash2D(x, y, seed + 31) * moss.length)];
      }
      return brickPalette[Math.floor(hash2D(x, y, seed) * brickPalette.length)];
    });
  };
  const paintPlanks = (tile: TileIndex, palette: string[], seam: string, seed: number) => {
    drawTilePixels(ctx, tile, (x, y) => {
      if (y % 4 === 0) return seam;
      const plank = Math.floor(y / 4);
      if ((x + plank * 5) % 16 === 0 && hash2D(x, y, seed) > 0.35) return seam;
      const grain = Math.sin(x * 0.65 + plank * 2.1) * 0.5 + 0.5;
      const idx = Math.min(palette.length - 1, Math.floor((grain * 0.6 + hash2D(x, y, seed) * 0.4) * palette.length));
      return palette[idx];
    });
  };
  const paintLogSide = (tile: TileIndex, bark: string[], seed: number) => {
    drawTilePixels(ctx, tile, (x, y) => {
      const stripe = (x % 3 === 0 ? 0.25 : 0.7) * 0.6 + hash2D(x, Math.floor(y / 2), seed) * 0.4;
      return bark[Math.min(bark.length - 1, Math.floor(stripe * bark.length))];
    });
  };
  const paintLogTop = (tile: TileIndex, bark: string, rings: string[]) => {
    drawTilePixels(ctx, tile, (x, y) => {
      if (x === 0 || x === 15 || y === 0 || y === 15) return bark;
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      return rings[Math.floor(d) % rings.length];
    });
  };
  const paintMetalBlock = (tile: TileIndex, light: string, mid: string, dark: string, border: string) => {
    drawTilePixels(ctx, tile, (x, y) => {
      if (x === 0 || x === 15 || y === 0 || y === 15) return border;
      if (x === 1 || y === 1) return light;
      if (x === 14 || y === 14) return dark;
      const diag = (x + y < 14 ? 0 : x + y > 18 ? 2 : 1);
      if (x >= 3 && x <= 12 && y >= 3 && y <= 12) {
        return diag === 0 ? light : diag === 2 ? dark : mid;
      }
      return mid;
    });
  };

  const stoneBase = ['#6B6B6B', '#797979', '#838383', '#8E8E8E'];
  const deepBase = ['#3C3C42', '#47474E', '#525259', '#5D5D66'];

  paintOre(TileIndex.GOLD_ORE, stoneBase, ['#F9DC5C', '#E8B931', '#FFF0A5'], 11);
  paintOre(TileIndex.REDSTONE_ORE, stoneBase, ['#E03131', '#A81C1C', '#FF6B6B'], 17);
  paintOre(TileIndex.LAPIS_ORE, stoneBase, ['#1F4CC2', '#3B71EB', '#15348A'], 23);
  paintOre(TileIndex.EMERALD_ORE, stoneBase, ['#1FD16A', '#118F45', '#6EF0A5'], 29);
  paintOre(TileIndex.COPPER_ORE, stoneBase, ['#D97A4A', '#4FA88B', '#A85532'], 31);
  paintNoisy(TileIndex.DEEPSLATE, deepBase, 37);
  paintOre(TileIndex.DEEPSLATE_IRON_ORE, deepBase, ['#D8B496', '#B38867', '#EAD0BA'], 41);
  paintOre(TileIndex.DEEPSLATE_GOLD_ORE, deepBase, ['#F9DC5C', '#D9A726', '#FFF0A5'], 43);
  paintOre(TileIndex.DEEPSLATE_DIAMOND_ORE, deepBase, ['#4CE0D2', '#82F2E8', '#22A89C'], 47);

  // Stone & medieval masonry
  paintNoisy(TileIndex.MOSSY_COBBLESTONE, ['#5E685A', '#6D7A67', '#4B7D3B', '#649B48', '#787878', '#5E5E5E'], 53);
  paintBricks(TileIndex.MOSSY_STONE_BRICKS, ['#7D7D7D', '#8A8A8A', '#727272'], '#525252', 59, ['#4F7D39', '#639448', '#426B2E']);
  paintBricks(TileIndex.CRACKED_STONE_BRICKS, ['#7A7A7A', '#878787', '#6E6E6E'], '#484848', 61, undefined, true);
  paintNoisy(TileIndex.SMOOTH_STONE, ['#9B9B9B', '#A4A4A4', '#ADADAD'], 67);
  drawTilePixels(ctx, TileIndex.SMOOTH_STONE, (x, y) => {
    if (x === 0 || y === 0) return '#B8B8B8';
    if (x === 15 || y === 15) return '#7E7E7E';
    return hash2D(x, y, 67) > 0.5 ? '#A2A2A2' : '#999999';
  });
  paintNoisy(TileIndex.GRANITE, ['#8B5E4B', '#9D6E59', '#AF7E68', '#754C3B'], 71);
  paintNoisy(TileIndex.DIORITE, ['#C9C9C9', '#DEDEDE', '#EFEFEF', '#9E9E9E'], 73);
  paintNoisy(TileIndex.ANDESITE, ['#76787B', '#878A8D', '#999C9F', '#65676A'], 79);
  drawTilePixels(ctx, TileIndex.CHISELED_SANDSTONE, (x, y) => {
    if (y <= 1 || y >= 14) return '#CBB57C';
    if (x === 0 || x === 15 || y === 2 || y === 13) return '#E8D9A8';
    if (x >= 5 && x <= 10 && y >= 5 && y <= 10) {
      return (x === 6 || x === 9) && (y === 6 || y === 9) ? '#B89E60' : '#D9C68C';
    }
    return '#DFCFA0';
  });
  paintNoisy(TileIndex.GRAVEL, ['#6B6663', '#807A76', '#948E89', '#A8A29C', '#5C5754'], 83);
  paintNoisy(TileIndex.CLAY, ['#8D97A6', '#9CA6B5', '#ABB5C4', '#949EAD'], 89);
  paintNoisy(TileIndex.DIRT_PATH_TOP, ['#B89F62', '#C5AD6D', '#A68D52', '#99824A'], 97);
  drawTilePixels(ctx, TileIndex.DIRT_PATH_SIDE, (x, y) => {
    if (y < 2) return hash2D(x, y, 97) > 0.5 ? '#B89F62' : '#A68D52';
    return hash2D(x, y, 99) > 0.5 ? '#866043' : '#6E4B33';
  });
  paintNoisy(TileIndex.COARSE_DIRT, ['#684932', '#7D573B', '#8C6242', '#78736E'], 101);
  drawTilePixels(ctx, TileIndex.FARMLAND, (x, y) => {
    return y % 4 === 0 || y % 4 === 1 ? '#4E321D' : '#694429';
  });

  // Mineral, Nether & Special blocks
  paintNoisy(TileIndex.OBSIDIAN, ['#120B1C', '#1C112B', '#27193A', '#3B2854'], 103);
  paintNoisy(TileIndex.NETHERRACK, ['#5E2121', '#732B2B', '#8A3636', '#4D1919'], 107);
  paintBricks(TileIndex.NETHER_BRICKS, ['#381C22', '#44232A', '#2D151A'], '#1F0F12', 109);
  paintNoisy(TileIndex.BASALT, ['#3E3E44', '#4B4B52', '#5A5A63', '#34343A'], 113);
  paintMetalBlock(TileIndex.QUARTZ_BLOCK, '#FAF6EE', '#ECE6DB', '#D8D0C2', '#C9C0B0');
  paintNoisy(TileIndex.AMETHYST_BLOCK, ['#7B4BB3', '#9661D1', '#B384EB', '#663B99'], 127);
  paintMetalBlock(TileIndex.GOLD_BLOCK, '#FFF18A', '#F5CB42', '#D49E1E', '#B58010');
  paintMetalBlock(TileIndex.IRON_BLOCK, '#F5F5F5', '#DCDCDC', '#B8B8B8', '#999999');
  paintMetalBlock(TileIndex.EMERALD_BLOCK, '#7EF5AC', '#2BD974', '#16A352', '#0D783B');
  paintMetalBlock(TileIndex.LAPIS_BLOCK, '#4A7FF0', '#2452C4', '#16358A', '#0E2461');
  paintMetalBlock(TileIndex.REDSTONE_BLOCK, '#F04A4A', '#BA2222', '#8A1414', '#630B0B');
  paintMetalBlock(TileIndex.COPPER_BLOCK, '#E8926E', '#C46F4E', '#9C5033', '#7A3B24');

  // Wood, Village & Farm blocks
  paintLogSide(TileIndex.SPRUCE_LOG_SIDE, ['#362413', '#422D19', '#4F361F', '#5C4026'], 131);
  paintLogTop(TileIndex.SPRUCE_LOG_TOP, '#362413', ['#7D5836', '#5C4026']);
  paintPlanks(TileIndex.SPRUCE_PLANKS, ['#6B4B2B', '#7A5633', '#876039'], '#52381E', 137);
  paintNoisy(TileIndex.SPRUCE_LEAVES, ['#28452B', '#335737', '#3E6942', '#213823'], 139);
  paintLogSide(TileIndex.DARK_OAK_LOG_SIDE, ['#2B1D10', '#362516', '#422E1C', '#4D3621'], 149);
  paintLogTop(TileIndex.DARK_OAK_LOG_TOP, '#2B1D10', ['#593B22', '#422E1C']);
  paintPlanks(TileIndex.DARK_OAK_PLANKS, ['#3D2614', '#4A2F19', '#57381E'], '#2B1A0D', 151);

  // Bookshelf
  drawTilePixels(ctx, TileIndex.BOOKSHELF, (x, y) => {
    if (y === 0 || y === 1 || y === 7 || y === 8 || y === 14 || y === 15) {
      return hash2D(x, y, 157) > 0.5 ? '#A67C4E' : '#8F683D';
    }
    const bookColors = ['#A82828', '#2E5DA8', '#3B8A42', '#C99B2E', '#7E3FA0', '#B85C2E'];
    if (x === 0 || x === 15) return '#6B4B28';
    const b = Math.floor((x + (y > 8 ? 3 : 0)) / 2);
    if ((x + (y > 8 ? 3 : 0)) % 2 === 0 && (y === 2 || y === 9)) return '#302218';
    return bookColors[b % bookColors.length];
  });
  // Hay Bale
  drawTilePixels(ctx, TileIndex.HAY_BALE_TOP, (x, y) => {
    return hash2D(x, y, 163) > 0.5 ? '#DFC044' : '#C7A52C';
  });
  drawTilePixels(ctx, TileIndex.HAY_BALE_SIDE, (x, y) => {
    if (y === 4 || y === 11) return '#A82E26';
    return x % 2 === 0 ? '#DFC044' : '#C4A22A';
  });
  // Barrel
  drawTilePixels(ctx, TileIndex.BARREL_TOP, (x, y) => {
    const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (r >= 6.5) return '#4A4D52';
    if (x % 4 === 0) return '#5C4024';
    return '#8A633C';
  });
  drawTilePixels(ctx, TileIndex.BARREL_SIDE, (x, y) => {
    if (y === 3 || y === 12) return '#4E5258';
    if (x % 3 === 0) return '#5C4024';
    return '#876038';
  });
  // Lantern (transparent cutout sprite)
  drawTileGrid(
    ctx,
    TileIndex.LANTERN,
    [
      '.......II.......',
      '........I.......',
      '.......II.......',
      '.....IIIIII.....',
      '....IIIIIIII....',
      '....IYYYYYYI....',
      '....IYWWGGYI....',
      '....IYWWGGYI....',
      '....IYGGGGYI....',
      '....IYGGGGYI....',
      '....IYYYYYYI....',
      '....IIIIIIII....',
      '.....IIIIII.....',
      '................',
      '................',
      '................',
    ],
    { I: '#3C424D', Y: '#FFAD33', W: '#FFF4C2', G: '#FFD166' }
  );
  // Iron Bars (transparent cutout)
  drawTilePixels(ctx, TileIndex.IRON_BARS, (x, y) => {
    if (x === 2 || x === 3 || x === 7 || x === 8 || x === 12 || x === 13 || y === 2 || y === 13) {
      return (x + y) % 2 === 0 ? '#9AA0A8' : '#6A707A';
    }
    return 'rgba(0,0,0,0)';
  });
  // Fix transparent clears for Iron Bars
  {
    const col = TileIndex.IRON_BARS % ATLAS_TILES_PER_ROW;
    const row = Math.floor(TileIndex.IRON_BARS / ATLAS_TILES_PER_ROW);
    ctx.clearRect(col * TILE_PX, row * TILE_PX, TILE_PX, TILE_PX);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x === 2 || x === 3 || x === 7 || x === 8 || x === 12 || x === 13 || y === 2 || y === 13) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#AEB4BC' : '#676E78';
          ctx.fillRect(col * TILE_PX + x, row * TILE_PX + y, 1, 1);
        }
      }
    }
  }
  // Pumpkin & Jack o'Lantern
  drawTilePixels(ctx, TileIndex.PUMPKIN_TOP, (x, y) => {
    if (x >= 7 && x <= 8 && y >= 7 && y <= 8) return '#59411F';
    return Math.abs(x - 7.5) < 3 && Math.abs(y - 7.5) < 3 ? '#C26E1A' : '#DF8322';
  });
  drawTilePixels(ctx, TileIndex.PUMPKIN_SIDE, (x, y) => {
    return x % 4 === 0 ? '#B86114' : y === 0 || y === 15 ? '#C46C18' : '#E08220';
  });
  drawTilePixels(ctx, TileIndex.JACK_O_LANTERN, (x, y) => {
    if ((y >= 4 && y <= 6 && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12))) ||
        (y === 8 && x >= 7 && x <= 8) ||
        (y >= 10 && y <= 12 && x >= 3 && x <= 12 && ((y === 11) || x % 2 === 0))) {
      return (x + y) % 2 === 0 ? '#FFF3A8' : '#FFC43D';
    }
    return x % 4 === 0 ? '#B86114' : '#E08220';
  });
  // Melon
  drawTilePixels(ctx, TileIndex.MELON_TOP, (x, y) => {
    return hash2D(x, y, 173) > 0.5 ? '#659B34' : '#79B342';
  });
  drawTilePixels(ctx, TileIndex.MELON_SIDE, (x, y) => {
    return x % 4 === 0 ? '#4D7D25' : (y + x) % 5 === 0 ? '#86BD4C' : '#659B34';
  });
  // TNT
  drawTilePixels(ctx, TileIndex.TNT_TOP, (x, y) => {
    return hash2D(x, y, 179) > 0.45 ? '#C9382E' : '#E0E0E0';
  });
  drawTilePixels(ctx, TileIndex.TNT_SIDE, (x, y) => {
    if (y >= 5 && y <= 10) {
      if (y >= 6 && y <= 9 && ((x >= 2 && x <= 4 && y === 6) || x === 3 || (x === 6 || x === 9) || (x === 7 && y === 7) || (x === 8 && y === 8) || (x >= 11 && x <= 13 && y === 6) || x === 12)) {
        return '#1A1A1A';
      }
      return '#F2F2F2';
    }
    return x % 2 === 0 ? '#D43A2F' : '#B52A21';
  });
  // Wheat Crop (transparent cutout)
  drawTileGrid(
    ctx,
    TileIndex.WHEAT_CROP,
    [
      '................',
      '..Y...Y...Y..Y..',
      '..Y...Y...Y..Y..',
      '.LY..LY..LY.LY..',
      '..Y...Y...Y..Y..',
      '.LY..GY..LY.GY..',
      '..G...G...G..G..',
      '..G..LG...G.LG..',
      '..G...G...G..G..',
      '.LG...G..LG..G..',
      '..G...G...G..G..',
      '..G...G...G..G..',
      '.GG..GG..GG.GG..',
      '..G...G...G..G..',
      '..G...G...G..G..',
      '..G...G...G..G..',
    ],
    { Y: '#F2C94C', L: '#D9B13B', G: '#6B9E38' }
  );
  // Village Bell
  drawTilePixels(ctx, TileIndex.BELL, (x, y) => {
    if (y <= 2) return '#6B4B2B';
    if (x >= 4 && x <= 11 && y >= 3 && y <= 12) {
      if (y === 12 || x === 4 || x === 11) return '#BA8C1E';
      if (x === 6 || x === 7) return '#FFF099';
      return '#F2C94C';
    }
    if (y === 13 && x >= 3 && x <= 12) return '#D9A726';
    return '#8A633C';
  });

  // Bamboo Stalk
  drawTilePixels(ctx, TileIndex.BAMBOO, (x, y) => {
    const joint = y === 4 || y === 11;
    if (x < 3 || x > 12) return joint ? '#3F6E20' : '#4C8228';
    if (joint) return '#487A24';
    const n = hash2D(x, y, 191);
    if (x === 5 || x === 6) return n > 0.4 ? '#8DC949' : '#78B53A';
    return n > 0.55 ? '#6CA832' : '#589428';
  });

  // Moss Block
  drawTilePixels(ctx, TileIndex.MOSS_BLOCK, (x, y) => {
    const n = hash2D(x, y, 193);
    if (n > 0.78) return '#74B03C';
    if (n > 0.48) return '#5D9131';
    if (n > 0.2) return '#4D7C28';
    return '#3D6320';
  });

  // Crimson Terracotta
  drawTilePixels(ctx, TileIndex.RED_TERRACOTTA, (x, y) => {
    const band = (y + Math.floor(Math.sin(x * 0.45) * 0.8)) % 6;
    const n = hash2D(x, y, 197);
    if (band === 0) return n > 0.45 ? '#8B2E22' : '#78251B';
    if (band === 3) return n > 0.5 ? '#B8503D' : '#A64232';
    return n > 0.5 ? '#9E3E2F' : '#8F3628';
  });

  // Magma Block (glowing lava fissures)
  drawTilePixels(ctx, TileIndex.MAGMA_BLOCK, (x, y) => {
    const crack =
      Math.abs(((x * 3 + y * 5) % 11) - 5) <= 0.8 ||
      Math.abs(((x * 7 - y * 3 + 40) % 13) - 6) <= 0.7;
    const n = hash2D(x, y, 199);
    if (crack) {
      return n > 0.65 ? '#FFDF4D' : n > 0.3 ? '#FF7B1F' : '#D93B0F';
    }
    return n > 0.6 ? '#4A2B24' : n > 0.3 ? '#361E19' : '#261411';
  });

  // Prismarine (deep sea-teal mosaic)
  drawTilePixels(ctx, TileIndex.PRISMARINE, (x, y) => {
    const crack = (x + y * 2) % 7 === 0 || (x * 2 - y + 32) % 9 === 0;
    const n = hash2D(x, y, 211);
    if (crack) return '#396E6C';
    if (n > 0.75) return '#7ED4C2';
    if (n > 0.42) return '#5BA89B';
    return '#4A8E86';
  });

  // Brain Coral Block
  drawTilePixels(ctx, TileIndex.CORAL_BLOCK, (x, y) => {
    const wave = Math.sin(x * 0.9 + Math.cos(y * 0.8) * 1.4);
    const n = hash2D(x, y, 223);
    if (wave > 0.45) return n > 0.5 ? '#F28AB8' : '#E36FA1';
    if (wave < -0.45) return '#9E3462';
    return n > 0.5 ? '#CF5287' : '#BD4276';
  });

  // Sea Lantern
  drawTilePixels(ctx, TileIndex.SEA_LANTERN, (x, y) => {
    const border = x <= 1 || x >= 14 || y <= 1 || y >= 14;
    if (border) return (x + y) % 2 === 0 ? '#79B3AB' : '#96C9C2';
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d < 3.4) return '#F2FFFD';
    if (d < 5.6) return '#C9F5EE';
    return '#A6E0D7';
  });

  // Fire — vibrant flickering flame cutout
  drawTilePixels(ctx, TileIndex.FIRE, (x, y) => {
    const cx = 7.5;
    const dx = Math.abs(x - cx);
    const height = 15 - y;
    const sway = Math.sin(x * 1.15 + 0.6) * 2.2 + Math.cos(x * 0.6) * 1.2;
    const maxW = 7.8 - height * 0.36;
    if (y < 2 || dx > maxW + Math.max(0, sway * 0.4)) {
      // Extra jagged tongue tips
      const tongue = (x === 3 || x === 7 || x === 12) && y >= 2 && y <= 8;
      if (!tongue) return 'rgba(0,0,0,0)';
    }
    if (height <= 3 && dx < 3.6) return '#FFF6B0';
    if (height <= 6 && dx < 4.5) return '#FFD43B';
    if (height <= 10) return (x + y) % 2 === 0 ? '#FF8A1C' : '#FF6610';
    return '#DC2626';
  });

  // Nether Portal — glowing swirling violet energy
  drawTilePixels(ctx, TileIndex.NETHER_PORTAL, (x, y) => {
    const swirl = Math.sin((x - 7.5) * 0.7 + (y - 7.5) * 0.55) + Math.cos(Math.hypot(x - 7.5, y - 7.5) * 1.1);
    if (swirl > 0.75) return 'rgba(224, 152, 255, 0.92)';
    if (swirl > 0.1) return 'rgba(168, 85, 247, 0.88)';
    if (swirl > -0.6) return 'rgba(118, 34, 198, 0.85)';
    return 'rgba(72, 16, 138, 0.86)';
  });

  // Anvil Side — classic forged dark iron anvil silhouette
  drawTilePixels(ctx, TileIndex.ANVIL_SIDE, (x, y) => {
    const border = x === 0 || x === 15 || y === 0 || y === 15;
    if (y >= 1 && y <= 5) {
      if (x >= 1 && x <= 14) {
        if (y === 1) return '#6B7280';
        if (y === 5) return '#1F242B';
        return (x + y) % 5 === 0 ? '#4B5563' : '#374151';
      }
      return '#111827';
    }
    if (y >= 6 && y <= 10) {
      if (x >= 5 && x <= 10) return x === 5 || x === 10 ? '#1F2937' : '#2B313B';
      return '#14181F';
    }
    if (y >= 11 && y <= 14 && x >= 2 && x <= 13) {
      return y === 11 ? '#4B5563' : y === 14 ? '#111827' : '#2B313B';
    }
    return border ? '#111827' : '#1B2028';
  });

  // Anvil Top — forged iron face plate with worn hammer shine
  drawTilePixels(ctx, TileIndex.ANVIL_TOP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#1F242B';
    if (x === 1 || y === 1 || x === 14 || y === 14) return '#374151';
    if (y >= 4 && y <= 11 && x >= 3 && x <= 12) {
      const h = hash2D(x, y, 71);
      if (h > 0.82) return '#6B7280';
      if (h < 0.16) return '#272E38';
      return '#4B5563';
    }
    return '#303640';
  });

  // Ruby Block — faceted glowing crimson gem block
  drawTilePixels(ctx, TileIndex.RUBY_BLOCK, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#7F1D1D';
    if (x === 1 || y === 1 || x === 14 || y === 14) return '#BE123C';
    if ((x === 2 && y >= 2 && y <= 12) || (y === 2 && x >= 2 && x <= 12)) return '#FB7185';
    if (x >= 5 && x <= 8 && y >= 5 && y <= 8 && x + y <= 12) return '#FDA4AF';
    const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
    if (d < 4) return '#F43F5E';
    return hash2D(x, y, 81) > 0.55 ? '#E11D48' : '#C81E3A';
  });

  // Sapphire Block — deep faceted royal blue crystal block
  drawTilePixels(ctx, TileIndex.SAPPHIRE_BLOCK, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#1E3A8A';
    if (x === 1 || y === 1 || x === 14 || y === 14) return '#1D4ED8';
    if ((x === 2 && y >= 2 && y <= 12) || (y === 2 && x >= 2 && x <= 12)) return '#60A5FA';
    if (x >= 5 && x <= 8 && y >= 5 && y <= 8 && x + y <= 12) return '#BFDBFE';
    const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
    if (d < 4) return '#3B82F6';
    return hash2D(x, y, 82) > 0.55 ? '#2563EB' : '#1E40AF';
  });

  // Netherite Block — heavy dark stamped alloy plates
  drawTilePixels(ctx, TileIndex.NETHERITE_BLOCK, (x, y) => {
    const seam = x === 0 || y === 0 || x === 15 || y === 15;
    if (seam) return '#272226';
    if (x === 1 || y === 1) return '#5E5358';
    if (x === 14 || y === 14) return '#322B2F';
    const inner = x >= 4 && x <= 11 && y >= 4 && y <= 11;
    if (inner && (x === 4 || x === 11 || y === 4 || y === 11)) return '#2E272B';
    const h = hash2D(x, y, 83);
    if (h > 0.8) return '#574C51';
    if (h < 0.2) return '#352E32';
    return '#443B3F';
  });

  // Emerald Bricks — gleaming cut emerald masonry
  drawTilePixels(ctx, TileIndex.EMERALD_BRICKS, (x, y) => {
    const row = Math.floor(y / 4);
    const mortarY = y % 4 === 0;
    const offset = row % 2 === 0 ? 0 : 4;
    const mortarX = (x + offset) % 8 === 0;
    if (mortarY || mortarX) return '#14532D';
    if (y % 4 === 1) return '#4ADE80';
    if (y % 4 === 3) return '#16A34A';
    return hash2D(x, y, 84) > 0.6 ? '#22C55E' : '#19B854';
  });

  // Gilded Blackstone — volcanic charcoal rock inlaid with bright gold chunks
  drawTilePixels(ctx, TileIndex.GILDED_BLACKSTONE, (x, y) => {
    const h = hash2D(x, y, 85);
    const g = hash2D(Math.floor(x / 2), Math.floor(y / 2), 185);
    if (g > 0.78 && h > 0.25) {
      if (h > 0.75) return '#FEF08A';
      if (h > 0.5) return '#FACC15';
      return '#CA8A04';
    }
    if (h > 0.78) return '#3F3A44';
    if (h < 0.25) return '#18161C';
    return '#27232B';
  });

  // Crying Obsidian — deep obsidian cracked with glowing magenta-violet tears
  drawTilePixels(ctx, TileIndex.CRYING_OBSIDIAN, (x, y) => {
    const h = hash2D(x, y, 86);
    const tear =
      (x === 3 && y >= 2 && y <= 11) ||
      (x === 11 && y >= 5 && y <= 14) ||
      (y === 6 && x >= 5 && x <= 9) ||
      (x === 7 && y >= 1 && y <= 4) ||
      (x === 8 && y >= 10 && y <= 13);
    if (tear) return h > 0.45 ? '#C084FC' : '#9333EA';
    if (h > 0.85) return '#581C87';
    if (h > 0.6) return '#2E1847';
    if (h < 0.25) return '#0F0A1A';
    return '#1E122E';
  });

  // Basalt Bricks — crisp dark-slate Nether fortress bricks
  drawTilePixels(ctx, TileIndex.BASALT_BRICKS, (x, y) => {
    const row = Math.floor(y / 4);
    const mortarY = y % 4 === 0;
    const offset = row % 2 === 0 ? 0 : 4;
    const mortarX = (x + offset) % 8 === 0;
    if (mortarY || mortarX) return '#27272E';
    if (y % 4 === 1) return '#6B6B76';
    if (y % 4 === 3) return '#3F3F48';
    return hash2D(x, y, 87) > 0.5 ? '#54545E' : '#4B4B55';
  });

  // Ancient Debris — dark bronze spiral plate buried in ash
  drawTilePixels(ctx, TileIndex.ANCIENT_DEBRIS, (x, y) => {
    const dist = Math.hypot(x - 7.5, y - 7.5);
    const ring = Math.sin(dist * 1.45);
    if (ring > 0.55) return '#A1725D';
    if (ring > 0.1) return '#7C5343';
    if (ring > -0.35) return '#583A2F';
    return '#3B2822';
  });

  // Chiseled Quartz — carved ivory temple block with geometric inset
  drawTilePixels(ctx, TileIndex.CHISELED_QUARTZ, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#C6BEB0';
    if (x === 1 || y === 1) return '#FAF7F0';
    const frame = x === 3 || x === 12 || y === 3 || y === 12;
    const inner = x === 6 || x === 9 || y === 6 || y === 9;
    if (frame && x >= 3 && x <= 12 && y >= 3 && y <= 12) return '#CFC7B9';
    if (inner && x >= 6 && x <= 9 && y >= 6 && y <= 9) return '#DCD5C8';
    return '#EFEAE0';
  });

  // Prismarine Bricks — bright oceanic turquoise brick masonry
  drawTilePixels(ctx, TileIndex.PRISMARINE_BRICKS, (x, y) => {
    const row = Math.floor(y / 4);
    const mortarY = y % 4 === 0;
    const offset = row % 2 === 0 ? 0 : 4;
    const mortarX = (x + offset) % 8 === 0;
    if (mortarY || mortarX) return '#286660';
    if (y % 4 === 1) return '#72CBC0';
    return hash2D(x, y, 88) > 0.5 ? '#4FAEA3' : '#40978E';
  });

  // Dark Prismarine — deep sea-green criss-cross monument tiles
  drawTilePixels(ctx, TileIndex.DARK_PRISMARINE, (x, y) => {
    const grid = x % 4 === 0 || y % 4 === 0;
    if (grid) return '#1B3D38';
    const diag = (x + y) % 8 === 0 || (x - y + 16) % 8 === 0;
    if (diag) return '#3D786F';
    return hash2D(x, y, 89) > 0.55 ? '#2E5E57' : '#264E48';
  });

  // Furnace Front — cobblestone housing with glowing embers & dark hearth arch
  drawTilePixels(ctx, TileIndex.FURNACE_FRONT, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#4B5563';
    if (x >= 4 && x <= 11 && y >= 9 && y <= 14) {
      if (y === 14 && x >= 5 && x <= 10) return '#F97316';
      if (y === 13 && (x === 6 || x === 9)) return '#FACC15';
      return '#111827';
    }
    if (x >= 3 && x <= 12 && y >= 3 && y <= 6) {
      if (x >= 4 && x <= 11 && y >= 4 && y <= 5) return '#1F2937';
      return '#374151';
    }
    return hash2D(x, y, 91) > 0.5 ? '#8B9096' : '#73787E';
  });

  // Furnace Side
  drawTilePixels(ctx, TileIndex.FURNACE_SIDE, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#4B5563';
    if (y === 7 || y === 12) return '#595E64';
    return hash2D(x, y, 92) > 0.5 ? '#858A90' : '#6F747A';
  });

  // Furnace Top
  drawTilePixels(ctx, TileIndex.FURNACE_TOP, (x, y) => {
    const border = x <= 1 || x >= 14 || y <= 1 || y >= 14;
    if (border) return '#565C63';
    return hash2D(x, y, 93) > 0.5 ? '#9CA3AF' : '#858B94';
  });

  // Oak Door — classic warm plank door with dark recessed panels & brass handle
  drawTilePixels(ctx, TileIndex.OAK_DOOR, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#5C3D1E';
    if (x >= 11 && x <= 13 && y >= 7 && y <= 8) return '#F59E0B';
    const topPanel = x >= 3 && x <= 6 && y >= 2 && y <= 6;
    const topPanel2 = x >= 9 && x <= 12 && y >= 2 && y <= 6;
    const botPanel = x >= 3 && x <= 12 && y >= 10 && y <= 13;
    if (topPanel || topPanel2 || botPanel) return '#785028';
    return (x + y) % 5 === 0 ? '#A17142' : '#B98A52';
  });

  // Oak Trapdoor — framed wooden slats with iron hinges
  drawTilePixels(ctx, TileIndex.OAK_TRAPDOOR, (x, y) => {
    if (x <= 1 || x >= 14 || y <= 1 || y >= 14) return '#6B4828';
    if ((y === 4 || y === 11) && (x === 2 || x === 13)) return '#94A3B8';
    if ((x === 5 || x === 10) && y >= 3 && y <= 12) return '#4A2E14';
    return y % 3 === 0 ? '#9D7141' : '#B98A52';
  });

  // Boss Altar Side — dark obsidian pillar with glowing violet/gold runes
  drawTilePixels(ctx, TileIndex.BOSS_ALTAR_SIDE, (x, y) => {
    if (y === 0 || y === 15) return '#FACC15';
    if (x === 0 || x === 15) return '#3B2358';
    if (y >= 4 && y <= 11 && x >= 5 && x <= 10) {
      if ((x === 7 || x === 8) && (y === 6 || y === 7 || y === 9)) return '#E879F9';
      if (x === 6 || x === 9 || y === 5 || y === 10) return '#9333EA';
    }
    return hash2D(x, y, 94) > 0.5 ? '#231438' : '#180D29';
  });

  // Boss Altar Top — ornate obsidian star sigil
  drawTilePixels(ctx, TileIndex.BOSS_ALTAR_TOP, (x, y) => {
    const edge = x === 0 || x === 15 || y === 0 || y === 15;
    if (edge) return '#FACC15';
    const dx = Math.abs(x - 7.5);
    const dy = Math.abs(y - 7.5);
    if (dx + dy < 2.6) return '#F5D0FE';
    if (dx + dy < 4.5) return '#C084FC';
    if (Math.abs(dx - dy) < 1.1 && dx < 6) return '#9333EA';
    return hash2D(x, y, 95) > 0.5 ? '#25153D' : '#180D29';
  });

  // Brewing Stand — golden blaze rod over stone tripod base
  drawTilePixels(ctx, TileIndex.BREWING_STAND, (x, y) => {
    if (y >= 13 && x >= 2 && x <= 13) return hash2D(x, y, 96) > 0.5 ? '#6B7280' : '#4B5563';
    if ((x === 7 || x === 8) && y >= 2 && y <= 13) return y < 6 ? '#FDE047' : '#F59E0B';
    if (y === 8 && x >= 4 && x <= 11) return '#D97706';
    if ((x === 4 || x === 11) && y >= 9 && y <= 12) return '#38BDF8';
    return '#1F2937';
  });

  // Iron Rail — wooden ties + gleaming parallel steel rails
  drawTilePixels(ctx, TileIndex.RAIL, (x, y) => {
    if (x === 3 || x === 4 || x === 11 || x === 12) return hash2D(x, y, 97) > 0.5 ? '#CBD5E1' : '#94A3B8';
    if ((y === 2 || y === 6 || y === 10 || y === 14) && x >= 1 && x <= 14) return '#785028';
    return '#3B2F24';
  });

  // Redstone Lever
  drawTilePixels(ctx, TileIndex.LEVER, (x, y) => {
    if (y >= 12 && x >= 4 && x <= 11) return '#6B7280';
    if ((x === 7 || x === 8) && y >= 4 && y <= 12) return '#92400E';
    if (x >= 6 && x <= 9 && y >= 2 && y <= 4) return '#EF4444';
    return '#4B5563';
  });

  // Redstone Lamp (Off)
  drawTilePixels(ctx, TileIndex.REDSTONE_LAMP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#3D2618';
    if (x === 4 || x === 11 || y === 4 || y === 11) return '#4A2E1C';
    return hash2D(x, y, 98) > 0.5 ? '#78482A' : '#633B22';
  });

  // Redstone Lamp (On)
  drawTilePixels(ctx, TileIndex.REDSTONE_LAMP_ON, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#78350F';
    if (x === 4 || x === 11 || y === 4 || y === 11) return '#B45309';
    return hash2D(x, y, 99) > 0.5 ? '#FEF08A' : '#FACC15';
  });

  // Piston Side
  drawTilePixels(ctx, TileIndex.PISTON_SIDE, (x, y) => {
    if (y <= 3) return x % 4 === 0 ? '#85582F' : '#B98A52';
    if (y === 4) return '#374151';
    if (x === 0 || x === 15 || y === 15) return '#4B5563';
    return hash2D(x, y, 100) > 0.5 ? '#9CA3AF' : '#858B94';
  });

  // Piston Top
  drawTilePixels(ctx, TileIndex.PISTON_TOP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#6B4828';
    if (x >= 5 && x <= 10 && y >= 5 && y <= 10) return '#9D7141';
    return y % 3 === 0 ? '#A97843' : '#C2935B';
  });

  // Bounce Pad Top (springy emerald pad with upward chevron ring)
  drawTilePixels(ctx, TileIndex.BOUNCE_PAD_TOP, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#065F46';
    if (x === 1 || x === 14 || y === 1 || y === 14) return '#10B981';
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (d < 2.2) return '#DCFCE7';
    if (d >= 3.2 && d <= 4.6) return '#86EFAC';
    return hash2D(x, y, 101) > 0.45 ? '#22C55E' : '#16A34A';
  });

  // Bounce Pad Side (metallic base + lime spring cushion top)
  drawTilePixels(ctx, TileIndex.BOUNCE_PAD_SIDE, (x, y) => {
    if (y <= 3) return x % 2 === 0 ? '#4ADE80' : '#22C55E';
    if (y === 4 || y === 5) return '#065F46';
    if (y >= 6 && y <= 11 && (x === 3 || x === 4 || x === 11 || x === 12)) return y % 2 === 0 ? '#A7F3D0' : '#10B981';
    if (x === 0 || x === 15 || y === 15) return '#1E293B';
    return hash2D(x, y, 102) > 0.5 ? '#334155' : '#475569';
  });

  // Speed Path Top (dark slate lane with glowing cyan forward chevrons)
  drawTilePixels(ctx, TileIndex.SPEED_PATH_TOP, (x, y) => {
    if (x === 0 || x === 15) return '#0891B2';
    if (x === 1 || x === 14) return '#22D3EE';
    const dist = Math.abs(x - 7.5);
    const chev = (y + Math.floor(dist)) % 6;
    if (chev === 0 || chev === 1) return '#67E8F9';
    return hash2D(x, y, 103) > 0.5 ? '#1E293B' : '#0F172A';
  });

  // Speed Path Side
  drawTilePixels(ctx, TileIndex.SPEED_PATH_SIDE, (x, y) => {
    if (y <= 2) return '#22D3EE';
    if (y === 3) return '#0891B2';
    if (y === 8 && x % 3 !== 0) return '#38BDF8';
    if (x === 0 || x === 15 || y === 15) return '#0F172A';
    return hash2D(x, y, 104) > 0.5 ? '#334155' : '#1E293B';
  });

  // Vibrant Concrete Blocks (matte architectural grain)
  const drawConcrete = (tile: TileIndex, a: string, b: string, c: string, seed: number) => {
    drawTilePixels(ctx, tile, (x, y) => {
      const h = hash2D(x, y, seed);
      if (h > 0.72) return a;
      if (h < 0.24) return c;
      return b;
    });
  };
  drawConcrete(TileIndex.CONCRETE_WHITE, '#F3F4F6', '#E5E7EB', '#D1D5DB', 105);
  drawConcrete(TileIndex.CONCRETE_RED, '#EF4444', '#DC2626', '#B91C1C', 106);
  drawConcrete(TileIndex.CONCRETE_BLUE, '#3B82F6', '#2563EB', '#1D4ED8', 107);
  drawConcrete(TileIndex.CONCRETE_YELLOW, '#FACC15', '#EAB308', '#CA8A04', 108);
  drawConcrete(TileIndex.CONCRETE_GREEN, '#22C55E', '#16A34A', '#15803D', 109);
  drawConcrete(TileIndex.CONCRETE_BLACK, '#334155', '#1F2937', '#111827', 110);

  // Polished Deepslate (crisp beveled dark slate masonry)
  drawTilePixels(ctx, TileIndex.POLISHED_DEEPSLATE, (x, y) => {
    if (x === 0 || y === 0) return '#64748B';
    if (x === 15 || y === 15) return '#1E293B';
    if (x === 1 || y === 1) return '#525C68';
    return hash2D(x, y, 111) > 0.55 ? '#454C56' : '#3A4049';
  });

  // Calcite (pearly veined limestone)
  drawTilePixels(ctx, TileIndex.CALCITE, (x, y) => {
    const vein = Math.abs(Math.sin(x * 0.45 + y * 0.35 + hash2D(x, y, 112) * 0.6));
    if (vein < 0.14) return '#CBD5E1';
    if (hash2D(x, y, 113) > 0.65) return '#F8FAFC';
    return '#EAE7E1';
  });

  // Tuff (earthy volcanic speckled stone)
  drawTilePixels(ctx, TileIndex.TUFF, (x, y) => {
    const h = hash2D(x, y, 114);
    if (h > 0.8) return '#8B8D84';
    if (h > 0.45) return '#6C6D66';
    if (h > 0.18) return '#575852';
    return '#464742';
  });

  // Copper Grate (crisp oxidized industrial copper lattice)
  drawTilePixels(ctx, TileIndex.COPPER_GRATE, (x, y) => {
    const border = x === 0 || x === 15 || y === 0 || y === 15;
    const bar = x === 7 || x === 8 || y === 7 || y === 8;
    const diag = Math.abs((x % 8) - (y % 8)) <= 0 && !border;
    if (border || bar) return hash2D(x, y, 115) > 0.45 ? '#E07A5F' : '#C86646';
    if (diag) return '#B4533C';
    return hash2D(x, y, 116) > 0.5 ? '#264653' : '#1D3540';
  });

  // Cyan Neon Lamp
  drawTilePixels(ctx, TileIndex.NEON_LAMP_CYAN, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#0E7490';
    if (x === 1 || x === 14 || y === 1 || y === 14) return '#06B6D4';
    if (x >= 4 && x <= 11 && y >= 4 && y <= 11) return '#CFFAFE';
    return hash2D(x, y, 117) > 0.45 ? '#67E8F9' : '#22D3EE';
  });

  // Magenta Neon Lamp
  drawTilePixels(ctx, TileIndex.NEON_LAMP_MAGENTA, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#86198F';
    if (x === 1 || x === 14 || y === 1 || y === 14) return '#C026D3';
    if (x >= 4 && x <= 11 && y >= 4 && y <= 11) return '#FAE8FF';
    return hash2D(x, y, 118) > 0.45 ? '#F0ABFC' : '#E879F9';
  });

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

const modIconRegistry = new Map<string, string>();
export type ModBlockFaceKey = 'top' | 'bottom' | 'north' | 'south' | 'east' | 'west';
const modBlockFacesRegistry = new Map<string, Partial<Record<ModBlockFaceKey, string>>>();

export function setModIconDataUrl(itemId: string, dataUrl: string): void {
  modIconRegistry.set(itemId, dataUrl);
  iconCache.delete(itemId as ItemId);
}

export function setModBlockFaces(
  itemId: string,
  faces: Partial<Record<ModBlockFaceKey, string>>
): void {
  modBlockFacesRegistry.set(itemId, faces);
}

export function getModBlockFaces(
  itemId: string
): Partial<Record<ModBlockFaceKey, string>> | null {
  return modBlockFacesRegistry.get(itemId) ?? null;
}

export function clearModIconDataUrls(): void {
  for (const k of modIconRegistry.keys()) {
    iconCache.delete(k as ItemId);
  }
  modIconRegistry.clear();
  modBlockFacesRegistry.clear();
}

export function getModIconDataUrl(itemId: string): string | null {
  return modIconRegistry.get(itemId) ?? null;
}

export function notifyTextureSubscribers(): void {
  textureRevisionCounter++;
  textureReadySubscribers.forEach((cb) => cb());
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

  paint(TileIndex.GRASS_TOP, pack.grassTopOverlay, '#356622');
  paint(TileIndex.GRASS_SIDE, pack.grassSideBase);
  paint(TileIndex.DIRT, pack.dirt);
  paint(TileIndex.STONE, pack.stone);
  paint(TileIndex.COBBLESTONE, pack.cobblestone);
  paint(TileIndex.COAL_ORE, pack.coalOre);
  paint(TileIndex.IRON_ORE, pack.ironOre);
  paint(TileIndex.DIAMOND_ORE, pack.diamondOre);
  paint(TileIndex.OAK_LOG_SIDE, pack.oakLogSide);
  paint(TileIndex.OAK_LOG_TOP, pack.logTop);
  paint(TileIndex.OAK_LEAVES, pack.oakLeaves, '#2C5C1D');
  paint(TileIndex.BIRCH_LEAVES, pack.oakLeaves, '#427528');
  paint(TileIndex.CHERRY_LEAVES, pack.oakLeaves, '#F7A2C0');
  paint(TileIndex.OAK_PLANKS, pack.planks);
  paint(TileIndex.SAND, pack.sand);
  paint(TileIndex.WATER, pack.water);
  // Deepen & solidify web texture pack water so oceans stay rich blue rather than washed-out clear
  {
    const [wx, wy] = paintTileOrigin(TileIndex.WATER);
    const wImg = ctx.getImageData(wx, wy, TILE_PX, TILE_PX);
    const d = wImg.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.round(d[i] * 0.62);
      d[i + 1] = Math.round(d[i + 1] * 0.76);
      d[i + 2] = Math.min(255, Math.round(d[i + 2] * 0.98 + 18));
      d[i + 3] = Math.max(232, Math.min(250, Math.round(d[i + 3] * 1.35 + 90)));
    }
    ctx.putImageData(wImg, wx, wy);
  }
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
  paint(TileIndex.SPRUCE_LOG_SIDE, pack.spruceLogSide);
  paint(TileIndex.SPRUCE_LEAVES, pack.spruceLeaves, '#5E9A62');
  paint(TileIndex.BLUE_LEAVES, pack.oakLeaves, '#58A8F0');
  paint(TileIndex.GRAVEL, pack.gravel);
}

export interface VoxelPbrAtlasSet {
  albedo: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
}

let rawSharedAtlasCanvas: HTMLCanvasElement | null = null;
let sharedAtlasCanvas: HTMLCanvasElement | null = null;
let sharedPbrCanvases: PbrAtlasCanvases | null = null;
let sharedPbrTextures: VoxelPbrAtlasSet | null = null;
let sharedAtlasTexture: THREE.CanvasTexture | null = null;
let activeTexturePackId = 'classic_hd';
const crackTextureEntries: Array<{ canvas: HTMLCanvasElement; tex: THREE.CanvasTexture }> = [];
const decodedItemSprites = new Map<ItemId, ItemPixelSprite>();
let webPackHookInitialized = false;

function parseHexRgb(hex?: string): [number, number, number] {
  if (!hex) return [255, 255, 255];
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [255, 255, 255];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function applyTexturePackTransform(
  srcCanvas: HTMLCanvasElement,
  dstCanvas: HTMLCanvasElement,
  pack: TexturePackDef
): void {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  dstCanvas.width = w;
  dstCanvas.height = h;
  const dCtx = dstCanvas.getContext('2d')!;
  dCtx.clearRect(0, 0, w, h);
  dCtx.drawImage(srcCanvas, 0, 0);

  if (pack.id === 'classic_hd') return;

  const img = dCtx.getImageData(0, 0, w, h);
  const data = img.data;
  const [tr, tg, tb] = parseHexRgb(pack.tintHex);
  const tintMix = pack.tintStrength ?? 0;
  const sat = pack.saturation;
  const con = pack.contrast;
  const bri = pack.brightness;
  const warm = pack.warmth * 28;
  const green = pack.greenShift * 26;
  const grain = pack.grain;
  const bevel = pack.bevel;
  const post = pack.posterize;

  for (let y = 0; y < h; y++) {
    const ty = y & 15;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 8) continue;

      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // Brightness & Contrast
      r = (r - 128) * con + 128;
      g = (g - 128) * con + 128;
      b = (b - 128) * con + 128;
      r *= bri;
      g *= bri;
      b *= bri;

      // Saturation
      const lum = r * 0.299 + g * 0.587 + b * 0.114;
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      b = lum + (b - lum) * sat;

      // Warmth & foliage/emerald balance
      r += warm;
      b -= warm;
      g += green;

      // Optional tint blend
      if (tintMix > 0) {
        r = r + (tr - r) * tintMix;
        g = g + (tg - g) * tintMix;
        b = b + (tb - b) * tintMix;
      }

      // Deterministic micro pixel grain
      if (grain > 0) {
        const hash = (((x * 374761393 + y * 668265263) ^ (x * y)) >>> 0) & 255;
        const n = (hash / 255 - 0.5) * grain;
        r += n;
        g += n;
        b += n;
      }

      // Per-tile crisp bevel border
      if (bevel > 0) {
        const tx = x & 15;
        if (tx === 0 || ty === 0) {
          const boost = bevel * 24;
          r += boost;
          g += boost;
          b += boost;
        } else if (tx === 15 || ty === 15) {
          const shade = bevel * 28;
          r -= shade;
          g -= shade;
          b -= shade;
        }
      }

      // Optional stylized posterization
      if (post >= 3) {
        const step = 255 / (post - 1);
        r = Math.round(r / step) * step;
        g = Math.round(g / step) * step;
        b = Math.round(b / step) * step;
      }

      data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
  }
  dCtx.putImageData(img, 0, 0);
}

function refreshSharedPbr(): void {
  if (!rawSharedAtlasCanvas) return;
  if (!sharedAtlasCanvas) {
    sharedAtlasCanvas = document.createElement('canvas');
  }
  const pack = getTexturePack(activeTexturePackId);
  applyTexturePackTransform(rawSharedAtlasCanvas, sharedAtlasCanvas, pack);
  sharedPbrCanvases = buildPbrAtlasesFromBase(sharedAtlasCanvas, sharedPbrCanvases ?? undefined);
  if (sharedPbrTextures) {
    const filter = pack.smoothFilter ? THREE.LinearFilter : THREE.NearestFilter;
    sharedPbrTextures.albedo.magFilter = filter;
    sharedPbrTextures.albedo.minFilter = filter;
    sharedPbrTextures.albedo.needsUpdate = true;
    sharedPbrTextures.normal.needsUpdate = true;
    sharedPbrTextures.roughness.needsUpdate = true;
    sharedPbrTextures.emissive.needsUpdate = true;
  }
}

export function setActiveTexturePack(packId: string): void {
  if (activeTexturePackId === packId) return;
  activeTexturePackId = packId || 'classic_hd';
  if (!rawSharedAtlasCanvas) return;
  refreshSharedPbr();
  iconCache.clear();
  textureRevisionCounter += 1;
  textureReadySubscribers.forEach((cb) => cb());
}

function initWebTextureSync(): void {
  if (webPackHookInitialized) return;
  webPackHookInitialized = true;

  onWebTexturesReady((pack) => {
    if (!rawSharedAtlasCanvas) {
      rawSharedAtlasCanvas = buildAtlasCanvas();
    }
    applyWebPackToAtlas(rawSharedAtlasCanvas, pack);
    refreshSharedPbr();
    if (sharedAtlasTexture && sharedAtlasTexture !== sharedPbrTextures?.albedo) {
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

function configureAtlasTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createVoxelPbrAtlases(renderer: THREE.WebGLRenderer): VoxelPbrAtlasSet {
  if (!rawSharedAtlasCanvas) {
    rawSharedAtlasCanvas = buildAtlasCanvas();
    const existingPack = getCachedWebTextures();
    if (existingPack) applyWebPackToAtlas(rawSharedAtlasCanvas, existingPack);
  }
  if (!sharedAtlasCanvas) {
    sharedAtlasCanvas = document.createElement('canvas');
  }
  const pack = getTexturePack(activeTexturePackId);
  applyTexturePackTransform(rawSharedAtlasCanvas, sharedAtlasCanvas, pack);
  sharedPbrCanvases = buildPbrAtlasesFromBase(sharedAtlasCanvas, sharedPbrCanvases ?? undefined);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const set: VoxelPbrAtlasSet = {
    albedo: configureAtlasTex(sharedPbrCanvases.albedo, true, maxAniso),
    normal: configureAtlasTex(sharedPbrCanvases.normal, false, maxAniso),
    roughness: configureAtlasTex(sharedPbrCanvases.roughness, false, maxAniso),
    emissive: configureAtlasTex(sharedPbrCanvases.emissive, true, maxAniso),
  };
  if (pack.smoothFilter) {
    set.albedo.magFilter = THREE.LinearFilter;
    set.albedo.minFilter = THREE.LinearFilter;
  }
  sharedPbrTextures = set;
  sharedAtlasTexture = set.albedo;
  initWebTextureSync();
  return set;
}

export function createVoxelAtlasTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  return createVoxelPbrAtlases(renderer).albedo;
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
    case 'wood_sword':
    case 'stone_sword':
    case 'iron_sword':
    case 'gold_sword':
    case 'diamond_sword': {
      const mat = itemId.split('_')[0] as 'wood' | 'stone' | 'iron' | 'gold' | 'diamond';
      const pal = {
        wood: { O: '#3D2711', D: '#5C3D1E', M: '#9A6F3A', H: '#C79B5E', G: '#6E4C27' },
        stone: { O: '#2E3238', D: '#596069', M: '#8D959E', H: '#C6CDD4', G: '#4F555C' },
        iron: { O: '#363C45', D: '#87919E', M: '#CFD6DF', H: '#FFFFFF', G: '#646C77' },
        gold: { O: '#5E3D07', D: '#B87C0E', M: '#F7C939', H: '#FFF4A3', G: '#946109' },
        diamond: { O: '#0E4E48', D: '#1A9C90', M: '#45E6D6', H: '#C8FFF9', G: '#136E66' },
      }[mat];
      return {
        rows: [
          '..............OO',
          '.............OHO',
          '............OHMO',
          '...........OHMDO',
          '..........OHMDO.',
          '.........OHMDO..',
          '........OHMDO...',
          '...OO..OHMDO....',
          '..OGO.OHMDO.....',
          '..OGGOHMDO......',
          '...OGGMDDO......',
          '....WGGGO.......',
          '...WBG.OGO......',
          '..WBO...OO......',
          '.OBO............',
          '.OO.............',
        ],
        palette: { ...pal, W: '#B07B40', B: '#694420' },
      };
    }
    case 'wood_pickaxe':
    case 'stone_pickaxe':
    case 'iron_pickaxe':
    case 'gold_pickaxe':
    case 'diamond_pickaxe': {
      const mat = itemId.split('_')[0] as 'wood' | 'stone' | 'iron' | 'gold' | 'diamond';
      const pal = {
        wood: { O: '#3D2711', H: '#D6AA70', M: '#A37640', S: '#6E4C27' },
        stone: { O: '#2A2E33', H: '#CFD5DC', M: '#8C949E', S: '#5B616A' },
        iron: { O: '#363C45', H: '#FFFFFF', M: '#D2D8E0', S: '#8B94A0' },
        gold: { O: '#5E3D07', H: '#FFF6AB', M: '#F6C83A', S: '#B87C0E' },
        diamond: { O: '#0E4E48', H: '#C9FFFA', M: '#44E5D6', S: '#1D9E92' },
      }[mat];
      return {
        rows: [
          '................',
          '....OOOOOOO.....',
          '...OHHMMMMOO....',
          '..OHMMHSSMMMO...',
          '..OOS...OOSMMO..',
          '.........OWBMO..',
          '........OWBS.MO.',
          '.......OWB...MO.',
          '......OWB....OO.',
          '.....OWB........',
          '....OWB.........',
          '...OWB..........',
          '..OWB...........',
          '.OBO............',
          '.OO.............',
          '................',
        ],
        palette: { ...pal, W: '#B8844C', B: '#6E4924' },
      };
    }
    case 'wood_axe':
    case 'stone_axe':
    case 'iron_axe':
    case 'gold_axe':
    case 'diamond_axe': {
      const mat = itemId.split('_')[0] as 'wood' | 'stone' | 'iron' | 'gold' | 'diamond';
      const pal = {
        wood: { O: '#3D2711', H: '#D6AA70', M: '#A37640', S: '#6E4C27' },
        stone: { O: '#2A2E33', H: '#CFD5DC', M: '#8C949E', S: '#5B616A' },
        iron: { O: '#363C45', H: '#FFFFFF', M: '#D2D8E0', S: '#8B94A0' },
        gold: { O: '#5E3D07', H: '#FFF6AB', M: '#F6C83A', S: '#B87C0E' },
        diamond: { O: '#0E4E48', H: '#C9FFFA', M: '#44E5D6', S: '#1D9E92' },
      }[mat];
      return {
        rows: [
          '................',
          '.....OOOOOO.....',
          '....OHHMMMOO....',
          '...OHHMMSSMMO...',
          '...OHMMSSWBMO...',
          '...OHMMSOWBSO...',
          '....OOSOWB.OO...',
          '......OWB.......',
          '.....OWB........',
          '....OWB.........',
          '...OWB..........',
          '..OWB...........',
          '.OWB............',
          '.OBO............',
          '.OO.............',
          '................',
        ],
        palette: { ...pal, W: '#B8844C', B: '#6E4924' },
      };
    }
    case 'wood_shovel':
    case 'stone_shovel':
    case 'iron_shovel':
    case 'diamond_shovel': {
      const mat = itemId.split('_')[0] as 'wood' | 'stone' | 'iron' | 'diamond';
      const pal = {
        wood: { O: '#3D2711', H: '#D6AA70', M: '#A37640', S: '#6E4C27' },
        stone: { O: '#2A2E33', H: '#CFD5DC', M: '#8C949E', S: '#5B616A' },
        iron: { O: '#363C45', H: '#FFFFFF', M: '#D2D8E0', S: '#8B94A0' },
        diamond: { O: '#0E4E48', H: '#C9FFFA', M: '#44E5D6', S: '#1D9E92' },
      }[mat];
      return {
        rows: [
          '................',
          '..........OOOO..',
          '.........OHHMO..',
          '........OHHMMO..',
          '........OMMSSO..',
          '........OSSSO...',
          '.......OWBOO....',
          '......OWB.......',
          '.....OWB........',
          '....OWB.........',
          '...OWB..........',
          '..OWB...........',
          '.OWB............',
          '.OBO............',
          '.OO.............',
          '................',
        ],
        palette: { ...pal, W: '#B8844C', B: '#6E4924' },
      };
    }
    case 'iron_helmet':
    case 'gold_helmet':
    case 'diamond_helmet': {
      const mat = itemId.split('_')[0] as 'iron' | 'gold' | 'diamond';
      const pal = {
        iron: { O: '#2C323B', H: '#FFFFFF', M: '#CDD4DD', S: '#86909E', D: '#565E69' },
        gold: { O: '#573906', H: '#FFF6AD', M: '#F7C939', S: '#C28412', D: '#8A5B09' },
        diamond: { O: '#0D4A45', H: '#C9FFFA', M: '#44E5D6', S: '#1EA69A', D: '#117068' },
      }[mat];
      return {
        rows: [
          '................',
          '................',
          '....OOOOOOOO....',
          '...OHHHMMMMMO...',
          '..OHMMHHHHMMMO..',
          '..OMMMMSMMMMDO..',
          '..OMMDOOOODMDO..',
          '..OMSO....OSDO..',
          '..OSDO....OSDO..',
          '..OSDO....OSDO..',
          '..OOO......OOO..',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: pal,
      };
    }
    case 'iron_chestplate':
    case 'gold_chestplate':
    case 'diamond_chestplate': {
      const mat = itemId.split('_')[0] as 'iron' | 'gold' | 'diamond';
      const pal = {
        iron: { O: '#2C323B', H: '#FFFFFF', M: '#CDD4DD', S: '#86909E', D: '#565E69' },
        gold: { O: '#573906', H: '#FFF6AD', M: '#F7C939', S: '#C28412', D: '#8A5B09' },
        diamond: { O: '#0D4A45', H: '#C9FFFA', M: '#44E5D6', S: '#1EA69A', D: '#117068' },
      }[mat];
      return {
        rows: [
          '................',
          '.OOOO......OOOO.',
          'OHHHMO....OMHHHO',
          'OHMMMOOOOOOMMMHO',
          'OMMMHMMMMMMHMMMO',
          'OSSMMHHMMHHMMSSO',
          '.OOMMMSSSSMMMOO.',
          '..OMMMDDDDMMMO..',
          '..OMMMSSSSMMMO..',
          '..OMMMMMMMMMMO..',
          '..OSSMMMMMMSSO..',
          '..ODSSSOOSSSSO..',
          '...ODDDDDDDDO...',
          '....OOOOOOOO....',
          '................',
          '................',
        ],
        palette: pal,
      };
    }
    case 'iron_leggings':
    case 'gold_leggings':
    case 'diamond_leggings': {
      const mat = itemId.split('_')[0] as 'iron' | 'gold' | 'diamond';
      const pal = {
        iron: { O: '#2C323B', H: '#FFFFFF', M: '#CDD4DD', S: '#86909E', D: '#565E69' },
        gold: { O: '#573906', H: '#FFF6AD', M: '#F7C939', S: '#C28412', D: '#8A5B09' },
        diamond: { O: '#0D4A45', H: '#C9FFFA', M: '#44E5D6', S: '#1EA69A', D: '#117068' },
      }[mat];
      return {
        rows: [
          '................',
          '..OOOOOOOOOOOO..',
          '..OHHHHMMMMHMO..',
          '..OMMMSSSSMMMO..',
          '..OMMDOOODMMMO..',
          '..OMMO....OMMO..',
          '..OHMO....OMSO..',
          '..OMMO....OMSO..',
          '..OMSO....OSDO..',
          '..OMSO....OSDO..',
          '..OSSO....OSSO..',
          '..ODDO....ODDO..',
          '...OO......OO...',
          '................',
          '................',
          '................',
        ],
        palette: pal,
      };
    }
    case 'iron_boots':
    case 'gold_boots':
    case 'diamond_boots': {
      const mat = itemId.split('_')[0] as 'iron' | 'gold' | 'diamond';
      const pal = {
        iron: { O: '#2C323B', H: '#FFFFFF', M: '#CDD4DD', S: '#86909E', D: '#565E69' },
        gold: { O: '#573906', H: '#FFF6AD', M: '#F7C939', S: '#C28412', D: '#8A5B09' },
        diamond: { O: '#0D4A45', H: '#C9FFFA', M: '#44E5D6', S: '#1EA69A', D: '#117068' },
      }[mat];
      return {
        rows: [
          '................',
          '................',
          '................',
          '................',
          '..OOOO....OOOO..',
          '..OHMO....OMHO..',
          '..OMMO....OMMO..',
          '..OMSO....OSMO..',
          '.OOMSO....OSDOO.',
          'OHMSSO....OSSDDO',
          'OSSSSO....ODSSDO',
          'ODDDDO....ODDDDO',
          '.OOOO......OOOO.',
          '................',
          '................',
          '................',
        ],
        palette: pal,
      };
    }
    case 'apple':
      return {
        rows: [
          '........OO......',
          '.......OLLO.....',
          '........OTO.....',
          '.....OOOOO......',
          '...OORRRMMOO....',
          '..ORHHHMRRRRO...',
          '..ORHHMRRRRRDO..',
          '..ORMRRRRRRRDO..',
          '..ORRRRRRRRRDO..',
          '...ORRRRRRRDO...',
          '...ODRRRRRDDO...',
          '....ODDDODDO....',
          '.....OO..OO.....',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#3D0F0F', R: '#E32B2B', M: '#F75454', H: '#FFC2C2', D: '#A61717', T: '#633B1F', L: '#57B83C' },
      };
    case 'golden_apple':
      return {
        rows: [
          '........OO......',
          '.......OLLO.....',
          '........OTO.....',
          '.....OOOOO......',
          '...OOGGGMMOO....',
          '..OGHHHAGGGGO...',
          '..OGHHAGGGGGDO..',
          '..OGAGGGGGGGDO..',
          '..OGGGGGGGGGDO..',
          '...OGGGGGGGDO...',
          '...ODGGGGGDDO...',
          '....ODDDODDO....',
          '.....OO..OO.....',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#5E3D07', G: '#F6C83A', A: '#FFE46B', M: '#FFD54F', H: '#FFFFCC', D: '#B87C0E', T: '#6B421D', L: '#8CE043' },
        emissiveChars: ['H'],
      };
    case 'bread':
      return {
        rows: [
          '................',
          '................',
          '................',
          '......OOOOOO....',
          '....OOHHLLLLOO..',
          '...OHHLMMLLMMMO.',
          '..OHLMMLMMMMLMDO',
          '.OHLMMMLMMMMLDDO',
          '.OMMMMMMMMMMDDDO',
          '.ODMMDDDDDDMDDO.',
          '..ODDDDDDDDDDO..',
          '...OOOOOOOOOO...',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#4A2B0E', H: '#F2CA7B', L: '#DE9F47', M: '#B87729', D: '#824C14' },
      };
    case 'carrot':
      return {
        rows: [
          '..........OGGO..',
          '.........OGLLGO.',
          '........OOOGGGO.',
          '.......OOMMOGOO.',
          '......OHHMMDO...',
          '.....OHMMMMO....',
          '....OHMMDMDO....',
          '...OMMMMDO......',
          '...ODMMDO.......',
          '..OMMMDO........',
          '..ODDDO.........',
          '.ODDO...........',
          '.OO.............',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#4D2306', H: '#FFBE6B', M: '#F2811D', D: '#BD550E', G: '#2E7D28', L: '#63C447' },
      };
    case 'cooked_beef':
      return {
        rows: [
          '................',
          '................',
          '....OOOOOO......',
          '...OMMMMMMOO....',
          '..OMBBBBBMMMOO..',
          '.OMBBBBHHBMMMDO.',
          '.OBMMBBBBMMMMDDO',
          '.OBMMMMMMMMMDDDO',
          '..ODMMMMMMMDDDO.',
          '...ODDDDDDDDDO..',
          '....OOOOOOOOO...',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#2E110B', B: '#A8573B', H: '#D6997E', M: '#7D3B26', D: '#4F2114' },
      };
    case 'iron_ingot':
    case 'gold_ingot':
    case 'copper_ingot': {
      const mat = itemId.split('_')[0] as 'iron' | 'gold' | 'copper';
      const pal = {
        iron: { O: '#3B424D', H: '#FFFFFF', M: '#D2D8E0', S: '#909AA8', D: '#5F6875' },
        gold: { O: '#5E3D07', H: '#FFF6AB', M: '#F6C83A', S: '#C98A14', D: '#8C5C08' },
        copper: { O: '#4A2414', H: '#FFBCA0', M: '#D97B52', S: '#A34F2E', D: '#6E321B' },
      }[mat];
      return {
        rows: [
          '................',
          '................',
          '................',
          '......OOOOOO....',
          '....OOHHHHMMO...',
          '...OHHMMMMMMMO..',
          '..OOHMMMMMMMSSO.',
          '.OMMMMMSSSSSSDO.',
          '.OMMSSSSSSSSSDO.',
          '.ODDDDDDDDDDDO..',
          '..OOOOOOOOOOO...',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: pal,
      };
    }
    case 'emerald':
      return {
        rows: [
          '................',
          '......OOOO......',
          '.....OHMMMO.....',
          '....OHHMMMDO....',
          '...OHMMMMMDDO...',
          '...OMMMMMMDDO...',
          '...OMMSSSSDDO...',
          '...OSSSSSSDDO...',
          '....OSSSDDDO....',
          '.....ODDDDO.....',
          '......OOOO......',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#0A4722', H: '#A8FFD0', M: '#26DB6F', S: '#169C4C', D: '#0D6B33' },
      };
    case 'lapis_lazuli':
      return {
        rows: [
          '................',
          '.....OOOOOO.....',
          '....OHHMMMMO....',
          '...OHMMMMMMDO...',
          '...OMMMMHMMDO...',
          '..OMMMMMMMMDDO..',
          '..OMSSSMMSSDDO..',
          '...OSSSSSSDDDO..',
          '....ODDDDDDO....',
          '.....OOOOOO.....',
          '................',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#102152', H: '#82B1FF', M: '#2A5BE0', S: '#1D3FA6', D: '#152B73' },
      };
    case 'amethyst_shard':
      return {
        rows: [
          '................',
          '.......OO.......',
          '......OHMO......',
          '.....OHHMDO.....',
          '....OHHMMDDO....',
          '...OHMMMMMDDO...',
          '...OMMMMMSSDDO..',
          '....OMSSSSSDO...',
          '.....OSSSSDO....',
          '......ODDDDO....',
          '.......OOOO.....',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#3D1763', H: '#F2C9FF', M: '#B366F5', S: '#7E35C4', D: '#561E8A' },
      };
    case 'bucket':
      return {
        rows: [
          '................',
          '................',
          '....OOOOOOOO....',
          '...OMHHHHHHMO...',
          '..OMDDSSSSDDMO..',
          '..OOMMSSSSMMOO..',
          '...OHMMMMMMDO...',
          '...OHMMMMMMDO...',
          '...OMMMMMMSDO...',
          '....OMSSSSDO....',
          '....ODDDDDDO....',
          '.....OOOOOO.....',
          '................',
          '................',
          '................',
          '................',
        ],
        palette: { O: '#313740', H: '#FFFFFF', M: '#CFD6DF', S: '#8A93A0', D: '#58606B' },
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
  const modIcon = modIconRegistry.get(itemId);
  if (modIcon) return modIcon;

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
      case 'lantern':
        ctx.drawImage(getTileImageData(TileIndex.LANTERN), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'iron_bars':
        ctx.drawImage(getTileImageData(TileIndex.IRON_BARS), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'wheat_crop':
        ctx.drawImage(getTileImageData(TileIndex.WHEAT_CROP), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'fire':
        ctx.drawImage(getTileImageData(TileIndex.FIRE), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'nether_portal':
        ctx.drawImage(getTileImageData(TileIndex.NETHER_PORTAL), 0, 0, 16, 16, 4, 4, 40, 40);
        break;
      case 'flint_and_steel':
        // Steel striker arch
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(10, 18, 6, 14);
        ctx.fillRect(14, 14, 12, 6);
        ctx.fillRect(14, 30, 10, 5);
        ctx.fillStyle = '#9CA3AF';
        ctx.fillRect(12, 20, 4, 10);
        // Dark flint stone
        ctx.fillStyle = '#374151';
        ctx.fillRect(26, 20, 12, 12);
        ctx.fillStyle = '#1F2937';
        ctx.fillRect(28, 24, 10, 10);
        // Tiny spark
        ctx.fillStyle = '#FFE047';
        ctx.fillRect(24, 14, 4, 4);
        break;
      case 'ruby':
      case 'sapphire': {
        const isRuby = itemId === 'ruby';
        const dark = isRuby ? '#881337' : '#1E3A8A';
        const mid = isRuby ? '#E11D48' : '#2563EB';
        const hi = isRuby ? '#FDA4AF' : '#93C5FD';
        ctx.fillStyle = dark;
        ctx.fillRect(15, 9, 18, 30);
        ctx.fillRect(11, 15, 26, 18);
        ctx.fillStyle = mid;
        ctx.fillRect(16, 12, 16, 24);
        ctx.fillRect(13, 17, 22, 14);
        ctx.fillStyle = hi;
        ctx.fillRect(17, 14, 8, 8);
        ctx.fillRect(22, 22, 5, 5);
        break;
      }
      case 'battleaxe':
        ctx.fillStyle = '#5C3A21';
        for (let i = 0; i < 6; i++) ctx.fillRect(10 + i * 4, 34 - i * 4, 4, 4);
        ctx.fillStyle = '#475569';
        ctx.fillRect(16, 10, 12, 18);
        ctx.fillRect(22, 6, 16, 14);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(18, 12, 8, 12);
        ctx.fillRect(24, 8, 12, 10);
        break;
      case 'warhammer':
        ctx.fillStyle = '#5C3A21';
        for (let i = 0; i < 6; i++) ctx.fillRect(10 + i * 4, 34 - i * 4, 4, 4);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(16, 8, 22, 16);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(18, 10, 18, 12);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(19, 10, 14, 4);
        break;
      case 'katana':
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(10, 32, 6, 6);
        ctx.fillRect(13, 29, 6, 6);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(15, 25, 10, 4);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(19, 21, 5, 5);
        ctx.fillRect(23, 17, 5, 5);
        ctx.fillRect(27, 13, 5, 5);
        ctx.fillRect(31, 9, 5, 5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(33, 6, 4, 4);
        break;
      case 'scythe':
        ctx.fillStyle = '#4C1D95';
        for (let i = 0; i < 7; i++) ctx.fillRect(10 + i * 4, 36 - i * 4, 4, 4);
        ctx.fillStyle = '#7E22CE';
        ctx.fillRect(14, 8, 24, 6);
        ctx.fillRect(8, 12, 10, 6);
        ctx.fillStyle = '#E9D5FF';
        ctx.fillRect(16, 8, 18, 3);
        break;
      case 'trident':
        ctx.fillStyle = '#0F766E';
        for (let i = 0; i < 6; i++) ctx.fillRect(11 + i * 4, 34 - i * 4, 4, 4);
        ctx.fillStyle = '#2DD4BF';
        ctx.fillRect(22, 10, 16, 4);
        ctx.fillRect(32, 6, 4, 18);
        ctx.fillRect(24, 6, 4, 10);
        ctx.fillRect(36, 12, 4, 10);
        ctx.fillStyle = '#CCFBF1';
        ctx.fillRect(32, 6, 2, 6);
        break;
      case 'golden_carrot':
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(28, 8, 10, 6);
        ctx.fillRect(30, 14, 6, 6);
        ctx.fillStyle = '#CA8A04';
        ctx.fillRect(12, 24, 10, 12);
        ctx.fillRect(18, 18, 12, 12);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(14, 24, 6, 8);
        ctx.fillRect(20, 19, 8, 8);
        ctx.fillStyle = '#FEF9C3';
        ctx.fillRect(22, 20, 4, 4);
        break;
      case 'berry_pie':
        ctx.fillStyle = '#B45309';
        ctx.fillRect(8, 22, 32, 14);
        ctx.fillStyle = '#D97706';
        ctx.fillRect(10, 18, 28, 8);
        ctx.fillStyle = '#BE185D';
        ctx.fillRect(12, 20, 24, 6);
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(15, 21, 5, 3);
        ctx.fillRect(26, 22, 5, 3);
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(12, 26, 24, 4);
        break;
      case 'honey_bottle':
        ctx.fillStyle = '#92400E';
        ctx.fillRect(18, 8, 12, 5);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(16, 13, 16, 4);
        ctx.fillRect(13, 17, 22, 20);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(15, 22, 18, 13);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(17, 23, 8, 4);
        break;
      case 'royal_crown':
        ctx.fillStyle = '#CA8A04';
        ctx.fillRect(8, 24, 32, 12);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(8, 14, 6, 18);
        ctx.fillRect(21, 10, 6, 22);
        ctx.fillRect(34, 14, 6, 18);
        ctx.fillRect(10, 22, 28, 10);
        ctx.fillStyle = '#E11D48';
        ctx.fillRect(22, 24, 4, 6);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(12, 26, 4, 4);
        ctx.fillRect(32, 26, 4, 4);
        break;
      case 'anvil':
        ctx.fillStyle = '#1F242B';
        ctx.fillRect(6, 11, 36, 12);
        ctx.fillStyle = '#4B5563';
        ctx.fillRect(8, 13, 32, 4);
        ctx.fillStyle = '#374151';
        ctx.fillRect(8, 17, 32, 4);
        ctx.fillStyle = '#272E38';
        ctx.fillRect(18, 23, 12, 9);
        ctx.fillStyle = '#1F242B';
        ctx.fillRect(10, 32, 28, 7);
        ctx.fillStyle = '#4B5563';
        ctx.fillRect(12, 33, 24, 2);
        break;
      case 'netherite_ingot':
      case 'netherite_scrap':
        ctx.fillStyle = itemId === 'netherite_ingot' ? '#272226' : '#43281C';
        ctx.fillRect(8, 18, 32, 14);
        ctx.fillStyle = itemId === 'netherite_ingot' ? '#52484D' : '#8C5B46';
        ctx.fillRect(10, 15, 28, 14);
        ctx.fillStyle = itemId === 'netherite_ingot' ? '#786C72' : '#B57B63';
        ctx.fillRect(12, 17, 16, 4);
        break;
      case 'gold_nugget':
        ctx.fillStyle = '#CA8A04';
        ctx.fillRect(16, 16, 16, 16);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(18, 14, 12, 14);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(20, 16, 5, 5);
        break;
      case 'rotten_flesh':
        ctx.fillStyle = '#6B3120';
        ctx.fillRect(10, 14, 28, 20);
        ctx.fillStyle = '#8C432D';
        ctx.fillRect(12, 16, 20, 12);
        ctx.fillStyle = '#4D7C0F';
        ctx.fillRect(16, 22, 10, 6);
        ctx.fillRect(26, 18, 6, 4);
        break;
      case 'bow':
        ctx.fillStyle = '#4A2F16';
        ctx.fillRect(12, 6, 8, 4);
        ctx.fillRect(18, 10, 6, 6);
        ctx.fillRect(22, 16, 6, 16);
        ctx.fillRect(18, 32, 6, 6);
        ctx.fillRect(12, 38, 8, 4);
        ctx.fillStyle = '#9C6B3B';
        ctx.fillRect(14, 8, 4, 4);
        ctx.fillRect(20, 12, 4, 6);
        ctx.fillRect(24, 18, 4, 12);
        ctx.fillRect(20, 30, 4, 6);
        ctx.fillRect(14, 36, 4, 4);
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(13, 10, 2, 28);
        break;
      case 'crossbow':
        ctx.fillStyle = '#4B331C';
        ctx.fillRect(12, 26, 20, 6);
        ctx.fillRect(10, 30, 8, 8);
        ctx.fillStyle = '#8B5E34';
        ctx.fillRect(14, 24, 22, 4);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(24, 8, 6, 18);
        ctx.fillRect(16, 10, 10, 5);
        ctx.fillRect(28, 22, 8, 10);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(26, 10, 2, 14);
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(15, 14, 18, 2);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(22, 20, 4, 4);
        break;
      case 'arrow':
        ctx.fillStyle = '#5C3D1E';
        for (let i = 0; i < 6; i++) ctx.fillRect(12 + i * 4, 32 - i * 4, 4, 4);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(30, 8, 10, 4);
        ctx.fillRect(34, 8, 6, 10);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(8, 28, 6, 8);
        ctx.fillRect(12, 34, 8, 6);
        break;
      case 'shield':
        ctx.fillStyle = '#475569';
        ctx.fillRect(11, 7, 26, 34);
        ctx.fillStyle = '#8B5E34';
        ctx.fillRect(14, 10, 20, 28);
        ctx.fillStyle = '#A16E3F';
        ctx.fillRect(16, 12, 7, 24);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(14, 10, 20, 4);
        ctx.fillRect(14, 34, 20, 4);
        ctx.fillRect(14, 22, 20, 4);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(21, 19, 6, 10);
        break;
      case 'spyglass':
        ctx.fillStyle = '#92400E';
        for (let i = 0; i < 6; i++) ctx.fillRect(10 + i * 4, 30 - i * 4, 8, 8);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(14, 26, 8, 8);
        ctx.fillRect(26, 14, 8, 8);
        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(30, 10, 8, 8);
        ctx.fillStyle = '#93C5FD';
        ctx.fillRect(32, 12, 4, 4);
        break;
      case 'fishing_rod':
        ctx.fillStyle = '#6B4226';
        for (let i = 0; i < 6; i++) ctx.fillRect(10 + i * 4, 34 - i * 4, 4, 4);
        ctx.fillStyle = '#A16207';
        ctx.fillRect(10, 32, 6, 6);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(34, 12, 2, 22);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(30, 32, 6, 4);
        ctx.fillRect(30, 29, 2, 4);
        break;
      case 'mace':
        ctx.fillStyle = '#475569';
        ctx.fillRect(10, 30, 6, 8);
        ctx.fillStyle = '#92400E';
        ctx.fillRect(14, 24, 6, 8);
        ctx.fillRect(18, 20, 6, 8);
        ctx.fillStyle = '#334155';
        ctx.fillRect(20, 8, 18, 18);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(22, 10, 14, 14);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(24, 6, 4, 6);
        ctx.fillRect(34, 14, 6, 4);
        ctx.fillRect(26, 12, 6, 6);
        break;
      case 'spear':
        ctx.fillStyle = '#5C3D1E';
        for (let i = 0; i < 6; i++) ctx.fillRect(9 + i * 4, 35 - i * 4, 4, 4);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(29, 7, 11, 5);
        ctx.fillRect(34, 7, 6, 11);
        ctx.fillRect(27, 13, 8, 6);
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(31, 9, 6, 3);
        ctx.fillRect(35, 9, 3, 6);
        break;
      case 'amethyst_staff':
        ctx.fillStyle = '#6B4226';
        for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * 4, 34 - i * 4, 4, 4);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(24, 16, 8, 8);
        ctx.fillStyle = '#7E22CE';
        ctx.fillRect(26, 6, 14, 14);
        ctx.fillStyle = '#C084FC';
        ctx.fillRect(28, 8, 10, 10);
        ctx.fillStyle = '#F5D0FE';
        ctx.fillRect(30, 10, 4, 4);
        break;
      case 'totem_of_undying':
        ctx.fillStyle = '#A16207';
        ctx.fillRect(16, 10, 16, 28);
        ctx.fillRect(8, 18, 32, 8);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(18, 12, 12, 24);
        ctx.fillRect(10, 20, 28, 4);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(20, 14, 8, 6);
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(19, 17, 3, 4);
        ctx.fillRect(26, 17, 3, 4);
        break;
      case 'elytra':
        ctx.fillStyle = '#334155';
        ctx.fillRect(10, 12, 12, 24);
        ctx.fillRect(26, 12, 12, 24);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(12, 14, 8, 20);
        ctx.fillRect(28, 14, 8, 20);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(14, 14, 4, 12);
        ctx.fillRect(30, 14, 4, 12);
        ctx.fillStyle = '#475569';
        ctx.fillRect(20, 10, 8, 8);
        break;
      case 'ender_pearl':
        ctx.fillStyle = '#064E3B';
        ctx.fillRect(12, 12, 24, 24);
        ctx.fillStyle = '#0F766E';
        ctx.fillRect(14, 14, 20, 20);
        ctx.fillStyle = '#14B8A6';
        ctx.fillRect(16, 16, 14, 14);
        ctx.fillStyle = '#5EEAD4';
        ctx.fillRect(18, 16, 6, 6);
        ctx.fillStyle = '#022C22';
        ctx.fillRect(22, 22, 6, 6);
        break;
      case 'fire_charge':
        ctx.fillStyle = '#7C2D12';
        ctx.fillRect(12, 12, 24, 24);
        ctx.fillStyle = '#EA580C';
        ctx.fillRect(14, 14, 20, 20);
        ctx.fillStyle = '#F97316';
        ctx.fillRect(16, 16, 14, 14);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(18, 18, 8, 8);
        ctx.fillStyle = '#FEF9C3';
        ctx.fillRect(20, 20, 4, 4);
        break;
      case 'compass':
        ctx.fillStyle = '#475569';
        ctx.fillRect(10, 10, 28, 28);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(12, 12, 24, 24);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(15, 15, 18, 18);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(22, 17, 4, 8);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(22, 25, 4, 6);
        break;
      case 'clock':
        ctx.fillStyle = '#A16207';
        ctx.fillRect(10, 10, 28, 28);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(12, 12, 24, 24);
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(16, 16, 16, 9);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(16, 25, 16, 7);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(21, 17, 6, 6);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(21, 26, 4, 4);
        break;
      case 'blaze_rod':
        ctx.fillStyle = '#B45309';
        for (let i = 0; i < 6; i++) ctx.fillRect(10 + i * 4, 32 - i * 4, 6, 6);
        ctx.fillStyle = '#F59E0B';
        for (let i = 0; i < 6; i++) ctx.fillRect(11 + i * 4, 33 - i * 4, 4, 4);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(28, 14, 4, 4);
        ctx.fillRect(18, 24, 4, 4);
        break;
      case 'blaze_powder':
        ctx.fillStyle = '#EA580C';
        ctx.fillRect(14, 24, 20, 10);
        ctx.fillRect(18, 18, 12, 8);
        ctx.fillStyle = '#F97316';
        ctx.fillRect(16, 22, 16, 8);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(18, 20, 6, 4);
        ctx.fillRect(26, 26, 4, 4);
        ctx.fillRect(14, 14, 4, 4);
        ctx.fillRect(30, 16, 4, 4);
        break;
      case 'enchanted_golden_apple':
        ctx.fillStyle = '#5C3D1E';
        ctx.fillRect(22, 8, 4, 7);
        ctx.fillStyle = '#A16207';
        ctx.fillRect(12, 14, 24, 24);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(14, 16, 20, 20);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(16, 18, 10, 10);
        ctx.fillStyle = '#E879F9';
        ctx.fillRect(14, 22, 20, 3);
        ctx.fillRect(18, 29, 12, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(17, 19, 4, 4);
        break;
      case 'bone':
        ctx.fillStyle = '#D1D5DB';
        ctx.fillRect(10, 30, 8, 8);
        ctx.fillRect(30, 10, 8, 8);
        ctx.fillStyle = '#F9FAFB';
        for (let i = 0; i < 6; i++) ctx.fillRect(14 + i * 3, 28 - i * 3, 5, 5);
        ctx.fillRect(11, 29, 6, 4);
        ctx.fillRect(13, 33, 5, 4);
        ctx.fillRect(29, 11, 6, 4);
        ctx.fillRect(31, 15, 5, 4);
        break;
      case 'charcoal':
        ctx.fillStyle = '#111827';
        ctx.fillRect(12, 14, 24, 22);
        ctx.fillStyle = '#374151';
        ctx.fillRect(14, 16, 20, 16);
        ctx.fillStyle = '#6B7280';
        ctx.fillRect(16, 18, 8, 6);
        ctx.fillStyle = '#1F2937';
        ctx.fillRect(24, 26, 8, 6);
        break;
      case 'raw_beef':
      case 'cooked_beef': {
        const isCooked = itemId === 'cooked_beef';
        ctx.fillStyle = isCooked ? '#452212' : '#7F1D1D';
        ctx.fillRect(8, 14, 32, 22);
        ctx.fillStyle = isCooked ? '#7C4326' : '#DC2626';
        ctx.fillRect(11, 17, 26, 16);
        ctx.fillStyle = isCooked ? '#A05B35' : '#FCA5A5';
        ctx.fillRect(14, 20, 14, 6);
        break;
      }
      case 'raw_porkchop':
      case 'cooked_porkchop': {
        const isCooked = itemId === 'cooked_porkchop';
        ctx.fillStyle = isCooked ? '#92400E' : '#BE123C';
        ctx.fillRect(10, 12, 28, 24);
        ctx.fillStyle = isCooked ? '#D99B6C' : '#FDA4AF';
        ctx.fillRect(13, 15, 22, 18);
        ctx.fillStyle = '#F3F4F6';
        ctx.fillRect(13, 27, 8, 6);
        break;
      }
      case 'boat':
        ctx.fillStyle = '#5C3D1E';
        ctx.fillRect(6, 20, 36, 16);
        ctx.fillStyle = '#B98A52';
        ctx.fillRect(8, 22, 32, 10);
        ctx.fillStyle = '#785028';
        ctx.fillRect(12, 24, 24, 5);
        break;
      case 'minecart':
        ctx.fillStyle = '#334155';
        ctx.fillRect(6, 16, 36, 20);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(9, 19, 30, 14);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(12, 20, 24, 8);
        break;
      case 'wooden_hoe':
        ctx.fillStyle = '#785028';
        for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * 4, 32 - i * 4, 4, 4);
        ctx.fillStyle = '#B98A52';
        ctx.fillRect(18, 9, 18, 6);
        ctx.fillRect(18, 12, 6, 8);
        break;
      case 'wheat_seeds':
        ctx.fillStyle = '#4D7C0F';
        ctx.fillRect(12, 18, 8, 8);
        ctx.fillRect(26, 24, 8, 8);
        ctx.fillStyle = '#84CC16';
        ctx.fillRect(18, 12, 8, 8);
        ctx.fillRect(20, 26, 8, 8);
        break;
      case 'raw_fish':
      case 'cooked_fish': {
        const cooked = itemId === 'cooked_fish';
        ctx.fillStyle = cooked ? '#92400E' : '#0369A1';
        ctx.fillRect(10, 16, 24, 16);
        ctx.fillRect(32, 14, 8, 20);
        ctx.fillStyle = cooked ? '#F59E0B' : '#38BDF8';
        ctx.fillRect(13, 19, 18, 10);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(14, 21, 3, 3);
        break;
      }
      case 'glass_bottle':
      case 'potion_speed':
      case 'potion_healing':
      case 'potion_fire_res':
      case 'potion_jump':
      case 'potion_regen': {
        const liquid =
          itemId === 'potion_speed' ? '#38BDF8' :
          itemId === 'potion_healing' ? '#F43F5E' :
          itemId === 'potion_fire_res' ? '#FB923C' :
          itemId === 'potion_jump' ? '#4ADE80' :
          itemId === 'potion_regen' ? '#EC4899' : null;
        ctx.fillStyle = '#785028';
        ctx.fillRect(20, 7, 8, 5);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(18, 12, 12, 6);
        ctx.fillRect(12, 18, 24, 20);
        ctx.fillStyle = liquid ?? '#E0F2FE';
        ctx.fillRect(15, liquid ? 21 : 22, 18, 14);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(17, 22, 4, 8);
        break;
      }
      case 'emerald_apple': {
        ctx.fillStyle = '#5C3A21';
        ctx.fillRect(22, 8, 4, 8);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(26, 9, 8, 4);
        ctx.fillStyle = '#065F46';
        ctx.fillRect(11, 15, 26, 22);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(13, 17, 22, 18);
        ctx.fillStyle = '#6EE7B7';
        ctx.fillRect(16, 19, 8, 7);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(17, 20, 4, 3);
        break;
      }
      case 'swift_charm': {
        ctx.fillStyle = '#0369A1';
        ctx.fillRect(16, 9, 16, 30);
        ctx.fillRect(10, 15, 28, 18);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(14, 13, 20, 22);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillRect(18, 15, 10, 10);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(21, 12, 6, 4);
        ctx.fillRect(18, 22, 12, 4);
        break;
      }
      case 'sky_feather': {
        ctx.fillStyle = '#5B21B6';
        ctx.fillRect(28, 8, 10, 12);
        ctx.fillRect(20, 14, 12, 14);
        ctx.fillRect(14, 24, 10, 10);
        ctx.fillStyle = '#A78BFA';
        ctx.fillRect(26, 10, 9, 10);
        ctx.fillRect(19, 16, 10, 11);
        ctx.fillStyle = '#EDE9FE';
        for (let i = 0; i < 6; i++) ctx.fillRect(12 + i * 4, 34 - i * 4, 3, 3);
        break;
      }
      default: {
        const def = ITEM_DEFS[itemId];
        if (def?.placeBlock !== undefined) {
          const topT = getBlockTile(def.placeBlock, 'top');
          const sideT = getBlockTile(def.placeBlock, 'side');
          drawIsometricBlockIcon(ctx, topT, sideT, sideT);
        } else if (def) {
          // Crisp transparent-background procedural icon fallback with dark pixel outlines & highlights
          const col = def.accentColor;
          if (def.toolKind === 'sword') {
            ctx.fillStyle = '#18181B';
            ctx.fillRect(9, 30, 9, 9);
            ctx.fillStyle = '#6B4828';
            ctx.fillRect(11, 32, 5, 5);
            ctx.fillStyle = '#18181B';
            ctx.fillRect(12, 23, 13, 6);
            ctx.fillRect(17, 27, 6, 8);
            ctx.fillStyle = col;
            ctx.fillRect(14, 24, 9, 4);
            ctx.fillRect(18, 28, 4, 5);
            ctx.fillStyle = '#18181B';
            for (let i = 0; i < 4; i++) ctx.fillRect(18 + i * 4, 19 - i * 4, 8, 8);
            ctx.fillStyle = col;
            for (let i = 0; i < 4; i++) ctx.fillRect(19 + i * 4, 20 - i * 4, 6, 6);
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            for (let i = 0; i < 4; i++) ctx.fillRect(20 + i * 4, 20 - i * 4, 2, 4);
          } else if (def.toolKind === 'shovel') {
            ctx.fillStyle = '#18181B';
            for (let i = 0; i < 4; i++) ctx.fillRect(10 + i * 4, 30 - i * 4, 6, 6);
            ctx.fillStyle = '#7A5430';
            for (let i = 0; i < 4; i++) ctx.fillRect(11 + i * 4, 31 - i * 4, 4, 4);
            ctx.fillStyle = '#18181B';
            ctx.fillRect(24, 9, 14, 14);
            ctx.fillStyle = col;
            ctx.fillRect(26, 11, 10, 10);
            ctx.fillStyle = 'rgba(255,255,255,0.42)';
            ctx.fillRect(27, 12, 4, 4);
          } else if (def.toolKind === 'pickaxe') {
            ctx.fillStyle = '#18181B';
            for (let i = 0; i < 5; i++) ctx.fillRect(9 + i * 4, 31 - i * 4, 6, 6);
            ctx.fillStyle = '#7A5430';
            for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * 4, 32 - i * 4, 4, 4);
            ctx.fillStyle = '#18181B';
            ctx.fillRect(13, 8, 23, 8);
            ctx.fillRect(28, 12, 8, 18);
            ctx.fillStyle = col;
            ctx.fillRect(15, 10, 19, 4);
            ctx.fillRect(30, 14, 4, 14);
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.fillRect(18, 10, 10, 2);
          } else if (def.toolKind === 'axe') {
            ctx.fillStyle = '#18181B';
            for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * 4, 31 - i * 4, 6, 6);
            ctx.fillStyle = '#7A5430';
            for (let i = 0; i < 5; i++) ctx.fillRect(11 + i * 4, 32 - i * 4, 4, 4);
            ctx.fillStyle = '#18181B';
            ctx.fillRect(18, 8, 16, 16);
            ctx.fillStyle = col;
            ctx.fillRect(20, 10, 12, 12);
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.fillRect(21, 11, 5, 4);
          } else if (def.armorSlot) {
            ctx.fillStyle = 'rgba(0,0,0,0.42)';
            if (def.armorSlot === 'helmet') {
              ctx.fillRect(10, 11, 28, 25);
              ctx.clearRect(19, 23, 10, 13);
              ctx.fillStyle = col;
              ctx.fillRect(12, 13, 24, 10);
              ctx.fillRect(12, 23, 7, 11);
              ctx.fillRect(29, 23, 7, 11);
              ctx.fillStyle = 'rgba(255,255,255,0.38)';
              ctx.fillRect(15, 15, 10, 3);
            } else if (def.armorSlot === 'chestplate') {
              ctx.fillRect(8, 9, 32, 15);
              ctx.fillRect(13, 24, 22, 15);
              ctx.fillStyle = col;
              ctx.fillRect(10, 11, 28, 11);
              ctx.fillRect(15, 22, 18, 15);
              ctx.fillStyle = 'rgba(0,0,0,0.35)';
              ctx.fillRect(20, 11, 8, 4);
              ctx.fillStyle = 'rgba(255,255,255,0.35)';
              ctx.fillRect(13, 14, 5, 5);
              ctx.fillRect(17, 24, 6, 4);
            } else if (def.armorSlot === 'leggings') {
              ctx.fillRect(11, 9, 26, 12);
              ctx.fillRect(11, 21, 12, 18);
              ctx.fillRect(25, 21, 12, 18);
              ctx.fillStyle = col;
              ctx.fillRect(13, 11, 22, 9);
              ctx.fillRect(13, 20, 8, 17);
              ctx.fillRect(27, 20, 8, 17);
              ctx.fillStyle = 'rgba(255,255,255,0.32)';
              ctx.fillRect(15, 13, 6, 3);
              ctx.fillRect(15, 22, 3, 10);
            } else {
              ctx.fillRect(9, 19, 13, 19);
              ctx.fillRect(26, 19, 13, 19);
              ctx.fillStyle = col;
              ctx.fillRect(11, 21, 9, 15);
              ctx.fillRect(28, 21, 9, 15);
              ctx.fillStyle = 'rgba(255,255,255,0.32)';
              ctx.fillRect(12, 23, 3, 7);
              ctx.fillRect(29, 23, 3, 7);
            }
          } else if (def.category === 'food') {
            ctx.fillStyle = col;
            ctx.fillRect(12, 14, 24, 20);
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(16, 17, 10, 6);
          } else {
            // Ingots, gems, shards & materials
            ctx.fillStyle = col;
            ctx.fillRect(12, 16, 24, 16);
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.fillRect(15, 19, 12, 5);
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(12, 28, 24, 4);
          }
          ctx.clearRect(10, 10, 0, 0);
        }
        break;
      }
    }
  }

  const url = canvas.toDataURL('image/png');
  iconCache.set(itemId, url);
  return url;
}
