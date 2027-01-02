import { ATLAS_TILES_PER_ROW, TILE_PX, TileIndex } from './textures';

/**
 * Tile output resolution inside the PBR atlas.
 * 32px x 16 tiles = 512x512 RGBA (1 MB per map, fast startup on mobile & desktop,
 * 4x the surface detail of 16x16 with normal/roughness/emissive depth).
 */
export const PBR_TILE_PX = 32;
export const PBR_ATLAS_SIZE = ATLAS_TILES_PER_ROW * PBR_TILE_PX; // 512

type MaterialClass =
  | 'organic_foliage'
  | 'grass_top'
  | 'grass_side'
  | 'soil'
  | 'sand'
  | 'snow'
  | 'stone'
  | 'cobble'
  | 'brick'
  | 'ore'
  | 'wood_log'
  | 'wood_plank'
  | 'metal'
  | 'crystal'
  | 'liquid'
  | 'ice'
  | 'glass'
  | 'wool'
  | 'hay'
  | 'emissive_warm'
  | 'emissive_red'
  | 'emissive_crystal'
  | 'emissive_neon'
  | 'detail_prop'
  | 'flora';

interface TileMaterialSpec {
  cls: MaterialClass;
  /** Roughness byte (0..255). 240 = matte, 40 = glossy. */
  roughness: number;
  /** Normal strength multiplier. */
  normalStrength: number;
  /** Saturation boost (1.0 = neutral). */
  saturation: number;
  /** Contrast boost around midpoint (1.0 = neutral). */
  contrast: number;
  /** Whether to apply subtle bilinear smoothing when upscaling 16->32. */
  smoothUpscale: boolean;
}

const DEFAULT_SPEC: TileMaterialSpec = {
  cls: 'stone',
  roughness: 222,
  normalStrength: 1.0,
  saturation: 1.12,
  contrast: 1.12,
  smoothUpscale: true,
};

function getTileSpec(tile: TileIndex): TileMaterialSpec {
  switch (tile) {
    // Grasses & meadows
    case TileIndex.GRASS_TOP:
    case TileIndex.MEADOW_GRASS_TOP:
    case TileIndex.MYCELIUM_TOP:
      return {
        cls: 'grass_top',
        roughness: 238,
        normalStrength: 1.25,
        saturation: 1.18,
        contrast: 1.16,
        smoothUpscale: true,
      };
    case TileIndex.GRASS_SIDE:
    case TileIndex.MEADOW_GRASS_SIDE:
    case TileIndex.MYCELIUM_SIDE:
    case TileIndex.DIRT_PATH_SIDE:
      return {
        cls: 'grass_side',
        roughness: 236,
        normalStrength: 1.2,
        saturation: 1.14,
        contrast: 1.14,
        smoothUpscale: true,
      };

    // Soils & natural earth
    case TileIndex.DIRT:
    case TileIndex.MUD:
    case TileIndex.COARSE_DIRT:
    case TileIndex.FARMLAND:
    case TileIndex.DIRT_PATH_TOP:
    case TileIndex.CLAY:
      return {
        cls: 'soil',
        roughness: tile === TileIndex.MUD || tile === TileIndex.CLAY ? 175 : 240,
        normalStrength: 1.35,
        saturation: 1.1,
        contrast: 1.16,
        smoothUpscale: true,
      };

    // Sand & gravel
    case TileIndex.SAND:
    case TileIndex.RED_SAND:
    case TileIndex.GRAVEL:
    case TileIndex.TERRACOTTA:
    case TileIndex.SANDSTONE:
      return {
        cls: 'sand',
        roughness: tile === TileIndex.TERRACOTTA ? 208 : 234,
        normalStrength: tile === TileIndex.GRAVEL ? 1.5 : 0.95,
        saturation: 1.14,
        contrast: 1.12,
        smoothUpscale: true,
      };

    case TileIndex.SNOW:
      return {
        cls: 'snow',
        roughness: 196,
        normalStrength: 0.72,
        saturation: 1.05,
        contrast: 1.08,
        smoothUpscale: true,
      };

    // Stone & rock variants
    case TileIndex.STONE:
    case TileIndex.DEEPSLATE:
    case TileIndex.SMOOTH_STONE:
    case TileIndex.GRANITE:
    case TileIndex.DIORITE:
    case TileIndex.ANDESITE:
    case TileIndex.NETHERRACK:
    case TileIndex.BASALT:
    case TileIndex.QUARTZ_BLOCK:
    case TileIndex.CHISELED_SANDSTONE:
      return {
        cls: 'stone',
        roughness:
          tile === TileIndex.SMOOTH_STONE || tile === TileIndex.QUARTZ_BLOCK
            ? 152
            : tile === TileIndex.DEEPSLATE || tile === TileIndex.BASALT
              ? 188
              : 220,
        normalStrength: tile === TileIndex.SMOOTH_STONE ? 0.65 : 1.45,
        saturation: 1.08,
        contrast: 1.18,
        smoothUpscale: true,
      };

    // Cobblestone & mossy
    case TileIndex.COBBLESTONE:
    case TileIndex.MOSSY_COBBLESTONE:
      return {
        cls: 'cobble',
        roughness: 214,
        normalStrength: 1.85,
        saturation: 1.12,
        contrast: 1.22,
        smoothUpscale: true,
      };

    // Bricks & masonry
    case TileIndex.STONE_BRICKS:
    case TileIndex.MOSSY_STONE_BRICKS:
    case TileIndex.CRACKED_STONE_BRICKS:
    case TileIndex.BRICKS:
    case TileIndex.NETHER_BRICKS:
      return {
        cls: 'brick',
        roughness: 210,
        normalStrength: 1.9,
        saturation: 1.15,
        contrast: 1.2,
        smoothUpscale: false,
      };

    // Standard metallic & gem ores
    case TileIndex.COAL_ORE:
    case TileIndex.IRON_ORE:
    case TileIndex.GOLD_ORE:
    case TileIndex.COPPER_ORE:
    case TileIndex.DEEPSLATE_IRON_ORE:
    case TileIndex.DEEPSLATE_GOLD_ORE:
      return {
        cls: 'ore',
        roughness: 218,
        normalStrength: 1.65,
        saturation: 1.22,
        contrast: 1.22,
        smoothUpscale: false,
      };

    // Glowing / crystalline ores
    case TileIndex.DIAMOND_ORE:
    case TileIndex.DEEPSLATE_DIAMOND_ORE:
    case TileIndex.EMERALD_ORE:
    case TileIndex.LAPIS_ORE:
      return {
        cls: 'emissive_crystal',
        roughness: 210,
        normalStrength: 1.7,
        saturation: 1.28,
        contrast: 1.24,
        smoothUpscale: false,
      };

    case TileIndex.REDSTONE_ORE:
    case TileIndex.REDSTONE_BLOCK:
      return {
        cls: 'emissive_red',
        roughness: tile === TileIndex.REDSTONE_BLOCK ? 95 : 210,
        normalStrength: 1.6,
        saturation: 1.3,
        contrast: 1.22,
        smoothUpscale: false,
      };

    // Wood logs & bark
    case TileIndex.OAK_LOG_SIDE:
    case TileIndex.BIRCH_LOG_SIDE:
    case TileIndex.CHERRY_LOG_SIDE:
    case TileIndex.SPRUCE_LOG_SIDE:
    case TileIndex.DARK_OAK_LOG_SIDE:
    case TileIndex.MUSHROOM_STEM:
    case TileIndex.OAK_LOG_TOP:
    case TileIndex.BIRCH_LOG_TOP:
    case TileIndex.CHERRY_LOG_TOP:
    case TileIndex.SPRUCE_LOG_TOP:
    case TileIndex.DARK_OAK_LOG_TOP:
      return {
        cls: 'wood_log',
        roughness: 226,
        normalStrength: 1.65,
        saturation: 1.15,
        contrast: 1.18,
        smoothUpscale: true,
      };

    // Wood planks & crafted timber
    case TileIndex.OAK_PLANKS:
    case TileIndex.BIRCH_PLANKS:
    case TileIndex.CHERRY_PLANKS:
    case TileIndex.SPRUCE_PLANKS:
    case TileIndex.DARK_OAK_PLANKS:
    case TileIndex.CRAFTING_TOP:
    case TileIndex.CRAFTING_SIDE:
    case TileIndex.CHEST_TOP:
    case TileIndex.CHEST_FRONT:
    case TileIndex.CHEST_SIDE:
    case TileIndex.BARREL_TOP:
    case TileIndex.BARREL_SIDE:
    case TileIndex.BOOKSHELF:
      return {
        cls: 'wood_plank',
        roughness: 204,
        normalStrength: 1.45,
        saturation: 1.16,
        contrast: 1.16,
        smoothUpscale: false,
      };

    // Leaves & mushroom caps
    case TileIndex.OAK_LEAVES:
    case TileIndex.BIRCH_LEAVES:
    case TileIndex.CHERRY_LEAVES:
    case TileIndex.BLUE_LEAVES:
    case TileIndex.SPRUCE_LEAVES:
    case TileIndex.RED_MUSHROOM_BLOCK:
    case TileIndex.BROWN_MUSHROOM_BLOCK:
    case TileIndex.CACTUS:
      return {
        cls: 'organic_foliage',
        roughness: 230,
        normalStrength: 1.5,
        saturation: 1.24,
        contrast: 1.18,
        smoothUpscale: true,
      };

    // Metals & polished blocks
    case TileIndex.GOLD_BLOCK:
    case TileIndex.IRON_BLOCK:
    case TileIndex.COPPER_BLOCK:
    case TileIndex.BELL:
      return {
        cls: 'metal',
        roughness: 62,
        normalStrength: 1.1,
        saturation: 1.22,
        contrast: 1.2,
        smoothUpscale: false,
      };

    // Gems & obsidian & amethyst
    case TileIndex.DIAMOND_BLOCK:
    case TileIndex.EMERALD_BLOCK:
    case TileIndex.LAPIS_BLOCK:
    case TileIndex.AMETHYST_BLOCK:
    case TileIndex.OBSIDIAN:
      return {
        cls: tile === TileIndex.AMETHYST_BLOCK ? 'emissive_crystal' : 'crystal',
        roughness: tile === TileIndex.OBSIDIAN ? 46 : 56,
        normalStrength: 1.25,
        saturation: 1.28,
        contrast: 1.24,
        smoothUpscale: false,
      };

    // Water, Ice, Glass
    case TileIndex.WATER:
      return {
        cls: 'liquid',
        roughness: 24,
        normalStrength: 1.2,
        saturation: 1.26,
        contrast: 1.14,
        smoothUpscale: true,
      };
    case TileIndex.ICE:
      return {
        cls: 'ice',
        roughness: 32,
        normalStrength: 0.9,
        saturation: 1.15,
        contrast: 1.14,
        smoothUpscale: true,
      };
    case TileIndex.GLASS:
      return {
        cls: 'glass',
        roughness: 22,
        normalStrength: 0.65,
        saturation: 1.1,
        contrast: 1.08,
        smoothUpscale: false,
      };

    // Wool, beds & hay
    case TileIndex.WHITE_WOOL:
    case TileIndex.BED_TOP:
    case TileIndex.BED_SIDE:
    case TileIndex.BED_END:
    case TileIndex.BED_HEAD_TOP:
    case TileIndex.BED_HEAD_SIDE:
    case TileIndex.BED_HEAD_END:
      return {
        cls: 'wool',
        roughness: 246,
        normalStrength: 1.15,
        saturation: 1.12,
        contrast: 1.1,
        smoothUpscale: true,
      };
    case TileIndex.HAY_BALE_TOP:
    case TileIndex.HAY_BALE_SIDE:
      return {
        cls: 'hay',
        roughness: 238,
        normalStrength: 1.55,
        saturation: 1.2,
        contrast: 1.18,
        smoothUpscale: false,
      };

    // Warm emissives
    case TileIndex.GLOWSTONE:
    case TileIndex.TORCH_HEAD:
    case TileIndex.LANTERN:
    case TileIndex.JACK_O_LANTERN:
      return {
        cls: 'emissive_warm',
        roughness: tile === TileIndex.LANTERN ? 120 : 155,
        normalStrength: 1.2,
        saturation: 1.25,
        contrast: 1.2,
        smoothUpscale: false,
      };

    // Crops, flowers, lily pad, iron bars
    case TileIndex.BLUE_FLOWER:
    case TileIndex.YELLOW_FLOWER:
    case TileIndex.RED_POPPY:
    case TileIndex.WHITE_DAISY:
    case TileIndex.WHEAT_CROP:
    case TileIndex.LILY_PAD:
    case TileIndex.IRON_BARS:
      return {
        cls: 'flora',
        roughness: tile === TileIndex.IRON_BARS ? 72 : 218,
        normalStrength: 0.9,
        saturation: 1.24,
        contrast: 1.15,
        smoothUpscale: false,
      };

    // Pumpkins, melons, TNT, torch shaft
    case TileIndex.PUMPKIN_SIDE:
    case TileIndex.PUMPKIN_TOP:
    case TileIndex.MELON_SIDE:
    case TileIndex.MELON_TOP:
    case TileIndex.TNT_SIDE:
    case TileIndex.TNT_TOP:
    case TileIndex.TORCH_SHAFT:
      return {
        cls: 'detail_prop',
        roughness: tile === TileIndex.MELON_SIDE || tile === TileIndex.PUMPKIN_SIDE ? 175 : 218,
        normalStrength: 1.25,
        saturation: 1.18,
        contrast: 1.15,
        smoothUpscale: false,
      };

    // 4 New Biomes, Ocean & Nether blocks
    case TileIndex.BAMBOO:
      return {
        cls: 'organic_foliage',
        roughness: 205,
        normalStrength: 1.25,
        saturation: 1.18,
        contrast: 1.14,
        smoothUpscale: false,
      };
    case TileIndex.MOSS_BLOCK:
      return {
        cls: 'grass_top',
        roughness: 242,
        normalStrength: 1.3,
        saturation: 1.18,
        contrast: 1.15,
        smoothUpscale: false,
      };
    case TileIndex.RED_TERRACOTTA:
      return {
        cls: 'sand',
        roughness: 214,
        normalStrength: 1.15,
        saturation: 1.16,
        contrast: 1.15,
        smoothUpscale: false,
      };
    case TileIndex.PRISMARINE:
      return {
        cls: 'brick',
        roughness: 165,
        normalStrength: 1.35,
        saturation: 1.18,
        contrast: 1.16,
        smoothUpscale: false,
      };
    case TileIndex.CORAL_BLOCK:
      return {
        cls: 'organic_foliage',
        roughness: 200,
        normalStrength: 1.5,
        saturation: 1.2,
        contrast: 1.16,
        smoothUpscale: false,
      };
    case TileIndex.MAGMA_BLOCK:
    case TileIndex.SEA_LANTERN:
    case TileIndex.FIRE:
    case TileIndex.NETHER_PORTAL:
    case TileIndex.REDSTONE_LAMP_ON:
    case TileIndex.BOSS_ALTAR_TOP:
    case TileIndex.BOSS_ALTAR_SIDE:
      return {
        cls: 'emissive_warm',
        roughness: tile === TileIndex.NETHER_PORTAL ? 40 : 120,
        normalStrength: 1.0,
        saturation: 1.25,
        contrast: 1.18,
        smoothUpscale: false,
      };

    // Anvil, gems, netherite, bricks & interactive stations (128..154)
    case TileIndex.ANVIL_SIDE:
    case TileIndex.ANVIL_TOP:
    case TileIndex.NETHERITE_BLOCK:
    case TileIndex.RAIL:
      return {
        cls: 'metal',
        roughness: 92,
        normalStrength: 1.45,
        saturation: 1.1,
        contrast: 1.2,
        smoothUpscale: false,
      };
    case TileIndex.RUBY_BLOCK:
    case TileIndex.SAPPHIRE_BLOCK:
    case TileIndex.CRYING_OBSIDIAN:
      return {
        cls: 'crystal',
        roughness: 46,
        normalStrength: 1.35,
        saturation: 1.28,
        contrast: 1.18,
        smoothUpscale: false,
      };
    case TileIndex.EMERALD_BRICKS:
    case TileIndex.GILDED_BLACKSTONE:
    case TileIndex.BASALT_BRICKS:
    case TileIndex.ANCIENT_DEBRIS:
    case TileIndex.CHISELED_QUARTZ:
    case TileIndex.PRISMARINE_BRICKS:
    case TileIndex.DARK_PRISMARINE:
    case TileIndex.FURNACE_FRONT:
    case TileIndex.FURNACE_SIDE:
    case TileIndex.FURNACE_TOP:
    case TileIndex.REDSTONE_LAMP:
    case TileIndex.PISTON_SIDE:
    case TileIndex.PISTON_TOP:
      return {
        cls: 'brick',
        roughness: 175,
        normalStrength: 1.4,
        saturation: 1.16,
        contrast: 1.16,
        smoothUpscale: false,
      };
    case TileIndex.OAK_DOOR:
    case TileIndex.OAK_TRAPDOOR:
    case TileIndex.BREWING_STAND:
    case TileIndex.LEVER:
      return {
        cls: 'detail_prop',
        roughness: 185,
        normalStrength: 1.2,
        saturation: 1.16,
        contrast: 1.15,
        smoothUpscale: false,
      };
    // Builder & Functional Blocks (155..170)
    case TileIndex.BOUNCE_PAD_TOP:
    case TileIndex.BOUNCE_PAD_SIDE:
    case TileIndex.SPEED_PATH_TOP:
    case TileIndex.SPEED_PATH_SIDE:
    case TileIndex.NEON_LAMP_CYAN:
    case TileIndex.NEON_LAMP_MAGENTA:
      return {
        cls: 'emissive_neon' as MaterialClass,
        roughness: 95,
        normalStrength: 1.1,
        saturation: 1.28,
        contrast: 1.18,
        smoothUpscale: false,
      };
    case TileIndex.CONCRETE_WHITE:
    case TileIndex.CONCRETE_RED:
    case TileIndex.CONCRETE_BLUE:
    case TileIndex.CONCRETE_YELLOW:
    case TileIndex.CONCRETE_GREEN:
    case TileIndex.CONCRETE_BLACK:
      return {
        cls: 'stone',
        roughness: 232,
        normalStrength: 0.45,
        saturation: 1.18,
        contrast: 1.08,
        smoothUpscale: false,
      };
    case TileIndex.POLISHED_DEEPSLATE:
      return {
        cls: 'brick',
        roughness: 140,
        normalStrength: 1.45,
        saturation: 1.1,
        contrast: 1.18,
        smoothUpscale: false,
      };
    case TileIndex.CALCITE:
    case TileIndex.TUFF:
      return {
        cls: 'stone',
        roughness: 215,
        normalStrength: 1.25,
        saturation: 1.08,
        contrast: 1.14,
        smoothUpscale: false,
      };
    case TileIndex.COPPER_GRATE:
      return {
        cls: 'metal',
        roughness: 105,
        normalStrength: 1.55,
        saturation: 1.22,
        contrast: 1.2,
        smoothUpscale: false,
      };

    default:
      return DEFAULT_SPEC;
  }
}

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
  n ^= n >>> 16;
  return ((n >>> 0) % 10000) / 10000;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function boostColor(
  r: number,
  g: number,
  b: number,
  sat: number,
  contrast: number
): [number, number, number] {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  let nr = lum + (r - lum) * sat;
  let ng = lum + (g - lum) * sat;
  let nb = lum + (b - lum) * sat;
  nr = (nr - 128) * contrast + 128;
  ng = (ng - 128) * contrast + 128;
  nb = (nb - 128) * contrast + 128;
  return [clampByte(nr), clampByte(ng), clampByte(nb)];
}

export interface PbrAtlasCanvases {
  albedo: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
  emissive: HTMLCanvasElement;
}

/**
 * Generates synchronized 512x512 (32px per tile) Albedo, Tangent-Space Normal,
 * Roughness, and Emissive atlases from the 256x256 base atlas canvas.
 * Runs entirely on CPU once (~15-25ms) with zero runtime frame overhead.
 */
export function buildPbrAtlasesFromBase(
  baseCanvas: HTMLCanvasElement,
  existing?: PbrAtlasCanvases
): PbrAtlasCanvases {
  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = PBR_ATLAS_SIZE;
    c.height = PBR_ATLAS_SIZE;
    return c;
  };
  const out: PbrAtlasCanvases = existing ?? {
    albedo: makeCanvas(),
    normal: makeCanvas(),
    roughness: makeCanvas(),
    emissive: makeCanvas(),
  };

  const baseCtx = baseCanvas.getContext('2d');
  if (!baseCtx) return out;
  const baseData = baseCtx.getImageData(0, 0, baseCanvas.width, baseCanvas.height).data;
  const baseW = baseCanvas.width;

  const albedoCtx = out.albedo.getContext('2d')!;
  const normalCtx = out.normal.getContext('2d')!;
  const roughCtx = out.roughness.getContext('2d')!;
  const emisCtx = out.emissive.getContext('2d')!;

  const albedoImg = albedoCtx.createImageData(PBR_ATLAS_SIZE, PBR_ATLAS_SIZE);
  const normalImg = normalCtx.createImageData(PBR_ATLAS_SIZE, PBR_ATLAS_SIZE);
  const roughImg = roughCtx.createImageData(PBR_ATLAS_SIZE, PBR_ATLAS_SIZE);
  const emisImg = emisCtx.createImageData(PBR_ATLAS_SIZE, PBR_ATLAS_SIZE);

  const aBuf = albedoImg.data;
  const nBuf = normalImg.data;
  const rBuf = roughImg.data;
  const eBuf = emisImg.data;

  // Reusable per-tile heightfield (32x32)
  const heightField = new Float32Array(PBR_TILE_PX * PBR_TILE_PX);

  const maxTilesInAtlas = Math.floor(baseW / TILE_PX) * Math.floor(baseCanvas.height / TILE_PX) - 1;
  const maxTile = Math.max(TileIndex.NEON_LAMP_MAGENTA, Math.min(255, maxTilesInAtlas));
  for (let tileIdx = 0; tileIdx <= maxTile; tileIdx++) {
    const col = tileIdx % ATLAS_TILES_PER_ROW;
    const row = Math.floor(tileIdx / ATLAS_TILES_PER_ROW);
    const srcOx = col * TILE_PX;
    const srcOy = row * TILE_PX;
    const dstOx = col * PBR_TILE_PX;
    const dstOy = row * PBR_TILE_PX;
    const spec = getTileSpec(tileIdx as TileIndex);

    // 1. Sample & enhance every 32x32 texel in this tile
    for (let ly = 0; ly < PBR_TILE_PX; ly++) {
      for (let lx = 0; lx < PBR_TILE_PX; lx++) {
        // Upscale coordinate inside 16x16 source tile
        let r = 0;
        let g = 0;
        let b = 0;
        let a = 255;

        // Crisp nearest-neighbor 2x upscale so block textures stay razor-sharp (zero bilinear blur),
        // while still adding tactile 32x32 micro-grain and normal/roughness relief below.
        const sx = lx >> 1;
        const sy = ly >> 1;
        const i = ((srcOy + sy) * baseW + (srcOx + sx)) * 4;
        r = baseData[i];
        g = baseData[i + 1];
        b = baseData[i + 2];
        a = baseData[i + 3];
        void spec.smoothUpscale;

        const dstI = ((dstOy + ly) * PBR_ATLAS_SIZE + (dstOx + lx)) * 4;
        if (a < 16) {
          aBuf[dstI] = 0;
          aBuf[dstI + 1] = 0;
          aBuf[dstI + 2] = 0;
          aBuf[dstI + 3] = 0;
          nBuf[dstI] = 128;
          nBuf[dstI + 1] = 128;
          nBuf[dstI + 2] = 255;
          nBuf[dstI + 3] = 255;
          rBuf[dstI] = spec.roughness;
          rBuf[dstI + 1] = spec.roughness;
          rBuf[dstI + 2] = spec.roughness;
          rBuf[dstI + 3] = 255;
          eBuf[dstI] = 0;
          eBuf[dstI + 1] = 0;
          eBuf[dstI + 2] = 0;
          eBuf[dstI + 3] = 255;
          heightField[ly * PBR_TILE_PX + lx] = 0;
          continue;
        }

        // Micro-surface synthesis per material class (gives real 32x32 grain!)
        const hFine = hash2(lx, ly, tileIdx + 7) - 0.5;
        const hGrainX = hash2(lx >> 2, ly, tileIdx + 31) - 0.5;
        const hGrainY = hash2(lx, ly >> 2, tileIdx + 61) - 0.5;
        const lum0 = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        let shade = 0;
        let heightDelta = lum0;
        let roughVal = spec.roughness;
        let er = 0;
        let eg = 0;
        let eb = 0;

        switch (spec.cls) {
          case 'stone': {
            const strata = Math.sin(ly * 0.45 + Math.sin(lx * 0.35) * 1.1) * 0.04;
            shade = (hFine * 14 + hGrainX * 8 + strata * 180);
            heightDelta = lum0 + hFine * 0.22 + strata * 0.8;
            roughVal = spec.roughness + hFine * 26;
            break;
          }
          case 'cobble': {
            shade = hFine * 16 + hGrainX * 10;
            heightDelta = lum0 * 1.25 + hFine * 0.22;
            // Darker mortar lines sit deep and rougher
            if (lum0 < 0.34) {
              heightDelta -= 0.35;
              roughVal = 248;
            } else {
              roughVal = 198 + hFine * 30;
            }
            break;
          }
          case 'brick': {
            // Subtle crisp horizontal & staggered vertical bevel
            const rowH = ly % 8;
            const colOff = Math.floor(ly / 8) % 2 === 0 ? 0 : 8;
            const colX = (lx + colOff) % 16;
            const isMortar = rowH === 0 || colX === 0;
            if (isMortar) {
              shade = -18 + hFine * 8;
              heightDelta = 0.08 + hFine * 0.06;
              roughVal = 246;
            } else {
              const bevelTop = rowH === 1 || colX === 1 ? 10 : 0;
              const bevelBot = rowH === 7 || colX === 15 ? -10 : 0;
              shade = bevelTop + bevelBot + hFine * 12;
              heightDelta = 0.65 + lum0 * 0.35 + hFine * 0.14;
              roughVal = spec.roughness + hFine * 22;
            }
            break;
          }
          case 'wood_log': {
            // Bark vertical grain on side, rings on top
            const isTop =
              tileIdx === TileIndex.OAK_LOG_TOP ||
              tileIdx === TileIndex.BIRCH_LOG_TOP ||
              tileIdx === TileIndex.CHERRY_LOG_TOP ||
              tileIdx === TileIndex.SPRUCE_LOG_TOP ||
              tileIdx === TileIndex.DARK_OAK_LOG_TOP;
            if (isTop) {
              const dx = lx - 15.5;
              const dy = ly - 15.5;
              const ring = Math.sin(Math.hypot(dx, dy) * 1.1) * 0.08;
              shade = ring * 130 + hFine * 10;
              heightDelta = lum0 + ring + hFine * 0.12;
            } else {
              const furrow = Math.sin(lx * 0.95 + Math.sin(ly * 0.25) * 0.7) * 0.1;
              shade = furrow * 110 + hGrainY * 14 + hFine * 8;
              heightDelta = lum0 + furrow * 1.1 + hGrainY * 0.18;
            }
            roughVal = spec.roughness + hFine * 22;
            break;
          }
          case 'wood_plank': {
            const plankRow = ly % 8;
            const isSeam = plankRow === 0;
            const grain = Math.sin(ly * 1.4 + Math.sin(lx * 0.18 + tileIdx) * 2.2) * 0.05;
            if (isSeam && tileIdx !== TileIndex.BOOKSHELF && tileIdx !== TileIndex.CRAFTING_TOP) {
              shade = -16 + hFine * 5;
              heightDelta = 0.2;
              roughVal = 240;
            } else {
              shade = grain * 140 + hGrainX * 11 + hFine * 7;
              heightDelta = lum0 + grain * 0.9 + hGrainX * 0.14;
              roughVal = spec.roughness + hFine * 24;
            }
            break;
          }
          case 'grass_top': {
            // Crisp blade tufts
            const blade = hash2(lx, ly >> 1, tileIdx + 109) - 0.5;
            shade = blade * 20 + hFine * 14;
            heightDelta = lum0 + blade * 0.35 + hFine * 0.2;
            roughVal = 234 + hFine * 18;
            break;
          }
          case 'grass_side': {
            const isGreenish = g > r * 1.05;
            shade = hFine * 15 + (isGreenish ? hGrainY * 12 : hGrainX * 10);
            heightDelta = lum0 + (isGreenish ? 0.22 : 0) + hFine * 0.22;
            roughVal = isGreenish ? 228 : 242;
            break;
          }
          case 'soil': {
            const pebble = hash2(lx >> 1, ly >> 1, tileIdx + 151);
            shade = hFine * 18 + (pebble > 0.86 ? 12 : pebble < 0.12 ? -10 : 0);
            heightDelta = lum0 + (pebble > 0.86 ? 0.28 : hFine * 0.22);
            roughVal = spec.roughness + (pebble > 0.86 ? -28 : hFine * 20);
            break;
          }
          case 'sand': {
            const ripple = Math.sin(ly * 0.5 + lx * 0.18) * 0.04;
            shade = ripple * 120 + hFine * 14;
            heightDelta = lum0 + ripple * 0.9 + hFine * 0.16;
            // Subtle sunlit sand sparkle
            roughVal = hFine > 0.45 ? 148 : spec.roughness + hFine * 18;
            break;
          }
          case 'snow': {
            shade = hFine * 9 + (hFine > 0.44 ? 10 : 0);
            heightDelta = lum0 + hFine * 0.1;
            // Micro ice sparkles on sunlit snow
            roughVal = hFine > 0.43 ? 92 : 204;
            break;
          }
          case 'organic_foliage': {
            const cluster = Math.sin(lx * 0.7) * Math.cos(ly * 0.7) * 0.06;
            shade = cluster * 150 + hFine * 18;
            heightDelta = lum0 + cluster * 1.4 + hFine * 0.25;
            roughVal = 222 + hFine * 24;
            break;
          }
          case 'ore': {
            // Detect colorful/bright ore veins vs surrounding gray stone
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const chroma = maxC - minC;
            const isOrePixel = chroma > 24 || (tileIdx === TileIndex.COAL_ORE && lum0 < 0.18);
            if (isOrePixel) {
              shade = 8 + hFine * 12;
              heightDelta = 0.85 + hFine * 0.22;
              roughVal = tileIdx === TileIndex.COAL_ORE ? 98 : 54;
            } else {
              shade = hFine * 14;
              heightDelta = 0.35 + lum0 * 0.3 + hFine * 0.18;
              roughVal = 226 + hFine * 18;
            }
            break;
          }
          case 'emissive_crystal': {
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const chroma = maxC - minC;
            const isCrystal = chroma > 32;
            if (isCrystal || tileIdx === TileIndex.AMETHYST_BLOCK) {
              const glint = hFine > 0.28 ? 16 : 0;
              shade = glint + hFine * 10;
              heightDelta = 0.85 + hFine * 0.22;
              roughVal = 42;
              // Keep crystals non-emissive so solid blocks do not glow at night
              er = 0;
              eg = 0;
              eb = 0;
            } else {
              shade = hFine * 14;
              heightDelta = 0.38 + lum0 * 0.28 + hFine * 0.18;
              roughVal = 224;
            }
            break;
          }
          case 'emissive_red': {
            const isRed = r > g * 1.45 && r > 90;
            if (isRed) {
              shade = 8 + hFine * 10;
              heightDelta = 0.82 + hFine * 0.16;
              roughVal = 72;
              er = 0;
              eg = 0;
              eb = 0;
            } else {
              shade = hFine * 14;
              heightDelta = 0.35 + lum0 * 0.25 + hFine * 0.16;
              roughVal = 224;
            }
            break;
          }
          case 'emissive_warm': {
            // Only true light-source blocks emit warm light at night
            const isBright = lum0 > 0.45 && r > b * 1.15;
            if (isBright) {
              shade = 8 + hFine * 8;
              heightDelta = 0.72 + lum0 * 0.2;
              roughVal = 115;
              er = clampByte(r * 0.78);
              eg = clampByte(g * 0.68);
              eb = clampByte(b * 0.36);
            } else {
              shade = hFine * 10;
              heightDelta = 0.4 + hFine * 0.15;
              roughVal = tileIdx === TileIndex.LANTERN ? 74 : 210;
            }
            break;
          }
          case 'emissive_neon': {
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            if (maxC - minC > 48 && lum0 > 0.35) {
              shade = 6 + hFine * 6;
              heightDelta = 0.78 + hFine * 0.12;
              roughVal = 82;
              er = clampByte(r * 0.85);
              eg = clampByte(g * 0.85);
              eb = clampByte(b * 0.85);
            } else {
              shade = hFine * 10;
              heightDelta = 0.45 + hFine * 0.12;
              roughVal = 175;
            }
            break;
          }
          case 'metal': {
            // Brushed metallic grain + subtle beveled edge frame
            const isBorder = lx === 0 || lx === 31 || ly === 0 || ly === 31;
            const brush = hGrainX * 14 + (isBorder ? -18 : 0);
            const diagSheen = Math.max(0, 1 - Math.abs(lx + ly - 24) / 14) * 14;
            shade = brush + diagSheen + hFine * 5;
            heightDelta = isBorder ? 0.25 : 0.78 + hGrainX * 0.08;
            roughVal = spec.roughness + hFine * 20;
            break;
          }
          case 'crystal': {
            const isBorder = lx === 0 || lx === 31 || ly === 0 || ly === 31;
            const facet = Math.sin(lx * 0.45 + ly * 0.45) * 0.08;
            shade = (isBorder ? -16 : facet * 160) + hFine * 8;
            heightDelta = isBorder ? 0.3 : 0.75 + facet * 1.2;
            roughVal = spec.roughness + hFine * 14;
            break;
          }
          case 'liquid': {
            const wave =
              Math.sin(lx * 0.42 + ly * 0.28) * 0.5 +
              Math.cos(lx * 0.25 - ly * 0.52) * 0.5;
            shade = wave * 14 + hFine * 6;
            heightDelta = 0.5 + wave * 0.35;
            roughVal = 18 + Math.max(0, wave) * 18;
            break;
          }
          case 'ice': {
            const crack = Math.abs(Math.sin(lx * 0.22 + ly * 0.31)) < 0.06 ? 1 : 0;
            shade = crack * 16 + hFine * 7;
            heightDelta = 0.6 + crack * 0.15 + hFine * 0.08;
            roughVal = crack ? 85 : 26;
            break;
          }
          case 'glass': {
            const isEdge = lx < 2 || lx > 29 || ly < 2 || ly > 29;
            shade = isEdge ? 10 : 0;
            heightDelta = isEdge ? 0.7 : 0.5;
            roughVal = isEdge ? 58 : 16;
            break;
          }
          case 'wool': {
            const weave = ((lx + ly) % 2 === 0 ? 5 : -5) + hFine * 12;
            shade = weave;
            heightDelta = lum0 + (weave / 100);
            roughVal = 248;
            break;
          }
          case 'hay': {
            const straw = Math.sin(ly * 1.8) * 0.07 + hGrainX * 0.14;
            shade = straw * 130 + hFine * 8;
            heightDelta = lum0 + straw * 1.4;
            roughVal = 236;
            break;
          }
          case 'flora': {
            shade = hFine * 10;
            heightDelta = lum0 + hFine * 0.12;
            roughVal = spec.roughness;
            break;
          }
          default: {
            shade = hFine * 10;
            heightDelta = lum0 + hFine * 0.14;
            roughVal = spec.roughness + hFine * 18;
            break;
          }
        }

        const [br, bg, bb] = boostColor(
          r + shade,
          g + shade,
          b + shade,
          spec.saturation,
          spec.contrast
        );

        aBuf[dstI] = br;
        aBuf[dstI + 1] = bg;
        aBuf[dstI + 2] = bb;
        aBuf[dstI + 3] = a;

        const rv = clampByte(roughVal);
        rBuf[dstI] = rv;
        rBuf[dstI + 1] = rv;
        rBuf[dstI + 2] = rv;
        rBuf[dstI + 3] = 255;

        eBuf[dstI] = er;
        eBuf[dstI + 1] = eg;
        eBuf[dstI + 2] = eb;
        eBuf[dstI + 3] = 255;

        heightField[ly * PBR_TILE_PX + lx] = heightDelta;
      }
    }

    // 2. Compute toroidal Sobel tangent-space Normal Map for this 32x32 tile
    const strength = spec.normalStrength;
    for (let ly = 0; ly < PBR_TILE_PX; ly++) {
      const ym = (ly + PBR_TILE_PX - 1) & (PBR_TILE_PX - 1);
      const yp = (ly + 1) & (PBR_TILE_PX - 1);
      for (let lx = 0; lx < PBR_TILE_PX; lx++) {
        const xm = (lx + PBR_TILE_PX - 1) & (PBR_TILE_PX - 1);
        const xp = (lx + 1) & (PBR_TILE_PX - 1);

        const dstI = ((dstOy + ly) * PBR_ATLAS_SIZE + (dstOx + lx)) * 4;
        if (aBuf[dstI + 3] < 16) continue;

        const hL = heightField[ly * PBR_TILE_PX + xm];
        const hR = heightField[ly * PBR_TILE_PX + xp];
        const hU = heightField[ym * PBR_TILE_PX + lx];
        const hD = heightField[yp * PBR_TILE_PX + lx];

        const dx = (hL - hR) * strength * 1.9;
        const dy = (hU - hD) * strength * 1.9;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);

        nBuf[dstI] = clampByte((dx * invLen * 0.5 + 0.5) * 255);
        nBuf[dstI + 1] = clampByte((dy * invLen * 0.5 + 0.5) * 255);
        nBuf[dstI + 2] = clampByte((dz * invLen * 0.5 + 0.5) * 255);
        nBuf[dstI + 3] = 255;
      }
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  normalCtx.putImageData(normalImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  emisCtx.putImageData(emisImg, 0, 0);

  return out;
}
