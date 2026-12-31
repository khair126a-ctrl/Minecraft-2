import React, { useEffect, useRef, useState } from 'react';
import {
  Eraser,
  FlipHorizontal2,
  PaintBucket,
  Pencil,
  Pipette,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { downscaleTextureDataUrl } from '../game/modStorage';

interface ModPixelPainterProps {
  value: string;
  baseColor: string;
  onChange: (dataUrl: string) => void;
  onColorPick?: (hex: string) => void;
  label?: string;
}

type Tool = 'brush' | 'eraser' | 'fill' | 'picker';

const SIZE = 16;
const QUICK_COLORS = [
  '#0F172A', '#334155', '#94A3B8', '#F8FAFC',
  '#DC2626', '#EA580C', '#F59E0B', '#FACC15',
  '#16A34A', '#14B8A6', '#0EA5E9', '#3B82F6',
  '#6366F1', '#A855F7', '#EC4899', '#78350F',
];

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [56, 189, 248, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

function rgbaToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export const ModPixelPainter: React.FC<ModPixelPainterProps> = ({
  value,
  baseColor,
  onChange,
  onColorPick,
  label = 'Texture (16×16)',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const paintingRef = useRef(false);
  const lastLoadedRef = useRef('');

  const [tool, setTool] = useState<Tool>('brush');
  const [color, setColor] = useState(baseColor || '#38BDF8');
  const [mirrorX, setMirrorX] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  // Sync external color if user changes base color before picking manually
  useEffect(() => {
    if (baseColor && !value) {
      setColor(baseColor);
    }
  }, [baseColor, value]);

  // Load external value (when switching edited item/block or uploading)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (value === lastLoadedRef.current) return;
    lastLoadedRef.current = value;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, SIZE, SIZE);
    if (!value) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.drawImage(img, 0, 0, SIZE, SIZE);
    };
    img.src = value;
  }, [value]);

  const emitCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    lastLoadedRef.current = url;
    onChange(url);
  };

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const snap = canvas.toDataURL('image/png');
    setHistory((prev) => [...prev.slice(-19), snap]);
  };

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * SIZE);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * SIZE);
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return null;
    return [x, y];
  };

  const floodFill = (ctx: CanvasRenderingContext2D, sx: number, sy: number, fillRgba: [number, number, number, number]) => {
    const imgData = ctx.getImageData(0, 0, SIZE, SIZE);
    const d = imgData.data;
    const startIdx = (sy * SIZE + sx) * 4;
    const sr = d[startIdx];
    const sg = d[startIdx + 1];
    const sb = d[startIdx + 2];
    const sa = d[startIdx + 3];
    if (sr === fillRgba[0] && sg === fillRgba[1] && sb === fillRgba[2] && sa === fillRgba[3]) {
      return;
    }
    const stack: Array<[number, number]> = [[sx, sy]];
    const seen = new Uint8Array(SIZE * SIZE);
    while (stack.length > 0) {
      const [cx, cy] = stack.pop()!;
      const flat = cy * SIZE + cx;
      if (cx < 0 || cy < 0 || cx >= SIZE || cy >= SIZE || seen[flat]) continue;
      const idx = flat * 4;
      if (d[idx] !== sr || d[idx + 1] !== sg || d[idx + 2] !== sb || d[idx + 3] !== sa) continue;
      seen[flat] = 1;
      d[idx] = fillRgba[0];
      d[idx + 1] = fillRgba[1];
      d[idx + 2] = fillRgba[2];
      d[idx + 3] = fillRgba[3];
      stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
    ctx.putImageData(imgData, 0, 0);
  };

  const applyAt = (x: number, y: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (tool === 'picker') {
      const px = ctx.getImageData(x, y, 1, 1).data;
      if (px[3] > 0) {
        const picked = rgbaToHex(px[0], px[1], px[2]);
        setColor(picked);
        onColorPick?.(picked);
      }
      setTool('brush');
      return;
    }

    if (tool === 'fill') {
      floodFill(ctx, x, y, hexToRgba(color));
      emitCanvas();
      return;
    }

    const drawPixel = (px: number, py: number) => {
      if (tool === 'eraser') {
        ctx.clearRect(px, py, 1, 1);
      } else {
        ctx.fillStyle = color;
        ctx.fillRect(px, py, 1, 1);
      }
    };
    drawPixel(x, y);
    if (mirrorX) drawPixel(SIZE - 1 - x, y);
    emitCanvas();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const pos = getCoords(e);
    if (!pos) return;
    if (tool !== 'picker') pushHistory();
    paintingRef.current = tool === 'brush' || tool === 'eraser';
    if (paintingRef.current) {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
    applyAt(pos[0], pos[1]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!paintingRef.current) return;
    const pos = getCoords(e);
    if (!pos) return;
    applyAt(pos[0], pos[1]);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    paintingRef.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    lastLoadedRef.current = '';
    onChange(prev);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    pushHistory();
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, SIZE, SIZE);
    lastLoadedRef.current = '';
    onChange('');
  };

  const handleFillSolidBlock = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    pushHistory();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const [r, g, b] = hexToRgba(color);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const edge = x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1;
        const hash = ((x * 73 + y * 139) ^ (x * y * 17)) & 15;
        const delta = edge ? -26 : hash < 3 ? 16 : hash > 12 ? -14 : 0;
        const cr = Math.max(0, Math.min(255, r + delta));
        const cg = Math.max(0, Math.min(255, g + delta));
        const cb = Math.max(0, Math.min(255, b + delta));
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    emitCanvas();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      pushHistory();
      const url = await downscaleTextureDataUrl(file, 16);
      lastLoadedRef.current = '';
      onChange(url);
    } catch {
      // ignore invalid image
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">{label}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleFillSolidBlock}
            className="px-2 py-1 rounded text-[11px] font-medium bg-[#1B2230] hover:bg-[#252E40] text-slate-200 border border-white/10 cursor-pointer whitespace-nowrap"
            title="Generate shaded block texture"
          >
            Auto Shade
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-[#1B2230] hover:bg-[#252E40] text-slate-200 border border-white/10 cursor-pointer whitespace-nowrap"
            title="Upload PNG texture"
          >
            <Upload className="w-3 h-3" />
            <span>Upload</span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="relative rounded-lg border border-white/15 overflow-hidden bg-[#0E131D] shrink-0">
          <canvas
            ref={canvasRef}
            width={SIZE}
            height={SIZE}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: 176,
              height: 176,
              backgroundImage:
                'linear-gradient(45deg, #1E2533 25%, transparent 25%), linear-gradient(-45deg, #1E2533 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1E2533 75%), linear-gradient(-45deg, transparent 75%, #1E2533 75%)',
              backgroundSize: '22px 22px',
              backgroundPosition: '0 0, 0 11px, 11px -11px, -11px 0',
              touchAction: 'none',
            }}
            className="block cursor-crosshair pixelated"
          />
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Tools */}
          <div className="flex flex-wrap items-center gap-1">
            {([
              { id: 'brush', label: 'Brush', Icon: Pencil },
              { id: 'eraser', label: 'Erase', Icon: Eraser },
              { id: 'fill', label: 'Fill', Icon: PaintBucket },
              { id: 'picker', label: 'Pick', Icon: Pipette },
            ] as const).map(({ id, label: toolLabel, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTool(id)}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                  tool === id
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-[#161C29] text-slate-300 border-white/10 hover:bg-[#20283A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{toolLabel}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMirrorX((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-medium border cursor-pointer ${
                mirrorX
                  ? 'bg-sky-500/25 text-sky-200 border-sky-400/60'
                  : 'bg-[#161C29] text-slate-300 border-white/10 hover:bg-[#20283A]'
              }`}
              title="Mirror strokes horizontally"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>Mirror</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="p-1.5 rounded border border-white/10 bg-[#161C29] text-slate-300 hover:bg-[#20283A] disabled:opacity-35 cursor-pointer"
              title="Undo stroke"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded border border-white/10 bg-[#161C29] text-rose-300 hover:bg-rose-600/25 cursor-pointer"
              title="Clear canvas"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Color picker & swatches */}
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                onColorPick?.(e.target.value);
              }}
              className="w-8 h-7 rounded border border-white/15 bg-transparent cursor-pointer shrink-0"
              aria-label="Paint color"
            />
            <span className="font-mono text-[11px] text-slate-300 uppercase tabular-nums">
              {color}
            </span>
            {value && (
              <div className="ml-auto flex items-center gap-1.5">
                <span className="text-[10px] text-slate-500">Preview</span>
                <img
                  src={value}
                  alt="Texture preview"
                  className="w-7 h-7 rounded border border-white/15 bg-[#0E131D] pixelated"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-8 gap-1">
            {QUICK_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  setColor(hex);
                  onColorPick?.(hex);
                }}
                style={{ backgroundColor: hex }}
                className={`w-6 h-5 rounded-sm border cursor-pointer ${
                  color.toLowerCase() === hex.toLowerCase()
                    ? 'border-white ring-1 ring-amber-400'
                    : 'border-black/40 hover:border-white/70'
                }`}
                title={hex}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
