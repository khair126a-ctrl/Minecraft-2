import { BlockId } from './types';

export type StructureRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const STRUCTURE_RARITY_WEIGHTS: Record<StructureRarity, number> = {
  common: 48,
  uncommon: 26,
  rare: 14,
  epic: 7,
  legendary: 3.5,
  mythic: 1.5,
};

export const STRUCTURE_RARITY_COLORS: Record<StructureRarity, string> = {
  common: '#C8CFD6',
  uncommon: '#5CD669',
  rare: '#4DA6FF',
  epic: '#B46CFF',
  legendary: '#FFB833',
  mythic: '#FF4F79',
};

export type StructureBiomeCategory =
  | 'any'
  | 'plains'
  | 'forest'
  | 'desert'
  | 'badlands'
  | 'snow'
  | 'peak'
  | 'jungle'
  | 'swamp'
  | 'volcanic'
  | 'ocean';

export type StructureStyle =
  | 'villa'
  | 'manor'
  | 'tower'
  | 'temple'
  | 'pyramid'
  | 'lighthouse'
  | 'ruin'
  | 'cabin'
  | 'pavilion'
  | 'fortress'
  | 'windmill'
  | 'shrine'
  | 'obelisk'
  | 'dome'
  | 'pagoda'
  | 'arch'
  | 'bunker'
  | 'greenhouse'
  | 'market'
  | 'arena';

export interface StructurePalette {
  wall: BlockId;
  trim: BlockId;
  roof: BlockId;
  floor: BlockId;
  light: BlockId;
  glass: BlockId;
  accent: BlockId;
}

export interface StructureDef {
  id: string;
  name: string;
  rarity: StructureRarity;
  weight: number;
  style: StructureStyle;
  biome: StructureBiomeCategory;
  w: number; // width X (6..12, fits inside 16x16 chunk safely with padding)
  d: number; // depth Z (6..12)
  h: number; // height Y (4..18)
  palette: StructurePalette;
  hasChest: boolean;
  hasBed: boolean;
  hasTable: boolean;
}

const BIOME_ADJECTIVES: Record<StructureBiomeCategory, string[]> = {
  any: ['Ancient', 'Lost', 'Wanderer', 'Timeless', 'Grand', 'Sunken'],
  plains: ['Sunlit', 'Meadow', 'Golden', 'Pastoral', 'Horizon', 'Harvest'],
  forest: ['Mossy', 'Timber', 'Verdant', 'Sylvan', 'Whispering', 'Old-Growth'],
  desert: ['Dune', 'Solar', 'Sandstone', 'Mirage', 'Pharaoh', 'Oasis'],
  badlands: ['Mesa', 'Canyon', 'Crimson', 'Ochre', 'Rust', 'Clay'],
  snow: ['Frost', 'Glacier', 'Boreal', 'Alpine', 'Winter', 'Tundra'],
  peak: ['Sky', 'Summit', 'Cloud', 'Eagle', 'Highland', 'Citadel'],
  jungle: ['Emerald', 'Vine', 'Canopy', 'Jaguar', 'Rainforest', 'Overgrown'],
  swamp: ['Bog', 'Willow', 'Mire', 'Witch', 'Fen', 'Foggy'],
  volcanic: ['Obsidian', 'Basalt', 'Cinder', 'Magma', 'Nether', 'Ash'],
  ocean: ['Coral', 'Tidal', 'Prismarine', 'Coastal', 'Mariner', 'Reef'],
};

const STYLE_NOUNS: Record<StructureStyle, string> = {
  villa: 'Villa',
  manor: 'Manor',
  tower: 'Watchtower',
  temple: 'Temple',
  pyramid: 'Pyramid',
  lighthouse: 'Lighthouse',
  ruin: 'Ruins',
  cabin: 'Cabin',
  pavilion: 'Pavilion',
  fortress: 'Fortress',
  windmill: 'Windmill',
  shrine: 'Shrine',
  obelisk: 'Obelisk',
  dome: 'Observatory Dome',
  pagoda: 'Pagoda',
  arch: 'Triumphal Arch',
  bunker: 'Bunker',
  greenhouse: 'Greenhouse',
  market: 'Market Stall',
  arena: 'Courtyard Arena',
};

const PALETTES_BY_BIOME: Record<StructureBiomeCategory, StructurePalette[]> = {
  any: [
    { wall: BlockId.STONE_BRICKS, trim: BlockId.SMOOTH_STONE, roof: BlockId.DARK_OAK_PLANKS, floor: BlockId.OAK_PLANKS, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.GOLD_BLOCK },
    { wall: BlockId.QUARTZ_BLOCK, trim: BlockId.BASALT, roof: BlockId.SMOOTH_STONE, floor: BlockId.DIORITE, light: BlockId.SEA_LANTERN, glass: BlockId.GLASS, accent: BlockId.AMETHYST_BLOCK },
  ],
  plains: [
    { wall: BlockId.OAK_PLANKS, trim: BlockId.OAK_LOG, roof: BlockId.BRICKS, floor: BlockId.BIRCH_PLANKS, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.HAY_BALE },
    { wall: BlockId.QUARTZ_BLOCK, trim: BlockId.DARK_OAK_PLANKS, roof: BlockId.SMOOTH_STONE, floor: BlockId.OAK_PLANKS, light: BlockId.SEA_LANTERN, glass: BlockId.GLASS, accent: BlockId.EMERALD_BLOCK },
  ],
  forest: [
    { wall: BlockId.SPRUCE_PLANKS, trim: BlockId.SPRUCE_LOG, roof: BlockId.DARK_OAK_PLANKS, floor: BlockId.OAK_PLANKS, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.BOOKSHELF },
    { wall: BlockId.BIRCH_PLANKS, trim: BlockId.OAK_LOG, roof: BlockId.MOSSY_STONE_BRICKS, floor: BlockId.BIRCH_PLANKS, light: BlockId.TORCH, glass: BlockId.GLASS, accent: BlockId.BARREL },
  ],
  desert: [
    { wall: BlockId.SANDSTONE, trim: BlockId.CHISELED_SANDSTONE, roof: BlockId.TERRACOTTA, floor: BlockId.SMOOTH_STONE, light: BlockId.GLOWSTONE, glass: BlockId.GLASS, accent: BlockId.GOLD_BLOCK },
    { wall: BlockId.CHISELED_SANDSTONE, trim: BlockId.SANDSTONE, roof: BlockId.RED_TERRACOTTA, floor: BlockId.SANDSTONE, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.LAPIS_BLOCK },
  ],
  badlands: [
    { wall: BlockId.TERRACOTTA, trim: BlockId.RED_TERRACOTTA, roof: BlockId.DARK_OAK_PLANKS, floor: BlockId.GRANITE, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.COPPER_BLOCK },
    { wall: BlockId.RED_TERRACOTTA, trim: BlockId.GRANITE, roof: BlockId.BASALT, floor: BlockId.TERRACOTTA, light: BlockId.GLOWSTONE, glass: BlockId.GLASS, accent: BlockId.GOLD_BLOCK },
  ],
  snow: [
    { wall: BlockId.SNOW, trim: BlockId.SPRUCE_LOG, roof: BlockId.ICE, floor: BlockId.SPRUCE_PLANKS, light: BlockId.SEA_LANTERN, glass: BlockId.GLASS, accent: BlockId.LAPIS_BLOCK },
    { wall: BlockId.DIORITE, trim: BlockId.STONE_BRICKS, roof: BlockId.SNOW, floor: BlockId.BIRCH_PLANKS, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.ICE },
  ],
  peak: [
    { wall: BlockId.STONE_BRICKS, trim: BlockId.ANDESITE, roof: BlockId.DEEPSLATE, floor: BlockId.SMOOTH_STONE, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.EMERALD_BLOCK },
    { wall: BlockId.QUARTZ_BLOCK, trim: BlockId.STONE_BRICKS, roof: BlockId.COPPER_BLOCK, floor: BlockId.DIORITE, light: BlockId.SEA_LANTERN, glass: BlockId.GLASS, accent: BlockId.DIAMOND_BLOCK },
  ],
  jungle: [
    { wall: BlockId.MOSSY_STONE_BRICKS, trim: BlockId.DARK_OAK_LOG, roof: BlockId.MOSS_BLOCK, floor: BlockId.MOSSY_COBBLESTONE, light: BlockId.TORCH, glass: BlockId.GLASS, accent: BlockId.EMERALD_BLOCK },
    { wall: BlockId.DARK_OAK_PLANKS, trim: BlockId.BAMBOO, roof: BlockId.MOSS_BLOCK, floor: BlockId.OAK_PLANKS, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.GOLD_BLOCK },
  ],
  swamp: [
    { wall: BlockId.DARK_OAK_PLANKS, trim: BlockId.MOSSY_COBBLESTONE, roof: BlockId.MOSSY_STONE_BRICKS, floor: BlockId.SPRUCE_PLANKS, light: BlockId.LANTERN, glass: BlockId.GLASS, accent: BlockId.JACK_O_LANTERN },
    { wall: BlockId.MOSSY_COBBLESTONE, trim: BlockId.OAK_LOG, roof: BlockId.MUD, floor: BlockId.DARK_OAK_PLANKS, light: BlockId.TORCH, glass: BlockId.GLASS, accent: BlockId.AMETHYST_BLOCK },
  ],
  volcanic: [
    { wall: BlockId.BASALT, trim: BlockId.OBSIDIAN, roof: BlockId.NETHER_BRICKS, floor: BlockId.DEEPSLATE, light: BlockId.MAGMA_BLOCK, glass: BlockId.IRON_BARS, accent: BlockId.GOLD_BLOCK },
    { wall: BlockId.NETHER_BRICKS, trim: BlockId.BASALT, roof: BlockId.OBSIDIAN, floor: BlockId.NETHERRACK, light: BlockId.GLOWSTONE, glass: BlockId.IRON_BARS, accent: BlockId.REDSTONE_BLOCK },
  ],
  ocean: [
    { wall: BlockId.PRISMARINE, trim: BlockId.QUARTZ_BLOCK, roof: BlockId.SEA_LANTERN, floor: BlockId.SMOOTH_STONE, light: BlockId.SEA_LANTERN, glass: BlockId.GLASS, accent: BlockId.CORAL_BLOCK },
    { wall: BlockId.QUARTZ_BLOCK, trim: BlockId.PRISMARINE, roof: BlockId.LAPIS_BLOCK, floor: BlockId.PRISMARINE, light: BlockId.SEA_LANTERN, glass: BlockId.GLASS, accent: BlockId.DIAMOND_BLOCK },
  ],
};

const ALL_STYLES: StructureStyle[] = [
  'villa', 'manor', 'tower', 'temple', 'pyramid',
  'lighthouse', 'ruin', 'cabin', 'pavilion', 'fortress',
  'windmill', 'shrine', 'obelisk', 'dome', 'pagoda',
  'arch', 'bunker', 'greenhouse', 'market', 'arena',
];

const ALL_BIOME_CATS: StructureBiomeCategory[] = [
  'plains', 'forest', 'desert', 'badlands', 'snow',
  'peak', 'jungle', 'swamp', 'volcanic', 'ocean', 'any',
];

const RARITY_BY_STYLE: Record<StructureStyle, StructureRarity[]> = {
  cabin: ['common', 'common', 'uncommon'],
  market: ['common', 'common', 'uncommon'],
  ruin: ['common', 'uncommon', 'rare'],
  pavilion: ['common', 'uncommon', 'rare'],
  shrine: ['uncommon', 'rare', 'epic'],
  arch: ['uncommon', 'rare'],
  windmill: ['common', 'uncommon'],
  tower: ['uncommon', 'rare', 'epic'],
  greenhouse: ['uncommon', 'rare'],
  bunker: ['uncommon', 'rare', 'epic'],
  villa: ['uncommon', 'rare', 'epic'],
  manor: ['rare', 'epic', 'legendary'],
  lighthouse: ['rare', 'epic'],
  temple: ['rare', 'epic', 'legendary'],
  pyramid: ['rare', 'epic', 'legendary'],
  pagoda: ['rare', 'epic', 'legendary'],
  dome: ['epic', 'legendary', 'mythic'],
  fortress: ['epic', 'legendary', 'mythic'],
  obelisk: ['rare', 'epic', 'mythic'],
  arena: ['epic', 'legendary', 'mythic'],
};

let cachedStructures: StructureDef[] | null = null;

function buildSizeForStyle(style: StructureStyle, variant: number): [number, number, number] {
  const bump = variant % 2;
  switch (style) {
    case 'villa':      return [10 + bump, 8 + bump, 8];
    case 'manor':      return [11, 9 + bump, 10];
    case 'tower':      return [7, 7, 13 + bump * 2];
    case 'temple':     return [10, 10, 9 + bump];
    case 'pyramid':    return [11, 11, 8 + bump];
    case 'lighthouse': return [6, 6, 15 + bump * 2];
    case 'ruin':       return [8 + bump, 8, 5];
    case 'cabin':      return [7 + bump, 7, 6];
    case 'pavilion':   return [8, 8, 6];
    case 'fortress':   return [11, 11, 10 + bump];
    case 'windmill':   return [7, 7, 13];
    case 'shrine':     return [7, 7, 8];
    case 'obelisk':    return [6, 6, 14 + bump * 2];
    case 'dome':       return [9, 9, 9];
    case 'pagoda':     return [9, 9, 13 + bump * 2];
    case 'arch':       return [9, 5, 9];
    case 'bunker':     return [9, 9, 6];
    case 'greenhouse': return [9, 8, 6];
    case 'market':     return [8, 6, 5];
    case 'arena':      return [11, 11, 6];
  }
}

/**
 * Generates 440 unique rarity-weighted structures (20 styles × 11 biome categories × 2 variants).
 */
export function getAllStructures(): StructureDef[] {
  if (cachedStructures) return cachedStructures;
  const list: StructureDef[] = [];
  let idx = 0;

  for (const biome of ALL_BIOME_CATS) {
    const adjs = BIOME_ADJECTIVES[biome];
    const palettes = PALETTES_BY_BIOME[biome];
    for (const style of ALL_STYLES) {
      const rarities = RARITY_BY_STYLE[style];
      for (let v = 0; v < 2; v++) {
        idx++;
        const adj = adjs[(idx + v * 3) % adjs.length];
        const tierLabel = v === 1 ? 'Grand ' : '';
        const rarity = rarities[(idx + v) % rarities.length];
        const baseWeight = STRUCTURE_RARITY_WEIGHTS[rarity];
        const [w, d, h] = buildSizeForStyle(style, v);
        const palette = palettes[v % palettes.length];
        list.push({
          id: `${biome}_${style}_${v + 1}`,
          name: `${tierLabel}${adj} ${STYLE_NOUNS[style]}`,
          rarity,
          weight: baseWeight,
          style,
          biome,
          w,
          d,
          h,
          palette,
          hasChest: rarity !== 'common' || v === 1 || style === 'cabin' || style === 'ruin',
          hasBed: style === 'villa' || style === 'manor' || style === 'cabin' || style === 'bunker',
          hasTable: style === 'cabin' || style === 'villa' || style === 'market' || style === 'windmill',
        });
      }
    }
  }

  cachedStructures = list;
  return list;
}

export function getStructureCount(): number {
  return getAllStructures().length;
}

export function pickStructureForCell(hash01: number, biomeCat: StructureBiomeCategory): StructureDef {
  const all = getAllStructures();
  const pool = all.filter((s) => s.biome === biomeCat || s.biome === 'any');
  const candidates = pool.length > 0 ? pool : all;
  let totalWeight = 0;
  for (const s of candidates) totalWeight += s.weight;
  let cursor = Math.max(0, Math.min(0.999999, hash01)) * totalWeight;
  for (const s of candidates) {
    cursor -= s.weight;
    if (cursor <= 0) return s;
  }
  return candidates[candidates.length - 1];
}

export function getBiomeStructureCategory(biomeId: number): StructureBiomeCategory {
  if (biomeId === 15 || (biomeId >= 59 && biomeId <= 64)) return 'ocean';
  if (biomeId === 14 || (biomeId >= 49 && biomeId <= 53)) return 'volcanic';
  if (biomeId === 1 || (biomeId >= 16 && biomeId <= 20) || biomeId >= 65) return 'peak';
  if (biomeId === 7 || biomeId === 21 || biomeId === 22) return 'snow';
  if (biomeId === 9 || biomeId === 13 || (biomeId >= 44 && biomeId <= 48)) return 'badlands';
  if (biomeId === 2 || biomeId === 8 || (biomeId >= 40 && biomeId <= 43)) return 'desert';
  if (biomeId === 10 || biomeId === 12 || biomeId === 35 || biomeId === 36) return 'jungle';
  if (biomeId === 5 || biomeId === 38 || biomeId === 39) return 'swamp';
  if (biomeId === 3 || biomeId === 4 || biomeId === 23 || biomeId === 24 || biomeId === 25 || biomeId === 26 || biomeId === 27 || biomeId === 30 || biomeId === 31 || biomeId === 34) return 'forest';
  return 'plains';
}

/**
 * Stamps any StructureDef centered at (cx0, cz0) resting firmly on baseY.
 * Clears an overhead air volume so mountains/trees never bury the structure.
 */
export function stampStructureDef(
  setW: (wx: number, wy: number, wz: number, id: BlockId) => void,
  fillGroundTo: (wx: number, wz: number, floorY: number, support: BlockId) => void,
  clearAbove: (wx: number, wz: number, minY: number, maxY: number) => void,
  def: StructureDef,
  cx0: number,
  cz0: number,
  baseY: number
): void {
  const hw = Math.floor(def.w / 2);
  const hd = Math.floor(def.d / 2);
  const x0 = cx0 - hw;
  const x1 = x0 + def.w - 1;
  const z0 = cz0 - hd;
  const z1 = z0 + def.d - 1;
  const p = def.palette;

  // Clear padded air box + build solid foundation down to terrain
  for (let z = z0 - 1; z <= z1 + 1; z++) {
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      clearAbove(x, z, baseY + 1, baseY + def.h + 4);
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) {
        setW(x, baseY, z, p.floor);
        fillGroundTo(x, z, baseY, p.trim);
      }
    }
  }

  const doorX = Math.floor((x0 + x1) / 2);
  const isCorner = (x: number, z: number) => (x === x0 || x === x1) && (z === z0 || z === z1);
  const isWall = (x: number, z: number) => x === x0 || x === x1 || z === z0 || z === z1;

  if (def.style === 'pyramid') {
    let layer = 0;
    while (x0 + layer <= x1 - layer && z0 + layer <= z1 - layer && layer < def.h) {
      for (let z = z0 + layer; z <= z1 - layer; z++) {
        for (let x = x0 + layer; x <= x1 - layer; x++) {
          const edge = x === x0 + layer || x === x1 - layer || z === z0 + layer || z === z1 - layer;
          if (edge) {
            setW(x, baseY + 1 + layer, z, layer % 3 === 1 ? p.trim : p.wall);
          } else if (layer === 0 && (x === doorX || z === cz0)) {
            // Hollow entrance chamber
          }
        }
      }
      layer++;
    }
    setW(doorX, baseY + 1, z1, BlockId.AIR);
    setW(doorX, baseY + 2, z1, BlockId.AIR);
    setW(cx0, baseY + 1 + layer, cz0, p.accent);
    setW(cx0, baseY + 2 + layer, cz0, p.light);
  } else if (def.style === 'obelisk') {
    const pillarH = Math.max(8, def.h - 2);
    for (let z = cz0 - 2; z <= cz0 + 2; z++) {
      for (let x = cx0 - 2; x <= cx0 + 2; x++) {
        setW(x, baseY + 1, z, p.trim);
      }
    }
    for (let y = 2; y <= pillarH; y++) {
      const r = y < 5 ? 1 : 0;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          setW(cx0 + dx, baseY + y, cz0 + dz, y % 3 === 0 ? p.accent : p.wall);
        }
      }
    }
    setW(cx0, baseY + pillarH + 1, cz0, p.light);
  } else if (def.style === 'arch') {
    for (let y = 1; y <= def.h - 2; y++) {
      for (let z = z0; z <= z1; z++) {
        setW(x0, baseY + y, z, p.wall);
        setW(x0 + 1, baseY + y, z, p.trim);
        setW(x1, baseY + y, z, p.wall);
        setW(x1 - 1, baseY + y, z, p.trim);
      }
    }
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        setW(x, baseY + def.h - 1, z, p.roof);
        if (x === x0 || x === x1 || z === z0 || z === z1) {
          setW(x, baseY + def.h, z, p.accent);
        }
      }
    }
    setW(x0 + 1, baseY + 2, z1, p.light);
    setW(x1 - 1, baseY + 2, z1, p.light);
  } else if (def.style === 'tower' || def.style === 'lighthouse' || def.style === 'windmill') {
    const towerH = def.h - 3;
    for (let y = 1; y <= towerH; y++) {
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          if (!isWall(x, z)) continue;
          if (z === z1 && x === doorX && y <= 2) continue;
          const stripe = def.style === 'lighthouse' && Math.floor(y / 3) % 2 === 1;
          const isWin = y >= 4 && y % 4 === 1 && (x === cx0 || z === cz0);
          setW(x, baseY + y, z, isWin ? p.glass : isCorner(x, z) ? p.trim : stripe ? p.accent : p.wall);
        }
      }
    }
    // Lantern gallery / battlements
    for (let z = z0 - 1; z <= z1 + 1; z++) {
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        setW(x, baseY + towerH + 1, z, p.trim);
        const rim = x === x0 - 1 || x === x1 + 1 || z === z0 - 1 || z === z1 + 1;
        if (rim && ((x + z) & 1) === 0) {
          setW(x, baseY + towerH + 2, z, p.roof);
        }
      }
    }
    if (def.style === 'lighthouse') {
      for (let z = cz0 - 1; z <= cz0 + 1; z++) {
        for (let x = cx0 - 1; x <= cx0 + 1; x++) {
          setW(x, baseY + towerH + 2, z, p.light);
        }
      }
      setW(cx0, baseY + towerH + 3, cz0, p.roof);
    } else if (def.style === 'windmill') {
      // Sails facing +Z
      for (let k = -4; k <= 4; k++) {
        setW(cx0 + k, baseY + towerH - 2, z1 + 1, k === 0 ? p.trim : BlockId.WHITE_WOOL);
        setW(cx0, baseY + towerH - 2 + k, z1 + 1, k === 0 ? p.trim : BlockId.WHITE_WOOL);
      }
    }
  } else if (def.style === 'pagoda') {
    const tiers = 3;
    let curY = baseY + 1;
    for (let t = 0; t < tiers; t++) {
      const inset = t;
      const tierH = 3;
      for (let y = 0; y < tierH; y++) {
        for (let z = z0 + inset; z <= z1 - inset; z++) {
          for (let x = x0 + inset; x <= x1 - inset; x++) {
            const wall = x === x0 + inset || x === x1 - inset || z === z0 + inset || z === z1 - inset;
            if (!wall) continue;
            if (t === 0 && z === z1 && x === doorX && y <= 1) continue;
            setW(x, curY + y, z, y === 1 && (x === cx0 || z === cz0) ? p.glass : p.wall);
          }
        }
      }
      // Curved overhanging eaves
      for (let z = z0 + inset - 1; z <= z1 - inset + 1; z++) {
        for (let x = x0 + inset - 1; x <= x1 - inset + 1; x++) {
          setW(x, curY + tierH, z, p.roof);
        }
      }
      curY += tierH + 1;
    }
    setW(cx0, curY, cz0, p.accent);
    setW(cx0, curY + 1, cz0, p.light);
  } else if (def.style === 'ruin' || def.style === 'arena') {
    const wallH = def.style === 'arena' ? 4 : 3;
    for (let y = 1; y <= wallH; y++) {
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          if (!isWall(x, z)) continue;
          if (z === z1 && Math.abs(x - doorX) <= 1 && y <= 2) continue;
          const broken = def.style === 'ruin' && ((x * 7 + z * 13 + y * 19) & 3) === 0;
          if (broken) continue;
          setW(x, baseY + y, z, isCorner(x, z) ? p.trim : p.wall);
        }
      }
    }
    if (def.style === 'arena') {
      setW(cx0, baseY, cz0, p.accent);
      setW(x0 + 1, baseY + 1, z0 + 1, p.light);
      setW(x1 - 1, baseY + 1, z0 + 1, p.light);
      setW(x0 + 1, baseY + 1, z1 - 1, p.light);
      setW(x1 - 1, baseY + 1, z1 - 1, p.light);
    }
  } else {
    // Classic enclosed architectural builds: villa, manor, temple, cabin, pavilion, fortress, dome, bunker, greenhouse, market
    const wallH =
      def.style === 'manor' || def.style === 'fortress' ? 6 :
      def.style === 'villa' || def.style === 'temple' ? 5 :
      4;

    const openSides = def.style === 'pavilion' || def.style === 'market';
    const glassWalls = def.style === 'greenhouse';

    for (let y = 1; y <= wallH; y++) {
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          if (!isWall(x, z)) continue;
          if (z === z1 && (x === doorX || (def.w >= 9 && x === doorX + 1)) && y <= 2) continue;
          if (openSides && !isCorner(x, z)) continue;
          if (isCorner(x, z)) {
            setW(x, baseY + y, z, p.trim);
          } else if (glassWalls) {
            setW(x, baseY + y, z, y === 1 ? p.trim : p.glass);
          } else if (y === 2 || (wallH >= 5 && y === 4)) {
            const win = ((x + z) & 1) === 0;
            setW(x, baseY + y, z, win ? p.glass : p.wall);
          } else {
            setW(x, baseY + y, z, p.wall);
          }
        }
      }
    }

    // Roof treatment
    const roofY = baseY + wallH + 1;
    if (def.style === 'dome') {
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          const dist = Math.hypot(x - cx0, z - cz0);
          const ry = Math.round(Math.max(0, 3.2 - dist * 0.65));
          for (let y = 0; y <= ry; y++) {
            setW(x, roofY + y, z, y === ry ? p.glass : p.roof);
          }
        }
      }
    } else if (def.style === 'fortress') {
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          setW(x, roofY, z, p.roof);
          if (isWall(x, z) && ((x + z) & 1) === 0) {
            setW(x, roofY + 1, z, p.trim);
          }
        }
      }
    } else {
      const overhang = def.style === 'bunker' ? 0 : 1;
      for (let z = z0 - overhang; z <= z1 + overhang; z++) {
        for (let x = x0 - overhang; x <= x1 + overhang; x++) {
          setW(x, roofY, z, p.roof);
        }
      }
      if (def.style !== 'villa' && def.style !== 'bunker') {
        for (let z = z0 + 1; z <= z1 - 1; z++) {
          for (let x = x0 + 1; x <= x1 - 1; x++) {
            setW(x, roofY + 1, z, p.roof);
          }
        }
      }
      if (def.style === 'villa') {
        // Modern rooftop accent strip
        for (let x = x0; x <= x1; x++) {
          setW(x, roofY + 1, z0, p.accent);
        }
      }
    }
  }

  // Interior furnishing
  setW(cx0, baseY + 2, cz0, p.light);
  if (def.hasChest) {
    setW(x0 + 1, baseY + 1, z0 + 1, BlockId.CHEST);
  }
  if (def.hasTable) {
    setW(x1 - 1, baseY + 1, z0 + 1, BlockId.CRAFTING_TABLE);
  }
  if (def.hasBed && def.w >= 7 && def.d >= 7) {
    setW(x0 + 1, baseY + 1, z1 - 2, BlockId.BED);
  }
  // Entrance light beacons
  setW(doorX - 1, baseY + 1, z1 + 1, p.light);
  setW(doorX + 1, baseY + 1, z1 + 1, p.light);
}
