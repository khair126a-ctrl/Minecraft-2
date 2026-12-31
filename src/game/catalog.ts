import { ItemId } from './types';

export type CatalogCategory =
  | 'All'
  | 'Building'
  | 'Wood'
  | 'Stone'
  | 'Metals'
  | 'Tools'
  | 'Combat'
  | 'Armor'
  | 'Trims'
  | 'Magic'
  | 'Potions'
  | 'Food'
  | 'Nature'
  | 'Redstone';

export const CATALOG_CATEGORIES: readonly CatalogCategory[] = [
  'All',
  'Building',
  'Wood',
  'Stone',
  'Metals',
  'Tools',
  'Combat',
  'Armor',
  'Trims',
  'Magic',
  'Potions',
  'Food',
  'Nature',
  'Redstone',
];

export interface CatalogEntry {
  id: string;
  name: string;
  category: Exclude<CatalogCategory, 'All'>;
  kind: 'block' | 'item' | 'tool' | 'sword' | 'armor' | 'food' | 'potion';
  color: string;
  accent: string;
  proxyItemId: ItemId;
  maxStack: number;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

const DYES: ReadonlyArray<[string, string]> = [
  ['White', '#F4F6F6'],
  ['Light Gray', '#9DA3A4'],
  ['Gray', '#4A5156'],
  ['Black', '#23252A'],
  ['Brown', '#835432'],
  ['Red', '#B82E26'],
  ['Orange', '#F27D1B'],
  ['Yellow', '#F5D234'],
  ['Lime', '#76C122'],
  ['Green', '#4F7726'],
  ['Cyan', '#169C9C'],
  ['Light Blue', '#3AB3DA'],
  ['Blue', '#3B48AC'],
  ['Purple', '#8733B6'],
  ['Magenta', '#C54EBA'],
  ['Pink', '#F088AA'],
];

const COLOR_BLOCKS: ReadonlyArray<[string, CatalogEntry['kind'], ItemId]> = [
  ['Concrete', 'block', 'stone'],
  ['Concrete Powder', 'block', 'sand'],
  ['Terracotta', 'block', 'terracotta'],
  ['Glazed Terracotta', 'block', 'terracotta'],
  ['Wool', 'block', 'white_wool'],
  ['Carpet', 'block', 'white_wool'],
  ['Stained Glass', 'block', 'glass'],
  ['Glass Pane', 'block', 'glass'],
  ['Bed', 'block', 'bed'],
  ['Banner', 'block', 'white_wool'],
  ['Shulker Box', 'block', 'chest'],
  ['Candle', 'item', 'torch'],
  ['Dye', 'item', 'blue_flower'],
  ['Brick Block', 'block', 'bricks'],
  ['Mosaic Tile', 'block', 'stone_bricks'],
  ['Slab', 'block', 'stone'],
  ['Stairs', 'block', 'stone'],
  ['Wall', 'block', 'cobblestone'],
  ['Fence', 'block', 'oak_planks'],
  ['Fence Gate', 'block', 'oak_planks'],
  ['Trapdoor', 'block', 'oak_planks'],
  ['Door', 'block', 'oak_planks'],
  ['Button', 'item', 'stone'],
  ['Pressure Plate', 'block', 'stone'],
  ['Glow Lamp', 'block', 'glowstone'],
  ['Sea Tile', 'block', 'prismarine'],
  ['Hardened Glass', 'block', 'glass'],
  ['Cushion Block', 'block', 'white_wool'],
];

const WOODS: ReadonlyArray<[string, string, ItemId]> = [
  ['Oak', '#9E7B48', 'oak_planks'],
  ['Spruce', '#6B4C2B', 'spruce_planks'],
  ['Birch', '#CEBF92', 'birch_planks'],
  ['Jungle', '#A17150', 'oak_planks'],
  ['Acacia', '#B85F31', 'terracotta'],
  ['Dark Oak', '#422B18', 'dark_oak_planks'],
  ['Mangrove', '#74372B', 'dark_oak_planks'],
  ['Cherry', '#E5B0B6', 'cherry_planks'],
  ['Bamboo', '#D2BA4E', 'bamboo'],
  ['Crimson', '#6E3249', 'red_terracotta'],
  ['Warped', '#2B706B', 'prismarine'],
  ['Pale Oak', '#D4CEC3', 'birch_planks'],
  ['Redwood', '#8F3E28', 'red_terracotta'],
  ['Sakura', '#F2B8C6', 'cherry_planks'],
];

const WOOD_PARTS: ReadonlyArray<[string, CatalogEntry['kind']]> = [
  ['Planks', 'block'],
  ['Log', 'block'],
  ['Stripped Log', 'block'],
  ['Wood', 'block'],
  ['Stripped Wood', 'block'],
  ['Stairs', 'block'],
  ['Slab', 'block'],
  ['Fence', 'block'],
  ['Fence Gate', 'block'],
  ['Door', 'block'],
  ['Trapdoor', 'block'],
  ['Pressure Plate', 'block'],
  ['Button', 'item'],
  ['Sign', 'item'],
  ['Hanging Sign', 'item'],
  ['Boat', 'item'],
  ['Chest Boat', 'item'],
  ['Leaves', 'block'],
  ['Sapling', 'item'],
  ['Bookshelf', 'block'],
  ['Barrel', 'block'],
  ['Pillar', 'block'],
  ['Support Beam', 'block'],
  ['Cabinet', 'block'],
  ['Bench', 'block'],
  ['Lattice', 'block'],
];

const STONES: ReadonlyArray<[string, string, ItemId]> = [
  ['Stone', '#7F8488', 'stone'],
  ['Cobblestone', '#6E7275', 'cobblestone'],
  ['Mossy Cobble', '#5F7356', 'mossy_cobblestone'],
  ['Smooth Stone', '#9EA3A7', 'smooth_stone'],
  ['Granite', '#9A6C5B', 'granite'],
  ['Polished Granite', '#A87966', 'granite'],
  ['Diorite', '#CDCECC', 'diorite'],
  ['Polished Diorite', '#E0E1DF', 'diorite'],
  ['Andesite', '#868A8B', 'andesite'],
  ['Polished Andesite', '#979B9C', 'andesite'],
  ['Deepslate', '#4A4C52', 'deepslate'],
  ['Cobbled Deepslate', '#42444A', 'deepslate'],
  ['Polished Deepslate', '#52555D', 'deepslate'],
  ['Deepslate Brick', '#494C54', 'deepslate'],
  ['Deepslate Tile', '#393C43', 'deepslate'],
  ['Tuff', '#6D7166', 'andesite'],
  ['Polished Tuff', '#7B7F73', 'andesite'],
  ['Tuff Brick', '#65695F', 'stone_bricks'],
  ['Calcite', '#E2E0D8', 'quartz_block'],
  ['Blackstone', '#2E2A31', 'basalt'],
  ['Polished Blackstone', '#3A353D', 'basalt'],
  ['Basalt', '#4C4D52', 'basalt'],
  ['Smooth Basalt', '#56575D', 'basalt'],
  ['Sandstone', '#D9C899', 'sandstone'],
];

const STONE_PARTS: readonly string[] = [
  'Block',
  'Bricks',
  'Chiseled',
  'Cracked',
  'Mossy',
  'Carved',
  'Tiles',
  'Pillar',
  'Stairs',
  'Slab',
  'Wall',
  'Pedestal',
  'Column',
  'Arch',
  'Trim',
  'Mosaic',
  'Rubble',
  'Cap',
];

const METALS_AND_GEMS: ReadonlyArray<[string, string, ItemId]> = [
  ['Copper', '#C56F4B', 'copper_block'],
  ['Exposed Copper', '#A37A5E', 'copper_block'],
  ['Weathered Copper', '#689A82', 'copper_block'],
  ['Oxidized Copper', '#4EA58C', 'prismarine'],
  ['Waxed Copper', '#CE7852', 'copper_block'],
  ['Iron', '#CBD2D9', 'iron_block'],
  ['Gold', '#EFC231', 'gold_block'],
  ['Diamond', '#35D8CE', 'diamond_block'],
  ['Emerald', '#2BD16B', 'emerald_block'],
  ['Netherite', '#4C4448', 'obsidian'],
  ['Redstone', '#C72924', 'redstone_block'],
  ['Lapis', '#2852A8', 'lapis_block'],
  ['Quartz', '#EDEAE2', 'quartz_block'],
  ['Amethyst', '#9866D0', 'amethyst_block'],
  ['Obsidian', '#26183A', 'obsidian'],
  ['Prismarine', '#4C9A96', 'prismarine'],
  ['Dark Prismarine', '#2E5B53', 'prismarine'],
  ['Purpur', '#A97CA9', 'amethyst_block'],
  ['End Stone', '#DEDEAA', 'sandstone'],
  ['Nether Brick', '#45242B', 'nether_bricks'],
];

const METAL_PARTS: ReadonlyArray<[string, CatalogEntry['kind']]> = [
  ['Block', 'block'],
  ['Bricks', 'block'],
  ['Tiles', 'block'],
  ['Chiseled', 'block'],
  ['Cut', 'block'],
  ['Grate', 'block'],
  ['Bulb', 'block'],
  ['Door', 'block'],
  ['Trapdoor', 'block'],
  ['Bars', 'block'],
  ['Lantern', 'block'],
  ['Chain', 'block'],
  ['Stairs', 'block'],
  ['Slab', 'block'],
  ['Pillar', 'block'],
  ['Rod', 'item'],
];

const GEAR_MATERIALS: ReadonlyArray<[string, string, ItemId, ItemId]> = [
  ['Wood', '#9A7243', 'wood_sword', 'iron_chestplate'],
  ['Stone', '#8A8F94', 'stone_sword', 'iron_chestplate'],
  ['Copper', '#C8724B', 'iron_sword', 'iron_chestplate'],
  ['Iron', '#D1D7DD', 'iron_sword', 'iron_chestplate'],
  ['Gold', '#F2C93B', 'gold_sword', 'gold_chestplate'],
  ['Diamond', '#38E0D6', 'diamond_sword', 'diamond_chestplate'],
  ['Netherite', '#52494D', 'diamond_sword', 'diamond_chestplate'],
  ['Emerald', '#2AD66D', 'diamond_sword', 'diamond_chestplate'],
  ['Amethyst', '#A472DC', 'diamond_sword', 'diamond_chestplate'],
  ['Quartz', '#EFECE4', 'iron_sword', 'iron_chestplate'],
  ['Obsidian', '#3C2258', 'diamond_sword', 'diamond_chestplate'],
  ['Prismarine', '#47A8A0', 'diamond_sword', 'diamond_chestplate'],
  ['Bone', '#E5DEC5', 'stone_sword', 'iron_chestplate'],
  ['Flint', '#56595F', 'stone_sword', 'iron_chestplate'],
  ['Steel', '#9BA5B0', 'iron_sword', 'iron_chestplate'],
  ['Bronze', '#B57B42', 'iron_sword', 'gold_chestplate'],
  ['Silver', '#E2E8F0', 'iron_sword', 'iron_chestplate'],
  ['Cobalt', '#2F6CD6', 'diamond_sword', 'diamond_chestplate'],
  ['Ruby', '#D92E42', 'diamond_sword', 'diamond_chestplate'],
  ['Sapphire', '#2458D4', 'diamond_sword', 'diamond_chestplate'],
  ['Topaz', '#EFA624', 'gold_sword', 'gold_chestplate'],
  ['Jade', '#26A672', 'diamond_sword', 'diamond_chestplate'],
  ['Mythril', '#69C6FF', 'diamond_sword', 'diamond_chestplate'],
  ['Void', '#241536', 'diamond_sword', 'diamond_chestplate'],
];

const GEAR_KINDS: ReadonlyArray<[string, CatalogEntry['kind'], CatalogEntry['category']]> = [
  ['Sword', 'sword', 'Combat'],
  ['Pickaxe', 'tool', 'Tools'],
  ['Axe', 'tool', 'Tools'],
  ['Shovel', 'tool', 'Tools'],
  ['Hoe', 'tool', 'Tools'],
  ['Spear', 'sword', 'Combat'],
  ['Dagger', 'sword', 'Combat'],
  ['Hammer', 'tool', 'Combat'],
  ['Scythe', 'tool', 'Combat'],
  ['Battleaxe', 'sword', 'Combat'],
  ['Bow', 'tool', 'Combat'],
  ['Crossbow', 'tool', 'Combat'],
  ['Shield', 'armor', 'Armor'],
  ['Helmet', 'armor', 'Armor'],
  ['Chestplate', 'armor', 'Armor'],
  ['Leggings', 'armor', 'Armor'],
  ['Boots', 'armor', 'Armor'],
  ['Horse Armor', 'armor', 'Armor'],
];

const TRIM_PATTERNS: readonly string[] = [
  'Sentry', 'Dune', 'Coast', 'Wild', 'Ward', 'Eye', 'Vex', 'Tide', 'Snout', 'Rib',
  'Spire', 'Wayfinder', 'Shaper', 'Silence', 'Raiser', 'Host', 'Flow', 'Bolt', 'Royal', 'Warden',
];

const TRIM_MATS: ReadonlyArray<[string, string]> = [
  ['Quartz', '#EDEAE2'], ['Iron', '#C8CFD6'], ['Netherite', '#4B4347'], ['Redstone', '#C92824'],
  ['Copper', '#C56F4B'], ['Gold', '#F0C538'], ['Emerald', '#2BD16B'], ['Diamond', '#35D8CE'],
  ['Lapis', '#2852A8'], ['Amethyst', '#9866D0'], ['Resin', '#E47824'], ['Prismarine', '#4C9A96'],
  ['Silver', '#E2E8F0'], ['Ruby', '#D92E42'], ['Obsidian', '#3C2258'], ['Bone', '#E5DEC5'],
];

const ENCHANTS: readonly string[] = [
  'Protection', 'Fire Protection', 'Feather Falling', 'Blast Protection', 'Projectile Protection',
  'Respiration', 'Aqua Affinity', 'Thorns', 'Depth Strider', 'Frost Walker', 'Sharpness', 'Smite',
  'Bane of Arthropods', 'Knockback', 'Fire Aspect', 'Looting', 'Sweeping Edge', 'Efficiency',
  'Silk Touch', 'Unbreaking', 'Fortune', 'Power', 'Punch', 'Infinity',
];

const POTIONS: ReadonlyArray<[string, string]> = [
  ['Swiftness', '#56B8D6'], ['Slowness', '#5C6D81'], ['Haste', '#E8CE44'], ['Strength', '#962828'],
  ['Healing', '#F22A2A'], ['Harming', '#4C1018'], ['Leaping', '#34D454'], ['Regeneration', '#D65EB8'],
  ['Resistance', '#8E99A2'], ['Fire Resistance', '#E88F28'], ['Water Breathing', '#2E62AD'],
  ['Invisibility', '#9AA2AC'], ['Night Vision', '#2836A8'], ['Weakness', '#545454'], ['Poison', '#4D8E31'],
  ['Wither', '#2A2226'], ['Absorption', '#E6B838'], ['Luck', '#30983A'], ['Slow Falling', '#E8E4D8'],
  ['Turtle Master', '#7C5C8E'], ['Saturation', '#D44828'], ['Glow', '#8FC8C8'], ['Levitation', '#C8C8E8'],
  ['Oozing', '#68C458'], ['Weaving', '#786868'], ['Wind Charged', '#B8E0F8'], ['Infested', '#6E7478'],
  ['Frost Armor', '#66D0F2'], ['Solar Flame', '#F89820'], ['Shadow Step', '#382854'], ['Titan Guard', '#8094B8'],
  ['Mana Surge', '#7262F2'],
];

const POTION_FORMS: readonly string[] = [
  'Potion', 'Splash Potion', 'Lingering Potion', 'Tipped Arrow', 'Elixir', 'Flask',
];

const NATURE_BASES: ReadonlyArray<[string, string, ItemId]> = [
  ['Tube Coral', '#3158CF', 'coral_block'], ['Brain Coral', '#CF5D9E', 'coral_block'],
  ['Bubble Coral', '#A622A6', 'coral_block'], ['Fire Coral', '#C82A2A', 'coral_block'],
  ['Horn Coral', '#D6C436', 'coral_block'], ['Kelp', '#3B6F2E', 'moss_block'],
  ['Seagrass', '#4D8E38', 'moss_block'], ['Azalea', '#5B8F36', 'moss_block'],
  ['Flowering Azalea', '#C86BA8', 'cherry_leaves'], ['Moss', '#4E7A2C', 'moss_block'],
  ['Fern', '#3B6E2A', 'moss_block'], ['Bamboo Shoot', '#6E9A32', 'bamboo'],
  ['Rose', '#C42838', 'red_poppy'], ['Tulip', '#E67A44', 'yellow_flower'],
  ['Orchid', '#38A8DC', 'blue_flower'], ['Allium', '#AA6ED6', 'blue_flower'],
  ['Cornflower', '#4668D6', 'blue_flower'], ['Lily', '#EEF2EA', 'white_daisy'],
  ['Sunflower', '#E8BC24', 'yellow_flower'], ['Lotus', '#F088AA', 'lily_pad'],
  ['Glow Lichen', '#6DA898', 'glowstone'], ['Dripleaf', '#58823A', 'moss_block'],
  ['Spore Blossom', '#D4669A', 'cherry_leaves'], ['Crimson Fungus', '#A82632', 'red_mushroom_block'],
  ['Warped Fungus', '#28988E', 'blue_leaves'], ['Vine', '#366828', 'moss_block'],
  ['Cactus Flower', '#4D8632', 'cactus'], ['Ice Crystal', '#8FD8FA', 'ice'],
  ['Amber Sap', '#DF8E28', 'terracotta'], ['Moon Petal', '#B2C8FA', 'white_daisy'],
];

const NATURE_FORMS: readonly string[] = [
  'Block', 'Fan', 'Cluster', 'Bundle', 'Sprout', 'Petal', 'Seed', 'Crown', 'Mat', 'Pot', 'Wreath', 'Bouquet',
];

const FOOD_BASES: ReadonlyArray<[string, string, ItemId]> = [
  ['Apple', '#D92E2E', 'apple'], ['Pear', '#8EC842', 'apple'], ['Peach', '#F29A68', 'apple'],
  ['Mango', '#F2B228', 'apple'], ['Berry', '#9832A8', 'apple'], ['Cherry', '#C82238', 'apple'],
  ['Plum', '#6E327C', 'apple'], ['Lemon', '#E8D836', 'apple'], ['Orange', '#EE7C1C', 'apple'],
  ['Grape', '#76389E', 'apple'], ['Melon Slice', '#DF4646', 'melon'], ['Pumpkin Slice', '#DE7C20', 'pumpkin'],
  ['Carrot', '#EB8120', 'carrot'], ['Potato', '#C9A46B', 'bread'], ['Beetroot', '#9A2E42', 'apple'],
  ['Wheat Loaf', '#D8A64A', 'bread'], ['Corn', '#E8C838', 'bread'], ['Rice Bowl', '#EEECE2', 'bread'],
  ['Beef', '#B85438', 'cooked_beef'], ['Porkchop', '#E2988E', 'cooked_beef'], ['Chicken', '#E2B48E', 'cooked_beef'],
  ['Mutton', '#BA5A4C', 'cooked_beef'], ['Rabbit', '#D6B094', 'cooked_beef'], ['Salmon', '#DA6E5C', 'cooked_beef'],
  ['Cod', '#CFC5A4', 'cooked_beef'], ['Tuna', '#C05858', 'cooked_beef'], ['Shrimp', '#F0907A', 'cooked_beef'],
  ['Lobster', '#CE3A28', 'cooked_beef'], ['Crab', '#D64E32', 'cooked_beef'], ['Mushroom', '#B87654', 'bread'],
  ['Truffle', '#5E4432', 'bread'], ['Honeycomb', '#E8A822', 'gold_block'], ['Cheese', '#F2CE46', 'bread'],
  ['Chocolate', '#5C3820', 'bread'], ['Cocoa', '#7A482A', 'bread'], ['Vanilla', '#ECE0BE', 'bread'],
  ['Sugar Cake', '#F4ECE2', 'bread'], ['Cinnamon', '#9E582C', 'bread'], ['Mint', '#54C47C', 'moss_block'],
  ['Garlic', '#E6DFCE', 'bread'],
];

const FOOD_PREPS: readonly string[] = [
  'Raw', 'Cooked', 'Baked', 'Golden', 'Enchanted', 'Spiced', 'Candied', 'Dried', 'Stew', 'Pie',
];

const MAGIC_BASES: ReadonlyArray<[string, string]> = [
  ['Ender', '#246A62'], ['Blaze', '#F28E1C'], ['Ghast', '#EAEAE8'], ['Wither', '#2B2428'],
  ['Dragon', '#A832CC'], ['Warden', '#166B7A'], ['Shulker', '#9A6CB0'], ['Guardian', '#469A94'],
  ['Phantom', '#4C5E8C'], ['Breeze', '#92C8E8'], ['Slime', '#68C44C'], ['Magma', '#D64E18'],
  ['Prismarine', '#56B8B0'], ['Amethyst', '#9E6CE0'], ['Nether Star', '#FFF2A8'], ['Soul', '#4EC8D8'],
  ['Echo', '#1C4E5C'], ['Sculk', '#10343E'], ['Frost', '#7CD6F8'], ['Storm', '#6878D8'],
  ['Solar', '#F8C030'], ['Lunar', '#C8D8FA'], ['Void', '#2A1842'], ['Astral', '#8868F2'],
  ['Arcane', '#6E48D6'], ['Rune', '#48A8E8'], ['Phoenix', '#E85224'], ['Titan', '#8090A4'],
  ['Shadow', '#262432'], ['Light', '#FFF6D6'], ['Nature', '#4EA844'], ['Earth', '#8A6238'],
  ['Flame', '#EE661C'], ['Tide', '#2E78C8'], ['Gale', '#B2E4E4'], ['Chrono', '#D8B248'],
  ['Dream', '#DF88D8'], ['Nightmare', '#4E1828'], ['Spirit', '#A6F2E8'], ['Blood', '#A81C24'],
  ['Crystal', '#9EE4FA'], ['Obsidian', '#3C2258'], ['Coral', '#E86C88'], ['Amber', '#DE8E24'],
  ['Jade', '#26A672'], ['Opal', '#DCEAF4'], ['Pearl', '#E6E2EE'], ['Myth', '#C6A0F2'],
  ['Fable', '#F2B868'], ['Aether', '#94DCFF'],
];

const MAGIC_FORMS: readonly string[] = [
  'Essence', 'Core', 'Shard', 'Dust', 'Crystal', 'Trophy', 'Scroll', 'Relic',
];

const REDSTONE_BASES: ReadonlyArray<[string, string]> = [
  ['Redstone', '#C72924'], ['Copper', '#C56F4B'], ['Observer', '#646A70'], ['Piston', '#9A8862'],
  ['Sticky Piston', '#6E9A4E'], ['Hopper', '#52565E'], ['Dropper', '#787C80'], ['Dispenser', '#6E7276'],
  ['Crafter', '#8A7058'], ['Repeater', '#A8A8A8'], ['Comparator', '#9E948C'], ['Target', '#E2C8B8'],
  ['Sculk Sensor', '#1A525E'], ['Daylight', '#C6B490'], ['Note', '#7A4E36'], ['Jukebox', '#6C4228'],
  ['Rail', '#909498'], ['Powered Rail', '#D6B038'], ['Detector Rail', '#B84238'], ['Activator Rail', '#A83830'],
  ['Minecart', '#787C82'], ['Bell', '#ECC238'], ['Lectern', '#9A7846'], ['Beacon', '#68E0DC'],
  ['Conduit', '#54B4C2'], ['Magnet', '#B83434'], ['Solar', '#2852A8'], ['Clock', '#E8BE30'],
  ['Compass', '#A6AEB4'], ['Signal', '#D85838'],
];

const REDSTONE_FORMS: readonly string[] = [
  'Switch', 'Relay', 'Sensor', 'Emitter', 'Coil', 'Conduit', 'Panel', 'Vent', 'Casing', 'Gear',
];

const ORES: ReadonlyArray<[string, string, ItemId]> = [
  ['Coal', '#34363A', 'coal_ore'], ['Iron', '#C6A68E', 'iron_ore'], ['Copper', '#C56F4B', 'copper_ore'],
  ['Gold', '#EFC231', 'gold_ore'], ['Redstone', '#C72924', 'redstone_ore'], ['Lapis', '#2852A8', 'lapis_ore'],
  ['Emerald', '#2BD16B', 'emerald_ore'], ['Diamond', '#35D8CE', 'diamond_ore'], ['Quartz', '#EDEAE2', 'quartz_block'],
  ['Netherite', '#52494D', 'obsidian'], ['Silver', '#D8E0E8', 'iron_ore'], ['Tin', '#A4B2B8', 'iron_ore'],
  ['Zinc', '#9CB8AE', 'iron_ore'], ['Lead', '#54586A', 'deepslate'], ['Nickel', '#B4AE8E', 'iron_ore'],
  ['Platinum', '#C8E6F2', 'diamond_ore'], ['Cobalt', '#2C64C8', 'lapis_ore'], ['Titanium', '#B8C4D4', 'iron_ore'],
  ['Tungsten', '#4A4E58', 'deepslate'], ['Mythril', '#62C0F8', 'diamond_ore'], ['Orichalcum', '#E68A38', 'gold_ore'],
  ['Adamantite', '#C83258', 'redstone_ore'], ['Ruby', '#D82E42', 'redstone_ore'], ['Sapphire', '#2458D4', 'lapis_ore'],
  ['Topaz', '#EFA624', 'gold_ore'], ['Jade', '#26A672', 'emerald_ore'], ['Onyx', '#28242E', 'obsidian'],
  ['Peridot', '#78C832', 'emerald_ore'], ['Amber', '#DE8E24', 'gold_ore'], ['Aetherium', '#8EE2FF', 'diamond_ore'],
];

const ORE_FORMS: readonly string[] = [
  'Ore', 'Deepslate Ore', 'Nether Ore', 'Raw', 'Ingot', 'Nugget',
];

let _catalogCache: CatalogEntry[] | null = null;
const _iconCache = new Map<string, string>();

export function getFullCatalog(): CatalogEntry[] {
  if (_catalogCache) return _catalogCache;
  const out: CatalogEntry[] = [];

  for (const [dyeName, hex] of DYES) {
    const dark = shadeHex(hex, 0.72);
    for (const [bName, kind, proxy] of COLOR_BLOCKS) {
      out.push({
        id: `mc_${slug(dyeName)}_${slug(bName)}`,
        name: `${dyeName} ${bName}`,
        category: 'Building',
        kind,
        color: hex,
        accent: dark,
        proxyItemId: proxy,
        maxStack: kind === 'block' || kind === 'item' ? 64 : 1,
      });
    }
  }

  for (const [wName, hex, proxy] of WOODS) {
    const dark = shadeHex(hex, 0.68);
    for (const [pName, kind] of WOOD_PARTS) {
      out.push({
        id: `mc_${slug(wName)}_${slug(pName)}`,
        name: `${wName} ${pName}`,
        category: 'Wood',
        kind,
        color: hex,
        accent: dark,
        proxyItemId: proxy,
        maxStack: pName === 'Door' || pName.includes('Boat') ? 1 : 64,
      });
    }
  }

  for (const [sName, hex, proxy] of STONES) {
    const dark = shadeHex(hex, 0.72);
    for (const pName of STONE_PARTS) {
      out.push({
        id: `mc_${slug(sName)}_${slug(pName)}`,
        name: pName === 'Block' ? sName : `${sName} ${pName}`,
        category: 'Stone',
        kind: 'block',
        color: hex,
        accent: dark,
        proxyItemId: proxy,
        maxStack: 64,
      });
    }
  }

  for (const [mName, hex, proxy] of METALS_AND_GEMS) {
    const dark = shadeHex(hex, 0.70);
    for (const [pName, kind] of METAL_PARTS) {
      out.push({
        id: `mc_${slug(mName)}_${slug(pName)}`,
        name: `${mName} ${pName}`,
        category: 'Metals',
        kind,
        color: hex,
        accent: dark,
        proxyItemId: proxy,
        maxStack: pName === 'Door' ? 1 : 64,
      });
    }
  }

  for (const [mat, hex, swordProxy, armorProxy] of GEAR_MATERIALS) {
    const dark = shadeHex(hex, 0.68);
    for (const [gName, kind, cat] of GEAR_KINDS) {
      let proxy: ItemId = swordProxy;
      if (gName === 'Helmet') proxy = mat === 'Gold' ? 'gold_helmet' : mat === 'Iron' ? 'iron_helmet' : 'diamond_helmet';
      else if (gName === 'Chestplate') proxy = armorProxy;
      else if (gName === 'Leggings') proxy = mat === 'Gold' ? 'gold_leggings' : mat === 'Iron' ? 'iron_leggings' : 'diamond_leggings';
      else if (gName === 'Boots') proxy = mat === 'Gold' ? 'gold_boots' : mat === 'Iron' ? 'iron_boots' : 'diamond_boots';
      else if (gName === 'Pickaxe') proxy = mat === 'Gold' ? 'gold_pickaxe' : mat === 'Iron' ? 'iron_pickaxe' : 'diamond_pickaxe';
      else if (gName === 'Axe' || gName === 'Battleaxe') proxy = mat === 'Gold' ? 'gold_axe' : mat === 'Iron' ? 'iron_axe' : 'diamond_axe';
      else if (gName === 'Shovel') proxy = mat === 'Iron' ? 'iron_shovel' : mat === 'Gold' ? 'stone_shovel' : 'diamond_shovel';
      out.push({
        id: `mc_${slug(mat)}_${slug(gName)}`,
        name: `${mat} ${gName}`,
        category: cat,
        kind,
        color: hex,
        accent: dark,
        proxyItemId: proxy,
        maxStack: 1,
      });
    }
  }

  for (const pat of TRIM_PATTERNS) {
    for (const [mat, hex] of TRIM_MATS) {
      out.push({
        id: `mc_trim_${slug(pat)}_${slug(mat)}`,
        name: `${pat} ${mat} Armor Trim`,
        category: 'Trims',
        kind: 'item',
        color: hex,
        accent: shadeHex(hex, 0.62),
        proxyItemId: 'diamond_chestplate',
        maxStack: 64,
      });
    }
  }

  const romans = ['I', 'II', 'III', 'IV', 'V'];
  for (const ench of ENCHANTS) {
    for (let i = 0; i < 5; i++) {
      out.push({
        id: `mc_ench_${slug(ench)}_${i + 1}`,
        name: `Book: ${ench} ${romans[i]}`,
        category: 'Magic',
        kind: 'item',
        color: '#8E44AD',
        accent: '#F2C94C',
        proxyItemId: 'bookshelf',
        maxStack: 1,
      });
    }
  }

  for (const [pName, hex] of POTIONS) {
    for (const form of POTION_FORMS) {
      out.push({
        id: `mc_${slug(form)}_${slug(pName)}`,
        name: `${form} of ${pName}`,
        category: 'Potions',
        kind: 'potion',
        color: hex,
        accent: shadeHex(hex, 0.72),
        proxyItemId: 'apple',
        maxStack: form === 'Tipped Arrow' ? 64 : 1,
      });
    }
  }

  for (const [nName, hex, proxy] of NATURE_BASES) {
    const dark = shadeHex(hex, 0.70);
    for (const form of NATURE_FORMS) {
      out.push({
        id: `mc_${slug(nName)}_${slug(form)}`,
        name: `${nName} ${form}`,
        category: 'Nature',
        kind: form === 'Block' || form === 'Mat' ? 'block' : 'item',
        color: hex,
        accent: dark,
        proxyItemId: proxy,
        maxStack: 64,
      });
    }
  }

  for (const [fName, hex, proxy] of FOOD_BASES) {
    const dark = shadeHex(hex, 0.74);
    for (const prep of FOOD_PREPS) {
      out.push({
        id: `mc_${slug(prep)}_${slug(fName)}`,
        name: `${prep} ${fName}`,
        category: 'Food',
        kind: 'food',
        color: prep === 'Golden' || prep === 'Enchanted' ? '#F2C93B' : hex,
        accent: dark,
        proxyItemId: proxy,
        maxStack: 64,
      });
    }
  }

  for (const [mName, hex] of MAGIC_BASES) {
    const dark = shadeHex(hex, 0.68);
    for (const form of MAGIC_FORMS) {
      out.push({
        id: `mc_${slug(mName)}_${slug(form)}`,
        name: `${mName} ${form}`,
        category: 'Magic',
        kind: 'item',
        color: hex,
        accent: dark,
        proxyItemId: 'amethyst_block',
        maxStack: 64,
      });
    }
  }

  for (const [rName, hex] of REDSTONE_BASES) {
    const dark = shadeHex(hex, 0.66);
    for (const form of REDSTONE_FORMS) {
      out.push({
        id: `mc_${slug(rName)}_${slug(form)}`,
        name: `${rName} ${form}`,
        category: 'Redstone',
        kind: 'block',
        color: hex,
        accent: dark,
        proxyItemId: 'redstone_block',
        maxStack: 64,
      });
    }
  }

  for (const [oName, hex, proxy] of ORES) {
    const dark = shadeHex(hex, 0.64);
    for (const form of ORE_FORMS) {
      out.push({
        id: `mc_${slug(oName)}_${slug(form)}`,
        name: `${oName} ${form}`,
        category: 'Metals',
        kind: form.includes('Ore') ? 'block' : 'item',
        color: hex,
        accent: dark,
        proxyItemId: proxy,
        maxStack: 64,
      });
    }
  }

  _catalogCache = out;
  return out;
}

export function getCatalogCount(): number {
  return getFullCatalog().length;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawOutlinedGrid(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  palette: Record<string, string>,
  outlineColor?: string
): void {
  const h = rows.length;
  const w = rows[0]?.length ?? 16;
  if (outlineColor) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (rows[y][x] !== '.') continue;
        const n =
          (y > 0 && rows[y - 1][x] !== '.') ||
          (y < h - 1 && rows[y + 1][x] !== '.') ||
          (x > 0 && rows[y][x - 1] !== '.') ||
          (x < w - 1 && rows[y][x + 1] !== '.');
        if (n) px(ctx, x, y, outlineColor);
      }
    }
  }
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || !ch) continue;
      px(ctx, x, y, palette[ch] || palette.M);
    }
  }
}

/** Lazy cached high-detail authentic 16x16 Minecraft pixel-art icon & emblem renderer */
export function getCatalogIconDataUrl(entry: CatalogEntry): string {
  const cached = _iconCache.get(entry.id);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 16, 16);

  const seed = hashStr(entry.id);
  const rand = makeRng(seed);
  const nameL = entry.name.toLowerCase();

  const ol = shadeHex(entry.color, 0.25);
  const dk = shadeHex(entry.color, 0.56);
  const md = entry.color;
  const lt = shadeHex(entry.color, 1.24);
  const hi = shadeHex(entry.color, 1.52);
  const ac = entry.accent || dk;

  const pal: Record<string, string> = {
    O: ol,
    D: dk,
    M: md,
    L: lt,
    H: hi,
    A: ac,
    W: '#FFFFFF',
    S: '#6E4725', // stick dark
    T: '#A87642', // stick light
    K: '#462A14', // stick outline
    G: '#CFE4F7', // glass tint
    C: '#9B7B54', // cork / leather
    R: '#E03B30', // redstone / ruby glow
    Y: '#F8D44C', // gold trim / emblem
    I: '#B8C2CC', // iron / silver accent
    B: '#2A2F38', // dark metal frame
  };

  if (entry.kind === 'block') {
    // Rich pixel-locked 16x16 isometric Minecraft block renderer with detailed textures
    const isBrick = nameL.includes('brick') || nameL.includes('tile') || nameL.includes('masonry') || nameL.includes('cobble');
    const isPlank = nameL.includes('plank') || nameL.includes('wood') || nameL.includes('fence') || nameL.includes('door') || entry.category === 'Wood';
    const isOre = nameL.includes('ore');
    const isGlass = nameL.includes('glass') || nameL.includes('ice') || nameL.includes('crystal');
    const isLeaves = nameL.includes('leave') || nameL.includes('moss') || nameL.includes('vine') || nameL.includes('bush') || nameL.includes('foliage');
    const isGrass = nameL.includes('grass') || nameL.includes('turf') || nameL.includes('podzol') || nameL.includes('mycelium');
    const isPillar = nameL.includes('log') || nameL.includes('pillar') || nameL.includes('column') || nameL.includes('stem');
    const isChiseled = nameL.includes('chisel') || nameL.includes('cut') || nameL.includes('carved') || nameL.includes('trim') || entry.category === 'Trims';
    const isLamp = nameL.includes('lantern') || nameL.includes('glow') || nameL.includes('lamp') || nameL.includes('beacon') || nameL.includes('shroom');
    const isWool = nameL.includes('wool') || nameL.includes('carpet') || nameL.includes('banner') || nameL.includes('terracotta') || nameL.includes('glazed');
    const isDarkStone = nameL.includes('obsidian') || nameL.includes('deepslate') || nameL.includes('basalt') || nameL.includes('blackstone');
    const isPrismarine = nameL.includes('prismarine');
    const isRedstoneBlock = entry.category === 'Redstone' || nameL.includes('redstone');
    const isQuartz = nameL.includes('quartz') || nameL.includes('marble') || nameL.includes('calcite') || nameL.includes('polished');

    const BLOCK_MASK = [
      '................',
      '......OOOO......',
      '....OOTTTTOO....',
      '..OOTTTTTTTTOO..',
      '.OTTTTTTTTTTTTO.',
      '.OLLOTTTTTTORRO.',
      '.OLLLLOTTTORRRO.',
      '.OLLLLLLORRRRRO.',
      '.OLLLLLLORRRRRO.',
      '.OLLLLLLORRRRRO.',
      '.OLLLLLLORRRRRO.',
      '.OLLLLLLORRRRRO.',
      '..OLLLLLORRRRO..',
      '....OLLOORRO....',
      '......OOOO......',
      '................',
    ];

    for (let y = 0; y < 16; y++) {
      const row = BLOCK_MASK[y];
      for (let x = 0; x < 16; x++) {
        const ch = row[x];
        if (ch === '.') continue;
        if (ch === 'O') {
          const isInnerSeam =
            x > 0 && x < 15 && y > 0 && y < 15 &&
            row[x - 1] !== '.' && row[x + 1] !== '.' &&
            BLOCK_MASK[y - 1][x] !== '.' && BLOCK_MASK[y + 1][x] !== '.';
          px(ctx, x, y, isInnerSeam ? shadeHex(md, 0.45) : ol);
          continue;
        }

        const r = rand();
        const inTop = ch === 'T';
        const inLeft = ch === 'L';
        let base = inTop ? lt : inLeft ? md : dk;

        if (isGrass) {
          const hangDepth = 6 + ((x * 5 + (seed % 3)) % 3);
          if (inTop) {
            base = r > 0.78 ? shadeHex('#4D8A32', 1.15) : r < 0.2 ? '#2B5B1B' : '#3C7526';
          } else if (y <= hangDepth) {
            base = inLeft ? (r > 0.5 ? '#3C7526' : '#4A8831') : (r > 0.5 ? '#2C5C1C' : '#356B22');
          } else {
            const dirt = inLeft ? '#7B5434' : '#5D3D24';
            base = r > 0.8 ? shadeHex(dirt, 1.2) : r < 0.2 ? shadeHex(dirt, 0.75) : dirt;
          }
        } else if (isBrick) {
          const rowIdx = Math.floor(y / 3);
          const mortar = y % 3 === 0 || (x + (rowIdx % 2) * 2) % 4 === 0;
          const topBevel = y % 3 === 1;
          base = mortar
            ? shadeHex(base, 0.56)
            : topBevel
              ? shadeHex(base, 1.14)
              : shadeHex(base, 0.88 + r * 0.22);
        } else if (isPlank) {
          const seam = y % 3 === 0;
          const nail = (y % 3 === 1) && (x === 3 || x === 12);
          const grain = (x + y * 2) % 4 === 0 && r > 0.35;
          base = nail
            ? shadeHex(base, 0.55)
            : seam
              ? shadeHex(base, 0.62)
              : grain
                ? shadeHex(base, 0.84)
                : shadeHex(base, 0.94 + r * 0.14);
        } else if (isPillar) {
          const bark = x % 2 === 0 && r > 0.3;
          const ring = Math.hypot(x - 7.5, (y - 4.0) * 1.9);
          base = inTop
            ? ring < 1.8
              ? shadeHex(lt, 0.65)
              : ring > 3.1 && ring < 4.1
                ? shadeHex(lt, 0.82)
                : lt
            : bark
              ? shadeHex(base, 0.68)
              : shadeHex(base, 0.92 + r * 0.14);
        } else if (isOre) {
          const rock = shadeHex(inTop ? '#999EA8' : inLeft ? '#7B808A' : '#585C66', 0.84 + r * 0.3);
          const vein =
            ((x === 4 || x === 5) && (y === 8 || y === 9)) ||
            ((x === 10 || x === 11) && (y === 7 || y === 10)) ||
            (x === 7 && y === 4) ||
            (r > 0.78 && !inTop);
          base = vein ? (r > 0.65 ? hi : entry.color) : rock;
        } else if (isGlass) {
          const streak = (x + y === 11) || (x + y === 12 && r > 0.3) || (x + y === 16);
          const border = (inLeft && (x === 2 || y === 11)) || (!inTop && !inLeft && (x === 13 || y === 11));
          base = streak ? '#FFFFFF' : border ? shadeHex(hi, 0.96) : shadeHex(base, r > 0.45 ? 1.1 : 0.9);
        } else if (isLeaves) {
          const hole = r < 0.15;
          base = hole ? '#162412' : r > 0.7 ? hi : r < 0.34 ? ol : shadeHex(base, 0.84 + r * 0.3);
        } else if (isChiseled) {
          const border = x === 3 || x === 12 || y === 6 || y === 11;
          const glyph = (x === 5 && y >= 7 && y <= 10) || (x === 10 && y >= 7 && y <= 10) || ((x === 4 || x === 11) && y === 8);
          base = glyph ? hi : border ? shadeHex(base, 0.66) : shadeHex(base, 0.92 + r * 0.14);
        } else if (isLamp) {
          const cage = (!inTop) && (x === 2 || x === 13 || y === 11 || y === 6);
          const core = !inTop && Math.abs(x - 7.5) < 3.4 && y >= 7 && y <= 10;
          base = cage
            ? '#2E323A'
            : core
              ? Math.abs(x - 7.5) < 1.8 && y >= 8 && y <= 9
                ? '#FFFDE0'
                : hi
              : shadeHex(base, 0.9 + r * 0.16);
        } else if (isRedstoneBlock) {
          const circuit = (!inTop) && ((x === 4 || x === 11) && y >= 7 && y <= 11 || y === 9 && x >= 3 && x <= 12);
          base = circuit ? (r > 0.4 ? '#FF594E' : '#B51F17') : shadeHex(inTop ? '#9B9FA8' : inLeft ? '#7B7F88' : '#565A64', 0.9 + r * 0.2);
        } else if (isPrismarine) {
          const crack = (x + y * 3) % 7 === 0 || (x - y) % 6 === 0;
          base = crack ? '#3C7A72' : r > 0.7 ? '#7BD6C3' : shadeHex(base, 0.88 + r * 0.22);
        } else if (isDarkStone) {
          const strata = y % 2 === 0;
          const glint = r > 0.86;
          base = glint ? '#7D5BA6' : strata ? shadeHex(base, 0.84) : shadeHex(base, 1.06);
        } else if (isWool) {
          const weave = (x + y) % 2 === 0;
          base = weave ? shadeHex(base, 1.09) : shadeHex(base, 0.88);
        } else if (isQuartz) {
          const vein = (x + y) % 6 === 0 && r > 0.55;
          base = vein ? shadeHex(base, 0.82) : shadeHex(base, 0.98 + r * 0.12);
        } else {
          // Authentic dappled Minecraft stone/material grain with subtle pixel contrast
          base = r > 0.8 ? shadeHex(base, 1.2) : r < 0.2 ? shadeHex(base, 0.78) : shadeHex(base, 0.9 + r * 0.2);
        }

        // Crisp 1px top-ridge gleam for 3D readability
        if (inTop && y <= 3) base = shadeHex(base, 1.08);
        px(ctx, x, y, base);
      }
    }
  } else if (entry.kind === 'sword' || nameL.includes('sword') || nameL.includes('blade') || nameL.includes('katana') || nameL.includes('dagger') || nameL.includes('spear') || nameL.includes('trident')) {
    if (nameL.includes('trident')) {
      const rows = [
        '.....OO..OO..OO.',
        '.....OH..OH..OH.',
        '.....OL..OL..OL.',
        '.....OMOOOMOOOM.',
        '......OHHHHHHMO.',
        '.......OODMDDO..',
        '........OTK.....',
        '.......OTK......',
        '......OTK.......',
        '.....OTK........',
        '....OTK.........',
        '...OSK..........',
        '..OSK...........',
        '.OK.............',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('spear') || nameL.includes('lance') || nameL.includes('pike')) {
      const rows = [
        '............OOO.',
        '...........OHWO.',
        '..........OHLMO.',
        '.........OHLMOO.',
        '........OMTDO...',
        '.......OTK.O....',
        '......OTK.......',
        '.....OTK........',
        '....OTK.........',
        '...OTK..........',
        '..OSK...........',
        '.OSK............',
        '.OK.............',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('dagger') || nameL.includes('knife')) {
      const rows = [
        '................',
        '................',
        '..........OO....',
        '.........OHWO...',
        '........OHLMO...',
        '.......OHLMO....',
        '......OHLMO.....',
        '..OO.OHLMO......',
        '..OYOHLMO.......',
        '...ODMDM........',
        '...KTDO.........',
        '..KTK...........',
        '.OYK............',
        '.OO.............',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else {
      // Iconic detailed Minecraft sword with bright bevel edge & gold-studded guard
      const rows = [
        '.............OO.',
        '............OHWO',
        '...........OHWLO',
        '..........OHWMO.',
        '.........OHLMO..',
        '........OHLMO...',
        '.......OHLMO....',
        '..OO..OHLMO.....',
        '..OYYOHLMO......',
        '...ODMDMO.......',
        '...KTYDYO.......',
        '..KTK.OYO.......',
        '.OTK...O........',
        '.OYY............',
        '..OO............',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    }
  } else if (nameL.includes('shield')) {
    const rows = [
      '................',
      '..OOOOOOOOOOOO..',
      '..OYYYYYYYYYYO..',
      '..OYOMMMMMMOYO..',
      '..OYOMLWWLMOYO..',
      '..OYOMLWWLMOYO..',
      '..OYOMMYYMMOYO..',
      '..OYOMMYYMMOYO..',
      '..OYOMMMMMDOYO..',
      '...OYOMMDMOYO...',
      '...OYOMMDMOYO...',
      '....OYODDOYO....',
      '.....OYOOYO.....',
      '......OYYO......',
      '.......OO.......',
      '................',
    ];
    drawOutlinedGrid(ctx, rows, pal);
  } else if (nameL.includes('bow') || nameL.includes('crossbow')) {
    const rows = [
      '......OOOOO.....',
      '....OOHHHMOO....',
      '...OMLTTDOMO....',
      '..OMK...I..O....',
      '..OMK...I.......',
      '.OMTK...I.......',
      '.OMTK..OIO......',
      '.OMTK...I.......',
      '.OMTK...I.......',
      '..OMK...I.......',
      '..OMK...I..O....',
      '...OMLTTDOMO....',
      '....OODDDMOO....',
      '......OOOOO.....',
      '................',
      '................',
    ];
    drawOutlinedGrid(ctx, rows, pal);
  } else if (entry.kind === 'tool') {
    if (nameL.includes('hammer') || nameL.includes('mace') || nameL.includes('club')) {
      const rows = [
        '.......OOOOOO...',
        '......OMHWWLMO..',
        '.....OMHHLLMMO..',
        '.....OMMMMMDDO..',
        '......OODMDDO...',
        '........OTKO....',
        '.......OTK......',
        '......OTK.......',
        '.....OTK........',
        '....OTK.........',
        '...OTK..........',
        '..OSK...........',
        '.OSK............',
        '.OK.............',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('axe') && !nameL.includes('pick')) {
      const rows = [
        '........OOMMOO..',
        '.......OMHWWLMO.',
        '......OMHLMMDO..',
        '......OMLMDMDO..',
        '.......OMYTDO...',
        '........OTKO....',
        '.......OTK......',
        '......OTK.......',
        '.....OTK........',
        '....OTK.........',
        '...OTK..........',
        '..OTK...........',
        '.OSK............',
        '.OYK............',
        '..OO............',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('shovel') || nameL.includes('spade')) {
      const rows = [
        '...........OHWO.',
        '..........OHWMO.',
        '..........OHLMO.',
        '..........OMDMO.',
        '.........OTYOO..',
        '........OTK.....',
        '.......OTK......',
        '......OTK.......',
        '.....OTK........',
        '....OTK.........',
        '...OTK..........',
        '..OSK...........',
        '.OSK............',
        '.OYK............',
        '..OO............',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('hoe') || nameL.includes('scythe')) {
      const rows = [
        '......OOMMMHHO..',
        '.....OMLLHHWMO..',
        '......OODMMYTO..',
        '.........OOTKO..',
        '........OTK.....',
        '.......OTK......',
        '......OTK.......',
        '.....OTK........',
        '....OTK.........',
        '...OTK..........',
        '..OSK...........',
        '.OSK............',
        '.OYK............',
        '..OO............',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else {
      // Crisp detailed Minecraft pickaxe with shiny tip & grip trim
      const rows = [
        '.....OOMMMMOO...',
        '....OMLHHWWMOO..',
        '.....OODMTMLLMO.',
        '........OYK.DMO.',
        '.......OTK..HWO.',
        '......OTK...DMO.',
        '.....OTK....OO..',
        '....OTK.........',
        '...OTK..........',
        '..OSK...........',
        '.OSK............',
        '.OYK............',
        '..OO............',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    }
  } else if (entry.kind === 'armor') {
    if (nameL.includes('helmet') || nameL.includes('cap') || nameL.includes('crown')) {
      if (nameL.includes('crown')) {
        const rows = [
          '................',
          '................',
          '.O.....OO.....O.',
          '.OY...OYYO...YO.',
          '.OYO..ORRO..OYO.',
          '.OYYO.OYYO.OYYO.',
          '.OYYYOYYYYOYYYO.',
          '.OYYYYYYYYYYYYO.',
          '.OYYYYMYYMYYYYO.',
          '.ODDDDDDDDDDDDO.',
          '.OOOOOOOOOOOOOO.',
          '................',
          '................',
          '................',
          '................',
          '................',
        ];
        drawOutlinedGrid(ctx, rows, pal);
      } else {
        const rows = [
          '................',
          '................',
          '....OOOOOOOO....',
          '...OMLHWWHLMO...',
          '..OMHLLMMLLMDO..',
          '..OMLMMYYMMMDO..',
          '..OMMDO..ODMMO..',
          '..OMDO....ODMO..',
          '..OYO......OYO..',
          '..OO........OO..',
          '................',
          '................',
          '................',
          '................',
          '................',
          '................',
        ];
        drawOutlinedGrid(ctx, rows, pal);
      }
    } else if (nameL.includes('legging') || nameL.includes('pants') || nameL.includes('greave')) {
      const rows = [
        '................',
        '..OOOOOOOOOOOO..',
        '..OMLLHWWLLMMO..',
        '..OOMMYDDYMMOO..',
        '..OMLMO..OMDMO..',
        '..OMLMO..OMDMO..',
        '..OMLMO..OMDMO..',
        '..OMHMO..OMDMO..',
        '..OMMMO..OMDMO..',
        '..OMDMO..OMDMO..',
        '..OMDMO..ODMMO..',
        '..OYDO....ODYO..',
        '..OOOO....OOOO..',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('boot') || nameL.includes('shoe')) {
      const rows = [
        '................',
        '................',
        '................',
        '................',
        '..OOOO....OOOO..',
        '..OMLO....OMLO..',
        '..OYLO....OYLO..',
        '..OMMO....OMMO..',
        '.OMHWO....OMHWO.',
        '.OMLMDO..OMLMDO.',
        '.OBBBBO..OBBBBO.',
        '.OOOOOO..OOOOOO.',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else {
      // Detailed Chestplate with center crest emblem & trim
      const rows = [
        '..OOOO....OOOO..',
        '.OMHWMO..OMLLMO.',
        '.OMHLLMOOMMLDMO.',
        '.OMMMHLLLLMMDDMO',
        '.OMM.OMWWMO.MDMO',
        '..OO.OMYYMO.OO..',
        '.....OMYYDO.....',
        '.....OMLMDO.....',
        '.....OMMMDO.....',
        '.....OMYYDO.....',
        '.....OMDDDO.....',
        '.....OBBBBO.....',
        '.....OOOOOO.....',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    }
  } else if (entry.kind === 'potion') {
    const rows = [
      '......OOOO......',
      '.....OCCCCO.....',
      '......OGGO......',
      '......OGWO......',
      '.....OGGGGO.....',
      '....OGGGGGGO....',
      '...OGLLHHLLGO...',
      '...OMHWLLMGMO...',
      '...OMHWMMMDMO...',
      '...OMLMWMMDMO...',
      '...OMMDMMDDMO...',
      '....OMDDDDMO....',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
    ];
    drawOutlinedGrid(ctx, rows, pal);
  } else if (entry.kind === 'food') {
    if (nameL.includes('bread') || nameL.includes('loaf')) {
      const rows = [
        '................',
        '................',
        '................',
        '....OOOOOOOO....',
        '..OOMLLHHLLMOO..',
        '.OMHLLDMLLDMDO..',
        '.OMMDMLMMMDMDO..',
        '.OMMMMMMMMMDDO..',
        '..ODDDDDDDDDO...',
        '...OOOOOOOOO....',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('cake') || nameL.includes('pie') || nameL.includes('tart')) {
      const rows = [
        '................',
        '................',
        '.......OR.......',
        '......ORRO......',
        '...OOWWWWWWOO...',
        '..OWWWWWWWWWWO..',
        '..OWRWWWWWWRWO..',
        '..OWWMMWWMMWWO..',
        '..OMMMMMMMMMMO..',
        '..OMMDMMMMDMMO..',
        '..ODDDDDDDDDDO..',
        '...OOOOOOOOOO...',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('stew') || nameL.includes('soup') || nameL.includes('bowl')) {
      const rows = [
        '................',
        '......W..W......',
        '.....W..W.......',
        '................',
        '..OOOOOOOOOOOO..',
        '.OSOMLHHWWLLOSO.',
        '.OSOMMMRRMMMOSO.',
        '.OSOMDDDDDDMOSO.',
        '..OSSTTTTTTSSO..',
        '...OSSSSSSSSO...',
        '....OSSSSSSO....',
        '.....OOOOOO.....',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('steak') || nameL.includes('meat') || nameL.includes('chop') || nameL.includes('ham')) {
      const rows = [
        '................',
        '................',
        '....OOOOOOOO....',
        '...OMHLLMMMWO...',
        '..OMHWWLLMWWWO..',
        '..OMLLMMMMWWDO..',
        '..OMMDDMMMMDDO..',
        '..OMMMMDMMDDDO..',
        '...OMDDDDDDDO...',
        '....OOOOOOOO....',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('fish') || nameL.includes('salmon') || nameL.includes('cod')) {
      const rows = [
        '................',
        '................',
        '................',
        '.....OOOOO......',
        '...OOHHHLLMO.OO.',
        '..OMWWLLMMMOOHO.',
        '.OMBWLLLMMMMDMO.',
        '.OMLMMMMMMMDOMO.',
        '..OMMDDDDDDOMOO.',
        '...OOOOOOOO..OO.',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else {
      // Crisp glossy Minecraft fruit / apple / berry sprite
      const rows = [
        '........OO......',
        '.......OKT......',
        '......OTTOOO....',
        '.....OOOOLLLO...',
        '...OOMHLLMMDOO..',
        '..OMHWWLLMMMDO..',
        '..OMHWLLLMMMDO..',
        '..OMLLLMMMMDDO..',
        '..OMMMMMMMMMDO..',
        '..OMMMMMMMDDDO..',
        '...OMMDDDDDDO...',
        '....ODDDDDDO....',
        '.....OOOOOO.....',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    }
  } else {
    // Detailed category-specific pixel-art item logos & silhouettes!
    if (nameL.includes('book') || nameL.includes('tome') || nameL.includes('scroll') || nameL.includes('grimoire')) {
      const rows = [
        '................',
        '...OOOOOOOOO....',
        '..OMMMYYMMMMO...',
        '..OMMYYYYMMMO...',
        '..OMMMYYMMMMO...',
        '..OMMWWWWMMMO...',
        '..OMMYYYYMMMO...',
        '..OMMMMMMMMMO...',
        '..OYYYYYYYYYO...',
        '..OWWWWWWWWWOO..',
        '..OCCCCCCCCCO...',
        '...OOOOOOOOO....',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('ring') || nameL.includes('amulet') || nameL.includes('charm') || nameL.includes('totem')) {
      const rows = [
        '................',
        '......OOOO......',
        '.....OHWWHO.....',
        '.....OMHWMO.....',
        '....OYYYYYYO....',
        '...OYO....OYO...',
        '..OYO......OYO..',
        '..OYO......OYO..',
        '..OYO......OYO..',
        '...OYO....OYO...',
        '....OYYYYYYO....',
        '.....OOOOOO.....',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('wand') || nameL.includes('staff') || nameL.includes('rod')) {
      const rows = [
        '...........OOO..',
        '..........OHWWO.',
        '.........OHWLLO.',
        '........OYYHMO..',
        '.......OTKOYO...',
        '......OTK..O....',
        '.....OTK........',
        '....OTK.........',
        '...OTK..........',
        '..OSK...........',
        '.OSK............',
        '.OYK............',
        '..OO............',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('trim') || nameL.includes('template') || entry.category === 'Trims') {
      const rows = [
        '................',
        '...OOOOOOOOOO...',
        '..OBIIIIIIIIBO..',
        '..OBIYYYYYYIBO..',
        '..OBIYOMMOYIBO..',
        '..OBIYOHWOYIBO..',
        '..OBIYOMMOYIBO..',
        '..OBIYODDOYIBO..',
        '..OBIYYYYYYIBO..',
        '..OBIIIIIIIIBO..',
        '..OBBBBBBBBBBO..',
        '...OOOOOOOOOO...',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (entry.category === 'Redstone' || nameL.includes('gear') || nameL.includes('repeater') || nameL.includes('comparator')) {
      const rows = [
        '................',
        '......OOOO......',
        '....OOIIIIOO....',
        '...OIIBBBBIIO...',
        '..OIBBRRRRBBIO..',
        '..OIBBRWWRBBIO..',
        '..OIBBRRRRBBIO..',
        '...OIIBBBBIIO...',
        '....OOIIIIOO....',
        '......OOOO......',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('ingot') || nameL.includes('bar')) {
      const rows = [
        '................',
        '................',
        '................',
        '.....OOOOOOOO...',
        '...OOHHWWLLMMO..',
        '..OHHWWLLMMMDO..',
        '..OMLLMMMMMDDO..',
        '.OMMMMMMMDDDO...',
        '.OMDDDDDDDDO....',
        '..OOOOOOOOO.....',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('dust') || nameL.includes('powder') || nameL.includes('ash')) {
      const rows = [
        '................',
        '................',
        '.......OO.......',
        '......OMHO......',
        '.....OMHWMO.....',
        '....OMLWLMMO....',
        '...OMLLMMMDOO...',
        '..OMMMMDMMMDO...',
        '..OMDDDWDDDDO...',
        '...OOOOOOOOO....',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else if (nameL.includes('nugget') || nameL.includes('seed') || nameL.includes('bead')) {
      const rows = [
        '................',
        '................',
        '................',
        '......OOOO......',
        '.....OMHWMO.....',
        '....OMHLMMDO....',
        '....OMMMMDDMO...',
        '.....OMDDDOO....',
        '......OOOO......',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    } else {
      // Multi-faceted crystal / gem / shard / rune logo sprite
      const rows = [
        '................',
        '......OOOO......',
        '.....OMHWMO.....',
        '....OMHWWLMO....',
        '...OMHWLLLMMO...',
        '..OMHLLMMMDDMO..',
        '..OMLMMYYMDDDO..',
        '...OMMMMMDDDO...',
        '....OMMMDDDO....',
        '.....OMDDDO.....',
        '......OOOO......',
        '................',
        '................',
        '................',
        '................',
        '................',
      ];
      drawOutlinedGrid(ctx, rows, pal);
    }
  }

  const url = c.toDataURL();
  if (_iconCache.size < 5000) _iconCache.set(entry.id, url);
  return url;
}
