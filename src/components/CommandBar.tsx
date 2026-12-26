import React, { useEffect, useRef, useState } from 'react';
import {
  CloudLightning,
  CloudRain,
  Compass,
  Feather,
  Moon,
  Sun,
  Sunrise,
  Terminal,
  X,
} from 'lucide-react';
import { ALL_BIOMES, BiomeType, TimePreset, WeatherType } from '../game/types';

interface CommandBarProps {
  isFlying: boolean;
  onTeleportBiome: (biome: BiomeType) => void;
  onSetTime: (preset: TimePreset) => void;
  onSetWeather: (weather: WeatherType) => void;
  onToggleFly: (forceState?: boolean) => void;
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
  Jungle: { desc: 'Towering trees & dense canopy', dot: 'bg-[#2E7D32]' },
  Mountain: { desc: 'Towering stone peaks only', dot: 'bg-[#949CA8]' },
  Herobrine: { desc: 'Leafless oak woods', dot: 'bg-[#E5E7EB]' },
  'Sandy Cove': { desc: 'Warm sand & clear water', dot: 'bg-[#D9C789]' },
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

const COMMAND_LIST = [
  { cmd: '/fly', desc: 'Toggle flying like Minecraft', hint: 'on · off · toggle' },
  { cmd: '/tp', desc: 'Teleport to a biome', hint: 'Tap to pick biome' },
  { cmd: '/time', desc: 'day · sunrise · night · midnight', hint: 'Tap to set time' },
  { cmd: '/weather', desc: 'clear · rain · thunder', hint: 'Tap to set weather' },
];

export const CommandBar: React.FC<CommandBarProps> = ({
  isFlying,
  onTeleportBiome,
  onSetTime,
  onSetWeather,
  onToggleFly,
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
  const isTimeStage = lower === '/time' || lower.startsWith('/time ');
  const isWeatherStage = lower === '/weather' || lower.startsWith('/weather ');
  const isFlyStage = lower === '/fly' || lower.startsWith('/fly ');
  const showCommandSuggestions =
    !isTpStage && !isTimeStage && !isWeatherStage && !isFlyStage && trimmed.startsWith('/');

  const matchingCommands = showCommandSuggestions
    ? COMMAND_LIST.filter((c) => c.cmd.startsWith(lower))
    : [];

  const biomeFilter = isTpStage ? lower.slice(3).trim() : '';
  const matchingBiomes = isTpStage
    ? ALL_BIOMES.filter((b) =>
        biomeFilter ? b.toLowerCase().includes(biomeFilter) : true
      )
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

  const selectCommand = (cmd: string) => {
    setInput(`${cmd} `);
    inputRef.current?.focus();
  };

  const handlePickBiome = (biome: BiomeType) => {
    onTeleportBiome(biome);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showCommandSuggestions && matchingCommands.length === 1) {
      if (matchingCommands[0].cmd === '/fly') {
        handlePickFly();
        return;
      }
      selectCommand(matchingCommands[0].cmd);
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
    if (isTpStage && matchingBiomes.length > 0) {
      const exact = matchingBiomes.find(
        (b) => b.toLowerCase() === biomeFilter
      );
      if (exact || matchingBiomes.length === 1) {
        handlePickBiome(exact ?? matchingBiomes[0]);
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
              }
            }}
            placeholder="Try /fly, /tp, /time day, /weather rain..."
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-sm font-mono text-[#F4F1EA] placeholder-[#7B8494] focus:outline-none"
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
              Type <span className="font-mono text-[#F2B138]">/</span> for /fly, /tp, /time, /weather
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

        {isTpStage && (
          <div className="p-1.5 flex flex-col gap-1 max-h-56 overflow-y-auto">
            <div className="px-2 pt-0.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center gap-1.5">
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
            ) : (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">No matching biome found</div>
            )}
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
      </div>
    </div>
  );
};
