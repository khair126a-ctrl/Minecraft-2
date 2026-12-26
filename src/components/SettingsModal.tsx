import React from 'react';
import { Maximize2, SlidersHorizontal, X } from 'lucide-react';
import { PerformanceSettings, ResolutionScale } from '../game/storage';

interface SettingsModalProps {
  settings: PerformanceSettings;
  onChange: (next: PerformanceSettings) => void;
  onEnterLandscape: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onEnterLandscape,
  onClose,
}) => {
  const distances = [2, 3, 4, 6, 8];
  const scales: Array<{ id: ResolutionScale; label: string }> = [
    { id: 'fast', label: 'Sharp (1x)' },
    { id: 'balanced', label: 'HD (1.5x)' },
    { id: 'high', label: 'Ultra (2x)' },
  ];

  return (
    <div
      style={{
        paddingTop: 'max(8px, var(--sa-top))',
        paddingBottom: 'max(8px, var(--sa-bottom))',
        paddingLeft: 'max(10px, var(--sa-left))',
        paddingRight: 'max(10px, var(--sa-right))',
      }}
      className="absolute inset-0 z-40 bg-[#0B0D10]/78 flex items-center justify-center p-2.5 @3xl:p-4"
    >
      <div className="w-full max-w-xl max-h-[92%] overflow-y-auto bg-[#161920] border-2 border-[#39404E] rounded-xl p-4 @3xl:p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#F2B138]" />
            <h2 className="text-sm @3xl:text-base font-bold text-[#F4F1EA] uppercase tracking-wide">
              Minecraft 2 · Performance &amp; Display
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#222630] hover:bg-[#2E3442] text-[#C7CED8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-3">
          {/* Render Distance */}
          <div className="p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-[#E4E8EE]">Render Distance</span>
              <span className="font-mono text-[#F2B138] tabular-nums">
                {settings.renderDistance} chunks ({settings.renderDistance * 16}m)
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {distances.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChange({ ...settings, renderDistance: d })}
                  className={`py-1.5 rounded-lg border text-xs font-mono cursor-pointer transition-colors tabular-nums ${
                    settings.renderDistance === d
                      ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138] font-bold'
                      : 'bg-[#1D212A] border-[#303642] text-[#C7CED8] hover:border-[#535D70]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#8B95A6] mt-1.5">
              2–3 chunks gives smooth 60fps on mobile.
            </p>
          </div>

          {/* Resolution Scale */}
          <div className="p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
            <div className="text-xs font-semibold text-[#E4E8EE] mb-2">
              Resolution Scale (Anti-Lag)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {scales.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChange({ ...settings, resolutionScale: s.id })}
                  className={`py-1.5 px-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                    settings.resolutionScale === s.id
                      ? 'bg-[#2B4E24] border-[#5B9A47] text-[#E6F8E1] font-semibold'
                      : 'bg-[#1D212A] border-[#303642] text-[#C7CED8] hover:border-[#535D70]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#8B95A6] mt-1.5">
              Ultra (2x) keeps edges razor-sharp at high FPS.
            </p>
          </div>

          {/* Dynamic Shadows */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
            <div>
              <div className="text-xs font-semibold text-[#E4E8EE]">Sun Shadows</div>
              <div className="text-[11px] text-[#8B95A6]">
                Turn off for maximum FPS
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...settings, shadows: !settings.shadows })}
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                settings.shadows
                  ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                  : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
              }`}
            >
              {settings.shadows ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Auto Jump */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
            <div>
              <div className="text-xs font-semibold text-[#E4E8EE]">Auto Jump</div>
              <div className="text-[11px] text-[#8B95A6]">
                Step onto 1-block ledges automatically
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...settings, autoJump: !settings.autoJump })}
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                settings.autoJump
                  ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                  : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
              }`}
            >
              {settings.autoJump ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* F5 POV Button */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
            <div>
              <div className="text-xs font-semibold text-[#E4E8EE]">F5 POV Button</div>
              <div className="text-[11px] text-[#8B95A6]">
                Show third-person camera toggle on HUD
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({ ...settings, showPovButton: !settings.showPovButton })
              }
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                settings.showPovButton
                  ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                  : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
              }`}
            >
              {settings.showPovButton ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Look Sensitivity */}
          <div className="p-3 rounded-lg bg-[#101318] border border-[#2B313D] flex flex-col justify-center">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#E4E8EE]">Camera Sensitivity</span>
              <span className="font-mono text-[#F2B138] tabular-nums">
                {settings.lookSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={settings.lookSensitivity}
              onChange={(e) =>
                onChange({ ...settings, lookSensitivity: parseFloat(e.target.value) })
              }
              className="w-full accent-[#F2B138] cursor-pointer"
            />
          </div>
        </div>

        <div className="mt-3.5 flex flex-col @xl:flex-row gap-2">
          <button
            type="button"
            onClick={onEnterLandscape}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#222630] hover:bg-[#2C3240] border border-[#3B4252] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
          >
            <Maximize2 className="w-4 h-4 text-[#F2B138]" />
            <span>Fullscreen Landscape</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg bg-[#F2B138] hover:bg-[#F7C25B] text-[#121418] font-bold text-sm cursor-pointer"
          >
            Apply &amp; Done
          </button>
        </div>
      </div>
    </div>
  );
};
