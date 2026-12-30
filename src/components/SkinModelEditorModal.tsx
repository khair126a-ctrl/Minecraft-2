import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { BbsBoneId, BbsSkinPreset } from '../game/bbsTypes';
import { saveM2sSkinFile } from '../game/saveMedia';
import {
  createDefaultM2sModel,
  loadActiveSkinModel,
  M2sModelPart,
  M2sPartShape,
  M2sSkinModelBundle,
  normalizeSkinImageTo64,
  parseM2sJson,
  saveActiveSkinModel,
} from '../game/skinModelTypes';
import { SteveCharacterRig } from '../game/steve';

interface SkinModelEditorModalProps {
  onClose: () => void;
  onApplied?: (model: M2sSkinModelBundle) => void;
}

const BONES: Array<{ id: BbsBoneId; label: string }> = [
  { id: 'head', label: 'Head' },
  { id: 'torso', label: 'Body / Torso' },
  { id: 'rightArm', label: 'Right Arm' },
  { id: 'leftArm', label: 'Left Arm' },
  { id: 'rightLeg', label: 'Right Leg' },
  { id: 'leftLeg', label: 'Left Leg' },
];

const PRESETS: BbsSkinPreset[] = ['steve', 'herobrine', 'builder', 'shadow', 'crimson'];

const MC_SWATCHES = [
  '#F9FFFE', '#9D9D97', '#474F52', '#1D1D21',
  '#835432', '#B02E26', '#F9801D', '#FED83D',
  '#80C71F', '#5E7C16', '#169C9C', '#3AB3DA',
  '#3C44AA', '#8932B8', '#C74EBD', '#F38BAA',
];

const PX = 1 / 16;

type GizmoMode = 'translate' | 'rotate' | 'scale';

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) =>
    Math.round(Math.max(0, Math.min(255, (v + m) * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { h: 0, s: 1, l: 0.5 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

interface ColorWheelProps {
  value: string;
  onChange: (hex: string) => void;
}

const ColorWheelPicker: React.FC<ColorWheelProps> = ({ value, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);
  const hsl = useMemo(() => hexToHsl(value), [value]);
  const [lightness, setLightness] = useState(hsl.l);

  useEffect(() => {
    setLightness(hsl.l);
  }, [value, hsl.l]);

  // Draw crisp HSL color wheel canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const cx = size / 2;
    const r = size / 2 - 2;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - cx;
        const dy = y - cx;
        const dist = Math.hypot(dx, dy);
        if (dist > r) continue;
        const sat = Math.min(1, dist / r);
        let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        const hex = hslToHex(deg, sat, lightness);
        const idx = (y * size + x) * 4;
        data[idx] = parseInt(hex.slice(1, 3), 16);
        data[idx + 1] = parseInt(hex.slice(3, 5), 16);
        data[idx + 2] = parseInt(hex.slice(5, 7), 16);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [lightness]);

  const pickAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const r = rect.width / 2 - 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.min(r, Math.hypot(dx, dy));
      const sat = dist / r;
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      onChange(hslToHex(deg, sat, lightness));
    },
    [lightness, onChange]
  );

  // Indicator dot coordinates inside wheel
  const dotRad = (hsl.h * Math.PI) / 180;
  const dotX = 50 + Math.cos(dotRad) * hsl.s * 46;
  const dotY = 50 + Math.sin(dotRad) * hsl.s * 46;

  return (
    <div className="space-y-2 rounded-sm border border-[#333A45] bg-[#1A1E24] p-2">
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#9AA5B4]">
        <span>Color Wheel</span>
        <span className="font-mono text-[#E5E9F0]">{value.toUpperCase()}</span>
      </div>

      <div className="flex items-center justify-center">
        <div className="relative h-28 w-28 touch-none select-none">
          <canvas
            ref={canvasRef}
            width={112}
            height={112}
            onPointerDown={(e) => {
              draggingRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              pickAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              pickAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            className="h-full w-full cursor-crosshair rounded-full border border-[#4C566A]"
          />
          <div
            className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_2px_rgba(0,0,0,0.9)]"
            style={{ left: `${dotX}%`, top: `${dotY}%`, backgroundColor: value }}
          />
        </div>
      </div>

      {/* Lightness slider */}
      <div className="flex items-center gap-2 text-[9px] font-bold text-[#9AA5B4]">
        <span>Shade</span>
        <input
          type="range"
          min={0.08}
          max={0.95}
          step={0.02}
          value={lightness}
          onChange={(e) => {
            const nextL = Number(e.target.value);
            setLightness(nextL);
            onChange(hslToHex(hsl.h, hsl.s, nextL));
          }}
          className="flex-1 accent-[#3C85FF] cursor-pointer"
        />
      </div>

      {/* Hex + native picker */}
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-6 w-8 cursor-pointer border border-[#3B4252] bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          maxLength={7}
          onChange={(e) => {
            const v = e.target.value.toUpperCase();
            if (/^#[0-9A-F]{6}$/.test(v)) onChange(v);
          }}
          className="min-w-0 flex-1 rounded-sm border border-[#3B4252] bg-[#12151A] px-1.5 py-0.5 font-mono text-[10px] text-white"
        />
      </div>

      {/* Classic Palette Swatches */}
      <div className="grid grid-cols-8 gap-1 pt-0.5">
        {MC_SWATCHES.map((swatch) => (
          <button
            key={swatch}
            type="button"
            onClick={() => onChange(swatch)}
            title={swatch}
            className={`h-4 w-full rounded-[2px] border cursor-pointer ${
              value.toUpperCase() === swatch.toUpperCase()
                ? 'border-white ring-1 ring-[#3C85FF]'
                : 'border-[#111317]'
            }`}
            style={{ backgroundColor: swatch }}
          />
        ))}
      </div>
    </div>
  );
};

export const SkinModelEditorModal: React.FC<SkinModelEditorModalProps> = ({
  onClose,
  onApplied,
}) => {
  const [model, setModel] = useState<M2sSkinModelBundle>(
    () => loadActiveSkinModel() ?? createDefaultM2sModel('Custom Skin')
  );
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('translate');
  const [clipboardPart, setClipboardPart] = useState<M2sModelPart | null>(null);
  const [status, setStatus] = useState('');
  const [freeCam, setFreeCam] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<SteveCharacterRig | null>(null);
  const gizmoRef = useRef<TransformControls | null>(null);
  const gizmoDraggingRef = useRef(false);
  const selectedPartIdRef = useRef<string | null>(null);
  selectedPartIdRef.current = selectedPartId;
  const freeCamRef = useRef(false);
  freeCamRef.current = freeCam;

  const camYawRef = useRef(0.45);
  const camPitchRef = useRef(0.24);
  const camDistRef = useRef(5.8);
  const camTargetRef = useRef(new THREE.Vector3(0, 1.28, 0));
  const keysRef = useRef<Set<string>>(new Set());
  const dragRef = useRef<{ active: boolean; button: number; x: number; y: number }>({
    active: false,
    button: 0,
    x: 0,
    y: 0,
  });

  const pngInputRef = useRef<HTMLInputElement>(null);
  const m2sInputRef = useRef<HTMLInputElement>(null);

  const selectedPart = useMemo(
    () => model.parts.find((p) => p.id === selectedPartId) ?? null,
    [model.parts, selectedPartId]
  );

  const flash = useCallback((msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  // Setup Blockbench-style dark 3D viewport with grid + SteveCharacterRig + TransformControls gizmo
  useEffect(() => {
    const host = viewportRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#181B20');

    const w = Math.max(120, host.clientWidth || 480);
    const h = Math.max(120, host.clientHeight || 360);
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 80);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const grid = new THREE.GridHelper(10, 20, '#3C85FF', '#2A303B');
    grid.position.y = 0;
    scene.add(grid);

    const axes = new THREE.AxesHelper(1.2);
    axes.position.set(0, 0.01, 0);
    scene.add(axes);

    const amb = new THREE.AmbientLight('#FFFFFF', 0.95);
    const key = new THREE.DirectionalLight('#FFF7E0', 1.25);
    key.position.set(4, 7, 5);
    const fill = new THREE.DirectionalLight('#93C5FD', 0.55);
    fill.position.set(-4, 3, -5);
    scene.add(amb, key, fill);

    const rig = new SteveCharacterRig(false);
    rig.root.visible = true;
    scene.add(rig.root);
    rigRef.current = rig;

    // Interactive 3D TransformControls gizmo for Position / Rotation / Scale tools
    const gizmo = new TransformControls(camera, renderer.domElement);
    gizmo.setSpace('local');
    gizmo.setSize(0.95);
    gizmo.enabled = false;
    gizmo.getHelper().visible = false;
    scene.add(gizmo.getHelper());
    gizmoRef.current = gizmo;

    const roundHalf = (v: number) => Math.round(v * 2) / 2;
    const roundDeg = (r: number) => Math.round(THREE.MathUtils.radToDeg(r));

    gizmo.addEventListener('dragging-changed', (event) => {
      const dragging = Boolean((event as { value?: unknown }).value);
      gizmoDraggingRef.current = dragging;
      if (dragging) {
        dragRef.current.active = false;
      } else {
        // Commit gizmo transform cleanly into React state when user releases handle
        const obj = gizmo.object as THREE.Mesh | undefined;
        const pid = selectedPartIdRef.current;
        if (obj && pid) {
          const sxMul = obj.scale.x;
          const syMul = obj.scale.y;
          const szMul = obj.scale.z;
          const px = roundHalf(obj.position.x / PX);
          const py = roundHalf(obj.position.y / PX);
          const pz = roundHalf(obj.position.z / PX);
          const rx = roundDeg(obj.rotation.x);
          const ry = roundDeg(obj.rotation.y);
          const rz = roundDeg(obj.rotation.z);
          setModel((prev) => ({
            ...prev,
            parts: prev.parts.map((p) => {
              if (p.id !== pid) return p;
              return {
                ...p,
                px,
                py,
                pz,
                rx,
                ry,
                rz,
                sx: Math.max(0.5, roundHalf(p.sx * sxMul)),
                sy: Math.max(0.5, roundHalf(p.sy * syMul)),
                sz: Math.max(0.5, roundHalf(p.sz * szMul)),
              };
            }),
          }));
          obj.scale.set(1, 1, 1);
        }
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      const nw = Math.max(100, host.clientWidth || 400);
      const nh = Math.max(100, host.clientHeight || 300);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    });
    resizeObserver.observe(host);

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (freeCamRef.current && keysRef.current.size > 0) {
        const speed = (keysRef.current.has('ShiftLeft') ? 7.5 : 3.6) * dt;
        camera.getWorldDirection(fwd).normalize();
        right.crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
        if (keysRef.current.has('KeyW')) camTargetRef.current.addScaledVector(fwd, speed);
        if (keysRef.current.has('KeyS')) camTargetRef.current.addScaledVector(fwd, -speed);
        if (keysRef.current.has('KeyD')) camTargetRef.current.addScaledVector(right, speed);
        if (keysRef.current.has('KeyA')) camTargetRef.current.addScaledVector(right, -speed);
        if (keysRef.current.has('KeyE') || keysRef.current.has('Space')) camTargetRef.current.y += speed;
        if (keysRef.current.has('KeyQ')) camTargetRef.current.y -= speed;
      }

      const d = camDistRef.current;
      const cy = camYawRef.current;
      const cp = camPitchRef.current;
      const tgt = camTargetRef.current;
      camera.position.set(
        tgt.x + Math.sin(cy) * Math.cos(cp) * d,
        tgt.y + Math.sin(cp) * d,
        tgt.z + Math.cos(cy) * Math.cos(cp) * d
      );
      camera.lookAt(tgt);

      rig.update(dt, {
        x: 0,
        y: 0,
        z: 0,
        yaw: Math.PI,
        pitch: 0,
        horizSpeed: 0,
        onGround: true,
        inWater: false,
        sprinting: false,
        crouching: false,
        swingTimer: 0,
        elapsedSec: elapsed,
      });

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      resizeObserver.disconnect();
      gizmo.detach();
      gizmo.dispose();
      gizmoRef.current = null;
      rig.dispose();
      rigRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync model changes live onto the 3D rig and re-attach gizmo to the selected mesh
  useEffect(() => {
    const rig = rigRef.current;
    const gizmo = gizmoRef.current;
    if (!rig) return;
    if (gizmo) gizmo.detach();
    if (model.skinPngDataUrl) {
      rig.setSkin('custom', model.skinPngDataUrl, true);
    } else {
      rig.setSkin(model.skinPreset || 'steve', '', true);
    }
    rig.setSecondLayerVisible(model.secondLayerVisible);
    rig.setCustomModelParts(model.parts);

    if (gizmo && selectedPartId) {
      const target = rig.getCustomPartMesh(selectedPartId);
      if (target) {
        gizmo.attach(target);
        gizmo.setMode(gizmoMode);
        gizmo.enabled = true;
        gizmo.getHelper().visible = true;
      } else {
        gizmo.enabled = false;
        gizmo.getHelper().visible = false;
      }
    } else if (gizmo) {
      gizmo.enabled = false;
      gizmo.getHelper().visible = false;
    }
  }, [model, selectedPartId, gizmoMode]);

  const addPart = (shape: M2sPartShape) => {
    const count = model.parts.length + 1;
    const part: M2sModelPart = {
      id: `part_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: shape === 'pyramid' ? `Pyramid_${count}` : `Cube_${count}`,
      shape,
      parentBone: 'head',
      px: 0,
      py: shape === 'pyramid' ? 11 : 9,
      pz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      sx: shape === 'pyramid' ? 6 : 4,
      sy: shape === 'pyramid' ? 6 : 4,
      sz: shape === 'pyramid' ? 6 : 4,
      color: shape === 'pyramid' ? '#F59E0B' : '#38BDF8',
      opacity: 1,
    };
    setModel((prev) => ({ ...prev, parts: [...prev.parts, part] }));
    setSelectedPartId(part.id);
    flash(`Added ${part.shape}`);
  };

  const updateSelectedPart = (patch: Partial<M2sModelPart>) => {
    if (!selectedPartId) return;
    setModel((prev) => ({
      ...prev,
      parts: prev.parts.map((p) => (p.id === selectedPartId ? { ...p, ...patch } : p)),
    }));
  };

  const copySelected = () => {
    if (!selectedPart) return;
    setClipboardPart({ ...selectedPart });
    flash(`Copied "${selectedPart.name}"`);
  };

  const pastePart = () => {
    if (!clipboardPart) {
      flash('Nothing copied yet');
      return;
    }
    const copy: M2sModelPart = {
      ...clipboardPart,
      id: `part_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: `${clipboardPart.name}_paste`,
      px: clipboardPart.px + 2,
    };
    setModel((prev) => ({ ...prev, parts: [...prev.parts, copy] }));
    setSelectedPartId(copy.id);
    flash(`Pasted "${copy.name}"`);
  };

  const duplicateSelected = () => {
    if (!selectedPart) return;
    const copy: M2sModelPart = {
      ...selectedPart,
      id: `part_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: `${selectedPart.name}_copy`,
      px: selectedPart.px + 2,
    };
    setModel((prev) => ({ ...prev, parts: [...prev.parts, copy] }));
    setSelectedPartId(copy.id);
    flash(`Duplicated "${selectedPart.name}"`);
  };

  const deleteSelected = () => {
    if (!selectedPartId) return;
    setModel((prev) => ({
      ...prev,
      parts: prev.parts.filter((p) => p.id !== selectedPartId),
    }));
    setSelectedPartId(null);
  };

  const handleImportPngSkin = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await normalizeSkinImageTo64(file);
      setModel((prev) => ({ ...prev, skinPreset: 'custom', skinPngDataUrl: dataUrl }));
      flash('Imported Minecraft skin PNG (64×64 ready!)');
    } catch {
      flash('Could not read PNG skin.');
    }
  };

  const handleImportM2s = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseM2sJson(text);
      if (!parsed.ok) {
        flash(parsed.error);
        return;
      }
      setModel(parsed.model);
      setSelectedPartId(null);
      flash(`Imported "${parsed.model.name}" (.m2s)`);
    } catch {
      flash('Could not open .m2s file.');
    }
  };

  const handleExportM2s = async () => {
    const safe = (model.name || 'custom_skin').toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
    const filename = `${safe}.m2s`;
    const json = JSON.stringify({ ...model, savedAt: Date.now() }, null, 2);
    const res = await saveM2sSkinFile(json, filename);
    if (res.ok) {
      flash(`Exported ${filename}`);
    } else {
      flash('Export failed.');
    }
  };

  const handleApplyToPlayer = () => {
    const ok = saveActiveSkinModel(model);
    if (ok) {
      onApplied?.(model);
      flash('Applied skin & model to your player!');
    } else {
      flash('Storage full — try removing extra PNGs or parts.');
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (gizmoDraggingRef.current) return;
    dragRef.current = { active: true, button: e.button, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active || gizmoDraggingRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    if (freeCam && (dragRef.current.button === 2 || dragRef.current.button === 1 || e.shiftKey)) {
      const panScale = camDistRef.current * 0.0024;
      const yaw = camYawRef.current;
      camTargetRef.current.x -= Math.cos(yaw) * dx * panScale;
      camTargetRef.current.z += Math.sin(yaw) * dx * panScale;
      camTargetRef.current.y += dy * panScale;
      return;
    }
    camYawRef.current -= dx * 0.012;
    camPitchRef.current = Math.max(freeCam ? -1.25 : -0.6, Math.min(freeCam ? 1.25 : 1.1, camPitchRef.current + dy * 0.01));
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };
  const onWheel = (e: React.WheelEvent) => {
    camDistRef.current = Math.max(freeCam ? 0.6 : 2.6, Math.min(freeCam ? 28 : 12, camDistRef.current + e.deltaY * 0.005));
  };
  const resetCam = () => {
    camYawRef.current = 0.45;
    camPitchRef.current = 0.24;
    camDistRef.current = 5.8;
    camTargetRef.current.set(0, 1.28, 0);
  };

  const bbBtn =
    'rounded-sm border border-[#3B4252] bg-[#2B303A] px-2 py-1 text-[11px] font-semibold text-[#E5E9F0] hover:bg-[#3A414E] active:bg-[#232730] transition-colors cursor-pointer';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#1E2228] text-[#DCE1E8]">
      {/* Hidden File Inputs */}
      <input
        ref={pngInputRef}
        type="file"
        accept="image/png,image/*"
        className="hidden"
        onChange={(e) => {
          void handleImportPngSkin(e.target.files?.[0]);
          e.currentTarget.value = '';
        }}
      />
      <input
        ref={m2sInputRef}
        type="file"
        accept=".m2s,.json,application/json"
        className="hidden"
        onChange={(e) => {
          void handleImportM2s(e.target.files?.[0]);
          e.currentTarget.value = '';
        }}
      />

      {/* Blockbench Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111317] bg-[#262B33] px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-xs font-black tracking-wide text-[#3C85FF]">
            BLOCKMODEL .M2S
          </span>
          <input
            type="text"
            value={model.name}
            onChange={(e) => setModel((prev) => ({ ...prev, name: e.target.value.slice(0, 40) }))}
            className="w-32 rounded-sm border border-[#3B4252] bg-[#181B20] px-2 py-0.5 text-xs text-white focus:border-[#3C85FF] focus:outline-none"
            placeholder="Model name"
          />
          <button
            type="button"
            onClick={() => {
              setModel(createDefaultM2sModel('New Model'));
              setSelectedPartId(null);
            }}
            className={bbBtn}
          >
            New
          </button>
          <button type="button" onClick={() => pngInputRef.current?.click()} className={bbBtn}>
            Import PNG
          </button>
          <button type="button" onClick={() => m2sInputRef.current?.click()} className={bbBtn}>
            Import .m2s
          </button>
          <button
            type="button"
            onClick={() => void handleExportM2s()}
            className={`${bbBtn} !border-[#3C85FF] !bg-[#1E4B9E] !text-white hover:!bg-[#2563EB]`}
          >
            Export .m2s
          </button>
          <button type="button" onClick={() => addPart('cube')} className={bbBtn}>
            + Cube
          </button>
          <button type="button" onClick={() => addPart('pyramid')} className={bbBtn}>
            + Pyramid
          </button>

          {/* Transform Gizmo Tool Modes */}
          <div className="flex items-center overflow-hidden rounded-sm border border-[#3B4252]">
            {([
              { id: 'translate', label: 'Move' },
              { id: 'rotate', label: 'Rotate' },
              { id: 'scale', label: 'Scale' },
            ] as const).map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => setGizmoMode(tool.id)}
                className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
                  gizmoMode === tool.id
                    ? 'bg-[#3C85FF] text-white'
                    : 'bg-[#2B303A] text-[#CBD5E1] hover:bg-[#3A414E]'
                }`}
              >
                {tool.label}
              </button>
            ))}
          </div>

          {/* Copy / Paste Tools */}
          <button
            type="button"
            disabled={!selectedPart}
            onClick={copySelected}
            className={`${bbBtn} disabled:opacity-40`}
          >
            Copy
          </button>
          <button
            type="button"
            disabled={!clipboardPart}
            onClick={pastePart}
            className={`${bbBtn} disabled:opacity-40`}
          >
            Paste
          </button>

          <button
            type="button"
            onClick={() =>
              setModel((prev) => ({ ...prev, secondLayerVisible: !prev.secondLayerVisible }))
            }
            className={`${bbBtn} ${
              model.secondLayerVisible ? '!border-[#34D399] !bg-[#0F4C3A] !text-[#A7F3D0]' : ''
            }`}
          >
            2nd Layer: {model.secondLayerVisible ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setFreeCam((v) => !v)}
            className={`${bbBtn} ${
              freeCam ? '!border-[#34D399] !bg-[#0D7A58] !text-white' : ''
            }`}
          >
            {freeCam ? 'Free Cam: ON' : 'Free Cam'}
          </button>
          <button type="button" onClick={resetCam} className={bbBtn}>
            Reset Cam
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleApplyToPlayer}
            className={`${bbBtn} !border-[#4ADE80] !bg-[#2F6F28] !text-white hover:!bg-[#3B8B32]`}
          >
            Apply
          </button>
          <button type="button" onClick={onClose} className={bbBtn}>
            Close
          </button>
        </div>
      </div>

      {status && (
        <div className="bg-[#1E4B9E] px-3 py-1 text-center font-mono text-[11px] font-bold text-white">
          {status}
        </div>
      )}

      {/* 3-Pane Blockbench Workspace */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Left Outliner */}
        <aside className="flex max-h-36 w-full flex-col border-b border-[#111317] bg-[#21252B] md:max-h-none md:w-52 md:border-b-0 md:border-r">
          <div className="border-b border-[#111317] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9AA5B4]">
            Base Skin Presets
          </div>
          <div className="grid grid-cols-3 gap-1 p-2 md:grid-cols-2">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() =>
                  setModel((prev) => ({ ...prev, skinPreset: preset, skinPngDataUrl: '' }))
                }
                className={`rounded-sm border px-1.5 py-1 text-[10px] font-bold capitalize cursor-pointer ${
                  model.skinPreset === preset && !model.skinPngDataUrl
                    ? 'border-[#3C85FF] bg-[#1E3A5F] text-white'
                    : 'border-[#333A45] bg-[#2A2F37] text-[#C8D0DA]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between border-y border-[#111317] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9AA5B4]">
            <span>Outliner ({model.parts.length})</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => addPart('cube')}
                className="rounded-sm bg-[#2D333B] px-1.5 text-[10px] text-white hover:bg-[#3C85FF]"
                title="Add Cube"
              >
                +C
              </button>
              <button
                type="button"
                onClick={() => addPart('pyramid')}
                className="rounded-sm bg-[#2D333B] px-1.5 text-[10px] text-white hover:bg-[#F59E0B]"
                title="Add Pyramid"
              >
                +P
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
            {model.parts.length === 0 ? (
              <p className="px-2 py-3 text-center text-[11px] text-[#6B7280]">
                Click + Cube or + Pyramid to add geometry.
              </p>
            ) : (
              model.parts.map((part) => (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => setSelectedPartId(part.id)}
                  className={`flex w-full items-center justify-between rounded-sm px-2 py-1 text-left text-[11px] cursor-pointer ${
                    selectedPartId === part.id
                      ? 'bg-[#2C5FB8] font-bold text-white'
                      : 'text-[#CBD5E1] hover:bg-[#2C313A]'
                  }`}
                >
                  <span className="truncate">
                    {part.shape === 'pyramid' ? '▲ ' : '■ '}
                    {part.name}
                  </span>
                  <span className="ml-1 text-[9px] opacity-70">{part.parentBone}</span>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Center 3D Viewport */}
        <div
          ref={viewportRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          onContextMenu={(e) => e.preventDefault()}
          className="relative min-h-[220px] flex-1 cursor-grab select-none touch-none active:cursor-grabbing"
        >
          <div className="pointer-events-none absolute left-2 top-2 rounded-sm bg-black/60 px-2 py-0.5 font-mono text-[10px] text-[#CBD5E1]">
            {freeCam
              ? 'Free Cam · Drag Orbit · Right-Drag Pan · WASD/QE Fly · Scroll Zoom'
              : `Drag to Orbit · Scroll Zoom · Gizmo: ${gizmoMode.toUpperCase()}`}
          </div>
          {model.skinPngDataUrl && (
            <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-2 rounded-sm bg-black/65 p-1.5 border border-[#3B4252]">
              <img
                src={model.skinPngDataUrl}
                alt="Skin UV"
                className="h-12 w-12 bg-[#111] [image-rendering:pixelated]"
              />
              <span className="font-mono text-[10px] text-[#CBD5E1]">64×64 UV</span>
            </div>
          )}
        </div>

        {/* Right Transform & Color Wheel Inspector */}
        <aside className="max-h-60 w-full overflow-y-auto border-t border-[#111317] bg-[#21252B] p-2.5 md:max-h-none md:w-68 md:border-l md:border-t-0">
          <div className="mb-2 border-b border-[#333A45] pb-1 text-[10px] font-bold uppercase tracking-wider text-[#9AA5B4]">
            Transform &amp; Color Inspector
          </div>

          {!selectedPart ? (
            <div className="space-y-2 py-4 text-center text-[11px] text-[#7D8590]">
              <p>
                Select or add a cube/pyramid to use the 3D Move/Rotate/Scale gizmo, Copy/Paste, and Color Wheel.
              </p>
              <p className="text-[10px] text-[#60A5FA]">
                Supports standard 64×64 and legacy 64×32 Minecraft PNG skins with 2nd Layer overlay!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 text-[11px]">
              <div className="flex gap-1">
                <input
                  type="text"
                  value={selectedPart.name}
                  onChange={(e) => updateSelectedPart({ name: e.target.value.slice(0, 28) })}
                  className="min-w-0 flex-1 rounded-sm border border-[#3B4252] bg-[#181B20] px-2 py-1 text-white"
                />
                <button
                  type="button"
                  onClick={copySelected}
                  className={bbBtn}
                  title="Copy part"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={duplicateSelected}
                  className={bbBtn}
                  title="Duplicate part"
                >
                  Dup
                </button>
                <button
                  type="button"
                  onClick={deleteSelected}
                  className={`${bbBtn} !bg-[#7F1D1D] !text-white`}
                  title="Delete part"
                >
                  Del
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="text-[10px] text-[#9AA5B4]">Shape</label>
                  <select
                    value={selectedPart.shape}
                    onChange={(e) =>
                      updateSelectedPart({ shape: e.target.value as M2sPartShape })
                    }
                    className="mt-0.5 w-full rounded-sm border border-[#3B4252] bg-[#181B20] px-1.5 py-1 text-white"
                  >
                    <option value="cube">Cube</option>
                    <option value="pyramid">Pyramid</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-[#9AA5B4]">Attach Bone</label>
                  <select
                    value={selectedPart.parentBone}
                    onChange={(e) =>
                      updateSelectedPart({ parentBone: e.target.value as BbsBoneId })
                    }
                    className="mt-0.5 w-full rounded-sm border border-[#3B4252] bg-[#181B20] px-1.5 py-1 text-white"
                  >
                    {BONES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(['pos', 'rot', 'size'] as const).map((group) => {
                const label =
                  group === 'pos'
                    ? 'Position (px)'
                    : group === 'rot'
                      ? 'Rotation (deg)'
                      : 'Scale / Size (px)';
                const keys =
                  group === 'pos'
                    ? (['px', 'py', 'pz'] as const)
                    : group === 'rot'
                      ? (['rx', 'ry', 'rz'] as const)
                      : (['sx', 'sy', 'sz'] as const);
                const step = group === 'rot' ? 5 : 0.5;
                const min = group === 'size' ? 0.5 : group === 'rot' ? -180 : -24;
                const max = group === 'size' ? 24 : group === 'rot' ? 180 : 24;
                return (
                  <div key={group}>
                    <label className="block text-[10px] font-bold text-[#9AA5B4]">{label}</label>
                    <div className="mt-0.5 grid grid-cols-3 gap-1">
                      {keys.map((k, idx) => (
                        <div key={k} className="flex flex-col">
                          <span
                            className={`text-[9px] font-bold ${
                              idx === 0
                                ? 'text-[#F87171]'
                                : idx === 1
                                  ? 'text-[#4ADE80]'
                                  : 'text-[#60A5FA]'
                            }`}
                          >
                            {idx === 0 ? 'X' : idx === 1 ? 'Y' : 'Z'}
                          </span>
                          <input
                            type="number"
                            step={step}
                            min={min}
                            max={max}
                            value={selectedPart[k]}
                            onChange={(e) =>
                              updateSelectedPart({ [k]: Number(e.target.value) || 0 })
                            }
                            className="w-full rounded-sm border border-[#3B4252] bg-[#181B20] px-1.5 py-0.5 text-[11px] text-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Interactive HSL Color Wheel + Palette Swatches */}
              <ColorWheelPicker
                value={selectedPart.color}
                onChange={(hex) => updateSelectedPart({ color: hex })}
              />

              <label className="flex flex-col text-[10px] text-[#9AA5B4]">
                Opacity {Math.round((selectedPart.opacity ?? 1) * 100)}%
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={selectedPart.opacity ?? 1}
                  onChange={(e) => updateSelectedPart({ opacity: Number(e.target.value) })}
                  className="accent-[#3C85FF]"
                />
              </label>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
