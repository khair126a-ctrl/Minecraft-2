/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Component,
  CSSProperties,
  ErrorInfo,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BbsStudioActions, BbsStudioOverlay } from './components/BbsStudioOverlay';
import { BuilderStudioActions, BuilderStudioOverlay } from './components/BuilderStudioOverlay';
import { ChestModal } from './components/ChestModal';
import { CommandBar } from './components/CommandBar';
import { ControlLayoutEditor } from './components/ControlLayoutEditor';
import { EmoteCreatorModal } from './components/EmoteCreatorModal';
import { EmoteWheelModal } from './components/EmoteWheelModal';
import { AnvilModal } from './components/AnvilModal';
import { BrewingModal } from './components/BrewingModal';
import { FurnaceModal } from './components/FurnaceModal';
import { TradeModal } from './components/TradeModal';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { InventoryModal } from './components/InventoryModal';
import { MobileControls } from './components/MobileControls';
import { ModCreatorModal } from './components/ModCreatorModal';
import { SettingsModal } from './components/SettingsModal';
import { SkinModelEditorModal } from './components/SkinModelEditorModal';
import { TitleOverlay } from './components/TitleOverlay';
import { soundEngine } from './game/audio';
import { BbsStudioSnapshot, RenderedVideoResult } from './game/bbsTypes';
import { BuilderSnapshot } from './game/builderTypes';
import { loadEmoteWheelSlots, M2eEmote } from './game/emoteTypes';
import { VoxelGameEngine } from './game/engine';
import { syncEnabledModsIntoGame } from './game/modStorage';
import {
  deleteSavedWorld,
  listSavedWorlds,
  loadPerformanceSettings,
  loadWorldFromDB,
  PerformanceSettings,
  renameSavedWorld,
  SavedWorldSummary,
} from './game/storage';
import { CRAFTING_RECIPES, CraftingRecipe, GameModeState, HudSnapshot } from './game/types';
import { parseMinecraftSeed } from './game/world';

class GameErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Minecraft 2 recovered error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-[#121418] text-[#F4F1EA] flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-lg font-bold mb-2">Minecraft 2 paused to prevent a crash</h1>
          <p className="text-xs text-[#9BA5B4] mb-4 max-w-md">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-lg bg-[#F2B138] text-[#121418] font-bold text-sm cursor-pointer"
          >
            Reload Game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function detectInitialTouch(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia?.('(pointer: coarse)').matches === true
  );
}

function getViewportSize(): { w: number; h: number } {
  if (typeof window === 'undefined') return { w: 1280, h: 720 };
  return {
    w: Math.round(window.visualViewport?.width ?? window.innerWidth),
    h: Math.round(window.visualViewport?.height ?? window.innerHeight),
  };
}

async function tryLockLandscape(engine: VoxelGameEngine | null): Promise<void> {
  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen().catch(() => {});
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen().catch(() => {});
      }
    }
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape' | 'landscape-primary') => Promise<void>;
    };
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape').catch(() => {});
    }
  } catch {
    // Rotated landscape stage guarantees full-screen landscape even if lock() is blocked
  } finally {
    window.setTimeout(() => engine?.forceResize(), 120);
  }
}

function GameShell() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VoxelGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const hudModeRef = useRef<GameModeState | null>(null);
  hudModeRef.current = hud?.mode ?? null;
  const usingTableRef = useRef<boolean>(false);
  usingTableRef.current = hud?.usingCraftingTable ?? false;

  const [touchControlsEnabled, setTouchControlsEnabled] = useState<boolean>(() =>
    detectInitialTouch()
  );
  const [settings, setSettings] = useState<PerformanceSettings>(() =>
    loadPerformanceSettings()
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlEditorOpen, setControlEditorOpen] = useState(false);
  const [modCreatorOpen, setModCreatorOpen] = useState(false);
  const [skinEditorOpen, setSkinEditorOpen] = useState(false);
  const [emoteCreatorOpen, setEmoteCreatorOpen] = useState(false);
  const [emoteWheelOpen, setEmoteWheelOpen] = useState(false);
  const [emoteWheelMode, setEmoteWheelMode] = useState<'play' | 'assign'>('play');
  const [emoteToAssign, setEmoteToAssign] = useState<M2eEmote | null>(null);
  const [emoteWheelSlots, setEmoteWheelSlots] = useState<Array<M2eEmote | null>>(() =>
    loadEmoteWheelSlots()
  );
  const [commandOpen, setCommandOpen] = useState(false);
  const [animateLookMode, setAnimateLookMode] = useState(false);
  const [bbs, setBbs] = useState<BbsStudioSnapshot | null>(null);
  const [builderSnap, setBuilderSnap] = useState<BuilderSnapshot | null>(null);
  const [renderedVideo, setRenderedVideo] = useState<RenderedVideoResult | null>(null);
  const bbsOpenRef = useRef<boolean>(false);
  bbsOpenRef.current = Boolean(bbs?.open);
  const builderOpenRef = useRef<boolean>(false);
  builderOpenRef.current = Boolean(builderSnap?.open);
  const [savedWorlds, setSavedWorlds] = useState<SavedWorldSummary[]>([]);
  const [winSize, setWinSize] = useState<{ w: number; h: number }>(() =>
    getViewportSize()
  );

  // Always present a full-screen landscape viewport (use rotated stage when screen is portrait)
  const isRotatedLandscape = winSize.h > winSize.w;
  const stageW = isRotatedLandscape ? winSize.h : winSize.w;
  const stageH = isRotatedLandscape ? winSize.w : winSize.h;
  const compactHeight = stageH < 500;

  useEffect(() => {
    const updateSize = () => setWinSize(getViewportSize());
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);
    window.visualViewport?.addEventListener('resize', updateSize);
    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
      window.visualViewport?.removeEventListener('resize', updateSize);
    };
  }, []);

  const refreshSavedWorlds = useCallback(async () => {
    const list = await listSavedWorlds();
    setSavedWorlds(list);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const engine = new VoxelGameEngine(mount, (snapshot) => {
      setHud(snapshot);
    });
    engine.setBbsListener((snap) => {
      setBbs(snap);
    });
    engine.setBuilderListener((snap) => {
      setBuilderSnap(snap);
    });
    engine.setRenderReadyListener((result) => {
      setRenderedVideo(result);
    });
    engineRef.current = engine;
    void refreshSavedWorlds();
    return () => {
      engine.setBbsListener(null);
      engine.setBuilderListener(null);
      engine.setRenderReadyListener(null);
      engine.dispose();
      engineRef.current = null;
    };
  }, [refreshSavedWorlds]);

  useEffect(() => {
    engineRef.current?.setTouchControlsActive(touchControlsEnabled);
  }, [touchControlsEnabled]);

  useEffect(() => {
    engineRef.current?.setCommandBarOpen(commandOpen);
  }, [commandOpen]);

  useEffect(() => {
    if (hud?.mode !== 'playing' && commandOpen) {
      setCommandOpen(false);
    }
  }, [hud?.mode, commandOpen]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setRotatedLandscape(isRotatedLandscape);
    const raf = requestAnimationFrame(() => engine.forceResize());
    return () => cancelAnimationFrame(raf);
  }, [isRotatedLandscape, winSize]);

  useEffect(() => {
    const onFirstTouch = () => {
      engineRef.current?.notifyTouchActivity();
      setTouchControlsEnabled(true);
    };
    window.addEventListener('touchstart', onFirstTouch, { passive: true });
    return () => window.removeEventListener('touchstart', onFirstTouch);
  }, []);

  useEffect(() => {
    const onGlobalUiClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button');
      if (!btn) return;
      if ((btn as HTMLButtonElement).disabled) return;
      if (btn.closest('[data-no-ui-sound="true"]')) return;
      soundEngine.playUiClick();
    };
    window.addEventListener('click', onGlobalUiClick, { capture: true });
    return () => window.removeEventListener('click', onGlobalUiClick, { capture: true });
  }, []);

  useEffect(() => {
    syncEnabledModsIntoGame();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      const mode = hudModeRef.current;
      if (!engine || !mode) return;

      const target = e.target as HTMLElement | null;
      const activeEl = document.activeElement as HTMLElement | null;
      const isInputNode = (el: HTMLElement | null) =>
        Boolean(
          el &&
            (el.tagName === 'INPUT' ||
              el.tagName === 'TEXTAREA' ||
              el.tagName === 'SELECT' ||
              el.isContentEditable)
        );
      const isTypingTarget = isInputNode(target) || isInputNode(activeEl);

      if (settingsOpen || controlEditorOpen || modCreatorOpen || skinEditorOpen || emoteCreatorOpen) {
        if (e.code === 'Escape' && !isTypingTarget) {
          e.preventDefault();
          if (controlEditorOpen) setControlEditorOpen(false);
          else if (settingsOpen) setSettingsOpen(false);
          else if (modCreatorOpen) setModCreatorOpen(false);
          else if (skinEditorOpen) setSkinEditorOpen(false);
        }
        return;
      }

      if (commandOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setCommandOpen(false);
        }
        return;
      }

      if (isTypingTarget) return;

      if (mode === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          engine.startGame();
        }
        return;
      }

      if (mode === 'playing' && e.code === 'F5') {
        e.preventDefault();
        engine.cyclePovMode();
        return;
      }

      if (mode === 'playing' && e.key === '/') {
        e.preventDefault();
        engine.exitPointerLock();
        setCommandOpen(true);
        return;
      }

      if (e.code === 'KeyE') {
        e.preventDefault();
        if (mode === 'playing') {
          engine.setMode('inventory');
        } else if (mode === 'inventory' || mode === 'chest') {
          engine.setMode('playing');
        }
        return;
      }

      if (builderOpenRef.current && (e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) engine.builder?.redo();
        else engine.builder?.undo();
        return;
      }

      if (builderOpenRef.current && (e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        e.preventDefault();
        engine.builder?.redo();
        return;
      }

      if (e.code === 'KeyB' && mode === 'playing' && !bbsOpenRef.current && !builderOpenRef.current) {
        e.preventDefault();
        engine.exitPointerLock();
        setEmoteWheelMode('play');
        setEmoteToAssign(null);
        setEmoteWheelOpen(true);
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (emoteWheelOpen) {
          setEmoteWheelOpen(false);
          setEmoteToAssign(null);
        } else if (builderOpenRef.current && mode === 'playing') {
          engine.setBuilderOpen(false);
        } else if (bbsOpenRef.current && mode === 'playing') {
          engine.setBbsOpen(false);
        } else if (mode === 'inventory' || mode === 'chest') {
          engine.setMode('playing');
        } else if (mode === 'playing') {
          engine.setMode('paused');
        } else if (mode === 'paused') {
          engine.setMode('playing');
        }
        return;
      }

      if (e.code === 'KeyM') {
        engine.toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, controlEditorOpen, modCreatorOpen, skinEditorOpen, emoteCreatorOpen, emoteWheelOpen, commandOpen]);

  const canQuickCraft = useCallback((recipe: CraftingRecipe): boolean => {
    return engineRef.current
      ? engineRef.current.inventory.canQuickCraft(recipe, usingTableRef.current)
      : false;
  }, []);

  const handleTouchMove = useCallback((x: number, y: number, sprint: boolean) => {
    engineRef.current?.setTouchMove(x, y, sprint);
  }, []);

  const handleTouchLook = useCallback((dx: number, dy: number) => {
    engineRef.current?.addLookDelta(dx, dy);
  }, []);

  const handleTouchMine = useCallback((active: boolean) => {
    engineRef.current?.setTouchMine(active);
  }, []);

  const handleTouchPlace = useCallback(() => {
    engineRef.current?.triggerTouchPlace();
  }, []);

  const handleTouchJump = useCallback((active: boolean) => {
    engineRef.current?.setTouchJump(active);
  }, []);

  const handleTouchCrouch = useCallback((active: boolean) => {
    engineRef.current?.setTouchCrouch(active);
  }, []);

  const handleApplySettings = useCallback((next: PerformanceSettings) => {
    setSettings(next);
    engineRef.current?.applySettings(next);
  }, []);

  const handleCreateWorld = useCallback(
    (name: string, rawSeed: string) => {
      if (!engineRef.current) return;
      const seed = parseMinecraftSeed(rawSeed);
      const cleanName = name.trim().slice(0, 40) || `World #${seed}`;
      if (touchControlsEnabled) {
        void tryLockLandscape(engineRef.current);
      }
      engineRef.current.createNewWorld(seed, cleanName, true);
      engineRef.current.startGame();
      void refreshSavedWorlds();
    },
    [touchControlsEnabled, refreshSavedWorlds]
  );

  const handleLoadWorld = useCallback(
    async (id: string) => {
      const rec = await loadWorldFromDB(id);
      if (!rec || !engineRef.current) return;
      if (touchControlsEnabled) {
        void tryLockLandscape(engineRef.current);
      }
      engineRef.current.loadSavedWorld(rec);
      engineRef.current.startGame();
    },
    [touchControlsEnabled]
  );

  const handleImportFilm = useCallback(
    async (raw: string): Promise<{ ok: boolean; message: string }> => {
      if (!engineRef.current) return { ok: false, message: 'Engine not ready' };
      if (touchControlsEnabled) {
        void tryLockLandscape(engineRef.current);
      }
      const res = await engineRef.current.importBm2Film(raw);
      if (res.ok) {
        void refreshSavedWorlds();
      }
      return res;
    },
    [touchControlsEnabled, refreshSavedWorlds]
  );

  const handleDeleteWorld = useCallback(
    async (id: string) => {
      await deleteSavedWorld(id);
      await refreshSavedWorlds();
    },
    [refreshSavedWorlds]
  );

  const handleRenameWorld = useCallback(
    async (id: string, newName: string) => {
      const clean = newName.trim().slice(0, 40);
      if (!clean) return;
      await renameSavedWorld(id, clean);
      engineRef.current?.setWorldNameIfCurrent(id, clean);
      await refreshSavedWorlds();
    },
    [refreshSavedWorlds]
  );

  const handleOpenSettings = useCallback(() => {
    engineRef.current?.exitPointerLock();
    setSettingsOpen(true);
  }, []);

  const bbsActions = useMemo<BbsStudioActions>(
    () => ({
      onClose: () => engineRef.current?.setBbsOpen(false),
      onSetTab: (tab) => engineRef.current?.setBbsTab(tab),
      onSetDrawerExpanded: (expanded) => engineRef.current?.setBbsDrawerExpanded(expanded),
      onSetHideUi: (hide) => engineRef.current?.setBbsHideUi(hide),
      onSetFreeCam: (active) => engineRef.current?.setBbsFreeCam(active),
      onSetPlaying: (playing) => engineRef.current?.setBbsPlaying(playing),
      onSetPlayhead: (time) => engineRef.current?.setBbsPlayhead(time),
      onSetPlaybackSpeed: (speed) => engineRef.current?.setBbsPlaybackSpeed(speed),
      onSetShowPathPreview: (show) => engineRef.current?.setBbsShowPathPreview(show),
      onSetCameraRoll: (rad) => engineRef.current?.setBbsCameraRoll(rad),
      onSetCameraFov: (deg) => engineRef.current?.setBbsCameraFov(deg),
      onCreateProject: (name) => engineRef.current?.bbsCreateProject(name),
      onSelectProject: (id) => engineRef.current?.bbsSelectProject(id),
      onRenameProject: (name) => engineRef.current?.bbsRenameProject(name),
      onDuplicateProject: () => engineRef.current?.bbsDuplicateProject(),
      onDeleteProject: (id) => engineRef.current?.bbsDeleteProject(id),
      onUpdateProjectSettings: (partial) => engineRef.current?.bbsUpdateProjectSettings(partial),
      onExportProjectJson: () => engineRef.current?.bbsExportProjectJson(),
      onImportProjectJson: (raw) => engineRef.current?.bbsImportProjectJson(raw),
      onSaveFilm: () => {
        void engineRef.current?.exportBm2Film();
      },
      onCreateDemoScene: () => engineRef.current?.bbsCreateDemoScene(),
      onSpawnActor: (skin, name) => engineRef.current?.bbsSpawnActorHere(skin, name),
      onSelectActor: (id) => engineRef.current?.bbsSelectActor(id),
      onUpdateActor: (id, patch) => engineRef.current?.bbsUpdateActor(id, patch),
      onApplyEmote: (emote) => engineRef.current?.bbsApplyEmote(emote),
      onUpdateBone: (key, value) => engineRef.current?.bbsUpdateBone(key, value),
      onSetSelectedBone: (bone) => engineRef.current?.bbsSetSelectedBone(bone),
      onSetGizmoMode: (mode) => engineRef.current?.bbsSetGizmoMode(mode),
      onUpdateBoneVector: (kind, bone, vec) =>
        engineRef.current?.bbsUpdateBoneVector(kind, bone, vec),
      onResetBone: (bone) => engineRef.current?.bbsResetBone(bone),
      onAddPoseKeyframe: () => engineRef.current?.bbsAddPoseKeyframe(),
      onDeletePoseKeyframe: (id) => engineRef.current?.bbsDeletePoseKeyframe(id),
      onClearPoseKeyframes: () => engineRef.current?.bbsClearPoseKeyframes(),
      onDuplicateActor: (id) => engineRef.current?.bbsDuplicateActor(id),
      onDeleteActor: (id) => engineRef.current?.bbsDeleteActor(id),
      onTeleportToActor: (id) => engineRef.current?.bbsTeleportToActor(id),
      onStartReplayRecording: (actorId) => engineRef.current?.bbsStartReplayRecording(actorId),
      onStopReplayRecording: () => engineRef.current?.bbsStopReplayRecording(),
      onDeleteReplay: (id) => engineRef.current?.bbsDeleteReplay(id),
      onAddCameraKeyframe: () => engineRef.current?.bbsAddCameraKeyframe(),
      onSelectKeyframe: (id) => engineRef.current?.bbsSelectKeyframe(id),
      onDeleteKeyframe: (id) => engineRef.current?.bbsDeleteKeyframe(id),
      onClearCameraKeyframes: () => engineRef.current?.bbsClearCameraKeyframes(),
      onGenerateCameraMove: (kind) => engineRef.current?.bbsGenerateCameraMove(kind),
      onTakeSnapshot: () => engineRef.current?.bbsTakeSnapshot(),
      onToggleVideoRecording: () => engineRef.current?.bbsToggleVideoRecording(),
      onStartRenderExport: (opts) => engineRef.current?.bbsStartRenderExport(opts),
      onFreeCamVert: (dir) => engineRef.current?.setFreeCamVertButton(dir),
      onNotifyToast: (msg) => engineRef.current?.notifyStatusToast(msg, 2.0),
      onSpawnProp: (kind) => engineRef.current?.bbsSpawnProp(kind),
      onSelectProp: (id) => engineRef.current?.bbsSelectProp(id),
      onUpdateProp: (id, patch) => engineRef.current?.bbsUpdateProp(id, patch),
      onDuplicateProp: (id) => engineRef.current?.bbsDuplicateProp(id),
      onDeleteProp: (id) => engineRef.current?.bbsDeleteProp(id),
      onAddPropKeyframe: () => engineRef.current?.bbsAddPropKeyframe(),
      onDeletePropKeyframe: (id) => engineRef.current?.bbsDeletePropKeyframe(id),
      onClearPropKeyframes: () => engineRef.current?.bbsClearPropKeyframes(),
    }),
    []
  );

  const stageStyle: CSSProperties & Record<string, string | number> = isRotatedLandscape
    ? {
        position: 'fixed',
        top: 0,
        left: `${winSize.w}px`,
        width: `${stageW}px`,
        height: `${stageH}px`,
        transform: 'rotate(90deg)',
        transformOrigin: '0 0',
        containerType: 'size',
        '--sa-top': 'env(safe-area-inset-right)',
        '--sa-bottom': 'env(safe-area-inset-left)',
        '--sa-left': 'env(safe-area-inset-top)',
        '--sa-right': 'env(safe-area-inset-bottom)',
      }
    : {
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        containerType: 'size',
        '--sa-top': 'env(safe-area-inset-top)',
        '--sa-bottom': 'env(safe-area-inset-bottom)',
        '--sa-left': 'env(safe-area-inset-left)',
        '--sa-right': 'env(safe-area-inset-right)',
      };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#121418]">
      <div style={stageStyle} className="@container overflow-hidden bg-[#121418]">
        {/* Isolated WebGL canvas mount — React state never tears down the 3D loop */}
        <div ref={canvasMountRef} className="w-full h-full" />

        {hud && hud.mode === 'title' && (
          <TitleOverlay
            seed={hud.seed}
            touchMode={touchControlsEnabled}
            compactHeight={compactHeight}
            savedWorlds={savedWorlds}
            onCreateWorld={handleCreateWorld}
            onNewSeed={() => {
              const nextSeed = Math.floor(1000 + Math.random() * 8999);
              engineRef.current?.createNewWorld(nextSeed, `World #${nextSeed}`, false);
            }}
            onLoadWorld={(id) => void handleLoadWorld(id)}
            onRenameWorld={(id, name) => void handleRenameWorld(id, name)}
            onDeleteWorld={(id) => void handleDeleteWorld(id)}
            onImportFilm={handleImportFilm}
            onOpenSettings={handleOpenSettings}
            onOpenModCreator={() => setModCreatorOpen(true)}
            onOpenSkinEditor={() => setSkinEditorOpen(true)}
            onOpenEmoteCreator={() => setEmoteCreatorOpen(true)}
            onEnterLandscape={() => void tryLockLandscape(engineRef.current)}
          />
        )}

        {hud &&
          hud.mode === 'playing' &&
          touchControlsEnabled &&
          !settingsOpen &&
          !controlEditorOpen &&
          !commandOpen &&
          !builderSnap?.open &&
          (!bbs?.open || bbs.freeCam || bbs.recordingReplay) && (
            <MobileControls
              rotatedLandscape={isRotatedLandscape}
              isFlying={hud.isFlying || Boolean(bbs?.open && bbs.freeCam)}
              inWater={hud.isUnderwater}
              controlScale={settings.controlScale}
              controlOpacity={settings.controlOpacity}
              swapControls={settings.swapControls}
              showSprintButton={settings.showSprintButton}
              autoSprint={settings.autoSprint}
              customControlLayout={settings.customControlLayout}
              disableLookLayer={Boolean(
                bbs?.open &&
                  (bbs.activeTab === 'animation' || bbs.activeTab === 'props') &&
                  !animateLookMode
              )}
              onMove={handleTouchMove}
              onLookDelta={handleTouchLook}
              onMineChange={handleTouchMine}
              onPlace={handleTouchPlace}
              onJumpChange={handleTouchJump}
              onCrouchChange={handleTouchCrouch}
            />
          )}

        {hud && hud.mode === 'playing' && !bbs?.open && !builderSnap?.open && (
          <GameHud
            hud={hud}
            touchControlsEnabled={touchControlsEnabled}
            compactHeight={compactHeight}
            showPovButton={settings.showPovButton}
            showEmoteButton={settings.showEmoteButton !== false}
            showBbsButton={settings.showBbsButton !== false}
            showBuilderButton={settings.showBuilderButton !== false}
            bbsPlaying={Boolean(bbs?.playing)}
            bbsHasProjects={(bbs?.projects.length ?? 0) > 0}
            onCyclePov={() => engineRef.current?.cyclePovMode()}
            onOpenEmotes={() => {
              engineRef.current?.exitPointerLock();
              setEmoteWheelMode('play');
              setEmoteToAssign(null);
              setEmoteWheelOpen(true);
            }}
            onToggleTouchControls={() => setTouchControlsEnabled((v) => !v)}
            onOpenSettings={handleOpenSettings}
            onOpenCommandBar={() => {
              engineRef.current?.exitPointerLock();
              setCommandOpen(true);
            }}
            onOpenStudio={() => engineRef.current?.setBbsOpen(true)}
            onOpenBuilder={() => engineRef.current?.setBuilderOpen(true)}
            onTogglePlayAnimation={() => engineRef.current?.toggleBbsPlayback()}
            onSelectHotbar={(idx) => engineRef.current?.selectHotbarSlot(idx)}
            onDropItem={(entireStack) => engineRef.current?.dropHeldItem(entireStack)}
            onOpenInventory={() => engineRef.current?.setMode('inventory')}
            onPause={() => engineRef.current?.setMode('paused')}
            onToggleMute={() => engineRef.current?.toggleMute()}
          />
        )}

        {hud && hud.mode === 'playing' && builderSnap?.open && (
          <BuilderStudioOverlay
            snap={builderSnap}
            actions={{
              onClose: () => engineRef.current?.setBuilderOpen(false),
              onSetTool: (tool) => engineRef.current?.builder.setTool(tool),
              onSetFreeCam: (a) => engineRef.current?.builder.setFreeCam(a),
              onSetInputMode: (mode) => engineRef.current?.builder.setInputMode(mode),
              onSetFlySpeed: (s) => engineRef.current?.builder.setFlySpeed(s),
              onSetBrushShape: (sh) => engineRef.current?.builder.setBrushShape(sh),
              onSetBrushRadius: (r) => engineRef.current?.builder.setBrushRadius(r),
              onSetBrushHollow: (h) => engineRef.current?.builder.setBrushHollow(h),
              onSetBrushMask: (m) => engineRef.current?.builder.setBrushMask(m),
              onSetBrushStrength: (st) => engineRef.current?.builder.setBrushStrength(st),
              onSetSymmetry: (sym) => engineRef.current?.builder.setSymmetry(sym),
              onSetGizmoTarget: (t) => engineRef.current?.builder.setGizmoTarget(t),
              onSetGizmoMode: (m) => engineRef.current?.builder.setGizmoMode(m),
              onSetGizmoSize: (sz) => engineRef.current?.builder.setGizmoSize(sz),
              onSetPrimaryBlock: (bid, iid) => engineRef.current?.builder.setPrimaryBlock(bid, iid),
              onTogglePaletteBlock: (bid, iid) => engineRef.current?.builder.togglePaletteBlock(bid, iid),
              onSetPaletteWeight: (i, w) => engineRef.current?.builder.setPaletteWeight(i, w),
              onSetReplaceFrom: (v) => engineRef.current?.builder.setReplaceFrom(v),
              onApplyPrimary: (erase) => engineRef.current?.builder.applyPrimaryActionAtCursor(Boolean(erase)),
              onSetPos1: () => engineRef.current?.builder.setPos1AtCursor(),
              onSetPos2: () => engineRef.current?.builder.setPos2AtCursor(),
              onSetLineA: () => {
                const b = engineRef.current?.builder;
                if (!b) return;
                b.lineA = b.getActiveCursorBlock();
                b.showToast(`Line A set (${b.lineA.x}, ${b.lineA.y}, ${b.lineA.z})`);
                b.emit();
              },
              onSetLineBAndBuild: () => {
                const b = engineRef.current?.builder;
                if (!b) return;
                if (!b.lineA) {
                  b.showToast('Set Line Point A first');
                  return;
                }
                b.lineB = b.getActiveCursorBlock();
                b.commitLine();
              },
              onClearLine: () => {
                const b = engineRef.current?.builder;
                if (!b) return;
                b.lineA = null;
                b.lineB = null;
                b.emit();
              },
              onSelectionFill: (mode) => engineRef.current?.builder.selectionFill(mode),
              onSelectionClear: () => engineRef.current?.builder.selectionClear(),
              onSelectionReplace: () => engineRef.current?.builder.selectionReplace(),
              onSelectionCopy: (cut) => engineRef.current?.builder.selectionCopy(Boolean(cut)),
              onSelectionStack: (ax, dir, cnt) => engineRef.current?.builder.selectionStack(ax, dir, cnt),
              onRotatePaste90: () => engineRef.current?.builder.rotatePaste90(),
              onFlipPaste: (ax) => engineRef.current?.builder.flipPaste(ax),
              onStampPaste: () => engineRef.current?.builder.stampPaste(),
              onSaveBlueprint: (name) => engineRef.current?.builder.saveSelectionBlueprint(name),
              onLoadBlueprint: (bp) => engineRef.current?.builder.loadBlueprintToPaste(bp),
              onDeleteBlueprint: (id) => engineRef.current?.builder.deleteBlueprint(id),
              onUndo: () => engineRef.current?.builder.undo(),
              onRedo: () => engineRef.current?.builder.redo(),
              onTeleportPlayerHere: () => engineRef.current?.builder.teleportPlayerHere(),
              onFreeCamMove: (fwd, right, up) => engineRef.current?.setBuilderFreeCamMove(fwd, right, up),
              onJoyMove: (fwd, right) => engineRef.current?.setBuilderJoyMove(fwd, right),
              onVertMove: (up) => engineRef.current?.setBuilderVertMove(up),
            } satisfies BuilderStudioActions}
          />
        )}

        {hud && hud.mode === 'playing' && bbs?.open && (
          <BbsStudioOverlay
            bbs={bbs}
            statusToast={hud.statusToast}
            hotbar={hud.hotbar}
            selectedHotbarIndex={hud.selectedHotbarIndex}
            touchControlsEnabled={touchControlsEnabled}
            compactHeight={compactHeight}
            animateLookMode={animateLookMode}
            onToggleAnimateLookMode={() => setAnimateLookMode((v) => !v)}
            onSelectHotbar={(idx) => engineRef.current?.selectHotbarSlot(idx)}
            onDropItem={(entireStack) => engineRef.current?.dropHeldItem(entireStack)}
            renderedVideo={renderedVideo}
            onDismissRenderedVideo={() => setRenderedVideo(null)}
            actions={bbsActions}
          />
        )}

        {hud && hud.mode === 'playing' && commandOpen && (
          <CommandBar
            isFlying={hud.isFlying}
            isCreative={hud.isCreative}
            onTeleportBiome={(biome) => engineRef.current?.teleportToBiome(biome)}
            onTeleportSettlement={(type) => engineRef.current?.teleportToSettlement(type)}
            onGiveItem={(itemId, count) => engineRef.current?.giveItem(itemId, count)}
            onSetTime={(preset) => engineRef.current?.setTimePreset(preset)}
            onSetWeather={(weather) => engineRef.current?.setWeather(weather)}
            onToggleFly={(forceState) => engineRef.current?.toggleFly(forceState)}
            onSetCreative={(enabled) => engineRef.current?.setCreativeMode(enabled)}
            onClose={() => setCommandOpen(false)}
          />
        )}

        {hud && hud.mode === 'inventory' && (
          <InventoryModal
            hud={hud}
            touchMode={touchControlsEnabled}
            rotatedLandscape={isRotatedLandscape}
            viewportWidth={winSize.w}
            compactHeight={compactHeight}
            canQuickCraft={canQuickCraft}
            onSlotClick={(zone, idx, rightClick) =>
              engineRef.current?.handleInventorySlotClick(zone, idx, rightClick)
            }
            onTakeCraftOutput={() => engineRef.current?.handleTakeCraftOutput()}
            onQuickCraft={(recipeIndex) =>
              engineRef.current?.handleQuickCraft(recipeIndex, CRAFTING_RECIPES)
            }
            onCraftModRecipe={(inputs, outputId, outputCount) => {
              const res = engineRef.current?.craftModRecipe(inputs, outputId, outputCount);
              if (res && !res.ok) {
                engineRef.current?.showToast(res.message, 2.0);
              }
            }}
            onGiveItem={(itemId, count) => engineRef.current?.giveItem(itemId, count)}
            onClose={() => engineRef.current?.setMode('playing')}
          />
        )}

        {hud && hud.activeStation === 'anvil' && (
          <AnvilModal
            heldSlot={hud.hotbar[hud.selectedHotbarIndex]}
            onApply={(customName, enchantment, repair) => {
              engineRef.current?.applyAnvilEdit(customName, enchantment, repair);
            }}
            onClose={() => engineRef.current?.closeStation()}
          />
        )}

        {hud && hud.activeStation === 'furnace' && (
          <FurnaceModal
            onSmelt={(inputId, fuelId) =>
              engineRef.current?.smeltInFurnace(inputId, fuelId) ?? { ok: false, message: 'Engine unavailable' }
            }
            onClose={() => engineRef.current?.closeStation()}
          />
        )}

        {hud && hud.activeStation === 'brewing' && (
          <BrewingModal
            onBrew={(potionId) =>
              engineRef.current?.brewPotion(potionId) ?? { ok: false, message: 'Engine unavailable' }
            }
            onClose={() => engineRef.current?.closeStation()}
          />
        )}

        {hud && hud.tradingVillager && (
          <TradeModal
            onTrade={(costItem, costCount, rewardItem, rewardCount) =>
              engineRef.current?.tradeWithVillager(costItem, costCount, rewardItem, rewardCount) ?? {
                ok: false,
                message: 'Engine unavailable',
              }
            }
            onClose={() => engineRef.current?.closeTrading()}
          />
        )}

        {hud && hud.mode === 'chest' && (
          <ChestModal
            hud={hud}
            touchMode={touchControlsEnabled}
            rotatedLandscape={isRotatedLandscape}
            viewportWidth={winSize.w}
            compactHeight={compactHeight}
            onSlotClick={(zone, idx, rightClick) =>
              engineRef.current?.handleInventorySlotClick(zone, idx, rightClick)
            }
            onTakeAll={() => engineRef.current?.handleTakeAllChest()}
            onClose={() => engineRef.current?.setMode('playing')}
          />
        )}

        {hud &&
          (hud.mode === 'paused' || hud.mode === 'victory' || hud.mode === 'dusk') && (
            <GameModals
              hud={hud}
              onResume={() => engineRef.current?.setMode('playing')}
              onSaveWorld={async () => {
                await engineRef.current?.saveCurrentWorld();
                await refreshSavedWorlds();
              }}
              onOpenSettings={handleOpenSettings}
              onRestart={() => {
                engineRef.current?.restartWorld();
                void refreshSavedWorlds();
              }}
              onContinueEndless={() => engineRef.current?.continueEndless()}
              onToggleMute={() => engineRef.current?.toggleMute()}
              onReturnTitle={async () => {
                await engineRef.current?.saveCurrentWorld();
                engineRef.current?.setMode('title');
                await refreshSavedWorlds();
              }}
            />
          )}

        {settingsOpen && (
          <SettingsModal
            settings={settings}
            onChange={handleApplySettings}
            onEnterLandscape={() => void tryLockLandscape(engineRef.current)}
            onOpenControlEditor={() => {
              setSettingsOpen(false);
              setControlEditorOpen(true);
            }}
            onOpenEmotes={() => {
              engineRef.current?.exitPointerLock();
              setEmoteWheelMode('play');
              setEmoteToAssign(null);
              setEmoteWheelOpen(true);
            }}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {controlEditorOpen && (
          <ControlLayoutEditor
            settings={settings}
            rotatedLandscape={isRotatedLandscape}
            onSave={handleApplySettings}
            onClose={() => setControlEditorOpen(false)}
          />
        )}

        {modCreatorOpen && (
          <ModCreatorModal onClose={() => setModCreatorOpen(false)} />
        )}

        {skinEditorOpen && (
          <SkinModelEditorModal
            onApplied={(model) => engineRef.current?.applyCustomSkinModel(model)}
            onClose={() => setSkinEditorOpen(false)}
          />
        )}

        <EmoteCreatorModal
          open={emoteCreatorOpen}
          onClose={() => setEmoteCreatorOpen(false)}
          onRequestAssignToWheel={(emote) => {
            setEmoteToAssign(emote);
            setEmoteWheelMode('assign');
            setEmoteWheelOpen(true);
          }}
        />

        <EmoteWheelModal
          open={emoteWheelOpen}
          mode={emoteWheelMode}
          slots={emoteWheelSlots}
          emoteToAssign={emoteToAssign}
          onSlotsChange={setEmoteWheelSlots}
          onPlayEmote={(emote) => engineRef.current?.playEmote(emote)}
          onClose={() => {
            setEmoteWheelOpen(false);
            setEmoteToAssign(null);
          }}
        />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <GameErrorBoundary>
      <GameShell />
    </GameErrorBoundary>
  );
}
