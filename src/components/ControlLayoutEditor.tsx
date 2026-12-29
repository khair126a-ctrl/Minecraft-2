import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Box, Move, Pickaxe, RotateCcw, Save, X, Zap } from 'lucide-react';
import { ControlButtonId, CustomControlLayout, PerformanceSettings } from '../game/storage';

interface ControlLayoutEditorProps {
  settings: PerformanceSettings;
  rotatedLandscape?: boolean;
  onSave: (next: PerformanceSettings) => void;
  onClose: () => void;
}

const DEFAULT_POSITIONS: Record<ControlButtonId, { x: number; y: number }> = {
  joy: { x: 14, y: 78 },
  sprint: { x: 70, y: 66 },
  crouch: { x: 80, y: 66 },
  place: { x: 90, y: 66 },
  mine: { x: 78, y: 82 },
  jump: { x: 90, y: 82 },
};

const CONTROL_ITEMS: Array<{
  id: ControlButtonId;
  label: string;
  sizeClass: string;
  colorClass: string;
}> = [
  {
    id: 'joy',
    label: 'JOYSTICK',
    sizeClass: 'w-22 h-22 @3xl:w-26 @3xl:h-26',
    colorClass: 'bg-[#121418]/70 border-[#60A5FA]',
  },
  {
    id: 'sprint',
    label: 'SPRINT',
    sizeClass: 'w-12 h-12',
    colorClass: 'bg-[#3A2F12]/80 border-[#FFE536]',
  },
  {
    id: 'crouch',
    label: 'CROUCH',
    sizeClass: 'w-12 h-12',
    colorClass: 'bg-[#182B3A]/80 border-[#74D4FF]',
  },
  {
    id: 'place',
    label: 'PLACE',
    sizeClass: 'w-12 h-12',
    colorClass: 'bg-[#1B331A]/80 border-[#7CD168]',
  },
  {
    id: 'mine',
    label: 'MINE',
    sizeClass: 'w-13 h-13',
    colorClass: 'bg-[#3D2E12]/80 border-[#F2B138]',
  },
  {
    id: 'jump',
    label: 'JUMP',
    sizeClass: 'w-13 h-13',
    colorClass: 'bg-[#1B331A]/80 border-[#7CD168]',
  },
];

export const ControlLayoutEditor: React.FC<ControlLayoutEditorProps> = ({
  settings,
  rotatedLandscape = false,
  onSave,
  onClose,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<ControlButtonId | null>(null);

  const [layout, setLayout] = useState<Record<ControlButtonId, { x: number; y: number }>>(() => ({
    ...DEFAULT_POSITIONS,
    ...(settings.customControlLayout ?? {}),
  }));
  const [scale, setScale] = useState(settings.controlScale ?? 1);
  const [opacity, setOpacity] = useState(settings.controlOpacity ?? 0.9);
  const [activeId, setActiveId] = useState<ControlButtonId | null>(null);

  const updatePoint = (id: ControlButtonId, clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    let xPct: number;
    let yPct: number;
    if (rotatedLandscape) {
      xPct = ((clientY - rect.top) / rect.height) * 100;
      yPct = ((rect.right - clientX) / rect.width) * 100;
    } else {
      xPct = ((clientX - rect.left) / rect.width) * 100;
      yPct = ((clientY - rect.top) / rect.height) * 100;
    }
    xPct = Math.max(6, Math.min(94, xPct));
    yPct = Math.max(12, Math.min(92, yPct));
    setLayout((prev) => ({
      ...prev,
      [id]: { x: Math.round(xPct * 10) / 10, y: Math.round(yPct * 10) / 10 },
    }));
  };

  const handleSave = () => {
    const cleanLayout: CustomControlLayout = { ...layout };
    onSave({
      ...settings,
      controlScale: scale,
      controlOpacity: opacity,
      customControlLayout: cleanLayout,
    });
    onClose();
  };

  const handleReset = () => {
    onSave({
      ...settings,
      controlScale: 1,
      controlOpacity: 0.9,
      customControlLayout: undefined,
    });
    setLayout({ ...DEFAULT_POSITIONS });
    setScale(1);
    setOpacity(0.9);
  };

  const renderIcon = (id: ControlButtonId) => {
    if (id === 'sprint') return <Zap className="w-4 h-4 text-[#FFE536]" />;
    if (id === 'crouch') return <ArrowDown className="w-4 h-4 text-[#74D4FF]" />;
    if (id === 'place') return <Box className="w-4 h-4 text-[#7CD168]" />;
    if (id === 'mine') return <Pickaxe className="w-4 h-4 text-[#F2B138]" />;
    if (id === 'jump') return <ArrowUp className="w-4 h-4 text-[#7CD168]" />;
    return <div className="w-9 h-9 rounded-full bg-[#F4F1EA]/85 border-2 border-[#121418]" />;
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        updatePoint(draggingRef.current, e.clientX, e.clientY);
      }}
      onPointerUp={() => {
        draggingRef.current = null;
      }}
      onPointerCancel={() => {
        draggingRef.current = null;
      }}
      className="fixed inset-0 z-[60] select-none touch-none overflow-hidden bg-[#0B0E14]/88"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      {/* Top Editor Control Bar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 border-b border-[#334155] bg-[#141821]/95 px-3 py-2 text-xs text-white shadow-xl">
        <div className="flex items-center gap-2 font-mono font-bold text-[#C084FC]">
          <Move className="w-4 h-4" />
          <span>DRAG BUTTONS TO CUSTOMIZE</span>
          {activeId && (
            <span className="rounded bg-[#262C3B] px-2 py-0.5 text-[10px] text-[#FFE536]">
              {activeId.toUpperCase()}: {Math.round(layout[activeId].x)}%, {Math.round(layout[activeId].y)}%
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-[11px] font-mono">
            <span>Size {Math.round(scale * 100)}%</span>
            <input
              type="range"
              min={0.7}
              max={1.45}
              step={0.05}
              value={scale}
              onChange={(e) => setScale(parseFloat(e.target.value))}
              className="w-20 accent-[#C084FC] cursor-pointer"
            />
          </label>
          <label className="flex items-center gap-1.5 text-[11px] font-mono">
            <span>Opacity {Math.round(opacity * 100)}%</span>
            <input
              type="range"
              min={0.35}
              max={1.0}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(parseFloat(e.target.value))}
              className="w-20 accent-[#C084FC] cursor-pointer"
            />
          </label>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-[#475569] bg-[#1E2532] px-2.5 py-1 text-[11px] font-bold hover:bg-[#2A3346] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1 rounded-md border border-[#5B9A47] bg-[#2B5D23] px-3 py-1 text-[11px] font-bold text-[#E6FFE0] hover:bg-[#36752B] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-md border border-[#475569] bg-[#252B36] px-2 py-1 text-[11px] hover:bg-[#333B4A] cursor-pointer"
            title="Cancel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Draggable Button Handles */}
      {CONTROL_ITEMS.map((item) => {
        const pos = layout[item.id];
        const isActive = activeId === item.id;
        return (
          <div
            key={item.id}
            onPointerDown={(e) => {
              e.stopPropagation();
              draggingRef.current = item.id;
              setActiveId(item.id);
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              opacity,
              transform: `translate(-50%, -50%) scale(${scale})`,
            }}
            className={`absolute flex flex-col items-center justify-center rounded-full border-2 shadow-xl cursor-grab active:cursor-grabbing ${item.sizeClass} ${item.colorClass} ${
              isActive ? 'ring-2 ring-white z-20' : 'z-10'
            }`}
          >
            {renderIcon(item.id)}
            <span className="mt-0.5 font-mono text-[8px] font-black text-white pointer-events-none">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};
