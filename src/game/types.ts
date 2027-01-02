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
  // Ultimate Update — Ores & Deepslate
  GOLD_ORE = 48,
  REDSTONE_ORE = 49,
  LAPIS_ORE = 50,
  EMERALD_ORE = 51,
  COPPER_ORE = 52,
  DEEPSLATE = 53,
  DEEPSLATE_IRON_ORE = 54,
  DEEPSLATE_GOLD_ORE = 55,
  DEEPSLATE_DIAMOND_ORE = 56,
  // Stone & Medieval Masonry
  MOSSY_COBBLESTONE = 57,
  MOSSY_STONE_BRICKS = 58,
  CRACKED_STONE_BRICKS = 59,
  SMOOTH_STONE = 60,
  GRANITE = 61,
  DIORITE = 62,
  ANDESITE = 63,
  CHISELED_SANDSTONE = 64,
  GRAVEL = 65,
  CLAY = 66,
  DIRT_PATH = 67,
  COARSE_DIRT = 68,
  FARMLAND = 69,
  // Mineral, Nether & Special Blocks
  OBSIDIAN = 70,
  NETHERRACK = 71,
  NETHER_BRICKS = 72,
  BASALT = 73,
  QUARTZ_BLOCK = 74,
  AMETHYST_BLOCK = 75,
  GOLD_BLOCK = 76,
  IRON_BLOCK = 77,
  EMERALD_BLOCK = 78,
  LAPIS_BLOCK = 79,
  REDSTONE_BLOCK = 80,
  COPPER_BLOCK = 81,
  // Wood, Village & Farm Blocks
  SPRUCE_LOG = 82,
  SPRUCE_PLANKS = 83,
  SPRUCE_LEAVES = 84,
  DARK_OAK_LOG = 85,
  DARK_OAK_PLANKS = 86,
  BOOKSHELF = 87,
  HAY_BALE = 88,
  BARREL = 89,
  LANTERN = 90,
  IRON_BARS = 91,
  PUMPKIN = 92,
  JACK_O_LANTERN = 93,
  MELON = 94,
  TNT = 95,
  WHEAT_CROP = 96,
  BELL = 97,
  // 4 New Biomes & Ocean Update Blocks
  BAMBOO = 98,
  MOSS_BLOCK = 99,
  RED_TERRACOTTA = 100,
  MAGMA_BLOCK = 101,
  PRISMARINE = 102,
  CORAL_BLOCK = 103,
  SEA_LANTERN = 104,
  // Fire & Nether Portal Update Blocks
  FIRE = 105,
  NETHER_PORTAL = 106,
  // Anvil & New Blocks Update
  ANVIL = 107,
  RUBY_BLOCK = 108,
  SAPPHIRE_BLOCK = 109,
  NETHERITE_BLOCK = 110,
  EMERALD_BRICKS = 111,
  GILDED_BLACKSTONE = 112,
  CRYING_OBSIDIAN = 113,
  BASALT_BRICKS = 114,
  ANCIENT_DEBRIS = 115,
  CHISELED_QUARTZ = 116,
  PRISMARINE_BRICKS = 117,
  DARK_PRISMARINE = 118,
  // Interactive Stations, Building Variants & Boss Altar
  FURNACE = 119,
  OAK_DOOR = 120,
  OAK_SLAB = 121,
  OAK_STAIRS = 122,
  OAK_FENCE = 123,
  OAK_TRAPDOOR = 124,
  BOSS_ALTAR = 125,
  // Brewing, Rails & Redstone Update
  BREWING_STAND = 126,
  RAIL = 127,
  LEVER = 128,
  REDSTONE_LAMP = 129,
  REDSTONE_LAMP_ON = 130,
  PISTON = 131,
  // Builder & Functional Blocks Update
  BOUNCE_PAD = 132,
  SPEED_PATH = 133,
  CONCRETE_WHITE = 134,
  CONCRETE_RED = 135,
  CONCRETE_BLUE = 136,
  CONCRETE_YELLOW = 137,
  CONCRETE_GREEN = 138,
  CONCRETE_BLACK = 139,
  POLISHED_DEEPSLATE = 140,
  CALCITE = 141,
  TUFF = 142,
  COPPER_GRATE = 143,
  NEON_LAMP_CYAN = 144,
  NEON_LAMP_MAGENTA = 145,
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
  | 'Sandy Cove'
  | 'Bamboo Jungle'
  | 'Crimson Badlands'
  | 'Volcanic Basalt'
  | 'Deep Ocean'
  | 'Alpine Peaks'
  | 'Jagged Peaks'
  | 'Snowy Peaks'
  | 'Frozen Peaks'
  | 'Stony Peaks'
  | 'Ice Spikes'
  | 'Snowy Taiga'
  | 'Taiga Forest'
  | 'Old Growth Taiga'
  | 'Birch Forest'
  | 'Dark Forest'
  | 'Flower Forest'
  | 'Sunflower Plains'
  | 'Meadow Hills'
  | 'Autumn Woods'
  | 'Whispering Grove'
  | 'Savanna'
  | 'Savanna Plateau'
  | 'Redwood Ridge'
  | 'Sparse Jungle'
  | 'Emerald Rainforest'
  | 'Mossy Highlands'
  | 'Mangrove Swamp'
  | 'Mystic Bog'
  | 'Red Desert'
  | 'Oasis Dunes'
  | 'Shattered Desert'
  | 'Sandstone Cliffs'
  | 'Eroded Badlands'
  | 'Wooded Badlands'
  | 'Painted Canyon'
  | 'Amber Mesa'
  | 'Terracotta Basin'
  | 'Obsidian Wastes'
  | 'Ash Barrens'
  | 'Magma Caldera'
  | 'Basalt Columns'
  | 'Cinder Hills'
  | 'Lush Cavern Surface'
  | 'Crystal Meadow'
  | 'Amethyst Ridge'
  | 'Sakura Valley'
  | 'Blossom Highlands'
  | 'Coral Atoll'
  | 'Tropical Lagoon'
  | 'Frozen Ocean'
  | 'Warm Ocean'
  | 'Lukewarm Ocean'
  | 'Prismarine Reef'
  | 'Shattered Cliffs'
  | 'Granite Highlands'
  | 'Skyline Ridge'
  | 'Only Plains';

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
  'Bamboo Jungle',
  'Crimson Badlands',
  'Volcanic Basalt',
  'Deep Ocean',
  'Alpine Peaks',
  'Jagged Peaks',
  'Snowy Peaks',
  'Frozen Peaks',
  'Stony Peaks',
  'Ice Spikes',
  'Snowy Taiga',
  'Taiga Forest',
  'Old Growth Taiga',
  'Birch Forest',
  'Dark Forest',
  'Flower Forest',
  'Sunflower Plains',
  'Meadow Hills',
  'Autumn Woods',
  'Whispering Grove',
  'Savanna',
  'Savanna Plateau',
  'Redwood Ridge',
  'Sparse Jungle',
  'Emerald Rainforest',
  'Mossy Highlands',
  'Mangrove Swamp',
  'Mystic Bog',
  'Red Desert',
  'Oasis Dunes',
  'Shattered Desert',
  'Sandstone Cliffs',
  'Eroded Badlands',
  'Wooded Badlands',
  'Painted Canyon',
  'Amber Mesa',
  'Terracotta Basin',
  'Obsidian Wastes',
  'Ash Barrens',
  'Magma Caldera',
  'Basalt Columns',
  'Cinder Hills',
  'Lush Cavern Surface',
  'Crystal Meadow',
  'Amethyst Ridge',
  'Sakura Valley',
  'Blossom Highlands',
  'Coral Atoll',
  'Tropical Lagoon',
  'Frozen Ocean',
  'Warm Ocean',
  'Lukewarm Ocean',
  'Prismarine Reef',
  'Shattered Cliffs',
  'Granite Highlands',
  'Skyline Ridge',
  'Only Plains',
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
  | 'diamond_boots'
  // Ultimate Update Block Items
  | 'gold_ore'
  | 'redstone_ore'
  | 'lapis_ore'
  | 'emerald_ore'
  | 'copper_ore'
  | 'deepslate'
  | 'deepslate_iron_ore'
  | 'deepslate_gold_ore'
  | 'deepslate_diamond_ore'
  | 'mossy_cobblestone'
  | 'mossy_stone_bricks'
  | 'cracked_stone_bricks'
  | 'smooth_stone'
  | 'granite'
  | 'diorite'
  | 'andesite'
  | 'chiseled_sandstone'
  | 'gravel'
  | 'clay'
  | 'dirt_path'
  | 'coarse_dirt'
  | 'farmland'
  | 'obsidian'
  | 'netherrack'
  | 'nether_bricks'
  | 'basalt'
  | 'quartz_block'
  | 'amethyst_block'
  | 'gold_block'
  | 'iron_block'
  | 'emerald_block'
  | 'lapis_block'
  | 'redstone_block'
  | 'copper_block'
  | 'spruce_log'
  | 'spruce_planks'
  | 'spruce_leaves'
  | 'dark_oak_log'
  | 'dark_oak_planks'
  | 'bookshelf'
  | 'hay_bale'
  | 'barrel'
  | 'lantern'
  | 'iron_bars'
  | 'pumpkin'
  | 'jack_o_lantern'
  | 'melon'
  | 'tnt'
  | 'wheat_crop'
  | 'bell'
  // Ultimate Update Materials & Food
  | 'raw_gold'
  | 'raw_copper'
  | 'iron_ingot'
  | 'gold_ingot'
  | 'copper_ingot'
  | 'emerald'
  | 'lapis_lazuli'
  | 'redstone'
  | 'quartz'
  | 'amethyst_shard'
  | 'flint'
  | 'bone'
  | 'string'
  | 'leather'
  | 'wheat'
  | 'bread'
  | 'apple'
  | 'golden_apple'
  | 'carrot'
  | 'cooked_beef'
  | 'bucket'
  // Swords, Shovels & Iron/Gold Tools
  | 'wood_sword'
  | 'stone_sword'
  | 'iron_sword'
  | 'gold_sword'
  | 'diamond_sword'
  | 'iron_pickaxe'
  | 'iron_axe'
  | 'iron_shovel'
  | 'gold_pickaxe'
  | 'gold_axe'
  | 'wood_shovel'
  | 'stone_shovel'
  | 'diamond_shovel'
  // Iron & Gold Armor Sets
  | 'iron_helmet'
  | 'iron_chestplate'
  | 'iron_leggings'
  | 'iron_boots'
  | 'gold_helmet'
  | 'gold_chestplate'
  | 'gold_leggings'
  | 'gold_boots'
  // 4 New Biomes & Ocean Update Items
  | 'bamboo'
  | 'moss_block'
  | 'red_terracotta'
  | 'magma_block'
  | 'prismarine'
  | 'coral_block'
  | 'sea_lantern'
  // Fire & Nether Portal Update Items
  | 'flint_and_steel'
  | 'fire'
  | 'nether_portal'
  // New Gem Sets, Weapons, Foods & Relics
  | 'ruby'
  | 'ruby_sword'
  | 'ruby_pickaxe'
  | 'ruby_axe'
  | 'ruby_shovel'
  | 'ruby_helmet'
  | 'ruby_chestplate'
  | 'ruby_leggings'
  | 'ruby_boots'
  | 'sapphire'
  | 'sapphire_sword'
  | 'sapphire_pickaxe'
  | 'battleaxe'
  | 'warhammer'
  | 'katana'
  | 'scythe'
  | 'trident'
  | 'golden_carrot'
  | 'berry_pie'
  | 'honey_bottle'
  | 'royal_crown'
  // Anvil & New Blocks
  | 'anvil'
  | 'ruby_block'
  | 'sapphire_block'
  | 'netherite_block'
  | 'emerald_bricks'
  | 'gilded_blackstone'
  | 'crying_obsidian'
  | 'basalt_bricks'
  | 'ancient_debris'
  | 'chiseled_quartz'
  | 'prismarine_bricks'
  | 'dark_prismarine'
  // New Materials & Drops
  | 'netherite_scrap'
  | 'netherite_ingot'
  | 'rotten_flesh'
  | 'gold_nugget'
  // Full New Armor Sets
  | 'emerald_helmet'
  | 'emerald_chestplate'
  | 'emerald_leggings'
  | 'emerald_boots'
  | 'sapphire_helmet'
  | 'sapphire_chestplate'
  | 'sapphire_leggings'
  | 'sapphire_boots'
  | 'amethyst_helmet'
  | 'amethyst_chestplate'
  | 'amethyst_leggings'
  | 'amethyst_boots'
  | 'obsidian_helmet'
  | 'obsidian_chestplate'
  | 'obsidian_leggings'
  | 'obsidian_boots'
  | 'netherite_helmet'
  | 'netherite_chestplate'
  | 'netherite_leggings'
  | 'netherite_boots'
  | 'chainmail_helmet'
  | 'chainmail_chestplate'
  | 'chainmail_leggings'
  | 'chainmail_boots'
  // Iconic Weapons, Tools, Relics & Gear (with 3D models & pixel icons)
  | 'bow'
  | 'crossbow'
  | 'arrow'
  | 'shield'
  | 'spyglass'
  | 'fishing_rod'
  | 'mace'
  | 'spear'
  | 'amethyst_staff'
  | 'totem_of_undying'
  | 'elytra'
  | 'ender_pearl'
  | 'fire_charge'
  | 'compass'
  | 'clock'
  | 'blaze_rod'
  | 'blaze_powder'
  | 'enchanted_golden_apple'
  | 'netherite_sword'
  | 'netherite_pickaxe'
  | 'netherite_axe'
  | 'netherite_shovel'
  | 'emerald_sword'
  | 'emerald_pickaxe'
  | 'amethyst_sword'
  // Interactive Stations, Building Variants, Boss Altar & Mob Drops
  | 'furnace'
  | 'oak_door'
  | 'oak_slab'
  | 'oak_stairs'
  | 'oak_fence'
  | 'oak_trapdoor'
  | 'boss_altar'
  | 'charcoal'
  | 'raw_beef'
  | 'raw_porkchop'
  | 'cooked_porkchop'
  // Brewing, Rails, Redstone, Vehicles, Farming & Fishing
  | 'brewing_stand'
  | 'rail'
  | 'lever'
  | 'redstone_lamp'
  | 'piston'
  | 'boat'
  | 'minecart'
  | 'wooden_hoe'
  | 'wheat_seeds'
  | 'raw_fish'
  | 'cooked_fish'
  | 'glass_bottle'
  | 'potion_speed'
  | 'potion_healing'
  | 'potion_fire_res'
  | 'potion_jump'
  | 'potion_regen'
  // Builder & Functional Blocks / Items Update
  | 'bounce_pad'
  | 'speed_path'
  | 'concrete_white'
  | 'concrete_red'
  | 'concrete_blue'
  | 'concrete_yellow'
  | 'concrete_green'
  | 'concrete_black'
  | 'polished_deepslate'
  | 'calcite'
  | 'tuff'
  | 'copper_grate'
  | 'neon_lamp_cyan'
  | 'neon_lamp_magenta'
  | 'emerald_apple'
  | 'swift_charm'
  | 'sky_feather'
  | (string & {});

export type ToolKind = 'axe' | 'pickaxe' | 'shovel' | 'sword' | 'none';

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
  category: 'block' | 'material' | 'tool' | 'armor' | 'food';
  maxStack: number;
  placeBlock?: BlockId;
  toolKind?: ToolKind;
  toolTier?: number;
  speedMultiplier?: number;
  armorSlot?: ArmorSlotKind;
  armorPoints?: number;
  accentColor: string;
  description: string;
  isModEntry?: boolean;
  modRarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  modEffect?: string;
  modKind?: string;
  modAttackDamage?: number;
  modHunger?: number;
  modHealth?: number;
  modGlowing?: boolean;
}

export interface InventorySlot {
  itemId: ItemId;
  count: number;
  customName?: string;
  enchantments?: string[];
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
  isCreative: boolean;
  isSprinting: boolean;
  isUnderwater: boolean;
  health: number; // 0..20
  maxHealth: number; // 20
  hunger: number; // 0..20
  maxHunger: number; // 20
  air: number; // 0..10 bubbles
  maxAir: number; // 10
  inNether: boolean;
  statusToast: string | null;
  textureRevision: number;
  activeStation?: 'anvil' | 'furnace' | 'brewing' | null;
  spyglassActive?: boolean;
  shieldBlocking?: boolean;
  activeBoss?: { name: string; hp: number; maxHp: number; color: string; phase2?: boolean } | null;
  xpLevel?: number;
  xpProgress?: number;
  activeEffects?: Array<{ id: string; label: string; seconds: number; color: string }>;
  tradingVillager?: boolean;
  ridingVehicle?: 'boat' | 'minecart' | null;
  fishingActive?: boolean;
  fishingBite?: boolean;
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
  // Ultimate Update Block Definitions
  [BlockId.GOLD_ORE]: { id: BlockId.GOLD_ORE, name: 'Gold Ore', solid: true, transparent: false, liquid: false, hardness: 2.8, preferredTool: 'pickaxe', dropItem: 'raw_gold', dropCount: 1, particleColor: '#F2C94C' },
  [BlockId.REDSTONE_ORE]: { id: BlockId.REDSTONE_ORE, name: 'Redstone Ore', solid: true, transparent: false, liquid: false, hardness: 2.6, preferredTool: 'pickaxe', dropItem: 'redstone', dropCount: 3, particleColor: '#D63232' },
  [BlockId.LAPIS_ORE]: { id: BlockId.LAPIS_ORE, name: 'Lapis Ore', solid: true, transparent: false, liquid: false, hardness: 2.5, preferredTool: 'pickaxe', dropItem: 'lapis_lazuli', dropCount: 3, particleColor: '#2E5ED6' },
  [BlockId.EMERALD_ORE]: { id: BlockId.EMERALD_ORE, name: 'Emerald Ore', solid: true, transparent: false, liquid: false, hardness: 3.1, preferredTool: 'pickaxe', dropItem: 'emerald', dropCount: 1, particleColor: '#28C76F' },
  [BlockId.COPPER_ORE]: { id: BlockId.COPPER_ORE, name: 'Copper Ore', solid: true, transparent: false, liquid: false, hardness: 2.1, preferredTool: 'pickaxe', dropItem: 'raw_copper', dropCount: 2, particleColor: '#D67C52' },
  [BlockId.DEEPSLATE]: { id: BlockId.DEEPSLATE, name: 'Deepslate', solid: true, transparent: false, liquid: false, hardness: 2.4, preferredTool: 'pickaxe', dropItem: 'deepslate', dropCount: 1, particleColor: '#4D4D54' },
  [BlockId.DEEPSLATE_IRON_ORE]: { id: BlockId.DEEPSLATE_IRON_ORE, name: 'Deepslate Iron Ore', solid: true, transparent: false, liquid: false, hardness: 3.0, preferredTool: 'pickaxe', dropItem: 'raw_iron', dropCount: 1, particleColor: '#D2A685' },
  [BlockId.DEEPSLATE_GOLD_ORE]: { id: BlockId.DEEPSLATE_GOLD_ORE, name: 'Deepslate Gold Ore', solid: true, transparent: false, liquid: false, hardness: 3.2, preferredTool: 'pickaxe', dropItem: 'raw_gold', dropCount: 1, particleColor: '#F2C94C' },
  [BlockId.DEEPSLATE_DIAMOND_ORE]: { id: BlockId.DEEPSLATE_DIAMOND_ORE, name: 'Deepslate Diamond Ore', solid: true, transparent: false, liquid: false, hardness: 3.6, preferredTool: 'pickaxe', dropItem: 'diamond', dropCount: 1, particleColor: '#4CE0D2' },
  [BlockId.MOSSY_COBBLESTONE]: { id: BlockId.MOSSY_COBBLESTONE, name: 'Mossy Cobblestone', solid: true, transparent: false, liquid: false, hardness: 1.9, preferredTool: 'pickaxe', dropItem: 'mossy_cobblestone', dropCount: 1, particleColor: '#5B7C4B' },
  [BlockId.MOSSY_STONE_BRICKS]: { id: BlockId.MOSSY_STONE_BRICKS, name: 'Mossy Stone Bricks', solid: true, transparent: false, liquid: false, hardness: 1.9, preferredTool: 'pickaxe', dropItem: 'mossy_stone_bricks', dropCount: 1, particleColor: '#667E58' },
  [BlockId.CRACKED_STONE_BRICKS]: { id: BlockId.CRACKED_STONE_BRICKS, name: 'Cracked Stone Bricks', solid: true, transparent: false, liquid: false, hardness: 1.8, preferredTool: 'pickaxe', dropItem: 'cracked_stone_bricks', dropCount: 1, particleColor: '#767676' },
  [BlockId.SMOOTH_STONE]: { id: BlockId.SMOOTH_STONE, name: 'Smooth Stone', solid: true, transparent: false, liquid: false, hardness: 1.9, preferredTool: 'pickaxe', dropItem: 'smooth_stone', dropCount: 1, particleColor: '#9E9E9E' },
  [BlockId.GRANITE]: { id: BlockId.GRANITE, name: 'Granite', solid: true, transparent: false, liquid: false, hardness: 1.6, preferredTool: 'pickaxe', dropItem: 'granite', dropCount: 1, particleColor: '#9A6B56' },
  [BlockId.DIORITE]: { id: BlockId.DIORITE, name: 'Diorite', solid: true, transparent: false, liquid: false, hardness: 1.6, preferredTool: 'pickaxe', dropItem: 'diorite', dropCount: 1, particleColor: '#CFCFCF' },
  [BlockId.ANDESITE]: { id: BlockId.ANDESITE, name: 'Andesite', solid: true, transparent: false, liquid: false, hardness: 1.6, preferredTool: 'pickaxe', dropItem: 'andesite', dropCount: 1, particleColor: '#848688' },
  [BlockId.CHISELED_SANDSTONE]: { id: BlockId.CHISELED_SANDSTONE, name: 'Chiseled Sandstone', solid: true, transparent: false, liquid: false, hardness: 1.1, preferredTool: 'pickaxe', dropItem: 'chiseled_sandstone', dropCount: 1, particleColor: '#DFD1A2' },
  [BlockId.GRAVEL]: { id: BlockId.GRAVEL, name: 'Gravel', solid: true, transparent: false, liquid: false, hardness: 0.65, preferredTool: 'shovel', dropItem: 'gravel', dropCount: 1, particleColor: '#85807D' },
  [BlockId.CLAY]: { id: BlockId.CLAY, name: 'Clay', solid: true, transparent: false, liquid: false, hardness: 0.65, preferredTool: 'shovel', dropItem: 'clay', dropCount: 1, particleColor: '#9CA6B5' },
  [BlockId.DIRT_PATH]: { id: BlockId.DIRT_PATH, name: 'Dirt Path', solid: true, transparent: false, liquid: false, hardness: 0.6, preferredTool: 'shovel', dropItem: 'dirt', dropCount: 1, particleColor: '#A68F5A' },
  [BlockId.COARSE_DIRT]: { id: BlockId.COARSE_DIRT, name: 'Coarse Dirt', solid: true, transparent: false, liquid: false, hardness: 0.55, preferredTool: 'shovel', dropItem: 'coarse_dirt', dropCount: 1, particleColor: '#78553A' },
  [BlockId.FARMLAND]: { id: BlockId.FARMLAND, name: 'Farmland', solid: true, transparent: false, liquid: false, hardness: 0.6, preferredTool: 'shovel', dropItem: 'dirt', dropCount: 1, particleColor: '#5B3D24' },
  [BlockId.OBSIDIAN]: { id: BlockId.OBSIDIAN, name: 'Obsidian', solid: true, transparent: false, liquid: false, hardness: 6.0, preferredTool: 'pickaxe', dropItem: 'obsidian', dropCount: 1, particleColor: '#251738' },
  [BlockId.NETHERRACK]: { id: BlockId.NETHERRACK, name: 'Netherrack', solid: true, transparent: false, liquid: false, hardness: 0.55, preferredTool: 'pickaxe', dropItem: 'netherrack', dropCount: 1, particleColor: '#742E2E' },
  [BlockId.NETHER_BRICKS]: { id: BlockId.NETHER_BRICKS, name: 'Nether Bricks', solid: true, transparent: false, liquid: false, hardness: 2.0, preferredTool: 'pickaxe', dropItem: 'nether_bricks', dropCount: 1, particleColor: '#3B2026' },
  [BlockId.BASALT]: { id: BlockId.BASALT, name: 'Basalt', solid: true, transparent: false, liquid: false, hardness: 1.5, preferredTool: 'pickaxe', dropItem: 'basalt', dropCount: 1, particleColor: '#525258' },
  [BlockId.QUARTZ_BLOCK]: { id: BlockId.QUARTZ_BLOCK, name: 'Block of Quartz', solid: true, transparent: false, liquid: false, hardness: 1.1, preferredTool: 'pickaxe', dropItem: 'quartz_block', dropCount: 1, particleColor: '#EAE4DA' },
  [BlockId.AMETHYST_BLOCK]: { id: BlockId.AMETHYST_BLOCK, name: 'Block of Amethyst', solid: true, transparent: false, liquid: false, hardness: 1.5, preferredTool: 'pickaxe', dropItem: 'amethyst_block', dropCount: 1, particleColor: '#9863D6' },
  [BlockId.GOLD_BLOCK]: { id: BlockId.GOLD_BLOCK, name: 'Block of Gold', solid: true, transparent: false, liquid: false, hardness: 2.8, preferredTool: 'pickaxe', dropItem: 'gold_block', dropCount: 1, particleColor: '#F5CB42' },
  [BlockId.IRON_BLOCK]: { id: BlockId.IRON_BLOCK, name: 'Block of Iron', solid: true, transparent: false, liquid: false, hardness: 3.0, preferredTool: 'pickaxe', dropItem: 'iron_block', dropCount: 1, particleColor: '#DCDCDC' },
  [BlockId.EMERALD_BLOCK]: { id: BlockId.EMERALD_BLOCK, name: 'Block of Emerald', solid: true, transparent: false, liquid: false, hardness: 3.2, preferredTool: 'pickaxe', dropItem: 'emerald_block', dropCount: 1, particleColor: '#2BD974' },
  [BlockId.LAPIS_BLOCK]: { id: BlockId.LAPIS_BLOCK, name: 'Block of Lapis', solid: true, transparent: false, liquid: false, hardness: 2.4, preferredTool: 'pickaxe', dropItem: 'lapis_block', dropCount: 1, particleColor: '#2452C4' },
  [BlockId.REDSTONE_BLOCK]: { id: BlockId.REDSTONE_BLOCK, name: 'Block of Redstone', solid: true, transparent: false, liquid: false, hardness: 2.5, preferredTool: 'pickaxe', dropItem: 'redstone_block', dropCount: 1, particleColor: '#BA2222' },
  [BlockId.COPPER_BLOCK]: { id: BlockId.COPPER_BLOCK, name: 'Block of Copper', solid: true, transparent: false, liquid: false, hardness: 2.2, preferredTool: 'pickaxe', dropItem: 'copper_block', dropCount: 1, particleColor: '#C46F4E' },
  [BlockId.SPRUCE_LOG]: { id: BlockId.SPRUCE_LOG, name: 'Spruce Log', solid: true, transparent: false, liquid: false, hardness: 1.5, preferredTool: 'axe', dropItem: 'spruce_log', dropCount: 1, particleColor: '#4A331E' },
  [BlockId.SPRUCE_PLANKS]: { id: BlockId.SPRUCE_PLANKS, name: 'Spruce Planks', solid: true, transparent: false, liquid: false, hardness: 1.2, preferredTool: 'axe', dropItem: 'spruce_planks', dropCount: 1, particleColor: '#755331' },
  [BlockId.SPRUCE_LEAVES]: { id: BlockId.SPRUCE_LEAVES, name: 'Spruce Leaves', solid: true, transparent: false, liquid: false, hardness: 0.25, preferredTool: 'none', dropItem: 'spruce_leaves', dropCount: 1, particleColor: '#37593A' },
  [BlockId.DARK_OAK_LOG]: { id: BlockId.DARK_OAK_LOG, name: 'Dark Oak Log', solid: true, transparent: false, liquid: false, hardness: 1.6, preferredTool: 'axe', dropItem: 'dark_oak_log', dropCount: 1, particleColor: '#3B2918' },
  [BlockId.DARK_OAK_PLANKS]: { id: BlockId.DARK_OAK_PLANKS, name: 'Dark Oak Planks', solid: true, transparent: false, liquid: false, hardness: 1.2, preferredTool: 'axe', dropItem: 'dark_oak_planks', dropCount: 1, particleColor: '#472E1A' },
  [BlockId.BOOKSHELF]: { id: BlockId.BOOKSHELF, name: 'Bookshelf', solid: true, transparent: false, liquid: false, hardness: 1.3, preferredTool: 'axe', dropItem: 'bookshelf', dropCount: 1, particleColor: '#96714B' },
  [BlockId.HAY_BALE]: { id: BlockId.HAY_BALE, name: 'Hay Bale', solid: true, transparent: false, liquid: false, hardness: 0.5, preferredTool: 'none', dropItem: 'hay_bale', dropCount: 1, particleColor: '#D6B63A' },
  [BlockId.BARREL]: { id: BlockId.BARREL, name: 'Barrel', solid: true, transparent: false, liquid: false, hardness: 1.3, preferredTool: 'axe', dropItem: 'barrel', dropCount: 1, particleColor: '#86623B' },
  [BlockId.LANTERN]: { id: BlockId.LANTERN, name: 'Lantern', solid: false, transparent: true, liquid: false, hardness: 0.5, preferredTool: 'pickaxe', dropItem: 'lantern', dropCount: 1, particleColor: '#FFB84D', emissive: true },
  [BlockId.IRON_BARS]: { id: BlockId.IRON_BARS, name: 'Iron Bars', solid: true, transparent: true, liquid: false, hardness: 2.2, preferredTool: 'pickaxe', dropItem: 'iron_bars', dropCount: 1, particleColor: '#9AA0A6' },
  [BlockId.PUMPKIN]: { id: BlockId.PUMPKIN, name: 'Pumpkin', solid: true, transparent: false, liquid: false, hardness: 0.9, preferredTool: 'axe', dropItem: 'pumpkin', dropCount: 1, particleColor: '#D97B1E' },
  [BlockId.JACK_O_LANTERN]: { id: BlockId.JACK_O_LANTERN, name: 'Jack o\'Lantern', solid: true, transparent: false, liquid: false, hardness: 0.9, preferredTool: 'axe', dropItem: 'jack_o_lantern', dropCount: 1, particleColor: '#FFB833', emissive: true },
  [BlockId.MELON]: { id: BlockId.MELON, name: 'Melon', solid: true, transparent: false, liquid: false, hardness: 0.85, preferredTool: 'axe', dropItem: 'melon', dropCount: 1, particleColor: '#6EA838' },
  [BlockId.TNT]: { id: BlockId.TNT, name: 'TNT', solid: true, transparent: false, liquid: false, hardness: 0.25, preferredTool: 'none', dropItem: 'tnt', dropCount: 1, particleColor: '#D43A2F' },
  [BlockId.WHEAT_CROP]: { id: BlockId.WHEAT_CROP, name: 'Wheat Crops', solid: false, transparent: true, liquid: false, hardness: 0.1, preferredTool: 'none', dropItem: 'wheat', dropCount: 2, particleColor: '#E8C54A' },
  [BlockId.BELL]: { id: BlockId.BELL, name: 'Village Bell', solid: true, transparent: false, liquid: false, hardness: 1.5, preferredTool: 'pickaxe', dropItem: 'bell', dropCount: 1, particleColor: '#F2C94C' },
  [BlockId.BAMBOO]: { id: BlockId.BAMBOO, name: 'Bamboo Stalk', solid: true, transparent: false, liquid: false, hardness: 0.35, preferredTool: 'axe', dropItem: 'bamboo', dropCount: 1, particleColor: '#6EAB35' },
  [BlockId.MOSS_BLOCK]: { id: BlockId.MOSS_BLOCK, name: 'Moss Block', solid: true, transparent: false, liquid: false, hardness: 0.3, preferredTool: 'shovel', dropItem: 'moss_block', dropCount: 1, particleColor: '#598A32' },
  [BlockId.RED_TERRACOTTA]: { id: BlockId.RED_TERRACOTTA, name: 'Crimson Terracotta', solid: true, transparent: false, liquid: false, hardness: 1.5, preferredTool: 'pickaxe', dropItem: 'red_terracotta', dropCount: 1, particleColor: '#9E3E2F' },
  [BlockId.MAGMA_BLOCK]: { id: BlockId.MAGMA_BLOCK, name: 'Magma Block', solid: true, transparent: false, liquid: false, hardness: 1.1, preferredTool: 'pickaxe', dropItem: 'magma_block', dropCount: 1, particleColor: '#E06020', emissive: true },
  [BlockId.PRISMARINE]: { id: BlockId.PRISMARINE, name: 'Prismarine', solid: true, transparent: false, liquid: false, hardness: 1.8, preferredTool: 'pickaxe', dropItem: 'prismarine', dropCount: 1, particleColor: '#5BA89B' },
  [BlockId.CORAL_BLOCK]: { id: BlockId.CORAL_BLOCK, name: 'Brain Coral', solid: true, transparent: false, liquid: false, hardness: 0.8, preferredTool: 'pickaxe', dropItem: 'coral_block', dropCount: 1, particleColor: '#D65B8E' },
  [BlockId.SEA_LANTERN]: { id: BlockId.SEA_LANTERN, name: 'Sea Lantern', solid: true, transparent: false, liquid: false, hardness: 0.6, preferredTool: 'pickaxe', dropItem: 'sea_lantern', dropCount: 1, particleColor: '#B8F0E8', emissive: true },
  [BlockId.FIRE]: { id: BlockId.FIRE, name: 'Fire', solid: false, transparent: true, liquid: false, hardness: 0.05, preferredTool: 'none', dropItem: null, dropCount: 0, particleColor: '#FF7B1F', emissive: true },
  [BlockId.NETHER_PORTAL]: { id: BlockId.NETHER_PORTAL, name: 'Nether Portal', solid: false, transparent: true, liquid: false, hardness: 99, preferredTool: 'none', dropItem: null, dropCount: 0, particleColor: '#A855F7', emissive: true },
  // Anvil & New Blocks Update
  [BlockId.ANVIL]: { id: BlockId.ANVIL, name: 'Anvil', solid: true, transparent: false, liquid: false, hardness: 3.4, preferredTool: 'pickaxe', dropItem: 'anvil', dropCount: 1, particleColor: '#3A3F47' },
  [BlockId.RUBY_BLOCK]: { id: BlockId.RUBY_BLOCK, name: 'Block of Ruby', solid: true, transparent: false, liquid: false, hardness: 3.2, preferredTool: 'pickaxe', dropItem: 'ruby_block', dropCount: 1, particleColor: '#E11D48' },
  [BlockId.SAPPHIRE_BLOCK]: { id: BlockId.SAPPHIRE_BLOCK, name: 'Block of Sapphire', solid: true, transparent: false, liquid: false, hardness: 3.2, preferredTool: 'pickaxe', dropItem: 'sapphire_block', dropCount: 1, particleColor: '#2563EB' },
  [BlockId.NETHERITE_BLOCK]: { id: BlockId.NETHERITE_BLOCK, name: 'Block of Netherite', solid: true, transparent: false, liquid: false, hardness: 6.5, preferredTool: 'pickaxe', dropItem: 'netherite_block', dropCount: 1, particleColor: '#443B3F' },
  [BlockId.EMERALD_BRICKS]: { id: BlockId.EMERALD_BRICKS, name: 'Emerald Bricks', solid: true, transparent: false, liquid: false, hardness: 2.8, preferredTool: 'pickaxe', dropItem: 'emerald_bricks', dropCount: 1, particleColor: '#22C55E' },
  [BlockId.GILDED_BLACKSTONE]: { id: BlockId.GILDED_BLACKSTONE, name: 'Gilded Blackstone', solid: true, transparent: false, liquid: false, hardness: 2.4, preferredTool: 'pickaxe', dropItem: 'gilded_blackstone', dropCount: 1, particleColor: '#EAB308' },
  [BlockId.CRYING_OBSIDIAN]: { id: BlockId.CRYING_OBSIDIAN, name: 'Crying Obsidian', solid: true, transparent: false, liquid: false, hardness: 5.5, preferredTool: 'pickaxe', dropItem: 'crying_obsidian', dropCount: 1, particleColor: '#8B5CF6', emissive: true },
  [BlockId.BASALT_BRICKS]: { id: BlockId.BASALT_BRICKS, name: 'Basalt Bricks', solid: true, transparent: false, liquid: false, hardness: 2.0, preferredTool: 'pickaxe', dropItem: 'basalt_bricks', dropCount: 1, particleColor: '#5B5B66' },
  [BlockId.ANCIENT_DEBRIS]: { id: BlockId.ANCIENT_DEBRIS, name: 'Ancient Debris', solid: true, transparent: false, liquid: false, hardness: 5.2, preferredTool: 'pickaxe', dropItem: 'netherite_scrap', dropCount: 1, particleColor: '#6E4C3E' },
  [BlockId.CHISELED_QUARTZ]: { id: BlockId.CHISELED_QUARTZ, name: 'Chiseled Quartz', solid: true, transparent: false, liquid: false, hardness: 1.4, preferredTool: 'pickaxe', dropItem: 'chiseled_quartz', dropCount: 1, particleColor: '#ECE6DC' },
  [BlockId.PRISMARINE_BRICKS]: { id: BlockId.PRISMARINE_BRICKS, name: 'Prismarine Bricks', solid: true, transparent: false, liquid: false, hardness: 1.9, preferredTool: 'pickaxe', dropItem: 'prismarine_bricks', dropCount: 1, particleColor: '#4BA49B' },
  [BlockId.DARK_PRISMARINE]: { id: BlockId.DARK_PRISMARINE, name: 'Dark Prismarine', solid: true, transparent: false, liquid: false, hardness: 2.1, preferredTool: 'pickaxe', dropItem: 'dark_prismarine', dropCount: 1, particleColor: '#2E5953' },
  [BlockId.FURNACE]: { id: BlockId.FURNACE, name: 'Furnace', solid: true, transparent: false, liquid: false, hardness: 2.4, preferredTool: 'pickaxe', dropItem: 'furnace', dropCount: 1, particleColor: '#6B7280' },
  [BlockId.OAK_DOOR]: { id: BlockId.OAK_DOOR, name: 'Oak Door', solid: true, transparent: true, liquid: false, hardness: 1.5, preferredTool: 'axe', dropItem: 'oak_door', dropCount: 1, particleColor: '#A97843' },
  [BlockId.OAK_SLAB]: { id: BlockId.OAK_SLAB, name: 'Oak Slab', solid: true, transparent: true, liquid: false, hardness: 1.3, preferredTool: 'axe', dropItem: 'oak_slab', dropCount: 1, particleColor: '#B98A52' },
  [BlockId.OAK_STAIRS]: { id: BlockId.OAK_STAIRS, name: 'Oak Stairs', solid: true, transparent: true, liquid: false, hardness: 1.4, preferredTool: 'axe', dropItem: 'oak_stairs', dropCount: 1, particleColor: '#B98A52' },
  [BlockId.OAK_FENCE]: { id: BlockId.OAK_FENCE, name: 'Oak Fence', solid: true, transparent: true, liquid: false, hardness: 1.3, preferredTool: 'axe', dropItem: 'oak_fence', dropCount: 1, particleColor: '#B98A52' },
  [BlockId.OAK_TRAPDOOR]: { id: BlockId.OAK_TRAPDOOR, name: 'Oak Trapdoor', solid: true, transparent: true, liquid: false, hardness: 1.4, preferredTool: 'axe', dropItem: 'oak_trapdoor', dropCount: 1, particleColor: '#A97843' },
  [BlockId.BOSS_ALTAR]: { id: BlockId.BOSS_ALTAR, name: 'Boss Altar', solid: true, transparent: false, liquid: false, hardness: 4.5, preferredTool: 'pickaxe', dropItem: 'boss_altar', dropCount: 1, particleColor: '#A855F7', emissive: true },
  [BlockId.BREWING_STAND]: { id: BlockId.BREWING_STAND, name: 'Brewing Stand', solid: true, transparent: true, liquid: false, hardness: 1.6, preferredTool: 'pickaxe', dropItem: 'brewing_stand', dropCount: 1, particleColor: '#F59E0B', emissive: true },
  [BlockId.RAIL]: { id: BlockId.RAIL, name: 'Iron Rail', solid: false, transparent: true, liquid: false, hardness: 0.7, preferredTool: 'pickaxe', dropItem: 'rail', dropCount: 1, particleColor: '#94A3B8' },
  [BlockId.LEVER]: { id: BlockId.LEVER, name: 'Redstone Lever', solid: false, transparent: true, liquid: false, hardness: 0.5, preferredTool: 'none', dropItem: 'lever', dropCount: 1, particleColor: '#A16207' },
  [BlockId.REDSTONE_LAMP]: { id: BlockId.REDSTONE_LAMP, name: 'Redstone Lamp', solid: true, transparent: false, liquid: false, hardness: 0.9, preferredTool: 'none', dropItem: 'redstone_lamp', dropCount: 1, particleColor: '#92400E' },
  [BlockId.REDSTONE_LAMP_ON]: { id: BlockId.REDSTONE_LAMP_ON, name: 'Lit Redstone Lamp', solid: true, transparent: false, liquid: false, hardness: 0.9, preferredTool: 'none', dropItem: 'redstone_lamp', dropCount: 1, particleColor: '#FDE047', emissive: true },
  [BlockId.PISTON]: { id: BlockId.PISTON, name: 'Piston', solid: true, transparent: false, liquid: false, hardness: 1.8, preferredTool: 'pickaxe', dropItem: 'piston', dropCount: 1, particleColor: '#9CA3AF' },
  [BlockId.BOUNCE_PAD]: { id: BlockId.BOUNCE_PAD, name: 'Bounce Pad', solid: true, transparent: false, liquid: false, hardness: 0.6, preferredTool: 'none', dropItem: 'bounce_pad', dropCount: 1, particleColor: '#4ADE80', emissive: true },
  [BlockId.SPEED_PATH]: { id: BlockId.SPEED_PATH, name: 'Speed Path', solid: true, transparent: false, liquid: false, hardness: 1.1, preferredTool: 'pickaxe', dropItem: 'speed_path', dropCount: 1, particleColor: '#22D3EE', emissive: true },
  [BlockId.CONCRETE_WHITE]: { id: BlockId.CONCRETE_WHITE, name: 'White Concrete', solid: true, transparent: false, liquid: false, hardness: 1.4, preferredTool: 'pickaxe', dropItem: 'concrete_white', dropCount: 1, particleColor: '#E5E7EB' },
  [BlockId.CONCRETE_RED]: { id: BlockId.CONCRETE_RED, name: 'Red Concrete', solid: true, transparent: false, liquid: false, hardness: 1.4, preferredTool: 'pickaxe', dropItem: 'concrete_red', dropCount: 1, particleColor: '#DC2626' },
  [BlockId.CONCRETE_BLUE]: { id: BlockId.CONCRETE_BLUE, name: 'Blue Concrete', solid: true, transparent: false, liquid: false, hardness: 1.4, preferredTool: 'pickaxe', dropItem: 'concrete_blue', dropCount: 1, particleColor: '#2563EB' },
  [BlockId.CONCRETE_YELLOW]: { id: BlockId.CONCRETE_YELLOW, name: 'Yellow Concrete', solid: true, transparent: false, liquid: false, hardness: 1.4, preferredTool: 'pickaxe', dropItem: 'concrete_yellow', dropCount: 1, particleColor: '#EAB308' },
  [BlockId.CONCRETE_GREEN]: { id: BlockId.CONCRETE_GREEN, name: 'Green Concrete', solid: true, transparent: false, liquid: false, hardness: 1.4, preferredTool: 'pickaxe', dropItem: 'concrete_green', dropCount: 1, particleColor: '#16A34A' },
  [BlockId.CONCRETE_BLACK]: { id: BlockId.CONCRETE_BLACK, name: 'Black Concrete', solid: true, transparent: false, liquid: false, hardness: 1.4, preferredTool: 'pickaxe', dropItem: 'concrete_black', dropCount: 1, particleColor: '#1F2937' },
  [BlockId.POLISHED_DEEPSLATE]: { id: BlockId.POLISHED_DEEPSLATE, name: 'Polished Deepslate', solid: true, transparent: false, liquid: false, hardness: 2.2, preferredTool: 'pickaxe', dropItem: 'polished_deepslate', dropCount: 1, particleColor: '#4B5563' },
  [BlockId.CALCITE]: { id: BlockId.CALCITE, name: 'Calcite', solid: true, transparent: false, liquid: false, hardness: 1.1, preferredTool: 'pickaxe', dropItem: 'calcite', dropCount: 1, particleColor: '#E7E5E0' },
  [BlockId.TUFF]: { id: BlockId.TUFF, name: 'Tuff', solid: true, transparent: false, liquid: false, hardness: 1.5, preferredTool: 'pickaxe', dropItem: 'tuff', dropCount: 1, particleColor: '#6C6D66' },
  [BlockId.COPPER_GRATE]: { id: BlockId.COPPER_GRATE, name: 'Copper Grate', solid: true, transparent: false, liquid: false, hardness: 1.8, preferredTool: 'pickaxe', dropItem: 'copper_grate', dropCount: 1, particleColor: '#D97757' },
  [BlockId.NEON_LAMP_CYAN]: { id: BlockId.NEON_LAMP_CYAN, name: 'Cyan Neon Lamp', solid: true, transparent: false, liquid: false, hardness: 0.9, preferredTool: 'pickaxe', dropItem: 'neon_lamp_cyan', dropCount: 1, particleColor: '#22D3EE', emissive: true },
  [BlockId.NEON_LAMP_MAGENTA]: { id: BlockId.NEON_LAMP_MAGENTA, name: 'Magenta Neon Lamp', solid: true, transparent: false, liquid: false, hardness: 0.9, preferredTool: 'pickaxe', dropItem: 'neon_lamp_magenta', dropCount: 1, particleColor: '#E879F9', emissive: true },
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
  // Ultimate Update Block Items
  gold_ore: { id: 'gold_ore', name: 'Gold Ore', category: 'block', maxStack: 64, placeBlock: BlockId.GOLD_ORE, accentColor: '#F2C94C', description: 'Gold-veined stone found deep underground.' },
  redstone_ore: { id: 'redstone_ore', name: 'Redstone Ore', category: 'block', maxStack: 64, placeBlock: BlockId.REDSTONE_ORE, accentColor: '#D63232', description: 'Glowing red dust ore deep in caves.' },
  lapis_ore: { id: 'lapis_ore', name: 'Lapis Ore', category: 'block', maxStack: 64, placeBlock: BlockId.LAPIS_ORE, accentColor: '#2E5ED6', description: 'Rare deep blue gemstone ore.' },
  emerald_ore: { id: 'emerald_ore', name: 'Emerald Ore', category: 'block', maxStack: 64, placeBlock: BlockId.EMERALD_ORE, accentColor: '#28C76F', description: 'Precious green ore hidden under mountains.' },
  copper_ore: { id: 'copper_ore', name: 'Copper Ore', category: 'block', maxStack: 64, placeBlock: BlockId.COPPER_ORE, accentColor: '#D67C52', description: 'Common orange-green metallic ore.' },
  deepslate: { id: 'deepslate', name: 'Deepslate', category: 'block', maxStack: 64, placeBlock: BlockId.DEEPSLATE, accentColor: '#4D4D54', description: 'Dense dark stone from the deepest layers.' },
  deepslate_iron_ore: { id: 'deepslate_iron_ore', name: 'Deepslate Iron Ore', category: 'block', maxStack: 64, placeBlock: BlockId.DEEPSLATE_IRON_ORE, accentColor: '#D2A685', description: 'Iron ore embedded in deep slate.' },
  deepslate_gold_ore: { id: 'deepslate_gold_ore', name: 'Deepslate Gold Ore', category: 'block', maxStack: 64, placeBlock: BlockId.DEEPSLATE_GOLD_ORE, accentColor: '#F2C94C', description: 'Gold ore embedded in deep slate.' },
  deepslate_diamond_ore: { id: 'deepslate_diamond_ore', name: 'Deepslate Diamond Ore', category: 'block', maxStack: 64, placeBlock: BlockId.DEEPSLATE_DIAMOND_ORE, accentColor: '#4CE0D2', description: 'Diamonds gleaming inside deepslate.' },
  mossy_cobblestone: { id: 'mossy_cobblestone', name: 'Mossy Cobblestone', category: 'block', maxStack: 64, placeBlock: BlockId.MOSSY_COBBLESTONE, accentColor: '#5B7C4B', description: 'Aged mossy stone for castles and ruins.' },
  mossy_stone_bricks: { id: 'mossy_stone_bricks', name: 'Mossy Stone Bricks', category: 'block', maxStack: 64, placeBlock: BlockId.MOSSY_STONE_BRICKS, accentColor: '#667E58', description: 'Weathered castle bricks covered in moss.' },
  cracked_stone_bricks: { id: 'cracked_stone_bricks', name: 'Cracked Stone Bricks', category: 'block', maxStack: 64, placeBlock: BlockId.CRACKED_STONE_BRICKS, accentColor: '#767676', description: 'Timeworn medieval fortress bricks.' },
  smooth_stone: { id: 'smooth_stone', name: 'Smooth Stone', category: 'block', maxStack: 64, placeBlock: BlockId.SMOOTH_STONE, accentColor: '#9E9E9E', description: 'Polished architectural stone.' },
  granite: { id: 'granite', name: 'Granite', category: 'block', maxStack: 64, placeBlock: BlockId.GRANITE, accentColor: '#9A6B56', description: 'Warm speckled igneous rock.' },
  diorite: { id: 'diorite', name: 'Diorite', category: 'block', maxStack: 64, placeBlock: BlockId.DIORITE, accentColor: '#CFCFCF', description: 'Pale speckled stone.' },
  andesite: { id: 'andesite', name: 'Andesite', category: 'block', maxStack: 64, placeBlock: BlockId.ANDESITE, accentColor: '#848688', description: 'Cool gray volcanic stone.' },
  chiseled_sandstone: { id: 'chiseled_sandstone', name: 'Chiseled Sandstone', category: 'block', maxStack: 64, placeBlock: BlockId.CHISELED_SANDSTONE, accentColor: '#DFD1A2', description: 'Carved desert temple stone.' },
  gravel: { id: 'gravel', name: 'Gravel', category: 'block', maxStack: 64, placeBlock: BlockId.GRAVEL, accentColor: '#85807D', description: 'Loose stony pebbles used for village paths.' },
  clay: { id: 'clay', name: 'Clay', category: 'block', maxStack: 64, placeBlock: BlockId.CLAY, accentColor: '#9CA6B5', description: 'Smooth river clay block.' },
  dirt_path: { id: 'dirt_path', name: 'Dirt Path', category: 'block', maxStack: 64, placeBlock: BlockId.DIRT_PATH, accentColor: '#A68F5A', description: 'Packed village road block.' },
  coarse_dirt: { id: 'coarse_dirt', name: 'Coarse Dirt', category: 'block', maxStack: 64, placeBlock: BlockId.COARSE_DIRT, accentColor: '#78553A', description: 'Rough gravel-mixed soil.' },
  farmland: { id: 'farmland', name: 'Farmland', category: 'block', maxStack: 64, placeBlock: BlockId.FARMLAND, accentColor: '#5B3D24', description: 'Tilled soil for village wheat farms.' },
  obsidian: { id: 'obsidian', name: 'Obsidian', category: 'block', maxStack: 64, placeBlock: BlockId.OBSIDIAN, accentColor: '#251738', description: 'Ultra-hard volcanic glass.' },
  netherrack: { id: 'netherrack', name: 'Netherrack', category: 'block', maxStack: 64, placeBlock: BlockId.NETHERRACK, accentColor: '#742E2E', description: 'Crimson stone from the Nether.' },
  nether_bricks: { id: 'nether_bricks', name: 'Nether Bricks', category: 'block', maxStack: 64, placeBlock: BlockId.NETHER_BRICKS, accentColor: '#3B2026', description: 'Dark fortress masonry.' },
  basalt: { id: 'basalt', name: 'Basalt', category: 'block', maxStack: 64, placeBlock: BlockId.BASALT, accentColor: '#525258', description: 'Dark columnar stone.' },
  quartz_block: { id: 'quartz_block', name: 'Block of Quartz', category: 'block', maxStack: 64, placeBlock: BlockId.QUARTZ_BLOCK, accentColor: '#EAE4DA', description: 'Sleek ivory quartz building block.' },
  amethyst_block: { id: 'amethyst_block', name: 'Block of Amethyst', category: 'block', maxStack: 64, placeBlock: BlockId.AMETHYST_BLOCK, accentColor: '#9863D6', description: 'Shimmering purple crystal block.' },
  gold_block: { id: 'gold_block', name: 'Block of Gold', category: 'block', maxStack: 64, placeBlock: BlockId.GOLD_BLOCK, accentColor: '#F5CB42', description: 'Gleaming solid gold block.' },
  iron_block: { id: 'iron_block', name: 'Block of Iron', category: 'block', maxStack: 64, placeBlock: BlockId.IRON_BLOCK, accentColor: '#DCDCDC', description: 'Heavy solid iron block.' },
  emerald_block: { id: 'emerald_block', name: 'Block of Emerald', category: 'block', maxStack: 64, placeBlock: BlockId.EMERALD_BLOCK, accentColor: '#2BD974', description: 'Dazzling solid emerald block.' },
  lapis_block: { id: 'lapis_block', name: 'Block of Lapis', category: 'block', maxStack: 64, placeBlock: BlockId.LAPIS_BLOCK, accentColor: '#2452C4', description: 'Royal blue decorative block.' },
  redstone_block: { id: 'redstone_block', name: 'Block of Redstone', category: 'block', maxStack: 64, placeBlock: BlockId.REDSTONE_BLOCK, accentColor: '#BA2222', description: 'Solid compressed redstone energy block.' },
  copper_block: { id: 'copper_block', name: 'Block of Copper', category: 'block', maxStack: 64, placeBlock: BlockId.COPPER_BLOCK, accentColor: '#C46F4E', description: 'Polished warm copper block.' },
  spruce_log: { id: 'spruce_log', name: 'Spruce Log', category: 'block', maxStack: 64, placeBlock: BlockId.SPRUCE_LOG, accentColor: '#4A331E', description: 'Dark alpine spruce timber.' },
  spruce_planks: { id: 'spruce_planks', name: 'Spruce Planks', category: 'block', maxStack: 64, placeBlock: BlockId.SPRUCE_PLANKS, accentColor: '#755331', description: 'Warm medieval spruce wood planks.' },
  spruce_leaves: { id: 'spruce_leaves', name: 'Spruce Leaves', category: 'block', maxStack: 64, placeBlock: BlockId.SPRUCE_LEAVES, accentColor: '#37593A', description: 'Deep evergreen pine needles.' },
  dark_oak_log: { id: 'dark_oak_log', name: 'Dark Oak Log', category: 'block', maxStack: 64, placeBlock: BlockId.DARK_OAK_LOG, accentColor: '#3B2918', description: 'Rich dark medieval oak log.' },
  dark_oak_planks: { id: 'dark_oak_planks', name: 'Dark Oak Planks', category: 'block', maxStack: 64, placeBlock: BlockId.DARK_OAK_PLANKS, accentColor: '#472E1A', description: 'Deep chocolate-toned planks.' },
  bookshelf: { id: 'bookshelf', name: 'Bookshelf', category: 'block', maxStack: 64, placeBlock: BlockId.BOOKSHELF, accentColor: '#96714B', description: 'Classic village library shelf.' },
  hay_bale: { id: 'hay_bale', name: 'Hay Bale', category: 'block', maxStack: 64, placeBlock: BlockId.HAY_BALE, accentColor: '#D6B63A', description: 'Stacked golden wheat for farms & roofs.' },
  barrel: { id: 'barrel', name: 'Barrel', category: 'block', maxStack: 64, placeBlock: BlockId.BARREL, accentColor: '#86623B', description: 'Sturdy wooden village barrel.' },
  lantern: { id: 'lantern', name: 'Lantern', category: 'block', maxStack: 64, placeBlock: BlockId.LANTERN, accentColor: '#FFB84D', description: 'Warm hanging or standing iron lantern.' },
  iron_bars: { id: 'iron_bars', name: 'Iron Bars', category: 'block', maxStack: 64, placeBlock: BlockId.IRON_BARS, accentColor: '#9AA0A6', description: 'Castle portcullis & dungeon grating.' },
  pumpkin: { id: 'pumpkin', name: 'Pumpkin', category: 'block', maxStack: 64, placeBlock: BlockId.PUMPKIN, accentColor: '#D97B1E', description: 'Autumn harvest gourd.' },
  jack_o_lantern: { id: 'jack_o_lantern', name: 'Jack o\'Lantern', category: 'block', maxStack: 64, placeBlock: BlockId.JACK_O_LANTERN, accentColor: '#FFB833', description: 'Glowing carved pumpkin lantern.' },
  melon: { id: 'melon', name: 'Melon', category: 'block', maxStack: 64, placeBlock: BlockId.MELON, accentColor: '#6EA838', description: 'Juicy striped farm melon.' },
  tnt: { id: 'tnt', name: 'TNT', category: 'block', maxStack: 64, placeBlock: BlockId.TNT, accentColor: '#D43A2F', description: 'Classic red explosive block.' },
  wheat_crop: { id: 'wheat_crop', name: 'Wheat Crops', category: 'block', maxStack: 64, placeBlock: BlockId.WHEAT_CROP, accentColor: '#E8C54A', description: 'Golden ripening wheat stalks.' },
  bell: { id: 'bell', name: 'Village Bell', category: 'block', maxStack: 64, placeBlock: BlockId.BELL, accentColor: '#F2C94C', description: 'Golden town square bell.' },
  // Materials & Food
  raw_gold: { id: 'raw_gold', name: 'Raw Gold', category: 'material', maxStack: 64, accentColor: '#F2C94C', description: 'Unrefined gold nugget cluster.' },
  raw_copper: { id: 'raw_copper', name: 'Raw Copper', category: 'material', maxStack: 64, accentColor: '#D67C52', description: 'Unrefined copper chunk.' },
  iron_ingot: { id: 'iron_ingot', name: 'Iron Ingot', category: 'material', maxStack: 64, accentColor: '#DCDCDC', description: 'Refined iron bar for tools and armor.' },
  gold_ingot: { id: 'gold_ingot', name: 'Gold Ingot', category: 'material', maxStack: 64, accentColor: '#F5CB42', description: 'Shimmering bar of pure gold.' },
  copper_ingot: { id: 'copper_ingot', name: 'Copper Ingot', category: 'material', maxStack: 64, accentColor: '#C46F4E', description: 'Warm forged copper bar.' },
  emerald: { id: 'emerald', name: 'Emerald', category: 'material', maxStack: 64, accentColor: '#2BD974', description: 'Bright green villager trading gem.' },
  lapis_lazuli: { id: 'lapis_lazuli', name: 'Lapis Lazuli', category: 'material', maxStack: 64, accentColor: '#2E5ED6', description: 'Rich blue mineral dye and gem.' },
  redstone: { id: 'redstone', name: 'Redstone Dust', category: 'material', maxStack: 64, accentColor: '#D63232', description: 'Sparkling crimson dust.' },
  quartz: { id: 'quartz', name: 'Nether Quartz', category: 'material', maxStack: 64, accentColor: '#EAE4DA', description: 'Translucent pale crystal.' },
  amethyst_shard: { id: 'amethyst_shard', name: 'Amethyst Shard', category: 'material', maxStack: 64, accentColor: '#A870E8', description: 'Violet crystal shard.' },
  flint: { id: 'flint', name: 'Flint', category: 'material', maxStack: 64, accentColor: '#3B3B40', description: 'Sharp stone chipped from gravel.' },
  bone: { id: 'bone', name: 'Bone', category: 'material', maxStack: 64, accentColor: '#E8E3D5', description: 'Bleached skeleton bone.' },
  string: { id: 'string', name: 'String', category: 'material', maxStack: 64, accentColor: '#D8D8D8', description: 'Spun silk thread.' },
  leather: { id: 'leather', name: 'Leather', category: 'material', maxStack: 64, accentColor: '#9E5E35', description: 'Tanned hide for books and armor.' },
  wheat: { id: 'wheat', name: 'Wheat', category: 'material', maxStack: 64, accentColor: '#E8C54A', description: 'Harvested golden grain.' },
  bread: { id: 'bread', name: 'Bread', category: 'food', maxStack: 64, accentColor: '#C99044', description: 'Fresh baked village loaf.' },
  apple: { id: 'apple', name: 'Apple', category: 'food', maxStack: 64, accentColor: '#D93B3B', description: 'Crisp orchard apple.' },
  golden_apple: { id: 'golden_apple', name: 'Golden Apple', category: 'food', maxStack: 64, accentColor: '#F5CB42', description: 'Legendary gilded apple.' },
  carrot: { id: 'carrot', name: 'Carrot', category: 'food', maxStack: 64, accentColor: '#E87E24', description: 'Sweet orange root crop.' },
  cooked_beef: { id: 'cooked_beef', name: 'Steak', category: 'food', maxStack: 64, accentColor: '#8C442B', description: 'Hearty cooked steak.' },
  bucket: { id: 'bucket', name: 'Iron Bucket', category: 'tool', maxStack: 16, accentColor: '#C9CFD6', description: 'Handy forged iron bucket.' },
  // Swords, Shovels & Iron/Gold Tools
  wood_sword: { id: 'wood_sword', name: 'Wooden Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 1, speedMultiplier: 2.0, accentColor: '#A67E4E', description: 'Lightweight practice blade.' },
  stone_sword: { id: 'stone_sword', name: 'Stone Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 2, speedMultiplier: 3.0, accentColor: '#8E8E93', description: 'Sturdy carved stone blade.' },
  iron_sword: { id: 'iron_sword', name: 'Iron Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 3, speedMultiplier: 4.5, accentColor: '#DCDCDC', description: 'Balanced forged knight blade.' },
  gold_sword: { id: 'gold_sword', name: 'Golden Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 2, speedMultiplier: 5.5, accentColor: '#F5CB42', description: 'Ornate ceremonial gold sword.' },
  diamond_sword: { id: 'diamond_sword', name: 'Diamond Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 4, speedMultiplier: 6.5, accentColor: '#4CE0D2', description: 'Razor-sharp diamond blade.' },
  wood_shovel: { id: 'wood_shovel', name: 'Wooden Shovel', category: 'tool', maxStack: 1, toolKind: 'shovel', toolTier: 1, speedMultiplier: 2.1, accentColor: '#A67E4E', description: 'Simple wooden digging spade.' },
  stone_shovel: { id: 'stone_shovel', name: 'Stone Shovel', category: 'tool', maxStack: 1, toolKind: 'shovel', toolTier: 2, speedMultiplier: 3.2, accentColor: '#8E8E93', description: 'Reliable stone digging spade.' },
  iron_shovel: { id: 'iron_shovel', name: 'Iron Shovel', category: 'tool', maxStack: 1, toolKind: 'shovel', toolTier: 3, speedMultiplier: 4.6, accentColor: '#DCDCDC', description: 'Fast forged iron spade.' },
  diamond_shovel: { id: 'diamond_shovel', name: 'Diamond Shovel', category: 'tool', maxStack: 1, toolKind: 'shovel', toolTier: 4, speedMultiplier: 6.5, accentColor: '#4CE0D2', description: 'Instant earth-moving diamond spade.' },
  iron_pickaxe: { id: 'iron_pickaxe', name: 'Iron Pickaxe', category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: 3, speedMultiplier: 4.5, accentColor: '#DCDCDC', description: 'Breaks gold, diamond, and deep ores.' },
  iron_axe: { id: 'iron_axe', name: 'Iron Axe', category: 'tool', maxStack: 1, toolKind: 'axe', toolTier: 3, speedMultiplier: 4.5, accentColor: '#DCDCDC', description: 'Chops timber rapidly.' },
  gold_pickaxe: { id: 'gold_pickaxe', name: 'Golden Pickaxe', category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: 2, speedMultiplier: 6.0, accentColor: '#F5CB42', description: 'Blazing-fast golden mining pick.' },
  gold_axe: { id: 'gold_axe', name: 'Golden Axe', category: 'tool', maxStack: 1, toolKind: 'axe', toolTier: 2, speedMultiplier: 6.0, accentColor: '#F5CB42', description: 'Swift gilded woodcutter axe.' },
  // Iron & Gold Armor Sets
  iron_helmet: { id: 'iron_helmet', name: 'Iron Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 2, accentColor: '#DCDCDC', description: 'Forged knight helm (+2 Defense).' },
  iron_chestplate: { id: 'iron_chestplate', name: 'Iron Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 6, accentColor: '#DCDCDC', description: 'Forged iron breastplate (+6 Defense).' },
  iron_leggings: { id: 'iron_leggings', name: 'Iron Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 5, accentColor: '#DCDCDC', description: 'Sturdy iron greaves (+5 Defense).' },
  iron_boots: { id: 'iron_boots', name: 'Iron Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 2, accentColor: '#DCDCDC', description: 'Heavy iron boots (+2 Defense).' },
  gold_helmet: { id: 'gold_helmet', name: 'Golden Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 2, accentColor: '#F5CB42', description: 'Royal gilded crown helm (+2 Defense).' },
  gold_chestplate: { id: 'gold_chestplate', name: 'Golden Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 5, accentColor: '#F5CB42', description: 'Gilded royal tunic (+5 Defense).' },
  gold_leggings: { id: 'gold_leggings', name: 'Golden Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 3, accentColor: '#F5CB42', description: 'Gilded leggings (+3 Defense).' },
  gold_boots: { id: 'gold_boots', name: 'Golden Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 1, accentColor: '#F5CB42', description: 'Shining gold boots (+1 Defense).' },
  // 4 New Biomes & Ocean Update Items
  bamboo: { id: 'bamboo', name: 'Bamboo Stalk', category: 'block', maxStack: 64, placeBlock: BlockId.BAMBOO, accentColor: '#6EAB35', description: 'Tall green stalk from Bamboo Jungles.' },
  moss_block: { id: 'moss_block', name: 'Moss Block', category: 'block', maxStack: 64, placeBlock: BlockId.MOSS_BLOCK, accentColor: '#598A32', description: 'Lush soft moss carpet turf.' },
  red_terracotta: { id: 'red_terracotta', name: 'Crimson Terracotta', category: 'block', maxStack: 64, placeBlock: BlockId.RED_TERRACOTTA, accentColor: '#9E3E2F', description: 'Deep red baked canyon clay.' },
  magma_block: { id: 'magma_block', name: 'Magma Block', category: 'block', maxStack: 64, placeBlock: BlockId.MAGMA_BLOCK, accentColor: '#E06020', description: 'Glowing cracked volcanic rock.' },
  prismarine: { id: 'prismarine', name: 'Prismarine', category: 'block', maxStack: 64, placeBlock: BlockId.PRISMARINE, accentColor: '#5BA89B', description: 'Sea-teal stone from deep oceans.' },
  coral_block: { id: 'coral_block', name: 'Brain Coral', category: 'block', maxStack: 64, placeBlock: BlockId.CORAL_BLOCK, accentColor: '#D65B8E', description: 'Vibrant pink reef coral block.' },
  sea_lantern: { id: 'sea_lantern', name: 'Sea Lantern', category: 'block', maxStack: 64, placeBlock: BlockId.SEA_LANTERN, accentColor: '#B8F0E8', description: 'Luminous underwater ocean lantern.' },
  // Fire & Nether Portal Update Items
  flint_and_steel: { id: 'flint_and_steel', name: 'Flint and Steel', category: 'tool', maxStack: 1, accentColor: '#C4C8D0', description: 'Lights fire and ignites Obsidian Nether Portals.' },
  fire: { id: 'fire', name: 'Fire', category: 'block', maxStack: 64, placeBlock: BlockId.FIRE, accentColor: '#FF7B1F', description: 'Blazing flame.' },
  nether_portal: { id: 'nether_portal', name: 'Nether Portal', category: 'block', maxStack: 64, placeBlock: BlockId.NETHER_PORTAL, accentColor: '#A855F7', description: 'Swirling violet gateway to the Nether.' },
  // New Gem Sets, Weapons, Foods & Relics
  ruby: { id: 'ruby', name: 'Ruby', category: 'material', maxStack: 64, accentColor: '#E11D48', description: 'Fiery crimson gemstone forged in deep peaks.' },
  ruby_sword: { id: 'ruby_sword', name: 'Ruby Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 5, speedMultiplier: 9.5, modAttackDamage: 11, accentColor: '#F43F5E', description: 'Blazing crimson blade (+11 DMG).' },
  ruby_pickaxe: { id: 'ruby_pickaxe', name: 'Ruby Pickaxe', category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: 5, speedMultiplier: 10.5, accentColor: '#F43F5E', description: 'Cuts through stone and obsidian effortlessly.' },
  ruby_axe: { id: 'ruby_axe', name: 'Ruby Axe', category: 'tool', maxStack: 1, toolKind: 'axe', toolTier: 5, speedMultiplier: 10.0, accentColor: '#F43F5E', description: 'Heavy crimson woodcutter axe.' },
  ruby_shovel: { id: 'ruby_shovel', name: 'Ruby Shovel', category: 'tool', maxStack: 1, toolKind: 'shovel', toolTier: 5, speedMultiplier: 10.0, accentColor: '#F43F5E', description: 'Swift crimson digger shovel.' },
  ruby_helmet: { id: 'ruby_helmet', name: 'Ruby Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 4, accentColor: '#E11D48', description: 'Fiery gem helm (+4 Defense).' },
  ruby_chestplate: { id: 'ruby_chestplate', name: 'Ruby Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 9, accentColor: '#E11D48', description: 'Reinforced ruby plate (+9 Defense).' },
  ruby_leggings: { id: 'ruby_leggings', name: 'Ruby Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 7, accentColor: '#E11D48', description: 'Forged ruby greaves (+7 Defense).' },
  ruby_boots: { id: 'ruby_boots', name: 'Ruby Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 4, accentColor: '#E11D48', description: 'Swift ruby boots (+4 Defense).' },
  sapphire: { id: 'sapphire', name: 'Sapphire', category: 'material', maxStack: 64, accentColor: '#2563EB', description: 'Radiant deep-ocean blue crystal.' },
  sapphire_sword: { id: 'sapphire_sword', name: 'Sapphire Blade', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 5, speedMultiplier: 9.0, modAttackDamage: 10, accentColor: '#3B82F6', description: 'Tidal crystal sword (+10 DMG).' },
  sapphire_pickaxe: { id: 'sapphire_pickaxe', name: 'Sapphire Pickaxe', category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: 5, speedMultiplier: 10.0, accentColor: '#3B82F6', description: 'Glacial mining pickaxe.' },
  battleaxe: { id: 'battleaxe', name: 'Battleaxe', category: 'tool', maxStack: 1, toolKind: 'axe', toolTier: 4, speedMultiplier: 7.5, modAttackDamage: 12, accentColor: '#CBD5E1', description: 'Twin-bladed cleaver (+12 DMG).' },
  warhammer: { id: 'warhammer', name: 'Warhammer', category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: 4, speedMultiplier: 6.5, modAttackDamage: 13, accentColor: '#F59E0B', description: 'Heavy crushing mallet (+13 DMG).' },
  katana: { id: 'katana', name: 'Katana', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 4, speedMultiplier: 11.0, modAttackDamage: 9, accentColor: '#E2E8F0', description: 'Razor-fast curved blade (+9 DMG).' },
  scythe: { id: 'scythe', name: 'War Scythe', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 4, speedMultiplier: 8.5, modAttackDamage: 10, accentColor: '#A855F7', description: 'Long sweeping reaper blade (+10 DMG).' },
  trident: { id: 'trident', name: 'Ocean Trident', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 5, speedMultiplier: 9.0, modAttackDamage: 11, accentColor: '#14B8A6', description: 'Pronged sea-king spear (+11 DMG).' },
  golden_carrot: { id: 'golden_carrot', name: 'Golden Carrot', category: 'food', maxStack: 64, modHunger: 8, modHealth: 4, accentColor: '#FACC15', description: 'Gilded feast root (+8 Hunger, +4 HP).' },
  berry_pie: { id: 'berry_pie', name: 'Berry Pie', category: 'food', maxStack: 64, modHunger: 7, modHealth: 3, accentColor: '#EC4899', description: 'Warm forest berry pastry (+7 Hunger).' },
  honey_bottle: { id: 'honey_bottle', name: 'Honey Bottle', category: 'food', maxStack: 16, modHunger: 6, modHealth: 5, accentColor: '#F59E0B', description: 'Sweet golden nectar (+6 Hunger, +5 HP).' },
  royal_crown: { id: 'royal_crown', name: 'Crown of Kings', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 6, accentColor: '#FACC15', description: 'Jeweled monarch crown (+6 Defense).' },
  // Anvil & New Blocks
  anvil: { id: 'anvil', name: 'Anvil', category: 'block', maxStack: 16, placeBlock: BlockId.ANVIL, accentColor: '#4B5563', description: 'Heavy iron smithing anvil for repairing and forging gear.' },
  ruby_block: { id: 'ruby_block', name: 'Block of Ruby', category: 'block', maxStack: 64, placeBlock: BlockId.RUBY_BLOCK, accentColor: '#E11D48', description: 'Faceted solid block forged from nine rubies.' },
  sapphire_block: { id: 'sapphire_block', name: 'Block of Sapphire', category: 'block', maxStack: 64, placeBlock: BlockId.SAPPHIRE_BLOCK, accentColor: '#2563EB', description: 'Deep ocean-blue crystal storage block.' },
  netherite_block: { id: 'netherite_block', name: 'Block of Netherite', category: 'block', maxStack: 64, placeBlock: BlockId.NETHERITE_BLOCK, accentColor: '#443B3F', description: 'Ultra-dense dark alloy block from the Nether.' },
  emerald_bricks: { id: 'emerald_bricks', name: 'Emerald Bricks', category: 'block', maxStack: 64, placeBlock: BlockId.EMERALD_BRICKS, accentColor: '#22C55E', description: 'Cut gemstone masonry for royal vaults.' },
  gilded_blackstone: { id: 'gilded_blackstone', name: 'Gilded Blackstone', category: 'block', maxStack: 64, placeBlock: BlockId.GILDED_BLACKSTONE, accentColor: '#EAB308', description: 'Dark volcanic stone veined with glowing gold.' },
  crying_obsidian: { id: 'crying_obsidian', name: 'Crying Obsidian', category: 'block', maxStack: 64, placeBlock: BlockId.CRYING_OBSIDIAN, accentColor: '#8B5CF6', description: 'Ancient obsidian weeping luminous violet tears.' },
  basalt_bricks: { id: 'basalt_bricks', name: 'Basalt Bricks', category: 'block', maxStack: 64, placeBlock: BlockId.BASALT_BRICKS, accentColor: '#5B5B66', description: 'Refined dark fortress bricks.' },
  ancient_debris: { id: 'ancient_debris', name: 'Ancient Debris', category: 'block', maxStack: 64, placeBlock: BlockId.ANCIENT_DEBRIS, accentColor: '#6E4C3E', description: 'Rare Nether remnant smelted into Netherite Scrap.' },
  chiseled_quartz: { id: 'chiseled_quartz', name: 'Chiseled Quartz', category: 'block', maxStack: 64, placeBlock: BlockId.CHISELED_QUARTZ, accentColor: '#ECE6DC', description: 'Carved ivory quartz pillar block.' },
  prismarine_bricks: { id: 'prismarine_bricks', name: 'Prismarine Bricks', category: 'block', maxStack: 64, placeBlock: BlockId.PRISMARINE_BRICKS, accentColor: '#4BA49B', description: 'Ocean monument cut sea-stone bricks.' },
  dark_prismarine: { id: 'dark_prismarine', name: 'Dark Prismarine', category: 'block', maxStack: 64, placeBlock: BlockId.DARK_PRISMARINE, accentColor: '#2E5953', description: 'Deep teal tiled monument stone.' },
  // New Materials & Nether Mob Drops
  netherite_scrap: { id: 'netherite_scrap', name: 'Netherite Scrap', category: 'material', maxStack: 64, accentColor: '#7C5343', description: 'Smelted fragment of Ancient Debris.' },
  netherite_ingot: { id: 'netherite_ingot', name: 'Netherite Ingot', category: 'material', maxStack: 64, accentColor: '#4A4145', description: 'Ultimate alloy forged from Scrap and Gold.' },
  rotten_flesh: { id: 'rotten_flesh', name: 'Rotten Flesh', category: 'food', maxStack: 64, modHunger: 2, modHealth: 0, accentColor: '#7F3F2B', description: 'Dropped by zombies and zombified piglins.' },
  gold_nugget: { id: 'gold_nugget', name: 'Gold Nugget', category: 'material', maxStack: 64, accentColor: '#FACC15', description: 'Tiny gleaming gold chunk dropped by zombified piglins.' },
  // Full New Armor Sets (Emerald, Sapphire, Amethyst, Obsidian, Netherite, Chainmail)
  emerald_helmet: { id: 'emerald_helmet', name: 'Emerald Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 4, accentColor: '#22C55E', description: 'Gleaming emerald helm (+4 Defense).' },
  emerald_chestplate: { id: 'emerald_chestplate', name: 'Emerald Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 8, accentColor: '#22C55E', description: 'Reinforced emerald cuirass (+8 Defense).' },
  emerald_leggings: { id: 'emerald_leggings', name: 'Emerald Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 6, accentColor: '#22C55E', description: 'Cut emerald greaves (+6 Defense).' },
  emerald_boots: { id: 'emerald_boots', name: 'Emerald Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 3, accentColor: '#22C55E', description: 'Sturdy emerald boots (+3 Defense).' },
  sapphire_helmet: { id: 'sapphire_helmet', name: 'Sapphire Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 4, accentColor: '#3B82F6', description: 'Tidal sapphire helm (+4 Defense).' },
  sapphire_chestplate: { id: 'sapphire_chestplate', name: 'Sapphire Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 8, accentColor: '#3B82F6', description: 'Deep-sea sapphire plate (+8 Defense).' },
  sapphire_leggings: { id: 'sapphire_leggings', name: 'Sapphire Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 6, accentColor: '#3B82F6', description: 'Glacial sapphire greaves (+6 Defense).' },
  sapphire_boots: { id: 'sapphire_boots', name: 'Sapphire Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 3, accentColor: '#3B82F6', description: 'Swift sapphire boots (+3 Defense).' },
  amethyst_helmet: { id: 'amethyst_helmet', name: 'Amethyst Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 3, accentColor: '#A855F7', description: 'Resonant crystal helm (+3 Defense).' },
  amethyst_chestplate: { id: 'amethyst_chestplate', name: 'Amethyst Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 7, accentColor: '#A855F7', description: 'Violet shard chestplate (+7 Defense).' },
  amethyst_leggings: { id: 'amethyst_leggings', name: 'Amethyst Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 5, accentColor: '#A855F7', description: 'Crystal-woven greaves (+5 Defense).' },
  amethyst_boots: { id: 'amethyst_boots', name: 'Amethyst Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 3, accentColor: '#A855F7', description: 'Echoing amethyst boots (+3 Defense).' },
  obsidian_helmet: { id: 'obsidian_helmet', name: 'Obsidian Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 4, accentColor: '#3B2358', description: 'Volcanic glass helm (+4 Defense).' },
  obsidian_chestplate: { id: 'obsidian_chestplate', name: 'Obsidian Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 9, accentColor: '#3B2358', description: 'Heavy obsidian plate (+9 Defense).' },
  obsidian_leggings: { id: 'obsidian_leggings', name: 'Obsidian Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 7, accentColor: '#3B2358', description: 'Forged volcanic greaves (+7 Defense).' },
  obsidian_boots: { id: 'obsidian_boots', name: 'Obsidian Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 4, accentColor: '#3B2358', description: 'Heatproof obsidian boots (+4 Defense).' },
  netherite_helmet: { id: 'netherite_helmet', name: 'Netherite Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 4, accentColor: '#52484D', description: 'Unbreakable dark-alloy helm (+4 Defense).' },
  netherite_chestplate: { id: 'netherite_chestplate', name: 'Netherite Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 10, accentColor: '#52484D', description: 'Supreme Netherite plate (+10 Defense).' },
  netherite_leggings: { id: 'netherite_leggings', name: 'Netherite Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 8, accentColor: '#52484D', description: 'Masterwork alloy greaves (+8 Defense).' },
  netherite_boots: { id: 'netherite_boots', name: 'Netherite Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 4, accentColor: '#52484D', description: 'Knockback-resistant boots (+4 Defense).' },
  chainmail_helmet: { id: 'chainmail_helmet', name: 'Chainmail Helmet', category: 'armor', maxStack: 1, armorSlot: 'helmet', armorPoints: 2, accentColor: '#9CA3AF', description: 'Linked iron coif (+2 Defense).' },
  chainmail_chestplate: { id: 'chainmail_chestplate', name: 'Chainmail Chestplate', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 5, accentColor: '#9CA3AF', description: 'Flexible iron mail shirt (+5 Defense).' },
  chainmail_leggings: { id: 'chainmail_leggings', name: 'Chainmail Leggings', category: 'armor', maxStack: 1, armorSlot: 'leggings', armorPoints: 4, accentColor: '#9CA3AF', description: 'Woven chainmail leggings (+4 Defense).' },
  chainmail_boots: { id: 'chainmail_boots', name: 'Chainmail Boots', category: 'armor', maxStack: 1, armorSlot: 'boots', armorPoints: 1, accentColor: '#9CA3AF', description: 'Light riveted mail boots (+1 Defense).' },
  // Iconic Weapons, Tools, Relics & Gear (with custom 3D models & crisp pixel icons)
  bow: { id: 'bow', name: 'Longbow', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 2, speedMultiplier: 5.0, modAttackDamage: 6, accentColor: '#9C6B3B', description: 'Curved wooden bow with taut silk string.' },
  crossbow: { id: 'crossbow', name: 'Crossbow', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 3, speedMultiplier: 6.0, modAttackDamage: 9, accentColor: '#7C5836', description: 'Heavy steel-armed repeating launcher (+9 DMG).' },
  arrow: { id: 'arrow', name: 'Arrow', category: 'material', maxStack: 64, accentColor: '#CBD5E1', description: 'Flint-tipped fletched arrow.' },
  shield: { id: 'shield', name: 'Iron Shield', category: 'tool', maxStack: 1, toolKind: 'none', toolTier: 3, modAttackDamage: 3, accentColor: '#94A3B8', description: 'Oak tower shield bound in iron plates.' },
  spyglass: { id: 'spyglass', name: 'Spyglass', category: 'tool', maxStack: 1, toolKind: 'none', toolTier: 1, accentColor: '#F59E0B', description: 'Brass telescope with an amethyst lens.' },
  fishing_rod: { id: 'fishing_rod', name: 'Fishing Rod', category: 'tool', maxStack: 1, toolKind: 'none', toolTier: 1, accentColor: '#A16207', description: 'Flexible rod rigged with string and hook.' },
  mace: { id: 'mace', name: 'Heavy Mace', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 5, speedMultiplier: 6.0, modAttackDamage: 14, accentColor: '#64748B', description: 'Crushing spiked steel war mace (+14 DMG).' },
  spear: { id: 'spear', name: 'Iron Spear', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 3, speedMultiplier: 8.5, modAttackDamage: 8, accentColor: '#CBD5E1', description: 'Long thrusting polearm (+8 DMG).' },
  amethyst_staff: { id: 'amethyst_staff', name: 'Amethyst Staff', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 5, speedMultiplier: 9.0, modAttackDamage: 11, modGlowing: true, accentColor: '#C084FC', description: 'Luminous crystal staff channeling resonance (+11 DMG).' },
  totem_of_undying: { id: 'totem_of_undying', name: 'Totem of Undying', category: 'material', maxStack: 1, modGlowing: true, accentColor: '#FACC15', description: 'Sacred golden effigy with emerald eyes.' },
  elytra: { id: 'elytra', name: 'Elytra Wings', category: 'armor', maxStack: 1, armorSlot: 'chestplate', armorPoints: 2, accentColor: '#64748B', description: 'Membranous gliding wings for sky travel.' },
  ender_pearl: { id: 'ender_pearl', name: 'Ender Pearl', category: 'material', maxStack: 16, modGlowing: true, accentColor: '#14B8A6', description: 'Dark emerald orb humming with warp energy.' },
  fire_charge: { id: 'fire_charge', name: 'Fire Charge', category: 'material', maxStack: 64, modGlowing: true, accentColor: '#F97316', description: 'Volatile blaze sphere glowing with magma.' },
  compass: { id: 'compass', name: 'Compass', category: 'tool', maxStack: 1, toolKind: 'none', toolTier: 1, accentColor: '#EF4444', description: 'Iron dial pointing faithfully toward spawn.' },
  clock: { id: 'clock', name: 'Gold Clock', category: 'tool', maxStack: 1, toolKind: 'none', toolTier: 1, accentColor: '#FACC15', description: 'Ornate sundial tracking day and night.' },
  blaze_rod: { id: 'blaze_rod', name: 'Blaze Rod', category: 'material', maxStack: 64, modGlowing: true, accentColor: '#F59E0B', description: 'Molten golden rod dropped deep in the Nether.' },
  blaze_powder: { id: 'blaze_powder', name: 'Blaze Powder', category: 'material', maxStack: 64, modGlowing: true, accentColor: '#FB923C', description: 'Fiery shimmering dust ground from a Blaze Rod.' },
  enchanted_golden_apple: { id: 'enchanted_golden_apple', name: 'Enchanted Apple', category: 'food', maxStack: 64, modHunger: 10, modHealth: 20, modGlowing: true, accentColor: '#FDE047', description: 'Legendary gilded apple (+10 Hunger, Full HP).' },
  netherite_sword: { id: 'netherite_sword', name: 'Netherite Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 6, speedMultiplier: 11.0, modAttackDamage: 13, accentColor: '#52484D', description: 'Supreme dark-alloy blade (+13 DMG).' },
  netherite_pickaxe: { id: 'netherite_pickaxe', name: 'Netherite Pickaxe', category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: 6, speedMultiplier: 13.0, accentColor: '#52484D', description: 'Unmatched Netherite mining pickaxe.' },
  netherite_axe: { id: 'netherite_axe', name: 'Netherite Axe', category: 'tool', maxStack: 1, toolKind: 'axe', toolTier: 6, speedMultiplier: 12.0, modAttackDamage: 12, accentColor: '#52484D', description: 'Devastating dark-alloy cleaver (+12 DMG).' },
  netherite_shovel: { id: 'netherite_shovel', name: 'Netherite Shovel', category: 'tool', maxStack: 1, toolKind: 'shovel', toolTier: 6, speedMultiplier: 12.5, accentColor: '#52484D', description: 'Blazingly fast Netherite spade.' },
  emerald_sword: { id: 'emerald_sword', name: 'Emerald Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 5, speedMultiplier: 9.5, modAttackDamage: 10, accentColor: '#22C55E', description: 'Gleaming cut-emerald blade (+10 DMG).' },
  emerald_pickaxe: { id: 'emerald_pickaxe', name: 'Emerald Pickaxe', category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: 5, speedMultiplier: 10.5, accentColor: '#22C55E', description: 'Resilient royal emerald pickaxe.' },
  amethyst_sword: { id: 'amethyst_sword', name: 'Amethyst Sword', category: 'tool', maxStack: 1, toolKind: 'sword', toolTier: 4, speedMultiplier: 10.0, modAttackDamage: 9, modGlowing: true, accentColor: '#A855F7', description: 'Crystal-ringing violet blade (+9 DMG).' },
  // Interactive Stations, Building Variants, Boss Altar & Mob Drops
  furnace: { id: 'furnace', name: 'Furnace', category: 'block', maxStack: 64, placeBlock: BlockId.FURNACE, accentColor: '#6B7280', description: 'Right-click to smelt ores, sand, logs, and meat with fuel.' },
  oak_door: { id: 'oak_door', name: 'Oak Door', category: 'block', maxStack: 64, placeBlock: BlockId.OAK_DOOR, accentColor: '#A97843', description: 'Classic panelled wooden doorway block.' },
  oak_slab: { id: 'oak_slab', name: 'Oak Slab', category: 'block', maxStack: 64, placeBlock: BlockId.OAK_SLAB, accentColor: '#B98A52', description: 'Half-height timber step and roof trim.' },
  oak_stairs: { id: 'oak_stairs', name: 'Oak Stairs', category: 'block', maxStack: 64, placeBlock: BlockId.OAK_STAIRS, accentColor: '#B98A52', description: 'Stepped wooden stair block.' },
  oak_fence: { id: 'oak_fence', name: 'Oak Fence', category: 'block', maxStack: 64, placeBlock: BlockId.OAK_FENCE, accentColor: '#B98A52', description: 'Timber fence post barrier.' },
  oak_trapdoor: { id: 'oak_trapdoor', name: 'Oak Trapdoor', category: 'block', maxStack: 64, placeBlock: BlockId.OAK_TRAPDOOR, accentColor: '#A97843', description: 'Hinged wooden hatch block.' },
  boss_altar: { id: 'boss_altar', name: 'Boss Altar', category: 'block', maxStack: 16, placeBlock: BlockId.BOSS_ALTAR, modGlowing: true, accentColor: '#A855F7', description: 'Right-click to summon the Dimension Guardian Boss!' },
  charcoal: { id: 'charcoal', name: 'Charcoal', category: 'material', maxStack: 64, accentColor: '#374151', description: 'Smelted wood fuel for torches and furnaces.' },
  raw_beef: { id: 'raw_beef', name: 'Raw Beef', category: 'food', maxStack: 64, modHunger: 2, modHealth: 1, accentColor: '#C84B4B', description: 'Smelt in a Furnace for Steak.' },
  raw_porkchop: { id: 'raw_porkchop', name: 'Raw Porkchop', category: 'food', maxStack: 64, modHunger: 2, modHealth: 1, accentColor: '#E59292', description: 'Smelt in a Furnace for Cooked Porkchop.' },
  cooked_porkchop: { id: 'cooked_porkchop', name: 'Cooked Porkchop', category: 'food', maxStack: 64, modHunger: 8, modHealth: 4, accentColor: '#C68A63', description: 'Savory cooked chop (+8 Hunger, +4 HP).' },
  // Brewing, Rails, Redstone, Vehicles, Farming & Fishing
  brewing_stand: { id: 'brewing_stand', name: 'Brewing Stand', category: 'block', maxStack: 16, placeBlock: BlockId.BREWING_STAND, accentColor: '#F59E0B', description: 'Right-click to brew Speed, Healing, Jump, Regen & Fire Resistance potions.' },
  rail: { id: 'rail', name: 'Iron Rail', category: 'block', maxStack: 64, placeBlock: BlockId.RAIL, accentColor: '#94A3B8', description: 'Track for riding Minecarts smoothly across the world.' },
  lever: { id: 'lever', name: 'Redstone Lever', category: 'block', maxStack: 64, placeBlock: BlockId.LEVER, accentColor: '#D97706', description: 'Right-click to toggle adjacent Redstone Lamps, Doors & Trapdoors!' },
  redstone_lamp: { id: 'redstone_lamp', name: 'Redstone Lamp', category: 'block', maxStack: 64, placeBlock: BlockId.REDSTONE_LAMP, accentColor: '#FBBF24', description: 'Bright lantern powered by adjacent Levers.' },
  piston: { id: 'piston', name: 'Piston', category: 'block', maxStack: 64, placeBlock: BlockId.PISTON, accentColor: '#9CA3AF', description: 'Mechanical redstone pusher block.' },
  boat: { id: 'boat', name: 'Oak Boat', category: 'tool', maxStack: 1, accentColor: '#A97843', description: 'Right-click to launch & sail fast across oceans!' },
  minecart: { id: 'minecart', name: 'Minecart', category: 'tool', maxStack: 1, accentColor: '#64748B', description: 'Right-click on Rails to ride at high speed!' },
  wooden_hoe: { id: 'wooden_hoe', name: 'Wooden Hoe', category: 'tool', maxStack: 1, toolKind: 'shovel', toolTier: 1, speedMultiplier: 3.0, accentColor: '#B98A52', description: 'Right-click grass or dirt to till Farmland for crops.' },
  wheat_seeds: { id: 'wheat_seeds', name: 'Wheat Seeds', category: 'material', maxStack: 64, accentColor: '#84CC16', description: 'Right-click Farmland to plant growing Wheat.' },
  raw_fish: { id: 'raw_fish', name: 'Raw Fish', category: 'food', maxStack: 64, modHunger: 2, modHealth: 1, accentColor: '#38BDF8', description: 'Caught with a Fishing Rod. Right-click a Cat to tame it!' },
  cooked_fish: { id: 'cooked_fish', name: 'Cooked Fish', category: 'food', maxStack: 64, modHunger: 6, modHealth: 4, accentColor: '#F59E0B', description: 'Crispy grilled fish (+6 Hunger, +4 HP).' },
  glass_bottle: { id: 'glass_bottle', name: 'Glass Bottle', category: 'material', maxStack: 64, accentColor: '#BAE6FD', description: 'Empty bottle used for brewing potions.' },
  potion_speed: { id: 'potion_speed', name: 'Potion of Speed', category: 'food', maxStack: 4, modGlowing: true, accentColor: '#38BDF8', description: 'Grants Swiftness (+55% speed) for 45s.' },
  potion_healing: { id: 'potion_healing', name: 'Potion of Healing', category: 'food', maxStack: 4, modGlowing: true, accentColor: '#F43F5E', description: 'Instantly restores +10 Hearts & Hunger!' },
  potion_fire_res: { id: 'potion_fire_res', name: 'Fire Resistance', category: 'food', maxStack: 4, modGlowing: true, accentColor: '#FB923C', description: 'Protects from fire & blaze attacks for 60s.' },
  potion_jump: { id: 'potion_jump', name: 'Potion of Leaping', category: 'food', maxStack: 4, modGlowing: true, accentColor: '#4ADE80', description: 'Boosts jump height significantly for 45s.' },
  potion_regen: { id: 'potion_regen', name: 'Regeneration', category: 'food', maxStack: 4, modGlowing: true, accentColor: '#EC4899', description: 'Steadily regenerates health for 30s.' },
  // Builder & Functional Blocks / Items Update
  bounce_pad: { id: 'bounce_pad', name: 'Bounce Pad', category: 'block', maxStack: 64, placeBlock: BlockId.BOUNCE_PAD, accentColor: '#4ADE80', description: 'Step or land on it to launch high into the air with zero fall damage!' },
  speed_path: { id: 'speed_path', name: 'Speed Path', category: 'block', maxStack: 64, placeBlock: BlockId.SPEED_PATH, accentColor: '#22D3EE', description: 'High-speed glowing walkway that boosts movement speed by +65%.' },
  concrete_white: { id: 'concrete_white', name: 'White Concrete', category: 'block', maxStack: 64, placeBlock: BlockId.CONCRETE_WHITE, accentColor: '#E5E7EB', description: 'Clean bright matte architectural concrete.' },
  concrete_red: { id: 'concrete_red', name: 'Red Concrete', category: 'block', maxStack: 64, placeBlock: BlockId.CONCRETE_RED, accentColor: '#DC2626', description: 'Bold crimson modern building concrete.' },
  concrete_blue: { id: 'concrete_blue', name: 'Blue Concrete', category: 'block', maxStack: 64, placeBlock: BlockId.CONCRETE_BLUE, accentColor: '#2563EB', description: 'Deep cobalt architectural concrete.' },
  concrete_yellow: { id: 'concrete_yellow', name: 'Yellow Concrete', category: 'block', maxStack: 64, placeBlock: BlockId.CONCRETE_YELLOW, accentColor: '#EAB308', description: 'Vibrant sun-yellow concrete block.' },
  concrete_green: { id: 'concrete_green', name: 'Green Concrete', category: 'block', maxStack: 64, placeBlock: BlockId.CONCRETE_GREEN, accentColor: '#16A34A', description: 'Crisp emerald architectural concrete.' },
  concrete_black: { id: 'concrete_black', name: 'Black Concrete', category: 'block', maxStack: 64, placeBlock: BlockId.CONCRETE_BLACK, accentColor: '#1F2937', description: 'Sleek charcoal-black modern concrete.' },
  polished_deepslate: { id: 'polished_deepslate', name: 'Polished Deepslate', category: 'block', maxStack: 64, placeBlock: BlockId.POLISHED_DEEPSLATE, accentColor: '#4B5563', description: 'Beveled dark slate masonry tile.' },
  calcite: { id: 'calcite', name: 'Calcite', category: 'block', maxStack: 64, placeBlock: BlockId.CALCITE, accentColor: '#E7E5E0', description: 'Smooth pearly white veined limestone.' },
  tuff: { id: 'tuff', name: 'Tuff', category: 'block', maxStack: 64, placeBlock: BlockId.TUFF, accentColor: '#6C6D66', description: 'Earthy volcanic stone ideal for walls and paths.' },
  copper_grate: { id: 'copper_grate', name: 'Copper Grate', category: 'block', maxStack: 64, placeBlock: BlockId.COPPER_GRATE, accentColor: '#D97757', description: 'Industrial latticework block forged from copper.' },
  neon_lamp_cyan: { id: 'neon_lamp_cyan', name: 'Cyan Neon Lamp', category: 'block', maxStack: 64, placeBlock: BlockId.NEON_LAMP_CYAN, modGlowing: true, accentColor: '#22D3EE', description: 'Radiant cyan studio light block.' },
  neon_lamp_magenta: { id: 'neon_lamp_magenta', name: 'Magenta Neon Lamp', category: 'block', maxStack: 64, placeBlock: BlockId.NEON_LAMP_MAGENTA, modGlowing: true, accentColor: '#E879F9', description: 'Vibrant magenta studio light block.' },
  emerald_apple: { id: 'emerald_apple', name: 'Emerald Apple', category: 'food', maxStack: 16, modHunger: 8, modHealth: 12, modGlowing: true, accentColor: '#10B981', description: 'Restores HP & Hunger and grants Speed + Jump Boost for 25s!' },
  swift_charm: { id: 'swift_charm', name: 'Swiftness Charm', category: 'food', maxStack: 8, modHunger: 4, modHealth: 6, modGlowing: true, accentColor: '#38BDF8', description: 'Grants Speed + Regeneration for 45s when used.' },
  sky_feather: { id: 'sky_feather', name: 'Sky Feather', category: 'food', maxStack: 16, modHunger: 2, modHealth: 4, modGlowing: true, accentColor: '#A78BFA', description: 'Grants Super Leap + launches you upward!' },
};

export const ALL_ITEM_IDS = Object.keys(ITEM_DEFS) as ItemId[];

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
  // Ultimate Update Crafting Recipes
  { id: 'spruce_planks_craft', name: 'Spruce Planks (x4)', output: { itemId: 'spruce_planks', count: 4 }, shapeless: true, requiresTable: false, pattern: ['spruce_log'], hint: '1 Spruce Log' },
  { id: 'dark_oak_planks_craft', name: 'Dark Oak Planks (x4)', output: { itemId: 'dark_oak_planks', count: 4 }, shapeless: true, requiresTable: false, pattern: ['dark_oak_log'], hint: '1 Dark Oak Log' },
  { id: 'smelt_iron_ingot', name: 'Iron Ingot', output: { itemId: 'iron_ingot', count: 1 }, shapeless: true, requiresTable: false, pattern: ['raw_iron', 'coal'], hint: 'Raw Iron + Coal' },
  { id: 'smelt_gold_ingot', name: 'Gold Ingot', output: { itemId: 'gold_ingot', count: 1 }, shapeless: true, requiresTable: false, pattern: ['raw_gold', 'coal'], hint: 'Raw Gold + Coal' },
  { id: 'smelt_copper_ingot', name: 'Copper Ingot', output: { itemId: 'copper_ingot', count: 1 }, shapeless: true, requiresTable: false, pattern: ['raw_copper', 'coal'], hint: 'Raw Copper + Coal' },
  { id: 'iron_block_craft', name: 'Iron Block', output: { itemId: 'iron_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot'], hint: 'Table: 9 Iron Ingots' },
  { id: 'gold_block_craft', name: 'Gold Block', output: { itemId: 'gold_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_ingot','gold_ingot','gold_ingot','gold_ingot','gold_ingot','gold_ingot','gold_ingot','gold_ingot','gold_ingot'], hint: 'Table: 9 Gold Ingots' },
  { id: 'emerald_block_craft', name: 'Emerald Block', output: { itemId: 'emerald_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['emerald','emerald','emerald','emerald','emerald','emerald','emerald','emerald','emerald'], hint: 'Table: 9 Emeralds' },
  { id: 'lapis_block_craft', name: 'Lapis Block', output: { itemId: 'lapis_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['lapis_lazuli','lapis_lazuli','lapis_lazuli','lapis_lazuli','lapis_lazuli','lapis_lazuli','lapis_lazuli','lapis_lazuli','lapis_lazuli'], hint: 'Table: 9 Lapis' },
  { id: 'redstone_block_craft', name: 'Redstone Block', output: { itemId: 'redstone_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['redstone','redstone','redstone','redstone','redstone','redstone','redstone','redstone','redstone'], hint: 'Table: 9 Redstone' },
  { id: 'copper_block_craft', name: 'Copper Block', output: { itemId: 'copper_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['copper_ingot','copper_ingot','copper_ingot','copper_ingot','copper_ingot','copper_ingot','copper_ingot','copper_ingot','copper_ingot'], hint: 'Table: 9 Copper Ingots' },
  { id: 'bread_craft', name: 'Bread', output: { itemId: 'bread', count: 1 }, shapeless: false, requiresTable: true, pattern: ['wheat','wheat','wheat',null,null,null,null,null,null], hint: 'Table: 3 Wheat' },
  { id: 'golden_apple_craft', name: 'Golden Apple', output: { itemId: 'golden_apple', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_ingot','gold_ingot','gold_ingot','gold_ingot','apple','gold_ingot','gold_ingot','gold_ingot','gold_ingot'], hint: 'Table: 8 Gold Ingots + Apple' },
  { id: 'hay_bale_craft', name: 'Hay Bale', output: { itemId: 'hay_bale', count: 1 }, shapeless: false, requiresTable: true, pattern: ['wheat','wheat','wheat','wheat','wheat','wheat','wheat','wheat','wheat'], hint: 'Table: 9 Wheat' },
  { id: 'bookshelf_craft', name: 'Bookshelf', output: { itemId: 'bookshelf', count: 1 }, shapeless: false, requiresTable: true, pattern: ['oak_planks','oak_planks','oak_planks','leather','leather','leather','oak_planks','oak_planks','oak_planks'], hint: 'Table: 6 Planks + 3 Leather' },
  { id: 'barrel_craft', name: 'Barrel', output: { itemId: 'barrel', count: 1 }, shapeless: false, requiresTable: true, pattern: ['oak_planks','oak_planks','oak_planks','oak_planks',null,'oak_planks','oak_planks','oak_planks','oak_planks'], hint: 'Table: 8 Planks ring' },
  { id: 'lantern_craft', name: 'Lantern (x2)', output: { itemId: 'lantern', count: 2 }, shapeless: true, requiresTable: false, pattern: ['torch', 'iron_ingot'], hint: 'Torch + Iron Ingot' },
  { id: 'iron_bars_craft', name: 'Iron Bars (x8)', output: { itemId: 'iron_bars', count: 8 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot',null,null,null], hint: 'Table: 6 Iron Ingots' },
  { id: 'jack_o_lantern_craft', name: 'Jack o\'Lantern', output: { itemId: 'jack_o_lantern', count: 1 }, shapeless: true, requiresTable: false, pattern: ['pumpkin', 'torch'], hint: 'Pumpkin + Torch' },
  { id: 'tnt_craft', name: 'TNT', output: { itemId: 'tnt', count: 1 }, shapeless: false, requiresTable: true, pattern: ['sand','coal','sand','coal','sand','coal','sand','coal','sand'], hint: 'Table: 5 Sand + 4 Coal' },
  { id: 'mossy_cobble_craft', name: 'Mossy Cobble (x2)', output: { itemId: 'mossy_cobblestone', count: 2 }, shapeless: true, requiresTable: false, pattern: ['cobblestone', 'oak_leaves'], hint: 'Cobblestone + Leaves' },
  { id: 'mossy_bricks_craft', name: 'Mossy Stone Bricks (x2)', output: { itemId: 'mossy_stone_bricks', count: 2 }, shapeless: true, requiresTable: false, pattern: ['stone_bricks', 'oak_leaves'], hint: 'Stone Bricks + Leaves' },
  { id: 'wood_sword_craft', name: 'Wooden Sword', output: { itemId: 'wood_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'oak_planks',null,null,'oak_planks',null,null,'stick',null], hint: 'Table: 2 Planks + 1 Stick' },
  { id: 'stone_sword_craft', name: 'Stone Sword', output: { itemId: 'stone_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'cobblestone',null,null,'cobblestone',null,null,'stick',null], hint: 'Table: 2 Cobble + 1 Stick' },
  { id: 'iron_sword_craft', name: 'Iron Sword', output: { itemId: 'iron_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'iron_ingot',null,null,'iron_ingot',null,null,'stick',null], hint: 'Table: 2 Iron + 1 Stick' },
  { id: 'gold_sword_craft', name: 'Golden Sword', output: { itemId: 'gold_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'gold_ingot',null,null,'gold_ingot',null,null,'stick',null], hint: 'Table: 2 Gold + 1 Stick' },
  { id: 'diamond_sword_craft', name: 'Diamond Sword', output: { itemId: 'diamond_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'diamond',null,null,'diamond',null,null,'stick',null], hint: 'Table: 2 Diamonds + 1 Stick' },
  { id: 'iron_pickaxe_craft', name: 'Iron Pickaxe', output: { itemId: 'iron_pickaxe', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot','iron_ingot','iron_ingot',null,'stick',null,null,'stick',null], hint: 'Table: 3 Iron + 2 Sticks' },
  { id: 'iron_axe_craft', name: 'Iron Axe', output: { itemId: 'iron_axe', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot','iron_ingot',null,'iron_ingot','stick',null,null,'stick',null], hint: 'Table: 3 Iron + 2 Sticks' },
  { id: 'iron_shovel_craft', name: 'Iron Shovel', output: { itemId: 'iron_shovel', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'iron_ingot',null,null,'stick',null,null,'stick',null], hint: 'Table: 1 Iron + 2 Sticks' },
  { id: 'gold_pickaxe_craft', name: 'Golden Pickaxe', output: { itemId: 'gold_pickaxe', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_ingot','gold_ingot','gold_ingot',null,'stick',null,null,'stick',null], hint: 'Table: 3 Gold + 2 Sticks' },
  { id: 'gold_axe_craft', name: 'Golden Axe', output: { itemId: 'gold_axe', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_ingot','gold_ingot',null,'gold_ingot','stick',null,null,'stick',null], hint: 'Table: 3 Gold + 2 Sticks' },
  { id: 'diamond_shovel_craft', name: 'Diamond Shovel', output: { itemId: 'diamond_shovel', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'diamond',null,null,'stick',null,null,'stick',null], hint: 'Table: 1 Diamond + 2 Sticks' },
  { id: 'bucket_craft', name: 'Iron Bucket', output: { itemId: 'bucket', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot',null,'iron_ingot',null,'iron_ingot',null,null,null,null], hint: 'Table: 3 Iron Ingots' },
  { id: 'iron_helmet_craft', name: 'Iron Helmet', output: { itemId: 'iron_helmet', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot','iron_ingot','iron_ingot','iron_ingot',null,'iron_ingot',null,null,null], hint: 'Table: 5 Iron Ingots' },
  { id: 'iron_chestplate_craft', name: 'Iron Chestplate', output: { itemId: 'iron_chestplate', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot',null,'iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot','iron_ingot'], hint: 'Table: 8 Iron Ingots' },
  { id: 'iron_leggings_craft', name: 'Iron Leggings', output: { itemId: 'iron_leggings', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot','iron_ingot','iron_ingot','iron_ingot',null,'iron_ingot','iron_ingot',null,'iron_ingot'], hint: 'Table: 7 Iron Ingots' },
  { id: 'iron_boots_craft', name: 'Iron Boots', output: { itemId: 'iron_boots', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot',null,'iron_ingot','iron_ingot',null,'iron_ingot',null,null,null], hint: 'Table: 4 Iron Ingots' },
  { id: 'gold_helmet_craft', name: 'Golden Helmet', output: { itemId: 'gold_helmet', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_ingot','gold_ingot','gold_ingot','gold_ingot',null,'gold_ingot',null,null,null], hint: 'Table: 5 Gold Ingots' },
  { id: 'gold_chestplate_craft', name: 'Golden Chestplate', output: { itemId: 'gold_chestplate', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_ingot',null,'gold_ingot','gold_ingot','gold_ingot','gold_ingot','gold_ingot','gold_ingot','gold_ingot'], hint: 'Table: 8 Gold Ingots' },
  { id: 'gold_leggings_craft', name: 'Golden Leggings', output: { itemId: 'gold_leggings', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_ingot','gold_ingot','gold_ingot','gold_ingot',null,'gold_ingot','gold_ingot',null,'gold_ingot'], hint: 'Table: 7 Gold Ingots' },
  { id: 'gold_boots_craft', name: 'Golden Boots', output: { itemId: 'gold_boots', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_ingot',null,'gold_ingot','gold_ingot',null,'gold_ingot',null,null,null], hint: 'Table: 4 Gold Ingots' },
  // Fire, Flint & Steel & Nether Portal Recipes
  { id: 'flint_from_gravel', name: 'Flint', output: { itemId: 'flint', count: 1 }, shapeless: true, requiresTable: false, pattern: ['gravel'], hint: '1 Gravel' },
  { id: 'flint_and_steel_craft', name: 'Flint and Steel', output: { itemId: 'flint_and_steel', count: 1 }, shapeless: true, requiresTable: false, pattern: ['iron_ingot', 'flint'], hint: 'Iron Ingot + Flint' },
  { id: 'obsidian_craft', name: 'Obsidian (x2)', output: { itemId: 'obsidian', count: 2 }, shapeless: true, requiresTable: false, pattern: ['basalt', 'magma_block'], hint: 'Basalt + Magma Block' },
  { id: 'ruby_sword_craft', name: 'Ruby Sword', output: { itemId: 'ruby_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'ruby',null,null,'ruby',null,null,'stick',null], hint: 'Table: 2 Rubies + 1 Stick' },
  { id: 'ruby_pickaxe_craft', name: 'Ruby Pickaxe', output: { itemId: 'ruby_pickaxe', count: 1 }, shapeless: false, requiresTable: true, pattern: ['ruby','ruby','ruby',null,'stick',null,null,'stick',null], hint: 'Table: 3 Rubies + 2 Sticks' },
  { id: 'sapphire_sword_craft', name: 'Sapphire Blade', output: { itemId: 'sapphire_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'sapphire',null,null,'sapphire',null,null,'stick',null], hint: 'Table: 2 Sapphires + 1 Stick' },
  { id: 'golden_carrot_craft', name: 'Golden Carrot', output: { itemId: 'golden_carrot', count: 1 }, shapeless: true, requiresTable: false, pattern: ['carrot', 'gold_ingot'], hint: 'Carrot + Gold Ingot' },
  { id: 'battleaxe_craft', name: 'Battleaxe', output: { itemId: 'battleaxe', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot','iron_ingot','iron_ingot','iron_ingot','stick','iron_ingot',null,'stick',null], hint: 'Table: 5 Iron + 2 Sticks' },
  { id: 'royal_crown_craft', name: 'Crown of Kings', output: { itemId: 'royal_crown', count: 1 }, shapeless: false, requiresTable: true, pattern: ['ruby','gold_ingot','ruby','gold_ingot','diamond','gold_ingot',null,null,null], hint: 'Table: Rubies, Gold & Diamond' },
  // Anvil, Blocks & Netherite Recipes
  { id: 'anvil_craft', name: 'Anvil', output: { itemId: 'anvil', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_block','iron_block','iron_block',null,'iron_ingot',null,'iron_ingot','iron_ingot','iron_ingot'], hint: 'Table: 3 Iron Blocks + 4 Iron Ingots' },
  { id: 'ruby_block_craft', name: 'Block of Ruby', output: { itemId: 'ruby_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['ruby','ruby','ruby','ruby','ruby','ruby','ruby','ruby','ruby'], hint: 'Table: 9 Rubies' },
  { id: 'sapphire_block_craft', name: 'Block of Sapphire', output: { itemId: 'sapphire_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['sapphire','sapphire','sapphire','sapphire','sapphire','sapphire','sapphire','sapphire','sapphire'], hint: 'Table: 9 Sapphires' },
  { id: 'netherite_ingot_craft', name: 'Netherite Ingot', output: { itemId: 'netherite_ingot', count: 1 }, shapeless: true, requiresTable: true, pattern: ['netherite_scrap','netherite_scrap','netherite_scrap','netherite_scrap','gold_ingot','gold_ingot','gold_ingot','gold_ingot',null], hint: 'Table: 4 Scrap + 4 Gold' },
  { id: 'netherite_block_craft', name: 'Block of Netherite', output: { itemId: 'netherite_block', count: 1 }, shapeless: false, requiresTable: true, pattern: ['netherite_ingot','netherite_ingot','netherite_ingot','netherite_ingot','netherite_ingot','netherite_ingot','netherite_ingot','netherite_ingot','netherite_ingot'], hint: 'Table: 9 Netherite Ingots' },
  { id: 'emerald_bricks_craft', name: 'Emerald Bricks (x4)', output: { itemId: 'emerald_bricks', count: 4 }, shapeless: false, requiresTable: false, pattern: ['emerald_block','emerald_block','emerald_block','emerald_block'], hint: '2x2 Emerald Blocks' },
  { id: 'basalt_bricks_craft', name: 'Basalt Bricks (x4)', output: { itemId: 'basalt_bricks', count: 4 }, shapeless: false, requiresTable: false, pattern: ['basalt','basalt','basalt','basalt'], hint: '2x2 Basalt' },
  { id: 'chiseled_quartz_craft', name: 'Chiseled Quartz (x4)', output: { itemId: 'chiseled_quartz', count: 4 }, shapeless: false, requiresTable: false, pattern: ['quartz_block','quartz_block','quartz_block','quartz_block'], hint: '2x2 Quartz Blocks' },
  { id: 'prismarine_bricks_craft', name: 'Prismarine Bricks (x4)', output: { itemId: 'prismarine_bricks', count: 4 }, shapeless: false, requiresTable: false, pattern: ['prismarine','prismarine','prismarine','prismarine'], hint: '2x2 Prismarine' },
  { id: 'dark_prismarine_craft', name: 'Dark Prismarine (x4)', output: { itemId: 'dark_prismarine', count: 4 }, shapeless: true, requiresTable: false, pattern: ['prismarine','coal'], hint: 'Prismarine + Coal' },
  { id: 'crying_obsidian_craft', name: 'Crying Obsidian', output: { itemId: 'crying_obsidian', count: 1 }, shapeless: true, requiresTable: false, pattern: ['obsidian','amethyst_shard'], hint: 'Obsidian + Amethyst Shard' },
  { id: 'gilded_blackstone_craft', name: 'Gilded Blackstone', output: { itemId: 'gilded_blackstone', count: 1 }, shapeless: true, requiresTable: false, pattern: ['basalt','gold_nugget'], hint: 'Basalt + Gold Nugget' },
  { id: 'gold_ingot_from_nuggets', name: 'Gold Ingot', output: { itemId: 'gold_ingot', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_nugget','gold_nugget','gold_nugget','gold_nugget','gold_nugget','gold_nugget','gold_nugget','gold_nugget','gold_nugget'], hint: 'Table: 9 Gold Nuggets' },
  // New Armor Set Recipes
  { id: 'emerald_helmet_craft', name: 'Emerald Helmet', output: { itemId: 'emerald_helmet', count: 1 }, shapeless: false, requiresTable: true, pattern: ['emerald','emerald','emerald','emerald',null,'emerald',null,null,null], hint: 'Table: 5 Emeralds' },
  { id: 'emerald_chestplate_craft', name: 'Emerald Chestplate', output: { itemId: 'emerald_chestplate', count: 1 }, shapeless: false, requiresTable: true, pattern: ['emerald',null,'emerald','emerald','emerald','emerald','emerald','emerald','emerald'], hint: 'Table: 8 Emeralds' },
  { id: 'emerald_leggings_craft', name: 'Emerald Leggings', output: { itemId: 'emerald_leggings', count: 1 }, shapeless: false, requiresTable: true, pattern: ['emerald','emerald','emerald','emerald',null,'emerald','emerald',null,'emerald'], hint: 'Table: 7 Emeralds' },
  { id: 'emerald_boots_craft', name: 'Emerald Boots', output: { itemId: 'emerald_boots', count: 1 }, shapeless: false, requiresTable: true, pattern: ['emerald',null,'emerald','emerald',null,'emerald',null,null,null], hint: 'Table: 4 Emeralds' },
  { id: 'sapphire_helmet_craft', name: 'Sapphire Helmet', output: { itemId: 'sapphire_helmet', count: 1 }, shapeless: false, requiresTable: true, pattern: ['sapphire','sapphire','sapphire','sapphire',null,'sapphire',null,null,null], hint: 'Table: 5 Sapphires' },
  { id: 'sapphire_chestplate_craft', name: 'Sapphire Chestplate', output: { itemId: 'sapphire_chestplate', count: 1 }, shapeless: false, requiresTable: true, pattern: ['sapphire',null,'sapphire','sapphire','sapphire','sapphire','sapphire','sapphire','sapphire'], hint: 'Table: 8 Sapphires' },
  { id: 'sapphire_leggings_craft', name: 'Sapphire Leggings', output: { itemId: 'sapphire_leggings', count: 1 }, shapeless: false, requiresTable: true, pattern: ['sapphire','sapphire','sapphire','sapphire',null,'sapphire','sapphire',null,'sapphire'], hint: 'Table: 7 Sapphires' },
  { id: 'sapphire_boots_craft', name: 'Sapphire Boots', output: { itemId: 'sapphire_boots', count: 1 }, shapeless: false, requiresTable: true, pattern: ['sapphire',null,'sapphire','sapphire',null,'sapphire',null,null,null], hint: 'Table: 4 Sapphires' },
  { id: 'amethyst_helmet_craft', name: 'Amethyst Helmet', output: { itemId: 'amethyst_helmet', count: 1 }, shapeless: false, requiresTable: true, pattern: ['amethyst_shard','amethyst_shard','amethyst_shard','amethyst_shard',null,'amethyst_shard',null,null,null], hint: 'Table: 5 Amethyst Shards' },
  { id: 'amethyst_chestplate_craft', name: 'Amethyst Chestplate', output: { itemId: 'amethyst_chestplate', count: 1 }, shapeless: false, requiresTable: true, pattern: ['amethyst_shard',null,'amethyst_shard','amethyst_shard','amethyst_shard','amethyst_shard','amethyst_shard','amethyst_shard','amethyst_shard'], hint: 'Table: 8 Amethyst Shards' },
  { id: 'amethyst_leggings_craft', name: 'Amethyst Leggings', output: { itemId: 'amethyst_leggings', count: 1 }, shapeless: false, requiresTable: true, pattern: ['amethyst_shard','amethyst_shard','amethyst_shard','amethyst_shard',null,'amethyst_shard','amethyst_shard',null,'amethyst_shard'], hint: 'Table: 7 Amethyst Shards' },
  { id: 'amethyst_boots_craft', name: 'Amethyst Boots', output: { itemId: 'amethyst_boots', count: 1 }, shapeless: false, requiresTable: true, pattern: ['amethyst_shard',null,'amethyst_shard','amethyst_shard',null,'amethyst_shard',null,null,null], hint: 'Table: 4 Amethyst Shards' },
  { id: 'obsidian_helmet_craft', name: 'Obsidian Helmet', output: { itemId: 'obsidian_helmet', count: 1 }, shapeless: false, requiresTable: true, pattern: ['obsidian','obsidian','obsidian','obsidian',null,'obsidian',null,null,null], hint: 'Table: 5 Obsidian' },
  { id: 'obsidian_chestplate_craft', name: 'Obsidian Chestplate', output: { itemId: 'obsidian_chestplate', count: 1 }, shapeless: false, requiresTable: true, pattern: ['obsidian',null,'obsidian','obsidian','obsidian','obsidian','obsidian','obsidian','obsidian'], hint: 'Table: 8 Obsidian' },
  { id: 'obsidian_leggings_craft', name: 'Obsidian Leggings', output: { itemId: 'obsidian_leggings', count: 1 }, shapeless: false, requiresTable: true, pattern: ['obsidian','obsidian','obsidian','obsidian',null,'obsidian','obsidian',null,'obsidian'], hint: 'Table: 7 Obsidian' },
  { id: 'obsidian_boots_craft', name: 'Obsidian Boots', output: { itemId: 'obsidian_boots', count: 1 }, shapeless: false, requiresTable: true, pattern: ['obsidian',null,'obsidian','obsidian',null,'obsidian',null,null,null], hint: 'Table: 4 Obsidian' },
  { id: 'netherite_helmet_craft', name: 'Netherite Helmet', output: { itemId: 'netherite_helmet', count: 1 }, shapeless: true, requiresTable: true, pattern: ['diamond_helmet','netherite_ingot'], hint: 'Diamond Helmet + Netherite Ingot' },
  { id: 'netherite_chestplate_craft', name: 'Netherite Chestplate', output: { itemId: 'netherite_chestplate', count: 1 }, shapeless: true, requiresTable: true, pattern: ['diamond_chestplate','netherite_ingot'], hint: 'Diamond Chestplate + Netherite Ingot' },
  { id: 'netherite_leggings_craft', name: 'Netherite Leggings', output: { itemId: 'netherite_leggings', count: 1 }, shapeless: true, requiresTable: true, pattern: ['diamond_leggings','netherite_ingot'], hint: 'Diamond Leggings + Netherite Ingot' },
  { id: 'netherite_boots_craft', name: 'Netherite Boots', output: { itemId: 'netherite_boots', count: 1 }, shapeless: true, requiresTable: true, pattern: ['diamond_boots','netherite_ingot'], hint: 'Diamond Boots + Netherite Ingot' },
  { id: 'chainmail_chestplate_craft', name: 'Chainmail Chestplate', output: { itemId: 'chainmail_chestplate', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_bars',null,'iron_bars','iron_bars','iron_bars','iron_bars','iron_bars','iron_bars','iron_bars'], hint: 'Table: 8 Iron Bars' },
  { id: 'chainmail_helmet_craft', name: 'Chainmail Helmet', output: { itemId: 'chainmail_helmet', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_bars','iron_bars','iron_bars','iron_bars',null,'iron_bars',null,null,null], hint: 'Table: 5 Iron Bars' },
  { id: 'chainmail_leggings_craft', name: 'Chainmail Leggings', output: { itemId: 'chainmail_leggings', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_bars','iron_bars','iron_bars','iron_bars',null,'iron_bars','iron_bars',null,'iron_bars'], hint: 'Table: 7 Iron Bars' },
  { id: 'chainmail_boots_craft', name: 'Chainmail Boots', output: { itemId: 'chainmail_boots', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_bars',null,'iron_bars','iron_bars',null,'iron_bars',null,null,null], hint: 'Table: 4 Iron Bars' },
  // Iconic Weapons, Tools, Relics & Gear Recipes
  { id: 'bow_craft', name: 'Longbow', output: { itemId: 'bow', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'stick','string','stick',null,'string',null,'stick','string'], hint: 'Table: 3 Sticks + 3 String' },
  { id: 'crossbow_craft', name: 'Crossbow', output: { itemId: 'crossbow', count: 1 }, shapeless: false, requiresTable: true, pattern: ['stick','iron_ingot','stick','string','stick','string',null,'stick',null], hint: 'Table: 4 Sticks + 2 String + 1 Iron' },
  { id: 'arrow_craft', name: 'Arrow (x4)', output: { itemId: 'arrow', count: 4 }, shapeless: false, requiresTable: true, pattern: [null,'flint',null,null,'stick',null,null,'white_wool',null], hint: 'Table: Flint + Stick + Wool' },
  { id: 'shield_craft', name: 'Iron Shield', output: { itemId: 'shield', count: 1 }, shapeless: false, requiresTable: true, pattern: ['oak_planks','iron_ingot','oak_planks','oak_planks','oak_planks','oak_planks',null,'oak_planks',null], hint: 'Table: 6 Planks + 1 Iron Ingot' },
  { id: 'spyglass_craft', name: 'Spyglass', output: { itemId: 'spyglass', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'amethyst_shard',null,null,'gold_ingot',null,null,'gold_ingot',null], hint: 'Table: Amethyst + 2 Gold' },
  { id: 'fishing_rod_craft', name: 'Fishing Rod', output: { itemId: 'fishing_rod', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,null,'stick',null,'stick','string','stick',null,'string'], hint: 'Table: 3 Sticks + 2 String' },
  { id: 'mace_craft', name: 'Heavy Mace', output: { itemId: 'mace', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'iron_block',null,null,'blaze_rod',null,null,'iron_ingot',null], hint: 'Table: Iron Block + Blaze Rod + Iron' },
  { id: 'spear_craft', name: 'Iron Spear', output: { itemId: 'spear', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,null,'iron_ingot',null,'stick',null,'stick',null,null], hint: 'Table: 2 Sticks + 1 Iron Ingot' },
  { id: 'amethyst_staff_craft', name: 'Amethyst Staff', output: { itemId: 'amethyst_staff', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'amethyst_shard',null,null,'gold_ingot',null,null,'stick',null], hint: 'Table: Amethyst + Gold + Stick' },
  { id: 'compass_craft', name: 'Compass', output: { itemId: 'compass', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'iron_ingot',null,'iron_ingot','gold_ingot','iron_ingot',null,'iron_ingot',null], hint: 'Table: 4 Iron + 1 Gold' },
  { id: 'clock_craft', name: 'Gold Clock', output: { itemId: 'clock', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'gold_ingot',null,'gold_ingot','diamond','gold_ingot',null,'gold_ingot',null], hint: 'Table: 4 Gold + 1 Diamond' },
  { id: 'blaze_powder_craft', name: 'Blaze Powder (x2)', output: { itemId: 'blaze_powder', count: 2 }, shapeless: true, requiresTable: false, pattern: ['blaze_rod'], hint: '1 Blaze Rod' },
  { id: 'fire_charge_craft', name: 'Fire Charge (x3)', output: { itemId: 'fire_charge', count: 3 }, shapeless: true, requiresTable: false, pattern: ['blaze_powder','coal','flint'], hint: 'Blaze Powder + Coal + Flint' },
  { id: 'enchanted_golden_apple_craft', name: 'Enchanted Apple', output: { itemId: 'enchanted_golden_apple', count: 1 }, shapeless: false, requiresTable: true, pattern: ['gold_block','gold_block','gold_block','gold_block','apple','gold_block','gold_block','gold_block','gold_block'], hint: 'Table: 8 Gold Blocks + 1 Apple' },
  { id: 'netherite_sword_craft', name: 'Netherite Sword', output: { itemId: 'netherite_sword', count: 1 }, shapeless: true, requiresTable: true, pattern: ['diamond_sword','netherite_ingot'], hint: 'Diamond Sword + Netherite Ingot' },
  { id: 'netherite_pickaxe_craft', name: 'Netherite Pickaxe', output: { itemId: 'netherite_pickaxe', count: 1 }, shapeless: true, requiresTable: true, pattern: ['diamond_pickaxe','netherite_ingot'], hint: 'Diamond Pickaxe + Netherite Ingot' },
  { id: 'netherite_axe_craft', name: 'Netherite Axe', output: { itemId: 'netherite_axe', count: 1 }, shapeless: true, requiresTable: true, pattern: ['diamond_axe','netherite_ingot'], hint: 'Diamond Axe + Netherite Ingot' },
  { id: 'netherite_shovel_craft', name: 'Netherite Shovel', output: { itemId: 'netherite_shovel', count: 1 }, shapeless: true, requiresTable: true, pattern: ['diamond_shovel','netherite_ingot'], hint: 'Diamond Shovel + Netherite Ingot' },
  { id: 'emerald_sword_craft', name: 'Emerald Sword', output: { itemId: 'emerald_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'emerald',null,null,'emerald',null,null,'stick',null], hint: 'Table: 2 Emeralds + 1 Stick' },
  { id: 'emerald_pickaxe_craft', name: 'Emerald Pickaxe', output: { itemId: 'emerald_pickaxe', count: 1 }, shapeless: false, requiresTable: true, pattern: ['emerald','emerald','emerald',null,'stick',null,null,'stick',null], hint: 'Table: 3 Emeralds + 2 Sticks' },
  { id: 'amethyst_sword_craft', name: 'Amethyst Sword', output: { itemId: 'amethyst_sword', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'amethyst_shard',null,null,'amethyst_shard',null,null,'stick',null], hint: 'Table: 2 Amethyst Shards + 1 Stick' },
  // Interactive Stations, Building Variants & Boss Altar Recipes
  { id: 'furnace_craft', name: 'Furnace', output: { itemId: 'furnace', count: 1 }, shapeless: false, requiresTable: true, pattern: ['cobblestone','cobblestone','cobblestone','cobblestone',null,'cobblestone','cobblestone','cobblestone','cobblestone'], hint: 'Table: 8 Cobblestone ring' },
  { id: 'oak_door_craft', name: 'Oak Door (x3)', output: { itemId: 'oak_door', count: 3 }, shapeless: false, requiresTable: true, pattern: ['oak_planks','oak_planks',null,'oak_planks','oak_planks',null,'oak_planks','oak_planks',null], hint: 'Table: 6 Oak Planks' },
  { id: 'oak_slab_craft', name: 'Oak Slab (x6)', output: { itemId: 'oak_slab', count: 6 }, shapeless: false, requiresTable: true, pattern: ['oak_planks','oak_planks','oak_planks',null,null,null,null,null,null], hint: 'Table: 3 Oak Planks' },
  { id: 'oak_stairs_craft', name: 'Oak Stairs (x4)', output: { itemId: 'oak_stairs', count: 4 }, shapeless: false, requiresTable: true, pattern: ['oak_planks',null,null,'oak_planks','oak_planks',null,'oak_planks','oak_planks','oak_planks'], hint: 'Table: 6 Oak Planks in L' },
  { id: 'oak_fence_craft', name: 'Oak Fence (x3)', output: { itemId: 'oak_fence', count: 3 }, shapeless: false, requiresTable: true, pattern: [null,null,null,'oak_planks','stick','oak_planks','oak_planks','stick','oak_planks'], hint: 'Table: 4 Planks + 2 Sticks' },
  { id: 'oak_trapdoor_craft', name: 'Oak Trapdoor (x2)', output: { itemId: 'oak_trapdoor', count: 2 }, shapeless: false, requiresTable: true, pattern: [null,null,null,'oak_planks','oak_planks','oak_planks','oak_planks','oak_planks','oak_planks'], hint: 'Table: 6 Oak Planks' },
  { id: 'boss_altar_craft', name: 'Boss Altar', output: { itemId: 'boss_altar', count: 1 }, shapeless: false, requiresTable: true, pattern: ['obsidian','netherite_ingot','obsidian','diamond','amethyst_block','diamond','obsidian','gold_block','obsidian'], hint: 'Table: Obsidian, Diamond, Amethyst & Netherite' },
  // Brewing, Rails, Redstone, Vehicles & Farming Recipes
  { id: 'brewing_stand_craft', name: 'Brewing Stand', output: { itemId: 'brewing_stand', count: 1 }, shapeless: false, requiresTable: true, pattern: [null,'blaze_rod',null,'cobblestone','cobblestone','cobblestone',null,null,null], hint: 'Table: Blaze Rod + 3 Cobblestone' },
  { id: 'rail_craft', name: 'Iron Rail (x8)', output: { itemId: 'rail', count: 8 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot',null,'iron_ingot','iron_ingot','stick','iron_ingot','iron_ingot',null,'iron_ingot'], hint: 'Table: 6 Iron + 1 Stick' },
  { id: 'lever_craft', name: 'Redstone Lever', output: { itemId: 'lever', count: 1 }, shapeless: true, requiresTable: false, pattern: ['stick', 'cobblestone'], hint: 'Stick + Cobblestone' },
  { id: 'redstone_lamp_craft', name: 'Redstone Lamp', output: { itemId: 'redstone_lamp', count: 1 }, shapeless: true, requiresTable: false, pattern: ['glowstone', 'redstone'], hint: 'Glowstone + Redstone' },
  { id: 'piston_craft', name: 'Piston', output: { itemId: 'piston', count: 1 }, shapeless: false, requiresTable: true, pattern: ['oak_planks','oak_planks','oak_planks','cobblestone','iron_ingot','cobblestone','cobblestone','redstone','cobblestone'], hint: 'Table: Planks, Cobble, Iron & Redstone' },
  { id: 'boat_craft', name: 'Oak Boat', output: { itemId: 'boat', count: 1 }, shapeless: false, requiresTable: true, pattern: ['oak_planks',null,'oak_planks','oak_planks','oak_planks','oak_planks',null,null,null], hint: 'Table: 5 Oak Planks' },
  { id: 'minecart_craft', name: 'Minecart', output: { itemId: 'minecart', count: 1 }, shapeless: false, requiresTable: true, pattern: ['iron_ingot',null,'iron_ingot','iron_ingot','iron_ingot','iron_ingot',null,null,null], hint: 'Table: 5 Iron Ingots' },
  { id: 'wooden_hoe_craft', name: 'Wooden Hoe', output: { itemId: 'wooden_hoe', count: 1 }, shapeless: false, requiresTable: true, pattern: ['oak_planks','oak_planks',null,null,'stick',null,null,'stick',null], hint: 'Table: 2 Planks + 2 Sticks' },
  { id: 'glass_bottle_craft', name: 'Glass Bottle (x3)', output: { itemId: 'glass_bottle', count: 3 }, shapeless: false, requiresTable: true, pattern: ['glass',null,'glass',null,'glass',null,null,null,null], hint: 'Table: 3 Glass' },
  { id: 'wheat_seeds_craft', name: 'Wheat Seeds (x2)', output: { itemId: 'wheat_seeds', count: 2 }, shapeless: true, requiresTable: false, pattern: ['wheat'], hint: '1 Wheat' },
  { id: 'bounce_pad_craft', name: 'Bounce Pad (x2)', output: { itemId: 'bounce_pad', count: 2 }, shapeless: true, requiresTable: false, pattern: ['emerald', 'oak_planks'], hint: 'Emerald + Oak Planks' },
  { id: 'speed_path_craft', name: 'Speed Path (x4)', output: { itemId: 'speed_path', count: 4 }, shapeless: true, requiresTable: false, pattern: ['smooth_stone', 'redstone'], hint: 'Smooth Stone + Redstone' },
  { id: 'polished_deepslate_craft', name: 'Polished Deepslate (x4)', output: { itemId: 'polished_deepslate', count: 4 }, shapeless: false, requiresTable: false, pattern: ['deepslate', 'deepslate', 'deepslate', 'deepslate'], hint: '2x2 Deepslate' },
  { id: 'copper_grate_craft', name: 'Copper Grate (x4)', output: { itemId: 'copper_grate', count: 4 }, shapeless: false, requiresTable: false, pattern: ['copper_block', 'copper_block', 'copper_block', 'copper_block'], hint: '2x2 Copper Blocks' },
  { id: 'neon_lamp_cyan_craft', name: 'Cyan Neon Lamp (x2)', output: { itemId: 'neon_lamp_cyan', count: 2 }, shapeless: true, requiresTable: false, pattern: ['glowstone', 'diamond'], hint: 'Glowstone + Diamond' },
  { id: 'neon_lamp_magenta_craft', name: 'Magenta Neon Lamp (x2)', output: { itemId: 'neon_lamp_magenta', count: 2 }, shapeless: true, requiresTable: false, pattern: ['glowstone', 'amethyst_shard'], hint: 'Glowstone + Amethyst' },
  { id: 'emerald_apple_craft', name: 'Emerald Apple', output: { itemId: 'emerald_apple', count: 1 }, shapeless: true, requiresTable: false, pattern: ['apple', 'emerald'], hint: 'Apple + Emerald' },
];

export const SHELTER_BLOCK_IDS = new Set<BlockId>([
  BlockId.OAK_PLANKS,
  BlockId.OAK_LOG,
  BlockId.BIRCH_LOG,
  BlockId.CHERRY_LOG,
  BlockId.SPRUCE_LOG,
  BlockId.SPRUCE_PLANKS,
  BlockId.DARK_OAK_LOG,
  BlockId.DARK_OAK_PLANKS,
  BlockId.COBBLESTONE,
  BlockId.MOSSY_COBBLESTONE,
  BlockId.STONE,
  BlockId.SMOOTH_STONE,
  BlockId.GLASS,
  BlockId.CRAFTING_TABLE,
  BlockId.TORCH,
  BlockId.LANTERN,
  BlockId.IRON_BARS,
  BlockId.WHITE_WOOL,
  BlockId.BED,
  BlockId.BED_HEAD,
  BlockId.CHEST,
  BlockId.BARREL,
  BlockId.BOOKSHELF,
  BlockId.HAY_BALE,
  BlockId.DIAMOND_BLOCK,
  BlockId.GOLD_BLOCK,
  BlockId.IRON_BLOCK,
  BlockId.EMERALD_BLOCK,
  BlockId.LAPIS_BLOCK,
  BlockId.REDSTONE_BLOCK,
  BlockId.COPPER_BLOCK,
  BlockId.QUARTZ_BLOCK,
  BlockId.AMETHYST_BLOCK,
  BlockId.RED_MUSHROOM_BLOCK,
  BlockId.BROWN_MUSHROOM_BLOCK,
  BlockId.MUSHROOM_STEM,
  BlockId.STONE_BRICKS,
  BlockId.MOSSY_STONE_BRICKS,
  BlockId.CRACKED_STONE_BRICKS,
  BlockId.NETHER_BRICKS,
  BlockId.BRICKS,
  BlockId.SANDSTONE,
  BlockId.CHISELED_SANDSTONE,
  BlockId.CHERRY_PLANKS,
  BlockId.BIRCH_PLANKS,
  BlockId.GLOWSTONE,
  BlockId.TERRACOTTA,
  BlockId.SNOW,
  BlockId.BLUE_LEAVES,
  BlockId.MEADOW_GRASS,
  BlockId.ANVIL,
  BlockId.RUBY_BLOCK,
  BlockId.SAPPHIRE_BLOCK,
  BlockId.NETHERITE_BLOCK,
  BlockId.EMERALD_BRICKS,
  BlockId.GILDED_BLACKSTONE,
  BlockId.CRYING_OBSIDIAN,
  BlockId.BASALT_BRICKS,
  BlockId.CHISELED_QUARTZ,
  BlockId.PRISMARINE_BRICKS,
  BlockId.DARK_PRISMARINE,
  BlockId.FURNACE,
  BlockId.OAK_DOOR,
  BlockId.OAK_SLAB,
  BlockId.OAK_STAIRS,
  BlockId.OAK_FENCE,
  BlockId.OAK_TRAPDOOR,
  BlockId.BOSS_ALTAR,
  BlockId.BREWING_STAND,
  BlockId.REDSTONE_LAMP,
  BlockId.REDSTONE_LAMP_ON,
  BlockId.PISTON,
  BlockId.BOUNCE_PAD,
  BlockId.SPEED_PATH,
  BlockId.CONCRETE_WHITE,
  BlockId.CONCRETE_RED,
  BlockId.CONCRETE_BLUE,
  BlockId.CONCRETE_YELLOW,
  BlockId.CONCRETE_GREEN,
  BlockId.CONCRETE_BLACK,
  BlockId.POLISHED_DEEPSLATE,
  BlockId.CALCITE,
  BlockId.TUFF,
  BlockId.COPPER_GRATE,
  BlockId.NEON_LAMP_CYAN,
  BlockId.NEON_LAMP_MAGENTA,
]);
