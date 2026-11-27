import React, { useState } from 'react';
import {
  Award,
  Check,
  Moon,
  Play,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onSaveWorld: () => Promise<void>;
  onOpenSettings: () => void;
  onRestart: () => void;
  onContinueEndless: () => void;
  onToggleMute: () => void;
  onReturnTitle: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  onResume,
  onSaveWorld,
  onOpenSettings,
  onRestart,
  onContinueEndless,
  onToggleMute,
  onReturnTitle,
}) => {
  const [justSaved, setJustSaved] = useState(false);

  const handleSave = async () => {
    await onSaveWorld();
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  if (hud.mode === 'paused') {
    return (
      <div className="fixed inset-0 z-30 bg-[#0B0D10]/74 flex items-center justify-center p-2.5 sm:p-4">
        <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto bg-[#161920] border-2 border-[#39404E] rounded-xl p-4 sm:p-5 shadow-2xl">
          <h2 className="text-base sm:text-lg font-bold text-[#F4F1EA] mb-0.5">
            {hud.worldName} — Paused
          </h2>
          <p className="text-xs text-[#9BA5B4] mb-3.5 font-mono tabular-nums">
            Seed #{hud.seed} · {hud.biomeName} · XYZ ({hud.playerCoords.join(', ')})
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onResume}
              className="sm:col-span-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#F2B138] hover:bg-[#F7C25B] text-[#121418] font-bold text-sm cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Resume Valley</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#222E25] hover:bg-[#2B3D30] border border-[#4B7447] text-[#B6ECA8] text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {justSaved ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>World Saved</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save World Now</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#222630] hover:bg-[#2C3240] border border-[#383F4D] text-[#E4E8EE] text-xs sm:text-sm font-medium cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#F2B138]" />
              <span>Graphics &amp; FPS</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#222630] hover:bg-[#2C3240] border border-[#383F4D] text-[#E4E8EE] text-xs sm:text-sm font-medium cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{hud.muted ? 'Sound: Muted' : 'Sound: Active'}</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#222630] hover:bg-[#2C3240] border border-[#383F4D] text-[#E4E8EE] text-xs sm:text-sm font-medium cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>New Valley Seed</span>
            </button>

            <button
              type="button"
              onClick={onReturnTitle}
              className="sm:col-span-2 py-2 px-4 rounded-lg text-xs font-mono text-[#9BA5B4] hover:text-[#F4F1EA] cursor-pointer"
            >
              Save &amp; Back to Title Screen
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.mode === 'victory') {
    return (
      <div className="fixed inset-0 z-30 bg-[#0B0D10]/74 flex items-center justify-center p-3 sm:p-4">
        <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#161920] border-2 border-[#5B9A47] rounded-xl p-4 sm:p-6 shadow-2xl">
          <div className="flex items-center gap-2.5 text-[#7CD168] mb-2">
            <Award className="w-6 h-6" />
            <span className="text-xs font-mono uppercase tracking-widest">
              Refuge Complete Before Dusk
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-[#F4F1EA] mb-2">
            Valley Conquered
          </h2>
          <p className="text-sm text-[#C7CED8] mb-5 leading-relaxed">
            You gathered timber and stone, crafted essential gear, and built your
            refuge with{' '}
            <span className="font-mono font-bold text-[#F2B138] tabular-nums">
              {hud.secondsRemaining}s
            </span>{' '}
            of daylight to spare.
          </p>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onContinueEndless}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#5B9A47] hover:bg-[#69AD53] text-white font-bold text-sm cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Continue in Unlimited Sandbox</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#222630] hover:bg-[#2C3240] border border-[#383F4D] text-[#E4E8EE] text-sm font-medium cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Play New Valley Challenge</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.mode === 'dusk') {
    const g = hud.goals;
    return (
      <div className="fixed inset-0 z-30 bg-[#0B0D10]/78 flex items-center justify-center p-3 sm:p-4">
        <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#161920] border-2 border-[#D97B43] rounded-xl p-4 sm:p-6 shadow-2xl">
          <div className="flex items-center gap-2.5 text-[#F29C50] mb-2">
            <Moon className="w-5 h-5" />
            <span className="text-xs font-mono uppercase tracking-widest">
              Dusk Has Fallen
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-[#F4F1EA] mb-2">
            Daylight Expired
          </h2>
          <p className="text-sm text-[#C7CED8] mb-4 leading-relaxed">
            Twilight settled over the valley before all shelter milestones were
            finished. Retry the challenge or keep building freely in Unlimited Sandbox.
          </p>

          <div className="grid grid-cols-2 gap-2 mb-5 text-xs font-mono bg-[#101318] border border-[#2B313D] rounded-lg p-3 tabular-nums">
            <div>Logs: {g.logsGathered}/{g.logsTarget}</div>
            <div>Stone: {g.stoneMined}/{g.stoneTarget}</div>
            <div>Crafted: {g.itemsCrafted}/{g.craftTarget}</div>
            <div>Placed: {g.shelterPlaced}/{g.shelterTarget}</div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#F2B138] hover:bg-[#F7C25B] text-[#121418] font-bold text-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry Dusk Challenge</span>
            </button>
            <button
              type="button"
              onClick={onContinueEndless}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#222630] hover:bg-[#2C3240] border border-[#383F4D] text-[#E4E8EE] text-sm font-medium cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Keep Building (Unlimited Mode)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
