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

/** Lazy cached crisp 16x16 pixel icon renderer (zero startup overhead!) */
export function getCatalogIconDataUrl(entry: CatalogEntry): string {
  const cached = _iconCache.get(entry.id);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  const hi = shadeHex(entry.color, 1.24);
  const lo = entry.accent;
  const ol = '#181A1F';

  if (entry.kind === 'block') {
    // Crisp isometric 3D block silhouette
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.moveTo(8, 1); ctx.lineTo(15, 4); ctx.lineTo(8, 8); ctx.lineTo(1, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = entry.color;
    ctx.beginPath();
    ctx.moveTo(1, 4); ctx.lineTo(8, 8); ctx.lineTo(8, 15); ctx.lineTo(1, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lo;
    ctx.beginPath();
    ctx.moveTo(15, 4); ctx.lineTo(8, 8); ctx.lineTo(8, 15); ctx.lineTo(15, 11); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ol;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(8, 1); ctx.lineTo(15, 4); ctx.lineTo(15, 11); ctx.lineTo(8, 15); ctx.lineTo(1, 11); ctx.lineTo(1, 4); ctx.closePath(); ctx.stroke();
  } else if (entry.kind === 'sword') {
    ctx.fillStyle = '#6E4C28'; ctx.fillRect(2, 12, 3, 2);
    ctx.fillStyle = lo; ctx.fillRect(4, 9, 4, 2); ctx.fillRect(5, 10, 2, 2);
    ctx.fillStyle = entry.color;
    for (let i = 0; i < 8; i++) ctx.fillRect(6 + i, 8 - i, 2, 2);
    ctx.fillStyle = hi;
    for (let i = 0; i < 7; i++) ctx.fillRect(6 + i, 7 - i, 1, 1);
  } else if (entry.kind === 'tool') {
    ctx.fillStyle = '#7A542C';
    for (let i = 0; i < 8; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
    ctx.fillStyle = entry.color;
    ctx.fillRect(6, 2, 8, 2);
    ctx.fillRect(11, 3, 3, 5);
    ctx.fillStyle = hi; ctx.fillRect(7, 2, 5, 1);
  } else if (entry.kind === 'armor') {
    ctx.fillStyle = ol; ctx.fillRect(3, 2, 10, 12);
    ctx.fillStyle = entry.color;
    ctx.fillRect(4, 3, 3, 4); ctx.fillRect(9, 3, 3, 4); ctx.fillRect(4, 6, 8, 7);
    ctx.fillStyle = hi; ctx.fillRect(5, 7, 3, 4);
    ctx.fillStyle = lo; ctx.fillRect(9, 9, 2, 3);
  } else if (entry.kind === 'potion') {
    ctx.fillStyle = '#C8D0D8'; ctx.fillRect(6, 2, 4, 2); ctx.fillRect(7, 4, 2, 2);
    ctx.fillStyle = ol; ctx.fillRect(4, 6, 8, 8);
    ctx.fillStyle = entry.color; ctx.fillRect(5, 8, 6, 5);
    ctx.fillStyle = hi; ctx.fillRect(6, 8, 2, 2);
  } else if (entry.kind === 'food') {
    ctx.fillStyle = ol; ctx.fillRect(4, 4, 8, 9); ctx.fillRect(3, 6, 10, 5);
    ctx.fillStyle = entry.color; ctx.fillRect(4, 5, 8, 7);
    ctx.fillStyle = hi; ctx.fillRect(5, 6, 3, 2);
    ctx.fillStyle = '#4B7F2C'; ctx.fillRect(8, 2, 3, 2);
  } else {
    ctx.fillStyle = ol; ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = entry.color; ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = hi; ctx.fillRect(5, 5, 3, 2);
    ctx.fillStyle = lo; ctx.fillRect(9, 9, 2, 2);
  }

  const url = c.toDataURL();
  if (_iconCache.size < 600) _iconCache.set(entry.id, url);
  return url;
}
