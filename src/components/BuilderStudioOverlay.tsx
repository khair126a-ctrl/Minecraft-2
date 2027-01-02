import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  BookmarkPlus,
  Camera,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Copy,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  GripHorizontal,
  Hammer,
  Layers,
  Minus,
  Mountain,
  Move,
  Paintbrush,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Redo2,
  RotateCw,
  Scissors,
  Search,
  Sparkles,
  Spline,
  SquareDashedMousePointer,
  Trash2,
  Undo2,
  UserCheck,
  Wand2,
  Waves,
  X,
} from 'lucide-react';
import {
  BrushMask,
  BrushShape,
  BuilderBlueprint,
  BuilderGizmoMode,
  BuilderGizmoTarget,
  BuilderSnapshot,
  BuilderTool,
  getSelectionBounds,
  listAllBuilderBlocks,
  SymmetryMode,
} from '../game/builderTypes';
import { getItemIconDataUrl } from '../game/textures';
import { BLOCK_DEFS, BlockId, ItemId } from '../game/types';

export interface BuilderStudioActions {
  onClose: () => void;
  onSetTool: (tool: BuilderTool) => void;
  onSetFreeCam: (active: boolean) => void;
  onSetFlySpeed: (speed: number) => void;
  onSetBrushShape: (shape: BrushShape) => void;
  onSetBrushRadius: (r: number) => void;
  onSetBrushHollow: (hollow: boolean) => void;
  onSetBrushMask: (mask: BrushMask) => void;
  onSetBrushStrength: (s: number) => void;
  onSetSymmetry: (mode: SymmetryMode) => void;
  onSetGizmoTarget: (target: BuilderGizmoTarget) => void;
  onSetGizmoMode: (mode: BuilderGizmoMode) => void;
  onSetGizmoSize: (size: number) => void;
  onSetPrimaryBlock: (blockId: BlockId, itemId?: ItemId) => void;
  onTogglePaletteBlock: (blockId: BlockId, itemId?: ItemId) => void;
  onSetPaletteWeight: (idx: number, weight: number) => void;
  onSetReplaceFrom: (v: BlockId | 'any_solid') => void;
  onApplyPrimary: (erase?: boolean) => void;
  onSetPos1: () => void;
  onSetPos2: () => void;
  onSetLineA: () => void;
  onSetLineBAndBuild: () => void;
  onClearLine: () => void;
  onSelectionFill: (mode: 'fill' | 'hollow' | 'walls' | 'outline') => void;
  onSelectionClear: () => void;
  onSelectionReplace: () => void;
  onSelectionCopy: (cut?: boolean) => void;
  onSelectionStack: (axis: 'x' | 'y' | 'z', dir: 1 | -1, count: number) => void;
  onRotatePaste90: () => void;
  onFlipPaste: (axis: 'x' | 'z') => void;
  onStampPaste: () => void;
  onSaveBlueprint: (name: string) => void;
  onLoadBlueprint: (bp: BuilderBlueprint) => void;
  onDeleteBlueprint: (id: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onTeleportPlayerHere: () => void;
  onFreeCamMove: (fwd: number, right: number, up: number) => void;
}

interface BuilderStudioOverlayProps {
  snap: BuilderSnapshot;
  actions: BuilderStudioActions;
}

export const BuilderStudioOverlay: React.FC<BuilderStudioOverlayProps> = ({
  snap,
  actions,
}) => {
  const [sideTab, setSideTab] = useState<'tool' | 'palette' | 'select' | 'library'>('tool');
  const [panelOpen, setPanelOpen] = useState(true);
  const [blockSearch, setBlockSearch] = useState('');
  const [paletteMixMode, setPaletteMixMode] = useState(false);
  const [bpName, setBpName] = useState('');
  const [stackAxis, setStackAxis] = useState<'x' | 'y' | 'z'>('x');
  const [stackDir, setStackDir] = useState<1 | -1>(1);
  const [stackCount, setStackCount] = useState(3);
  const [showFlyPad, setShowFlyPad] = useState(true);
  const [padPos, setPadPos] = useState<{ x: number; y: number } | null>(null);
  const padDragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);

  const allBlocks = useMemo(() => listAllBuilderBlocks(), []);
  const filteredBlocks = useMemo(() => {
    const q = blockSearch.trim().toLowerCase();
    if (!q) return allBlocks;
    return allBlocks.filter((b) => b.name.toLowerCase().includes(q));
  }, [allBlocks, blockSearch]);

  const selBounds = useMemo(
    () => getSelectionBounds(snap.pos1, snap.pos2),
    [snap.pos1, snap.pos2]
  );

  if (!snap.open) return null;

  const toolRailBtn = (
    active: boolean,
    activeClass = 'bg-amber-500/90 border-amber-300 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
  ) =>
    `flex flex-col items-center justify-center gap-0.5 w-11 h-11 rounded-xl border text-[9px] font-bold transition-all cursor-pointer shrink-0 ${
      active
        ? activeClass
        : 'bg-[#1A202D] border-white/10 text-slate-300 hover:bg-[#242C3D] hover:text-white'
    }`;

  const onPadGripDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const wrap = viewportRef.current;
    const el = padRef.current;
    if (!wrap || !el) return;
    const wr = wrap.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    padDragRef.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      ox: er.left - wr.left,
      oy: er.top - wr.top,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPadGripMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!padDragRef.current.active) return;
    const wrap = viewportRef.current;
    const el = padRef.current;
    if (!wrap || !el) return;
    const wr = wrap.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const nx = Math.max(6, Math.min(wr.width - er.width - 6, padDragRef.current.ox + (e.clientX - padDragRef.current.sx)));
    const ny = Math.max(6, Math.min(wr.height - er.height - 6, padDragRef.current.oy + (e.clientY - padDragRef.current.sy)));
    setPadPos({ x: nx, y: ny });
  };

  const onPadGripUp = (e: React.PointerEvent<HTMLDivElement>) => {
    padDragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const bindFlyBtn = (fwd: number, right: number, up: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      actions.onFreeCamMove(fwd, right, up);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.stopPropagation();
      actions.onFreeCamMove(0, 0, 0);
    },
    onPointerLeave: () => actions.onFreeCamMove(0, 0, 0),
    onPointerCancel: () => actions.onFreeCamMove(0, 0, 0),
  });

  const cycleSymmetry = () => {
    const order: SymmetryMode[] = ['off', 'x', 'z', 'xz'];
    const idx = order.indexOf(snap.symmetry);
    const next = order[(idx + 1) % order.length];
    actions.onSetSymmetry(next);
    if (next !== 'off') actions.onSetGizmoTarget('symmetry');
  };

  const toggleSmartGizmo = () => {
    if (snap.gizmoTarget !== 'none') {
      actions.onSetGizmoTarget('none');
      return;
    }
    if (snap.tool === 'select') actions.onSetGizmoTarget(snap.pos1 && snap.pos2 ? 'selection' : 'pos1');
    else if (snap.tool === 'paste') actions.onSetGizmoTarget('paste');
    else actions.onSetGizmoTarget('brush');
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col pointer-events-none text-slate-100 select-none font-sans">
      {/* Compact Modern Top Header Bar (matches Emote Creator Studio) */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 bg-[#0F131C]/95 border-b border-white/10">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-600/20 border border-amber-400/40 shrink-0">
            <Hammer className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[10px] font-black tracking-wider uppercase text-amber-200 hidden sm:inline">
              Builder Studio
            </span>
          </div>

          <div className="px-2 py-1 rounded-lg bg-[#090C12] border border-white/10 text-[10px] font-mono text-slate-300 hidden md:flex items-center gap-1.5">
            <span className="text-sky-300">
              {Math.floor(snap.camPos.x)}, {Math.floor(snap.camPos.y)}, {Math.floor(snap.camPos.z)}
            </span>
            {snap.hitPos && (
              <>
                <span className="text-slate-600">·</span>
                <span className="text-amber-300">
                  Target {snap.hitPos.x},{snap.hitPos.y},{snap.hitPos.z}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={actions.onUndo}
              disabled={!snap.canUndo}
              className="p-1.5 rounded-lg bg-[#191F2B] border border-white/10 text-slate-300 hover:bg-[#242C3D] disabled:opacity-35 cursor-pointer"
              title={`Undo (${snap.undoCount})`}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={actions.onRedo}
              disabled={!snap.canRedo}
              className="p-1.5 rounded-lg bg-[#191F2B] border border-white/10 text-slate-300 hover:bg-[#242C3D] disabled:opacity-35 cursor-pointer"
              title={`Redo (${snap.redoCount})`}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {/* Gizmo Quick Mode Switch */}
          <div className="flex items-center rounded-lg overflow-hidden border border-white/10 bg-[#141923]">
            <button
              type="button"
              onClick={() => actions.onSetGizmoMode('translate')}
              className={`px-2 py-1 text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                snap.gizmoMode === 'translate' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
              title="Move Gizmo"
            >
              <Move className="w-3 h-3" />
              <span className="hidden sm:inline">Move</span>
            </button>
            <button
              type="button"
              onClick={() => actions.onSetGizmoMode('rotate')}
              className={`px-2 py-1 text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                snap.gizmoMode === 'rotate' ? 'bg-violet-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
              title="Rotate Gizmo (Paste preview)"
            >
              <RotateCw className="w-3 h-3" />
              <span className="hidden sm:inline">Rotate</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => actions.onSetFreeCam(!snap.freeCam)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
              snap.freeCam
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                : 'bg-[#191F2B] border-white/10 text-slate-300'
            }`}
            title="Toggle Freestyle FreeCam"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{snap.freeCam ? 'FreeCam' : 'Player'}</span>
          </button>

          <button
            type="button"
            onClick={actions.onTeleportPlayerHere}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#191F2B] border border-white/10 hover:bg-[#252E3F] text-slate-200 cursor-pointer"
            title="Teleport Player to FreeCam"
          >
            <UserCheck className="w-3.5 h-3.5 text-sky-300" />
            <span className="hidden lg:inline">TP Here</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFlyPad((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
              showFlyPad
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                : 'bg-[#191F2B] border-white/10 text-slate-400'
            }`}
            title="Show/Hide Draggable Fly Pad"
          >
            <GripHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            className="p-1.5 rounded-lg bg-[#191F2B] border border-white/10 text-slate-200 hover:bg-[#252E3F] cursor-pointer"
            title={panelOpen ? 'Hide Inspector' : 'Show Inspector'}
          >
            {panelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={actions.onClose}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-950/90 border border-rose-500/50 text-rose-100 hover:bg-rose-800/90 cursor-pointer"
            title="Exit Builder Studio"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </header>

      {/* Main 3-Pane Studio Body (Center is 100% live interactive 3D world) */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row">
        {/* Compact Left Vertical Tool Rail */}
        <aside className="pointer-events-auto flex md:flex-col items-center gap-1.5 p-1.5 bg-[#0D1119]/95 border-b md:border-b-0 md:border-r border-white/10 overflow-x-auto md:overflow-y-auto shrink-0">
          <button type="button" onClick={() => actions.onSetTool('brush')} className={toolRailBtn(snap.tool === 'brush')}>
            <Box className="w-4 h-4" />
            <span>Brush</span>
          </button>
          <button
            type="button"
            onClick={() => actions.onSetTool('paint')}
            className={toolRailBtn(snap.tool === 'paint', 'bg-sky-500/90 border-sky-300 text-slate-950')}
          >
            <Paintbrush className="w-4 h-4" />
            <span>Paint</span>
          </button>
          <button
            type="button"
            onClick={() => actions.onSetTool('smooth')}
            className={toolRailBtn(snap.tool === 'smooth', 'bg-violet-500/90 border-violet-300 text-white')}
          >
            <Waves className="w-4 h-4" />
            <span>Smooth</span>
          </button>
          <button
            type="button"
            onClick={() => actions.onSetTool('raise')}
            className={toolRailBtn(snap.tool === 'raise', 'bg-emerald-500/90 border-emerald-300 text-slate-950')}
          >
            <Mountain className="w-4 h-4" />
            <span>Raise</span>
          </button>
          <button
            type="button"
            onClick={() => actions.onSetTool('lower')}
            className={toolRailBtn(snap.tool === 'lower', 'bg-rose-500/90 border-rose-300 text-white')}
          >
            <Minus className="w-4 h-4" />
            <span>Lower</span>
          </button>
          <button
            type="button"
            onClick={() => actions.onSetTool('line')}
            className={toolRailBtn(snap.tool === 'line', 'bg-cyan-500/90 border-cyan-300 text-slate-950')}
          >
            <Spline className="w-4 h-4" />
            <span>Line</span>
          </button>
          <button
            type="button"
            onClick={() => {
              actions.onSetTool('select');
              setSideTab('select');
            }}
            className={toolRailBtn(snap.tool === 'select', 'bg-emerald-500/90 border-emerald-300 text-slate-950')}
          >
            <SquareDashedMousePointer className="w-4 h-4" />
            <span>Select</span>
          </button>
          <button
            type="button"
            onClick={() => {
              actions.onSetTool('paste');
              setSideTab('library');
            }}
            className={toolRailBtn(snap.tool === 'paste', 'bg-violet-500/90 border-violet-300 text-white')}
          >
            <ClipboardPaste className="w-4 h-4" />
            <span>Paste</span>
          </button>

          <div className="hidden md:block w-8 h-px bg-white/10 my-0.5" />

          <button
            type="button"
            onClick={cycleSymmetry}
            className={toolRailBtn(snap.symmetry !== 'off', 'bg-rose-500/85 border-rose-300 text-white')}
            title="Cycle Symmetry Mirror (Off / X / Z / X+Z)"
          >
            <FlipHorizontal2 className="w-4 h-4" />
            <span>{snap.symmetry === 'off' ? 'Sym' : snap.symmetry.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={toggleSmartGizmo}
            className={toolRailBtn(snap.gizmoTarget !== 'none', 'bg-sky-500/90 border-sky-300 text-slate-950')}
            title="Toggle 3D Transform Gizmo"
          >
            <Move className="w-4 h-4" />
            <span>Gizmo</span>
          </button>
        </aside>

        {/* Transparent Unobstructed Live 3D Viewport */}
        <div ref={viewportRef} className="relative flex-1 min-w-0 min-h-0 pointer-events-none">
          {/* Thin Center Crosshair */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="relative w-5 h-5 flex items-center justify-center opacity-80">
              <div className="w-3.5 h-0.5 bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
              <div className="absolute w-0.5 h-3.5 bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
            </div>
          </div>

          {/* Toast Notification */}
          {snap.toast && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-[#0F131C]/95 border border-amber-400/50 text-xs font-bold text-amber-100 shadow-lg whitespace-nowrap">
              {snap.toast}
            </div>
          )}

          {/* Active Gizmo Badge */}
          {snap.gizmoTarget !== 'none' && (
            <div className="pointer-events-auto absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F131C]/92 border border-sky-400/50 text-[10px] font-bold text-sky-200">
              <Move className="w-3 h-3" />
              <span>Gizmo: {snap.gizmoTarget.toUpperCase()}</span>
              <button
                type="button"
                onClick={() => actions.onSetGizmoTarget('none')}
                className="ml-1 text-slate-400 hover:text-white cursor-pointer"
                title="Hide Gizmo"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Draggable Free Cam Fly Pad (matches Emote Creator pad feel) */}
          {snap.freeCam && showFlyPad && (
            <div
              ref={padRef}
              style={
                padPos
                  ? { left: padPos.x, top: padPos.y }
                  : { left: 12, bottom: 64 }
              }
              className="pointer-events-auto absolute w-[124px] rounded-2xl bg-[#0F131C]/92 border border-white/15 p-1.5 shadow-2xl touch-none"
            >
              <div
                onPointerDown={onPadGripDown}
                onPointerMove={onPadGripMove}
                onPointerUp={onPadGripUp}
                onPointerCancel={onPadGripUp}
                className="flex items-center justify-between gap-1 px-1.5 py-0.5 mb-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 cursor-grab active:cursor-grabbing"
              >
                <span className="text-[8px] font-black uppercase tracking-wider text-emerald-300">Fly Pad</span>
                <GripHorizontal className="w-3 h-3 text-emerald-300" />
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button type="button" {...bindFlyBtn(0, 0, -1)} className="h-7 rounded-lg bg-[#1A2232] border border-white/10 text-[9px] font-bold text-rose-200 active:bg-rose-500/40 cursor-pointer">DN</button>
                <button type="button" {...bindFlyBtn(1, 0, 0)} className="h-7 rounded-lg bg-[#1A2232] border border-white/10 flex items-center justify-center active:bg-sky-500/40 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" {...bindFlyBtn(0, 0, 1)} className="h-7 rounded-lg bg-[#1A2232] border border-white/10 text-[9px] font-bold text-emerald-200 active:bg-emerald-500/40 cursor-pointer">UP</button>
                <button type="button" {...bindFlyBtn(0, -1, 0)} className="h-7 rounded-lg bg-[#1A2232] border border-white/10 flex items-center justify-center active:bg-sky-500/40 cursor-pointer"><ArrowLeft className="w-3.5 h-3.5" /></button>
                <button type="button" {...bindFlyBtn(-1, 0, 0)} className="h-7 rounded-lg bg-[#1A2232] border border-white/10 flex items-center justify-center active:bg-sky-500/40 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                <button type="button" {...bindFlyBtn(0, 1, 0)} className="h-7 rounded-lg bg-[#1A2232] border border-white/10 flex items-center justify-center active:bg-sky-500/40 cursor-pointer"><ArrowRight className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          )}

          {/* Bottom Floating Context Action Dock */}
          <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0F131C]/95 border border-white/15 shadow-2xl max-w-[96%]">
            {(snap.tool === 'brush' || snap.tool === 'paint' || snap.tool === 'smooth' || snap.tool === 'raise' || snap.tool === 'lower') && (
              <>
                <button
                  type="button"
                  onClick={() => actions.onApplyPrimary(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{snap.tool === 'brush' ? 'Build' : snap.tool === 'paint' ? 'Paint' : snap.tool === 'smooth' ? 'Smooth' : snap.tool === 'raise' ? 'Raise' : 'Lower'}</span>
                </button>
                {snap.tool === 'brush' && (
                  <button
                    type="button"
                    onClick={() => actions.onApplyPrimary(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600/85 hover:bg-rose-500 text-white cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Erase</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => actions.onSetGizmoTarget(snap.gizmoTarget === 'brush' ? 'none' : 'brush')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    snap.gizmoTarget === 'brush'
                      ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                      : 'bg-[#1A202D] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <Move className="w-3.5 h-3.5" />
                  <span>Brush Gizmo</span>
                </button>
              </>
            )}

            {snap.tool === 'line' && (
              <>
                <button type="button" onClick={actions.onSetLineA} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-500/25 border border-sky-400/60 text-sky-200 cursor-pointer">
                  Set A {snap.lineA ? `(${snap.lineA.x},${snap.lineA.y},${snap.lineA.z})` : ''}
                </button>
                <button type="button" onClick={actions.onSetLineBAndBuild} className="px-3 py-1.5 rounded-lg text-xs font-black bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer">
                  Set B &amp; Build
                </button>
                {(snap.lineA || snap.lineB) && (
                  <button type="button" onClick={actions.onClearLine} className="px-2 py-1.5 rounded-lg text-xs font-bold bg-[#1A202D] border border-white/10 text-slate-300 cursor-pointer">
                    Clear
                  </button>
                )}
              </>
            )}

            {snap.tool === 'select' && (
              <>
                <button type="button" onClick={actions.onSetPos1} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-500/25 border border-sky-400/60 text-sky-200 cursor-pointer">
                  Pos1
                </button>
                <button type="button" onClick={actions.onSetPos2} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/25 border border-amber-400/60 text-amber-200 cursor-pointer">
                  Pos2
                </button>
                <button type="button" onClick={() => actions.onSelectionFill('fill')} className="px-2.5 py-1.5 rounded-lg text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer">
                  Fill
                </button>
                <button type="button" onClick={() => actions.onSelectionFill('walls')} className="px-2 py-1.5 rounded-lg text-xs font-bold bg-[#1A202D] border border-white/10 text-slate-200 hover:bg-[#262F42] cursor-pointer">
                  Walls
                </button>
                <button type="button" onClick={() => actions.onSelectionCopy(false)} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold bg-violet-500/25 border border-violet-400/50 text-violet-200 cursor-pointer">
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
                <button type="button" onClick={actions.onSelectionClear} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold bg-rose-600/80 hover:bg-rose-500 text-white cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {snap.tool === 'paste' && (
              <>
                <button type="button" onClick={actions.onRotatePaste90} disabled={!snap.clipboard} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold bg-[#1A202D] border border-white/10 text-slate-200 disabled:opacity-35 cursor-pointer">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>90°</span>
                </button>
                <button type="button" onClick={() => actions.onFlipPaste('x')} disabled={!snap.clipboard} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold bg-[#1A202D] border border-white/10 text-slate-200 disabled:opacity-35 cursor-pointer">
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span>Flip X</span>
                </button>
                <button type="button" onClick={() => actions.onFlipPaste('z')} disabled={!snap.clipboard} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold bg-[#1A202D] border border-white/10 text-slate-200 disabled:opacity-35 cursor-pointer">
                  <FlipVertical2 className="w-3.5 h-3.5" />
                  <span>Flip Z</span>
                </button>
                <button type="button" onClick={actions.onStampPaste} disabled={!snap.clipboard} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black bg-violet-500 hover:bg-violet-400 text-white disabled:opacity-35 cursor-pointer">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Stamp Paste</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right Collapsible Studio Inspector Panel (Emote Creator layout) */}
        {panelOpen && (
          <aside className="pointer-events-auto w-full md:w-72 max-h-[42vh] md:max-h-none flex flex-col bg-[#0F131C]/95 border-t md:border-t-0 md:border-l border-white/10 shrink-0">
            <div className="grid grid-cols-4 border-b border-white/10 bg-[#0B0F17] p-1 gap-1">
              {([
                { id: 'tool', label: 'Tool' },
                { id: 'palette', label: 'Palette' },
                { id: 'select', label: 'Select' },
                { id: 'library', label: 'Builds' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSideTab(t.id)}
                  className={`py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                    sideTab === t.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 text-xs">
              {sideTab === 'tool' && (
                <>
                  {/* Brush Shape */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Brush Shape</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['sphere', 'cube', 'cylinder', 'dome'] as BrushShape[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => actions.onSetBrushShape(s)}
                          className={`py-1.5 rounded-lg text-[10px] font-bold capitalize border cursor-pointer ${
                            snap.brushShape === s
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                              : 'bg-[#161C28] border-white/10 text-slate-300 hover:bg-[#212A3C]'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Brush Size & Hollow */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-black uppercase tracking-wider text-slate-400">Radius</span>
                      <span className="font-mono font-bold text-amber-300">{snap.brushRadius} blocks</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={12}
                      value={snap.brushRadius}
                      onChange={(e) => actions.onSetBrushRadius(Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => actions.onSetBrushHollow(!snap.brushHollow)}
                      className={`w-full py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        snap.brushHollow
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-[#161C28] border-white/10 text-slate-300'
                      }`}
                    >
                      {snap.brushHollow ? 'Hollow Shell: ON' : 'Hollow Shell: OFF (Solid)'}
                    </button>
                  </div>

                  {/* Mask */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Mask Mode</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['all', 'air', 'solid', 'surface'] as BrushMask[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => actions.onSetBrushMask(m)}
                          className={`py-1.5 rounded-lg text-[10px] font-bold capitalize border cursor-pointer ${
                            snap.brushMask === m
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-[#161C28] border-white/10 text-slate-300'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Terrain Strength & Fly Speed */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                        <span>Strength</span>
                        <span className="text-emerald-300 font-mono">{snap.brushStrength}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={6}
                        value={snap.brushStrength}
                        onChange={(e) => actions.onSetBrushStrength(Number(e.target.value))}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                        <span>Fly Speed</span>
                        <span className="text-sky-300 font-mono">{Math.round(snap.flySpeed)}</span>
                      </div>
                      <input
                        type="range"
                        min={3}
                        max={40}
                        value={snap.flySpeed}
                        onChange={(e) => actions.onSetFlySpeed(Number(e.target.value))}
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* 3D Transform Gizmo Target */}
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <div className="text-[10px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1">
                      <Move className="w-3 h-3" />
                      <span>3D Tool Gizmo Target</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {([
                        { id: 'none', label: 'Off' },
                        { id: 'brush', label: 'Brush' },
                        { id: 'pos1', label: 'Pos1' },
                        { id: 'pos2', label: 'Pos2' },
                        { id: 'selection', label: 'Box' },
                        { id: 'paste', label: 'Paste' },
                        { id: 'symmetry', label: 'Sym' },
                      ] as Array<{ id: BuilderGizmoTarget; label: string }>).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => actions.onSetGizmoTarget(g.id)}
                          className={`py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                            snap.gizmoTarget === g.id
                              ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                              : 'bg-[#161C28] border-white/10 text-slate-300 hover:bg-[#212A3C]'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                      <span className="font-bold">Gizmo Size</span>
                      <span className="font-mono text-sky-300">{snap.gizmoSize.toFixed(1)}×</span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={2.2}
                      step={0.1}
                      value={snap.gizmoSize}
                      onChange={(e) => actions.onSetGizmoSize(Number(e.target.value))}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>

                  {/* Symmetry Mirror */}
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">Symmetry Mirror</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['off', 'x', 'z', 'xz'] as SymmetryMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => actions.onSetSymmetry(m)}
                          className={`py-1.5 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                            snap.symmetry === m
                              ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                              : 'bg-[#161C28] border-white/10 text-slate-300'
                          }`}
                        >
                          {m === 'xz' ? 'X+Z' : m}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {sideTab === 'palette' && (
                <>
                  {/* Active Palette Mix */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                        Active Mix ({snap.palette.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setPaletteMixMode((v) => !v)}
                        className={`px-2 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                          paletteMixMode
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                            : 'bg-[#161C28] border-white/10 text-slate-400'
                        }`}
                      >
                        {paletteMixMode ? 'Multi-Mix ON' : 'Single Pick'}
                      </button>
                    </div>
                    <div className="space-y-1">
                      {snap.palette.map((entry, idx) => (
                        <div key={`${entry.blockId}_${entry.itemId ?? ''}_${idx}`} className="flex items-center gap-2 p-1.5 rounded-lg bg-[#161C28] border border-white/10">
                          <span className="text-[10px] font-bold text-white truncate flex-1">
                            {BLOCK_DEFS[entry.blockId]?.name ?? entry.itemId ?? `Block ${entry.blockId}`}
                          </span>
                          {snap.palette.length > 1 && (
                            <>
                              <input
                                type="range"
                                min={5}
                                max={100}
                                value={entry.weight}
                                onChange={(e) => actions.onSetPaletteWeight(idx, Number(e.target.value))}
                                className="w-16 accent-amber-400 cursor-pointer"
                              />
                              <span className="text-[9px] font-mono text-amber-300 w-7 text-right">{entry.weight}%</span>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Block Search */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={blockSearch}
                      onChange={(e) => setBlockSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Search vanilla & mod blocks..."
                      className="w-full pl-7 pr-2 py-1.5 rounded-lg bg-[#090C12] border border-white/15 text-[11px] text-white outline-none focus:border-amber-400 select-text"
                    />
                  </div>

                  {/* Block Grid */}
                  <div className="grid grid-cols-2 gap-1 max-h-64 overflow-y-auto pr-0.5">
                    {filteredBlocks.map((b) => {
                      const active = snap.palette.some(
                        (p) => p.blockId === b.blockId && (p.itemId ?? '') === (b.isMod ? b.itemId : '')
                      );
                      return (
                        <button
                          key={b.key}
                          type="button"
                          onClick={() => {
                            if (paletteMixMode) actions.onTogglePaletteBlock(b.blockId, b.isMod ? b.itemId : undefined);
                            else actions.onSetPrimaryBlock(b.blockId, b.isMod ? b.itemId : undefined);
                          }}
                          className={`flex items-center gap-1.5 px-1.5 py-1.5 rounded-lg border text-left text-[10px] font-semibold truncate cursor-pointer ${
                            active
                              ? 'bg-amber-400/20 border-amber-400 text-amber-100'
                              : 'bg-[#161C28] border-white/10 text-slate-300 hover:bg-[#222B3E]'
                          }`}
                        >
                          <img
                            src={getItemIconDataUrl(b.itemId)}
                            alt={b.name}
                            className="w-4 h-4 pixelated shrink-0"
                          />
                          <span className="truncate">{b.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {sideTab === 'select' && (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={actions.onSetPos1} className="py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 font-bold cursor-pointer">
                      Set Pos1
                    </button>
                    <button type="button" onClick={actions.onSetPos2} className="py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold cursor-pointer">
                      Set Pos2
                    </button>
                  </div>

                  <div className="p-2 rounded-lg bg-[#090C12] border border-white/10 font-mono text-[10px] space-y-0.5 text-slate-300">
                    <div>Pos1: <span className="text-sky-300">{snap.pos1 ? `${snap.pos1.x}, ${snap.pos1.y}, ${snap.pos1.z}` : '—'}</span></div>
                    <div>Pos2: <span className="text-amber-300">{snap.pos2 ? `${snap.pos2.x}, ${snap.pos2.y}, ${snap.pos2.z}` : '—'}</span></div>
                    <div>Size: <span className="text-emerald-300">{selBounds ? `${selBounds.sizeX}×${selBounds.sizeY}×${selBounds.sizeZ}` : '—'}</span></div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => actions.onSelectionFill('fill')} className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black cursor-pointer">Fill</button>
                    <button type="button" onClick={() => actions.onSelectionFill('hollow')} className="py-1.5 rounded-lg bg-[#161C28] border border-white/10 font-bold cursor-pointer">Hollow</button>
                    <button type="button" onClick={() => actions.onSelectionFill('walls')} className="py-1.5 rounded-lg bg-[#161C28] border border-white/10 font-bold cursor-pointer">Walls</button>
                    <button type="button" onClick={() => actions.onSelectionFill('outline')} className="py-1.5 rounded-lg bg-[#161C28] border border-white/10 font-bold cursor-pointer">Outline</button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button type="button" onClick={() => actions.onSelectionCopy(false)} className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-violet-500/20 border border-violet-400/50 text-violet-200 font-bold cursor-pointer">
                      <Copy className="w-3 h-3" />Copy
                    </button>
                    <button type="button" onClick={() => actions.onSelectionCopy(true)} className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold cursor-pointer">
                      <Scissors className="w-3 h-3" />Cut
                    </button>
                    <button type="button" onClick={actions.onSelectionClear} className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-rose-600/80 text-white font-bold cursor-pointer">
                      <Trash2 className="w-3 h-3" />Air
                    </button>
                  </div>

                  <button type="button" onClick={actions.onSelectionReplace} className="w-full py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 font-bold cursor-pointer">
                    Replace Solid → Active Palette
                  </button>

                  {/* Stack / Array */}
                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Layers className="w-3 h-3 text-emerald-300" />
                      <span>Stack / Repeat</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['x', 'y', 'z'] as const).map((ax) => (
                        <button
                          key={ax}
                          type="button"
                          onClick={() => setStackAxis(ax)}
                          className={`flex-1 py-1 rounded text-[10px] font-bold uppercase border cursor-pointer ${
                            stackAxis === ax ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200' : 'bg-[#161C28] border-white/10 text-slate-300'
                          }`}
                        >
                          {ax}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setStackDir((d) => (d === 1 ? -1 : 1))}
                        className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-[#161C28] border border-white/10 text-amber-300 cursor-pointer"
                      >
                        {stackDir > 0 ? '+' : '−'}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={16}
                        value={stackCount}
                        onChange={(e) => setStackCount(Math.max(1, Math.min(16, Number(e.target.value) || 1)))}
                        onKeyDown={(e) => e.stopPropagation()}
                        className="w-16 px-2 py-1 rounded-lg bg-[#090C12] border border-white/15 font-mono text-white text-center select-text"
                      />
                      <button
                        type="button"
                        onClick={() => actions.onSelectionStack(stackAxis, stackDir, stackCount)}
                        className="flex-1 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                      >
                        Stack ×{stackCount}
                      </button>
                    </div>
                  </div>

                  {/* Save Blueprint */}
                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">Save Blueprint</div>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={bpName}
                        onChange={(e) => setBpName(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()}
                        placeholder="Tower / Bridge..."
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#090C12] border border-white/15 text-[11px] text-white outline-none focus:border-amber-400 select-text"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          actions.onSaveBlueprint(bpName);
                          setBpName('');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black cursor-pointer flex items-center gap-1"
                        title="Save Selection as Blueprint"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {sideTab === 'library' && (
                <>
                  {snap.clipboard && (
                    <div className="p-2.5 rounded-xl bg-violet-500/15 border border-violet-400/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-violet-200 truncate">{snap.clipboard.name}</span>
                        <span className="text-[10px] font-mono text-violet-300">{snap.clipboard.count} blk</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-300">
                        {snap.clipboard.sizeX}×{snap.clipboard.sizeY}×{snap.clipboard.sizeZ}
                      </div>
                      <button
                        type="button"
                        onClick={actions.onStampPaste}
                        className="w-full py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-white font-black cursor-pointer"
                      >
                        Stamp Here
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Saved Blueprints ({snap.blueprints.length})
                    </span>
                    <FolderOpen className="w-3.5 h-3.5 text-amber-300" />
                  </div>

                  {snap.blueprints.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-white/15 text-center text-[11px] text-slate-400">
                      Select a build and save it in the Select tab to reuse it anywhere!
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {snap.blueprints.map((bp) => (
                        <div key={bp.id} className="p-2.5 rounded-xl bg-[#161C28] border border-white/10 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{bp.name}</div>
                              <div className="text-[10px] font-mono text-slate-400">
                                {bp.sizeX}×{bp.sizeY}×{bp.sizeZ} · {bp.voxels.length} blocks
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => actions.onDeleteBlueprint(bp.id)}
                              className="p-1 rounded bg-rose-950/80 border border-rose-500/40 text-rose-200 hover:bg-rose-800 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => actions.onLoadBlueprint(bp)}
                            className="w-full py-1 rounded-lg bg-amber-400/20 border border-amber-400/50 text-amber-200 font-bold hover:bg-amber-400/30 cursor-pointer"
                          >
                            Load to Paste Gizmo
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
