import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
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

export const SkinModelEditorModal: React.FC<SkinModelEditorModalProps> = ({
  onClose,
  onApplied,
}) => {
  const [model, setModel] = useState<M2sSkinModelBundle>(
    () => loadActiveSkinModel() ?? createDefaultM2sModel('Custom Skin')
  );
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  const viewportRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<SteveCharacterRig | null>(null);
  const camYawRef = useRef(0.45);
  const camPitchRef = useRef(0.24);
  const camDistRef = useRef(5.8);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const pngInputRef = useRef<HTMLInputElement>(null);
  const m2sInputRef = useRef<HTMLInputElement>(null);

  const selectedPart = useMemo(
    () => model.parts.find((p) => p.id === selectedPartId) ?? null,
    [model.parts, selectedPartId]
  );

  const flash = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus((cur) => (cur === msg ? '' : cur)), 2800);
  };

  // Setup Blockbench-style dark 3D viewport with grid + SteveCharacterRig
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

    const resizeObserver = new ResizeObserver(() => {
      const nw = Math.max(100, host.clientWidth || 400);
      const nh = Math.max(100, host.clientHeight || 300);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    });
    resizeObserver.observe(host);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      const d = camDistRef.current;
      const cy = camYawRef.current;
      const cp = camPitchRef.current;
      const targetY = 1.28;
      camera.position.set(
        Math.sin(cy) * Math.cos(cp) * d,
        targetY + Math.sin(cp) * d,
        Math.cos(cy) * Math.cos(cp) * d
      );
      camera.lookAt(0, targetY, 0);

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
      resizeObserver.disconnect();
      rig.dispose();
      rigRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync model changes live onto the 3D rig
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    if (model.skinPngDataUrl) {
      rig.setSkin('custom', model.skinPngDataUrl, true);
    } else {
      rig.setSkin(model.skinPreset || 'steve', '', true);
    }
    rig.setSecondLayerVisible(model.secondLayerVisible);
    rig.setCustomModelParts(model.parts);
  }, [model]);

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
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    camYawRef.current -= dx * 0.012;
    camPitchRef.current = Math.max(-0.6, Math.min(1.1, camPitchRef.current + dy * 0.01));
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };
  const onWheel = (e: React.WheelEvent) => {
    camDistRef.current = Math.max(2.6, Math.min(12, camDistRef.current + e.deltaY * 0.005));
  };

  const bbBtn =
    'rounded-sm border border-[#3B4252] bg-[#2B303A] px-2.5 py-1 text-[11px] font-semibold text-[#E5E9F0] hover:bg-[#3A414E] active:bg-[#232730] transition-colors cursor-pointer';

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
            className="w-36 rounded-sm border border-[#3B4252] bg-[#181B20] px-2 py-0.5 text-xs text-white focus:border-[#3C85FF] focus:outline-none"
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
            Import PNG Skin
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
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleApplyToPlayer}
            className={`${bbBtn} !border-[#4ADE80] !bg-[#2F6F28] !text-white hover:!bg-[#3B8B32]`}
          >
            Apply to Player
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
        <aside className="flex max-h-40 w-full flex-col border-b border-[#111317] bg-[#21252B] md:max-h-none md:w-52 md:border-b-0 md:border-r">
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
                Click + Cube or + Pyramid to add custom model geometry.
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
          className="relative min-h-[220px] flex-1 cursor-grab select-none touch-none active:cursor-grabbing"
        >
          <div className="pointer-events-none absolute left-2 top-2 rounded-sm bg-black/55 px-2 py-0.5 font-mono text-[10px] text-[#CBD5E1]">
            Drag to Orbit • Scroll to Zoom • Scale 1.3x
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

        {/* Right Transform Inspector */}
        <aside className="max-h-56 w-full overflow-y-auto border-t border-[#111317] bg-[#21252B] p-2.5 md:max-h-none md:w-64 md:border-l md:border-t-0">
          <div className="mb-2 border-b border-[#333A45] pb-1 text-[10px] font-bold uppercase tracking-wider text-[#9AA5B4]">
            Transform Inspector
          </div>

          {!selectedPart ? (
            <div className="space-y-2 py-4 text-center text-[11px] text-[#7D8590]">
              <p>Select a cube or pyramid in the Outliner to edit its position, rotation, size &amp; color.</p>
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
                  onClick={duplicateSelected}
                  className={bbBtn}
                  title="Duplicate"
                >
                  Dup
                </button>
                <button
                  type="button"
                  onClick={deleteSelected}
                  className={`${bbBtn} !bg-[#7F1D1D] !text-white`}
                  title="Delete"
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
                      : 'Size (px)';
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

              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="flex items-center gap-2 text-[10px] font-bold text-[#9AA5B4]">
                  Color
                  <input
                    type="color"
                    value={selectedPart.color}
                    onChange={(e) => updateSelectedPart({ color: e.target.value })}
                    className="h-6 w-12 cursor-pointer border border-[#3B4252]"
                  />
                </label>
                <label className="flex flex-1 flex-col text-[10px] text-[#9AA5B4]">
                  Opacity {Math.round((selectedPart.opacity ?? 1) * 100)}%
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={selectedPart.opacity ?? 1}
                    onChange={(e) => updateSelectedPart({ opacity: Number(e.target.value) })}
                  />
                </label>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
