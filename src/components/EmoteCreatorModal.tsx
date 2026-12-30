import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import {
  BBS_BONE_LIST,
  BBS_HELD_ITEMS,
  BBS_PROP_BLOCK_PRESETS,
  BbsBoneId,
  BbsBonePose,
  BbsGizmoMode,
  DEFAULT_BONE_POSE,
} from '../game/bbsTypes';
import { CatalogEntry, getFullCatalog } from '../game/catalog';
import {
  cloneBonePose,
  createBlankEmote,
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

export const EmoteCreatorModal: React.FC<EmoteCreatorModalProps> = ({
  open,
  onClose,
  onRequestAssignToWheel,
  customSkinDataUrl,
}) => {
  const [library, setLibrary] = useState<M2eEmote[]>(() => loadSavedEmotes());
  const [emote, setEmote] = useState<M2eEmote>(() => createBlankEmote('New Emote'));
  const [nameError, setNameError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [gizmoMode, setGizmoMode] = useState<BbsGizmoMode>('rotate');
  const [selectedBone, setSelectedBone] = useState<BbsBoneId>('rightArm');
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [sideTab, setSideTab] = useState<'bones' | 'props' | 'library'>('bones');
  const [propSourceTab, setPropSourceTab] = useState<'blocks' | 'items' | 'catalog'>('blocks');
  const [propSearch, setPropSearch] = useState('');
  const [freeCam, setFreeCam] = useState(false);
  const [currentPose, setCurrentPose] = useState<BbsBonePose>(() => cloneBonePose(DEFAULT_BONE_POSE));
  const [durationDraft, setDurationDraft] = useState('2.5');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rigRef = useRef<SteveCharacterRig | null>(null);
  const propMeshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const transformCtrlRef = useRef<TransformControls | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const camYawRef = useRef(0.55);
  const camPitchRef = useRef(0.28);
  const camDistRef = useRef(3.8);
  const camTargetRef = useRef(new THREE.Vector3(0, 0.95, 0));
  const dragStateRef = useRef<{ active: boolean; button: number; lx: number; ly: number }>({
    active: false,
    button: 0,
    lx: 0,
    ly: 0,
  });
  const keysRef = useRef<Set<string>>(new Set());
  const emoteRef = useRef(emote);
  const playheadRef = useRef(playhead);
  const playingRef = useRef(playing);
  const freeCamRef = useRef(freeCam);
  const gizmoModeRef = useRef(gizmoMode);
  const selectedBoneRef = useRef(selectedBone);
  const selectedPropIdRef = useRef(selectedPropId);
  const poseRef = useRef(currentPose);
  const isGizmoDraggingRef = useRef(false);

  useEffect(() => { emoteRef.current = emote; }, [emote]);
  useEffect(() => { playheadRef.current = playhead; }, [playhead]);
  useEffect(() => { playingRef.current = playing; }, [playing]);
  useEffect(() => { freeCamRef.current = freeCam; }, [freeCam]);
  useEffect(() => { gizmoModeRef.current = gizmoMode; }, [gizmoMode]);
  useEffect(() => { selectedBoneRef.current = selectedBone; }, [selectedBone]);
  useEffect(() => { selectedPropIdRef.current = selectedPropId; }, [selectedPropId]);
  useEffect(() => { poseRef.current = currentPose; }, [currentPose]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  const catalogSample = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    const all = getFullCatalog();
    if (!q) return all.slice(0, 60);
    return all.filter((c) => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)).slice(0, 60);
  }, [propSearch]);

  const filteredBlocks = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    if (!q) return BBS_PROP_BLOCK_PRESETS;
    return BBS_PROP_BLOCK_PRESETS.filter((b) => b.label.toLowerCase().includes(q));
  }, [propSearch]);

  const filteredItems = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    return BBS_HELD_ITEMS.filter((it) => it.id !== null && (!q || it.label.toLowerCase().includes(q)));
  }, [propSearch]);

  // Sync skin whenever opened or changed
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    if (customSkinDataUrl) rig.setSkin('custom', customSkinDataUrl, true);
    else rig.setSkin('steve', '', true);
  }, [customSkinDataUrl, open]);

  // Rebuild prop meshes whenever emote.props list changes
  const syncPropMeshes = useCallback(() => {
    const rig = rigRef.current;
    const map = propMeshMapRef.current;
    if (!rig) return;

    const aliveIds = new Set(emoteRef.current.props.map((p) => p.id));
    for (const [id, mesh] of map.entries()) {
      if (!aliveIds.has(id)) {
        mesh.parent?.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        map.delete(id);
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
          geo = new THREE.BoxGeometry(0.32, 0.32, 0.08);
        } else {
          geo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
        }
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(p.color || '#F2B138'),
          roughness: 0.65,
          metalness: 0.1,
        });
        mesh = new THREE.Mesh(geo, mat);
        mesh.userData.m2ePropId = p.id;
        map.set(p.id, mesh);
      } else {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.color.set(p.color || '#F2B138');
      }

      if (mesh.parent !== targetParent) {
        targetParent.add(mesh);
      }
      const tr = sampleEmotePropAt(p, playheadRef.current);
      mesh.position.set(tr.px, tr.py, tr.pz);
      mesh.rotation.set(tr.rx, tr.ry, tr.rz);
      mesh.scale.set(Math.max(0.05, tr.sx), Math.max(0.05, tr.sy), Math.max(0.05, tr.sz));
    }
  }, []);

  // Sync TransformControls target whenever selection or mode changes
  const updateGizmoAttachment = useCallback(() => {
    const tc = transformCtrlRef.current;
    const rig = rigRef.current;
    if (!tc || !rig) return;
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
  }, [open, emote.props, selectedBone, selectedPropId, gizmoMode, syncPropMeshes, updateGizmoAttachment]);

  // Write gizmo manipulation back into currentPose or selected prop track
  const readActiveBoneFromRig = useCallback(() => {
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
      setEmote((prev) => ({
        ...prev,
        props: prev.props.map((p) => (p.id === pid ? { ...p, px, py, pz, rx, ry, rz, sx, sy, sz } : p)),
      }));
      return;
    }

    const bone = selectedBoneRef.current;
    const pivot = rig.getBonePivot(bone, gizmoModeRef.current);
    const next = cloneBonePose(poseRef.current);

    if (gizmoModeRef.current === 'rotate') {
      const r = pivot.rotation;
      if (bone === 'head') { next.headPitch = r.x; next.headYaw = r.y; next.headRoll = r.z; }
      else if (bone === 'torso') { next.torsoPitch = r.x; next.torsoYaw = r.y; next.torsoRoll = r.z; }
      else if (bone === 'rightArm') { next.rArmX = r.x; next.rArmY = r.y; next.rArmZ = r.z; }
      else if (bone === 'leftArm') { next.lArmX = r.x; next.lArmY = r.y; next.lArmZ = r.z; }
      else if (bone === 'rightLeg') { next.rLegX = r.x; next.rLegZ = r.z; }
      else if (bone === 'leftLeg') { next.lLegX = r.x; next.lLegZ = r.z; }
    } else if (gizmoModeRef.current === 'translate') {
      next.bonePos = next.bonePos || {};
      const restMap: Record<BbsBoneId, [number, number, number]> = {
        head: [0, 12 * PX, 0],
        torso: [0, 12 * PX, 0],
        rightArm: [6 * PX, 10 * PX, 0],
        leftArm: [-6 * PX, 10 * PX, 0],
        rightLeg: [2 * PX, 0, 0],
        leftLeg: [-2 * PX, 0, 0],
      };
      const [rx, ry, rz] = restMap[bone];
      next.bonePos[bone] = [pivot.position.x - rx, pivot.position.y - ry, pivot.position.z - rz];
    } else if (gizmoModeRef.current === 'scale') {
      next.boneScale = next.boneScale || {};
      next.boneScale[bone] = [
        Math.max(0.05, pivot.scale.x),
        Math.max(0.05, pivot.scale.y),
        Math.max(0.05, pivot.scale.z),
      ];
    }
    poseRef.current = next;
    setCurrentPose(next);
  }, []);

  // Initialize Three.js viewport
  useEffect(() => {
    if (!open || !mountRef.current) return;
    const container = mountRef.current;
    const width = Math.max(200, container.clientWidth);
    const height = Math.max(200, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x1f2228);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.05, 100);
    cameraRef.current = camera;

    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x3b3f4a, 1.35);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.25);
    sun.position.set(4, 7, 5);
    scene.add(sun);

    const grid = new THREE.GridHelper(10, 20, 0x4b5563, 0x2f343d);
    scene.add(grid);

    const rig = new SteveCharacterRig(false);
    rig.root.visible = true;
    if (customSkinDataUrl) rig.setSkin('custom', customSkinDataUrl, true);
    scene.add(rig.root);
    rigRef.current = rig;

    const tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(0.75);
    tc.setSpace('local');
    tc.addEventListener('dragging-changed', (ev) => {
      isGizmoDraggingRef.current = Boolean((ev as { value?: boolean }).value);
      if (!isGizmoDraggingRef.current) {
        readActiveBoneFromRig();
      }
    });
    tc.addEventListener('objectChange', () => {
      if (isGizmoDraggingRef.current) {
        readActiveBoneFromRig();
      }
    });
    scene.add(tc.getHelper());
    transformCtrlRef.current = tc;

    syncPropMeshes();
    updateGizmoAttachment();

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let last = performance.now();
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Free cam WASD + Q/E fly movement
      if (freeCamRef.current && keysRef.current.size > 0) {
        const speed = (keysRef.current.has('ShiftLeft') ? 6.5 : 3.2) * dt;
        camera.getWorldDirection(fwd).normalize();
        right.crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
        if (keysRef.current.has('KeyW')) camTargetRef.current.addScaledVector(fwd, speed);
        if (keysRef.current.has('KeyS')) camTargetRef.current.addScaledVector(fwd, -speed);
        if (keysRef.current.has('KeyD')) camTargetRef.current.addScaledVector(right, speed);
        if (keysRef.current.has('KeyA')) camTargetRef.current.addScaledVector(right, -speed);
        if (keysRef.current.has('KeyE') || keysRef.current.has('Space')) camTargetRef.current.y += speed;
        if (keysRef.current.has('KeyQ')) camTargetRef.current.y -= speed;
      }

      // Advance playback
      if (playingRef.current) {
        const em = emoteRef.current;
        const dur = Math.max(0.5, em.duration);
        let nextT = playheadRef.current + dt;
        if (nextT >= dur) {
          if (em.loop) {
            nextT = nextT % dur;
          } else {
            nextT = dur;
            playingRef.current = false;
            setPlaying(false);
          }
        }
        playheadRef.current = nextT;
        setPlayhead(nextT);
        const sampled = sampleEmotePoseAt(em, nextT);
        poseRef.current = sampled;
        setCurrentPose(sampled);
      }

      // Update rig pose & props when not actively dragging gizmo
      if (!isGizmoDraggingRef.current) {
        rig.update(dt, {
          x: 0, y: 0, z: 0, yaw: 0, pitch: 0,
          horizSpeed: 0, onGround: true, inWater: false,
          sprinting: false, crouching: false, swingTimer: 0,
          elapsedSec: now / 1000,
          poseOverride: poseRef.current,
        });
        if (playingRef.current) {
          for (const p of emoteRef.current.props) {
            const mesh = propMeshMapRef.current.get(p.id);
            if (!mesh) continue;
            const tr = sampleEmotePropAt(p, playheadRef.current);
            mesh.position.set(tr.px, tr.py, tr.pz);
            mesh.rotation.set(tr.rx, tr.ry, tr.rz);
            mesh.scale.set(Math.max(0.05, tr.sx), Math.max(0.05, tr.sy), Math.max(0.05, tr.sz));
          }
        }
      }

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

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(render);

    const onResize = () => {
      if (!mountRef.current) return;
      const w = Math.max(200, mountRef.current.clientWidth);
      const h = Math.max(200, mountRef.current.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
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
    if (isGizmoDraggingRef.current) return;
    dragStateRef.current = { active: true, button: e.button, lx: e.clientX, ly: e.clientY };

    // Raycast click to select bone or prop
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

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || isGizmoDraggingRef.current) return;
    const dx = e.clientX - dragStateRef.current.lx;
    const dy = e.clientY - dragStateRef.current.ly;
    dragStateRef.current.lx = e.clientX;
    dragStateRef.current.ly = e.clientY;

    if (freeCam && (dragStateRef.current.button === 2 || dragStateRef.current.button === 1 || e.shiftKey)) {
      const panScale = camDistRef.current * 0.0022;
      const yaw = camYawRef.current;
      camTargetRef.current.x -= Math.cos(yaw) * dx * panScale;
      camTargetRef.current.z += Math.sin(yaw) * dx * panScale;
      camTargetRef.current.y += dy * panScale;
      return;
    }

    camYawRef.current -= dx * 0.008;
    camPitchRef.current = Math.max(-1.25, Math.min(1.25, camPitchRef.current + dy * 0.007));
  };

  const handleViewportPointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleViewportWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const minDist = freeCam ? 0.6 : 1.4;
    const maxDist = freeCam ? 28 : 10;
    camDistRef.current = Math.max(minDist, Math.min(maxDist, camDistRef.current + e.deltaY * 0.003));
  };

  const resetCamera = () => {
    camYawRef.current = 0.55;
    camPitchRef.current = 0.28;
    camDistRef.current = 3.8;
    camTargetRef.current.set(0, 0.95, 0);
  };

  const handleScrub = (nextT: number) => {
    setPlaying(false);
    setPlayhead(nextT);
    playheadRef.current = nextT;
    const sampled = sampleEmotePoseAt(emote, nextT);
    poseRef.current = sampled;
    setCurrentPose(sampled);
    for (const p of emote.props) {
      const mesh = propMeshMapRef.current.get(p.id);
      if (!mesh) continue;
      const tr = sampleEmotePropAt(p, nextT);
      mesh.position.set(tr.px, tr.py, tr.pz);
      mesh.rotation.set(tr.rx, tr.ry, tr.rz);
      mesh.scale.set(Math.max(0.05, tr.sx), Math.max(0.05, tr.sy), Math.max(0.05, tr.sz));
    }
  };

  const handleApplyDuration = (rawVal: string) => {
    setDurationDraft(rawVal);
    const parsed = parseFloat(rawVal);
    if (Number.isFinite(parsed) && parsed >= 0.5) {
      setEmote((prev) => ({ ...prev, duration: parsed }));
      if (playhead > parsed) handleScrub(parsed);
    }
  };

  const addKeyframeAtPlayhead = () => {
    const t = Number(playhead.toFixed(2));
    if (selectedPropId) {
      const prop = emote.props.find((p) => p.id === selectedPropId);
      if (!prop) return;
      const newKf = {
        id: makeEmoteId('pkf'),
        time: t,
        px: prop.px, py: prop.py, pz: prop.pz,
        rx: prop.rx, ry: prop.ry, rz: prop.rz,
        sx: prop.sx, sy: prop.sy, sz: prop.sz,
      };
      setEmote((prev) => ({
        ...prev,
        props: prev.props.map((p) =>
          p.id === selectedPropId
            ? {
                ...p,
                keyframes: [...p.keyframes.filter((k) => Math.abs(k.time - t) > 0.03), newKf].sort((a, b) => a.time - b.time),
              }
            : p
        ),
      }));
      showToast(`Prop keyframe saved at ${t}s`);
      return;
    }

    const kf = { id: makeEmoteId('kf'), time: t, pose: cloneBonePose(poseRef.current) };
    setEmote((prev) => ({
      ...prev,
      boneKeyframes: [...prev.boneKeyframes.filter((k) => Math.abs(k.time - t) > 0.03), kf].sort((a, b) => a.time - b.time),
    }));
    showToast(`Keyframe saved at ${t}s`);
  };

  const deleteKeyframeNearPlayhead = () => {
    const t = playhead;
    if (selectedPropId) {
      setEmote((prev) => ({
        ...prev,
        props: prev.props.map((p) =>
          p.id === selectedPropId
            ? { ...p, keyframes: p.keyframes.filter((k) => Math.abs(k.time - t) > 0.08) }
            : p
        ),
      }));
      return;
    }
    setEmote((prev) => ({
      ...prev,
      boneKeyframes: prev.boneKeyframes.filter((k) => Math.abs(k.time - t) > 0.08),
    }));
  };

  const requireValidName = (): boolean => {
    if (!emote.name.trim()) {
      setNameError('Emote name is required!');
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
    showToast(`Saved "${emote.name.trim()}" to library!`);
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
      setEmote(parsed.emote);
      setDurationDraft(String(parsed.emote.duration));
      setLibrary(saveEmoteToLibrary(parsed.emote));
      setNameError(null);
      handleScrub(0);
      showToast(`Imported "${parsed.emote.name}" (.m2e)!`);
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
    const p: M2ePropTrack = {
      id: makeEmoteId('prop'),
      name,
      kind,
      color,
      parentBone: 'rightArm',
      px: 0,
      py: -0.55,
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

  const addCatalogProp = (entry: CatalogEntry) => {
    addProp(entry.name, entry.kind === 'block' ? 'block' : 'item', entry.color, {
      catalogId: entry.id,
    });
  };

  const selectedProp = emote.props.find((p) => p.id === selectedPropId) ?? null;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#181A1F] text-[#E6E9EE] select-none font-sans">
      <input
        ref={fileInputRef}
        type="file"
        accept=".m2e,application/json"
        className="hidden"
        onChange={handleImportM2eFile}
      />

      {/* Top Blockbench/BBS Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#21242B] border-b border-[#343944]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#F5D76E]">Emote Creator</span>
          <input
            type="text"
            value={emote.name}
            onChange={(e) => {
              setEmote((prev) => ({ ...prev, name: e.target.value }));
              if (nameError && e.target.value.trim()) setNameError(null);
            }}
            placeholder="Emote name (required)"
            className={`px-2 py-1 text-xs bg-[#14161A] border rounded-sm outline-none w-44 ${
              nameError ? 'border-[#E04F5F] text-[#FFD3D7]' : 'border-[#3E4452] focus:border-[#5EBB47]'
            }`}
          />
          {nameError && <span className="text-[10px] text-[#FF7D89] font-semibold">{nameError}</span>}
        </div>

        {/* Transform tools + Free Cam */}
        <div className="flex items-center gap-1">
          {(['translate', 'rotate', 'scale'] as BbsGizmoMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setGizmoMode(m)}
              className={`px-2.5 py-1 text-[11px] font-bold border rounded-sm cursor-pointer ${
                gizmoMode === m
                  ? 'bg-[#3B82F6] border-[#60A5FA] text-white'
                  : 'bg-[#2C313A] border-[#424856] text-[#CBD2DC] hover:bg-[#3A414E]'
              }`}
            >
              {m === 'translate' ? 'Move' : m === 'rotate' ? 'Rotate' : 'Scale'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFreeCam((v) => !v)}
            className={`ml-2 px-2.5 py-1 text-[11px] font-bold border rounded-sm cursor-pointer ${
              freeCam
                ? 'bg-[#10B981] border-[#34D399] text-white'
                : 'bg-[#2C313A] border-[#424856] text-[#CBD2DC] hover:bg-[#3A414E]'
            }`}
          >
            {freeCam ? 'Free Cam: ON' : 'Free Cam'}
          </button>
          <button
            type="button"
            onClick={resetCamera}
            className="px-2 py-1 text-[11px] font-semibold bg-[#2C313A] border border-[#424856] text-[#CBD2DC] hover:bg-[#3A414E] cursor-pointer"
          >
            Reset Cam
          </button>
        </div>

        {/* File / Apply actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const blank = createBlankEmote('');
              setEmote(blank);
              setDurationDraft(String(blank.duration));
              setSelectedPropId(null);
              handleScrub(0);
            }}
            className="px-2 py-1 text-[11px] font-bold bg-[#2C313A] border border-[#424856] hover:bg-[#3B4250] cursor-pointer"
          >
            New
          </button>
          <button
            type="button"
            onClick={handleSaveLibrary}
            className="px-2 py-1 text-[11px] font-bold bg-[#334155] border border-[#475569] hover:bg-[#475569] cursor-pointer"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2 py-1 text-[11px] font-bold bg-[#4A3B69] border border-[#7C5CBF] hover:bg-[#5E4A87] cursor-pointer"
          >
            Import .m2e
          </button>
          <button
            type="button"
            onClick={handleExportM2e}
            className="px-2 py-1 text-[11px] font-bold bg-[#1D5E7A] border border-[#2C8DB5] hover:bg-[#237597] cursor-pointer"
          >
            Export .m2e
          </button>
          <button
            type="button"
            onClick={handleApplyToWheel}
            className="px-2.5 py-1 text-[11px] font-bold bg-[#488E38] border border-[#70C65A] text-white hover:bg-[#56A744] cursor-pointer"
          >
            Apply .m2e
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 text-[11px] font-bold bg-[#7A2D2D] border border-[#B94A4A] text-white hover:bg-[#993838] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Main Split Area: Viewport + Right Inspector */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row">
        {/* 3D Viewport */}
        <div className="relative flex-1 min-h-[240px] bg-[#1F2228]">
          <div
            ref={mountRef}
            onPointerDown={handleViewportPointerDown}
            onPointerMove={handleViewportPointerMove}
            onPointerUp={handleViewportPointerUp}
            onPointerLeave={handleViewportPointerUp}
            onWheel={handleViewportWheel}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full h-full touch-none"
          />
          <div className="pointer-events-none absolute top-2 left-2 px-2 py-1 bg-black/55 border border-white/15 text-[10px] text-[#DCE2EA]">
            {freeCam
              ? 'Free Cam · Drag Orbit · Right-Drag Pan · WASD/QE Fly · Scroll Zoom'
              : 'Drag Orbit · Scroll Zoom · Click Bone or Prop'}
          </div>
          {toast && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-[#121417]/95 border border-[#5EBB47] text-xs font-bold text-[#9CFF88]">
              {toast}
            </div>
          )}
        </div>

        {/* Right Sidebar: Bones / Props / Saved Library */}
        <div className="w-full md:w-72 bg-[#21242B] border-t md:border-t-0 md:border-l border-[#343944] flex flex-col min-h-0 max-h-[240px] md:max-h-none">
          <div className="flex border-b border-[#343944]">
            {(['bones', 'props', 'library'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSideTab(tab)}
                className={`flex-1 py-1.5 text-[11px] font-bold uppercase cursor-pointer ${
                  sideTab === tab
                    ? 'bg-[#2E3440] text-[#F5D76E] border-b-2 border-[#F5D76E]'
                    : 'text-[#9AA4B2] hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 text-xs">
            {sideTab === 'bones' && (
              <>
                <div className="text-[10px] uppercase text-[#9AA4B2] font-bold">Select Body Bone</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BBS_BONE_LIST.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => { setSelectedPropId(null); setSelectedBone(b.id); }}
                      className={`px-2 py-1.5 text-[11px] font-bold border rounded-sm cursor-pointer ${
                        !selectedPropId && selectedBone === b.id
                          ? 'bg-[#D99B26] border-[#F5D76E] text-[#111]'
                          : 'bg-[#2C313A] border-[#424856] hover:bg-[#3A414E]'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const reset = cloneBonePose(DEFAULT_BONE_POSE);
                    poseRef.current = reset;
                    setCurrentPose(reset);
                  }}
                  className="w-full mt-2 py-1.5 text-[11px] font-bold bg-[#333944] border border-[#495162] hover:bg-[#434B5A] cursor-pointer"
                >
                  Reset Pose to Rest
                </button>
                <div className="pt-2 border-t border-[#343944] text-[10px] text-[#9AA4B2]">
                  Pose Y Offset:
                  <input
                    type="range"
                    min={-1.0}
                    max={1.5}
                    step={0.02}
                    value={currentPose.bodyY}
                    onChange={(e) => {
                      const next = { ...cloneBonePose(currentPose), bodyY: parseFloat(e.target.value) };
                      poseRef.current = next;
                      setCurrentPose(next);
                    }}
                    className="w-full mt-1"
                  />
                </div>
              </>
            )}

            {sideTab === 'props' && (
              <>
                {emote.props.length > 0 && (
                  <div className="space-y-1 pb-2 border-b border-[#343944]">
                    <div className="text-[10px] uppercase text-[#9AA4B2] font-bold">Active Props</div>
                    {emote.props.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPropId(p.id)}
                        className={`flex items-center justify-between gap-1 px-2 py-1 border cursor-pointer ${
                          selectedPropId === p.id
                            ? 'bg-[#364154] border-[#60A5FA]'
                            : 'bg-[#2A2E37] border-[#3F4654]'
                        }`}
                      >
                        <span className="truncate text-[11px] font-semibold">{p.name}</span>
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setEmote((prev) => ({ ...prev, props: prev.props.filter((x) => x.id !== p.id) }));
                            if (selectedPropId === p.id) setSelectedPropId(null);
                          }}
                          className="text-[10px] text-[#FF7D89] hover:text-white px-1 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedProp && (
                  <div className="p-2 bg-[#1A1D23] border border-[#3E4554] space-y-1.5">
                    <div className="text-[10px] font-bold text-[#60A5FA]">Attach Bone</div>
                    <select
                      value={selectedProp.parentBone}
                      onChange={(e) => {
                        const bone = e.target.value as M2eAttachBone;
                        setEmote((prev) => ({
                          ...prev,
                          props: prev.props.map((p) => (p.id === selectedProp.id ? { ...p, parentBone: bone } : p)),
                        }));
                      }}
                      className="w-full px-1.5 py-1 text-[11px] bg-[#111317] border border-[#424959]"
                    >
                      {ATTACH_BONES.map((b) => (
                        <option key={b.id} value={b.id}>{b.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="text-[10px] uppercase text-[#9AA4B2] font-bold">Add Prop</div>
                <input
                  type="text"
                  value={propSearch}
                  onChange={(e) => setPropSearch(e.target.value)}
                  placeholder="Search blocks / 4,200+ items..."
                  className="w-full px-2 py-1 text-[11px] bg-[#14161A] border border-[#3E4452]"
                />
                <div className="flex gap-1">
                  {(['blocks', 'items', 'catalog'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPropSourceTab(st)}
                      className={`flex-1 py-1 text-[10px] font-bold border cursor-pointer ${
                        propSourceTab === st ? 'bg-[#3B82F6] border-[#60A5FA] text-white' : 'bg-[#2C313A] border-[#424856]'
                      }`}
                    >
                      {st === 'blocks' ? 'Blocks' : st === 'items' ? 'Items' : '4,000+'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1 max-h-48 overflow-y-auto pr-0.5">
                  {propSourceTab === 'blocks' &&
                    filteredBlocks.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => addProp(b.label, 'block', BLOCK_DEFS[b.id]?.particleColor ?? '#9CA3AF', { blockId: b.id })}
                        className="px-1.5 py-1 text-left text-[10px] bg-[#2C313A] border border-[#3F4654] hover:bg-[#3C4657] truncate cursor-pointer"
                      >
                        + {b.label}
                      </button>
                    ))}
                  {propSourceTab === 'items' &&
                    filteredItems.map((it) => (
                      <button
                        key={it.id!}
                        type="button"
                        onClick={() => addProp(it.label, 'item', ITEM_DEFS[it.id!]?.accentColor ?? '#D1D5DB', { itemId: it.id! })}
                        className="px-1.5 py-1 text-left text-[10px] bg-[#2C313A] border border-[#3F4654] hover:bg-[#3C4657] truncate cursor-pointer"
                      >
                        + {it.label}
                      </button>
                    ))}
                  {propSourceTab === 'catalog' &&
                    catalogSample.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => addCatalogProp(c)}
                        className="px-1.5 py-1 text-left text-[10px] bg-[#2C313A] border border-[#3F4654] hover:bg-[#3C4657] truncate cursor-pointer"
                      >
                        + {c.name}
                      </button>
                    ))}
                </div>
              </>
            )}

            {sideTab === 'library' && (
              <div className="space-y-1.5">
                {library.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setEmote(item);
                      setDurationDraft(String(item.duration));
                      setSelectedPropId(null);
                      handleScrub(0);
                      showToast(`Loaded "${item.name}"`);
                    }}
                    className="w-full text-left px-2 py-1.5 bg-[#2A2E37] border border-[#3E4554] hover:bg-[#373E4D] cursor-pointer"
                  >
                    <div className="font-bold text-[11px] truncate">{item.name}</div>
                    <div className="text-[10px] text-[#9AA4B2]">
                      {item.duration.toFixed(1)}s · {item.boneKeyframes.length} kf · {item.props.length} props
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Unlimited Timeline Bar */}
      <div className="bg-[#1B1E24] border-t border-[#343944] px-3 py-2 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className="px-3 py-1 font-bold bg-[#488E38] border border-[#70C65A] text-white hover:bg-[#57A844] cursor-pointer"
            >
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => handleScrub(0)}
              className="px-2 py-1 font-bold bg-[#2C313A] border border-[#424856] hover:bg-[#3A414E] cursor-pointer"
            >
              Stop
            </button>
            <button
              type="button"
              onClick={addKeyframeAtPlayhead}
              className="px-2.5 py-1 font-bold bg-[#D99B26] border border-[#F5D76E] text-[#111] hover:bg-[#F5C542] cursor-pointer"
            >
              + Keyframe
            </button>
            <button
              type="button"
              onClick={deleteKeyframeNearPlayhead}
              className="px-2 py-1 font-bold bg-[#5C2929] border border-[#8E3C3C] hover:bg-[#7A3535] cursor-pointer"
            >
              Del KF
            </button>
            <label className="flex items-center gap-1 ml-2 text-[#CBD2DC] cursor-pointer">
              <input
                type="checkbox"
                checked={emote.loop}
                onChange={(e) => setEmote((prev) => ({ ...prev, loop: e.target.checked }))}
              />
              Loop
            </label>
          </div>

          {/* Unlimited timeline length setter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[#9AA4B2]">
              {playhead.toFixed(2)}s /
            </span>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={durationDraft}
              onChange={(e) => handleApplyDuration(e.target.value)}
              className="w-16 px-1.5 py-0.5 bg-[#121418] border border-[#424856] text-right text-[11px]"
              title="Unlimited timeline length (seconds)"
            />
            <span className="text-[#9AA4B2]">s</span>
            {[2, 5, 15, 60].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleApplyDuration(String(sec))}
                className="px-1.5 py-0.5 text-[10px] bg-[#2C313A] border border-[#424856] hover:bg-[#3A414E] cursor-pointer"
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Scrubber + keyframe diamond markers */}
        <div className="relative pt-1 pb-1">
          <input
            type="range"
            min={0}
            max={Math.max(0.5, emote.duration)}
            step={0.01}
            value={Math.min(playhead, emote.duration)}
            onChange={(e) => handleScrub(parseFloat(e.target.value))}
            className="w-full accent-[#F5D76E]"
          />
          <div className="relative h-3 mt-0.5">
            {(selectedProp ? selectedProp.keyframes : emote.boneKeyframes).map((kf) => {
              const pct = Math.max(0, Math.min(100, (kf.time / Math.max(0.5, emote.duration)) * 100));
              return (
                <button
                  key={kf.id}
                  type="button"
                  onClick={() => handleScrub(kf.time)}
                  style={{ left: `${pct}%` }}
                  title={`${kf.time.toFixed(2)}s`}
                  className="absolute -translate-x-1/2 top-0.5 w-2.5 h-2.5 rotate-45 bg-[#F5D76E] border border-black hover:scale-125 cursor-pointer"
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
