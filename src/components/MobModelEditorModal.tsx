import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import {
  Box,
  Compass,
  Copy,
  Download,
  GripHorizontal,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Scaling,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  cloneMobParts,
  CustomMobLootEntry,
  CustomMobPart,
  CustomModMob,
  downloadMobFile,
  makeModId,
  MOB_MODEL_PRESETS,
  MOD_SPAWN_BIOME_OPTIONS,
  ModMobBehavior,
  parseMobFileJson,
} from '../game/modStorage';

interface MobModelEditorModalProps {
  initialMob?: CustomModMob | null;
  availableItems: Array<{ ref: string; name: string }>;
  onSave: (mob: CustomModMob) => void;
  onClose: () => void;
}

type GizmoTool = 'translate' | 'rotate' | 'scale';
type GizmoSizeKey = 'M' | 'L' | 'XL' | '2X';
type InspectorTab = 'parts' | 'stats';

const GIZMO_SIZE_VALUES: Record<GizmoSizeKey, number> = {
  M: 0.75,
  L: 1.0,
  XL: 1.35,
  '2X': 1.75,
};

const stopKey = (e: React.KeyboardEvent) => e.stopPropagation();
const round2 = (v: number) => Math.round(v * 100) / 100;

export const MobModelEditorModal: React.FC<MobModelEditorModalProps> = ({
  initialMob,
  availableItems,
  onSave,
  onClose,
}) => {
  const [mobId] = useState<string>(() => initialMob?.id ?? makeModId('mob'));
  const [name, setName] = useState(initialMob?.name ?? 'Custom Mob');
  const [behavior, setBehavior] = useState<ModMobBehavior>(initialMob?.behavior ?? 'hostile');
  const [maxHp, setMaxHp] = useState(initialMob?.maxHp ?? 24);
  const [attackDamage, setAttackDamage] = useState(initialMob?.attackDamage ?? 5);
  const [speed, setSpeed] = useState(initialMob?.speed ?? 1.6);
  const [scale, setScale] = useState(initialMob?.scale ?? 1.0);
  const [color, setColor] = useState(initialMob?.color ?? '#4F7E44');
  const [dropItemRef, setDropItemRef] = useState(initialMob?.dropItemRef ?? 'rotten_flesh');
  const [spawnBiomes, setSpawnBiomes] = useState<string[]>(
    initialMob?.spawnBiomes?.length ? initialMob.spawnBiomes : ['Nether']
  );
  const [spawnChance, setSpawnChance] = useState(initialMob?.spawnChance ?? 40);
  const [lootTable, setLootTable] = useState<CustomMobLootEntry[]>(
    initialMob?.lootTable?.length
      ? initialMob.lootTable
      : [{ itemRef: initialMob?.dropItemRef ?? 'rotten_flesh', chance: 75, min: 1, max: 2 }]
  );

  const [parts, setParts] = useState<CustomMobPart[]>(() =>
    initialMob?.modelParts?.length
      ? cloneMobParts(initialMob.modelParts)
      : cloneMobParts(MOB_MODEL_PRESETS.zombie.parts)
  );
  const [selectedPartId, setSelectedPartId] = useState<string | null>(() => null);
  const [tool, setTool] = useState<GizmoTool>('translate');
  const [gizmoSize, setGizmoSize] = useState<GizmoSizeKey>('XL');
  const [freeCam, setFreeCam] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('parts');
  const [toast, setToast] = useState('');

  // Draggable Free Cam directional pad position (offset from bottom-left of viewport)
  const [padOffset, setPadOffset] = useState<{ x: number; y: number }>({ x: 12, y: 12 });
  const padDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const mountRef = useRef<HTMLDivElement>(null);
  const fileImportRef = useRef<HTMLInputElement>(null);

  // Three.js refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const transformRef = useRef<TransformControls | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const meshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const partsRef = useRef<CustomMobPart[]>(parts);
  const selectedIdRef = useRef<string | null>(selectedPartId);
  const freeCamKeysRef = useRef<Set<string>>(new Set());
  const padHoldRef = useRef<{ fwd: number; right: number; up: number }>({ fwd: 0, right: 0, up: 0 });
  const isGizmoDraggingRef = useRef(false);

  partsRef.current = parts;
  selectedIdRef.current = selectedPartId;

  const showNotice = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? '' : t)), 2200);
  };

  // Select first part on initial load
  useEffect(() => {
    if (!selectedPartId && parts.length > 0) {
      setSelectedPartId(parts[0].id);
    }
  }, [parts, selectedPartId]);

  // Setup Three.js scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E131D');
    sceneRef.current = scene;

    const w = Math.max(200, container.clientWidth);
    const h = Math.max(200, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.05, 100);
    camera.position.set(2.8, 2.2, 3.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#E2E8F0', '#1E293B', 1.25);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.45);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#38BDF8', 0.55);
    rimLight.position.set(-4, 3, -5);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(10, 20, '#334155', '#1E293B');
    scene.add(grid);

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    modelRootRef.current = modelRoot;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 1.0, 0);
    controls.update();
    controlsRef.current = controls;

    const transform = new TransformControls(camera, renderer.domElement);
    transform.setSize(GIZMO_SIZE_VALUES.XL);
    transform.setSpace('local');
    scene.add(transform.getHelper());
    transformRef.current = transform;

    transform.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean((ev as { value?: boolean }).value);
      isGizmoDraggingRef.current = dragging;
      controls.enabled = !dragging;
    });

    transform.addEventListener('objectChange', () => {
      const obj = transform.object;
      const selId = selectedIdRef.current;
      if (!obj || !selId) return;
      const sx = Math.max(0.05, obj.scale.x);
      const sy = Math.max(0.05, obj.scale.y);
      const sz = Math.max(0.05, obj.scale.z);
      const basePart = partsRef.current.find((p) => p.id === selId);
      if (!basePart) return;
      setParts((prev) =>
        prev.map((p) => {
          if (p.id !== selId) return p;
          if (transform.getMode() === 'scale') {
            obj.scale.set(1, 1, 1);
            return {
              ...p,
              size: [
                round2(Math.max(0.05, p.size[0] * sx)),
                round2(Math.max(0.05, p.size[1] * sy)),
                round2(Math.max(0.05, p.size[2] * sz)),
              ],
            };
          }
          return {
            ...p,
            pos: [round2(obj.position.x), round2(obj.position.y), round2(obj.position.z)],
            rot: [round2(obj.rotation.x), round2(obj.rotation.y), round2(obj.rotation.z)],
          };
        })
      );
    });

    // Raycast click to select any box part (no pointer capture stealing!)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (isGizmoDraggingRef.current) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const meshes = Array.from(meshMapRef.current.values());
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.partId as string | undefined;
        if (hitId) setSelectedPartId(hitId);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        freeCamKeysRef.current.add(k);
      }
      if (k === 'g' || k === '1') setTool('translate');
      if (k === 'r' || k === '2') setTool('rotate');
      if (k === 't' || k === '3') setTool('scale');
    };
    const onKeyUp = (e: KeyboardEvent) => {
      freeCamKeysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!mountRef.current) return;
      const nw = Math.max(200, mountRef.current.clientWidth);
      const nh = Math.max(200, mountRef.current.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    const clock = new THREE.Clock();
    const fwdVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());

      // Free cam fly movement (keyboard WASD/Arrows/QE + draggable directional pad)
      const keys = freeCamKeysRef.current;
      const pad = padHoldRef.current;
      let moveFwd = pad.fwd;
      let moveRight = pad.right;
      let moveUp = pad.up;
      if (keys.has('w') || keys.has('arrowup')) moveFwd += 1;
      if (keys.has('s') || keys.has('arrowdown')) moveFwd -= 1;
      if (keys.has('d') || keys.has('arrowright')) moveRight += 1;
      if (keys.has('a') || keys.has('arrowleft')) moveRight -= 1;
      if (keys.has('e') || keys.has(' ')) moveUp += 1;
      if (keys.has('q')) moveUp -= 1;

      if (moveFwd !== 0 || moveRight !== 0 || moveUp !== 0) {
        const speedMul = 4.2 * dt;
        camera.getWorldDirection(fwdVec);
        fwdVec.y = 0;
        if (fwdVec.lengthSq() > 0.0001) fwdVec.normalize();
        rightVec.crossVectors(fwdVec, upVec).normalize();
        const delta = new THREE.Vector3()
          .addScaledVector(fwdVec, moveFwd * speedMul)
          .addScaledVector(rightVec, moveRight * speedMul)
          .addScaledVector(upVec, moveUp * speedMul);
        camera.position.add(delta);
        controls.target.add(delta);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      transform.dispose();
      controls.dispose();
      renderer.dispose();
      meshMapRef.current.forEach((m) => {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
      meshMapRef.current.clear();
    };
  }, []);

  // Sync TransformControls mode & size
  useEffect(() => {
    const tr = transformRef.current;
    if (!tr) return;
    tr.setMode(tool);
    tr.setSize(GIZMO_SIZE_VALUES[gizmoSize]);
  }, [tool, gizmoSize]);

  // Sync 3D box meshes with `parts` + `selectedPartId`
  useEffect(() => {
    const root = modelRootRef.current;
    const tr = transformRef.current;
    if (!root || !tr) return;

    const map = meshMapRef.current;
    const alive = new Set(parts.map((p) => p.id));

    for (const [id, mesh] of map.entries()) {
      if (!alive.has(id)) {
        if (tr.object === mesh) tr.detach();
        root.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        map.delete(id);
      }
    }

    for (const part of parts) {
      let mesh = map.get(part.id);
      const isSelected = part.id === selectedPartId;
      if (!mesh) {
        const geo = new THREE.BoxGeometry(part.size[0], part.size[1], part.size[2]);
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(part.color),
          roughness: 0.72,
          metalness: 0.08,
        });
        mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.partId = part.id;
        mesh.userData.sizeKey = part.size.join(',');
        root.add(mesh);
        map.set(part.id, mesh);
      }

      const nextSizeKey = part.size.join(',');
      if (mesh.userData.sizeKey !== nextSizeKey) {
        mesh.geometry.dispose();
        mesh.geometry = new THREE.BoxGeometry(part.size[0], part.size[1], part.size[2]);
        mesh.userData.sizeKey = nextSizeKey;
      }

      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.set(part.color);
      mat.emissive.set(part.glow ? part.color : isSelected ? '#38BDF8' : '#000000');
      mat.emissiveIntensity = part.glow ? 0.55 : isSelected ? 0.22 : 0;

      if (!isGizmoDraggingRef.current) {
        mesh.position.set(part.pos[0], part.pos[1], part.pos[2]);
        mesh.rotation.set(part.rot[0], part.rot[1], part.rot[2]);
      }
    }

    const selMesh = selectedPartId ? map.get(selectedPartId) ?? null : null;
    if (selMesh) {
      if (tr.object !== selMesh) tr.attach(selMesh);
    } else {
      tr.detach();
    }
  }, [parts, selectedPartId]);

  const selectedPart = parts.find((p) => p.id === selectedPartId) ?? null;

  const updatePart = (id: string, updater: (p: CustomMobPart) => CustomMobPart) => {
    setParts((prev) => prev.map((p) => (p.id === id ? updater(p) : p)));
  };

  const addBoxPart = () => {
    const newPart: CustomMobPart = {
      id: makeModId('part'),
      name: `Box ${parts.length + 1}`,
      size: [0.4, 0.4, 0.4],
      pos: [0, 1.0, 0],
      rot: [0, 0, 0],
      color,
    };
    setParts((prev) => [...prev, newPart]);
    setSelectedPartId(newPart.id);
    showNotice('Added box part');
  };

  const duplicateSelected = () => {
    if (!selectedPart) return;
    const copy: CustomMobPart = {
      ...selectedPart,
      id: makeModId('part'),
      name: `${selectedPart.name} Copy`.slice(0, 24),
      pos: [round2(selectedPart.pos[0] + 0.35), selectedPart.pos[1], selectedPart.pos[2]],
      size: [...selectedPart.size] as [number, number, number],
      rot: [...selectedPart.rot] as [number, number, number],
    };
    setParts((prev) => [...prev, copy]);
    setSelectedPartId(copy.id);
  };

  const mirrorSelectedX = () => {
    if (!selectedPart) return;
    const copy: CustomMobPart = {
      ...selectedPart,
      id: makeModId('part'),
      name: `${selectedPart.name} M`.slice(0, 24),
      pos: [round2(-selectedPart.pos[0]), selectedPart.pos[1], selectedPart.pos[2]],
      size: [...selectedPart.size] as [number, number, number],
      rot: [selectedPart.rot[0], round2(-selectedPart.rot[1]), round2(-selectedPart.rot[2])],
    };
    setParts((prev) => [...prev, copy]);
    setSelectedPartId(copy.id);
    showNotice('Mirrored across X');
  };

  const deleteSelected = () => {
    if (!selectedPartId) return;
    setParts((prev) => {
      const next = prev.filter((p) => p.id !== selectedPartId);
      setSelectedPartId(next[0]?.id ?? null);
      return next;
    });
    showNotice('Part deleted');
  };

  const applyPreset = (key: keyof typeof MOB_MODEL_PRESETS) => {
    const preset = MOB_MODEL_PRESETS[key];
    const cloned = cloneMobParts(preset.parts);
    setName(preset.label);
    setBehavior(preset.behavior);
    setMaxHp(preset.maxHp);
    setAttackDamage(preset.attackDamage);
    setSpeed(preset.speed);
    setColor(preset.color);
    setSpawnBiomes([...preset.spawnBiomes]);
    setDropItemRef(preset.dropItemRef);
    setLootTable([{ itemRef: preset.dropItemRef, chance: 80, min: 1, max: 2 }]);
    setParts(cloned);
    setSelectedPartId(cloned[0]?.id ?? null);
    showNotice(`Loaded ${preset.label} preset`);
  };

  const buildMobPayload = (): CustomModMob => ({
    id: mobId,
    name: name.trim().slice(0, 32) || 'Custom Mob',
    behavior,
    maxHp: Math.max(1, Math.min(500, Number(maxHp) || 20)),
    attackDamage: Math.max(0, Math.min(100, Number(attackDamage) || 0)),
    speed: Math.max(0.2, Math.min(5, Number(speed) || 1.2)),
    scale: Math.max(0.4, Math.min(4, Number(scale) || 1)),
    dropItemRef: lootTable[0]?.itemRef || dropItemRef,
    color,
    textureDataUrl: initialMob?.textureDataUrl,
    spawnBiomes,
    spawnChance: Math.max(1, Math.min(100, Number(spawnChance) || 35)),
    lootTable,
    modelParts: parts,
  });

  const handleExport = async () => {
    const res = await downloadMobFile(buildMobPayload());
    showNotice(res.message);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = parseMobFileJson(text);
    if (!res.ok) {
      showNotice(res.error);
      return;
    }
    const m = res.mob;
    setName(m.name);
    setBehavior(m.behavior);
    setMaxHp(m.maxHp);
    setAttackDamage(m.attackDamage);
    setSpeed(m.speed);
    setScale(m.scale);
    setColor(m.color);
    setDropItemRef(m.dropItemRef);
    setSpawnBiomes(m.spawnBiomes ?? ['Nether']);
    setSpawnChance(m.spawnChance ?? 35);
    setLootTable(m.lootTable ?? []);
    const nextParts = m.modelParts?.length ? cloneMobParts(m.modelParts) : cloneMobParts(MOB_MODEL_PRESETS.zombie.parts);
    setParts(nextParts);
    setSelectedPartId(nextParts[0]?.id ?? null);
    showNotice(`Imported "${m.name}"`);
  };

  const resetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(2.8, 2.2, 3.6);
    controlsRef.current.target.set(0, 1.0, 0);
    controlsRef.current.update();
  };

  const startPadDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    padDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: padOffset.x,
      origY: padOffset.y,
    };
  };

  const movePadDrag = (e: React.PointerEvent) => {
    if (!padDragRef.current) return;
    const dx = e.clientX - padDragRef.current.startX;
    const dy = e.clientY - padDragRef.current.startY;
    setPadOffset({
      x: Math.max(8, Math.min(600, padDragRef.current.origX + dx)),
      y: Math.max(8, Math.min(420, padDragRef.current.origY - dy)),
    });
  };

  const endPadDrag = () => {
    padDragRef.current = null;
  };

  const toggleBiome = (biome: string) => {
    setSpawnBiomes((prev) =>
      prev.includes(biome) ? prev.filter((b) => b !== biome) : [...prev, biome]
    );
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#070A10]/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none"
      onKeyDown={stopKey}
    >
      <div className="w-full max-w-[1260px] h-[92vh] max-h-[800px] bg-[#0D121D] border border-white/15 rounded-xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Compact Studio Header */}
        <header className="h-11 px-3 border-b border-white/10 bg-[#0A0E17] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Box className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-white whitespace-nowrap">3D Mob Editor</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={stopKey}
              placeholder="Mob name..."
              className="select-text w-40 sm:w-52 px-2 py-1 text-xs rounded bg-[#141B29] border border-white/15 text-white focus:outline-none focus:border-amber-400"
            />
            {toast && (
              <span className="text-[11px] font-medium text-emerald-300 truncate">{toast}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              ref={fileImportRef}
              type="file"
              accept=".m2mob,.json"
              onChange={handleImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileImportRef.current?.click()}
              className="px-2 py-1 rounded text-[11px] font-medium bg-[#172030] hover:bg-[#223048] text-slate-200 border border-white/10 flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3 h-3" /> Import
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="px-2 py-1 rounded text-[11px] font-medium bg-[#172030] hover:bg-[#223048] text-slate-200 border border-white/10 flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" /> .m2mob
            </button>
            <button
              type="button"
              onClick={() => onSave(buildMobPayload())}
              className="px-3 py-1 rounded text-[11px] font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3 h-3" /> Save Mob
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main 3-Pane Studio */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left Tool Rail */}
          <aside className="w-14 bg-[#0A0E17] border-r border-white/10 flex flex-col items-center py-2 gap-1.5 shrink-0">
            {[
              { id: 'translate' as GizmoTool, icon: Move, label: 'Move (G)' },
              { id: 'rotate' as GizmoTool, icon: RotateCw, label: 'Rotate (R)' },
              { id: 'scale' as GizmoTool, icon: Scaling, label: 'Scale (T)' },
            ].map((item) => {
              const Icon = item.icon;
              const active = tool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTool(item.id)}
                  title={item.label}
                  className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer border transition-colors ${
                    active
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-300'
                      : 'bg-[#121826] border-white/5 text-slate-400 hover:text-white hover:bg-[#192234]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}

            <div className="w-8 h-px bg-white/10 my-1" />

            <span className="text-[9px] uppercase tracking-wider text-slate-500">Gizmo</span>
            {(['M', 'L', 'XL', '2X'] as GizmoSizeKey[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setGizmoSize(sz)}
                className={`w-10 py-1 rounded text-[10px] font-semibold cursor-pointer border ${
                  gizmoSize === sz
                    ? 'bg-sky-500/25 border-sky-400/70 text-sky-200'
                    : 'bg-[#121826] border-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {sz}
              </button>
            ))}

            <div className="w-8 h-px bg-white/10 my-1" />

            <button
              type="button"
              onClick={() => setFreeCam((v) => !v)}
              title="Toggle Free Cam Pad"
              className={`w-10 h-9 rounded-lg flex items-center justify-center cursor-pointer border ${
                freeCam
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                  : 'bg-[#121826] border-white/5 text-slate-400 hover:text-white'
              }`}
            >
              <Compass className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={resetCamera}
              title="Reset Camera"
              className="w-10 h-9 rounded-lg flex items-center justify-center bg-[#121826] border border-white/5 text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </aside>

          {/* Center 3D Viewport (NO setPointerCapture here so TransformControls drags cleanly!) */}
          <div className="flex-1 min-w-0 relative bg-[#0E131D]">
            <div ref={mountRef} className="w-full h-full" />

            {/* Top Preset Strip */}
            <div className="absolute top-2 left-2 right-2 flex flex-wrap items-center gap-1 pointer-events-none">
              <span className="px-1.5 py-0.5 text-[10px] font-medium text-slate-400 bg-[#0A0E17]/80 rounded border border-white/10">
                Presets:
              </span>
              {(Object.keys(MOB_MODEL_PRESETS) as Array<keyof typeof MOB_MODEL_PRESETS>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  className="pointer-events-auto px-2 py-0.5 rounded text-[10px] font-medium bg-[#0E1522]/90 hover:bg-[#1C2840] text-slate-200 border border-white/10 cursor-pointer"
                >
                  {MOB_MODEL_PRESETS[key].label}
                </button>
              ))}
            </div>

            {/* Draggable Free Cam Directional Pad */}
            {freeCam && (
              <div
                style={{ left: `${padOffset.x}px`, bottom: `${padOffset.y}px` }}
                className="absolute z-20 bg-[#0A0E17]/90 border border-white/15 rounded-lg p-1.5 shadow-xl backdrop-blur-sm"
              >
                <div
                  onPointerDown={startPadDrag}
                  onPointerMove={movePadDrag}
                  onPointerUp={endPadDrag}
                  onPointerCancel={endPadDrag}
                  className="flex items-center justify-between gap-2 px-1 pb-1 mb-1 border-b border-white/10 cursor-grab active:cursor-grabbing"
                >
                  <span className="flex items-center gap-1 text-[9px] font-semibold text-slate-300 uppercase tracking-wider">
                    <GripHorizontal className="w-3 h-3 text-slate-500" /> Free Cam
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetCamera();
                    }}
                    className="text-[9px] text-sky-300 hover:text-white cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onPointerDown={() => { padHoldRef.current.up = -1; }}
                    onPointerUp={() => { padHoldRef.current.up = 0; }}
                    onPointerLeave={() => { padHoldRef.current.up = 0; }}
                    className="w-7 h-6 rounded bg-[#182235] hover:bg-[#24324E] text-[10px] font-bold text-slate-300 cursor-pointer"
                    title="Fly Down (Q)"
                  >
                    Q
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { padHoldRef.current.fwd = 1; }}
                    onPointerUp={() => { padHoldRef.current.fwd = 0; }}
                    onPointerLeave={() => { padHoldRef.current.fwd = 0; }}
                    className="w-7 h-6 rounded bg-[#182235] hover:bg-[#24324E] text-[10px] font-bold text-white cursor-pointer"
                  >
                    W
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { padHoldRef.current.up = 1; }}
                    onPointerUp={() => { padHoldRef.current.up = 0; }}
                    onPointerLeave={() => { padHoldRef.current.up = 0; }}
                    className="w-7 h-6 rounded bg-[#182235] hover:bg-[#24324E] text-[10px] font-bold text-slate-300 cursor-pointer"
                    title="Fly Up (E)"
                  >
                    E
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { padHoldRef.current.right = -1; }}
                    onPointerUp={() => { padHoldRef.current.right = 0; }}
                    onPointerLeave={() => { padHoldRef.current.right = 0; }}
                    className="w-7 h-6 rounded bg-[#182235] hover:bg-[#24324E] text-[10px] font-bold text-white cursor-pointer"
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { padHoldRef.current.fwd = -1; }}
                    onPointerUp={() => { padHoldRef.current.fwd = 0; }}
                    onPointerLeave={() => { padHoldRef.current.fwd = 0; }}
                    className="w-7 h-6 rounded bg-[#182235] hover:bg-[#24324E] text-[10px] font-bold text-white cursor-pointer"
                  >
                    S
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { padHoldRef.current.right = 1; }}
                    onPointerUp={() => { padHoldRef.current.right = 0; }}
                    onPointerLeave={() => { padHoldRef.current.right = 0; }}
                    className="w-7 h-6 rounded bg-[#182235] hover:bg-[#24324E] text-[10px] font-bold text-white cursor-pointer"
                  >
                    D
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Compact Inspector */}
          <aside className="w-[290px] bg-[#0B101A] border-l border-white/10 flex flex-col shrink-0">
            <div className="grid grid-cols-2 border-b border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setInspectorTab('parts')}
                className={`py-2 text-[11px] font-semibold cursor-pointer ${
                  inspectorTab === 'parts'
                    ? 'text-amber-300 border-b-2 border-amber-400 bg-white/[0.03]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Model Parts ({parts.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('stats')}
                className={`py-2 text-[11px] font-semibold cursor-pointer ${
                  inspectorTab === 'stats'
                    ? 'text-amber-300 border-b-2 border-amber-400 bg-white/[0.03]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                AI, Spawns & Loot
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {inspectorTab === 'parts' ? (
                <>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={addBoxPart}
                      className="flex-1 py-1.5 rounded text-[11px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Box
                    </button>
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      disabled={!selectedPart}
                      title="Duplicate part"
                      className="px-2 py-1.5 rounded text-[11px] bg-[#161F30] hover:bg-[#22304A] text-slate-200 border border-white/10 disabled:opacity-40 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={mirrorSelectedX}
                      disabled={!selectedPart}
                      title="Mirror across X axis"
                      className="px-2 py-1.5 rounded text-[10px] font-semibold bg-[#161F30] hover:bg-[#22304A] text-slate-200 border border-white/10 disabled:opacity-40 cursor-pointer"
                    >
                      Mir X
                    </button>
                    <button
                      type="button"
                      onClick={deleteSelected}
                      disabled={!selectedPart}
                      title="Delete selected part"
                      className="px-2 py-1.5 rounded text-[11px] bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-400/30 disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Parts List */}
                  <div className="max-h-36 overflow-y-auto rounded border border-white/10 bg-[#0F1624] divide-y divide-white/5">
                    {parts.map((part) => {
                      const active = part.id === selectedPartId;
                      return (
                        <div
                          key={part.id}
                          onClick={() => setSelectedPartId(part.id)}
                          className={`flex items-center justify-between gap-2 px-2 py-1.5 cursor-pointer text-[11px] ${
                            active ? 'bg-amber-500/15 text-amber-200' : 'text-slate-300 hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-sm border border-white/25 shrink-0"
                              style={{ backgroundColor: part.color }}
                            />
                            <span className="truncate">{part.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setParts((prev) => prev.filter((p) => p.id !== part.id));
                              if (selectedPartId === part.id) setSelectedPartId(null);
                            }}
                            className="text-rose-400 hover:text-rose-200 cursor-pointer shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {selectedPart && (
                    <div className="space-y-2.5 pt-2 border-t border-white/10">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={selectedPart.name}
                          onChange={(e) =>
                            updatePart(selectedPart.id, (p) => ({ ...p, name: e.target.value.slice(0, 24) }))
                          }
                          onKeyDown={stopKey}
                          className="select-text flex-1 px-2 py-1 text-[11px] rounded bg-[#141C2B] border border-white/15 text-white"
                        />
                        <input
                          type="color"
                          value={selectedPart.color}
                          onChange={(e) =>
                            updatePart(selectedPart.id, (p) => ({ ...p, color: e.target.value }))
                          }
                          className="w-8 h-7 rounded bg-transparent border border-white/15 cursor-pointer"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedPart.glow)}
                          onChange={(e) =>
                            updatePart(selectedPart.id, (p) => ({ ...p, glow: e.target.checked }))
                          }
                        />
                        <Sparkles className="w-3 h-3 text-amber-400" /> Emissive Glow
                      </label>

                      {(['pos', 'size', 'rot'] as const).map((field) => {
                        const labels = field === 'pos' ? ['X', 'Y', 'Z'] : field === 'size' ? ['W', 'H', 'D'] : ['RX', 'RY', 'RZ'];
                        const title = field === 'pos' ? 'Position' : field === 'size' ? 'Size' : 'Rotation (rad)';
                        return (
                          <div key={field}>
                            <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">{title}</div>
                            <div className="grid grid-cols-3 gap-1">
                              {[0, 1, 2].map((idx) => (
                                <label key={idx} className="flex flex-col gap-0.5 text-[10px] text-slate-400">
                                  <span>{labels[idx]}</span>
                                  <input
                                    type="number"
                                    step={field === 'size' ? 0.05 : 0.1}
                                    value={selectedPart[field][idx]}
                                    onChange={(e) => {
                                      const val = Number(e.target.value) || 0;
                                      updatePart(selectedPart.id, (p) => {
                                        const arr = [...p[field]] as [number, number, number];
                                        arr[idx] = field === 'size' ? Math.max(0.05, val) : val;
                                        return { ...p, [field]: arr };
                                      });
                                    }}
                                    onKeyDown={stopKey}
                                    className="select-text px-1.5 py-1 text-[11px] font-mono rounded bg-[#141C2B] border border-white/15 text-white tabular-nums"
                                  />
                                </label>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">Behavior</label>
                    <select
                      value={behavior}
                      onChange={(e) => setBehavior(e.target.value as ModMobBehavior)}
                      className="w-full px-2 py-1.5 rounded text-xs bg-[#141C2B] border border-white/15 text-white"
                    >
                      <option value="passive">Passive (Friendly)</option>
                      <option value="neutral">Neutral (Attacks if hit)</option>
                      <option value="hostile">Hostile (Chases Player)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[10px] text-slate-400">
                      Max HP
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={maxHp}
                        onChange={(e) => setMaxHp(Number(e.target.value))}
                        onKeyDown={stopKey}
                        className="select-text mt-0.5 w-full px-2 py-1 rounded text-xs font-mono bg-[#141C2B] border border-white/15 text-white"
                      />
                    </label>
                    <label className="text-[10px] text-slate-400">
                      Damage
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={attackDamage}
                        onChange={(e) => setAttackDamage(Number(e.target.value))}
                        onKeyDown={stopKey}
                        className="select-text mt-0.5 w-full px-2 py-1 rounded text-xs font-mono bg-[#141C2B] border border-white/15 text-white"
                      />
                    </label>
                    <label className="text-[10px] text-slate-400">
                      Speed
                      <input
                        type="number"
                        step={0.1}
                        min={0.2}
                        max={5}
                        value={speed}
                        onChange={(e) => setSpeed(Number(e.target.value))}
                        onKeyDown={stopKey}
                        className="select-text mt-0.5 w-full px-2 py-1 rounded text-xs font-mono bg-[#141C2B] border border-white/15 text-white"
                      />
                    </label>
                    <label className="text-[10px] text-slate-400">
                      Scale
                      <input
                        type="number"
                        step={0.1}
                        min={0.4}
                        max={4}
                        value={scale}
                        onChange={(e) => setScale(Number(e.target.value))}
                        onKeyDown={stopKey}
                        className="select-text mt-0.5 w-full px-2 py-1 rounded text-xs font-mono bg-[#141C2B] border border-white/15 text-white"
                      />
                    </label>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span className="uppercase tracking-wider">Spawn Chance</span>
                      <span className="font-mono text-amber-300">{spawnChance}%</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={spawnChance}
                      onChange={(e) => setSpawnChance(Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </div>

                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Spawn Biomes</div>
                    <div className="flex flex-wrap gap-1">
                      {MOD_SPAWN_BIOME_OPTIONS.map((b) => {
                        const on = spawnBiomes.includes(b);
                        return (
                          <button
                            key={b}
                            type="button"
                            onClick={() => toggleBiome(b)}
                            className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                              on
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                                : 'bg-[#141C2B] border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            {b}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">Loot Table</span>
                      <button
                        type="button"
                        onClick={() =>
                          setLootTable((prev) => [
                            ...prev,
                            { itemRef: availableItems[0]?.ref ?? 'rotten_flesh', chance: 50, min: 1, max: 1 },
                          ])
                        }
                        className="text-[10px] text-amber-300 hover:text-amber-200 cursor-pointer"
                      >
                        + Add Drop
                      </button>
                    </div>
                    {lootTable.map((entry, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1 items-center">
                        <select
                          value={entry.itemRef}
                          onChange={(e) =>
                            setLootTable((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, itemRef: e.target.value } : x))
                            )
                          }
                          className="col-span-6 px-1 py-1 text-[10px] rounded bg-[#141C2B] border border-white/15 text-white"
                        >
                          {availableItems.map((it) => (
                            <option key={it.ref} value={it.ref}>{it.name}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={entry.chance}
                          title="Drop chance %"
                          onChange={(e) =>
                            setLootTable((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, chance: Number(e.target.value) || 1 } : x))
                            )
                          }
                          onKeyDown={stopKey}
                          className="select-text col-span-2 px-1 py-1 text-[10px] font-mono rounded bg-[#141C2B] border border-white/15 text-white text-center"
                        />
                        <input
                          type="number"
                          min={1}
                          max={16}
                          value={entry.max}
                          title="Max qty"
                          onChange={(e) =>
                            setLootTable((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, max: Math.max(1, Number(e.target.value) || 1) } : x))
                            )
                          }
                          onKeyDown={stopKey}
                          className="select-text col-span-2 px-1 py-1 text-[10px] font-mono rounded bg-[#141C2B] border border-white/15 text-white text-center"
                        />
                        <button
                          type="button"
                          onClick={() => setLootTable((prev) => prev.filter((_, i) => i !== idx))}
                          className="col-span-2 flex justify-center text-rose-400 hover:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
