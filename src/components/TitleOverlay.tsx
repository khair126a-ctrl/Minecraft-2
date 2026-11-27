import React from 'react';
import {
  Compass,
  FolderOpen,
  Maximize2,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { SavedWorldSummary } from '../game/storage';

interface TitleOverlayProps {
  seed: number;
  touchMode: boolean;
  savedWorlds: SavedWorldSummary[];
  onStartNew: () => void;
  onNewSeed: () => void;
  onLoadWorld: (id: string) => void;
  onDeleteWorld: (id: string) => void;
  onOpenSettings: () => void;
  onEnterLandscape: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  seed,
  touchMode,
  savedWorlds,
  onStartNew,
  onNewSeed,
  onLoadWorld,
  onDeleteWorld,
  onOpenSettings,
  onEnterLandscape,
}) => {
  return (
    <div
      style={{
        paddingTop: 'max(12px, env(safe-area-inset-top))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
        paddingLeft: 'max(14px, env(safe-area-inset-left))',
        paddingRight: 'max(14px, env(safe-area-inset-right))',
      }}
      className="fixed inset-0 z-20 flex flex-col justify-between gap-3 overflow-y-auto pointer-events-none sm:p-8"
    >
      <div className="flex flex-col lg:flex-row items-start justify-between gap-4">
        {/* Left: Title & New Unlimited World Card */}
        <div className="w-full max-w-md lg:max-w-lg pointer-events-auto bg-[#121418]/90 border border-[#343A46] rounded-xl p-4 sm:p-6 shadow-2xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#F2B138]">
              <Compass className="w-3.5 h-3.5" />
              <span>Unlimited Multi-Biome Voxel World</span>
            </div>

            <div className="flex items-center gap-1.5">
              {touchMode && (
                <button
                  type="button"
                  onClick={onEnterLandscape}
                  title="Switch to Fullscreen Landscape"
                  className="p-1.5 rounded-lg bg-[#1E222A] hover:bg-[#282D37] border border-[#3B4250] text-[#F2B138] cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSettings}
                title="Render Distance & No-Lag Settings"
                className="p-1.5 rounded-lg bg-[#1E222A] hover:bg-[#282D37] border border-[#3B4250] text-[#E4E8EE] cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <svg
            viewBox="0 0 420 74"
            className="w-full max-w-[290px] sm:max-w-[360px] h-auto mb-2"
            aria-label="Verdant Valley"
          >
            <rect x="2" y="8" width="14" height="14" rx="2" fill="#5B9A47" />
            <rect x="2" y="22" width="14" height="14" rx="2" fill="#8B5E3C" />
            <rect x="18" y="15" width="14" height="14" rx="2" fill="#7C848E" />
            <rect x="18" y="29" width="14" height="14" rx="2" fill="#F2B138" />
            <text
              x="44"
              y="36"
              fill="#F4F1EA"
              fontSize="31"
              fontWeight="800"
              letterSpacing="1.5"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              VERDANT VALLEY
            </text>
            <text
              x="45"
              y="58"
              fill="#9BA5B4"
              fontSize="12.5"
              fontWeight="600"
              letterSpacing="2.2"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              INFINITE BIOMES · SAVE WORLDS · CRAFT
            </text>
          </svg>

          <p className="text-xs sm:text-sm text-[#C7CED8] leading-relaxed mb-3.5 sm:mb-4">
            Roam endless forests, rocky cliffs, and sandy rivers. Chop trees, mine
            ores, craft tools, and auto-save your worlds locally.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onStartNew}
              className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-lg bg-[#F2B138] hover:bg-[#F7C25B] active:translate-y-px text-[#121418] font-bold text-xs sm:text-sm tracking-wide transition-colors cursor-pointer shadow-lg"
            >
              {savedWorlds.length > 0 ? 'New Valley World' : 'Enter Valley'}
            </button>

            <button
              type="button"
              onClick={onNewSeed}
              title="Randomize terrain seed"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 sm:py-3 rounded-lg bg-[#1E222A] hover:bg-[#282D37] border border-[#3B4250] text-[#E4E8EE] text-xs font-mono transition-colors cursor-pointer tabular-nums"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#9BA5B4]" />
              <span>Seed #{seed}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 sm:py-3 rounded-lg bg-[#1E222A] hover:bg-[#282D37] border border-[#3B4250] text-[#E4E8EE] text-xs font-medium cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#F2B138]" />
              <span>Graphics</span>
            </button>
          </div>
        </div>

        {/* Saved Worlds Panel */}
        {savedWorlds.length > 0 && (
          <div className="w-full max-w-md lg:max-w-xs pointer-events-auto bg-[#121418]/90 border border-[#343A46] rounded-xl p-4 shadow-2xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#7CD168] mb-2.5">
              <FolderOpen className="w-4 h-4" />
              <span>Saved Worlds ({savedWorlds.length})</span>
            </div>

            <div className="space-y-2 max-h-[190px] lg:max-h-[260px] overflow-y-auto pr-1">
              {savedWorlds.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#1A1E25] border border-[#2D333E]"
                >
                  <button
                    type="button"
                    onClick={() => onLoadWorld(w.id)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#F4F1EA] truncate">
                      {w.name}
                    </div>
                    <div className="text-[10px] font-mono text-[#9BA5B4] tabular-nums">
                      Seed #{w.seed} · {w.modifiedChunkCount} edits ·{' '}
                      {w.endlessMode ? 'Sandbox' : 'Challenge'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onLoadWorld(w.id)}
                    className="px-2.5 py-1 rounded bg-[#5B9A47] hover:bg-[#69AD53] text-white text-[11px] font-bold cursor-pointer"
                  >
                    Play
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteWorld(w.id)}
                    title="Delete Saved World"
                    className="p-1.5 rounded bg-[#232730] hover:bg-[#3A2525] text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="self-center pointer-events-auto bg-[#121418]/86 border border-[#2D333E] rounded-lg px-3 py-1.5 text-[10px] sm:text-xs font-mono text-[#C7CED8] tracking-wide text-center">
        {touchMode
          ? 'Left Stick Move · Drag Screen Look · Mine / Place / Jump · Auto-Saves World'
          : 'WASD Move · Space Jump · LMB Mine · RMB Place · E Bag & Craft · 1-9 Slot · Esc Pause'}
      </div>
    </div>
  );
};
