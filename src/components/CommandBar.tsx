import React, { useEffect, useRef, useState } from 'react';
import {
  Castle,
  CloudLightning,
  CloudRain,
  Compass,
  Feather,
  Moon,
  Package,
  Sparkles,
  Sun,
  Sunrise,
  Terminal,
  X,
} from 'lucide-react';
import {
  ALL_BIOMES,
  ALL_ITEM_IDS,
  BiomeType,
  ITEM_DEFS,
  ItemId,
  TimePreset,
  WeatherType,
} from '../game/types';
import { SettlementType } from '../game/world';

interface CommandBarProps {
  isFlying: boolean;
  isCreative: boolean;
  onTeleportBiome: (biome: BiomeType) => void;
  onTeleportSettlement: (type: SettlementType) => void;
  onGiveItem: (itemId: ItemId, count?: number) => void;
  onSetTime: (preset: TimePreset) => void;
  onSetWeather: (weather: WeatherType) => void;
  onToggleFly: (forceState?: boolean) => void;
  onSetCreative: (enabled?: boolean) => void;
  onClose: () => void;
}

const BIOME_META: Record<BiomeType, { desc: string; dot: string }> = {
  'Azure Plains': { desc: 'Vast flower meadows & blue-leaf trees', dot: 'bg-[#4D9BE6]' },
  'Oak Forest': { desc: 'Lush green oak woods', dot: 'bg-[#5B9A47]' },
  'Cherry Blossom': { desc: 'Pink blossom trees', dot: 'bg-[#F29CB8]' },
  Swamp: { desc: 'Muddy pools, lily pads & vines', dot: 'bg-[#4E6E3B]' },
  'Mushroom Island': { desc: 'Mycelium & giant mushrooms', dot: 'bg-[#C53835]' },
  'Snowy Tundra': { desc: 'Snow plains, frozen ponds & igloos', dot: 'bg-[#E8F3FC]' },
  Desert: { desc: 'Sand dunes, cacti & temples', dot: 'bg-[#E5C97A]' },
  'Mesa Canyon': { desc: 'Red terracotta canyon plateaus', dot: 'bg-[#C86942]' },
  Jungle: { desc: 'Towering mega trees & dense canopy', dot: 'bg-[#2E7D32]' },
  Mountain: { desc: 'Towering dramatic stone & snow peaks', dot: 'bg-[#949CA8]' },
  Herobrine: { desc: 'Leafless eerie oak woods', dot: 'bg-[#E5E7EB]' },
  'Sandy Cove': { desc: 'Warm sand & clear water', dot: 'bg-[#D9C789]' },
  'Bamboo Jungle': { desc: 'Moss hills & tall bamboo stalks', dot: 'bg-[#7CB342]' },
  'Crimson Badlands': { desc: 'Red terracotta & sandstone mesas', dot: 'bg-[#B33A3A]' },
  'Volcanic Basalt': { desc: 'Basalt spires, obsidian & magma', dot: 'bg-[#D84315]' },
  'Deep Ocean': { desc: 'Wide deep sea, coral reefs & sea lanterns', dot: 'bg-[#1D78A8]' },
  'Alpine Peaks': { desc: 'Sky-scraping rocky & snowy ridges', dot: 'bg-[#CBD5E1]' },
  'Jagged Peaks': { desc: 'Sharp needle mountain summits', dot: 'bg-[#94A3B8]' },
  'Snowy Peaks': { desc: 'Massive snow-capped alpine peaks', dot: 'bg-[#F1F5F9]' },
  'Frozen Peaks': { desc: 'Glacial ice-clad mountain summits', dot: 'bg-[#93C5FD]' },
  'Stony Peaks': { desc: 'Tall granite & stone mountain ridges', dot: 'bg-[#64748B]' },
  'Ice Spikes': { desc: 'Soaring packed-ice spire plains', dot: 'bg-[#BAE6FD]' },
  'Snowy Taiga': { desc: 'Snowy spruce evergreen forest', dot: 'bg-[#E2E8F0]' },
  'Taiga Forest': { desc: 'Cool mossy spruce woodland', dot: 'bg-[#3F6212]' },
  'Old Growth Taiga': { desc: 'Giant ancient spruce woods', dot: 'bg-[#4D7C0F]' },
  'Birch Forest': { desc: 'Bright white birch groves', dot: 'bg-[#D9F99D]' },
  'Dark Forest': { desc: 'Dense shady dark-oak canopy', dot: 'bg-[#14532D]' },
  'Flower Forest': { desc: 'Rolling woods bursting with blooms', dot: 'bg-[#F472B6]' },
  'Sunflower Plains': { desc: 'Golden flower-filled open plains', dot: 'bg-[#FACC15]' },
  'Meadow Hills': { desc: 'Highland emerald meadows & wildflowers', dot: 'bg-[#4ADE80]' },
  'Autumn Woods': { desc: 'Warm golden & russet groves', dot: 'bg-[#D97706]' },
  'Whispering Grove': { desc: 'Mist-touched mossy oak clearings', dot: 'bg-[#65A30D]' },
  Savanna: { desc: 'Sun-baked dry golden grasslands', dot: 'bg-[#A16207]' },
  'Savanna Plateau': { desc: 'Raised flat-topped golden mesas', dot: 'bg-[#CA8A04]' },
  'Redwood Ridge': { desc: 'High ridges with tall spruce pines', dot: 'bg-[#78350F]' },
  'Sparse Jungle': { desc: 'Open tropical woods & tall trees', dot: 'bg-[#16A34A]' },
  'Emerald Rainforest': { desc: 'Lush dense towering rainforest', dot: 'bg-[#059669]' },
  'Mossy Highlands': { desc: 'Elevated green moss rolling hills', dot: 'bg-[#84CC16]' },
  'Mangrove Swamp': { desc: 'Flooded muddy roots & lily pools', dot: 'bg-[#365314]' },
  'Mystic Bog': { desc: 'Dark foggy bogland with glowing pools', dot: 'bg-[#4C1D95]' },
  'Red Desert': { desc: 'Deep crimson sand dune sea', dot: 'bg-[#C2410C]' },
  'Oasis Dunes': { desc: 'Desert dunes with green palm pools', dot: 'bg-[#38BDF8]' },
  'Shattered Desert': { desc: 'Craggy sandstone dune ridges', dot: 'bg-[#F59E0B]' },
  'Sandstone Cliffs': { desc: 'High carved sandstone bluffs', dot: 'bg-[#D4B483]' },
  'Eroded Badlands': { desc: 'Tall terracotta hoodoos & spires', dot: 'bg-[#EA580C]' },
  'Wooded Badlands': { desc: 'Grass-topped terracotta plateaus', dot: 'bg-[#B45309]' },
  'Painted Canyon': { desc: 'Vibrant striped clay canyonlands', dot: 'bg-[#E11D48]' },
  'Amber Mesa': { desc: 'Warm amber & ochre stepped mesas', dot: 'bg-[#D97706]' },
  'Terracotta Basin': { desc: 'Wide clay basins & dry flats', dot: 'bg-[#9A3412]' },
  'Obsidian Wastes': { desc: 'Stark volcanic obsidian flats', dot: 'bg-[#312E81]' },
  'Ash Barrens': { desc: 'Gray basalt & ash-covered badlands', dot: 'bg-[#52525B]' },
  'Magma Caldera': { desc: 'Cracked glowing magma basin', dot: 'bg-[#DC2626]' },
  'Basalt Columns': { desc: 'Jagged basalt pillar highlands', dot: 'bg-[#3F3F46]' },
  'Cinder Hills': { desc: 'Steep scorched volcanic slopes', dot: 'bg-[#991B1B]' },
  'Lush Cavern Surface': { desc: 'Mossy verdant glowing terraces', dot: 'bg-[#22C55E]' },
  'Crystal Meadow': { desc: 'Bright plains dotted with glowstone', dot: 'bg-[#2DD4BF]' },
  'Amethyst Ridge': { desc: 'High ridges crowned with crystal', dot: 'bg-[#A855F7]' },
  'Sakura Valley': { desc: 'Sheltered cherry blossom valley', dot: 'bg-[#F9A8D4]' },
  'Blossom Highlands': { desc: 'High-elevation pink blossom peaks', dot: 'bg-[#EC4899]' },
  'Coral Atoll': { desc: 'Ringed reef island & bright sand', dot: 'bg-[#FB7185]' },
  'Tropical Lagoon': { desc: 'Clear turquoise shallow reefs', dot: 'bg-[#06B6D4]' },
  'Frozen Ocean': { desc: 'Vast ice-sheeted deep sea', dot: 'bg-[#7DD3FC]' },
  'Warm Ocean': { desc: 'Bright coral-rich sunlit sea', dot: 'bg-[#0EA5E9]' },
  'Lukewarm Ocean': { desc: 'Wide deep ocean with kelp reefs', dot: 'bg-[#0284C7]' },
  'Prismarine Reef': { desc: 'Deep prismarine & sea lantern trench', dot: 'bg-[#14B8A6]' },
  'Shattered Cliffs': { desc: 'Towering sheer fractured cliff walls', dot: 'bg-[#6B7280]' },
  'Granite Highlands': { desc: 'Massive speckled granite mountains', dot: 'bg-[#A8A29E]' },
  'Skyline Ridge': { desc: 'Highest cloud-piercing peaks', dot: 'bg-[#E2E8F0]' },
  'Only Plains': { desc: 'Vast empty rolling grass plains (5k–9k wide)', dot: 'bg-[#5B9A47]' },
};

const TIME_OPTIONS: Array<{
  id: TimePreset;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'day',
    label: 'day',
    desc: 'Bright midday sun',
    icon: <Sun className="w-3.5 h-3.5 text-[#F2C94C]" />,
  },
  {
    id: 'sunrise',
    label: 'sunrise',
    desc: 'Warm golden morning horizon',
    icon: <Sunrise className="w-3.5 h-3.5 text-[#F2994A]" />,
  },
  {
    id: 'night',
    label: 'night',
    desc: 'Moonlit starry evening',
    icon: <Moon className="w-3.5 h-3.5 text-[#90B4F8]" />,
  },
  {
    id: 'midnight',
    label: 'midnight',
    desc: 'Deep starry midnight sky',
    icon: <Moon className="w-3.5 h-3.5 text-[#6D7FA6]" />,
  },
];

const WEATHER_OPTIONS: Array<{
  id: WeatherType;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'clear',
    label: 'clear',
    desc: 'Clear skies & bright sun',
    icon: <Sun className="w-3.5 h-3.5 text-[#F2C94C]" />,
  },
  {
    id: 'rain',
    label: 'rain',
    desc: 'Falling rain & overcast clouds',
    icon: <CloudRain className="w-3.5 h-3.5 text-[#7AB8F5]" />,
  },
  {
    id: 'thunder',
    label: 'thunder',
    desc: 'Storm rain, lightning & thunder',
    icon: <CloudLightning className="w-3.5 h-3.5 text-[#E5C95F]" />,
  },
];

const SETTLEMENT_OPTIONS: Array<{
  id: SettlementType;
  label: string;
  desc: string;
  dot: string;
}> = [
  {
    id: 'village',
    label: 'Village',
    desc: 'Large timber houses, forge, farm & well',
    dot: 'bg-[#D6A656]',
  },
  {
    id: 'modern_village',
    label: 'Modern Village',
    desc: 'Giant glass villas, pools, decks & boulevards',
    dot: 'bg-[#38BDF8]',
  },
  {
    id: 'castle',
    label: 'Medieval Castle',
    desc: 'Stone keep, watchtowers, courtyard & gate',
    dot: 'bg-[#949CA8]',
  },
  {
    id: 'windmill',
    label: 'Medieval Windmill',
    desc: 'Timber sails, grain ring & lantern tower',
    dot: 'bg-[#E5D388]',
  },
  {
    id: 'pyramid',
    label: 'Desert Pyramid',
    desc: 'Sandstone temple, twin towers & gold shrine',
    dot: 'bg-[#E5C97A]',
  },
  {
    id: 'tower',
    label: 'Watchtower Outpost',
    desc: 'Stone lookout tower & iron bar windows',
    dot: 'bg-[#7A8496]',
  },
  {
    id: 'tavern',
    label: 'Medieval Tavern',
    desc: 'Warm timber inn with porch & barrels',
    dot: 'bg-[#B87344]',
  },
  {
    id: 'shrine',
    label: 'Ancient Shrine',
    desc: 'Mossy stone altar with emerald & amethyst',
    dot: 'bg-[#45C77B]',
  },
];

const COMMAND_LIST = [
  { cmd: '/creative', desc: 'Enable Creative mode (fly, instant break, infinite items)', hint: 'on · off' },
  { cmd: '/survival', desc: 'Switch back to Survival mode', hint: 'Survival' },
  { cmd: '/gamemode', desc: 'creative · survival', hint: 'Switch mode' },
  { cmd: '/give', desc: 'Get any block, ore, sword, armor or item', hint: 'Search all items' },
  { cmd: '/tp', desc: 'Teleport to a village, castle or biome', hint: 'Tap to pick' },
  { cmd: '/fly', desc: 'Toggle flying like Minecraft', hint: 'on · off · toggle' },
  { cmd: '/time', desc: 'day · sunrise · night · midnight', hint: 'Tap to set time' },
  { cmd: '/weather', desc: 'clear · rain · thunder', hint: 'Tap to set weather' },
];

export const CommandBar: React.FC<CommandBarProps> = ({
  isFlying,
  isCreative,
  onTeleportBiome,
  onTeleportSettlement,
  onGiveItem,
  onSetTime,
  onSetWeather,
  onToggleFly,
  onSetCreative,
  onClose,
}) => {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(t);
  }, []);

  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  const isTpStage = lower === '/tp' || lower.startsWith('/tp ');
  const isGiveStage = lower === '/give' || lower.startsWith('/give ');
  const isTimeStage = lower === '/time' || lower.startsWith('/time ');
  const isWeatherStage = lower === '/weather' || lower.startsWith('/weather ');
  const isFlyStage = lower === '/fly' || lower.startsWith('/fly ');
  const isCreativeStage = lower === '/creative' || lower.startsWith('/creative ');
  const isSurvivalStage = lower === '/survival' || lower.startsWith('/survival ');
  const isGamemodeStage = lower === '/gamemode' || lower.startsWith('/gamemode ');
  const showCommandSuggestions =
    !isTpStage &&
    !isGiveStage &&
    !isTimeStage &&
    !isWeatherStage &&
    !isFlyStage &&
    !isCreativeStage &&
    !isSurvivalStage &&
    !isGamemodeStage &&
    trimmed.startsWith('/');

  const matchingCommands = showCommandSuggestions
    ? COMMAND_LIST.filter((c) => c.cmd.startsWith(lower))
    : [];

  const tpFilter = isTpStage ? lower.slice(3).trim() : '';
  const matchingSettlements = isTpStage
    ? SETTLEMENT_OPTIONS.filter((s) =>
        tpFilter
          ? s.id.includes(tpFilter) ||
            s.label.toLowerCase().includes(tpFilter) ||
            s.desc.toLowerCase().includes(tpFilter)
          : true
      )
    : [];
  const matchingBiomes = isTpStage
    ? ALL_BIOMES.filter((b) =>
        tpFilter ? b.toLowerCase().includes(tpFilter) : true
      )
    : [];

  const giveRaw = isGiveStage ? trimmed.slice(5).trim() : '';
  const giveParts = giveRaw ? giveRaw.split(/\s+/) : [];
  const lastPartNum =
    giveParts.length > 1 && /^\d+$/.test(giveParts[giveParts.length - 1])
      ? Math.max(1, Math.min(64, parseInt(giveParts[giveParts.length - 1], 10)))
      : undefined;
  const giveQuery = (
    lastPartNum !== undefined ? giveParts.slice(0, -1).join(' ') : giveRaw
  ).toLowerCase();
  const matchingItems = isGiveStage
    ? ALL_ITEM_IDS.filter((id) => {
        if (!giveQuery) return true;
        const def = ITEM_DEFS[id];
        return (
          id.includes(giveQuery) ||
          def.name.toLowerCase().includes(giveQuery) ||
          def.category.toLowerCase().includes(giveQuery)
        );
      }).slice(0, 60)
    : [];

  const timeFilter = isTimeStage ? lower.slice(5).trim() : '';
  const matchingTimes = isTimeStage
    ? TIME_OPTIONS.filter((o) =>
        timeFilter ? o.label.includes(timeFilter) : true
      )
    : [];

  const weatherFilter = isWeatherStage ? lower.slice(8).trim() : '';
  const matchingWeathers = isWeatherStage
    ? WEATHER_OPTIONS.filter((o) =>
        weatherFilter ? o.label.includes(weatherFilter) : true
      )
    : [];

  const flyFilter = isFlyStage ? lower.slice(4).trim() : '';
  const flyOptions = [
    { id: 'on', label: 'on', desc: 'Enable flying (double-tap Jump to land/take off)', state: true },
    { id: 'off', label: 'off', desc: 'Disable flying and return to walking', state: false },
  ];
  const matchingFlyOptions = isFlyStage
    ? flyOptions.filter((o) => (flyFilter ? o.label.includes(flyFilter) : true))
    : [];

  const creativeFilter = isCreativeStage ? lower.slice(9).trim() : '';
  const gamemodeFilter = isGamemodeStage ? lower.slice(9).trim() : '';
  const gamemodeOptions = [
    {
      id: 'creative',
      label: 'creative',
      desc: 'Fly, instant break, infinite items & all-item Bag catalog',
      state: true,
    },
    {
      id: 'survival',
      label: 'survival',
      desc: 'Health, hunger, drowning, normal mining & crafting',
      state: false,
    },
  ];
  const matchingCreativeOptions = isCreativeStage
    ? [
        { id: 'on', label: 'on', desc: 'Enable Creative mode', state: true },
        { id: 'off', label: 'off', desc: 'Return to Survival mode', state: false },
      ].filter((o) => (creativeFilter ? o.label.includes(creativeFilter) : true))
    : [];
  const matchingGamemodeOptions = isGamemodeStage
    ? gamemodeOptions.filter((o) =>
        gamemodeFilter ? o.label.includes(gamemodeFilter) : true
      )
    : [];

  const selectCommand = (cmd: string) => {
    if (cmd === '/creative') {
      handlePickCreative(true);
      return;
    }
    if (cmd === '/survival') {
      handlePickCreative(false);
      return;
    }
    setInput(`${cmd} `);
    inputRef.current?.focus();
  };

  const handlePickBiome = (biome: BiomeType) => {
    onTeleportBiome(biome);
    onClose();
  };

  const handlePickSettlement = (type: SettlementType) => {
    onTeleportSettlement(type);
    onClose();
  };

  const handlePickItem = (itemId: ItemId) => {
    onGiveItem(itemId, lastPartNum);
    onClose();
  };

  const handlePickTime = (preset: TimePreset) => {
    onSetTime(preset);
    onClose();
  };

  const handlePickWeather = (weather: WeatherType) => {
    onSetWeather(weather);
    onClose();
  };

  const handlePickFly = (state?: boolean) => {
    onToggleFly(state);
    onClose();
  };

  const handlePickCreative = (state?: boolean) => {
    onSetCreative(state);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showCommandSuggestions && matchingCommands.length === 1) {
      const only = matchingCommands[0].cmd;
      if (only === '/fly') {
        handlePickFly();
        return;
      }
      if (only === '/creative') {
        handlePickCreative(true);
        return;
      }
      if (only === '/survival') {
        handlePickCreative(false);
        return;
      }
      selectCommand(only);
      return;
    }
    if (isSurvivalStage) {
      handlePickCreative(false);
      return;
    }
    if (isCreativeStage) {
      if (!creativeFilter || creativeFilter === 'on' || creativeFilter === 'true' || creativeFilter === '1') {
        handlePickCreative(true);
      } else if (creativeFilter === 'off' || creativeFilter === 'false' || creativeFilter === '0') {
        handlePickCreative(false);
      } else if (creativeFilter === 'toggle') {
        handlePickCreative();
      } else if (matchingCreativeOptions.length === 1) {
        handlePickCreative(matchingCreativeOptions[0].state);
      }
      return;
    }
    if (isGamemodeStage) {
      if (
        gamemodeFilter === 'creative' ||
        gamemodeFilter === 'c' ||
        gamemodeFilter === '1'
      ) {
        handlePickCreative(true);
      } else if (
        gamemodeFilter === 'survival' ||
        gamemodeFilter === 's' ||
        gamemodeFilter === '0'
      ) {
        handlePickCreative(false);
      } else if (matchingGamemodeOptions.length === 1) {
        handlePickCreative(matchingGamemodeOptions[0].state);
      }
      return;
    }
    if (isFlyStage) {
      if (!flyFilter || flyFilter === 'toggle') {
        handlePickFly();
      } else if (flyFilter === 'on' || flyFilter === 'true' || flyFilter === '1') {
        handlePickFly(true);
      } else if (flyFilter === 'off' || flyFilter === 'false' || flyFilter === '0') {
        handlePickFly(false);
      } else if (matchingFlyOptions.length === 1) {
        handlePickFly(matchingFlyOptions[0].state);
      }
      return;
    }
    if (isGiveStage && matchingItems.length > 0) {
      const exact = matchingItems.find(
        (id) => id === giveQuery || ITEM_DEFS[id].name.toLowerCase() === giveQuery
      );
      if (exact || matchingItems.length === 1) {
        handlePickItem(exact ?? matchingItems[0]);
      }
      return;
    }
    if (isTpStage) {
      const exactSettlement = matchingSettlements.find(
        (s) => s.id === tpFilter || s.label.toLowerCase() === tpFilter
      );
      if (exactSettlement) {
        handlePickSettlement(exactSettlement.id);
        return;
      }
      if (matchingSettlements.length === 1 && matchingBiomes.length === 0) {
        handlePickSettlement(matchingSettlements[0].id);
        return;
      }
      if (matchingBiomes.length > 0) {
        const exact = matchingBiomes.find((b) => b.toLowerCase() === tpFilter);
        if (exact || (matchingBiomes.length === 1 && matchingSettlements.length === 0)) {
          handlePickBiome(exact ?? matchingBiomes[0]);
        }
      }
      return;
    }
    if (isTimeStage && matchingTimes.length > 0) {
      const exact = matchingTimes.find((o) => o.id === timeFilter);
      if (exact || matchingTimes.length === 1) {
        handlePickTime((exact ?? matchingTimes[0]).id);
      }
      return;
    }
    if (isWeatherStage && matchingWeathers.length > 0) {
      const exact = matchingWeathers.find((o) => o.id === weatherFilter);
      if (exact || matchingWeathers.length === 1) {
        handlePickWeather((exact ?? matchingWeathers[0]).id);
      }
    }
  };

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col items-center justify-start bg-[#0B0D10]/45"
      style={{
        paddingTop: 'max(10px, var(--sa-top))',
        paddingLeft: 'max(12px, var(--sa-left))',
        paddingRight: 'max(12px, var(--sa-right))',
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-[#14171D]/96 border border-[#3B4252] rounded-xl shadow-2xl overflow-hidden">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 px-3 py-2 border-b border-[#282D38]"
        >
          <Terminal className="w-4 h-4 text-[#F2B138] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                onClose();
                return;
              }
              e.stopPropagation();
            }}
            placeholder="Try /creative, /survival, /give, /tp, /fly..."
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-sm font-mono text-[#F4F1EA] placeholder-[#7B8494] select-text focus:outline-none"
          />
          {!trimmed && (
            <button
              type="button"
              onClick={() => {
                setInput('/');
                inputRef.current?.focus();
              }}
              className="px-2 py-1 rounded bg-[#232833] hover:bg-[#2E3544] border border-[#3E4656] text-xs font-mono font-bold text-[#F2B138] cursor-pointer"
              title="Insert /"
            >
              /
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#232833] text-[#9BA5B4] cursor-pointer"
            aria-label="Close Command Bar"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        {/* Suggestions Dropdown */}
        {!trimmed && (
          <div className="px-3 py-2 text-[11px] text-[#8E98A8] flex items-center justify-between gap-2">
            <span>
              Type <span className="font-mono text-[#F2B138]">/</span> for /creative, /give, /tp, /fly, /time, /weather
            </span>
            <button
              type="button"
              onClick={() => {
                setInput('/');
                inputRef.current?.focus();
              }}
              className="text-[11px] font-mono text-[#7CD168] hover:underline cursor-pointer"
            >
              Show commands
            </button>
          </div>
        )}

        {showCommandSuggestions && (
          <div className="p-1.5 flex flex-col gap-1 max-h-56 overflow-y-auto">
            {matchingCommands.length > 0 ? (
              matchingCommands.map((c) => (
                <button
                  key={c.cmd}
                  type="button"
                  onClick={() => selectCommand(c.cmd)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1D222B] hover:bg-[#272E3A] border border-[#343C4B] text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#F2B138] shrink-0">
                      {c.cmd}
                    </span>
                    <span className="text-xs text-[#D6DCE5] truncate">{c.desc}</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#8E98A8] shrink-0">
                    {c.hint}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">
                Unknown command. Try{' '}
                <span className="font-mono text-[#F2B138]">/fly</span>,{' '}
                <span className="font-mono text-[#F2B138]">/tp</span>,{' '}
                <span className="font-mono text-[#F2B138]">/time</span>, or{' '}
                <span className="font-mono text-[#F2B138]">/weather</span>
              </div>
            )}
          </div>
        )}

        {isGiveStage && (
          <div className="p-1.5 flex flex-col gap-1 max-h-60 overflow-y-auto">
            <div className="px-2 pt-0.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <Package className="w-3 h-3 text-[#7CD168]" />
                <span>Give Item ({ALL_ITEM_IDS.length} items)</span>
              </div>
              {lastPartNum !== undefined && (
                <span className="text-[#F2B138]">×{lastPartNum}</span>
              )}
            </div>
            {matchingItems.length > 0 ? (
              matchingItems.map((id) => {
                const def = ITEM_DEFS[id];
                const defaultQty = lastPartNum ?? (def.maxStack === 1 ? 1 : 64);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handlePickItem(id)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#1D222B] hover:bg-[#28313F] border border-[#343C4B] hover:border-[#7CD168] text-left cursor-pointer transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-[#F4F1EA] truncate">
                        {def.name}
                      </span>
                      <span className="text-[10px] font-mono text-[#8E98A8] truncate">
                        {id}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] uppercase tracking-wider text-[#9BA5B4]">
                        {def.category}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#F2B138]">
                        ×{defaultQty}
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">
                No matching items found
              </div>
            )}
          </div>
        )}

        {isTpStage && (
          <div className="p-1.5 flex flex-col gap-1 max-h-60 overflow-y-auto">
            {matchingSettlements.length > 0 && (
              <>
                <div className="px-2 pt-0.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center gap-1.5">
                  <Castle className="w-3 h-3 text-[#F2B138]" />
                  <span>Villages & Medieval Structures</span>
                </div>
                {matchingSettlements.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handlePickSettlement(s.id)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#23201B] hover:bg-[#2F2A22] border border-[#4E4332] hover:border-[#F2B138] text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-sm ${s.dot}`} />
                      <span className="text-xs font-semibold text-[#F4F1EA]">
                        {s.label}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#B8AEA0] text-right">
                      {s.desc}
                    </span>
                  </button>
                ))}
              </>
            )}
            <div className="px-2 pt-1.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center gap-1.5">
              <Compass className="w-3 h-3 text-[#7CD168]" />
              <span>Select Biome to Teleport</span>
            </div>
            {matchingBiomes.length > 0 ? (
              matchingBiomes.map((biome) => {
                const meta = BIOME_META[biome];
                return (
                  <button
                    key={biome}
                    type="button"
                    onClick={() => handlePickBiome(biome)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1D222B] hover:bg-[#28313F] border border-[#343C4B] hover:border-[#5B9A47] text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                      <span className="text-xs font-semibold text-[#F4F1EA]">{biome}</span>
                    </div>
                    <span className="text-[11px] text-[#9BA5B4]">{meta.desc}</span>
                  </button>
                );
              })
            ) : matchingSettlements.length === 0 ? (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">No matching destination found</div>
            ) : null}
          </div>
        )}

        {isTimeStage && (
          <div className="p-1.5 flex flex-col gap-1 max-h-56 overflow-y-auto">
            <div className="px-2 pt-0.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center gap-1.5">
              <Sun className="w-3 h-3 text-[#F2B138]" />
              <span>Set Time of Day</span>
            </div>
            {matchingTimes.length > 0 ? (
              matchingTimes.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickTime(opt.id)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1D222B] hover:bg-[#28313F] border border-[#343C4B] hover:border-[#F2B138] text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    {opt.icon}
                    <span className="font-mono text-xs font-bold text-[#F4F1EA]">
                      /time {opt.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#9BA5B4]">{opt.desc}</span>
                </button>
              ))
            ) : (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">
                Try: day, sunrise, night, midnight
              </div>
            )}
          </div>
        )}

        {isWeatherStage && (
          <div className="p-1.5 flex flex-col gap-1 max-h-56 overflow-y-auto">
            <div className="px-2 pt-0.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center gap-1.5">
              <CloudRain className="w-3 h-3 text-[#7AB8F5]" />
              <span>Set Weather</span>
            </div>
            {matchingWeathers.length > 0 ? (
              matchingWeathers.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickWeather(opt.id)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1D222B] hover:bg-[#28313F] border border-[#343C4B] hover:border-[#7AB8F5] text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    {opt.icon}
                    <span className="font-mono text-xs font-bold text-[#F4F1EA]">
                      /weather {opt.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#9BA5B4]">{opt.desc}</span>
                </button>
              ))
            ) : (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">
                Try: clear, rain, thunder
              </div>
            )}
          </div>
        )}
        {isFlyStage && (
          <div className="p-1.5 flex flex-col gap-1 max-h-56 overflow-y-auto">
            <div className="px-2 pt-0.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <Feather className="w-3 h-3 text-[#74D4FF]" />
                <span>Flight Mode</span>
              </div>
              <span className={isFlying ? 'text-[#74D4FF]' : 'text-[#8E98A8]'}>
                Currently {isFlying ? 'ON' : 'OFF'}
              </span>
            </div>
            {matchingFlyOptions.length > 0 ? (
              matchingFlyOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickFly(opt.state)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1D222B] hover:bg-[#28313F] border text-left cursor-pointer transition-colors ${
                    isFlying === opt.state
                      ? 'border-[#74D4FF]'
                      : 'border-[#343C4B] hover:border-[#74D4FF]'
                  }`}
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <Feather
                      className={`w-3.5 h-3.5 ${
                        opt.state ? 'text-[#74D4FF]' : 'text-[#9BA5B4]'
                      }`}
                    />
                    <span className="font-mono text-xs font-bold text-[#F4F1EA]">
                      /fly {opt.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#9BA5B4] text-right">
                    {opt.desc}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">
                Try: /fly, /fly on, /fly off
              </div>
            )}
          </div>
        )}
        {(isCreativeStage || isGamemodeStage || isSurvivalStage) && (
          <div className="p-1.5 flex flex-col gap-1 max-h-56 overflow-y-auto">
            <div className="px-2 pt-0.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-[#FFE536]" />
                <span>Game Mode</span>
              </div>
              <span className={isCreative ? 'text-[#FFE536]' : 'text-[#7CD168]'}>
                Currently {isCreative ? 'CREATIVE' : 'SURVIVAL'}
              </span>
            </div>
            {(isCreativeStage ? matchingCreativeOptions : gamemodeOptions).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handlePickCreative(opt.state)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1D222B] hover:bg-[#28313F] border text-left cursor-pointer transition-colors ${
                  isCreative === opt.state
                    ? 'border-[#FFE536]'
                    : 'border-[#343C4B] hover:border-[#FFE536]'
                }`}
              >
                <div className="flex items-center gap-2 shrink-0">
                  <Sparkles
                    className={`w-3.5 h-3.5 ${
                      opt.state ? 'text-[#FFE536]' : 'text-[#7CD168]'
                    }`}
                  />
                  <span className="font-mono text-xs font-bold text-[#F4F1EA]">
                    {isCreativeStage ? `/creative ${opt.label}` : `/gamemode ${opt.label}`}
                  </span>
                </div>
                <span className="text-[11px] text-[#9BA5B4] text-right">
                  {opt.desc}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
