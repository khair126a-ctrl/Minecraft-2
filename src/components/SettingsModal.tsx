import React, { useMemo, useState } from 'react';
import { Check, Gamepad2, Layers, Maximize2, RotateCcw, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { PerformanceSettings, ResolutionScale } from '../game/storage';
import { SHADER_PRESETS, TEXTURE_PACKS } from '../game/visualPresets';

interface SettingsModalProps {
  settings: PerformanceSettings;
  onChange: (next: PerformanceSettings) => void;
  onEnterLandscape: () => void;
  onOpenControlEditor?: () => void;
  onOpenEmotes?: () => void;
  onClose: () => void;
}

type SettingsTab = 'display' | 'controls' | 'shaders' | 'textures';

const SHADER_GROUPS = ['All', 'Cinematic', 'Vibrant', 'Atmosphere', 'Stylized'] as const;
const PACK_STYLES = ['All', 'HD', 'Classic', 'Themed', 'Art'] as const;

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onEnterLandscape,
  onOpenControlEditor,
  onOpenEmotes,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('display');
  const [shaderGroup, setShaderGroup] = useState<(typeof SHADER_GROUPS)[number]>('All');
  const [packStyle, setPackStyle] = useState<(typeof PACK_STYLES)[number]>('All');

  const distances = [2, 3, 4, 6, 8];
  const scales: Array<{ id: ResolutionScale; label: string }> = [
    { id: 'fast', label: 'Sharp (1x)' },
    { id: 'balanced', label: 'HD (1.5x)' },
    { id: 'high', label: 'Ultra (2x)' },
  ];

  const activeShaderId = settings.shaderPreset ?? 'default';
  const activePackId = settings.texturePack ?? 'classic_hd';

  const visibleShaders = useMemo(
    () =>
      shaderGroup === 'All'
        ? SHADER_PRESETS
        : SHADER_PRESETS.filter((s) => s.group === shaderGroup),
    [shaderGroup]
  );

  const visiblePacks = useMemo(
    () =>
      packStyle === 'All'
        ? TEXTURE_PACKS
        : TEXTURE_PACKS.filter((p) => p.style === packStyle),
    [packStyle]
  );

  const activeShaderName =
    SHADER_PRESETS.find((s) => s.id === activeShaderId)?.name ?? 'Default Classic';
  const activePackName =
    TEXTURE_PACKS.find((p) => p.id === activePackId)?.name ?? 'Classic HD';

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
      <div className="w-full max-w-3xl max-h-[94%] flex flex-col bg-[#161920] border-2 border-[#39404E] rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#292F3B] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#F2B138] shrink-0" />
            <h2 className="text-sm @3xl:text-base font-bold text-[#F4F1EA] uppercase tracking-wide truncate">
              Minecraft 2 · Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#222630] hover:bg-[#2E3442] text-[#C7CED8] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1.5 px-4 pt-2.5 pb-2 border-b border-[#262C37] bg-[#12151B] shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('display')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
              tab === 'display'
                ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                : 'bg-[#1D212A] border-[#303642] text-[#C7CED8] hover:border-[#535D70]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Display</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('controls')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
              tab === 'controls'
                ? 'bg-[#2E233A] border-[#C084FC] text-[#E9D5FF]'
                : 'bg-[#1D212A] border-[#303642] text-[#C7CED8] hover:border-[#535D70]'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Controls</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('shaders')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
              tab === 'shaders'
                ? 'bg-[#17303A] border-[#56D8FF] text-[#8EE6FF]'
                : 'bg-[#1D212A] border-[#303642] text-[#C7CED8] hover:border-[#535D70]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Shaders ({SHADER_PRESETS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('textures')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
              tab === 'textures'
                ? 'bg-[#243622] border-[#5B9A47] text-[#9AF082]'
                : 'bg-[#1D212A] border-[#303642] text-[#C7CED8] hover:border-[#535D70]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Texture Packs ({TEXTURE_PACKS.length})</span>
          </button>
          {onOpenEmotes && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEmotes();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors shrink-0 bg-[#3B2F12] border-[#F5D76E] text-[#FFE894] hover:bg-[#524117]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Emotes</span>
            </button>
          )}

          <div className="ml-auto hidden @xl:flex items-center gap-2 text-[10px] text-[#8B95A6] shrink-0">
            <span>
              Shader: <strong className="text-[#8EE6FF]">{activeShaderName}</strong>
            </span>
            <span>·</span>
            <span>
              Pack: <strong className="text-[#9AF082]">{activePackName}</strong>
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 @3xl:p-4">
          {tab === 'display' && (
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

              {/* Emote HUD Button */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div>
                  <div className="text-xs font-semibold text-[#E4E8EE]">Emote Button</div>
                  <div className="text-[11px] text-[#8B95A6]">
                    Show quick Emote Wheel button on HUD
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      showEmoteButton: settings.showEmoteButton === false,
                    })
                  }
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                    settings.showEmoteButton !== false
                      ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                      : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
                  }`}
                >
                  {settings.showEmoteButton !== false ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* BBS Studio Button */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div>
                  <div className="text-xs font-semibold text-[#E4E8EE]">BBS Studio Button</div>
                  <div className="text-[11px] text-[#8B95A6]">
                    Show Blockbuster / BBS Studio buttons on HUD
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      showBbsButton: settings.showBbsButton === false,
                    })
                  }
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                    settings.showBbsButton !== false
                      ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                      : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
                  }`}
                >
                  {settings.showBbsButton !== false ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Builder Studio Button */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div>
                  <div className="text-xs font-semibold text-[#E4E8EE]">Builder Studio Button</div>
                  <div className="text-[11px] text-[#8B95A6]">
                    Show Builder Studio button on HUD
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      showBuilderButton: settings.showBuilderButton === false,
                    })
                  }
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                    settings.showBuilderButton !== false
                      ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                      : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
                  }`}
                >
                  {settings.showBuilderButton !== false ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Brightness / Gamma */}
              <div className="p-3 rounded-lg bg-[#101318] border border-[#2B313D] flex flex-col justify-center">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#E4E8EE]">Brightness (Gamma)</span>
                  <span className="font-mono text-[#F2B138] tabular-nums">
                    {Math.round((settings.gamma ?? 0.76) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={1.35}
                  step={0.02}
                  value={settings.gamma ?? 0.76}
                  onChange={(e) =>
                    onChange({ ...settings, gamma: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#F2B138] cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-mono text-[#6E788A] mt-0.5">
                  <span>Moody 40%</span>
                  <span>Default 76%</span>
                  <span>Bright 135%</span>
                </div>
              </div>

              {/* Field of View (up to 120) */}
              <div className="p-3 rounded-lg bg-[#101318] border border-[#2B313D] flex flex-col justify-center">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#E4E8EE]">Field of View (FOV)</span>
                  <span className="font-mono text-[#F2B138] tabular-nums">
                    {Math.round(settings.fov ?? 70)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={120}
                  step={1}
                  value={settings.fov ?? 70}
                  onChange={(e) =>
                    onChange({ ...settings, fov: parseInt(e.target.value, 10) })
                  }
                  className="w-full accent-[#F2B138] cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-mono text-[#6E788A] mt-0.5">
                  <span>50°</span>
                  <span>Normal 70°</span>
                  <span>Quake Pro 120°</span>
                </div>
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

              {/* Quick Shader & Pack jump cards */}
              <button
                type="button"
                onClick={() => setTab('shaders')}
                className="flex items-center justify-between p-3 rounded-lg bg-[#122026] hover:bg-[#172B33] border border-[#2D5564] text-left cursor-pointer transition-colors"
              >
                <div>
                  <div className="text-xs font-bold text-[#8EE6FF]">Active Shader</div>
                  <div className="text-[11px] text-[#C7CED8]">{activeShaderName}</div>
                </div>
                <span className="text-[10px] font-mono text-[#8EE6FF]">30 Presets →</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('textures')}
                className="flex items-center justify-between p-3 rounded-lg bg-[#192618] hover:bg-[#223420] border border-[#3B6235] text-left cursor-pointer transition-colors"
              >
                <div>
                  <div className="text-xs font-bold text-[#9AF082]">Active Texture Pack</div>
                  <div className="text-[11px] text-[#C7CED8]">{activePackName}</div>
                </div>
                <span className="text-[10px] font-mono text-[#9AF082]">30 Packs →</span>
              </button>
            </div>
          )}

          {tab === 'controls' && (
            <div className="grid grid-cols-1 @xl:grid-cols-2 gap-3">
              {/* Interactive Drag-and-Drop Control Layout Editor */}
              {onOpenControlEditor && (
                <button
                  type="button"
                  onClick={onOpenControlEditor}
                  className="flex items-center justify-between p-3 rounded-lg bg-[#2B1F3A] hover:bg-[#38294C] border border-[#A855F7] text-left cursor-pointer transition-colors @xl:col-span-2"
                >
                  <div>
                    <div className="text-xs font-bold text-[#F3E8FF]">
                      Customize Control Layout
                    </div>
                    <div className="text-[11px] text-[#D8B4FE]">
                      Drag Joystick, Jump, Mine, Place, Crouch &amp; Sprint anywhere on screen
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-[#7E22CE] font-mono text-[10px] font-bold text-white shrink-0">
                    Open Editor →
                  </span>
                </button>
              )}

              {/* Control Scale */}
              <div className="p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#E4E8EE]">Touch Controls Size</span>
                  <span className="font-mono text-[#C084FC] tabular-nums">
                    {Math.round((settings.controlScale ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.45}
                  step={0.05}
                  value={settings.controlScale ?? 1}
                  onChange={(e) =>
                    onChange({ ...settings, controlScale: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#C084FC] cursor-pointer"
                />
              </div>

              {/* Control Opacity */}
              <div className="p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#E4E8EE]">Touch Controls Opacity</span>
                  <span className="font-mono text-[#C084FC] tabular-nums">
                    {Math.round((settings.controlOpacity ?? 0.9) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={1.0}
                  step={0.05}
                  value={settings.controlOpacity ?? 0.9}
                  onChange={(e) =>
                    onChange({ ...settings, controlOpacity: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#C084FC] cursor-pointer"
                />
              </div>

              {/* Swap Left / Right Controls */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div>
                  <div className="text-xs font-semibold text-[#E4E8EE]">Swap Left / Right</div>
                  <div className="text-[11px] text-[#8B95A6]">
                    Put joystick on the right side
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...settings, swapControls: !settings.swapControls })
                  }
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                    settings.swapControls
                      ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                      : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
                  }`}
                >
                  {settings.swapControls ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Invert Y Axis */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div>
                  <div className="text-xs font-semibold text-[#E4E8EE]">Invert Y Look</div>
                  <div className="text-[11px] text-[#8B95A6]">
                    Flip vertical camera look direction
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, invertY: !settings.invertY })}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                    settings.invertY
                      ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                      : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
                  }`}
                >
                  {settings.invertY ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Auto Sprint */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div>
                  <div className="text-xs font-semibold text-[#E4E8EE]">Auto Sprint</div>
                  <div className="text-[11px] text-[#8B95A6]">
                    Sprint automatically when moving forward
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, autoSprint: !settings.autoSprint })}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                    settings.autoSprint
                      ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                      : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
                  }`}
                >
                  {settings.autoSprint ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Show Sprint Button */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#101318] border border-[#2B313D]">
                <div>
                  <div className="text-xs font-semibold text-[#E4E8EE]">Sprint Button</div>
                  <div className="text-[11px] text-[#8B95A6]">
                    Show dedicated Sprint toggle on touch HUD
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      showSprintButton: settings.showSprintButton === false,
                    })
                  }
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                    settings.showSprintButton !== false
                      ? 'bg-[#2B4E24] border-[#5B9A47] text-[#8DE276]'
                      : 'bg-[#222630] border-[#3A4150] text-[#9BA5B4]'
                  }`}
                >
                  {settings.showSprintButton !== false ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Camera Look Sensitivity */}
              <div className="p-3 rounded-lg bg-[#101318] border border-[#2B313D] @xl:col-span-2">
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
                <p className="text-[11px] text-[#8B95A6] mt-1">
                  Keyboard: Double-tap W or hold Shift to Sprint · Space to Swim Up · C to Dive / Crouch
                </p>
              </div>
            </div>
          )}

          {tab === 'shaders' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {SHADER_GROUPS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setShaderGroup(g)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                        shaderGroup === g
                          ? 'bg-[#17303A] border-[#56D8FF] text-[#8EE6FF]'
                          : 'bg-[#101318] border-[#2B313D] text-[#9BA5B4] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, shaderPreset: 'default' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1D212A] hover:bg-[#2A303D] border border-[#353C4A] text-[11px] text-[#C7CED8] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="grid grid-cols-2 @xl:grid-cols-3 @2xl:grid-cols-5 gap-2">
                {visibleShaders.map((s) => {
                  const active = activeShaderId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onChange({ ...settings, shaderPreset: s.id })}
                      className={`relative text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#17303A] border-[#56D8FF]'
                          : 'bg-[#101318] border-[#2B313D] hover:border-[#495468]'
                      }`}
                    >
                      <div
                        className="h-9 w-full rounded-md border border-white/10 mb-1.5 relative overflow-hidden"
                        style={{
                          background: `linear-gradient(135deg, ${s.swatch[0]} 0%, ${s.swatch[1]} 100%)`,
                        }}
                      >
                        {active && (
                          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#121418]/90 text-[#56D8FF] flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold text-[#F4F1EA] leading-tight truncate">
                        {s.name}
                      </div>
                      <div className="text-[9px] font-mono text-[#8B95A6] uppercase mt-0.5">
                        {s.group}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'textures' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {PACK_STYLES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPackStyle(st)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                        packStyle === st
                          ? 'bg-[#243622] border-[#5B9A47] text-[#9AF082]'
                          : 'bg-[#101318] border-[#2B313D] text-[#9BA5B4] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, texturePack: 'classic_hd' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1D212A] hover:bg-[#2A303D] border border-[#353C4A] text-[11px] text-[#C7CED8] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="grid grid-cols-2 @xl:grid-cols-3 @2xl:grid-cols-5 gap-2">
                {visiblePacks.map((p) => {
                  const active = activePackId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onChange({ ...settings, texturePack: p.id })}
                      className={`relative text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#243622] border-[#5B9A47]'
                          : 'bg-[#101318] border-[#2B313D] hover:border-[#495468]'
                      }`}
                    >
                      <div className="h-9 w-full rounded-md border border-white/10 mb-1.5 relative overflow-hidden grid grid-cols-2">
                        <div style={{ backgroundColor: p.swatch[0] }} />
                        <div style={{ backgroundColor: p.swatch[1] }} />
                        <div
                          className="absolute inset-x-0 bottom-0 h-3"
                          style={{
                            background:
                              'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.12) 50%, rgba(0,0,0,0.28) 100%)',
                          }}
                        />
                        {active && (
                          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#121418]/90 text-[#8DE276] flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold text-[#F4F1EA] leading-tight truncate">
                        {p.name}
                      </div>
                      <div className="text-[9px] font-mono text-[#8B95A6] uppercase mt-0.5">
                        {p.style}
                        {p.smoothFilter ? ' · Smooth' : ' · Crisp'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-[#292F3B] bg-[#12151B] flex flex-col @xl:flex-row gap-2 shrink-0">
          <button
            type="button"
            onClick={onEnterLandscape}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-[#222630] hover:bg-[#2C3240] border border-[#3B4252] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
          >
            <Maximize2 className="w-4 h-4 text-[#F2B138]" />
            <span>Fullscreen Landscape</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-lg bg-[#F2B138] hover:bg-[#F7C25B] text-[#121418] font-bold text-sm cursor-pointer"
          >
            Apply &amp; Done
          </button>
        </div>
      </div>
    </div>
  );
};
