import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Camera,
  Check,
  Copy,
  ClipboardPaste,
  Download,
  FilePlus2,
  FolderOpen,
  Footprints,
  GripHorizontal,
  Hand,
  Home,
  KeyRound,
  Layers,
  Lock,
  Maximize2,
  Move,
  Orbit,
  Pause,
  Play,
  Plus,
  Redo2,
  Repeat,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  User,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BBS_BONE_LIST,
  BBS_HELD_ITEMS,
  BBS_PROP_BLOCK_PRESETS,
  BbsBoneId,
  BbsBonePose,
  BbsGizmoMode,
  DEFAULT_BONE_POSE,
} from '../game/bbsTypes';
import {
  cloneBonePose,
  createBlankEmote,
  EmoteFormatMode,
  loadSavedEmotes,
  M2eAttachBone,
  M2eEmote,
  M2ePropTrack,
  makeEmoteId,
  parseM2eJson,
  sampleEmotePoseAt,
  sampleEmotePropAt,
  saveEmoteToLibrary,
  serializeM2eEmote,
} from '../game/emoteTypes';
import { saveM2eEmoteFile } from '../game/saveMedia';
import { SteveCharacterRig } from '../game/steve';
import { getItemIconDataUrl } from '../game/textures';
import { BLOCK_DEFS, ITEM_DEFS } from '../game/types';

interface EmoteCreatorModalProps {
  open: boolean;
  onClose: () => void;
  onRequestAssignToWheel: (emote: M2eEmote) => void;
  customSkinDataUrl?: string;
}

const PX = 1.8 / 32;

const ATTACH_BONES: Array<{ id: M2eAttachBone; label: string }> = [
  { id: 'root', label: 'Root (World)' },
  { id: 'head', label: 'Head' },
  { id: 'torso', label: 'Torso' },
  { id: 'rightArm', label: 'Right Arm' },
  { id: 'leftArm', label: 'Left Arm' },
  { id: 'rightLeg', label: 'Right Leg' },
  { id: 'leftLeg', label: 'Left Leg' },
];

const REST_POS_MAP: Record<BbsBoneId, [number, number, number]> = {
  head: [0, 12 * PX, 0],
  torso: [0, 12 * PX, 0],
  rightArm: [6 * PX, 10 * PX, 0],
  leftArm: [-6 * PX, 10 * PX, 0],
  rightLeg: [2 * PX, 0, 0],
  leftLeg: [-2 * PX, 0, 0],
};

function radToDeg(r: number): number {
  return Math.round((r * 180) / Math.PI);
}
function degToRad(d: number): number {
  return (d * Math.PI) / 180;
}

function getBoneEuler(pose: BbsBonePose, bone: BbsBoneId): [number, number, number] {
  switch (bone) {
    case 'head': return [pose.headPitch || 0, pose.headYaw || 0, pose.headRoll || 0];
    case 'torso': return [pose.torsoPitch || 0, pose.torsoYaw || 0, pose.torsoRoll || 0];
    case 'rightArm': return [pose.rArmX || 0, pose.rArmY || 0, pose.rArmZ || 0];
    case 'leftArm': return [pose.lArmX || 0, pose.lArmY || 0, pose.lArmZ || 0];
    case 'rightLeg': return [pose.rLegX || 0, 0, pose.rLegZ || 0];
    case 'leftLeg': return [pose.lLegX || 0, 0, pose.lLegZ || 0];
  }
}

function setBoneEuler(pose: BbsBonePose, bone: BbsBoneId, x: number, y: number, z: number): BbsBonePose {
  const next = cloneBonePose(pose);
  switch (bone) {
    case 'head': next.headPitch = x; next.headYaw = y; next.headRoll = z; break;
    case 'torso': next.torsoPitch = x; next.torsoYaw = y; next.torsoRoll = z; break;
    case 'rightArm': next.rArmX = x; next.rArmY = y; next.rArmZ = z; break;
    case 'leftArm': next.lArmX = x; next.lArmY = y; next.lArmZ = z; break;
    case 'rightLeg': next.rLegX = x; next.rLegZ = z; break;
    case 'leftLeg': next.lLegX = x; next.lLegZ = z; break;
  }
  return next;
}

function formatSec(t: number): string {
  const mins = Math.floor(t / 60);
  const secs = t % 60;
  return mins > 0
    ? `${mins}:${secs.toFixed(2).padStart(5, '0')}`
    : `${secs.toFixed(2)}s`;
}

export const EmoteCreatorModal: React.FC<EmoteCreatorModalProps> = ({
  open,
  onClose,
  onRequestAssignToWheel,
  customSkinDataUrl,
}) => {
  const [library, setLibrary] = useState<M2eEmote[]>(() => loadSavedEmotes());
  const [emote, setEmote] = useState<M2eEmote>(() => createBlankEmote('', 'idle'));
  const [showHome, setShowHome] = useState(true);
  const [showFormatPicker, setShowFormatPicker] = useState(false);
  const [undoStack, setUndoStack] = useState<M2eEmote[]>([]);
  const [redoStack, setRedoStack] = useState<M2eEmote[]>([]);
  const [nameError, setNameError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.5 | 1 | 2>(1);
  const [gizmoMode, setGizmoMode] = useState<BbsGizmoMode>('rotate');
  const [gizmoSize, setGizmoSize] = useState<number>(1.35);
  const [selectedBone, setSelectedBone] = useState<BbsBoneId>('rightArm');
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [sideTab, setSideTab] = useState<'bones' | 'props' | 'library'>('bones');
  const [propSourceTab, setPropSourceTab] = useState<'blocks' | 'items'>('blocks');
  const [propSearch, setPropSearch] = useState('');
  const [freeCam, setFreeCam] = useState(false);
  const [camDragTool, setCamDragTool] = useState<'orbit' | 'pan'>('orbit');
  const [currentPose, setCurrentPose] = useState<BbsBonePose>(() => cloneBonePose(DEFAULT_BONE_POSE));
  const [copiedPose, setCopiedPose] = useState<BbsBonePose | null>(null);
  const [durationDraft, setDurationDraft] = useState('2.5');
  const [timelineZoom, setTimelineZoom] = useState<number>(1);
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const pinchStateRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 0,
    startZoom: 1,
  });
  // Draggable Free Cam pad position (px offset from top-left of viewport; null = default bottom-right)
  const [padPos, setPadPos] = useState<{ x: number; y: number } | null>(null);
  const padDragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false, sx: 0, sy: 0, ox: 0, oy: 0,
  });
  const viewportWrapRef = useRef<HTMLDivElement | null>(null);
  const padElRef = useRef<HTMLDivElement | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rigRef = useRef<SteveCharacterRig | null>(null);
  const propMeshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const propTexMapRef = useRef<Map<string, THREE.Texture>>(new Map());
  const transformCtrlRef = useRef<TransformControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const freeCamCoordsRef = useRef<HTMLSpanElement | null>(null);

  // Refs updated directly inside rAF for zero-jitter smooth playback
  const timecodeRef = useRef<HTMLSpanElement | null>(null);
  const playheadNeedleRef = useRef<HTMLDivElement | null>(null);
  const scrubberInputRef = useRef<HTMLInputElement | null>(null);

  const camYawRef = useRef(0.55);
  const camPitchRef = useRef(0.24);
  const camDistRef = useRef(3.6);
  const camTargetRef = useRef(new THREE.Vector3(0, 0.95, 0));

  // True 3D Free Cam fly pose
  const freeCamPosRef = useRef(new THREE.Vector3(1.8, 1.8, 3.2));
  const freeCamYawRef = useRef(0.5);
  const freeCamPitchRef = useRef(-0.2);

  const dragStateRef = useRef<{ active: boolean; button: number; lx: number; ly: number }>({
    active: false,
    button: 0,
    lx: 0,
    ly: 0,
  });
  const keysRef = useRef<Set<string>>(new Set());
  const padMoveRef = useRef<{ fwd: number; right: number; up: number }>({ fwd: 0, right: 0, up: 0 });
  const isGizmoDraggingRef = useRef(false);

  const emoteRef = useRef(emote);
  const playheadRef = useRef(playhead);
  const playingRef = useRef(playing);
  const speedRef = useRef(playbackSpeed);
  const freeCamRef = useRef(freeCam);
  const gizmoModeRef = useRef(gizmoMode);
  const selectedBoneRef = useRef(selectedBone);
  const selectedPropIdRef = useRef(selectedPropId);
  const poseRef = useRef(currentPose);
  const lastUiSyncRef = useRef(0);

  const camDragToolRef = useRef(camDragTool);
  useEffect(() => { emoteRef.current = emote; }, [emote]);
  useEffect(() => { playheadRef.current = playhead; }, [playhead]);
  useEffect(() => { playingRef.current = playing; }, [playing]);
  useEffect(() => { speedRef.current = playbackSpeed; }, [playbackSpeed]);
  useEffect(() => { freeCamRef.current = freeCam; }, [freeCam]);
  useEffect(() => { gizmoModeRef.current = gizmoMode; }, [gizmoMode]);
  useEffect(() => { selectedBoneRef.current = selectedBone; }, [selectedBone]);
  useEffect(() => { selectedPropIdRef.current = selectedPropId; }, [selectedPropId]);
  useEffect(() => { poseRef.current = currentPose; }, [currentPose]);
  useEffect(() => { camDragToolRef.current = camDragTool; }, [camDragTool]);

  useEffect(() => {
    if (open) {
      setLibrary(loadSavedEmotes());
      setShowHome(true);
      setShowFormatPicker(false);
      setPlaying(false);
      playingRef.current = false;
    }
  }, [open]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2600);
  }, []);

  const pushUndo = useCallback((snapshot: M2eEmote) => {
    setUndoStack((prev) => [...prev.slice(-24), snapshot]);
    setRedoStack([]);
  }, []);

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, emote]);
    setEmote(prev);
    setDurationDraft(String(prev.duration));
    showToast('Undid last change');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, emote]);
    setEmote(next);
    setDurationDraft(String(next.duration));
    showToast('Redid change');
  };

  const filteredBlocks = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    if (!q) return BBS_PROP_BLOCK_PRESETS;
    return BBS_PROP_BLOCK_PRESETS.filter((b) => b.label.toLowerCase().includes(q));
  }, [propSearch]);

  const filteredItems = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    return BBS_HELD_ITEMS.filter((it) => it.id !== null && (!q || it.label.toLowerCase().includes(q)));
  }, [propSearch]);

  const updateTimelineDom = useCallback((t: number, duration: number) => {
    const dur = Math.max(0.05, duration);
    const pct = Math.max(0, Math.min(100, (t / dur) * 100));
    if (timecodeRef.current) timecodeRef.current.textContent = formatSec(t);
    if (playheadNeedleRef.current) playheadNeedleRef.current.style.left = `${pct}%`;
    if (scrubberInputRef.current) scrubberInputRef.current.value = String(t);
  }, []);

  // Apply skin live
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    if (customSkinDataUrl) rig.setSkin('custom', customSkinDataUrl, true);
    else rig.setSkin('steve', '', true);
  }, [customSkinDataUrl, open]);

  // Adjust gizmo size & visibility dynamically
  useEffect(() => {
    const tc = transformCtrlRef.current;
    if (!tc) return;
    tc.setSize(gizmoSize);
    tc.getHelper().visible = !playing;
    tc.enabled = !playing;
  }, [gizmoSize, playing]);

  const toggleFreeCam = useCallback(() => {
    setFreeCam((prev) => {
      const next = !prev;
      const cam = cameraRef.current;
      if (next && cam) {
        freeCamPosRef.current.copy(cam.position);
        const dir = new THREE.Vector3();
        cam.getWorldDirection(dir);
        freeCamYawRef.current = Math.atan2(-dir.x, -dir.z);
        freeCamPitchRef.current = Math.max(-1.45, Math.min(1.45, Math.asin(Math.max(-1, Math.min(1, dir.y)))));
      } else if (!next && cam) {
        const dir = new THREE.Vector3();
        cam.getWorldDirection(dir);
        camTargetRef.current.copy(freeCamPosRef.current).addScaledVector(dir, 3.6);
        camDistRef.current = 3.6;
        camYawRef.current = Math.atan2(-dir.x, -dir.z);
        camPitchRef.current = Math.max(-1.25, Math.min(1.25, -Math.asin(Math.max(-1, Math.min(1, dir.y)))));
      }
      return next;
    });
  }, []);

  // Stable prop mesh sync (never resets positions while dragging gizmo!)
  const propStructureKey = useMemo(
    () => emote.props.map((p) => `${p.id}:${p.kind}:${p.parentBone}:${p.color}:${p.blockId ?? ''}:${p.itemId ?? ''}:${p.catalogId ?? ''}`).join('|'),
    [emote.props]
  );

  const resolvePropIconUrl = useCallback((p: M2ePropTrack): string | null => {
    if (p.itemId) return getItemIconDataUrl(p.itemId);
    if (p.blockId !== undefined) {
      const drop = BLOCK_DEFS[p.blockId]?.dropItem;
      if (drop) return getItemIconDataUrl(drop);
    }
    return null;
  }, []);

  const syncPropMeshes = useCallback(() => {
    const rig = rigRef.current;
    const map = propMeshMapRef.current;
    const texMap = propTexMapRef.current;
    if (!rig) return;

    const aliveIds = new Set(emoteRef.current.props.map((p) => p.id));
    for (const [id, mesh] of map.entries()) {
      if (!aliveIds.has(id)) {
        mesh.parent?.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        map.delete(id);
        const tex = texMap.get(id);
        if (tex) {
          tex.dispose();
          texMap.delete(id);
        }
      }
    }

    for (const p of emoteRef.current.props) {
      let mesh = map.get(p.id);
      const targetParent: THREE.Object3D =
        p.parentBone === 'root' ? rig.root : rig.getBonePivot(p.parentBone, 'rotate');

      if (!mesh) {
        let geo: THREE.BufferGeometry;
        if (p.kind === 'pyramid') {
          const cone = new THREE.ConeGeometry(0.28, 0.45, 4);
          cone.rotateY(Math.PI / 4);
          geo = cone;
        } else if (p.kind === 'item') {
          geo = new THREE.BoxGeometry(0.38, 0.38, 0.06);
        } else {
          geo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
        }

        const iconUrl = resolvePropIconUrl(p);
        let tex: THREE.Texture | null = null;
        if (iconUrl) {
          const img = new Image();
          tex = new THREE.Texture(img);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.colorSpace = THREE.SRGBColorSpace;
          img.onload = () => {
            if (tex) tex.needsUpdate = true;
          };
          img.src = iconUrl;
          texMap.set(p.id, tex);
        }

        const mat = new THREE.MeshStandardMaterial({
          color: tex ? 0xffffff : new THREE.Color(p.color || '#F2B138'),
          map: tex ?? undefined,
          transparent: Boolean(tex && p.kind === 'item'),
          alphaTest: tex && p.kind === 'item' ? 0.1 : 0,
          roughness: 0.72,
          metalness: 0.06,
        });
        mesh = new THREE.Mesh(geo, mat);
        mesh.userData.m2ePropId = p.id;
        map.set(p.id, mesh);
      } else if (!texMap.has(p.id)) {
        (mesh.material as THREE.MeshStandardMaterial).color.set(p.color || '#F2B138');
      }

      if (mesh.parent !== targetParent) {
        targetParent.add(mesh);
      }
      if (!isGizmoDraggingRef.current) {
        const tr = sampleEmotePropAt(p, playheadRef.current);
        mesh.position.set(tr.px, tr.py, tr.pz);
        mesh.rotation.set(tr.rx, tr.ry, tr.rz);
        mesh.scale.set(Math.max(0.05, tr.sx), Math.max(0.05, tr.sy), Math.max(0.05, tr.sz));
      }
    }
  }, [resolvePropIconUrl]);

  const updateGizmoAttachment = useCallback(() => {
    const tc = transformCtrlRef.current;
    const rig = rigRef.current;
    if (!tc || !rig || isGizmoDraggingRef.current) return;
    tc.setMode(gizmoModeRef.current);
    if (selectedPropIdRef.current) {
      const propMesh = propMeshMapRef.current.get(selectedPropIdRef.current);
      if (propMesh) {
        rig.setSelectedBoneHighlight(null);
        tc.attach(propMesh);
        return;
      }
    }
    rig.setSelectedBoneHighlight(selectedBoneRef.current);
    tc.attach(rig.getBonePivot(selectedBoneRef.current, gizmoModeRef.current));
  }, []);

  useEffect(() => {
    if (!open) return;
    syncPropMeshes();
    updateGizmoAttachment();
  }, [open, propStructureKey, selectedBone, selectedPropId, gizmoMode, syncPropMeshes, updateGizmoAttachment]);

  // Read live gizmo edits without fighting rAF
  const commitActiveGizmoTransform = useCallback((syncReact: boolean) => {
    const rig = rigRef.current;
    if (!rig) return;

    if (selectedPropIdRef.current) {
      const propMesh = propMeshMapRef.current.get(selectedPropIdRef.current);
      if (!propMesh) return;
      const pid = selectedPropIdRef.current;
      const px = propMesh.position.x;
      const py = propMesh.position.y;
      const pz = propMesh.position.z;
      const rx = propMesh.rotation.x;
      const ry = propMesh.rotation.y;
      const rz = propMesh.rotation.z;
      const sx = Math.max(0.05, propMesh.scale.x);
      const sy = Math.max(0.05, propMesh.scale.y);
      const sz = Math.max(0.05, propMesh.scale.z);
      if (syncReact) {
        setEmote((prev) => ({
          ...prev,
          props: prev.props.map((p) => (p.id === pid ? { ...p, px, py, pz, rx, ry, rz, sx, sy, sz } : p)),
        }));
      }
      return;
    }

    const bone = selectedBoneRef.current;
    const pivot = rig.getBonePivot(bone, gizmoModeRef.current);
    let next = cloneBonePose(poseRef.current);

    if (gizmoModeRef.current === 'rotate') {
      const r = pivot.rotation;
      next = setBoneEuler(next, bone, r.x, r.y, r.z);
    } else if (gizmoModeRef.current === 'translate') {
      next.bonePos = next.bonePos || {};
      const [rx, ry, rz] = REST_POS_MAP[bone];
      if (bone === 'torso') {
        next.bonePos.torso = [
          pivot.position.x - rx,
          pivot.position.y - ry - (next.bodyY || 0),
          pivot.position.z - rz,
        ];
      } else {
        next.bonePos[bone] = [
          pivot.position.x - rx,
          pivot.position.y - ry,
          pivot.position.z - rz,
        ];
      }
    } else if (gizmoModeRef.current === 'scale') {
      next.boneScale = next.boneScale || {};
      next.boneScale[bone] = [
        Math.max(0.05, pivot.scale.x),
        Math.max(0.05, pivot.scale.y),
        Math.max(0.05, pivot.scale.z),
      ];
    }

    poseRef.current = next;
    if (syncReact) {
      setCurrentPose(next);
    }
  }, []);

  // Three.js Viewport + Zero-Jitter rAF Loop
  useEffect(() => {
    if (!open || !mountRef.current) return;
    const container = mountRef.current;
    const width = Math.max(200, container.clientWidth);
    const height = Math.max(200, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x0f131b);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0f131b, 0.025);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.05, 160);
    cameraRef.current = camera;

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0xf0f5ff, 0x262d3d, 1.3);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4df, 1.45);
    key.position.set(4, 7, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x52c4ff, 0.7);
    rim.position.set(-5, 4, -5);
    scene.add(rim);

    // Sleek studio floor disc + crisp dual grid
    const grid = new THREE.GridHelper(20, 40, 0x3b82f6, 0x222938);
    scene.add(grid);
    const ringGeo = new THREE.RingGeometry(0.85, 0.92, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMesh = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xf5c542, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
    );
    ringMesh.position.y = 0.004;
    scene.add(ringMesh);

    const rig = new SteveCharacterRig(false);
    rig.root.visible = true;
    if (customSkinDataUrl) rig.setSkin('custom', customSkinDataUrl, true);
    scene.add(rig.root);
    rigRef.current = rig;

    const tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(gizmoSize);
    tc.setSpace('local');
    tc.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean((ev as { value?: boolean }).value);
      isGizmoDraggingRef.current = dragging;
      if (!dragging) {
        commitActiveGizmoTransform(true);
      } else {
        playingRef.current = false;
        setPlaying(false);
      }
    });
    tc.addEventListener('objectChange', () => {
      if (isGizmoDraggingRef.current) {
        commitActiveGizmoTransform(false);
      }
    });
    scene.add(tc.getHelper());
    transformCtrlRef.current = tc;

    syncPropMeshes();
    updateGizmoAttachment();
    updateTimelineDom(playheadRef.current, emoteRef.current.duration);

    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (freeCamRef.current) {
          keysRef.current.add('Space');
        } else {
          const next = !playingRef.current;
          playingRef.current = next;
          setPlaying(next);
        }
        return;
      }
      if ((e.code === 'Delete' || e.code === 'Backspace') && selectedPropIdRef.current) {
        e.preventDefault();
        deletePropByIdRef.current(selectedPropIdRef.current);
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onWindowBlur = () => {
      keysRef.current.clear();
      padMoveRef.current = { fwd: 0, right: 0, up: 0 };
      dragStateRef.current.active = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // Window-level pointer move/up so dragging never loses tracking or fights TransformControls!
    const onWinPointerMove = (e: PointerEvent) => {
      if (!dragStateRef.current.active || isGizmoDraggingRef.current) return;
      const dx = e.clientX - dragStateRef.current.lx;
      const dy = e.clientY - dragStateRef.current.ly;
      dragStateRef.current.lx = e.clientX;
      dragStateRef.current.ly = e.clientY;

      const shouldPan =
        camDragToolRef.current === 'pan' ||
        dragStateRef.current.button === 2 ||
        dragStateRef.current.button === 1 ||
        e.shiftKey;

      if (freeCamRef.current) {
        if (shouldPan) {
          const scale = 0.008;
          const yaw = freeCamYawRef.current;
          const rightX = Math.cos(yaw);
          const rightZ = -Math.sin(yaw);
          freeCamPosRef.current.x -= rightX * dx * scale;
          freeCamPosRef.current.z -= rightZ * dx * scale;
          freeCamPosRef.current.y += dy * scale;
        } else {
          freeCamYawRef.current -= dx * 0.0065;
          freeCamPitchRef.current = Math.max(-1.45, Math.min(1.45, freeCamPitchRef.current - dy * 0.006));
        }
        return;
      }

      if (shouldPan) {
        const panScale = camDistRef.current * 0.0028;
        const yaw = camYawRef.current;
        camTargetRef.current.x -= Math.cos(yaw) * dx * panScale;
        camTargetRef.current.z += Math.sin(yaw) * dx * panScale;
        camTargetRef.current.y += dy * panScale;
        return;
      }

      camYawRef.current -= dx * 0.0085;
      camPitchRef.current = Math.max(-1.35, Math.min(1.35, camPitchRef.current + dy * 0.0075));
    };
    const onWinPointerUp = () => {
      dragStateRef.current.active = false;
    };
    window.addEventListener('pointermove', onWinPointerMove);
    window.addEventListener('pointerup', onWinPointerUp);
    window.addEventListener('pointercancel', onWinPointerUp);

    let rafId = 0;
    let last = performance.now();
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      // Advance playback strictly through refs (ZERO 60fps React re-render jitter!)
      if (playingRef.current) {
        const em = emoteRef.current;
        const dur = Math.max(0.05, em.duration);
        let nextT = playheadRef.current + dt * speedRef.current;
        if (nextT >= dur) {
          if (em.loop) {
            nextT = nextT % dur;
          } else {
            nextT = dur;
            playingRef.current = false;
            setPlaying(false);
            setPlayhead(nextT);
          }
        }
        playheadRef.current = nextT;
        poseRef.current = sampleEmotePoseAt(em, nextT);
        updateTimelineDom(nextT, dur);

        for (const p of em.props) {
          const mesh = propMeshMapRef.current.get(p.id);
          if (!mesh) continue;
          const tr = sampleEmotePropAt(p, nextT);
          mesh.position.set(tr.px, tr.py, tr.pz);
          mesh.rotation.set(tr.rx, tr.ry, tr.rz);
          mesh.scale.set(Math.max(0.05, tr.sx), Math.max(0.05, tr.sy), Math.max(0.05, tr.sz));
        }

        // Sync numeric inspector lazily (~6 Hz) only when user isn't dragging gizmo
        if (now - lastUiSyncRef.current > 160) {
          lastUiSyncRef.current = now;
          setCurrentPose(poseRef.current);
        }
      }

      // Apply pose smoothly only when not actively dragging gizmo
      if (!isGizmoDraggingRef.current) {
        rig.update(dt, {
          x: 0,
          y: 0,
          z: 0,
          yaw: 0,
          pitch: 0,
          horizSpeed: 0,
          onGround: true,
          inWater: false,
          sprinting: false,
          crouching: false,
          swingTimer: 0,
          elapsedSec: now / 1000,
          poseOverride: poseRef.current,
        });
      }

      if (freeCamRef.current) {
        // Genuine 3D Free Fly Camera
        euler.set(freeCamPitchRef.current, freeCamYawRef.current, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler);

        const k = keysRef.current;
        const pad = padMoveRef.current;
        let moveFwd = pad.fwd;
        let moveRight = pad.right;
        let moveUp = pad.up;
        if (k.has('KeyW') || k.has('ArrowUp')) moveFwd += 1;
        if (k.has('KeyS') || k.has('ArrowDown')) moveFwd -= 1;
        if (k.has('KeyD') || k.has('ArrowRight')) moveRight += 1;
        if (k.has('KeyA') || k.has('ArrowLeft')) moveRight -= 1;
        if (k.has('KeyE') || k.has('Space')) moveUp += 1;
        if (k.has('KeyQ') || k.has('KeyC')) moveUp -= 1;

        if (moveFwd !== 0 || moveRight !== 0 || moveUp !== 0) {
          const speed = (k.has('ShiftLeft') || k.has('ShiftRight') ? 9.0 : 4.5) * dt;
          camera.getWorldDirection(fwd);
          right.crossVectors(fwd, worldUp).normalize();
          freeCamPosRef.current.addScaledVector(fwd, moveFwd * speed);
          freeCamPosRef.current.addScaledVector(right, moveRight * speed);
          freeCamPosRef.current.y += moveUp * speed;
        }
        camera.position.copy(freeCamPosRef.current);
        if (freeCamCoordsRef.current) {
          const p = freeCamPosRef.current;
          freeCamCoordsRef.current.textContent = `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;
        }
      } else {
        // Orbit camera around movable target
        const dist = camDistRef.current;
        const pitch = camPitchRef.current;
        const yaw = camYawRef.current;
        const target = camTargetRef.current;
        camera.position.set(
          target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
          target.y + Math.sin(pitch) * dist,
          target.z + Math.cos(yaw) * Math.cos(pitch) * dist
        );
        camera.lookAt(target);
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(render);

    const resizeObs = new ResizeObserver(() => {
      if (!mountRef.current) return;
      const w = Math.max(200, mountRef.current.clientWidth);
      const h = Math.max(200, mountRef.current.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('pointermove', onWinPointerMove);
      window.removeEventListener('pointerup', onWinPointerUp);
      window.removeEventListener('pointercancel', onWinPointerUp);
      for (const tex of propTexMapRef.current.values()) tex.dispose();
      propTexMapRef.current.clear();
      tc.dispose();
      rig.dispose();
      renderer.dispose();
      propMeshMapRef.current.clear();
      rigRef.current = null;
      transformCtrlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const tc = transformCtrlRef.current as (TransformControls & { axis?: string | null; dragging?: boolean }) | null;
    // CRITICAL: never capture pointer or start orbit when user is grabbing/hovering the gizmo!
    if (isGizmoDraggingRef.current || tc?.dragging || (tc?.axis && !playingRef.current)) {
      return;
    }
    dragStateRef.current = { active: true, button: e.button, lx: e.clientX, ly: e.clientY };

    if (e.button === 0 && mountRef.current && cameraRef.current && rigRef.current) {
      const rect = mountRef.current.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const rc = new THREE.Raycaster();
      rc.setFromCamera(ndc, cameraRef.current);
      const targets = [
        ...Array.from(propMeshMapRef.current.values()),
        ...rigRef.current.getRaycastMeshes(),
      ];
      const hits = rc.intersectObjects(targets, false);
      if (hits.length > 0) {
        const obj = hits[0].object;
        if (obj.userData.m2ePropId) {
          setSelectedPropId(obj.userData.m2ePropId as string);
        } else if (obj.userData.bbsBone) {
          setSelectedPropId(null);
          setSelectedBone(obj.userData.bbsBone as BbsBoneId);
        }
      }
    }
  };

  const handleViewportWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (freeCamRef.current && cameraRef.current) {
      const dir = new THREE.Vector3();
      cameraRef.current.getWorldDirection(dir);
      freeCamPosRef.current.addScaledVector(dir, -e.deltaY * 0.0045);
      return;
    }
    camDistRef.current = Math.max(1.2, Math.min(14, camDistRef.current + e.deltaY * 0.0032));
  };

  const resetCamera = () => {
    camYawRef.current = 0.55;
    camPitchRef.current = 0.24;
    camDistRef.current = 3.6;
    camTargetRef.current.set(0, 0.95, 0);
    freeCamPosRef.current.set(1.9, 1.85, 3.1);
    freeCamYawRef.current = 0.55;
    freeCamPitchRef.current = -0.25;
    setCamDragTool('orbit');
    showToast('Camera reset');
  };

  const handleScrub = (nextT: number) => {
    playingRef.current = false;
    setPlaying(false);
    const clamped = Math.max(0, Math.min(emoteRef.current.duration, nextT));
    playheadRef.current = clamped;
    setPlayhead(clamped);
    updateTimelineDom(clamped, emoteRef.current.duration);

    const sampled = sampleEmotePoseAt(emoteRef.current, clamped);
    poseRef.current = sampled;
    setCurrentPose(sampled);

    for (const p of emoteRef.current.props) {
      const mesh = propMeshMapRef.current.get(p.id);
      if (!mesh) continue;
      const tr = sampleEmotePropAt(p, clamped);
      mesh.position.set(tr.px, tr.py, tr.pz);
      mesh.rotation.set(tr.rx, tr.ry, tr.rz);
      mesh.scale.set(Math.max(0.05, tr.sx), Math.max(0.05, tr.sy), Math.max(0.05, tr.sz));
    }
  };

  const handleApplyDuration = (rawVal: string) => {
    setDurationDraft(rawVal);
    const parsed = parseFloat(rawVal);
    if (Number.isFinite(parsed) && parsed >= 0.05) {
      const cleanDur = Math.round(parsed * 100) / 100;
      setEmote((prev) => ({ ...prev, duration: cleanDur }));
      if (playheadRef.current > cleanDur) handleScrub(cleanDur);
      else updateTimelineDom(playheadRef.current, cleanDur);
    }
  };

  const clampZoom = (z: number) => Math.round(Math.max(1, Math.min(40, z)) * 100) / 100;

  const adjustTimelineZoom = (nextZoom: number, focalRatio?: number) => {
    const scroller = timelineScrollRef.current;
    const clamped = clampZoom(nextZoom);
    if (scroller && scroller.clientWidth > 0) {
      const ratio =
        focalRatio ??
        (scroller.scrollWidth > 0
          ? (scroller.scrollLeft + scroller.clientWidth * 0.5) / scroller.scrollWidth
          : 0);
      setTimelineZoom(clamped);
      window.requestAnimationFrame(() => {
        if (!timelineScrollRef.current) return;
        const newW = timelineScrollRef.current.clientWidth * clamped;
        timelineScrollRef.current.scrollLeft = Math.max(
          0,
          ratio * newW - timelineScrollRef.current.clientWidth * 0.5
        );
      });
    } else {
      setTimelineZoom(clamped);
    }
  };

  const handleTimelineTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStateRef.current = {
        active: true,
        startDist: Math.max(12, Math.hypot(dx, dy)),
        startZoom: timelineZoom,
      };
    }
  };

  const handleTimelineTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStateRef.current.active) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.max(12, Math.hypot(dx, dy));
      const scale = dist / pinchStateRef.current.startDist;
      const scroller = timelineScrollRef.current;
      let focalRatio = 0.5;
      if (scroller && scroller.scrollWidth > 0) {
        const midX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        const rect = scroller.getBoundingClientRect();
        focalRatio = (scroller.scrollLeft + (midX - rect.left)) / scroller.scrollWidth;
      }
      adjustTimelineZoom(pinchStateRef.current.startZoom * scale, focalRatio);
    }
  };

  const handleTimelineTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStateRef.current.active = false;
    }
  };

  const handleTimelineWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 0.85;
      const scroller = timelineScrollRef.current;
      let focalRatio = 0.5;
      if (scroller && scroller.scrollWidth > 0) {
        const rect = scroller.getBoundingClientRect();
        focalRatio = (scroller.scrollLeft + (e.clientX - rect.left)) / scroller.scrollWidth;
      }
      adjustTimelineZoom(timelineZoom * factor, focalRatio);
    }
  };

  const timelineTicks = useMemo(() => {
    const dur = Math.max(0.05, emote.duration);
    const pxPerSec = (timelineZoom * 720) / dur;
    let step =
      pxPerSec >= 1800 ? 0.01 :
      pxPerSec >= 750 ? 0.02 :
      pxPerSec >= 350 ? 0.05 :
      pxPerSec >= 160 ? 0.1 :
      pxPerSec >= 80 ? 0.2 :
      pxPerSec >= 40 ? 0.5 :
      1.0;
    const minStepForCap = dur / 320;
    if (step < minStepForCap) {
      step = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].find((s) => s >= minStepForCap) ?? Math.ceil(minStepForCap);
    }
    const ticks: Array<{ t: number; major: boolean }> = [];
    const maxSteps = Math.min(340, Math.floor(dur / step));
    for (let i = 0; i <= maxSteps; i++) {
      const t = Math.round(i * step * 100) / 100;
      if (t > dur + 0.0005) break;
      const major =
        Math.abs(t - Math.round(t)) < 0.002 ||
        (step <= 0.02 && Math.abs(t * 10 - Math.round(t * 10)) < 0.002) ||
        (step >= 0.5 && Math.abs(t * 2 - Math.round(t * 2)) < 0.002);
      ticks.push({ t, major });
    }
    return ticks;
  }, [emote.duration, timelineZoom]);

  const addKeyframeAtPlayhead = () => {
    const t = Number(playheadRef.current.toFixed(2));
    pushUndo(emote);
    if (selectedPropId) {
      const mesh = propMeshMapRef.current.get(selectedPropId);
      const prop = emote.props.find((p) => p.id === selectedPropId);
      if (!prop || !mesh) return;
      const newKf = {
        id: makeEmoteId('pkf'),
        time: t,
        px: mesh.position.x,
        py: mesh.position.y,
        pz: mesh.position.z,
        rx: mesh.rotation.x,
        ry: mesh.rotation.y,
        rz: mesh.rotation.z,
        sx: Math.max(0.05, mesh.scale.x),
        sy: Math.max(0.05, mesh.scale.y),
        sz: Math.max(0.05, mesh.scale.z),
      };
      setEmote((prev) => ({
        ...prev,
        props: prev.props.map((p) =>
          p.id === selectedPropId
            ? {
                ...p,
                keyframes: [...p.keyframes.filter((k) => Math.abs(k.time - t) > 0.004), newKf].sort((a, b) => a.time - b.time),
              }
            : p
        ),
      }));
      showToast(`Prop keyframe saved at ${t.toFixed(2)}s`);
      return;
    }

    const kf = { id: makeEmoteId('kf'), time: t, pose: cloneBonePose(poseRef.current) };
    setEmote((prev) => ({
      ...prev,
      boneKeyframes: [...prev.boneKeyframes.filter((k) => Math.abs(k.time - t) > 0.004), kf].sort((a, b) => a.time - b.time),
    }));
    showToast(`Keyframe saved at ${t.toFixed(2)}s`);
  };

  const deleteKeyframeNearPlayhead = () => {
    const t = playheadRef.current;
    pushUndo(emote);
    if (selectedPropId) {
      setEmote((prev) => ({
        ...prev,
        props: prev.props.map((p) =>
          p.id === selectedPropId
            ? { ...p, keyframes: p.keyframes.filter((k) => Math.abs(k.time - t) > 0.03) }
            : p
        ),
      }));
      showToast('Deleted prop keyframe');
      return;
    }
    setEmote((prev) => ({
      ...prev,
      boneKeyframes: prev.boneKeyframes.filter((k) => Math.abs(k.time - t) > 0.03),
    }));
    showToast('Deleted bone keyframe');
  };

  const deleteKeyframeById = (kfId: string, isProp: boolean) => {
    pushUndo(emote);
    if (isProp && selectedPropId) {
      setEmote((prev) => ({
        ...prev,
        props: prev.props.map((p) =>
          p.id === selectedPropId
            ? { ...p, keyframes: p.keyframes.filter((k) => k.id !== kfId) }
            : p
        ),
      }));
      showToast('Prop keyframe deleted');
      return;
    }
    setEmote((prev) => ({
      ...prev,
      boneKeyframes: prev.boneKeyframes.filter((k) => k.id !== kfId),
    }));
    showToast('Keyframe deleted');
  };

  const deletePropById = (propId: string) => {
    const target = emoteRef.current.props.find((p) => p.id === propId);
    if (!target) return;
    pushUndo(emoteRef.current);

    const mesh = propMeshMapRef.current.get(propId);
    const tc = transformCtrlRef.current;
    if (tc && mesh && tc.object === mesh) {
      tc.detach();
    }
    if (mesh) {
      mesh.parent?.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      propMeshMapRef.current.delete(propId);
    }
    const tex = propTexMapRef.current.get(propId);
    if (tex) {
      tex.dispose();
      propTexMapRef.current.delete(propId);
    }

    const nextProps = emoteRef.current.props.filter((x) => x.id !== propId);
    const nextEmote: M2eEmote = { ...emoteRef.current, props: nextProps };
    emoteRef.current = nextEmote;
    setEmote(nextEmote);

    if (selectedPropIdRef.current === propId) {
      const fallbackId = nextProps.length > 0 ? nextProps[nextProps.length - 1].id : null;
      selectedPropIdRef.current = fallbackId;
      setSelectedPropId(fallbackId);
    }
    updateGizmoAttachment();
    showToast(`Deleted prop: ${target.name}`);
  };
  const deletePropByIdRef = useRef(deletePropById);
  deletePropByIdRef.current = deletePropById;

  const onPadGripDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const wrap = viewportWrapRef.current;
    const el = padElRef.current;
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
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  };

  const onPadGripMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!padDragRef.current.active) return;
    e.stopPropagation();
    const wrap = viewportWrapRef.current;
    const el = padElRef.current;
    if (!wrap || !el) return;
    const maxX = Math.max(0, wrap.clientWidth - el.offsetWidth);
    const maxY = Math.max(0, wrap.clientHeight - el.offsetHeight);
    const nx = Math.max(0, Math.min(maxX, padDragRef.current.ox + (e.clientX - padDragRef.current.sx)));
    const ny = Math.max(0, Math.min(maxY, padDragRef.current.oy + (e.clientY - padDragRef.current.sy)));
    setPadPos({ x: nx, y: ny });
  };

  const onPadGripUp = (e: React.PointerEvent<HTMLDivElement>) => {
    padDragRef.current.active = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  };

  const requireValidName = (): boolean => {
    if (!emote.name.trim()) {
      setNameError('Name required!');
      showToast('Enter an emote name first.');
      return false;
    }
    setNameError(null);
    return true;
  };

  const handleSaveLibrary = () => {
    if (!requireValidName()) return;
    const saved = saveEmoteToLibrary({ ...emote, name: emote.name.trim() });
    setLibrary(saved);
    showToast(`Saved "${emote.name.trim()}"`);
  };

  const handleExportM2e = async () => {
    if (!requireValidName()) return;
    const json = serializeM2eEmote(emote);
    const slug = emote.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'emote';
    const res = await saveM2eEmoteFile(json, `${slug}.m2e`);
    showToast(res.message);
  };

  const handleImportM2eFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseM2eJson(text);
      if (!parsed.ok) {
        showToast(parsed.error);
        return;
      }
      pushUndo(emote);
      setEmote(parsed.emote);
      setDurationDraft(String(parsed.emote.duration));
      setLibrary(saveEmoteToLibrary(parsed.emote));
      setNameError(null);
      setShowHome(false);
      setShowFormatPicker(false);
      handleScrub(0);
      showToast(`Imported "${parsed.emote.name}"`);
    } catch {
      showToast('Could not read .m2e file.');
    }
  };

  const handleApplyToWheel = () => {
    if (!requireValidName()) return;
    const clean: M2eEmote = { ...emote, name: emote.name.trim(), format: 'm2e', version: 1, updatedAt: Date.now() };
    setLibrary(saveEmoteToLibrary(clean));
    onRequestAssignToWheel(clean);
  };

  const addProp = (name: string, kind: M2ePropTrack['kind'], color: string, extra: Partial<M2ePropTrack> = {}) => {
    pushUndo(emote);
    const p: M2ePropTrack = {
      id: makeEmoteId('prop'),
      name,
      kind,
      color,
      parentBone: 'rightArm',
      px: 0,
      py: -0.52,
      pz: -0.22,
      rx: 0, ry: 0, rz: 0,
      sx: 1, sy: 1, sz: 1,
      keyframes: [],
      ...extra,
    };
    setEmote((prev) => ({ ...prev, props: [...prev.props, p] }));
    setSelectedPropId(p.id);
    showToast(`Added prop: ${name}`);
  };

  const bindPad = (fwd: number, right: number, up: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.preventDefault();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      padMoveRef.current = { fwd, right, up };
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      padMoveRef.current = { fwd: 0, right: 0, up: 0 };
    },
    onPointerCancel: () => {
      padMoveRef.current = { fwd: 0, right: 0, up: 0 };
    },
  });

  const selectedProp = emote.props.find((p) => p.id === selectedPropId) ?? null;
  const boneRot = getBoneEuler(currentPose, selectedBone);
  const bonePos = currentPose.bonePos?.[selectedBone] ?? [0, 0, 0];
  const boneScale = currentPose.boneScale?.[selectedBone] ?? [1, 1, 1];

  const updateBoneSlider = (axis: 'x' | 'y' | 'z', kind: 'rot' | 'pos' | 'scale', val: number) => {
    let next = cloneBonePose(poseRef.current);
    if (kind === 'rot') {
      const r = getBoneEuler(next, selectedBone);
      const rad = degToRad(val);
      next = setBoneEuler(
        next,
        selectedBone,
        axis === 'x' ? rad : r[0],
        axis === 'y' ? rad : r[1],
        axis === 'z' ? rad : r[2]
      );
    } else if (kind === 'pos') {
      const cur = next.bonePos?.[selectedBone] ?? [0, 0, 0];
      next.bonePos = {
        ...next.bonePos,
        [selectedBone]: [
          axis === 'x' ? val : cur[0],
          axis === 'y' ? val : cur[1],
          axis === 'z' ? val : cur[2],
        ],
      };
    } else {
      const cur = next.boneScale?.[selectedBone] ?? [1, 1, 1];
      next.boneScale = {
        ...next.boneScale,
        [selectedBone]: [
          axis === 'x' ? Math.max(0.1, val) : cur[0],
          axis === 'y' ? Math.max(0.1, val) : cur[1],
          axis === 'z' ? Math.max(0.1, val) : cur[2],
        ],
      };
    }
    poseRef.current = next;
    setCurrentPose(next);
  };

  if (!open) return null;

  const toolRailBtn = (active: boolean, activeClass = 'bg-sky-500/90 border-sky-300 text-white shadow-[0_0_12px_rgba(56,189,248,0.4)]') =>
    `flex flex-col items-center justify-center gap-0.5 w-11 h-11 rounded-xl border text-[9px] font-bold transition-all cursor-pointer shrink-0 ${
      active
        ? activeClass
        : 'bg-[#1A202D] border-white/10 text-slate-300 hover:bg-[#242C3D] hover:text-white'
    }`;

  const startNewEmoteWithFormat = (format: EmoteFormatMode) => {
    pushUndo(emote);
    const blank = createBlankEmote('', format);
    setEmote(blank);
    setDurationDraft(String(blank.duration));
    setSelectedPropId(null);
    setNameError(null);
    setPlaying(false);
    playingRef.current = false;
    setShowFormatPicker(false);
    setShowHome(false);
    handleScrub(0);
    showToast(format === 'idle' ? 'New Idle Emote (stand still)' : 'New Running Emote (walk & jump)');
  };

  const openExistingEmote = (item: M2eEmote) => {
    pushUndo(emote);
    setEmote(item);
    setDurationDraft(String(item.duration));
    setSelectedPropId(null);
    setNameError(null);
    setPlaying(false);
    playingRef.current = false;
    setShowFormatPicker(false);
    setShowHome(false);
    handleScrub(0);
    showToast(`Loaded "${item.name}"`);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#090B10] text-slate-100 select-none font-sans">
      <input
        ref={fileInputRef}
        type="file"
        accept=".m2e,application/json"
        className="hidden"
        onChange={handleImportM2eFile}
      />

      {/* Home Screen: Existing Emotes Library + Create New Emote */}
      {showHome && (
        <div className="absolute inset-0 z-50 flex flex-col bg-[#090B10]/98 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#0F131C] border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/25 to-orange-600/25 border border-amber-400/40">
                <Sparkles className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-amber-200">Emote Studio</h2>
                <p className="text-[11px] text-slate-400">Pick an existing emote or create a new one</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#2B2040] border border-violet-500/40 text-violet-100 hover:bg-[#3A2B56] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import .m2e</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-950/80 border border-rose-500/50 text-rose-100 hover:bg-rose-800/80 cursor-pointer"
                title="Close Emote Creator"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-white">Your Emotes ({library.length})</h3>
                <p className="text-xs text-slate-400">Tap any emote to edit keyframes, loop, statue mode, or 0.01s timing.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormatPicker(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.35)] hover:brightness-110 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Create New Emote</span>
              </button>
            </div>

            {library.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#0F131C] p-10 text-center space-y-3">
                <Sparkles className="w-8 h-8 text-amber-300/60 mx-auto" />
                <div className="text-sm font-bold text-slate-200">No emotes yet</div>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">Create an Idle Emote (stand still to perform) or a Running Emote (walk and jump while playing).</p>
                <button
                  type="button"
                  onClick={() => setShowFormatPicker(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Create New Emote</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {library.map((item) => {
                  const isRunning = item.emoteType === 'running';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openExistingEmote(item)}
                      className="text-left p-4 rounded-2xl bg-[#131926] border border-white/10 hover:border-amber-400/70 hover:bg-[#1B2336] transition-all cursor-pointer group space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-black text-sm text-white group-hover:text-amber-200 truncate">
                          {item.name}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 border ${
                            isRunning
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                              : 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                          }`}
                        >
                          {isRunning ? <Footprints className="w-2.5 h-2.5" /> : <User className="w-2.5 h-2.5" />}
                          {isRunning ? 'Running' : 'Idle'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                        <span>{item.duration.toFixed(2)}s</span>
                        <span>·</span>
                        <span>{item.boneKeyframes.length} KF</span>
                        <span>·</span>
                        <span>{item.props.length} props</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.loop && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/40 text-sky-300 text-[9px] font-bold uppercase">
                            <Repeat className="w-2.5 h-2.5" />
                            Loop
                          </span>
                        )}
                        {item.statue && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-400/40 text-violet-300 text-[9px] font-bold uppercase">
                            <Lock className="w-2.5 h-2.5" />
                            Statue
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Format Picker Modal: Idle Emote vs Running Emote */}
      {showFormatPicker && (
        <div
          className="absolute inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setShowFormatPicker(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#111622] border border-white/15 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-white">Choose Emote Format</h3>
                <p className="text-xs text-slate-400 mt-0.5">Select how players can perform this emote in-game.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormatPicker(false)}
                className="p-1.5 rounded-lg bg-[#1B2233] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => startNewEmoteWithFormat('idle')}
                className="text-left p-4 rounded-xl bg-[#161E2E] border border-sky-400/40 hover:border-sky-300 hover:bg-sky-500/15 transition-all cursor-pointer space-y-2"
              >
                <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center text-sky-300">
                  <User className="w-5 h-5" />
                </div>
                <div className="text-sm font-black text-white">Idle Emote</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  You must stand still to perform this emote. Moving or jumping stops it.
                </p>
              </button>

              <button
                type="button"
                onClick={() => startNewEmoteWithFormat('running')}
                className="text-left p-4 rounded-xl bg-[#161E2E] border border-emerald-400/40 hover:border-emerald-300 hover:bg-emerald-500/15 transition-all cursor-pointer space-y-2"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
                  <Footprints className="w-5 h-5" />
                </div>
                <div className="text-sm font-black text-white">Running Emote</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Can be performed freely while walking, sprinting, or jumping around.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Modern Top Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 bg-[#0F131C]/95 border-b border-white/10 backdrop-blur-md">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-600/20 border border-amber-400/40 shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[10px] font-black tracking-wider uppercase text-amber-200 hidden sm:inline">
              Emote Studio
            </span>
          </div>

          <div className="relative flex items-center gap-1.5">
            <input
              type="text"
              value={emote.name}
              onChange={(e) => {
                setEmote((prev) => ({ ...prev, name: e.target.value }));
                if (nameError && e.target.value.trim()) setNameError(null);
              }}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Emote name *"
              className={`px-2 py-1 text-xs font-semibold rounded-lg bg-[#090C12] border outline-none w-32 sm:w-44 select-text transition-colors ${
                nameError
                  ? 'border-rose-500 text-rose-200 placeholder-rose-400/70'
                  : 'border-white/15 focus:border-amber-400 text-white'
              }`}
            />
            {nameError && (
              <span className="text-[10px] font-bold text-rose-400 whitespace-nowrap">{nameError}</span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="p-1.5 rounded-lg bg-[#191F2B] border border-white/10 text-slate-300 hover:bg-[#242C3D] disabled:opacity-35 cursor-pointer"
              title="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-1.5 rounded-lg bg-[#191F2B] border border-white/10 text-slate-300 hover:bg-[#242C3D] disabled:opacity-35 cursor-pointer"
              title="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* File & Wheel Action Buttons */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setLibrary(loadSavedEmotes());
              setShowHome(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#191F2B] border border-white/10 hover:bg-[#252E3F] cursor-pointer"
            title="Back to Emotes Library"
          >
            <Home className="w-3.5 h-3.5 text-amber-300" />
            <span>Library</span>
          </button>
          <button
            type="button"
            onClick={() => setShowFormatPicker(true)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#191F2B] border border-white/10 hover:bg-[#252E3F] cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={handleSaveLibrary}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#1E293B] border border-slate-600/60 hover:bg-[#2A3A54] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-sky-300" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#2B2040] border border-violet-500/40 text-violet-100 hover:bg-[#3A2B56] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>
          <button
            type="button"
            onClick={handleExportM2e}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#12384A] border border-cyan-400/40 text-cyan-100 hover:bg-[#194B63] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={handleApplyToWheel}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 hover:brightness-110 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>Apply</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-950/80 border border-rose-500/50 text-rose-100 hover:bg-rose-800/80 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main 3-Pane Compact Studio Body */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row">
        {/* Compact Left Vertical Tool Rail */}
        <aside className="flex md:flex-col items-center gap-1.5 p-1.5 bg-[#0D1119] border-b md:border-b-0 md:border-r border-white/10 overflow-x-auto md:overflow-y-auto shrink-0">
          <button
            type="button"
            onClick={() => setGizmoMode('translate')}
            className={toolRailBtn(gizmoMode === 'translate')}
            title="Move Tool"
          >
            <Move className="w-4 h-4" />
            <span>Move</span>
          </button>
          <button
            type="button"
            onClick={() => setGizmoMode('rotate')}
            className={toolRailBtn(gizmoMode === 'rotate')}
            title="Rotate Tool"
          >
            <RotateCw className="w-4 h-4" />
            <span>Rotate</span>
          </button>
          <button
            type="button"
            onClick={() => setGizmoMode('scale')}
            className={toolRailBtn(gizmoMode === 'scale')}
            title="Scale Tool"
          >
            <Maximize2 className="w-4 h-4" />
            <span>Scale</span>
          </button>

          <div className="hidden md:block w-8 h-px bg-white/10 my-0.5" />

          <button
            type="button"
            onClick={toggleFreeCam}
            className={toolRailBtn(
              freeCam,
              'bg-emerald-500/90 border-emerald-300 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.45)]'
            )}
            title="Toggle 3D Free Cam Fly Mode"
          >
            <Camera className="w-4 h-4" />
            <span>FreeCam</span>
          </button>
          <button
            type="button"
            onClick={() => setCamDragTool((t) => (t === 'orbit' ? 'pan' : 'orbit'))}
            className={toolRailBtn(
              camDragTool === 'pan',
              'bg-amber-500/90 border-amber-300 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
            )}
            title="Toggle Drag Between Look/Orbit and Pan"
          >
            {camDragTool === 'pan' ? <Hand className="w-4 h-4" /> : <Orbit className="w-4 h-4" />}
            <span>{camDragTool === 'pan' ? 'Pan' : freeCam ? 'Look' : 'Orbit'}</span>
          </button>
          <button
            type="button"
            onClick={resetCamera}
            className={toolRailBtn(false)}
            title="Reset Camera View"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>

          <div className="flex md:flex-col items-center gap-0.5 md:mt-auto md:pt-1.5 md:border-t md:border-white/10 md:w-full shrink-0">
            <span className="text-[8px] uppercase tracking-wider text-slate-400 font-bold">Gizmo</span>
            <div className="flex md:flex-col gap-0.5 md:w-full">
              {([
                { label: 'M', size: 1.0 },
                { label: 'L', size: 1.35 },
                { label: 'XL', size: 1.7 },
                { label: '2X', size: 2.0 },
              ]).map((g) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => setGizmoSize(g.size)}
                  className={`px-1.5 py-0.5 rounded-md text-[9px] font-black border cursor-pointer ${
                    Math.abs(gizmoSize - g.size) < 0.05
                      ? 'bg-amber-400/90 border-amber-200 text-slate-950'
                      : 'bg-[#1A202D] border-white/10 text-slate-300 hover:bg-[#242C3D]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Center 3D Viewport */}
        <div ref={viewportWrapRef} className="relative flex-1 min-h-[220px] bg-[#0F131B] overflow-hidden">
          <div
            ref={mountRef}
            onPointerDown={handleViewportPointerDown}
            onWheel={handleViewportWheel}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full h-full touch-none"
          />

          {/* Compact top-left status pill */}
          <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap items-center gap-1.5">
            <div className="px-2 py-1 rounded-lg bg-[#0B0E16]/80 border border-white/10 backdrop-blur-md text-[10px] font-semibold text-slate-200">
              Active:{' '}
              <span className="text-amber-300 font-black">
                {selectedProp ? selectedProp.name : BBS_BONE_LIST.find((b) => b.id === selectedBone)?.label}
              </span>
            </div>
            {freeCam && (
              <div className="px-2 py-1 rounded-lg bg-emerald-950/85 border border-emerald-400/45 text-[10px] font-bold text-emerald-200 flex items-center gap-1.5">
                <span>FREE</span>
                <span ref={freeCamCoordsRef} className="font-mono text-emerald-300 tabular-nums">
                  1.8, 1.8, 3.2
                </span>
              </div>
            )}
          </div>

          {/* Draggable On-Screen Free Cam Directional Pad */}
          {freeCam && (
            <div
              ref={padElRef}
              style={padPos ? { left: padPos.x, top: padPos.y } : { right: 10, bottom: 10 }}
              className="absolute z-30 flex flex-col gap-1.5 p-1.5 rounded-xl bg-[#0B0E16]/88 border border-emerald-400/40 backdrop-blur-md shadow-2xl"
            >
              <div
                onPointerDown={onPadGripDown}
                onPointerMove={onPadGripMove}
                onPointerUp={onPadGripUp}
                onPointerCancel={onPadGripUp}
                className="flex items-center justify-between gap-2 px-1.5 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 cursor-grab active:cursor-grabbing touch-none"
                title="Drag to move Free Cam pad"
              >
                <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-300">
                  <GripHorizontal className="w-3.5 h-3.5" />
                  <span>Move Pad</span>
                </div>
                {padPos && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setPadPos(null)}
                    className="text-[9px] text-slate-300 hover:text-white cursor-pointer"
                    title="Snap pad back to corner"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="flex items-end gap-1.5">
                <div className="grid grid-cols-3 gap-1">
                  <div />
                  <button
                    type="button"
                    {...bindPad(1, 0, 0)}
                    className="w-9 h-9 rounded-lg bg-[#1C2636] hover:bg-emerald-500/80 active:bg-emerald-400 border border-white/15 flex items-center justify-center text-white cursor-pointer touch-none"
                    title="Move Forward (W)"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <div />
                  <button
                    type="button"
                    {...bindPad(0, -1, 0)}
                    className="w-9 h-9 rounded-lg bg-[#1C2636] hover:bg-emerald-500/80 active:bg-emerald-400 border border-white/15 flex items-center justify-center text-white cursor-pointer touch-none"
                    title="Move Left (A)"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    {...bindPad(-1, 0, 0)}
                    className="w-9 h-9 rounded-lg bg-[#1C2636] hover:bg-emerald-500/80 active:bg-emerald-400 border border-white/15 flex items-center justify-center text-white cursor-pointer touch-none"
                    title="Move Back (S)"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    {...bindPad(0, 1, 0)}
                    className="w-9 h-9 rounded-lg bg-[#1C2636] hover:bg-emerald-500/80 active:bg-emerald-400 border border-white/15 flex items-center justify-center text-white cursor-pointer touch-none"
                    title="Move Right (D)"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    {...bindPad(0, 0, 1)}
                    className="px-2 h-9 rounded-lg bg-[#1E332B] hover:bg-emerald-500/80 active:bg-emerald-400 border border-emerald-400/40 text-[10px] font-black text-emerald-200 cursor-pointer touch-none"
                    title="Fly Up (E / Space)"
                  >
                    UP
                  </button>
                  <button
                    type="button"
                    {...bindPad(0, 0, -1)}
                    className="px-2 h-9 rounded-lg bg-[#1E332B] hover:bg-emerald-500/80 active:bg-emerald-400 border border-emerald-400/40 text-[10px] font-black text-emerald-200 cursor-pointer touch-none"
                    title="Fly Down (Q)"
                  >
                    DN
                  </button>
                </div>
              </div>
            </div>
          )}

          {toast && (
            <div className="pointer-events-none absolute top-2 right-2 px-2.5 py-1.5 rounded-lg bg-emerald-950/95 border border-emerald-400/70 text-[11px] font-bold text-emerald-200 shadow-xl">
              {toast}
            </div>
          )}
        </div>

        {/* Compact Right Modern Studio Inspector */}
        <aside className="w-full md:w-64 bg-[#0D1119] border-t md:border-t-0 md:border-l border-white/10 flex flex-col min-h-0 max-h-[210px] md:max-h-none">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1.5 border-b border-white/10 bg-[#0A0D14]">
            {([
              { id: 'bones', label: 'Bones', Icon: User },
              { id: 'props', label: 'Props', Icon: Box },
              { id: 'library', label: 'Library', Icon: FolderOpen },
            ] as const).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSideTab(id)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                  sideTab === id
                    ? 'bg-[#1D273A] border-amber-400/70 text-amber-200'
                    : 'bg-[#131823] border-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2 text-[11px]">
            {sideTab === 'bones' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {BBS_BONE_LIST.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedPropId(null);
                        setSelectedBone(b.id);
                      }}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        !selectedPropId && selectedBone === b.id
                          ? 'bg-gradient-to-br from-amber-500/90 to-orange-500/90 border-amber-200 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                          : 'bg-[#161C28] border-white/10 text-slate-200 hover:bg-[#20293A]'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                {/* Live Transform Sliders for Selected Bone */}
                <div className="p-3 rounded-2xl bg-[#131823] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                      Rotation (°)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = setBoneEuler(currentPose, selectedBone, 0, 0, 0);
                        poseRef.current = next;
                        setCurrentPose(next);
                      }}
                      className="text-[10px] font-bold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  {(['x', 'y', 'z'] as const).map((axis, idx) => (
                    <div key={axis} className="flex items-center gap-2">
                      <span
                        className={`w-5 text-[11px] font-black uppercase ${
                          axis === 'x' ? 'text-rose-400' : axis === 'y' ? 'text-emerald-400' : 'text-sky-400'
                        }`}
                      >
                        {axis}
                      </span>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={radToDeg(boneRot[idx])}
                        onChange={(e) => updateBoneSlider(axis, 'rot', parseFloat(e.target.value))}
                        className="flex-1 accent-amber-400"
                      />
                      <span className="w-10 text-right font-mono text-[11px] text-slate-200 tabular-nums">
                        {radToDeg(boneRot[idx])}°
                      </span>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-2xl bg-[#131823] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                      Position &amp; Scale
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = cloneBonePose(currentPose);
                        if (next.bonePos) delete next.bonePos[selectedBone];
                        if (next.boneScale) delete next.boneScale[selectedBone];
                        poseRef.current = next;
                        setCurrentPose(next);
                      }}
                      className="text-[10px] font-bold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  {(['x', 'y', 'z'] as const).map((axis, idx) => (
                    <div key={`p-${axis}`} className="flex items-center gap-2">
                      <span className="w-8 text-[10px] font-bold uppercase text-slate-400">
                        P{axis}
                      </span>
                      <input
                        type="range"
                        min={-1.5}
                        max={1.5}
                        step={0.02}
                        value={bonePos[idx]}
                        onChange={(e) => updateBoneSlider(axis, 'pos', parseFloat(e.target.value))}
                        className="flex-1 accent-emerald-400"
                      />
                      <span className="w-10 text-right font-mono text-[10px] text-slate-300 tabular-nums">
                        {bonePos[idx].toFixed(2)}
                      </span>
                    </div>
                  ))}
                  {(['x', 'y', 'z'] as const).map((axis, idx) => (
                    <div key={`s-${axis}`} className="flex items-center gap-2">
                      <span className="w-8 text-[10px] font-bold uppercase text-slate-400">
                        S{axis}
                      </span>
                      <input
                        type="range"
                        min={0.2}
                        max={3.0}
                        step={0.05}
                        value={boneScale[idx]}
                        onChange={(e) => updateBoneSlider(axis, 'scale', parseFloat(e.target.value))}
                        className="flex-1 accent-sky-400"
                      />
                      <span className="w-10 text-right font-mono text-[10px] text-slate-300 tabular-nums">
                        {boneScale[idx].toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCopiedPose(cloneBonePose(poseRef.current));
                      showToast('Copied pose');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#18202F] border border-white/10 font-bold hover:bg-[#222D42] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Pose
                  </button>
                  <button
                    type="button"
                    disabled={!copiedPose}
                    onClick={() => {
                      if (!copiedPose) return;
                      const cloned = cloneBonePose(copiedPose);
                      poseRef.current = cloned;
                      setCurrentPose(cloned);
                      showToast('Pasted pose');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#18202F] border border-white/10 font-bold hover:bg-[#222D42] disabled:opacity-40 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    Paste Pose
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const reset = cloneBonePose(DEFAULT_BONE_POSE);
                    poseRef.current = reset;
                    setCurrentPose(reset);
                    showToast('Reset pose to rest');
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-800/80 border border-white/10 font-bold hover:bg-slate-700 cursor-pointer"
                >
                  Reset Full Body Pose
                </button>
              </>
            )}

            {sideTab === 'props' && (
              <>
                {emote.props.length > 0 && (
                  <div className="space-y-1.5 pb-2 border-b border-white/10">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                      Active Props ({emote.props.length})
                    </div>
                    {emote.props.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPropId(p.id)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border cursor-pointer ${
                          selectedPropId === p.id
                            ? 'bg-sky-500/20 border-sky-400 text-white'
                            : 'bg-[#161C28] border-white/10 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-black/50 shrink-0"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="truncate font-bold">{p.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            deletePropById(p.id);
                          }}
                          title={`Delete ${p.name}`}
                          className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md bg-rose-600/85 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedProp && (
                  <div className="p-2.5 rounded-xl bg-[#131823] border border-sky-400/35 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-sky-300 truncate">{selectedProp.name}</span>
                      <button
                        type="button"
                        onClick={() => deletePropById(selectedProp.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete Prop</span>
                      </button>
                    </div>
                    <div className="text-[10px] font-semibold text-slate-400">Attach Prop to Bone</div>
                    <select
                      value={selectedProp.parentBone}
                      onChange={(e) => {
                        const bone = e.target.value as M2eAttachBone;
                        setEmote((prev) => ({
                          ...prev,
                          props: prev.props.map((p) => (p.id === selectedProp.id ? { ...p, parentBone: bone } : p)),
                        }));
                      }}
                      className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg bg-[#090C12] border border-white/15 select-text"
                    >
                      {ATTACH_BONES.map((b) => (
                        <option key={b.id} value={b.id}>{b.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
                  <input
                    type="text"
                    value={propSearch}
                    onChange={(e) => setPropSearch(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder="Search blocks & items..."
                    className="w-full pl-8 pr-2 py-1.5 text-[11px] rounded-lg bg-[#090C12] border border-white/15 focus:border-sky-400 select-text outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-1">
                  {(['blocks', 'items'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPropSourceTab(st)}
                      className={`py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        propSourceTab === st
                          ? 'bg-sky-500/85 border-sky-300 text-white'
                          : 'bg-[#161C28] border-white/10 text-slate-300'
                      }`}
                    >
                      {st === 'blocks' ? 'Blocks' : 'Items'}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1 max-h-56 overflow-y-auto pr-0.5">
                  {propSourceTab === 'blocks' &&
                    filteredBlocks.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          addProp(
                            b.label,
                            'block',
                            BLOCK_DEFS[b.id]?.particleColor ?? '#9CA3AF',
                            { blockId: b.id }
                          )
                        }
                        className="flex items-center gap-1.5 px-1.5 py-1.5 rounded-lg text-left text-[10px] font-semibold bg-[#161C28] border border-white/10 hover:bg-[#232D42] truncate cursor-pointer"
                      >
                        {BLOCK_DEFS[b.id]?.dropItem ? (
                          <img
                            src={getItemIconDataUrl(BLOCK_DEFS[b.id]!.dropItem!)}
                            alt={b.label}
                            className="w-4 h-4 pixelated shrink-0"
                          />
                        ) : (
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-black/40 shrink-0"
                            style={{ backgroundColor: BLOCK_DEFS[b.id]?.particleColor ?? '#9CA3AF' }}
                          />
                        )}
                        <span className="truncate">{b.label}</span>
                      </button>
                    ))}
                  {propSourceTab === 'items' &&
                    filteredItems.map((it) => (
                      <button
                        key={it.id!}
                        type="button"
                        onClick={() =>
                          addProp(
                            it.label,
                            'item',
                            ITEM_DEFS[it.id!]?.accentColor ?? '#D1D5DB',
                            { itemId: it.id! }
                          )
                        }
                        className="flex items-center gap-1.5 px-1.5 py-1.5 rounded-lg text-left text-[10px] font-semibold bg-[#161C28] border border-white/10 hover:bg-[#232D42] truncate cursor-pointer"
                      >
                        <img
                          src={getItemIconDataUrl(it.id!)}
                          alt={it.label}
                          className="w-4 h-4 pixelated shrink-0"
                        />
                        <span className="truncate">{it.label}</span>
                      </button>
                    ))}
                </div>
              </>
            )}

            {sideTab === 'library' && (
              <div className="space-y-2">
                {library.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openExistingEmote(item)}
                    className="w-full text-left p-3 rounded-2xl bg-[#161C28] border border-white/10 hover:border-amber-400/60 hover:bg-[#20293B] cursor-pointer transition-colors"
                  >
                    <div className="font-black text-sm text-white truncate">{item.name}</div>
                    <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
                      <span>{item.duration.toFixed(2)}s</span>
                      <span>·</span>
                      <span>{item.boneKeyframes.length} KF</span>
                      <span>·</span>
                      <span>{item.props.length} props</span>
                      <span className={item.emoteType === 'running' ? 'text-emerald-300 font-bold' : 'text-sky-300 font-bold'}>
                        {item.emoteType === 'running' ? 'RUN' : 'IDLE'}
                      </span>
                      {item.loop && <span className="text-sky-400 font-bold">LOOP</span>}
                      {item.statue && <span className="text-violet-300 font-bold">STATUE</span>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Compact Bottom Multi-Track Timeline with Visible Keyframe Delete Buttons */}
      <footer className="bg-[#0B0E16] border-t border-white/10 px-2.5 py-2 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {/* Compact Transport & Keyframe Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !playingRef.current;
                if (next && playheadRef.current >= emoteRef.current.duration - 0.01) {
                  handleScrub(0);
                }
                playingRef.current = next;
                setPlaying(next);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleScrub(0)}
              className="p-1.5 rounded-lg bg-[#1A202D] border border-white/10 hover:bg-[#262F42] cursor-pointer"
              title="Stop & Reset to 0s"
            >
              <Square className="w-3.5 h-3.5 fill-current text-slate-200" />
            </button>
            <button
              type="button"
              onClick={addKeyframeAtPlayhead}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>+ Keyframe</span>
            </button>
            <button
              type="button"
              onClick={deleteKeyframeNearPlayhead}
              disabled={selectedProp ? selectedProp.keyframes.length === 0 : emote.boneKeyframes.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-rose-600 hover:bg-rose-500 disabled:bg-rose-950/60 disabled:text-rose-300/40 text-white border border-rose-400/60 cursor-pointer"
              title="Delete keyframe at playhead"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete KF</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setEmote((prev) => ({
                  ...prev,
                  emoteType: prev.emoteType === 'running' ? 'idle' : 'running',
                }))
              }
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                emote.emoteType === 'running'
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                  : 'bg-sky-500/20 border-sky-400/60 text-sky-200'
              }`}
              title={
                emote.emoteType === 'running'
                  ? 'Running Emote: playable while walking or jumping (click to switch to Idle)'
                  : 'Idle Emote: must stand still to perform (click to switch to Running)'
              }
            >
              {emote.emoteType === 'running' ? <Footprints className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
              <span>{emote.emoteType === 'running' ? 'Running' : 'Idle'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setEmote((prev) => ({
                  ...prev,
                  loop: !prev.loop,
                  statue: !prev.loop ? false : prev.statue,
                }))
              }
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                emote.loop
                  ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                  : 'bg-[#1A202D] border-white/10 text-slate-400 hover:text-white'
              }`}
              title="Loop animation continuously in-game"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>Loop</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setEmote((prev) => ({
                  ...prev,
                  statue: !prev.statue,
                  loop: !prev.statue ? false : prev.loop,
                }))
              }
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                emote.statue
                  ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                  : 'bg-[#1A202D] border-white/10 text-slate-400 hover:text-white'
              }`}
              title="Statue mode: freeze character on the last keyframe pose when the emote ends"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Statue</span>
            </button>

            <div className="flex items-center rounded-lg overflow-hidden border border-white/10 bg-[#141923]">
              {([0.5, 1, 2] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setPlaybackSpeed(sp)}
                  className={`px-2 py-1 text-[10px] font-bold cursor-pointer ${
                    playbackSpeed === sp ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>

          {/* Unlimited Duration Setter + Fine 0.01s Nudge + Timeline Zoom Slider */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <div className="flex items-center gap-0.5 bg-[#141A26] border border-white/10 rounded-lg px-1 py-0.5">
              <button
                type="button"
                onClick={() => handleScrub(Math.round(Math.max(0, playheadRef.current - 0.1) * 100) / 100)}
                className="px-1 py-0.5 rounded text-[10px] font-mono font-bold text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                title="Step back 0.1s"
              >
                -0.1
              </button>
              <button
                type="button"
                onClick={() => handleScrub(Math.round(Math.max(0, playheadRef.current - 0.01) * 100) / 100)}
                className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-sky-300 hover:bg-white/10 hover:text-white cursor-pointer"
                title="Step back 0.01s"
              >
                -0.01
              </button>
              <span ref={timecodeRef} className="font-mono font-black text-amber-300 text-xs tabular-nums min-w-[46px] text-center">
                {formatSec(playhead)}
              </span>
              <button
                type="button"
                onClick={() => handleScrub(Math.round(Math.min(emote.duration, playheadRef.current + 0.01) * 100) / 100)}
                className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-sky-300 hover:bg-white/10 hover:text-white cursor-pointer"
                title="Step forward 0.01s"
              >
                +0.01
              </button>
              <button
                type="button"
                onClick={() => handleScrub(Math.round(Math.min(emote.duration, playheadRef.current + 0.1) * 100) / 100)}
                className="px-1 py-0.5 rounded text-[10px] font-mono font-bold text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                title="Step forward 0.1s"
              >
                +0.1
              </button>
            </div>
            <span className="text-slate-500">/</span>
            <input
              type="number"
              min={0.05}
              step={0.01}
              value={durationDraft}
              onChange={(e) => handleApplyDuration(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              className="w-16 px-1.5 py-1 rounded-lg bg-[#090C12] border border-white/15 font-mono text-right text-[11px] text-white focus:border-amber-400 outline-none select-text"
              title="Timeline duration in seconds (min 0.05s, no max limit)"
            />
            <span className="text-slate-400 font-bold">s</span>
            <div className="hidden xl:flex items-center gap-1">
              {[0.5, 1, 2, 5, 15, 60].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleApplyDuration(String(sec))}
                  className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#1A202D] border border-white/10 hover:bg-[#273145] cursor-pointer"
                >
                  {sec}s
                </button>
              ))}
            </div>

            {/* Pinch / Slider Zoom Controls (up to 40x for 0.01s precision) */}
            <div className="flex items-center gap-1 bg-[#141A26] border border-white/10 rounded-lg px-1.5 py-0.5">
              <button
                type="button"
                onClick={() => adjustTimelineZoom(timelineZoom - (timelineZoom > 10 ? 2 : 0.5))}
                className="p-0.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                title="Zoom out timeline"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={1}
                max={40}
                step={0.1}
                value={timelineZoom}
                onChange={(e) => adjustTimelineZoom(parseFloat(e.target.value))}
                className="w-16 sm:w-20 h-1.5 accent-sky-400 cursor-pointer"
                title="Zoom timeline up to 40x for 0.01s keyframes (or pinch with two fingers)"
              />
              <button
                type="button"
                onClick={() => adjustTimelineZoom(timelineZoom + (timelineZoom >= 10 ? 2 : 0.5))}
                className="p-0.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                title="Zoom in timeline"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => adjustTimelineZoom(1, 0)}
                className="text-[10px] font-mono font-bold text-sky-300 hover:text-white min-w-[32px] text-right cursor-pointer"
                title="Reset timeline zoom to 1x"
              >
                {timelineZoom.toFixed(1)}×
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Zoomed Multi-Track Keyframe Lanes (Pinch with 2 fingers or Ctrl+Scroll) */}
        <div
          ref={timelineScrollRef}
          onTouchStart={handleTimelineTouchStart}
          onTouchMove={handleTimelineTouchMove}
          onTouchEnd={handleTimelineTouchEnd}
          onTouchCancel={handleTimelineTouchEnd}
          onWheel={handleTimelineWheel}
          className="relative rounded-lg bg-[#111621] border border-white/10 px-2.5 py-1.5 overflow-x-auto touch-pan-x"
        >
          <div
            style={{ width: `${timelineZoom * 100}%`, minWidth: '100%' }}
            className="space-y-1 relative"
          >
            {/* Adaptive 0.01s–1.0s Sub-Second Time Ruler */}
            <div className="relative h-4 select-none">
              {timelineTicks.map((tk) => {
                const pct = Math.max(0, Math.min(100, (tk.t / Math.max(0.05, emote.duration)) * 100));
                const decimals =
                  tk.t % 1 === 0 ? 0 : Math.abs(tk.t * 10 - Math.round(tk.t * 10)) < 0.001 ? 1 : 2;
                return (
                  <button
                    key={tk.t}
                    type="button"
                    onClick={() => handleScrub(tk.t)}
                    style={{ left: `${pct}%` }}
                    className={`absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center cursor-pointer group ${
                      tk.major ? 'z-10' : 'z-0'
                    }`}
                    title={`Jump to ${tk.t.toFixed(2)}s`}
                  >
                    <span
                      className={`font-mono text-[8px] leading-none group-hover:text-amber-300 ${
                        tk.major ? 'text-slate-300 font-bold' : 'text-slate-500'
                      }`}
                    >
                      {tk.t.toFixed(decimals)}s
                    </span>
                    <span
                      className={`w-px mt-0.5 ${
                        tk.major ? 'h-1.5 bg-slate-400/80' : 'h-1 bg-slate-600/70'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <input
                ref={scrubberInputRef}
                type="range"
                min={0}
                max={Math.max(0.05, emote.duration)}
                step={0.01}
                defaultValue={playhead}
                onChange={(e) => handleScrub(parseFloat(e.target.value))}
                className="w-full h-1.5 accent-amber-400 cursor-pointer relative z-20"
              />
              <div
                ref={playheadNeedleRef}
                style={{ left: `${Math.max(0, Math.min(100, (playhead / Math.max(0.05, emote.duration)) * 100))}%` }}
                className="pointer-events-none absolute top-[-16px] bottom-[-26px] w-0.5 bg-amber-400/90 z-10 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
              />
            </div>

            <div className="relative h-5 flex items-center rounded-md bg-[#0B0F17] border border-white/5 px-2">
              <span className="pointer-events-none text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 z-10 sticky left-1">
                <Layers className="w-3 h-3 text-amber-400" />
                Body ({emote.boneKeyframes.length})
              </span>
              {emote.boneKeyframes.map((kf) => {
                const pct = Math.max(0, Math.min(100, (kf.time / Math.max(0.05, emote.duration)) * 100));
                return (
                  <button
                    key={kf.id}
                    type="button"
                    onClick={() => {
                      setSelectedPropId(null);
                      handleScrub(kf.time);
                    }}
                    style={{ left: `${pct}%` }}
                    title={`Pose @ ${kf.time.toFixed(2)}s`}
                    className="absolute -translate-x-1/2 w-3 h-3 rotate-45 bg-amber-400 border border-[#0B0F17] hover:scale-125 transition-transform cursor-pointer z-20"
                  />
                );
              })}
            </div>

            {selectedProp && (
              <div className="relative h-5 flex items-center justify-between rounded-md bg-[#0B0F17] border border-sky-500/20 px-2">
                <span className="pointer-events-none text-[9px] font-bold text-sky-300 uppercase tracking-wider truncate z-10 sticky left-1">
                  {selectedProp.name} ({selectedProp.keyframes.length})
                </span>
                <button
                  type="button"
                  onClick={() => deletePropById(selectedProp.id)}
                  className="relative z-30 sticky right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-600/85 hover:bg-rose-500 text-white text-[9px] font-bold cursor-pointer"
                  title={`Delete prop ${selectedProp.name}`}
                >
                  <Trash2 className="w-2.5 h-2.5" />
                  <span>Delete Prop</span>
                </button>
                {selectedProp.keyframes.map((kf) => {
                  const pct = Math.max(0, Math.min(100, (kf.time / Math.max(0.05, emote.duration)) * 100));
                  return (
                    <button
                      key={kf.id}
                      type="button"
                      onClick={() => handleScrub(kf.time)}
                      style={{ left: `${pct}%` }}
                      title={`${selectedProp.name} @ ${kf.time.toFixed(2)}s`}
                      className="absolute -translate-x-1/2 w-3 h-3 rotate-45 bg-sky-400 border border-[#0B0F17] hover:scale-125 transition-transform cursor-pointer z-20"
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Direct Per-Keyframe Chips with One-Click Delete Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 min-h-[22px]">
          <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 shrink-0 mr-1">
            {selectedProp ? `${selectedProp.name} KFs:` : 'Keyframes:'}
          </span>
          {(selectedProp ? selectedProp.keyframes : emote.boneKeyframes).length === 0 ? (
            <span className="text-[10px] text-slate-500 italic">
              No keyframes yet — pose and click + Keyframe
            </span>
          ) : (
            (selectedProp ? selectedProp.keyframes : emote.boneKeyframes).map((kf) => {
              const active = Math.abs(kf.time - playhead) <= 0.008;
              return (
                <div
                  key={kf.id}
                  className={`inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md border text-[10px] font-mono shrink-0 ${
                    active
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-[#141A26] border-white/10 text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleScrub(kf.time)}
                    className="cursor-pointer hover:text-white"
                    title="Jump to keyframe"
                  >
                    {kf.time.toFixed(2)}s
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteKeyframeById(kf.id, Boolean(selectedProp))}
                    className="p-0.5 rounded bg-rose-600/80 hover:bg-rose-500 text-white cursor-pointer"
                    title={`Delete keyframe at ${kf.time.toFixed(2)}s`}
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </footer>
    </div>
  );
};
