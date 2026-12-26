export enum BlockId {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  COAL_ORE = 5,
  IRON_ORE = 6,
  OAK_LOG = 7,
  BIRCH_LOG = 8,
  OAK_LEAVES = 9,
  BIRCH_LEAVES = 10,
  OAK_PLANKS = 11,
  SAND = 12,
  WATER = 13,
  GLASS = 14,
  CRAFTING_TABLE = 15,
  TORCH = 16,
  CHERRY_LOG = 17,
  CHERRY_LEAVES = 18,
  WHITE_WOOL = 19,
  BED = 20,
  CHEST = 21,
  DIAMOND_ORE = 22,
  DIAMOND_BLOCK = 23,
  BED_HEAD = 24,
  MUD = 25,
  MYCELIUM = 26,
  RED_MUSHROOM_BLOCK = 27,
  BROWN_MUSHROOM_BLOCK = 28,
  MUSHROOM_STEM = 29,
  LILY_PAD = 30,
  STONE_BRICKS = 31,
  BRICKS = 32,
  SANDSTONE = 33,
  CHERRY_PLANKS = 34,
  BIRCH_PLANKS = 35,
  GLOWSTONE = 36,
  SNOW = 37,
  ICE = 38,
  TERRACOTTA = 39,
  RED_SAND = 40,
  CACTUS = 41,
  BLUE_LEAVES = 42,
  MEADOW_GRASS = 43,
  BLUE_FLOWER = 44,
  YELLOW_FLOWER = 45,
  RED_POPPY = 46,
  WHITE_DAISY = 47,
}

export type BiomeType =
  | 'Azure Plains'
  | 'Oak Forest'
  | 'Cherry Blossom'
  | 'Swamp'
  | 'Mushroom Island'
  | 'Snowy Tundra'
  | 'Desert'
  | 'Mesa Canyon'
  | 'Jungle'
  | 'Mountain'
  | 'Herobrine'
  | 'Sandy Cove';

export const ALL_BIOMES: BiomeType[] = [
  'Azure Plains',
  'Oak Forest',
  'Cherry Blossom',
  'Swamp',
  'Mushroom Island',
  'Snowy Tundra',
  'Desert',
  'Mesa Canyon',
  'Jungle',
  'Mountain',
  'Herobrine',
  'Sandy Cove',
];

export type ArmorSlotKind = 'helmet' | 'chestplate' | 'leggings' | 'boots';

export type ItemId =
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'cobblestone'
  | 'coal_ore'
  | 'iron_ore'
  | 'diamond_ore'
  | 'diamond_block'
  | 'oak_log'
  | 'birch_log'
  | 'cherry_log'
  | 'oak_leaves'
  | 'birch_leaves'
  | 'cherry_leaves'
  | 'oak_planks'
  | 'white_wool'
  | 'bed'
  | 'chest'
  | 'sand'
  | 'glass'
  | 'crafting_table'
  | 'torch'
  | 'mud'
  | 'mycelium'
  | 'red_mushroom_block'
  | 'brown_mushroom_block'
  | 'mushroom_stem'
  | 'lily_pad'
  | 'stone_bricks'
  | 'bricks'
  | 'sandstone'
  | 'cherry_planks'
  | 'birch_planks'
  | 'glowstone'
  | 'snow'
  | 'ice'
  | 'terracotta'
  | 'red_sand'
  | 'cactus'
  | 'blue_leaves'
  | 'meadow_grass'
  | 'blue_flower'
  | 'yellow_flower'
  | 'red_poppy'
  | 'white_daisy'
  | 'stick'
  | 'coal'
  | 'raw_iron'
  | 'diamond'
  | 'wood_axe'
  | 'wood_pickaxe'
  | 'stone_axe'
  | 'stone_pickaxe'
  | 'diamond_axe'
  | 'diamond_pickaxe'
  | 'diamond_helmet'
  | 'diamond_chestplate'
  | 'diamond_leggings'
  | 'diamond_boots';

export type ToolKind = 'axe' | 'pickaxe' | 'shovel' | 'none';

export interface BlockDefinition {
  id: BlockId;
  name: string;
  solid: boolean;
  transparent: boolean;
  liquid: boolean;
  hardness: number; // seconds to break by bare hand
  preferredTool: ToolKind;
  dropItem: ItemId | null;
  dropCount: number;
  particleColor: string;
  emissive?: boolean;
}

export interface ItemDefinition {
  id: ItemId;
  name: string;
  category: 'block' | 'material' | 'tool' | 'armor';
  maxStack: number;
  placeBlock?: BlockId;
  toolKind?: ToolKind;
  toolTier?: number;
  speedMultiplier?: number;
  armorSlot?: ArmorSlotKind;
  armorPoints?: number;
  accentColor: string;
  description: string;
}

export interface InventorySlot {
  itemId: ItemId;
  count: number;
}

export type NullableSlot = InventorySlot | null;

export interface CraftingRecipe {
  id: string;
  name: string;
  output: InventorySlot;
  // 2x2 (length 4) or 3x3 (length 9) flattened row-major grid
  // If shapeless is true, ingredients can appear in any cells
  shapeless?: boolean;
  requiresTable?: boolean;
  pattern: (ItemId | null)[];
  hint: string;
}

export type GameModeState =
  | 'title'
  | 'playing'
  | 'inventory'
  | 'chest'
  | 'paused'
  | 'victory'
  | 'dusk';

export interface ChallengeGoals {
  logsGathered: number;
  logsTarget: number;
  stoneMined: number;
  stoneTarget: number;
  itemsCrafted: number;
  craftTarget: number;
  shelterPlaced: number;
  shelterTarget: number;
}

export type TimePhaseLabel = 'Morning' | 'Day' | 'Sunset' | 'Night' | 'Dawn';
export type TimePreset = 'day' | 'night' | 'sunrise' | 'midnight';
export type WeatherType = 'clear' | 'rain' | 'thunder';
export type PovMode = 'first' | 'third_back' | 'third_front';

export interface HudSnapshot {
  worldId: string;
  worldName: string;
  mode: GameModeState;
  povMode: PovMode;
  dayProgress: number; // 0.0 -> 1.0 full continuous day-night cycle
  timePhaseLabel: TimePhaseLabel;
  secondsRemaining: number;
  endlessMode: boolean;
  selectedHotbarIndex: number;
  hotbar: NullableSlot[];
  bag: NullableSlot[];
  armor: NullableSlot[];
  armorDefense: number;
  craftGrid: NullableSlot[];
  craftOutput: NullableSlot;
  cursorSlot: NullableSlot;
  activeChestSlots: NullableSlot[] | null;
  targetBlockName: string | null;
  targetBreakProgress: number; // 0..1
  biomeName: string;
  playerCoords: [number, number, number];
  goals: ChallengeGoals;
  muted: boolean;
  seed: number;
  lastSavedAt: number | null;
  usingCraftingTable: boolean;
  isFlying: boolean;
  statusToast: string | null;
  textureRevision: number;
}

export const DAY_DURATION_SECONDS = 480; // 8-minute continuous full day-night cycle

export const BLOCK_DEFS: Record<BlockId, BlockDefinition> = {
  [BlockId.AIR]: {
    id: BlockId.AIR,
    name: 'Air',
    solid: false,
    transparent: true,
    liquid: false,
    hardness: 0,
    preferredTool: 'none',
    dropItem: null,
    dropCount: 0,
    particleColor: '#ffffff',
  },
  [BlockId.GRASS]: {
    id: BlockId.GRASS,
    name: 'Grass Block',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.55,
    preferredTool: 'shovel',
    dropItem: 'dirt',
    dropCount: 1,
    particleColor: '#5B9A47',
  },
  [BlockId.DIRT]: {
    id: BlockId.DIRT,
    name: 'Dirt',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.45,
    preferredTool: 'shovel',
    dropItem: 'dirt',
    dropCount: 1,
    particleColor: '#8B5E3C',
  },
  [BlockId.STONE]: {
    id: BlockId.STONE,
    name: 'Stone',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 1.85,
    preferredTool: 'pickaxe',
    dropItem: 'cobblestone',
    dropCount: 1,
    particleColor: '#7C848E',
  },
  [BlockId.COBBLESTONE]: {
    id: BlockId.COBBLESTONE,
    name: 'Cobblestone',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 1.7,
    preferredTool: 'pickaxe',
    dropItem: 'cobblestone',
    dropCount: 1,
    particleColor: '#697078',
  },
  [BlockId.COAL_ORE]: {
    id: BlockId.COAL_ORE,
    name: 'Coal Ore',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 2.1,
    preferredTool: 'pickaxe',
    dropItem: 'coal',
    dropCount: 2,
    particleColor: '#3D4249',
  },
  [BlockId.IRON_ORE]: {
    id: BlockId.IRON_ORE,
    name: 'Iron Ore',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 2.35,
    preferredTool: 'pickaxe',
    dropItem: 'raw_iron',
    dropCount: 1,
    particleColor: '#B5896B',
  },
  [BlockId.OAK_LOG]: {
    id: BlockId.OAK_LOG,
    name: 'Oak Log',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.95,
    preferredTool: 'axe',
    dropItem: 'oak_log',
    dropCount: 1,
    particleColor: '#7A5430',
  },
  [BlockId.BIRCH_LOG]: {
    id: BlockId.BIRCH_LOG,
    name: 'Birch Log',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.9,
    preferredTool: 'axe',
    dropItem: 'birch_log',
    dropCount: 1,
    particleColor: '#DAD6CA',
  },
  [BlockId.OAK_LEAVES]: {
    id: BlockId.OAK_LEAVES,
    name: 'Oak Leaves',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.25,
    preferredTool: 'none',
    dropItem: 'oak_leaves',
    dropCount: 1,
    particleColor: '#4B8B3B',
  },
  [BlockId.BIRCH_LEAVES]: {
    id: BlockId.BIRCH_LEAVES,
    name: 'Birch Leaves',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.25,
    preferredTool: 'none',
    dropItem: 'birch_leaves',
    dropCount: 1,
    particleColor: '#6AA34E',
  },
  [BlockId.OAK_PLANKS]: {
    id: BlockId.OAK_PLANKS,
    name: 'Oak Planks',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.8,
    preferredTool: 'axe',
    dropItem: 'oak_planks',
    dropCount: 1,
    particleColor: '#B98A52',
  },
  [BlockId.SAND]: {
    id: BlockId.SAND,
    name: 'River Sand',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.4,
    preferredTool: 'shovel',
    dropItem: 'sand',
    dropCount: 1,
    particleColor: '#DEC98F',
  },
  [BlockId.WATER]: {
    id: BlockId.WATER,
    name: 'Water',
    solid: false,
    transparent: true,
    liquid: true,
    hardness: 99,
    preferredTool: 'none',
    dropItem: null,
    dropCount: 0,
    particleColor: '#3E82B8',
  },
  [BlockId.GLASS]: {
    id: BlockId.GLASS,
    name: 'Glass Block',
    solid: true,
    transparent: true,
    liquid: false,
    hardness: 0.35,
    preferredTool: 'pickaxe',
    dropItem: 'glass',
    dropCount: 1,
    particleColor: '#C9EBF5',
  },
  [BlockId.CRAFTING_TABLE]: {
    id: BlockId.CRAFTING_TABLE,
    name: 'Crafting Table',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.9,
    preferredTool: 'axe',
    dropItem: 'crafting_table',
    dropCount: 1,
    particleColor: '#A97843',
  },
  [BlockId.TORCH]: {
    id: BlockId.TORCH,
    name: 'Camp Torch',
    solid: false,
    transparent: true,
    liquid: false,
    hardness: 0.15,
    preferredTool: 'none',
    dropItem: 'torch',
    dropCount: 1,
    particleColor: '#FFAF38',
    emissive: true,
  },
  [BlockId.CHERRY_LOG]: {
    id: BlockId.CHERRY_LOG,
    name: 'Cherry Log',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 1.5,
    preferredTool: 'axe',
    dropItem: 'cherry_log',
    dropCount: 1,
    particleColor: '#5B3740',
  },
  [BlockId.CHERRY_LEAVES]: {
    id: BlockId.CHERRY_LEAVES,
    name: 'Cherry Blossoms',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.25,
    preferredTool: 'none',
    dropItem: 'cherry_leaves',
    dropCount: 1,
    particleColor: '#F59CC2',
  },
  [BlockId.WHITE_WOOL]: {
    id: BlockId.WHITE_WOOL,
    name: 'White Wool',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.5,
    preferredTool: 'none',
    dropItem: 'white_wool',
    dropCount: 1,
    particleColor: '#F3F2EE',
  },
  [BlockId.BED]: {
    id: BlockId.BED,
    name: 'Wool Bed',
    solid: true,
    transparent: true,
    liquid: false,
    hardness: 0.45,
    preferredTool: 'axe',
    dropItem: 'bed',
    dropCount: 1,
    particleColor: '#C8433E',
  },
  [BlockId.CHEST]: {
    id: BlockId.CHEST,
    name: 'Storage Chest',
    solid: true,
    transparent: true,
    liquid: false,
    hardness: 1.1,
    preferredTool: 'axe',
    dropItem: 'chest',
    dropCount: 1,
    particleColor: '#B37F43',
  },
  [BlockId.DIAMOND_ORE]: {
    id: BlockId.DIAMOND_ORE,
    name: 'Diamond Ore',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 3.0,
    preferredTool: 'pickaxe',
    dropItem: 'diamond',
    dropCount: 1,
    particleColor: '#4CE0D2',
  },
  [BlockId.DIAMOND_BLOCK]: {
    id: BlockId.DIAMOND_BLOCK,
    name: 'Block of Diamond',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 3.2,
    preferredTool: 'pickaxe',
    dropItem: 'diamond_block',
    dropCount: 1,
    particleColor: '#5AF2E5',
  },
  [BlockId.BED_HEAD]: {
    id: BlockId.BED_HEAD,
    name: 'Wool Bed',
    solid: true,
    transparent: true,
    liquid: false,
    hardness: 0.45,
    preferredTool: 'axe',
    dropItem: 'bed',
    dropCount: 1,
    particleColor: '#F3F2EE',
  },
  [BlockId.MUD]: {
    id: BlockId.MUD,
    name: 'Swamp Mud',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.45,
    preferredTool: 'shovel',
    dropItem: 'mud',
    dropCount: 1,
    particleColor: '#4A3D38',
  },
  [BlockId.MYCELIUM]: {
    id: BlockId.MYCELIUM,
    name: 'Mycelium',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.55,
    preferredTool: 'shovel',
    dropItem: 'mycelium',
    dropCount: 1,
    particleColor: '#766779',
  },
  [BlockId.RED_MUSHROOM_BLOCK]: {
    id: BlockId.RED_MUSHROOM_BLOCK,
    name: 'Red Mushroom Cap',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.4,
    preferredTool: 'axe',
    dropItem: 'red_mushroom_block',
    dropCount: 1,
    particleColor: '#C8342F',
  },
  [BlockId.BROWN_MUSHROOM_BLOCK]: {
    id: BlockId.BROWN_MUSHROOM_BLOCK,
    name: 'Brown Mushroom Cap',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.4,
    preferredTool: 'axe',
    dropItem: 'brown_mushroom_block',
    dropCount: 1,
    particleColor: '#98724E',
  },
  [BlockId.MUSHROOM_STEM]: {
    id: BlockId.MUSHROOM_STEM,
    name: 'Mushroom Stem',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.45,
    preferredTool: 'axe',
    dropItem: 'mushroom_stem',
    dropCount: 1,
    particleColor: '#DCD6CB',
  },
  [BlockId.LILY_PAD]: {
    id: BlockId.LILY_PAD,
    name: 'Lily Pad',
    solid: false,
    transparent: true,
    liquid: false,
    hardness: 0.15,
    preferredTool: 'none',
    dropItem: 'lily_pad',
    dropCount: 1,
    particleColor: '#4B8E37',
  },
  [BlockId.STONE_BRICKS]: {
    id: BlockId.STONE_BRICKS,
    name: 'Stone Bricks',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 1.5,
    preferredTool: 'pickaxe',
    dropItem: 'stone_bricks',
    dropCount: 1,
    particleColor: '#808489',
  },
  [BlockId.BRICKS]: {
    id: BlockId.BRICKS,
    name: 'Red Bricks',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 1.6,
    preferredTool: 'pickaxe',
    dropItem: 'bricks',
    dropCount: 1,
    particleColor: '#9C523E',
  },
  [BlockId.SANDSTONE]: {
    id: BlockId.SANDSTONE,
    name: 'Sandstone',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 1.1,
    preferredTool: 'pickaxe',
    dropItem: 'sandstone',
    dropCount: 1,
    particleColor: '#D6C494',
  },
  [BlockId.CHERRY_PLANKS]: {
    id: BlockId.CHERRY_PLANKS,
    name: 'Cherry Planks',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.9,
    preferredTool: 'axe',
    dropItem: 'cherry_planks',
    dropCount: 1,
    particleColor: '#E0A8AA',
  },
  [BlockId.BIRCH_PLANKS]: {
    id: BlockId.BIRCH_PLANKS,
    name: 'Birch Planks',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.9,
    preferredTool: 'axe',
    dropItem: 'birch_planks',
    dropCount: 1,
    particleColor: '#CEBA83',
  },
  [BlockId.GLOWSTONE]: {
    id: BlockId.GLOWSTONE,
    name: 'Glowstone',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.5,
    preferredTool: 'pickaxe',
    dropItem: 'glowstone',
    dropCount: 1,
    particleColor: '#F6D365',
  },
  [BlockId.SNOW]: {
    id: BlockId.SNOW,
    name: 'Snow Block',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.35,
    preferredTool: 'shovel',
    dropItem: 'snow',
    dropCount: 1,
    particleColor: '#F2F7FB',
  },
  [BlockId.ICE]: {
    id: BlockId.ICE,
    name: 'Glacier Ice',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.55,
    preferredTool: 'pickaxe',
    dropItem: 'ice',
    dropCount: 1,
    particleColor: '#9CD2F2',
  },
  [BlockId.TERRACOTTA]: {
    id: BlockId.TERRACOTTA,
    name: 'Terracotta',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 1.45,
    preferredTool: 'pickaxe',
    dropItem: 'terracotta',
    dropCount: 1,
    particleColor: '#B8694B',
  },
  [BlockId.RED_SAND]: {
    id: BlockId.RED_SAND,
    name: 'Red Sand',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.4,
    preferredTool: 'shovel',
    dropItem: 'red_sand',
    dropCount: 1,
    particleColor: '#C46838',
  },
  [BlockId.CACTUS]: {
    id: BlockId.CACTUS,
    name: 'Desert Cactus',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.4,
    preferredTool: 'none',
    dropItem: 'cactus',
    dropCount: 1,
    particleColor: '#4A8234',
  },
  [BlockId.BLUE_LEAVES]: {
    id: BlockId.BLUE_LEAVES,
    name: 'Azure Leaves',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.25,
    preferredTool: 'none',
    dropItem: 'blue_leaves',
    dropCount: 1,
    particleColor: '#5BA4F5',
  },
  [BlockId.MEADOW_GRASS]: {
    id: BlockId.MEADOW_GRASS,
    name: 'Meadow Grass',
    solid: true,
    transparent: false,
    liquid: false,
    hardness: 0.55,
    preferredTool: 'shovel',
    dropItem: 'meadow_grass',
    dropCount: 1,
    particleColor: '#4CC466',
  },
  [BlockId.BLUE_FLOWER]: {
    id: BlockId.BLUE_FLOWER,
    name: 'Azure Bluebell',
    solid: false,
    transparent: true,
    liquid: false,
    hardness: 0.1,
    preferredTool: 'none',
    dropItem: 'blue_flower',
    dropCount: 1,
    particleColor: '#4DA6FF',
  },
  [BlockId.YELLOW_FLOWER]: {
    id: BlockId.YELLOW_FLOWER,
    name: 'Golden Dandelion',
    solid: false,
    transparent: true,
    liquid: false,
    hardness: 0.1,
    preferredTool: 'none',
    dropItem: 'yellow_flower',
    dropCount: 1,
    particleColor: '#F6D32D',
  },
  [BlockId.RED_POPPY]: {
    id: BlockId.RED_POPPY,
    name: 'Scarlet Poppy',
    solid: false,
    transparent: true,
    liquid: false,
    hardness: 0.1,
    preferredTool: 'none',
    dropItem: 'red_poppy',
    dropCount: 1,
    particleColor: '#E03C31',
  },
  [BlockId.WHITE_DAISY]: {
    id: BlockId.WHITE_DAISY,
    name: 'Meadow Daisy',
    solid: false,
    transparent: true,
    liquid: false,
    hardness: 0.1,
    preferredTool: 'none',
    dropItem: 'white_daisy',
    dropCount: 1,
    particleColor: '#F4F7FA',
  },
};

export const ITEM_DEFS: Record<ItemId, ItemDefinition> = {
  grass: {
    id: 'grass',
    name: 'Grass Block',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.GRASS,
    accentColor: '#5B9A47',
    description: 'Lush meadow turf block.',
  },
  dirt: {
    id: 'dirt',
    name: 'Dirt',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.DIRT,
    accentColor: '#8B5E3C',
    description: 'Packed earth soil for foundations.',
  },
  stone: {
    id: 'stone',
    name: 'Stone',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.STONE,
    accentColor: '#7C848E',
    description: 'Solid cliff rock.',
  },
  cobblestone: {
    id: 'cobblestone',
    name: 'Cobblestone',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.COBBLESTONE,
    accentColor: '#697078',
    description: 'Chipped stone ready for walls and tools.',
  },
  coal_ore: {
    id: 'coal_ore',
    name: 'Coal Ore',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.COAL_ORE,
    accentColor: '#3D4249',
    description: 'Stone laced with dark fuel seams.',
  },
  iron_ore: {
    id: 'iron_ore',
    name: 'Iron Ore',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.IRON_ORE,
    accentColor: '#B5896B',
    description: 'Mineral-rich cliff ore.',
  },
  oak_log: {
    id: 'oak_log',
    name: 'Oak Log',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.OAK_LOG,
    accentColor: '#7A5430',
    description: 'Sturdy timber harvested from oak trees.',
  },
  birch_log: {
    id: 'birch_log',
    name: 'Birch Log',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.BIRCH_LOG,
    accentColor: '#DAD6CA',
    description: 'Pale bark timber from birch groves.',
  },
  cherry_log: {
    id: 'cherry_log',
    name: 'Cherry Log',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.CHERRY_LOG,
    accentColor: '#5B3740',
    description: 'Dark rosy timber from Cherry Blossom groves.',
  },
  oak_leaves: {
    id: 'oak_leaves',
    name: 'Oak Leaves',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.OAK_LEAVES,
    accentColor: '#4B8B3B',
    description: 'Dense forest canopy foliage.',
  },
  birch_leaves: {
    id: 'birch_leaves',
    name: 'Birch Leaves',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.BIRCH_LEAVES,
    accentColor: '#6AA34E',
    description: 'Light sunlit birch foliage.',
  },
  cherry_leaves: {
    id: 'cherry_leaves',
    name: 'Cherry Blossoms',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.CHERRY_LEAVES,
    accentColor: '#F59CC2',
    description: 'Pink blossom canopy from Cherry Blossom trees.',
  },
  oak_planks: {
    id: 'oak_planks',
    name: 'Oak Planks',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.OAK_PLANKS,
    accentColor: '#B98A52',
    description: 'Milled lumber for building warm shelters.',
  },
  sand: {
    id: 'sand',
    name: 'River Sand',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.SAND,
    accentColor: '#DEC98F',
    description: 'Fine golden shore sand.',
  },
  glass: {
    id: 'glass',
    name: 'Glass Block',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.GLASS,
    accentColor: '#C9EBF5',
    description: 'Clear window block forged from sand.',
  },
  crafting_table: {
    id: 'crafting_table',
    name: 'Crafting Table',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.CRAFTING_TABLE,
    accentColor: '#A97843',
    description: 'Sturdy timber workbench.',
  },
  torch: {
    id: 'torch',
    name: 'Camp Torch',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.TORCH,
    accentColor: '#FFAF38',
    description: 'Lights up your shelter before dusk.',
  },
  stick: {
    id: 'stick',
    name: 'Wooden Stick',
    category: 'material',
    maxStack: 64,
    accentColor: '#9C6D3E',
    description: 'Essential handle for tools and torches.',
  },
  coal: {
    id: 'coal',
    name: 'Coal Chunk',
    category: 'material',
    maxStack: 64,
    accentColor: '#2B2F36',
    description: 'Combustible fuel for torches and glass.',
  },
  raw_iron: {
    id: 'raw_iron',
    name: 'Raw Iron',
    category: 'material',
    maxStack: 64,
    accentColor: '#C59A7C',
    description: 'Heavy metallic ore nugget.',
  },
  wood_axe: {
    id: 'wood_axe',
    name: 'Wooden Axe',
    category: 'tool',
    maxStack: 1,
    toolKind: 'axe',
    toolTier: 1,
    speedMultiplier: 3.2,
    accentColor: '#C2935B',
    description: 'Chops oak and birch logs rapidly.',
  },
  wood_pickaxe: {
    id: 'wood_pickaxe',
    name: 'Wooden Pickaxe',
    category: 'tool',
    maxStack: 1,
    toolKind: 'pickaxe',
    toolTier: 1,
    speedMultiplier: 3.4,
    accentColor: '#C2935B',
    description: 'Breaks stone and coal ore cleanly.',
  },
  stone_axe: {
    id: 'stone_axe',
    name: 'Stone Axe',
    category: 'tool',
    maxStack: 1,
    toolKind: 'axe',
    toolTier: 2,
    speedMultiplier: 4.8,
    accentColor: '#8B939D',
    description: 'Heavy stone blade for fast timber harvesting.',
  },
  stone_pickaxe: {
    id: 'stone_pickaxe',
    name: 'Stone Pickaxe',
    category: 'tool',
    maxStack: 1,
    toolKind: 'pickaxe',
    toolTier: 2,
    speedMultiplier: 5.2,
    accentColor: '#8B939D',
    description: 'Carves cliffs and ore veins with ease.',
  },
  diamond_ore: {
    id: 'diamond_ore',
    name: 'Diamond Ore',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.DIAMOND_ORE,
    accentColor: '#4CE0D2',
    description: 'Deep stone veined with luminous cyan crystals.',
  },
  diamond_block: {
    id: 'diamond_block',
    name: 'Block of Diamond',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.DIAMOND_BLOCK,
    accentColor: '#5AF2E5',
    description: 'Solid forged prism of nine pure diamonds.',
  },
  white_wool: {
    id: 'white_wool',
    name: 'White Wool',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.WHITE_WOOL,
    accentColor: '#F3F2EE',
    description: 'Soft fleece sheared or collected from sheep.',
  },
  mud: {
    id: 'mud',
    name: 'Swamp Mud',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.MUD,
    accentColor: '#4A3D38',
    description: 'Damp mineral-rich soil from swamp basins.',
  },
  mycelium: {
    id: 'mycelium',
    name: 'Mycelium',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.MYCELIUM,
    accentColor: '#766779',
    description: 'Spore-dusted earth native to Mushroom Islands.',
  },
  red_mushroom_block: {
    id: 'red_mushroom_block',
    name: 'Red Mushroom Cap',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.RED_MUSHROOM_BLOCK,
    accentColor: '#C8342F',
    description: 'Spotted scarlet block from giant red mushrooms.',
  },
  brown_mushroom_block: {
    id: 'brown_mushroom_block',
    name: 'Brown Mushroom Cap',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.BROWN_MUSHROOM_BLOCK,
    accentColor: '#98724E',
    description: 'Warm tan block from giant brown mushrooms.',
  },
  mushroom_stem: {
    id: 'mushroom_stem',
    name: 'Mushroom Stem',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.MUSHROOM_STEM,
    accentColor: '#DCD6CB',
    description: 'Pale fibrous stalk supporting giant mushrooms.',
  },
  lily_pad: {
    id: 'lily_pad',
    name: 'Lily Pad',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.LILY_PAD,
    accentColor: '#4B8E37',
    description: 'Broad green water pad that floats on swamp pools.',
  },
  bed: {
    id: 'bed',
    name: 'Wool Bed',
    category: 'block',
    maxStack: 1,
    placeBlock: BlockId.BED,
    accentColor: '#C8433E',
    description: 'Sleep at sunset or night to rest until dawn.',
  },
  chest: {
    id: 'chest',
    name: 'Storage Chest',
    category: 'block',
    maxStack: 16,
    placeBlock: BlockId.CHEST,
    accentColor: '#B37F43',
    description: 'Stores up to 27 stacks of gear and loot.',
  },
  diamond: {
    id: 'diamond',
    name: 'Diamond',
    category: 'material',
    maxStack: 64,
    accentColor: '#4CE0D2',
    description: 'Rare crystalline gem found deep underground or in chests.',
  },
  diamond_axe: {
    id: 'diamond_axe',
    name: 'Diamond Axe',
    category: 'tool',
    maxStack: 1,
    toolKind: 'axe',
    toolTier: 4,
    speedMultiplier: 9.0,
    accentColor: '#4CE0D2',
    description: 'Masterwork cyan blade that fells timber in an instant.',
  },
  diamond_pickaxe: {
    id: 'diamond_pickaxe',
    name: 'Diamond Pickaxe',
    category: 'tool',
    maxStack: 1,
    toolKind: 'pickaxe',
    toolTier: 4,
    speedMultiplier: 9.5,
    accentColor: '#4CE0D2',
    description: 'Supreme crystalline pickaxe for deep ore veins.',
  },
  diamond_helmet: {
    id: 'diamond_helmet',
    name: 'Diamond Helmet',
    category: 'armor',
    maxStack: 1,
    armorSlot: 'helmet',
    armorPoints: 3,
    accentColor: '#4CE0D2',
    description: 'Forged diamond helm (+3 Defense).',
  },
  diamond_chestplate: {
    id: 'diamond_chestplate',
    name: 'Diamond Chestplate',
    category: 'armor',
    maxStack: 1,
    armorSlot: 'chestplate',
    armorPoints: 8,
    accentColor: '#4CE0D2',
    description: 'Heavy diamond cuirass (+8 Defense).',
  },
  diamond_leggings: {
    id: 'diamond_leggings',
    name: 'Diamond Leggings',
    category: 'armor',
    maxStack: 1,
    armorSlot: 'leggings',
    armorPoints: 6,
    accentColor: '#4CE0D2',
    description: 'Reinforced diamond greaves (+6 Defense).',
  },
  diamond_boots: {
    id: 'diamond_boots',
    name: 'Diamond Boots',
    category: 'armor',
    maxStack: 1,
    armorSlot: 'boots',
    armorPoints: 3,
    accentColor: '#4CE0D2',
    description: 'Sturdy diamond boots (+3 Defense).',
  },
  stone_bricks: {
    id: 'stone_bricks',
    name: 'Stone Bricks',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.STONE_BRICKS,
    accentColor: '#808489',
    description: 'Chiseled masonry blocks for castles & towers.',
  },
  bricks: {
    id: 'bricks',
    name: 'Red Bricks',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.BRICKS,
    accentColor: '#A0523E',
    description: 'Fired clay brickwork for cozy homes.',
  },
  sandstone: {
    id: 'sandstone',
    name: 'Sandstone',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.SANDSTONE,
    accentColor: '#D6C494',
    description: 'Carved warm desert stone for cove shrines.',
  },
  cherry_planks: {
    id: 'cherry_planks',
    name: 'Cherry Planks',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.CHERRY_PLANKS,
    accentColor: '#E0A8AA',
    description: 'Soft rose-tinted blossom timber planks.',
  },
  birch_planks: {
    id: 'birch_planks',
    name: 'Birch Planks',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.BIRCH_PLANKS,
    accentColor: '#CEBA83',
    description: 'Bright cream-toned birch wood planks.',
  },
  glowstone: {
    id: 'glowstone',
    name: 'Glowstone',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.GLOWSTONE,
    accentColor: '#F6D365',
    description: 'Warm glowing lantern block that lights the dark.',
  },
  snow: {
    id: 'snow',
    name: 'Snow Block',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.SNOW,
    accentColor: '#F2F7FB',
    description: 'Crisp packed snow native to Snowy Tundra peaks.',
  },
  ice: {
    id: 'ice',
    name: 'Glacier Ice',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.ICE,
    accentColor: '#9CD2F2',
    description: 'Clear frozen pond block from icy tundras.',
  },
  terracotta: {
    id: 'terracotta',
    name: 'Terracotta',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.TERRACOTTA,
    accentColor: '#B8694B',
    description: 'Warm baked orange clay strata from Mesa Canyons.',
  },
  red_sand: {
    id: 'red_sand',
    name: 'Red Sand',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.RED_SAND,
    accentColor: '#C46838',
    description: 'Rust-red canyon sand sculpted by desert winds.',
  },
  cactus: {
    id: 'cactus',
    name: 'Desert Cactus',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.CACTUS,
    accentColor: '#4A8234',
    description: 'Spiny desert pillar plant that thrives on sand.',
  },
  blue_leaves: {
    id: 'blue_leaves',
    name: 'Azure Leaves',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.BLUE_LEAVES,
    accentColor: '#5BA4F5',
    description: 'Shimmering sky-blue tree foliage from the Azure Plains.',
  },
  meadow_grass: {
    id: 'meadow_grass',
    name: 'Meadow Grass',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.MEADOW_GRASS,
    accentColor: '#4CC466',
    description: 'Lush sunlit grass turf from the vast Azure Plains.',
  },
  blue_flower: {
    id: 'blue_flower',
    name: 'Azure Bluebell',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.BLUE_FLOWER,
    accentColor: '#4DA6FF',
    description: 'Delicate sapphire wildflower blooming across meadows.',
  },
  yellow_flower: {
    id: 'yellow_flower',
    name: 'Golden Dandelion',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.YELLOW_FLOWER,
    accentColor: '#F6D32D',
    description: 'Bright sunlit yellow flower from the Azure Plains.',
  },
  red_poppy: {
    id: 'red_poppy',
    name: 'Scarlet Poppy',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.RED_POPPY,
    accentColor: '#E03C31',
    description: 'Vibrant red wildflower growing in grassy plains.',
  },
  white_daisy: {
    id: 'white_daisy',
    name: 'Meadow Daisy',
    category: 'block',
    maxStack: 64,
    placeBlock: BlockId.WHITE_DAISY,
    accentColor: '#F4F7FA',
    description: 'Soft white daisy with a warm golden center.',
  },
};

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'oak_planks_from_oak',
    name: 'Oak Planks (x4)',
    output: { itemId: 'oak_planks', count: 4 },
    shapeless: true,
    pattern: ['oak_log', null, null, null],
    hint: '1 Oak Log anywhere',
  },
  {
    id: 'oak_planks_from_birch',
    name: 'Birch Planks (x4)',
    output: { itemId: 'birch_planks', count: 4 },
    shapeless: true,
    pattern: ['birch_log', null, null, null],
    hint: '1 Birch Log anywhere',
  },
  {
    id: 'oak_planks_from_cherry',
    name: 'Cherry Planks (x4)',
    output: { itemId: 'cherry_planks', count: 4 },
    shapeless: true,
    pattern: ['cherry_log', null, null, null],
    hint: '1 Cherry Log anywhere',
  },
  {
    id: 'sticks_from_planks',
    name: 'Sticks (x4)',
    output: { itemId: 'stick', count: 4 },
    shapeless: false,
    pattern: ['oak_planks', null, 'oak_planks', null],
    hint: '2 Oak Planks stacked vertically',
  },
  {
    id: 'sticks_from_birch',
    name: 'Sticks (x4)',
    output: { itemId: 'stick', count: 4 },
    shapeless: false,
    pattern: ['birch_planks', null, 'birch_planks', null],
    hint: '2 Birch Planks stacked vertically',
  },
  {
    id: 'sticks_from_cherry',
    name: 'Sticks (x4)',
    output: { itemId: 'stick', count: 4 },
    shapeless: false,
    pattern: ['cherry_planks', null, 'cherry_planks', null],
    hint: '2 Cherry Planks stacked vertically',
  },
  {
    id: 'wood_pickaxe',
    name: 'Wooden Pickaxe',
    output: { itemId: 'wood_pickaxe', count: 1 },
    shapeless: false,
    pattern: ['oak_planks', 'oak_planks', null, 'stick'],
    hint: '2 Planks top + Stick bottom-right',
  },
  {
    id: 'wood_axe',
    name: 'Wooden Axe',
    output: { itemId: 'wood_axe', count: 1 },
    shapeless: false,
    pattern: ['oak_planks', 'oak_planks', 'stick', null],
    hint: '2 Planks top + Stick bottom-left',
  },
  {
    id: 'stone_pickaxe',
    name: 'Stone Pickaxe',
    output: { itemId: 'stone_pickaxe', count: 1 },
    shapeless: false,
    pattern: ['cobblestone', 'cobblestone', null, 'stick'],
    hint: '2 Cobble top + Stick bottom-right',
  },
  {
    id: 'stone_axe',
    name: 'Stone Axe',
    output: { itemId: 'stone_axe', count: 1 },
    shapeless: false,
    pattern: ['cobblestone', 'cobblestone', 'stick', null],
    hint: '2 Cobble top + Stick bottom-left',
  },
  {
    id: 'torch_coal',
    name: 'Camp Torch (x4)',
    output: { itemId: 'torch', count: 4 },
    shapeless: false,
    pattern: ['coal', null, 'stick', null],
    hint: 'Coal above Stick',
  },
  {
    id: 'torch_wood',
    name: 'Ember Torch (x2)',
    output: { itemId: 'torch', count: 2 },
    shapeless: false,
    pattern: ['oak_log', null, 'stick', null],
    hint: 'Oak Log above Stick',
  },
  {
    id: 'crafting_table',
    name: 'Crafting Table',
    output: { itemId: 'crafting_table', count: 1 },
    shapeless: false,
    pattern: ['oak_planks', 'oak_planks', 'oak_planks', 'oak_planks'],
    hint: '4 Planks filling 2x2 grid',
  },
  {
    id: 'glass_from_sand',
    name: 'Glass Block (x2)',
    output: { itemId: 'glass', count: 2 },
    shapeless: true,
    pattern: ['sand', 'coal', null, null],
    hint: 'Sand + Coal anywhere',
  },
  {
    id: 'stone_bricks',
    name: 'Stone Bricks (x4)',
    output: { itemId: 'stone_bricks', count: 4 },
    shapeless: false,
    pattern: ['cobblestone', 'cobblestone', 'cobblestone', 'cobblestone'],
    hint: '4 Cobblestone filling 2x2',
  },
  {
    id: 'smooth_stone',
    name: 'Smooth Stone (x2)',
    output: { itemId: 'stone', count: 2 },
    shapeless: true,
    pattern: ['cobblestone', 'coal', null, null],
    hint: 'Cobblestone + Coal anywhere',
  },
  {
    id: 'sandstone_craft',
    name: 'Sandstone (x2)',
    output: { itemId: 'sandstone', count: 2 },
    shapeless: false,
    pattern: ['sand', 'sand', 'sand', 'sand'],
    hint: '4 Sand filling 2x2',
  },
  {
    id: 'red_bricks',
    name: 'Red Bricks (x4)',
    output: { itemId: 'bricks', count: 4 },
    shapeless: true,
    pattern: ['dirt', 'sand', 'coal', null],
    hint: 'Dirt + Sand + Coal anywhere',
  },
  {
    id: 'glowstone_craft',
    name: 'Glowstone (x2)',
    output: { itemId: 'glowstone', count: 2 },
    shapeless: true,
    pattern: ['torch', 'torch', 'glass', 'glass'],
    hint: '2 Torches + 2 Glass anywhere',
  },
  {
    id: 'crafting_table_birch',
    name: 'Crafting Table',
    output: { itemId: 'crafting_table', count: 1 },
    shapeless: false,
    pattern: ['birch_planks', 'birch_planks', 'birch_planks', 'birch_planks'],
    hint: '4 Birch Planks filling 2x2',
  },
  {
    id: 'crafting_table_cherry',
    name: 'Crafting Table',
    output: { itemId: 'crafting_table', count: 1 },
    shapeless: false,
    pattern: ['cherry_planks', 'cherry_planks', 'cherry_planks', 'cherry_planks'],
    hint: '4 Cherry Planks filling 2x2',
  },
  {
    id: 'torch_birch_log',
    name: 'Ember Torch (x2)',
    output: { itemId: 'torch', count: 2 },
    shapeless: false,
    pattern: ['birch_log', null, 'stick', null],
    hint: 'Birch Log above Stick',
  },
  {
    id: 'torch_cherry_log',
    name: 'Ember Torch (x2)',
    output: { itemId: 'torch', count: 2 },
    shapeless: false,
    pattern: ['cherry_log', null, 'stick', null],
    hint: 'Cherry Log above Stick',
  },
  {
    id: 'mycelium_mix',
    name: 'Mycelium (x2)',
    output: { itemId: 'mycelium', count: 2 },
    shapeless: true,
    pattern: ['dirt', 'red_mushroom_block', null, null],
    hint: 'Dirt + Red Mushroom Cap',
  },
  {
    id: 'chest_from_birch',
    name: 'Storage Chest',
    output: { itemId: 'chest', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'birch_planks', 'birch_planks', 'birch_planks',
      'birch_planks', null, 'birch_planks',
      'birch_planks', 'birch_planks', 'birch_planks',
    ],
    hint: 'Table: 8 Birch Planks ring',
  },
  {
    id: 'bed_from_cherry',
    name: 'Wool Bed',
    output: { itemId: 'bed', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'white_wool', 'white_wool', 'white_wool',
      'cherry_planks', 'cherry_planks', 'cherry_planks',
      null, null, null,
    ],
    hint: 'Table: 3 Wool over 3 Cherry Planks',
  },
  {
    id: 'bed_from_wool',
    name: 'Wool Bed',
    output: { itemId: 'bed', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'white_wool', 'white_wool', 'white_wool',
      'oak_planks', 'oak_planks', 'oak_planks',
      null, null, null,
    ],
    hint: 'Table: 3 Wool over 3 Oak Planks',
  },
  {
    id: 'chest_from_planks',
    name: 'Storage Chest',
    output: { itemId: 'chest', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'oak_planks', 'oak_planks', 'oak_planks',
      'oak_planks', null, 'oak_planks',
      'oak_planks', 'oak_planks', 'oak_planks',
    ],
    hint: 'Table: 8 Planks ring around center',
  },
  {
    id: 'diamond_block',
    name: 'Diamond Block',
    output: { itemId: 'diamond_block', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'diamond', 'diamond', 'diamond',
      'diamond', 'diamond', 'diamond',
      'diamond', 'diamond', 'diamond',
    ],
    hint: 'Table: 9 Diamonds filling 3x3',
  },
  {
    id: 'diamonds_from_block',
    name: 'Diamonds (x9)',
    output: { itemId: 'diamond', count: 9 },
    shapeless: true,
    pattern: ['diamond_block', null, null, null],
    hint: '1 Diamond Block anywhere',
  },
  {
    id: 'diamond_pickaxe',
    name: 'Diamond Pickaxe',
    output: { itemId: 'diamond_pickaxe', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'diamond', 'diamond', 'diamond',
      null, 'stick', null,
      null, 'stick', null,
    ],
    hint: 'Table: 3 Diamonds + 2 Sticks',
  },
  {
    id: 'diamond_axe',
    name: 'Diamond Axe',
    output: { itemId: 'diamond_axe', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'diamond', 'diamond', null,
      'diamond', 'stick', null,
      null, 'stick', null,
    ],
    hint: 'Table: 3 Diamonds + 2 Sticks',
  },
  {
    id: 'diamond_helmet',
    name: 'Diamond Helmet',
    output: { itemId: 'diamond_helmet', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'diamond', 'diamond', 'diamond',
      'diamond', null, 'diamond',
      null, null, null,
    ],
    hint: 'Table: 5 Diamonds arch',
  },
  {
    id: 'diamond_chestplate',
    name: 'Diamond Chestplate',
    output: { itemId: 'diamond_chestplate', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'diamond', null, 'diamond',
      'diamond', 'diamond', 'diamond',
      'diamond', 'diamond', 'diamond',
    ],
    hint: 'Table: 8 Diamonds tunic',
  },
  {
    id: 'diamond_leggings',
    name: 'Diamond Leggings',
    output: { itemId: 'diamond_leggings', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'diamond', 'diamond', 'diamond',
      'diamond', null, 'diamond',
      'diamond', null, 'diamond',
    ],
    hint: 'Table: 7 Diamonds pants',
  },
  {
    id: 'diamond_boots',
    name: 'Diamond Boots',
    output: { itemId: 'diamond_boots', count: 1 },
    shapeless: false,
    requiresTable: true,
    pattern: [
      'diamond', null, 'diamond',
      'diamond', null, 'diamond',
      null, null, null,
    ],
    hint: 'Table: 4 Diamonds',
  },
];

export const SHELTER_BLOCK_IDS = new Set<BlockId>([
  BlockId.OAK_PLANKS,
  BlockId.OAK_LOG,
  BlockId.BIRCH_LOG,
  BlockId.CHERRY_LOG,
  BlockId.COBBLESTONE,
  BlockId.STONE,
  BlockId.GLASS,
  BlockId.CRAFTING_TABLE,
  BlockId.TORCH,
  BlockId.WHITE_WOOL,
  BlockId.BED,
  BlockId.BED_HEAD,
  BlockId.CHEST,
  BlockId.DIAMOND_BLOCK,
  BlockId.RED_MUSHROOM_BLOCK,
  BlockId.BROWN_MUSHROOM_BLOCK,
  BlockId.MUSHROOM_STEM,
  BlockId.STONE_BRICKS,
  BlockId.BRICKS,
  BlockId.SANDSTONE,
  BlockId.CHERRY_PLANKS,
  BlockId.BIRCH_PLANKS,
  BlockId.GLOWSTONE,
  BlockId.TERRACOTTA,
  BlockId.SNOW,
  BlockId.BLUE_LEAVES,
  BlockId.MEADOW_GRASS,
]);
