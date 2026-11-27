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
}

export type BiomeType =
  | 'Oak Forest'
  | 'Cherry Blossom'
  | 'Mountain'
  | 'Herobrine'
  | 'Sandy Cove';

export const ALL_BIOMES: BiomeType[] = [
  'Oak Forest',
  'Cherry Blossom',
  'Mountain',
  'Herobrine',
  'Sandy Cove',
];

export type ItemId =
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'cobblestone'
  | 'coal_ore'
  | 'iron_ore'
  | 'oak_log'
  | 'birch_log'
  | 'cherry_log'
  | 'oak_leaves'
  | 'birch_leaves'
  | 'cherry_leaves'
  | 'oak_planks'
  | 'sand'
  | 'glass'
  | 'crafting_table'
  | 'torch'
  | 'stick'
  | 'coal'
  | 'raw_iron'
  | 'wood_axe'
  | 'wood_pickaxe'
  | 'stone_axe'
  | 'stone_pickaxe';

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
  category: 'block' | 'material' | 'tool';
  maxStack: number;
  placeBlock?: BlockId;
  toolKind?: ToolKind;
  toolTier?: number;
  speedMultiplier?: number;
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
  // 2x2 grid flattened [topLeft, topRight, bottomLeft, bottomRight]
  // If shapeless is true, ingredients can appear in any cells
  shapeless?: boolean;
  pattern: (ItemId | null)[];
  hint: string;
}

export type GameModeState =
  | 'title'
  | 'playing'
  | 'inventory'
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

export interface HudSnapshot {
  worldId: string;
  worldName: string;
  mode: GameModeState;
  dayProgress: number; // 0.0 (morning) -> 1.0 (dusk)
  secondsRemaining: number;
  endlessMode: boolean;
  selectedHotbarIndex: number;
  hotbar: NullableSlot[];
  bag: NullableSlot[];
  craftGrid: NullableSlot[];
  craftOutput: NullableSlot;
  cursorSlot: NullableSlot;
  targetBlockName: string | null;
  targetBreakProgress: number; // 0..1
  biomeName: string;
  playerCoords: [number, number, number];
  goals: ChallengeGoals;
  muted: boolean;
  seed: number;
  lastSavedAt: number | null;
  usingCraftingTable: boolean;
}

export const DAY_DURATION_SECONDS = 300; // 5-minute daylight challenge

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
    name: 'Oak Planks (x4)',
    output: { itemId: 'oak_planks', count: 4 },
    shapeless: true,
    pattern: ['birch_log', null, null, null],
    hint: '1 Birch Log anywhere',
  },
  {
    id: 'oak_planks_from_cherry',
    name: 'Oak Planks (x4)',
    output: { itemId: 'oak_planks', count: 4 },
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
    hint: '2 Planks stacked vertically',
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
];

export const SHELTER_BLOCK_IDS = new Set<BlockId>([
  BlockId.OAK_PLANKS,
  BlockId.OAK_LOG,
  BlockId.BIRCH_LOG,
  BlockId.COBBLESTONE,
  BlockId.STONE,
  BlockId.GLASS,
  BlockId.CRAFTING_TABLE,
  BlockId.TORCH,
]);
