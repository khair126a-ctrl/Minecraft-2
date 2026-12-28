import React, { useState } from 'react';
import {
  Check,
  Compass,
  Film,
  FolderOpen,
  Maximize2,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { SavedWorldSummary } from '../game/storage';
import { parseMinecraftSeed } from '../game/world';

interface TitleOverlayProps {
  seed: number;
  touchMode: boolean;
  compactHeight: boolean;
  savedWorlds: SavedWorldSummary[];
  onCreateWorld: (name: string, rawSeed: string) => void;
  onNewSeed: () => void;
  onLoadWorld: (id: string) => void;
  onRenameWorld: (id: string, newName: string) => void;
  onDeleteWorld: (id: string) => void;
  onImportFilm: (raw: string) => Promise<{ ok: boolean; message: string }>;
  onOpenSettings: () => void;
  onEnterLandscape: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  seed,
  touchMode,
  compactHeight,
  savedWorlds,
  onCreateWorld,
  onNewSeed,
  onLoadWorld,
  onRenameWorld,
  onDeleteWorld,
  onImportFilm,
  onOpenSettings,
  onEnterLandscape,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newWorldName, setNewWorldName] = useState('');
  const [newWorldSeed, setNewWorldSeed] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [importingFilm, setImportingFilm] = useState(false);

  const handleImportBm2File = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingFilm(true);
    setImportStatus(null);
    const reader = new FileReader();
    reader.onerror = () => {
      setImportingFilm(false);
      setImportStatus({ ok: false, text: 'Could not read selected .bm2 file.' });
    };
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      void onImportFilm(text).then((res) => {
        setImportingFilm(false);
        setImportStatus({ ok: res.ok, text: res.message });
      });
    };
    reader.readAsText(file);
  };

  const openCreateModal = () => {
    setNewWorldName(`World ${savedWorlds.length + 1}`);
    setNewWorldSeed('');
    setCreateOpen(true);
  };

  const handleSubmitCreate = () => {
    const cleanName = newWorldName.trim() || `World ${savedWorlds.length + 1}`;
    onCreateWorld(cleanName, newWorldSeed);
    setCreateOpen(false);
  };

  const randomizeSeedInput = () => {
    const r = Math.floor(Math.random() * 0x7ffffffe) + 1;
    const signed = Math.random() < 0.5 ? r : -r;
    setNewWorldSeed(String(signed));
  };

  const trimmedSeedInput = newWorldSeed.trim();
  const parsedSeedPreview = trimmedSeedInput ? parseMinecraftSeed(trimmedSeedInput) : null;
  const isTextSeed = trimmedSeedInput.length > 0 && !/^-?\d+$/.test(trimmedSeedInput);

  const commitRename = () => {
    const clean = editName.trim();
    if (editingId && clean) {
      onRenameWorld(editingId, clean);
    }
    setEditingId(null);
    setEditName('');
  };
  return (
    <div
      style={{
        paddingTop: 'max(10px, var(--sa-top))',
        paddingBottom: 'max(8px, var(--sa-bottom))',
        paddingLeft: 'max(12px, var(--sa-left))',
        paddingRight: 'max(12px, var(--sa-right))',
      }}
      className="absolute inset-0 z-20 flex flex-col justify-between gap-2 overflow-y-auto pointer-events-none @3xl:p-7"
    >
      <div className="flex flex-col @xl:flex-row items-stretch @xl:items-start justify-between gap-3 my-auto @3xl:my-0">
        {/* Left: Minecraft 2 Title & New World Card */}
        <div
          className={`w-full @xl:flex-1 @xl:max-w-[430px] @3xl:max-w-lg pointer-events-auto bg-[#121418]/90 border border-[#343A46] rounded-xl shadow-2xl ${
            compactHeight ? 'p-3' : 'p-4 @3xl:p-6'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 text-[10px] @3xl:text-[11px] font-mono uppercase tracking-[0.16em] text-[#F2B138]">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Unlimited Multi-Biome Block World</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {touchMode && (
                <button
                  type="button"
                  onClick={onEnterLandscape}
                  title="Enter Fullscreen"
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

          <div className={`flex items-center gap-3 ${compactHeight ? 'mb-1.5' : 'mb-2.5'}`}>
            {/* Official Minecraft 2 App Logo */}
            <img
              src="/app-logo.jpg"
              alt="Minecraft 2 Logo"
              draggable={false}
              className={`shrink-0 rounded-2xl border-2 border-[#F2B138]/85 shadow-[0_6px_18px_rgba(0,0,0,0.55)] object-cover ${
                compactHeight ? 'w-12 h-12' : 'w-15 h-15 @3xl:w-18 @3xl:h-18'
              }`}
            />

            <div className="min-w-0 leading-none">
              <h1
                className={`font-black tracking-tight text-[#F7F3EA] drop-shadow-[0_3px_0_#1D231B] ${
                  compactHeight ? 'text-2xl' : 'text-[28px] @3xl:text-[36px]'
                }`}
              >
                Minecraft{' '}
                <span className="text-[#F2B138] drop-shadow-[0_3px_0_#4A310B]">2</span>
              </h1>
              <div className="mt-1 text-[10px] @3xl:text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-[#9BA5B4] truncate">
                Infinite Biomes · Save Worlds · Craft
              </div>
            </div>
          </div>

          {/* Animated Creator Credit */}
          <div className={compactHeight ? 'mb-2' : 'mb-3'}>
            <div className="gtx-credit-badge inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0E1117]/95 border border-[#F2B138]/55">
              <span className="gtx-credit-spark inline-block w-2 h-2 rotate-45 bg-[#F2B138] shrink-0" />
              <span className="text-[11px] @3xl:text-xs font-extrabold tracking-[0.12em] uppercase gtx-credit-text">
                Made by ForGTXgaming
              </span>
              <span className="gtx-credit-spark inline-block w-2 h-2 rotate-45 bg-[#56D8FF] shrink-0" />
            </div>
          </div>

          <p
            className={`text-[#C7CED8] leading-snug ${
              compactHeight ? 'text-[11px] mb-2.5' : 'text-xs @3xl:text-sm mb-3.5'
            }`}
          >
            Explore vast Azure Plains flower meadows with blue-leaf trees, Cherry Blossoms, Snowy Tundras, Deserts, Mesa Canyons, Jungles, Swamps, Mushroom Islands, Mountains, and Herobrine woods.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className={`rounded-lg bg-[#F2B138] hover:bg-[#F7C25B] active:translate-y-px text-[#121418] font-bold text-xs @3xl:text-sm tracking-wide transition-colors cursor-pointer shadow-lg ${
                compactHeight ? 'px-4 py-2' : 'px-5 py-2.5 @3xl:px-6 @3xl:py-3'
              }`}
            >
              Create World
            </button>

            <button
              type="button"
              onClick={onNewSeed}
              title="Randomize terrain seed"
              className={`inline-flex items-center gap-1.5 rounded-lg bg-[#1E222A] hover:bg-[#282D37] border border-[#3B4250] text-[#E4E8EE] text-xs font-mono transition-colors cursor-pointer tabular-nums ${
                compactHeight ? 'px-3 py-2' : 'px-3.5 py-2.5 @3xl:py-3'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#9BA5B4]" />
              <span>Seed #{seed}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className={`inline-flex items-center gap-1.5 rounded-lg bg-[#1E222A] hover:bg-[#282D37] border border-[#3B4250] text-[#E4E8EE] text-xs font-medium cursor-pointer ${
                compactHeight ? 'px-3 py-2' : 'px-3.5 py-2.5 @3xl:py-3'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#F2B138]" />
              <span>Graphics</span>
            </button>

            <div
              className={`relative overflow-hidden inline-flex items-center gap-1.5 rounded-lg bg-[#17303A] hover:bg-[#1E404D] border border-[#56D8FF]/80 text-[#8EE6FF] text-xs font-bold cursor-pointer transition-colors ${
                compactHeight ? 'px-3 py-2' : 'px-3.5 py-2.5 @3xl:py-3'
              }`}
              title="Import a saved .bm2 film with its world, inventory, and positions"
            >
              <Film className="w-3.5 h-3.5 shrink-0" />
              <span>{importingFilm ? 'Importing…' : 'Import Film (.bm2)'}</span>
              <input
                type="file"
                accept=".bm2,.json,application/json,application/octet-stream,*/*"
                disabled={importingFilm}
                onChange={handleImportBm2File}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
            </div>
          </div>

          {importStatus && (
            <div
              className={`mt-2 text-[11px] font-semibold px-2.5 py-1.5 rounded-md border ${
                importStatus.ok
                  ? 'bg-[#1A2E1A] border-[#5B9A47] text-[#9AF082]'
                  : 'bg-[#3A1619] border-[#E45252] text-[#FFD5D5]'
              }`}
            >
              {importStatus.text}
            </div>
          )}
        </div>

        {/* Right: Saved Worlds Panel (Side-by-side in landscape) */}
        {savedWorlds.length > 0 && (
          <div
            className={`w-full @xl:w-[255px] @3xl:w-[310px] shrink-0 pointer-events-auto bg-[#121418]/90 border border-[#343A46] rounded-xl shadow-2xl ${
              compactHeight ? 'p-3' : 'p-4'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#7CD168] mb-2">
              <FolderOpen className="w-4 h-4" />
              <span>Saved Worlds ({savedWorlds.length})</span>
            </div>

            <div
              className={`space-y-1.5 overflow-y-auto pr-1 ${
                compactHeight ? 'max-h-[155px]' : 'max-h-[210px] @3xl:max-h-[270px]'
              }`}
            >
              {savedWorlds.map((w) => {
                const isEditing = editingId === w.id;
                return (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-1.5 p-2 rounded-lg bg-[#1A1E25] border border-[#2D333E]"
                  >
                    {isEditing ? (
                      <>
                        <input
                          type="text"
                          value={editName}
                          maxLength={40}
                          autoFocus
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename();
                            if (e.key === 'Escape') {
                              setEditingId(null);
                              setEditName('');
                            }
                          }}
                          className="min-w-0 flex-1 px-2 py-1 rounded bg-[#121418] border border-[#F2B138] text-[#F4F1EA] text-xs font-bold outline-none"
                        />
                        <button
                          type="button"
                          onClick={commitRename}
                          title="Save Name"
                          className="p-1.5 rounded bg-[#5B9A47] hover:bg-[#69AD53] text-white cursor-pointer shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditName('');
                          }}
                          title="Cancel"
                          className="p-1.5 rounded bg-[#232730] hover:bg-[#2F3542] text-[#9BA5B4] cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onLoadWorld(w.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#F4F1EA] truncate">
                            {w.name}
                          </div>
                          <div className="text-[10px] font-mono text-[#9BA5B4] tabular-nums truncate">
                            #{w.seed} · {w.modifiedChunkCount} edits ·{' '}
                            {w.endlessMode ? 'Sandbox' : 'Challenge'}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onLoadWorld(w.id)}
                          className="px-2.5 py-1 rounded bg-[#5B9A47] hover:bg-[#69AD53] text-white text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Play
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(w.id);
                            setEditName(w.name);
                          }}
                          title="Rename World"
                          className="p-1.5 rounded bg-[#232730] hover:bg-[#2F3542] text-[#9BA5B4] hover:text-[#F2B138] cursor-pointer shrink-0"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteWorld(w.id)}
                          title="Delete Saved World"
                          className="p-1.5 rounded bg-[#232730] hover:bg-[#3A2525] text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="self-center pointer-events-auto bg-[#121418]/86 border border-[#2D333E] rounded-lg px-3 py-1 text-[10px] @3xl:text-xs font-mono text-[#C7CED8] tracking-wide text-center">
        {touchMode
          ? 'Left Stick Move · Drag Screen Look · Mine / Place / Jump · Auto-Saves'
          : 'WASD Move · Space Jump · LMB Mine · RMB Place · E Bag & Craft · 1-9 Slot · Esc Pause'}
      </div>

      {/* Inline Create World Modal (World Name + Real Minecraft Seed) */}
      {createOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#090B0F]/75 p-4 pointer-events-auto"
          onClick={() => setCreateOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] bg-[#14181F] border border-[#3B4250] rounded-xl shadow-2xl p-4 @3xl:p-5 text-[#F4F1EA]"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm @3xl:text-base font-extrabold tracking-wide text-[#F4F1EA]">
                  Create New World
                </h2>
                <p className="text-[11px] font-mono text-[#9BA5B4]">
                  Supports any text, positive, negative, or Minecraft seed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                title="Close"
                className="p-1.5 rounded-lg bg-[#1E222A] hover:bg-[#2A303C] text-[#9BA5B4] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#C7CED8] mb-1">
                  World Name
                </label>
                <input
                  type="text"
                  value={newWorldName}
                  maxLength={40}
                  autoFocus
                  placeholder="My World"
                  onChange={(e) => setNewWorldName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSubmitCreate();
                    if (e.key === 'Escape') setCreateOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#0E1116] border border-[#343A46] focus:border-[#F2B138] text-[#F4F1EA] text-sm font-semibold outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#C7CED8] mb-1">
                  World Seed (optional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newWorldSeed}
                    maxLength={64}
                    placeholder="e.g. -123456789 or notch"
                    onChange={(e) => setNewWorldSeed(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSubmitCreate();
                      if (e.key === 'Escape') setCreateOpen(false);
                    }}
                    className="min-w-0 flex-1 px-3 py-2 rounded-lg bg-[#0E1116] border border-[#343A46] focus:border-[#F2B138] text-[#F4F1EA] text-sm font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={randomizeSeedInput}
                    title="Random Seed"
                    className="p-2.5 rounded-lg bg-[#1E222A] hover:bg-[#2A303C] border border-[#3B4250] text-[#F2B138] cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-1.5 text-[10px] font-mono text-[#8A94A6] tabular-nums">
                  {parsedSeedPreview === null
                    ? 'Leave blank to generate a random seed.'
                    : isTextSeed
                      ? `Minecraft seed hash: ${parsedSeedPreview}`
                      : `Numeric seed: ${parsedSeedPreview}`}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#1E222A] hover:bg-[#2A303C] border border-[#3B4250] text-[#C7CED8] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitCreate}
                className="px-5 py-2 rounded-lg bg-[#F2B138] hover:bg-[#F7C25B] text-[#121418] text-xs font-bold tracking-wide cursor-pointer shadow-lg"
              >
                Create &amp; Play
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
