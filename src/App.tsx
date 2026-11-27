/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { InventoryModal } from './components/InventoryModal';
import { MobileControls } from './components/MobileControls';
import { SettingsModal } from './components/SettingsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { VoxelGameEngine } from './game/engine';
import {
  deleteSavedWorld,
  listSavedWorlds,
  loadPerformanceSettings,
  loadWorldFromDB,
  PerformanceSettings,
  SavedWorldSummary,
} from './game/storage';
import { CRAFTING_RECIPES, CraftingRecipe, HudSnapshot } from './game/types';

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

async function tryLockLandscape(): Promise<void> {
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
    // CSS full-screen landscape fallback handles environments that block orientation.lock
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VoxelGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [touchControlsEnabled, setTouchControlsEnabled] = useState<boolean>(() =>
    detectInitialTouch()
  );
  const [settings, setSettings] = useState<PerformanceSettings>(() =>
    loadPerformanceSettings()
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savedWorlds, setSavedWorlds] = useState<SavedWorldSummary[]>([]);
  const [winSize, setWinSize] = useState<{ w: number; h: number }>(() =>
    getViewportSize()
  );

  // Force full-screen widescreen landscape even on portrait phones/iframes
  const isRotatedLandscape = settings.forceLandscape && winSize.h > winSize.w;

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
    engineRef.current = engine;
    void refreshSavedWorlds();
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [refreshSavedWorlds]);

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
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine || !hud) return;

      if (settingsOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setSettingsOpen(false);
        }
        return;
      }

      if (hud.mode === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          engine.startGame();
        }
        return;
      }

      if (e.code === 'KeyE') {
        e.preventDefault();
        if (hud.mode === 'playing') {
          engine.setMode('inventory');
        } else if (hud.mode === 'inventory') {
          engine.setMode('playing');
        }
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (hud.mode === 'inventory') {
          engine.setMode('playing');
        } else if (hud.mode === 'playing') {
          engine.setMode('paused');
        } else if (hud.mode === 'paused') {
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
  }, [hud, settingsOpen]);

  const canQuickCraft = useCallback((recipe: CraftingRecipe): boolean => {
    return engineRef.current ? engineRef.current.inventory.canQuickCraft(recipe) : false;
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

  const handleApplySettings = useCallback((next: PerformanceSettings) => {
    setSettings(next);
    engineRef.current?.applySettings(next);
  }, []);

  const handleStartNew = useCallback(() => {
    if (touchControlsEnabled) {
      void tryLockLandscape();
    }
    engineRef.current?.startGame();
    void refreshSavedWorlds();
  }, [touchControlsEnabled, refreshSavedWorlds]);

  const handleLoadWorld = useCallback(
    async (id: string) => {
      const rec = await loadWorldFromDB(id);
      if (!rec || !engineRef.current) return;
      if (touchControlsEnabled) {
        void tryLockLandscape();
      }
      engineRef.current.loadSavedWorld(rec);
      engineRef.current.startGame();
    },
    [touchControlsEnabled]
  );

  const handleDeleteWorld = useCallback(
    async (id: string) => {
      await deleteSavedWorld(id);
      await refreshSavedWorlds();
    },
    [refreshSavedWorlds]
  );

  const handleOpenSettings = useCallback(() => {
    engineRef.current?.exitPointerLock();
    setSettingsOpen(true);
  }, []);

  const stageStyle: CSSProperties = isRotatedLandscape
    ? {
        position: 'fixed',
        top: 0,
        left: `${winSize.w}px`,
        width: `${winSize.h}px`,
        height: `${winSize.w}px`,
        transform: 'rotate(90deg)',
        transformOrigin: '0 0',
      }
    : {
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
      };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#121418]">
      <div style={stageStyle} className="overflow-hidden bg-[#121418]">
        {/* Isolated WebGL canvas mount — React state never tears down the 3D loop */}
        <div ref={canvasMountRef} className="w-full h-full" />

        {hud && hud.mode === 'title' && (
          <TitleOverlay
            seed={hud.seed}
            touchMode={touchControlsEnabled}
            savedWorlds={savedWorlds}
            onStartNew={handleStartNew}
            onNewSeed={() => {
              const nextSeed = Math.floor(1000 + Math.random() * 8999);
              engineRef.current?.createNewWorld(nextSeed, `Valley #${nextSeed}`, false);
            }}
            onLoadWorld={(id) => void handleLoadWorld(id)}
            onDeleteWorld={(id) => void handleDeleteWorld(id)}
            onOpenSettings={handleOpenSettings}
            onEnterLandscape={() => void tryLockLandscape()}
          />
        )}

        {hud && hud.mode === 'playing' && touchControlsEnabled && !settingsOpen && (
          <MobileControls
            rotatedLandscape={isRotatedLandscape}
            onMove={handleTouchMove}
            onLookDelta={handleTouchLook}
            onMineChange={handleTouchMine}
            onPlace={handleTouchPlace}
            onJumpChange={handleTouchJump}
          />
        )}

        {hud && hud.mode === 'playing' && (
          <GameHud
            hud={hud}
            touchControlsEnabled={touchControlsEnabled}
            onToggleTouchControls={() => setTouchControlsEnabled((v) => !v)}
            onOpenSettings={handleOpenSettings}
            onSelectHotbar={(idx) => engineRef.current?.selectHotbarSlot(idx)}
            onOpenInventory={() => engineRef.current?.setMode('inventory')}
            onPause={() => engineRef.current?.setMode('paused')}
            onToggleMute={() => engineRef.current?.toggleMute()}
          />
        )}

        {hud && hud.mode === 'inventory' && (
          <InventoryModal
            hud={hud}
            touchMode={touchControlsEnabled}
            canQuickCraft={canQuickCraft}
            onSlotClick={(zone, idx, rightClick) =>
              engineRef.current?.handleInventorySlotClick(zone, idx, rightClick)
            }
            onTakeCraftOutput={() => engineRef.current?.handleTakeCraftOutput()}
            onQuickCraft={(recipeIndex) =>
              engineRef.current?.handleQuickCraft(recipeIndex, CRAFTING_RECIPES)
            }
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
                engineRef.current?.restartValley();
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
            onEnterLandscape={() => void tryLockLandscape()}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
