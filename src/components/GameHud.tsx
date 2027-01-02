import React, { useState } from 'react';
import {
  Backpack,
  Check,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Eye,
  Feather,
  Gamepad2,
  Hammer,
  Moon,
  Pause,
  Play,
  Shield,
  SlidersHorizontal,
  Smile,
  Sun,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HudSnapshot, ITEM_DEFS } from '../game/types';
import { SlotCell } from './SlotCell';

interface GameHudProps {
  hud: HudSnapshot;
  touchControlsEnabled: boolean;
  compactHeight: boolean;
  showPovButton: boolean;
  showEmoteButton: boolean;
  showBbsButton: boolean;
  showBuilderButton: boolean;
  bbsPlaying: boolean;
  bbsHasProjects: boolean;
  onCyclePov: () => void;
  onOpenEmotes: () => void;
  onToggleTouchControls: () => void;
  onOpenSettings: () => void;
  onOpenCommandBar: () => void;
  onOpenStudio: () => void;
  onOpenBuilder?: () => void;
  onTogglePlayAnimation: () => void;
  onSelectHotbar: (idx: number) => void;
  onDropItem: (entireStack?: boolean) => void;
  onOpenInventory: () => void;
  onPause: () => void;
  onToggleMute: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  touchControlsEnabled,
  compactHeight,
  showPovButton,
  showEmoteButton,
  showBbsButton,
  showBuilderButton,
  bbsPlaying,
  bbsHasProjects,
  onCyclePov,
  onOpenEmotes,
  onToggleTouchControls,
  onOpenSettings,
  onOpenCommandBar,
  onOpenStudio,
  onOpenBuilder,
  onTogglePlayAnimation,
  onSelectHotbar,
  onDropItem,
  onOpenInventory,
  onPause,
  onToggleMute,
}) => {
  const [goalsExpanded, setGoalsExpanded] = useState(
    () => !touchControlsEnabled && !compactHeight
  );
  const heldSlot = hud.hotbar[hud.selectedHotbarIndex];
  const heldDef = heldSlot ? ITEM_DEFS[heldSlot.itemId] : null;
  const g = hud.goals;

  const isNightPhase =
    hud.timePhaseLabel === 'Night' || hud.timePhaseLabel === 'Sunset';

  const goalItems = [
    {
      label: 'Logs',
      cur: Math.min(g.logsGathered, g.logsTarget),
      target: g.logsTarget,
    },
    {
      label: 'Stone',
      cur: Math.min(g.stoneMined, g.stoneTarget),
      target: g.stoneTarget,
    },
    {
      label: 'Craft',
      cur: Math.min(g.itemsCrafted, g.craftTarget),
      target: g.craftTarget,
    },
    {
      label: 'Build',
      cur: Math.min(g.shelterPlaced, g.shelterTarget),
      target: g.shelterTarget,
    },
  ];

  const completedCount = goalItems.filter((item) => item.cur >= item.target).length;
  const useCompactSlots = touchControlsEnabled || compactHeight;

  return (
    <div
      style={{
        paddingTop: 'max(8px, var(--sa-top))',
        paddingBottom: 'max(8px, var(--sa-bottom))',
        paddingLeft: 'max(10px, var(--sa-left))',
        paddingRight: 'max(10px, var(--sa-right))',
      }}
      className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between"
    >
      {/* Spyglass Telescope Vignette Overlay */}
      {hud.spyglassActive && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, transparent 28%, rgba(12, 10, 6, 0.92) 48%, rgba(0, 0, 0, 0.98) 70%)',
          }}
        >
          <div className="absolute left-1/2 top-1/2 h-[58vmin] w-[58vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-amber-500/70 shadow-[0_0_40px_rgba(0,0,0,0.9)]" />
        </div>
      )}

      {/* Boss Health Bar */}
      {hud.activeBoss && (
        <div className="pointer-events-none fixed left-1/2 top-3 z-20 w-[min(420px,82vw)] -translate-x-1/2">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-white drop-shadow">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: hud.activeBoss.color }}
              />
              {hud.activeBoss.name}
              {hud.activeBoss.phase2 && (
                <span className="rounded bg-red-600/80 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                  PHASE 2
                </span>
              )}
            </span>
            <span className="font-mono text-[10px] text-slate-200">
              {Math.max(0, Math.round(hud.activeBoss.hp))}/{hud.activeBoss.maxHp}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full border border-white/30 bg-black/70 shadow-lg">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100))}%`,
                background: hud.activeBoss.phase2
                  ? 'linear-gradient(90deg, #DC2626, #F97316, #FACC15)'
                  : `linear-gradient(90deg, ${hud.activeBoss.color}, #facc15)`,
              }}
            />
          </div>
        </div>
      )}

      {/* Active Potion Effect Timers */}
      {hud.activeEffects && hud.activeEffects.length > 0 && (
        <div className="pointer-events-none fixed right-3 top-16 z-20 flex flex-col gap-1.5">
          {hud.activeEffects.map((ef) => (
            <div
              key={ef.id}
              className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#121418]/88 px-2.5 py-1 text-[11px] font-semibold text-white shadow"
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ef.color }} />
              <span>{ef.label}</span>
              <span className="font-mono text-[10px] text-slate-300">{ef.seconds}s</span>
            </div>
          ))}
        </div>
      )}

      {/* Fishing Bite & Vehicle Dismount Prompts */}
      {(hud.fishingBite || hud.ridingVehicle) && (
        <div className="pointer-events-none fixed bottom-28 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {hud.fishingBite && (
            <div className="rounded-full border border-amber-300/70 bg-slate-900/90 px-3 py-1 text-xs font-bold text-amber-200 shadow-lg">
              Fish bite! Right-click to reel in!
            </div>
          )}
          {hud.ridingVehicle && (
            <div className="rounded-full border border-emerald-300/60 bg-slate-900/88 px-3 py-1 text-xs font-bold text-emerald-200 shadow-lg">
              Riding {hud.ridingVehicle === 'boat' ? 'Boat' : 'Minecart'} · Right-click to dismount
            </div>
          )}
        </div>
      )}

      {/* Shield Blocking Indicator */}
      {hud.shieldBlocking && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-20 -translate-x-1/2 flex items-center gap-1.5 rounded-full border border-sky-300/60 bg-slate-900/85 px-3 py-1 text-xs font-bold text-sky-200 shadow-lg">
          <Shield className="h-3.5 w-3.5 text-sky-300" />
          Shield Raised
        </div>
      )}

      {/* Top row: Challenge Status & Coords (Top-Left) & Minimal Action Buttons (Top-Right) */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="pointer-events-auto bg-[#121418]/86 border border-[#303642] rounded-lg px-2.5 py-1.5 @3xl:px-3.5 @3xl:py-2 min-w-[156px] @3xl:min-w-[205px]">
          <button
            type="button"
            onClick={() => setGoalsExpanded((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-[11px] @3xl:text-xs font-semibold text-[#F4F1EA]">
              {isNightPhase ? (
                <Moon className="w-3.5 h-3.5 text-[#9DB8F2]" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[#F2B138]" />
              )}
              <span>{hud.timePhaseLabel}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {hud.isCreative && (
                <span className="text-[10px] @3xl:text-[11px] font-mono font-bold text-[#FFE536]">
                  CREATIVE
                </span>
              )}
              {hud.isFlying && (
                <span className="inline-flex items-center gap-0.5 text-[10px] @3xl:text-[11px] font-mono font-bold text-[#74D4FF]">
                  <Feather className="w-3 h-3" />
                  FLY
                </span>
              )}
              {hud.isSprinting && !hud.isFlying && (
                <span className="text-[10px] font-mono font-bold text-[#FFE536]">
                  SPRINT
                </span>
              )}
              {hud.isUnderwater && (
                <span className="text-[10px] font-mono font-bold text-[#56D8FF]">
                  WATER
                </span>
              )}
              {hud.inNether && (
                <span className="text-[10px] font-mono font-bold text-[#FF7B47]">
                  NETHER
                </span>
              )}
              {hud.armorDefense > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[10px] @3xl:text-[11px] font-mono font-bold text-[#4CE0D2] tabular-nums">
                  <Shield className="w-3 h-3" />
                  {hud.armorDefense}
                </span>
              )}
              {!hud.endlessMode && !hud.isCreative && (
                <span className="text-[#9BA5B4]">
                  {goalsExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </span>
              )}
            </div>
          </button>

          <div className="flex items-center justify-between gap-2 text-[10px] @3xl:text-[11px] font-mono text-[#9BA5B4] mt-0.5 tabular-nums">
            <span>{hud.biomeName}</span>
            <span className="text-[#7E8899]">
              {hud.playerCoords[0]},{hud.playerCoords[1]},{hud.playerCoords[2]}
            </span>
          </div>

          {!hud.endlessMode && !hud.isCreative && !goalsExpanded && (
            <div className="text-[10px] font-mono text-[#7CD168] mt-0.5 tabular-nums">
              Goals: {completedCount}/4
            </div>
          )}

          {!hud.endlessMode && !hud.isCreative && goalsExpanded && (
            <div className="grid grid-cols-2 @3xl:grid-cols-1 gap-x-3 gap-y-1 mt-1.5 pt-1.5 border-t border-[#282D37]">
              {goalItems.map((item) => {
                const done = item.cur >= item.target;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-1.5 text-[10px] @3xl:text-[11px]"
                  >
                    <span
                      className={`flex items-center gap-1 ${
                        done ? 'text-[#7CD168]' : 'text-[#D2D7E0]'
                      }`}
                    >
                      <span
                        className={`w-3 h-3 rounded-sm flex items-center justify-center border ${
                          done
                            ? 'bg-[#2B4E24] border-[#5B9A47]'
                            : 'bg-[#1A1D24] border-[#3B4250]'
                        }`}
                      >
                        {done && <Check className="w-2 h-2 text-[#7CD168]" />}
                      </span>
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-[#9BA5B4]">
                      {item.cur}/{item.target}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top-Right Compact Utility Cluster */}
        <div className="pointer-events-auto flex items-center gap-1.5 @3xl:gap-2">
          {showPovButton && (
            <button
              type="button"
              onClick={onCyclePov}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors ${
                hud.povMode !== 'first'
                  ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                  : 'bg-[#121418]/86 hover:bg-[#1E222A] border-[#343A46] text-[#F4F1EA]'
              }`}
              title="Switch Camera Perspective (F5)"
            >
              <Eye className="w-4 h-4" />
              <span>
                {hud.povMode === 'first'
                  ? '1P'
                  : hud.povMode === 'third_back'
                    ? '3P'
                    : 'Front'}
              </span>
            </button>
          )}

          {showEmoteButton && (
            <button
              type="button"
              onClick={onOpenEmotes}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors bg-[#2C2514]/92 hover:bg-[#3F341A] border-[#F5D76E]/80 text-[#FFE894]"
              title="Open Emote Wheel (B)"
            >
              <Smile className="w-4 h-4" />
              <span className="hidden @xl:inline">Emote</span>
            </button>
          )}

          {showBbsButton && (
            <>
              <button
                type="button"
                onClick={onTogglePlayAnimation}
                className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  bbsPlaying
                    ? 'bg-[#243622] border-[#5B9A47] text-[#9AF082]'
                    : bbsHasProjects
                      ? 'bg-[#121418]/86 hover:bg-[#1E222A] border-[#5B9A47]/75 text-[#8DE276]'
                      : 'bg-[#121418]/86 hover:bg-[#1E222A] border-[#343A46] text-[#9BA5B4]'
                }`}
                title={bbsPlaying ? 'Pause Studio Animation' : 'Play Studio Animation'}
              >
                {bbsPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span className="hidden @xl:inline">{bbsPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenStudio}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#2C2518] hover:bg-[#3A301F] border border-[#F2B138]/80 text-xs font-semibold text-[#F2B138] cursor-pointer transition-colors"
                title="Blockbuster / BBS Studio"
              >
                <Clapperboard className="w-4 h-4" />
                <span className="hidden @xl:inline">Studio</span>
              </button>
            </>
          )}

          {showBuilderButton && onOpenBuilder && (
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#162533] hover:bg-[#1E3346] border border-sky-400/75 text-xs font-semibold text-sky-200 cursor-pointer transition-colors"
              title="Builder Studio (FreeCam & 3D Gizmos)"
            >
              <Hammer className="w-4 h-4 text-sky-300" />
              <span className="hidden @xl:inline">Build</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCommandBar}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#121418]/86 hover:bg-[#1E222A] border border-[#343A46] text-xs font-mono font-bold text-[#F2B138] cursor-pointer transition-colors"
            title="Command Bar (/)"
          >
            <Terminal className="w-4 h-4" />
            <span>/</span>
          </button>

          <button
            type="button"
            onClick={onOpenInventory}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 @3xl:px-3 rounded-lg bg-[#121418]/86 hover:bg-[#1E222A] border border-[#343A46] text-xs font-semibold text-[#F4F1EA] cursor-pointer transition-colors"
            title="Open Bag & Crafting (E)"
          >
            <Backpack className="w-4 h-4 text-[#F2B138]" />
            <span className="hidden @xl:inline">Bag [E]</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 rounded-lg bg-[#121418]/86 hover:bg-[#1E222A] border border-[#343A46] text-[#E4E8EE] cursor-pointer transition-colors"
            title="Render Distance & Performance Settings"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTouchControls}
            className={`p-2 rounded-lg border cursor-pointer transition-colors ${
              touchControlsEnabled
                ? 'bg-[#2A3328] border-[#5B9A47] text-[#8DE276]'
                : 'bg-[#121418]/86 hover:bg-[#1E222A] border-[#343A46] text-[#9BA5B4]'
            }`}
            title="Toggle On-Screen Touch Controls"
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg bg-[#121418]/86 hover:bg-[#1E222A] border border-[#343A46] text-[#E4E8EE] cursor-pointer transition-colors"
            title={hud.muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
          >
            {hud.muted ? (
              <VolumeX className="w-4 h-4 text-[#9BA5B4]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#F4F1EA]" />
            )}
          </button>

          <button
            type="button"
            onClick={onPause}
            className="p-2 rounded-lg bg-[#121418]/86 hover:bg-[#1E222A] border border-[#343A46] text-[#E4E8EE] cursor-pointer transition-colors"
            title="Pause (Esc)"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Top-center Toast Banner */}
      {hud.statusToast && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-20 px-3 py-1.5 rounded-lg bg-[#121418]/92 border border-[#F2B138]/60 text-xs font-medium text-[#F4F1EA] shadow-lg whitespace-nowrap">
          {hud.statusToast}
        </div>
      )}

      {/* Center Crosshair + Target Block Tooltip */}
      <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
        <div className="relative w-5 h-5 flex items-center justify-center">
          <div className="w-3.5 h-0.5 bg-white/90 shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <div className="absolute w-0.5 h-3.5 bg-white/90 shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {hud.targetBlockName && (
          <div className="mt-4 flex flex-col items-center gap-1">
            <span className="px-2 py-0.5 rounded bg-[#121418]/80 text-[10px] @3xl:text-[11px] font-mono text-[#E8ECF2]">
              {hud.targetBlockName === 'Crafting Table'
                ? touchControlsEnabled
                  ? 'Crafting Table · Tap Place to Craft'
                  : 'Crafting Table · Right-Click to Craft'
                : hud.targetBlockName === 'Storage Chest'
                  ? touchControlsEnabled
                    ? 'Chest · Tap Place to Open'
                    : 'Chest · Right-Click to Open'
                  : hud.targetBlockName === 'Wool Bed'
                    ? touchControlsEnabled
                      ? 'Bed · Tap Place to Sleep'
                      : 'Bed · Right-Click to Sleep'
                    : hud.targetBlockName}
            </span>
            {hud.targetBreakProgress > 0.02 && (
              <div className="w-20 h-1 rounded-full bg-[#1B1E24] overflow-hidden border border-[#343A46]">
                <div
                  className="h-full bg-[#F2B138]"
                  style={{ width: `${Math.round(hud.targetBreakProgress * 100)}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom-Center Health Hearts, Hunger Drumsticks & 9-Slot Hotbar */}
      <div className="flex flex-col items-center gap-1">
        <div className="h-4 @3xl:h-5 flex items-center">
          {heldDef && (
            <span className="px-2 py-0.5 rounded bg-[#121418]/85 border border-[#2C313B] text-[10px] @3xl:text-xs font-medium text-[#F4F1EA]">
              {heldDef.name}
            </span>
          )}
        </div>

        {/* Classic Minecraft Oxygen Bubbles (visible underwater or refilling in Survival) */}
        {!hud.isCreative && (hud.isUnderwater || hud.air < hud.maxAir) && (
          <div className="flex w-full max-w-[330px] justify-end px-1 -mb-0.5">
            <div className="flex items-center gap-0.5 flex-row-reverse" aria-label={`Air ${hud.air}/${hud.maxAir}`}>
              {Array.from({ length: hud.maxAir }, (_, i) => {
                const full = i < hud.air;
                return (
                  <svg
                    key={i}
                    viewBox="0 0 9 9"
                    className={`w-3.5 h-3.5 @3xl:w-4 @3xl:h-4 drop-shadow-[0_1px_0_rgba(0,0,0,0.9)] ${
                      full ? '' : 'opacity-30'
                    }`}
                  >
                    {full ? (
                      <>
                        <circle cx="4.5" cy="4.5" r="3.4" fill="#1E5EA8" stroke="#0C2240" strokeWidth="1" />
                        <circle cx="4.5" cy="4.5" r="2.2" fill="#4DB8FF" />
                        <rect x="3" y="2.6" width="1.4" height="1.4" fill="#FFFFFF" />
                      </>
                    ) : (
                      <circle cx="4.5" cy="4.5" r="2.8" fill="none" stroke="#9BD6FF" strokeWidth="0.9" strokeDasharray="1.5 1.5" />
                    )}
                  </svg>
                );
              })}
            </div>
          </div>
        )}

        {/* Classic Minecraft Health & Hunger Bars (hidden in Creative Mode) */}
        {!hud.isCreative && (
          <div className="flex items-center justify-between gap-4 px-1">
            {/* Health Hearts (0..20) */}
            <div className="flex items-center gap-0.5" aria-label={`Health ${hud.health}/${hud.maxHealth}`}>
              {Array.from({ length: 10 }, (_, i) => {
                const val = hud.health - i * 2;
                const state = val >= 2 ? 'full' : val === 1 ? 'half' : 'empty';
                return (
                  <svg key={i} viewBox="0 0 9 9" className="w-3.5 h-3.5 @3xl:w-4 @3xl:h-4 drop-shadow-[0_1px_0_rgba(0,0,0,0.9)]">
                    <path
                      d="M1 2h2V1h1v1h1V1h1v1h2v3H7v1H6v1H5v1H4V7H3V6H2V5H1V2z"
                      fill="#1E1E1E"
                    />
                    {state === 'full' && (
                      <path
                        d="M2 2h1v1h2V2h1v1h1v2H6v1H5v1H4V6H3V5H2V2z"
                        fill="#E52626"
                      />
                    )}
                    {state === 'half' && (
                      <path d="M2 2h1v1h1.5v4H4V6H3V5H2V2z" fill="#E52626" />
                    )}
                    {state !== 'empty' && (
                      <rect x="2" y="2" width="1" height="1" fill="#FFB0B0" />
                    )}
                  </svg>
                );
              })}
            </div>

            {/* Hunger Drumsticks (0..20) */}
            <div className="flex items-center gap-0.5 flex-row-reverse" aria-label={`Hunger ${hud.hunger}/${hud.maxHunger}`}>
              {Array.from({ length: 10 }, (_, i) => {
                const val = hud.hunger - i * 2;
                const state = val >= 2 ? 'full' : val === 1 ? 'half' : 'empty';
                return (
                  <svg key={i} viewBox="0 0 9 9" className="w-3.5 h-3.5 @3xl:w-4 @3xl:h-4 drop-shadow-[0_1px_0_rgba(0,0,0,0.9)]">
                    <path
                      d="M4 1h3v1h1v3H7v1H5v1H3v1H2V7H1V6h1V5h1V3h1V1z"
                      fill="#1E1E1E"
                    />
                    <rect x="2" y="6" width="1" height="1" fill="#E8DCC8" />
                    {state === 'full' && (
                      <path d="M4 2h3v3H5v1H4V5H3V3h1V2z" fill="#B86B27" />
                    )}
                    {state === 'half' && (
                      <path d="M4 2h1.5v4H4V5H3V3h1V2z" fill="#B86B27" />
                    )}
                    {state !== 'empty' && (
                      <rect x="4" y="2" width="1" height="1" fill="#E6A15C" />
                    )}
                  </svg>
                );
              })}
            </div>
          </div>
        )}

        {/* Classic Minecraft Green XP Level Bar */}
        {!hud.isCreative && (
          <div className="relative flex w-full max-w-[330px] items-center px-1">
            <div className="h-1.5 w-full overflow-hidden rounded-sm border border-[#1E1E1E] bg-[#16191D]">
              <div
                className="h-full bg-[#7CD168] transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, Math.round((hud.xpProgress ?? 0) * 100)))}%` }}
              />
            </div>
            {(hud.xpLevel ?? 0) > 0 && (
              <span className="absolute left-1/2 -top-2.5 -translate-x-1/2 font-mono text-[11px] font-extrabold text-[#9AF082] drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                {hud.xpLevel}
              </span>
            )}
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="flex items-center gap-1 @3xl:gap-1.5 p-1 @3xl:p-2 rounded-xl bg-[#121418]/90 border border-[#363C48] shadow-2xl">
            {hud.hotbar.map((slot, idx) => (
              <SlotCell
                key={idx}
                slot={slot}
                selected={idx === hud.selectedHotbarIndex}
                hotkeyLabel={touchControlsEnabled ? undefined : `${idx + 1}`}
                size={useCompactSlots ? 'xs' : 'md'}
                onClick={() => onSelectHotbar(idx)}
              />
            ))}
          </div>
          <button
            type="button"
            disabled={!heldSlot}
            onClick={(e) => onDropItem(e.shiftKey)}
            onContextMenu={(e) => {
              e.preventDefault();
              if (heldSlot) onDropItem(true);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border font-mono font-bold shadow-2xl transition-colors ${
              useCompactSlots ? 'w-9 h-10 text-xs' : 'w-11 h-12 text-sm'
            } ${
              heldSlot
                ? 'bg-[#261A1A]/92 hover:bg-[#3A2222] active:scale-95 border-[#8F4343] text-[#FFADAD] cursor-pointer'
                : 'bg-[#121418]/75 border-[#2A2F3A] text-[#5C6472] cursor-default opacity-65'
            }`}
            title="Drop Held Item (Q · Shift+Q or Right-Click for stack)"
            aria-label="Drop Held Item (Q)"
          >
            <span>Q</span>
          </button>
        </div>
      </div>
    </div>
  );
};
