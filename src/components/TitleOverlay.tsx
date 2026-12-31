import React, { useState } from 'react';
import {
  Blocks,
  Check,
  Maximize2,
  Pencil,
  RefreshCw,
  Shirt,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SavedWorldSummary } from '../game/storage';
import { parseMinecraftSeed } from '../game/world';
import { CharacterPreview3D } from './CharacterPreview3D';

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
  onOpenModCreator: () => void;
  onOpenSkinEditor: () => void;
  onOpenEmoteCreator: () => void;
  onEnterLandscape: () => void;
}

const MC_BUTTON_CLASS =
  'w-full py-2 sm:py-2.5 px-4 bg-[#C6C6C6] hover:bg-[#D8D8D8] active:bg-[#AEAEAE] text-[#1E1E1E] font-mono font-black text-sm sm:text-base tracking-wide border-t-[3px] border-l-[3px] border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-[3px] border-r-[3px] border-b-[#555555] border-r-[#555555] shadow-[0_0_0_2px_#141414,0_4px_0_rgba(0,0,0,0.45)] active:translate-y-px transition-colors cursor-pointer select-none';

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
  onOpenModCreator,
  onOpenSkinEditor,
  onOpenEmoteCreator,
  onEnterLandscape,
}) => {
  const [worldsOpen, setWorldsOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creatorHubOpen, setCreatorHubOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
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
    setWorldsOpen(false);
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
        paddingBottom: 'max(10px, var(--sa-bottom))',
        paddingLeft: 'max(14px, var(--sa-left))',
        paddingRight: 'max(14px, var(--sa-right))',
      }}
      className="absolute inset-0 z-20 flex flex-col items-center justify-between pointer-events-none select-none"
    >
      {/* Top Row: Subtle Fullscreen button on mobile */}
      <div className="flex w-full items-start justify-end pointer-events-none">
        {touchMode && (
          <button
            type="button"
            onClick={onEnterLandscape}
            title="Enter Fullscreen"
            className="pointer-events-auto p-2 bg-[#C6C6C6] hover:bg-[#D8D8D8] text-[#1E1E1E] border-t-2 border-l-2 border-t-[#FFF] border-l-[#FFF] border-b-2 border-r-2 border-b-[#555] border-r-[#555] outline outline-2 outline-[#141414] cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Center Stage: Clean Non-Overlapping Minecraft 2 Menu + Live 3D Player */}
      <div className="flex w-full max-w-5xl flex-1 min-h-0 flex-col items-center justify-center overflow-y-auto px-2 py-1">
        {/* Beveled Minecraft 2 Logo Header */}
        <div className={`relative flex flex-col items-center shrink-0 ${compactHeight ? 'mb-2' : 'mb-4'}`}>
          <div className="relative inline-block">
            <h1
              className={`font-black uppercase tracking-[0.06em] text-[#D8D8D8] leading-none text-center ${
                compactHeight ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl'
              }`}
              style={{
                textShadow:
                  '0 4px 0 #3E3E3E, 0 7px 0 #1A1A1A, 2px 2px 0 #2B2B2B, -2px -2px 0 #141414, 2px -2px 0 #141414, -2px 2px 0 #141414',
              }}
            >
              Minecraft{' '}
              <span
                className="text-[#F2B138]"
                style={{
                  textShadow:
                    '0 4px 0 #6A4409, 0 7px 0 #2B1B04, 2px 2px 0 #1A1A1A, -2px -2px 0 #141414',
                }}
              >
                2
              </span>
            </h1>
            {/* Classic Yellow Splash Text — tucked neatly beside title without overlapping badge */}
            <div
              className={`pointer-events-none font-mono font-black text-[#FFE536] whitespace-nowrap animate-pulse ${
                compactHeight
                  ? 'hidden'
                  : 'absolute -top-2 -right-3 sm:-right-8 rotate-12 text-xs sm:text-sm'
              }`}
              style={{ textShadow: '2px 2px 0 #3F3F00' }}
            >
              Nether &amp; Deep Oceans!
            </div>
          </div>

          {/* Animated Creator Badge (kept as requested) */}
          <div className={compactHeight ? 'mt-1.5' : 'mt-3'}>
            <div className="gtx-credit-badge inline-flex items-center gap-2 px-3 py-0.5 sm:py-1 rounded-full bg-[#0E1117]/92 border border-[#F2B138]/55">
              <span className="gtx-credit-spark inline-block w-1.5 h-1.5 rotate-45 bg-[#F2B138] shrink-0" />
              <span className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.12em] uppercase gtx-credit-text">
                Made by ForGTXgaming
              </span>
              <span className="gtx-credit-spark inline-block w-1.5 h-1.5 rotate-45 bg-[#56D8FF] shrink-0" />
            </div>
          </div>
        </div>

        {/* Non-overlapping side-by-side menu buttons & 3D player preview */}
        <div
          className={`flex w-full items-center justify-center ${
            compactHeight ? 'flex-row gap-5' : 'flex-col @xl:flex-row gap-4 @xl:gap-10'
          }`}
        >
          {/* Classic Minecraft Menu Buttons (ONLY real features!) */}
          <div
            className={`pointer-events-auto flex w-full max-w-[270px] sm:max-w-[290px] flex-col shrink-0 ${
              compactHeight ? 'gap-1.5' : 'gap-2.5'
            }`}
          >
            <button
              type="button"
              onClick={() => setWorldsOpen(true)}
              className={`${MC_BUTTON_CLASS} ${compactHeight ? '!py-1.5 !text-xs' : ''}`}
            >
              Play
            </button>

            <button
              type="button"
              onClick={() => setCreatorHubOpen(true)}
              className={`${MC_BUTTON_CLASS} ${compactHeight ? '!py-1.5 !text-xs' : ''} !bg-[#E5D399] hover:!bg-[#F2E2AD]`}
            >
              Creator
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className={`${MC_BUTTON_CLASS} ${compactHeight ? '!py-1.5 !text-xs' : ''}`}
            >
              Settings
            </button>

            <div className="relative">
              <button
                type="button"
                disabled={importingFilm}
                className={`${MC_BUTTON_CLASS} ${
                  compactHeight ? '!py-1 !text-[11px]' : '!text-xs sm:!text-sm !py-2'
                } !bg-[#B5C6C9] hover:!bg-[#C8DAE0]`}
              >
                {importingFilm ? 'Importing…' : 'Import Film (.bm2)'}
              </button>
              <input
                type="file"
                accept=".bm2,.json,application/json,application/octet-stream,*/*"
                disabled={importingFilm}
                onChange={handleImportBm2File}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
            </div>

            {importStatus && (
              <div
                className={`mt-0.5 text-[11px] font-mono font-bold px-2.5 py-1 text-center border-2 ${
                  importStatus.ok
                    ? 'bg-[#1D351A]/95 border-[#5B9A47] text-[#B8FF9E]'
                    : 'bg-[#3A1619]/95 border-[#E45252] text-[#FFD5D5]'
                }`}
              >
                {importStatus.text}
              </div>
            )}
          </div>

          {creatorHubOpen && (
            <div
              className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#06080D]/80 backdrop-blur-md p-4"
              onClick={() => setCreatorHubOpen(false)}
            >
              <div
                className="relative w-full max-w-md rounded-3xl bg-[#0D111A]/95 border border-white/12 shadow-[0_24px_80px_rgba(0,0,0,0.75)] p-5 text-slate-100 overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="pointer-events-none absolute -top-24 -right-24 w-52 h-52 rounded-full bg-amber-500/15 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 -left-24 w-52 h-52 rounded-full bg-sky-500/15 blur-3xl" />

                <div className="relative flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400/25 to-orange-500/25 border border-amber-400/40 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-amber-300" />
                    </div>
                    <div>
                      <h2 className="text-lg font-black tracking-tight text-white leading-tight">
                        Creator Studio
                      </h2>
                      <p className="text-[11px] font-medium text-slate-400">
                        Build mods, 3D skins &amp; custom emotes
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatorHubOpen(false)}
                    className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer transition-colors"
                    title="Close Creator Studio"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="relative flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCreatorHubOpen(false);
                      onOpenEmoteCreator();
                    }}
                    className="group flex items-center gap-4 w-full text-left p-4 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-[#131C22] to-[#111622] hover:from-emerald-500/25 hover:to-[#182230] border border-emerald-400/35 hover:border-emerald-300/70 transition-all cursor-pointer shadow-lg"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Sparkles className="w-6 h-6 text-emerald-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white">Emote Creator</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                          .m2e
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Animate bones, attach props &amp; apply to the wheel
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCreatorHubOpen(false);
                      onOpenSkinEditor();
                    }}
                    className="group flex items-center gap-4 w-full text-left p-4 rounded-2xl bg-gradient-to-r from-sky-500/12 via-[#131926] to-[#111622] hover:from-sky-500/22 hover:to-[#182132] border border-sky-400/30 hover:border-sky-300/65 transition-all cursor-pointer shadow-lg"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Shirt className="w-6 h-6 text-sky-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white">Skin &amp; Model Editor</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30">
                          .m2s
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Sculpt cubes, pyramids, armor layers &amp; paint skins
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCreatorHubOpen(false);
                      onOpenModCreator();
                    }}
                    className="group flex items-center gap-4 w-full text-left p-4 rounded-2xl bg-gradient-to-r from-amber-500/12 via-[#181720] to-[#111622] hover:from-amber-500/22 hover:to-[#201D29] border border-amber-400/30 hover:border-amber-300/65 transition-all cursor-pointer shadow-lg"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Blocks className="w-6 h-6 text-amber-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white">Mod Creator</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                          Blocks
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Design custom blocks, swords, textures &amp; stats
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Right Column: Live 3D Player Character Preview */}
          <div className="pointer-events-auto hidden @lg:flex flex-col items-center shrink-0">
            <div className="mb-1 px-2.5 py-0.5 bg-black/60 font-mono text-[11px] font-bold text-[#F4F1EA]">
              Player
            </div>
            <CharacterPreview3D
              className={compactHeight ? 'w-32 h-36' : 'w-40 h-52 lg:w-44 lg:h-60'}
              cameraDistance={5.2}
              autoRotate
              interactive
            />
            <button
              type="button"
              onClick={onOpenSkinEditor}
              className="mt-1 px-3 py-1 bg-[#C6C6C6] hover:bg-[#D8D8D8] text-[#1E1E1E] font-mono text-[11px] font-bold border-t-2 border-l-2 border-t-[#FFF] border-l-[#FFF] border-b-2 border-r-2 border-b-[#555] border-r-[#555] shadow-[0_0_0_2px_#141414] cursor-pointer"
            >
              Edit Skin
            </button>
          </div>
        </div>
      </div>

      {/* Bottom seed strip */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onNewSeed}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-black/55 hover:bg-black/75 border border-white/20 text-[11px] font-mono text-[#E4E8EE] cursor-pointer"
        >
          <RefreshCw className="w-3 h-3 text-[#FFE536]" />
          <span>World Seed #{seed}</span>
        </button>
      </div>

      {/* Play -> Worlds List & Create Modal */}
      {worldsOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-3 pointer-events-auto"
          onClick={() => setWorldsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88dvh] w-full max-w-lg flex-col bg-[#C6C6C6] text-[#1E1E1E] border-t-[3px] border-l-[3px] border-t-[#FFF] border-l-[#FFF] border-b-[3px] border-r-[3px] border-b-[#555] border-r-[#555] outline outline-2 outline-[#141414] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b-2 border-[#555] bg-[#B4B4B4] px-4 py-2.5">
              <h2 className="font-mono text-base font-black text-[#1E1E1E]">Select World</h2>
              <button
                type="button"
                onClick={() => setWorldsOpen(false)}
                className="p-1 bg-[#C6C6C6] hover:bg-[#D8D8D8] border-t-2 border-l-2 border-t-[#FFF] border-l-[#FFF] border-b-2 border-r-2 border-b-[#555] border-r-[#555] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#8B8B8B] border-y-2 border-[#373737]">
              {savedWorlds.length === 0 ? (
                <div className="py-10 text-center font-mono text-sm font-bold text-[#F4F1EA]">
                  No saved worlds yet. Click &quot;Create New World&quot; to begin!
                </div>
              ) : (
                savedWorlds.map((w) => {
                  const isEditing = editingId === w.id;
                  return (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-2 bg-[#C6C6C6] p-2.5 border-t-2 border-l-2 border-t-[#FFF] border-l-[#FFF] border-b-2 border-r-2 border-b-[#555] border-r-[#555]"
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
                            className="min-w-0 flex-1 bg-[#1A1A1A] px-2 py-1 text-xs font-mono text-white border border-[#555] outline-none"
                          />
                          <button
                            type="button"
                            onClick={commitRename}
                            className="p-1.5 bg-[#5E9C3C] text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditName('');
                            }}
                            className="p-1.5 bg-[#555] text-white cursor-pointer"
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
                            <div className="font-mono text-sm font-black text-[#1A1A1A] truncate">
                              {w.name}
                            </div>
                            <div className="font-mono text-[10px] text-[#444] tabular-nums truncate">
                              Seed #{w.seed} · {w.modifiedChunkCount} edits ·{' '}
                              {w.endlessMode ? 'Sandbox' : 'Survival'}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadWorld(w.id)}
                            className="px-3 py-1.5 bg-[#5E9C3C] hover:bg-[#6DB047] text-white font-mono text-xs font-bold border-t-2 border-l-2 border-t-[#8CD162] border-l-[#8CD162] border-b-2 border-r-2 border-b-[#2F5919] border-r-[#2F5919] cursor-pointer"
                          >
                            Play
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(w.id);
                              setEditName(w.name);
                            }}
                            title="Rename"
                            className="p-1.5 bg-[#A8A8A8] hover:bg-[#B8B8B8] border border-[#555] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteWorld(w.id)}
                            title="Delete"
                            className="p-1.5 bg-[#B33A3A] hover:bg-[#C94848] text-white border border-[#555] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex gap-2 p-3 bg-[#B4B4B4]">
              <button
                type="button"
                onClick={openCreateModal}
                className={`${MC_BUTTON_CLASS} flex-1 !py-2 !bg-[#5E9C3C] hover:!bg-[#6EB149] !text-white !border-t-[#8CD162] !border-l-[#8CD162] !border-b-[#2F5919] !border-r-[#2F5919]`}
              >
                Create New World
              </button>
              <button
                type="button"
                onClick={() => setWorldsOpen(false)}
                className={`${MC_BUTTON_CLASS} !w-28 !py-2`}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New World Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
          onClick={() => setCreateOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] bg-[#C6C6C6] text-[#1E1E1E] border-t-[3px] border-l-[3px] border-t-[#FFF] border-l-[#FFF] border-b-[3px] border-r-[3px] border-b-[#555] border-r-[#555] outline outline-2 outline-[#141414] shadow-2xl p-4"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-mono text-base font-black text-[#1E1E1E]">Create New World</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 bg-[#B4B4B4] hover:bg-[#D8D8D8] border border-[#555] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-mono text-xs font-bold mb-1">World Name</label>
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
                  className="w-full px-3 py-2 bg-[#141414] border-2 border-[#555] focus:border-[#FFE536] text-white font-mono text-sm outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-xs font-bold mb-1">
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
                    className="min-w-0 flex-1 px-3 py-2 bg-[#141414] border-2 border-[#555] focus:border-[#FFE536] text-white font-mono text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={randomizeSeedInput}
                    title="Random Seed"
                    className="p-2.5 bg-[#A8A8A8] hover:bg-[#B8B8B8] border-t-2 border-l-2 border-t-[#FFF] border-l-[#FFF] border-b-2 border-r-2 border-b-[#555] border-r-[#555] cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#333] tabular-nums">
                  {parsedSeedPreview === null
                    ? 'Leave blank to generate a random seed.'
                    : isTextSeed
                      ? `Seed hash: ${parsedSeedPreview}`
                      : `Numeric seed: ${parsedSeedPreview}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className={`${MC_BUTTON_CLASS} flex-1 !py-2 !text-xs`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitCreate}
                className={`${MC_BUTTON_CLASS} flex-1 !py-2 !text-xs !bg-[#5E9C3C] hover:!bg-[#6EB149] !text-white !border-t-[#8CD162] !border-l-[#8CD162] !border-b-[#2F5919] !border-r-[#2F5919]`}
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
