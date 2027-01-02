import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  BrushMask,
  BrushShape,
  BuilderBlueprint,
  BuilderChange,
  BuilderClipboard,
  BuilderGizmoMode,
  BuilderGizmoTarget,
  BuilderInputMode,
  BuilderPaletteEntry,
  BuilderSnapshot,
  BuilderTool,
  BuilderVoxel,
  flipClipboardX,
  flipClipboardZ,
  getSelectionBounds,
  loadBuilderBlueprints,
  makeBlueprintId,
  mirrorCoordsForSymmetry,
  pickPaletteEntry,
  rotateClipboardY,
  saveBuilderBlueprints,
  SymmetryMode,
  Vec3Int,
} from './builderTypes';
import { BLOCK_DEFS, BlockId, ITEM_DEFS, ItemId } from './types';

export interface BuilderHost {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  domElement: HTMLCanvasElement;
  getBlock(x: number, y: number, z: number): BlockId;
  setBlock(x: number, y: number, z: number, id: BlockId, markDirty?: boolean): void;
  getModBlock(x: number, y: number, z: number): ItemId | undefined;
  setModBlock(x: number, y: number, z: number, itemId: ItemId | undefined): void;
  flushDirtyChunks(): void;
  getWorldYMax(): number;
  getFreeCamPos(): THREE.Vector3;
  getAimDir(out: THREE.Vector3): THREE.Vector3;
  teleportPlayerTo(x: number, y: number, z: number): void;
  onDraggingChanged(dragging: boolean): void;
  onOpenChanged(open: boolean): void;
}

const MAX_UNDO = 40;
const MAX_BATCH_BLOCKS = 45000;
const MAX_GHOST_INSTANCES = 2500;
const MAX_RAY_DIST = 96;

const _tmpVec = new THREE.Vector3();
const _tmpMat4 = new THREE.Matrix4();
const _tmpColor = new THREE.Color();

export class BuilderController {
  private readonly host: BuilderHost;
  private listener: ((snap: BuilderSnapshot) => void) | null = null;

  public open = false;
  public freeCam = true;
  public inputMode: BuilderInputMode = 'look';
  public flySpeed = 14;
  public tool: BuilderTool = 'brush';
  public brushShape: BrushShape = 'sphere';
  public brushRadius = 3;
  public brushHollow = false;
  public brushMask: BrushMask = 'all';
  public brushStrength = 2;
  public palette: BuilderPaletteEntry[] = [
    { blockId: BlockId.STONE_BRICKS, weight: 100 },
  ];
  public replaceFromBlockId: BlockId | 'any_solid' = 'any_solid';
  public symmetry: SymmetryMode = 'off';
  public symmetryOrigin: Vec3Int = { x: 0, y: 64, z: 0 };
  public gizmoTarget: BuilderGizmoTarget = 'none';
  public gizmoMode: BuilderGizmoMode = 'translate';
  public gizmoSize = 1.05;
  public gizmoDragging = false;

  public hitPos: Vec3Int | null = null;
  public brushAnchor: Vec3Int = { x: 0, y: 64, z: 0 };
  public useGizmoBrush = false;
  public lineA: Vec3Int | null = null;
  public lineB: Vec3Int | null = null;
  public pos1: Vec3Int | null = null;
  public pos2: Vec3Int | null = null;
  public selectionOffset: Vec3Int = { x: 0, y: 0, z: 0 };
  public pasteAnchor: Vec3Int | null = null;
  public clipboard: BuilderClipboard | null = null;
  public blueprints: BuilderBlueprint[] = [];

  private undoStack: BuilderChange[][] = [];
  private redoStack: BuilderChange[][] = [];
  private activeStrokeBatch: Map<string, BuilderChange> | null = null;
  private lastStrokePosKey = '';
  private toast: string | null = null;
  private toastTimer = 0;

  // Three.js visual helpers & TransformControls gizmo
  private readonly gizmo: TransformControls;
  private readonly rootGroup = new THREE.Group();
  private readonly brushPreviewGroup = new THREE.Group();
  private brushPreviewShapeKey = '';
  private brushFillMesh: THREE.Mesh | null = null;
  private brushWireMesh: THREE.LineSegments | null = null;

  private readonly selBoxGroup = new THREE.Group();
  private selBoxWire: THREE.LineSegments;
  private selBoxFill: THREE.Mesh;
  private pos1Marker: THREE.Mesh;
  private pos2Marker: THREE.Mesh;

  private readonly lineGroup = new THREE.Group();
  private lineSegments: THREE.LineSegments | null = null;
  private lineAMarker: THREE.Mesh;
  private lineBMarker: THREE.Mesh;

  private readonly pasteGroup = new THREE.Group();
  private pasteBoxWire: THREE.LineSegments;
  private pasteGhostMesh: THREE.InstancedMesh;
  private pasteGhostCount = 0;

  private readonly symGroup = new THREE.Group();
  private symPlaneX: THREE.Mesh;
  private symPlaneZ: THREE.Mesh;
  private symAxisLine: THREE.Line;

  // Gizmo target anchor Object3Ds
  private readonly brushAnchorObj = new THREE.Object3D();
  private readonly pos1AnchorObj = new THREE.Object3D();
  private readonly pos2AnchorObj = new THREE.Object3D();
  private readonly selAnchorObj = new THREE.Object3D();
  private readonly pasteAnchorObj = new THREE.Object3D();
  private readonly symAnchorObj = new THREE.Object3D();

  private dragStartSelBounds: ReturnType<typeof getSelectionBounds> = null;
  private dragStartSelAnchor = { x: 0, y: 0, z: 0 };
  private pasteRotAccumY = 0;
  private uiEmitAccum = 0;

  constructor(host: BuilderHost) {
    this.host = host;
    this.blueprints = loadBuilderBlueprints();

    this.rootGroup.name = 'builder_studio_visuals';
    this.rootGroup.visible = false;
    host.scene.add(this.rootGroup);
    host.scene.add(this.brushAnchorObj);
    host.scene.add(this.pos1AnchorObj);
    host.scene.add(this.pos2AnchorObj);
    host.scene.add(this.selAnchorObj);
    host.scene.add(this.pasteAnchorObj);
    host.scene.add(this.symAnchorObj);

    this.rootGroup.add(this.brushPreviewGroup);

    // Selection box visuals
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const unitEdges = new THREE.EdgesGeometry(unitBox);
    this.selBoxWire = new THREE.LineSegments(
      unitEdges,
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.95 })
    );
    this.selBoxFill = new THREE.Mesh(
      unitBox,
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.pos1Marker = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 1.08, 1.08),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, depthWrite: false })
    );
    this.pos2Marker = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 1.08, 1.08),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55, depthWrite: false })
    );
    this.selBoxGroup.add(this.selBoxWire, this.selBoxFill, this.pos1Marker, this.pos2Marker);
    this.rootGroup.add(this.selBoxGroup);

    // Line preview visuals
    this.lineAMarker = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 1.12, 1.12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, depthWrite: false })
    );
    this.lineBMarker = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 1.12, 1.12),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.65, depthWrite: false })
    );
    this.lineGroup.add(this.lineAMarker, this.lineBMarker);
    this.rootGroup.add(this.lineGroup);

    // Paste ghost visuals
    this.pasteBoxWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.95 })
    );
    const ghostGeo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.pasteGhostMesh = new THREE.InstancedMesh(ghostGeo, ghostMat, MAX_GHOST_INSTANCES);
    this.pasteGhostMesh.frustumCulled = false;
    this.pasteGhostMesh.count = 0;
    this.pasteGroup.add(this.pasteBoxWire, this.pasteGhostMesh);
    this.pasteGroup.visible = false;
    this.rootGroup.add(this.pasteGroup);

    // Symmetry mirror plane visuals
    const planeGeo = new THREE.PlaneGeometry(48, 36);
    this.symPlaneX = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.symPlaneX.rotation.y = Math.PI / 2;
    this.symPlaneZ = new THREE.Mesh(
      planeGeo.clone(),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -18, 0),
      new THREE.Vector3(0, 18, 0),
    ]);
    this.symAxisLine = new THREE.Line(
      axisGeo,
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 })
    );
    this.symGroup.add(this.symPlaneX, this.symPlaneZ, this.symAxisLine);
    this.symGroup.visible = false;
    this.rootGroup.add(this.symGroup);

    // TransformControls gizmo in the live world scene
    this.gizmo = new TransformControls(host.camera, host.domElement);
    this.gizmo.setSpace('world');
    this.gizmo.setSize(this.gizmoSize);
    this.gizmo.enabled = false;
    this.gizmo.getHelper().visible = false;
    host.scene.add(this.gizmo.getHelper());

    this.gizmo.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean((ev as { value?: unknown }).value);
      this.gizmoDragging = dragging;
      if (dragging) {
        if (this.gizmoTarget === 'selection') {
          this.dragStartSelBounds = getSelectionBounds(this.pos1, this.pos2);
          this.dragStartSelAnchor = {
            x: Math.round(this.selAnchorObj.position.x),
            y: Math.round(this.selAnchorObj.position.y),
            z: Math.round(this.selAnchorObj.position.z),
          };
        }
        this.pasteRotAccumY = 0;
      } else {
        this.dragStartSelBounds = null;
        this.emit();
      }
      this.host.onDraggingChanged(dragging);
    });

    this.gizmo.addEventListener('objectChange', () => {
      this.handleGizmoObjectChange();
    });
  }

  public isGizmoActive(): boolean {
    return this.gizmoDragging || (this.gizmo.enabled && this.gizmo.axis !== null);
  }

  public setListener(fn: ((snap: BuilderSnapshot) => void) | null): void {
    this.listener = fn;
    if (fn) this.emit();
  }

  public showToast(msg: string, duration = 2.4): void {
    this.toast = msg;
    this.toastTimer = duration;
    this.emit();
  }

  public setOpen(open: boolean): void {
    if (this.open === open) return;
    this.open = open;
    this.rootGroup.visible = open;
    if (open) {
      this.blueprints = loadBuilderBlueprints();
      const cp = this.host.getFreeCamPos();
      this.symmetryOrigin = {
        x: Math.floor(cp.x),
        y: Math.floor(cp.y),
        z: Math.floor(cp.z),
      };
      this.brushAnchor = this.computeDefaultTargetAhead(8);
      this.syncGizmoAttachment();
      this.refreshAllVisuals();
      this.showToast('Builder Studio active · Freestyle FreeCam ready');
    } else {
      this.gizmo.detach();
      this.gizmo.enabled = false;
      this.gizmo.getHelper().visible = false;
      this.gizmoDragging = false;
      this.rootGroup.visible = false;
    }
    this.host.onOpenChanged(open);
    this.emit();
  }

  private computeDefaultTargetAhead(dist: number): Vec3Int {
    const cam = this.host.camera.position;
    this.host.getAimDir(_tmpVec);
    return {
      x: Math.floor(cam.x + _tmpVec.x * dist),
      y: Math.max(1, Math.min(this.host.getWorldYMax() - 2, Math.floor(cam.y + _tmpVec.y * dist))),
      z: Math.floor(cam.z + _tmpVec.z * dist),
    };
  }

  public raycastLong(): Vec3Int | null {
    const origin = this.host.camera.position;
    this.host.getAimDir(_tmpVec);
    const dx = _tmpVec.x;
    const dy = _tmpVec.y;
    const dz = _tmpVec.z;
    const step = 0.25;
    let ox = origin.x;
    let oy = origin.y;
    let oz = origin.z;
    for (let t = 0.5; t <= MAX_RAY_DIST; t += step) {
      ox = origin.x + dx * t;
      oy = origin.y + dy * t;
      oz = origin.z + dz * t;
      const bx = Math.floor(ox);
      const by = Math.floor(oy);
      const bz = Math.floor(oz);
      if (by < 0 || by >= this.host.getWorldYMax()) continue;
      const b = this.host.getBlock(bx, by, bz);
      if (b !== BlockId.AIR && b !== BlockId.WATER) {
        return { x: bx, y: by, z: bz };
      }
    }
    return null;
  }

  public raycastFromClient(clientX: number, clientY: number): Vec3Int | null {
    const rect = this.host.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    const origin = this.host.camera.position;
    _tmpVec.set(ndcX, ndcY, 0.5).unproject(this.host.camera).sub(origin).normalize();
    const dx = _tmpVec.x;
    const dy = _tmpVec.y;
    const dz = _tmpVec.z;
    const step = 0.28;
    const maxY = this.host.getWorldYMax();
    for (let t = 0.6; t <= MAX_RAY_DIST; t += step) {
      const bx = Math.floor(origin.x + dx * t);
      const by = Math.floor(origin.y + dy * t);
      const bz = Math.floor(origin.z + dz * t);
      if (by < 0 || by >= maxY) continue;
      const b = this.host.getBlock(bx, by, bz);
      if (b !== BlockId.AIR && b !== BlockId.WATER) {
        return { x: bx, y: by, z: bz };
      }
    }
    return null;
  }

  public beginStroke(): void {
    this.activeStrokeBatch = new Map<string, BuilderChange>();
    this.lastStrokePosKey = '';
  }

  public strokeAtClient(clientX: number, clientY: number): boolean {
    if (!this.open || this.isGizmoActive()) return false;
    const hit = this.raycastFromClient(clientX, clientY);
    if (!hit) return false;
    this.hitPos = hit;
    const posKey = `${hit.x},${hit.y},${hit.z}`;
    if (posKey === this.lastStrokePosKey) return false;
    this.lastStrokePosKey = posKey;

    if (!this.activeStrokeBatch) {
      this.activeStrokeBatch = new Map<string, BuilderChange>();
    }
    const batch = this.activeStrokeBatch;
    const beforeSize = batch.size;

    if (this.tool === 'brush') {
      this.fillBrushIntoBatch(batch, hit.x, hit.y, hit.z, false);
    } else if (this.tool === 'paint') {
      this.fillPaintIntoBatch(batch, hit.x, hit.y, hit.z);
    } else if (this.tool === 'smooth') {
      this.fillSmoothIntoBatch(batch, hit.x, hit.y, hit.z);
    } else if (this.tool === 'raise') {
      this.fillRaiseLowerIntoBatch(batch, hit.x, hit.y, hit.z, this.brushStrength);
    } else if (this.tool === 'lower') {
      this.fillRaiseLowerIntoBatch(batch, hit.x, hit.y, hit.z, -this.brushStrength);
    } else if (this.tool === 'line') {
      if (!this.lineA) {
        this.lineA = hit;
        this.showToast(`Line A set (${hit.x}, ${hit.y}, ${hit.z})`);
      } else {
        this.lineB = hit;
        this.commitLine();
      }
      this.lastStrokePosKey = posKey;
      return true;
    } else if (this.tool === 'select') {
      if (!this.pos1) {
        this.pos1 = hit;
        this.showToast(`Pos1 set (${hit.x}, ${hit.y}, ${hit.z})`);
      } else {
        this.pos2 = hit;
        this.showToast(`Pos2 set (${hit.x}, ${hit.y}, ${hit.z})`);
      }
      this.syncGizmoAttachment();
      this.emit();
      return true;
    } else if (this.tool === 'paste') {
      if (this.clipboard) {
        this.pasteAnchor = hit;
        this.stampPaste();
      }
      return true;
    }

    if (batch.size > beforeSize) {
      let idx = 0;
      for (const c of batch.values()) {
        if (idx++ < beforeSize) continue;
        if (c.y < 0 || c.y >= this.host.getWorldYMax()) continue;
        this.host.setBlock(c.x, c.y, c.z, c.newId, true);
        this.host.setModBlock(c.x, c.y, c.z, c.newMod);
      }
      this.host.flushDirtyChunks();
    }
    return true;
  }

  public endStroke(): void {
    const batch = this.activeStrokeBatch;
    this.activeStrokeBatch = null;
    this.lastStrokePosKey = '';
    if (batch && batch.size > 0) {
      const changes = Array.from(batch.values());
      this.undoStack.push(changes);
      if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
      this.redoStack = [];
      this.showToast(`Stroke: ${changes.length} blocks (Undo to erase)`, 1.8);
      this.emit();
    }
  }

  public getActiveCursorBlock(): Vec3Int {
    if (this.useGizmoBrush && this.gizmoTarget === 'brush') return this.brushAnchor;
    return this.hitPos ?? this.computeDefaultTargetAhead(10);
  }

  public tick(dt: number): void {
    if (!this.open) return;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emit();
      }
    }

    if (!this.gizmoDragging) {
      this.hitPos = this.raycastLong();
    }

    this.updateBrushPreviewVisual();
    this.updateSelectionVisuals();
    this.updateLineVisuals();
    this.updatePasteVisuals();
    this.updateSymmetryVisuals();

    this.uiEmitAccum += dt;
    if (this.uiEmitAccum >= 0.14) {
      this.uiEmitAccum = 0;
      this.emit();
    }
  }

  private handleGizmoObjectChange(): void {
    if (this.gizmoTarget === 'brush') {
      const p = this.brushAnchorObj.position;
      this.brushAnchor = {
        x: Math.round(p.x - 0.5),
        y: Math.max(0, Math.min(this.host.getWorldYMax() - 1, Math.round(p.y - 0.5))),
        z: Math.round(p.z - 0.5),
      };
      this.useGizmoBrush = true;
    } else if (this.gizmoTarget === 'pos1') {
      const p = this.pos1AnchorObj.position;
      this.pos1 = {
        x: Math.round(p.x - 0.5),
        y: Math.max(0, Math.min(this.host.getWorldYMax() - 1, Math.round(p.y - 0.5))),
        z: Math.round(p.z - 0.5),
      };
    } else if (this.gizmoTarget === 'pos2') {
      const p = this.pos2AnchorObj.position;
      this.pos2 = {
        x: Math.round(p.x - 0.5),
        y: Math.max(0, Math.min(this.host.getWorldYMax() - 1, Math.round(p.y - 0.5))),
        z: Math.round(p.z - 0.5),
      };
    } else if (this.gizmoTarget === 'selection' && this.dragStartSelBounds) {
      const b = this.dragStartSelBounds;
      const nx = Math.round(this.selAnchorObj.position.x);
      const ny = Math.round(this.selAnchorObj.position.y);
      const nz = Math.round(this.selAnchorObj.position.z);
      const ox = nx - this.dragStartSelAnchor.x;
      const oy = ny - this.dragStartSelAnchor.y;
      const oz = nz - this.dragStartSelAnchor.z;
      this.pos1 = { x: b.minX + ox, y: Math.max(0, b.minY + oy), z: b.minZ + oz };
      this.pos2 = {
        x: b.maxX + ox,
        y: Math.min(this.host.getWorldYMax() - 1, b.maxY + oy),
        z: b.maxZ + oz,
      };
      this.selectionOffset = { x: ox, y: oy, z: oz };
    } else if (this.gizmoTarget === 'paste') {
      if (this.gizmoMode === 'rotate' && this.clipboard) {
        const deltaY = this.pasteAnchorObj.rotation.y - this.pasteRotAccumY;
        if (Math.abs(deltaY) >= Math.PI / 4) {
          this.pasteRotAccumY = this.pasteAnchorObj.rotation.y;
          this.clipboard = rotateClipboardY(this.clipboard);
          this.rebuildPasteGhostMesh();
          this.showToast('Rotated paste preview 90°');
        }
      } else {
        const p = this.pasteAnchorObj.position;
        this.pasteAnchor = {
          x: Math.round(p.x),
          y: Math.max(0, Math.min(this.host.getWorldYMax() - 1, Math.round(p.y))),
          z: Math.round(p.z),
        };
      }
    } else if (this.gizmoTarget === 'symmetry') {
      const p = this.symAnchorObj.position;
      this.symmetryOrigin = {
        x: Math.round(p.x),
        y: Math.max(0, Math.min(this.host.getWorldYMax() - 1, Math.round(p.y))),
        z: Math.round(p.z),
      };
    }
    this.emit();
  }

  public syncGizmoAttachment(): void {
    if (!this.open || this.gizmoTarget === 'none') {
      this.gizmo.detach();
      this.gizmo.enabled = false;
      this.gizmo.getHelper().visible = false;
      return;
    }

    this.gizmo.setSize(this.gizmoSize);
    this.gizmo.setMode(this.gizmoTarget === 'paste' && this.gizmoMode === 'rotate' ? 'rotate' : 'translate');

    let target: THREE.Object3D | null = null;
    if (this.gizmoTarget === 'brush') {
      if (!this.useGizmoBrush) {
        this.brushAnchor = this.getActiveCursorBlock();
        this.useGizmoBrush = true;
      }
      this.brushAnchorObj.position.set(
        this.brushAnchor.x + 0.5,
        this.brushAnchor.y + 0.5,
        this.brushAnchor.z + 0.5
      );
      target = this.brushAnchorObj;
    } else if (this.gizmoTarget === 'pos1') {
      if (!this.pos1) this.pos1 = this.getActiveCursorBlock();
      this.pos1AnchorObj.position.set(this.pos1.x + 0.5, this.pos1.y + 0.5, this.pos1.z + 0.5);
      target = this.pos1AnchorObj;
    } else if (this.gizmoTarget === 'pos2') {
      if (!this.pos2) this.pos2 = this.getActiveCursorBlock();
      this.pos2AnchorObj.position.set(this.pos2.x + 0.5, this.pos2.y + 0.5, this.pos2.z + 0.5);
      target = this.pos2AnchorObj;
    } else if (this.gizmoTarget === 'selection') {
      const b = getSelectionBounds(this.pos1, this.pos2);
      if (!b) {
        const c = this.getActiveCursorBlock();
        this.pos1 = { x: c.x - 2, y: Math.max(1, c.y - 2), z: c.z - 2 };
        this.pos2 = { x: c.x + 2, y: c.y + 2, z: c.z + 2 };
      }
      const nb = getSelectionBounds(this.pos1, this.pos2)!;
      this.selAnchorObj.position.set(
        (nb.minX + nb.maxX + 1) * 0.5,
        (nb.minY + nb.maxY + 1) * 0.5,
        (nb.minZ + nb.maxZ + 1) * 0.5
      );
      target = this.selAnchorObj;
    } else if (this.gizmoTarget === 'paste') {
      if (!this.clipboard) {
        this.gizmo.detach();
        this.gizmo.enabled = false;
        this.gizmo.getHelper().visible = false;
        return;
      }
      if (!this.pasteAnchor) this.pasteAnchor = this.getActiveCursorBlock();
      this.pasteAnchorObj.rotation.set(0, 0, 0);
      this.pasteRotAccumY = 0;
      this.pasteAnchorObj.position.set(
        this.pasteAnchor.x,
        this.pasteAnchor.y,
        this.pasteAnchor.z
      );
      target = this.pasteAnchorObj;
    } else if (this.gizmoTarget === 'symmetry') {
      if (this.symmetry === 'off') this.symmetry = 'x';
      this.symAnchorObj.position.set(
        this.symmetryOrigin.x + 0.5,
        this.symmetryOrigin.y,
        this.symmetryOrigin.z + 0.5
      );
      target = this.symAnchorObj;
    }

    if (target) {
      this.gizmo.attach(target);
      this.gizmo.enabled = true;
      this.gizmo.getHelper().visible = true;
    }
  }

  private refreshAllVisuals(): void {
    this.updateBrushPreviewVisual();
    this.updateSelectionVisuals();
    this.updateLineVisuals();
    this.updatePasteVisuals();
    this.updateSymmetryVisuals();
  }

  private updateBrushPreviewVisual(): void {
    const isBrushTool =
      this.tool === 'brush' ||
      this.tool === 'paint' ||
      this.tool === 'smooth' ||
      this.tool === 'raise' ||
      this.tool === 'lower';
    this.brushPreviewGroup.visible = this.open && isBrushTool;
    if (!this.brushPreviewGroup.visible) return;

    const r = Math.max(1, this.brushRadius);
    const key = `${this.brushShape}:${r}:${this.tool}`;
    if (key !== this.brushPreviewShapeKey) {
      this.brushPreviewShapeKey = key;
      if (this.brushFillMesh) {
        this.brushPreviewGroup.remove(this.brushFillMesh);
        this.brushFillMesh.geometry.dispose();
        (this.brushFillMesh.material as THREE.Material).dispose();
      }
      if (this.brushWireMesh) {
        this.brushPreviewGroup.remove(this.brushWireMesh);
        this.brushWireMesh.geometry.dispose();
        (this.brushWireMesh.material as THREE.Material).dispose();
      }

      let geo: THREE.BufferGeometry;
      if (this.brushShape === 'cube') {
        const s = r * 2 + 1;
        geo = new THREE.BoxGeometry(s, s, s);
      } else if (this.brushShape === 'cylinder') {
        geo = new THREE.CylinderGeometry(r + 0.4, r + 0.4, r * 2 + 1, 20);
      } else if (this.brushShape === 'dome') {
        geo = new THREE.SphereGeometry(r + 0.35, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      } else {
        geo = new THREE.SphereGeometry(r + 0.35, 18, 12);
      }

      const color =
        this.tool === 'paint'
          ? 0x38bdf8
          : this.tool === 'smooth'
            ? 0xa78bfa
            : this.tool === 'raise'
              ? 0x34d399
              : this.tool === 'lower'
                ? 0xfb7185
                : 0xfbbf24;

      this.brushFillMesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      this.brushWireMesh = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 16),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.88 })
      );
      this.brushPreviewGroup.add(this.brushFillMesh, this.brushWireMesh);
    }

    const target = this.getActiveCursorBlock();
    this.brushPreviewGroup.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
  }

  private updateSelectionVisuals(): void {
    const hasAny = Boolean(this.pos1 || this.pos2);
    this.selBoxGroup.visible = this.open && hasAny;
    if (!this.selBoxGroup.visible) return;

    this.pos1Marker.visible = Boolean(this.pos1);
    if (this.pos1) {
      this.pos1Marker.position.set(this.pos1.x + 0.5, this.pos1.y + 0.5, this.pos1.z + 0.5);
    }
    this.pos2Marker.visible = Boolean(this.pos2);
    if (this.pos2) {
      this.pos2Marker.position.set(this.pos2.x + 0.5, this.pos2.y + 0.5, this.pos2.z + 0.5);
    }

    const b = getSelectionBounds(this.pos1, this.pos2);
    this.selBoxWire.visible = Boolean(b);
    this.selBoxFill.visible = Boolean(b);
    if (b) {
      const cx = (b.minX + b.maxX + 1) * 0.5;
      const cy = (b.minY + b.maxY + 1) * 0.5;
      const cz = (b.minZ + b.maxZ + 1) * 0.5;
      this.selBoxWire.position.set(cx, cy, cz);
      this.selBoxWire.scale.set(b.sizeX + 0.04, b.sizeY + 0.04, b.sizeZ + 0.04);
      this.selBoxFill.position.set(cx, cy, cz);
      this.selBoxFill.scale.set(b.sizeX + 0.02, b.sizeY + 0.02, b.sizeZ + 0.02);
    }
  }

  private updateLineVisuals(): void {
    this.lineGroup.visible = this.open && this.tool === 'line' && Boolean(this.lineA || this.lineB);
    if (!this.lineGroup.visible) return;
    this.lineAMarker.visible = Boolean(this.lineA);
    if (this.lineA) {
      this.lineAMarker.position.set(this.lineA.x + 0.5, this.lineA.y + 0.5, this.lineA.z + 0.5);
    }
    const endPt = this.lineB ?? this.hitPos;
    this.lineBMarker.visible = Boolean(endPt);
    if (endPt) {
      this.lineBMarker.position.set(endPt.x + 0.5, endPt.y + 0.5, endPt.z + 0.5);
    }
    if (this.lineSegments) {
      this.lineGroup.remove(this.lineSegments);
      this.lineSegments.geometry.dispose();
      (this.lineSegments.material as THREE.Material).dispose();
      this.lineSegments = null;
    }
    if (this.lineA && endPt) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(this.lineA.x + 0.5, this.lineA.y + 0.5, this.lineA.z + 0.5),
        new THREE.Vector3(endPt.x + 0.5, endPt.y + 0.5, endPt.z + 0.5),
      ]);
      this.lineSegments = new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      this.lineGroup.add(this.lineSegments);
    }
  }

  private rebuildPasteGhostMesh(): void {
    const clip = this.clipboard;
    if (!clip || clip.voxels.length === 0) {
      this.pasteGhostMesh.count = 0;
      this.pasteGhostCount = 0;
      return;
    }
    const stride = clip.voxels.length > MAX_GHOST_INSTANCES
      ? Math.ceil(clip.voxels.length / MAX_GHOST_INSTANCES)
      : 1;
    let idx = 0;
    for (let i = 0; i < clip.voxels.length && idx < MAX_GHOST_INSTANCES; i += stride) {
      const v = clip.voxels[i];
      _tmpMat4.makeTranslation(v.dx + 0.5, v.dy + 0.5, v.dz + 0.5);
      this.pasteGhostMesh.setMatrixAt(idx, _tmpMat4);
      const colorHex =
        (v.itemId ? ITEM_DEFS[v.itemId]?.accentColor : undefined) ??
        BLOCK_DEFS[v.blockId]?.particleColor ??
        '#c084fc';
      _tmpColor.set(colorHex);
      this.pasteGhostMesh.setColorAt(idx, _tmpColor);
      idx++;
    }
    this.pasteGhostMesh.count = idx;
    this.pasteGhostCount = idx;
    this.pasteGhostMesh.instanceMatrix.needsUpdate = true;
    if (this.pasteGhostMesh.instanceColor) {
      this.pasteGhostMesh.instanceColor.needsUpdate = true;
    }
    this.pasteGhostMesh.computeBoundingSphere();
  }

  private updatePasteVisuals(): void {
    const show = this.open && this.tool === 'paste' && Boolean(this.clipboard && this.pasteAnchor);
    this.pasteGroup.visible = show;
    if (!show || !this.clipboard || !this.pasteAnchor) return;
    if (this.pasteGhostCount === 0 && this.clipboard.voxels.length > 0) {
      this.rebuildPasteGhostMesh();
    }
    const a = this.pasteAnchor;
    const c = this.clipboard;
    this.pasteGroup.position.set(a.x, a.y, a.z);
    this.pasteBoxWire.position.set(c.sizeX * 0.5, c.sizeY * 0.5, c.sizeZ * 0.5);
    this.pasteBoxWire.scale.set(c.sizeX + 0.08, c.sizeY + 0.08, c.sizeZ + 0.08);
  }

  private updateSymmetryVisuals(): void {
    this.symGroup.visible = this.open && this.symmetry !== 'off';
    if (!this.symGroup.visible) return;
    this.symGroup.position.set(
      this.symmetryOrigin.x + 0.5,
      this.symmetryOrigin.y,
      this.symmetryOrigin.z + 0.5
    );
    this.symPlaneX.visible = this.symmetry === 'x' || this.symmetry === 'xz';
    this.symPlaneZ.visible = this.symmetry === 'z' || this.symmetry === 'xz';
  }

  // ---- Batch Voxel Edit + Undo / Redo Engine ----
  private applyChanges(changes: BuilderChange[], recordUndo = true): number {
    if (changes.length === 0) return 0;
    let applied = 0;
    for (const c of changes) {
      if (c.y < 0 || c.y >= this.host.getWorldYMax()) continue;
      this.host.setBlock(c.x, c.y, c.z, c.newId, true);
      this.host.setModBlock(c.x, c.y, c.z, c.newMod);
      applied++;
    }
    this.host.flushDirtyChunks();
    if (recordUndo && applied > 0) {
      this.undoStack.push(changes);
      if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
      this.redoStack = [];
    }
    return applied;
  }

  private passesMask(x: number, y: number, z: number, curId: BlockId): boolean {
    if (this.brushMask === 'all') return true;
    if (this.brushMask === 'air') return curId === BlockId.AIR || curId === BlockId.WATER;
    if (this.brushMask === 'solid') return curId !== BlockId.AIR && curId !== BlockId.WATER;
    if (this.brushMask === 'surface') {
      if (curId === BlockId.AIR || curId === BlockId.WATER) return false;
      const above = this.host.getBlock(x, y + 1, z);
      return above === BlockId.AIR || above === BlockId.WATER;
    }
    return true;
  }

  private recordWrite(
    batch: Map<string, BuilderChange>,
    x: number,
    y: number,
    z: number,
    newId: BlockId,
    newMod?: ItemId
  ): void {
    if (y < 0 || y >= this.host.getWorldYMax()) return;
    if (batch.size >= MAX_BATCH_BLOCKS) return;
    const key = `${x},${y},${z}`;
    if (batch.has(key)) return;
    const oldId = this.host.getBlock(x, y, z);
    const oldMod = this.host.getModBlock(x, y, z);
    if (oldId === newId && oldMod === newMod) return;
    batch.set(key, { x, y, z, oldId, oldMod, newId, newMod });
  }

  public undo(): void {
    const last = this.undoStack.pop();
    if (!last || last.length === 0) {
      this.showToast('Nothing to undo');
      return;
    }
    for (let i = last.length - 1; i >= 0; i--) {
      const c = last[i];
      this.host.setBlock(c.x, c.y, c.z, c.oldId, true);
      this.host.setModBlock(c.x, c.y, c.z, c.oldMod);
    }
    this.host.flushDirtyChunks();
    this.redoStack.push(last);
    this.showToast(`Undid ${last.length} blocks`);
    this.emit();
  }

  public redo(): void {
    const next = this.redoStack.pop();
    if (!next || next.length === 0) {
      this.showToast('Nothing to redo');
      return;
    }
    for (const c of next) {
      this.host.setBlock(c.x, c.y, c.z, c.newId, true);
      this.host.setModBlock(c.x, c.y, c.z, c.newMod);
    }
    this.host.flushDirtyChunks();
    this.undoStack.push(next);
    this.showToast(`Redid ${next.length} blocks`);
    this.emit();
  }

  // ---- Sculpt, Paint, Smooth, Raise/Lower, Line ----
  public applyPrimaryActionAtCursor(erase = false): void {
    const c = this.getActiveCursorBlock();
    if (this.tool === 'brush') {
      this.applyBrushAt(c.x, c.y, c.z, erase);
    } else if (this.tool === 'paint') {
      this.applyPaintAt(c.x, c.y, c.z);
    } else if (this.tool === 'smooth') {
      this.applySmoothAt(c.x, c.y, c.z);
    } else if (this.tool === 'raise') {
      this.applyRaiseLowerAt(c.x, c.y, c.z, this.brushStrength);
    } else if (this.tool === 'lower') {
      this.applyRaiseLowerAt(c.x, c.y, c.z, -this.brushStrength);
    } else if (this.tool === 'line') {
      if (!this.lineA) {
        this.lineA = c;
        this.showToast(`Line A set (${c.x}, ${c.y}, ${c.z})`);
      } else {
        this.lineB = c;
        this.commitLine();
      }
    } else if (this.tool === 'select') {
      if (erase) {
        this.pos2 = c;
        this.showToast(`Pos2 set (${c.x}, ${c.y}, ${c.z})`);
      } else {
        this.pos1 = c;
        this.showToast(`Pos1 set (${c.x}, ${c.y}, ${c.z})`);
      }
      this.syncGizmoAttachment();
    } else if (this.tool === 'paste') {
      if (!this.clipboard) {
        this.showToast('Clipboard is empty — copy a selection or load a blueprint');
        return;
      }
      if (!this.pasteAnchor) this.pasteAnchor = c;
      this.stampPaste();
    }
    this.emit();
  }

  private insideBrushShape(dx: number, dy: number, dz: number, r: number, hollow: boolean): boolean {
    if (this.brushShape === 'cube') {
      const m = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      if (m > r) return false;
      return !hollow || m >= r;
    }
    if (this.brushShape === 'cylinder') {
      const d = Math.hypot(dx, dz);
      if (d > r + 0.35 || Math.abs(dy) > r) return false;
      return !hollow || d >= r - 0.65 || Math.abs(dy) === r;
    }
    if (this.brushShape === 'dome') {
      if (dy < 0) return false;
      const d = Math.hypot(dx, dy, dz);
      if (d > r + 0.35) return false;
      return !hollow || d >= r - 0.65 || dy === 0;
    }
    const d = Math.hypot(dx, dy, dz);
    if (d > r + 0.35) return false;
    return !hollow || d >= r - 0.65;
  }

  private fillBrushIntoBatch(
    batch: Map<string, BuilderChange>,
    cx: number,
    cy: number,
    cz: number,
    erase = false
  ): void {
    const r = Math.max(1, Math.min(12, Math.round(this.brushRadius)));
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (!this.insideBrushShape(dx, dy, dz, r, this.brushHollow)) continue;
          const pts = mirrorCoordsForSymmetry(
            cx + dx,
            cy + dy,
            cz + dz,
            this.symmetry,
            this.symmetryOrigin
          );
          for (const p of pts) {
            const cur = this.host.getBlock(p.x, p.y, p.z);
            if (!erase && !this.passesMask(p.x, p.y, p.z, cur)) continue;
            if (erase) {
              this.recordWrite(batch, p.x, p.y, p.z, BlockId.AIR, undefined);
            } else {
              const pick = pickPaletteEntry(this.palette, p.x, p.y, p.z);
              this.recordWrite(batch, p.x, p.y, p.z, pick.blockId, pick.itemId);
            }
          }
        }
      }
    }
  }

  public applyBrushAt(cx: number, cy: number, cz: number, erase = false): void {
    const batch = new Map<string, BuilderChange>();
    this.fillBrushIntoBatch(batch, cx, cy, cz, erase);
    const count = this.applyChanges(Array.from(batch.values()));
    this.showToast(erase ? `Erased ${count} blocks` : `Built ${count} blocks`);
  }

  private fillPaintIntoBatch(
    batch: Map<string, BuilderChange>,
    cx: number,
    cy: number,
    cz: number
  ): void {
    const r = Math.max(1, Math.min(12, Math.round(this.brushRadius)));
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (!this.insideBrushShape(dx, dy, dz, r, false)) continue;
          const pts = mirrorCoordsForSymmetry(
            cx + dx,
            cy + dy,
            cz + dz,
            this.symmetry,
            this.symmetryOrigin
          );
          for (const p of pts) {
            const cur = this.host.getBlock(p.x, p.y, p.z);
            if (cur === BlockId.AIR || cur === BlockId.WATER) continue;
            if (this.brushMask === 'surface') {
              const above = this.host.getBlock(p.x, p.y + 1, p.z);
              if (above !== BlockId.AIR && above !== BlockId.WATER) continue;
            }
            const pick = pickPaletteEntry(this.palette, p.x, p.y, p.z);
            this.recordWrite(batch, p.x, p.y, p.z, pick.blockId, pick.itemId);
          }
        }
      }
    }
  }

  public applyPaintAt(cx: number, cy: number, cz: number): void {
    const batch = new Map<string, BuilderChange>();
    this.fillPaintIntoBatch(batch, cx, cy, cz);
    const count = this.applyChanges(Array.from(batch.values()));
    this.showToast(`Painted ${count} blocks`);
  }

  private getTopSolidY(x: number, z: number, hintY: number): number {
    const maxY = Math.min(this.host.getWorldYMax() - 2, hintY + 14);
    const minY = Math.max(1, hintY - 14);
    for (let y = maxY; y >= minY; y--) {
      const b = this.host.getBlock(x, y, z);
      if (b !== BlockId.AIR && b !== BlockId.WATER) return y;
    }
    return hintY;
  }

  private fillSmoothIntoBatch(
    batch: Map<string, BuilderChange>,
    cx: number,
    cy: number,
    cz: number
  ): void {
    const r = Math.max(1, Math.min(10, Math.round(this.brushRadius)));
    const heights = new Map<string, number>();
    const mats = new Map<string, { id: BlockId; mod?: ItemId }>();
    for (let dx = -r - 1; dx <= r + 1; dx++) {
      for (let dz = -r - 1; dz <= r + 1; dz++) {
        const x = cx + dx;
        const z = cz + dz;
        const hy = this.getTopSolidY(x, z, cy);
        heights.set(`${dx},${dz}`, hy);
        mats.set(`${dx},${dz}`, {
          id: this.host.getBlock(x, hy, z),
          mod: this.host.getModBlock(x, hy, z),
        });
      }
    }
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.hypot(dx, dz) > r + 0.2) continue;
        let sum = 0;
        let n = 0;
        for (let kx = -1; kx <= 1; kx++) {
          for (let kz = -1; kz <= 1; kz++) {
            const v = heights.get(`${dx + kx},${dz + kz}`);
            if (v !== undefined) {
              sum += v;
              n++;
            }
          }
        }
        const oldH = heights.get(`${dx},${dz}`) ?? cy;
        const targetH = Math.round(sum / Math.max(1, n));
        const mat = mats.get(`${dx},${dz}`) ?? { id: BlockId.GRASS };
        const pts = mirrorCoordsForSymmetry(cx + dx, 0, cz + dz, this.symmetry, this.symmetryOrigin);
        for (const p of pts) {
          if (targetH > oldH) {
            for (let y = oldH + 1; y <= targetH; y++) {
              this.recordWrite(batch, p.x, y, p.z, mat.id === BlockId.AIR ? BlockId.DIRT : mat.id, mat.mod);
            }
          } else if (targetH < oldH) {
            for (let y = oldH; y > targetH; y--) {
              this.recordWrite(batch, p.x, y, p.z, BlockId.AIR, undefined);
            }
          }
        }
      }
    }
  }

  public applySmoothAt(cx: number, cy: number, cz: number): void {
    const batch = new Map<string, BuilderChange>();
    this.fillSmoothIntoBatch(batch, cx, cy, cz);
    const count = this.applyChanges(Array.from(batch.values()));
    this.showToast(`Smoothed terrain (${count} changes)`);
  }

  private fillRaiseLowerIntoBatch(
    batch: Map<string, BuilderChange>,
    cx: number,
    cy: number,
    cz: number,
    deltaY: number
  ): void {
    const r = Math.max(1, Math.min(10, Math.round(this.brushRadius)));
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const d = Math.hypot(dx, dz);
        if (d > r + 0.2) continue;
        const falloff = Math.max(0.2, 1 - d / (r + 0.5));
        const step = Math.round(Math.abs(deltaY) * falloff) * Math.sign(deltaY);
        if (step === 0) continue;
        const pts = mirrorCoordsForSymmetry(cx + dx, 0, cz + dz, this.symmetry, this.symmetryOrigin);
        for (const p of pts) {
          const topY = this.getTopSolidY(p.x, p.z, cy);
          const pick = pickPaletteEntry(this.palette, p.x, topY, p.z);
          if (step > 0) {
            for (let y = topY + 1; y <= topY + step; y++) {
              this.recordWrite(batch, p.x, y, p.z, pick.blockId, pick.itemId);
            }
          } else {
            for (let y = topY; y > Math.max(1, topY + step); y--) {
              this.recordWrite(batch, p.x, y, p.z, BlockId.AIR, undefined);
            }
          }
        }
      }
    }
  }

  public applyRaiseLowerAt(cx: number, cy: number, cz: number, deltaY: number): void {
    const batch = new Map<string, BuilderChange>();
    this.fillRaiseLowerIntoBatch(batch, cx, cy, cz, deltaY);
    const count = this.applyChanges(Array.from(batch.values()));
    this.showToast(`${deltaY > 0 ? 'Raised' : 'Lowered'} terrain (${count} changes)`);
  }

  public commitLine(): void {
    if (!this.lineA || !this.lineB) {
      this.showToast('Set Line Point A and Point B first');
      return;
    }
    const a = this.lineA;
    const b = this.lineB;
    const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), Math.abs(b.z - a.z), 1);
    const thick = Math.max(0, Math.min(4, Math.floor(this.brushRadius / 2)));
    const batch = new Map<string, BuilderChange>();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const lx = Math.round(a.x + (b.x - a.x) * t);
      const ly = Math.round(a.y + (b.y - a.y) * t);
      const lz = Math.round(a.z + (b.z - a.z) * t);
      for (let ox = -thick; ox <= thick; ox++) {
        for (let oy = 0; oy <= thick; oy++) {
          for (let oz = -thick; oz <= thick; oz++) {
            const pts = mirrorCoordsForSymmetry(lx + ox, ly + oy, lz + oz, this.symmetry, this.symmetryOrigin);
            for (const p of pts) {
              const pick = pickPaletteEntry(this.palette, p.x, p.y, p.z);
              this.recordWrite(batch, p.x, p.y, p.z, pick.blockId, pick.itemId);
            }
          }
        }
      }
    }
    const count = this.applyChanges(Array.from(batch.values()));
    this.lineA = null;
    this.lineB = null;
    this.showToast(`Built line (${count} blocks)`);
    this.emit();
  }

  // ---- Selection Operations ----
  public setPos1AtCursor(): void {
    const c = this.getActiveCursorBlock();
    this.pos1 = c;
    this.selectionOffset = { x: 0, y: 0, z: 0 };
    this.syncGizmoAttachment();
    this.showToast(`Pos1 set (${c.x}, ${c.y}, ${c.z})`);
    this.emit();
  }

  public setPos2AtCursor(): void {
    const c = this.getActiveCursorBlock();
    this.pos2 = c;
    this.selectionOffset = { x: 0, y: 0, z: 0 };
    this.syncGizmoAttachment();
    this.showToast(`Pos2 set (${c.x}, ${c.y}, ${c.z})`);
    this.emit();
  }

  public selectionFill(mode: 'fill' | 'hollow' | 'walls' | 'outline'): void {
    const b = getSelectionBounds(this.pos1, this.pos2);
    if (!b) {
      this.showToast('Set Pos1 and Pos2 first');
      return;
    }
    const batch = new Map<string, BuilderChange>();
    for (let y = b.minY; y <= b.maxY; y++) {
      for (let x = b.minX; x <= b.maxX; x++) {
        for (let z = b.minZ; z <= b.maxZ; z++) {
          const edgeX = x === b.minX || x === b.maxX;
          const edgeY = y === b.minY || y === b.maxY;
          const edgeZ = z === b.minZ || z === b.maxZ;
          if (mode === 'hollow' && !edgeX && !edgeY && !edgeZ) continue;
          if (mode === 'walls' && !edgeX && !edgeZ) continue;
          if (mode === 'outline' && Number(edgeX) + Number(edgeY) + Number(edgeZ) < 2) continue;

          const cur = this.host.getBlock(x, y, z);
          if (!this.passesMask(x, y, z, cur)) continue;
          const pick = pickPaletteEntry(this.palette, x, y, z);
          this.recordWrite(batch, x, y, z, pick.blockId, pick.itemId);
        }
      }
    }
    const count = this.applyChanges(Array.from(batch.values()));
    this.showToast(`Selection ${mode}: ${count} blocks`);
    this.emit();
  }

  public selectionClear(): void {
    const b = getSelectionBounds(this.pos1, this.pos2);
    if (!b) {
      this.showToast('Set Pos1 and Pos2 first');
      return;
    }
    const batch = new Map<string, BuilderChange>();
    for (let y = b.minY; y <= b.maxY; y++) {
      for (let x = b.minX; x <= b.maxX; x++) {
        for (let z = b.minZ; z <= b.maxZ; z++) {
          this.recordWrite(batch, x, y, z, BlockId.AIR, undefined);
        }
      }
    }
    const count = this.applyChanges(Array.from(batch.values()));
    this.showToast(`Cleared ${count} blocks`);
    this.emit();
  }

  public selectionReplace(): void {
    const b = getSelectionBounds(this.pos1, this.pos2);
    if (!b) {
      this.showToast('Set Pos1 and Pos2 first');
      return;
    }
    const batch = new Map<string, BuilderChange>();
    for (let y = b.minY; y <= b.maxY; y++) {
      for (let x = b.minX; x <= b.maxX; x++) {
        for (let z = b.minZ; z <= b.maxZ; z++) {
          const cur = this.host.getBlock(x, y, z);
          if (this.replaceFromBlockId === 'any_solid') {
            if (cur === BlockId.AIR || cur === BlockId.WATER) continue;
          } else if (cur !== this.replaceFromBlockId) {
            continue;
          }
          const pick = pickPaletteEntry(this.palette, x, y, z);
          this.recordWrite(batch, x, y, z, pick.blockId, pick.itemId);
        }
      }
    }
    const count = this.applyChanges(Array.from(batch.values()));
    this.showToast(`Replaced ${count} blocks`);
    this.emit();
  }

  public selectionCopy(cut = false): void {
    const b = getSelectionBounds(this.pos1, this.pos2);
    if (!b) {
      this.showToast('Set Pos1 and Pos2 first');
      return;
    }
    const voxels: BuilderVoxel[] = [];
    const batch = new Map<string, BuilderChange>();
    for (let y = b.minY; y <= b.maxY; y++) {
      for (let x = b.minX; x <= b.maxX; x++) {
        for (let z = b.minZ; z <= b.maxZ; z++) {
          const id = this.host.getBlock(x, y, z);
          if (id === BlockId.AIR) continue;
          const mod = this.host.getModBlock(x, y, z);
          voxels.push({ dx: x - b.minX, dy: y - b.minY, dz: z - b.minZ, blockId: id, itemId: mod });
          if (cut) this.recordWrite(batch, x, y, z, BlockId.AIR, undefined);
          if (voxels.length >= MAX_BATCH_BLOCKS) break;
        }
      }
    }
    this.clipboard = {
      name: cut ? 'Cut Selection' : 'Copied Selection',
      sizeX: b.sizeX,
      sizeY: b.sizeY,
      sizeZ: b.sizeZ,
      voxels,
    };
    this.pasteAnchor = { x: b.minX, y: b.minY, z: b.minZ };
    this.rebuildPasteGhostMesh();
    if (cut) this.applyChanges(Array.from(batch.values()));
    this.tool = 'paste';
    this.gizmoTarget = 'paste';
    this.syncGizmoAttachment();
    this.showToast(`${cut ? 'Cut' : 'Copied'} ${voxels.length} blocks — drag gizmo & Stamp`);
    this.emit();
  }

  public selectionStack(axis: 'x' | 'y' | 'z', dir: 1 | -1, count: number): void {
    const b = getSelectionBounds(this.pos1, this.pos2);
    if (!b) {
      this.showToast('Set Pos1 and Pos2 first');
      return;
    }
    const reps = Math.max(1, Math.min(16, Math.round(count)));
    const batch = new Map<string, BuilderChange>();
    const ox = axis === 'x' ? b.sizeX * dir : 0;
    const oy = axis === 'y' ? b.sizeY * dir : 0;
    const oz = axis === 'z' ? b.sizeZ * dir : 0;
    for (let y = b.minY; y <= b.maxY; y++) {
      for (let x = b.minX; x <= b.maxX; x++) {
        for (let z = b.minZ; z <= b.maxZ; z++) {
          const id = this.host.getBlock(x, y, z);
          if (id === BlockId.AIR) continue;
          const mod = this.host.getModBlock(x, y, z);
          for (let i = 1; i <= reps; i++) {
            this.recordWrite(batch, x + ox * i, y + oy * i, z + oz * i, id, mod);
          }
        }
      }
    }
    const applied = this.applyChanges(Array.from(batch.values()));
    this.showToast(`Stacked ×${reps} (${applied} blocks)`);
    this.emit();
  }

  public rotatePaste90(): void {
    if (!this.clipboard) return;
    this.clipboard = rotateClipboardY(this.clipboard);
    this.rebuildPasteGhostMesh();
    this.showToast('Rotated 90° Y');
    this.emit();
  }

  public flipPaste(axis: 'x' | 'z'): void {
    if (!this.clipboard) return;
    this.clipboard = axis === 'x' ? flipClipboardX(this.clipboard) : flipClipboardZ(this.clipboard);
    this.rebuildPasteGhostMesh();
    this.showToast(`Flipped along ${axis.toUpperCase()}`);
    this.emit();
  }

  public stampPaste(): void {
    if (!this.clipboard || !this.pasteAnchor) {
      this.showToast('Load a blueprint or copy a selection first');
      return;
    }
    const a = this.pasteAnchor;
    const batch = new Map<string, BuilderChange>();
    for (const v of this.clipboard.voxels) {
      const pts = mirrorCoordsForSymmetry(
        a.x + v.dx,
        a.y + v.dy,
        a.z + v.dz,
        this.symmetry,
        this.symmetryOrigin
      );
      for (const p of pts) {
        this.recordWrite(batch, p.x, p.y, p.z, v.blockId, v.itemId);
      }
    }
    const applied = this.applyChanges(Array.from(batch.values()));
    this.showToast(`Stamped "${this.clipboard.name}" (${applied} blocks)`);
    this.emit();
  }

  public saveSelectionBlueprint(name: string): void {
    const cleanName = name.trim() || 'Untitled Build';
    const b = getSelectionBounds(this.pos1, this.pos2);
    if (!b && !this.clipboard) {
      this.showToast('Select a region or copy first');
      return;
    }
    let clip: BuilderClipboard;
    if (b) {
      const voxels: BuilderVoxel[] = [];
      for (let y = b.minY; y <= b.maxY; y++) {
        for (let x = b.minX; x <= b.maxX; x++) {
          for (let z = b.minZ; z <= b.maxZ; z++) {
            const id = this.host.getBlock(x, y, z);
            if (id === BlockId.AIR) continue;
            const mod = this.host.getModBlock(x, y, z);
            voxels.push({ dx: x - b.minX, dy: y - b.minY, dz: z - b.minZ, blockId: id, itemId: mod });
          }
        }
      }
      clip = { name: cleanName, sizeX: b.sizeX, sizeY: b.sizeY, sizeZ: b.sizeZ, voxels };
    } else {
      clip = { ...this.clipboard!, name: cleanName };
    }
    const bp: BuilderBlueprint = {
      ...clip,
      id: makeBlueprintId(),
      createdAt: Date.now(),
    };
    this.blueprints = [bp, ...this.blueprints];
    saveBuilderBlueprints(this.blueprints);
    this.showToast(`Saved blueprint "${cleanName}" (${bp.voxels.length} blocks)`);
    this.emit();
  }

  public loadBlueprintToPaste(bp: BuilderBlueprint): void {
    this.clipboard = {
      name: bp.name,
      sizeX: bp.sizeX,
      sizeY: bp.sizeY,
      sizeZ: bp.sizeZ,
      voxels: bp.voxels.map((v) => ({ ...v })),
    };
    this.pasteAnchor = this.getActiveCursorBlock();
    this.rebuildPasteGhostMesh();
    this.tool = 'paste';
    this.gizmoTarget = 'paste';
    this.syncGizmoAttachment();
    this.showToast(`Loaded "${bp.name}" — drag gizmo & Stamp`);
    this.emit();
  }

  public deleteBlueprint(id: string): void {
    this.blueprints = this.blueprints.filter((b) => b.id !== id);
    saveBuilderBlueprints(this.blueprints);
    this.showToast('Deleted blueprint');
    this.emit();
  }

  // ---- Simple Setters ----
  public setTool(tool: BuilderTool): void {
    this.tool = tool;
    if (tool === 'select' && this.pos1 && this.pos2) {
      this.gizmoTarget = 'selection';
    } else if (tool === 'paste' && this.clipboard) {
      if (!this.pasteAnchor) this.pasteAnchor = this.getActiveCursorBlock();
      this.gizmoTarget = 'paste';
    } else if (this.gizmoTarget === 'paste' && tool !== 'paste') {
      this.gizmoTarget = 'none';
    }
    this.syncGizmoAttachment();
    this.emit();
  }

  public setFreeCam(active: boolean): void {
    this.freeCam = active;
    this.emit();
  }

  public setInputMode(mode: BuilderInputMode): void {
    this.inputMode = mode;
    this.showToast(
      mode === 'draw'
        ? 'Draw Mode: drag finger on screen to build/paint'
        : 'Look Mode: drag screen to look around',
      1.8
    );
    this.emit();
  }

  public setFlySpeed(speed: number): void {
    this.flySpeed = Math.max(2, Math.min(48, speed));
    this.emit();
  }

  public setBrushShape(shape: BrushShape): void {
    this.brushShape = shape;
    this.emit();
  }

  public setBrushRadius(r: number): void {
    this.brushRadius = Math.max(1, Math.min(12, Math.round(r)));
    this.emit();
  }

  public setBrushHollow(hollow: boolean): void {
    this.brushHollow = hollow;
    this.emit();
  }

  public setBrushMask(mask: BrushMask): void {
    this.brushMask = mask;
    this.emit();
  }

  public setBrushStrength(s: number): void {
    this.brushStrength = Math.max(1, Math.min(6, Math.round(s)));
    this.emit();
  }

  public setSymmetry(mode: SymmetryMode): void {
    this.symmetry = mode;
    if (mode !== 'off') {
      const c = this.getActiveCursorBlock();
      this.symmetryOrigin = { x: c.x, y: c.y, z: c.z };
    }
    this.syncGizmoAttachment();
    this.emit();
  }

  public setGizmoTarget(target: BuilderGizmoTarget): void {
    this.gizmoTarget = target;
    if (target === 'brush') {
      this.useGizmoBrush = true;
    } else {
      this.useGizmoBrush = false;
    }
    this.syncGizmoAttachment();
    this.emit();
  }

  public setGizmoMode(mode: BuilderGizmoMode): void {
    this.gizmoMode = mode;
    this.syncGizmoAttachment();
    this.emit();
  }

  public setGizmoSize(size: number): void {
    this.gizmoSize = Math.max(0.6, Math.min(2.2, size));
    this.gizmo.setSize(this.gizmoSize);
    this.emit();
  }

  public setPrimaryBlock(blockId: BlockId, itemId?: ItemId): void {
    this.palette = [{ blockId, itemId, weight: 100 }];
    this.emit();
  }

  public togglePaletteBlock(blockId: BlockId, itemId?: ItemId): void {
    const idx = this.palette.findIndex(
      (p) => p.blockId === blockId && (p.itemId ?? '') === (itemId ?? '')
    );
    if (idx >= 0) {
      if (this.palette.length > 1) {
        this.palette = this.palette.filter((_, i) => i !== idx);
      }
    } else {
      this.palette = [...this.palette, { blockId, itemId, weight: 50 }];
    }
    this.emit();
  }

  public setPaletteWeight(idx: number, weight: number): void {
    this.palette = this.palette.map((p, i) =>
      i === idx ? { ...p, weight: Math.max(5, Math.min(100, Math.round(weight))) } : p
    );
    this.emit();
  }

  public setReplaceFrom(v: BlockId | 'any_solid'): void {
    this.replaceFromBlockId = v;
    this.emit();
  }

  public teleportPlayerHere(): void {
    const p = this.host.getFreeCamPos();
    this.host.teleportPlayerTo(p.x, p.y, p.z);
    this.showToast('Teleported player to FreeCam');
  }

  public emit(): void {
    if (!this.listener) return;
    const cp = this.host.camera.position;
    this.listener({
      open: this.open,
      freeCam: this.freeCam,
      inputMode: this.inputMode,
      flySpeed: this.flySpeed,
      tool: this.tool,
      brushShape: this.brushShape,
      brushRadius: this.brushRadius,
      brushHollow: this.brushHollow,
      brushMask: this.brushMask,
      brushStrength: this.brushStrength,
      palette: this.palette.map((p) => ({ ...p })),
      replaceFromBlockId: this.replaceFromBlockId,
      symmetry: this.symmetry,
      symmetryOrigin: { ...this.symmetryOrigin },
      gizmoTarget: this.gizmoTarget,
      gizmoMode: this.gizmoMode,
      gizmoSize: this.gizmoSize,
      camPos: { x: cp.x, y: cp.y, z: cp.z },
      hitPos: this.hitPos ? { ...this.hitPos } : null,
      brushAnchor: { ...this.brushAnchor },
      useGizmoBrush: this.useGizmoBrush,
      lineA: this.lineA ? { ...this.lineA } : null,
      lineB: this.lineB ? { ...this.lineB } : null,
      pos1: this.pos1 ? { ...this.pos1 } : null,
      pos2: this.pos2 ? { ...this.pos2 } : null,
      selectionOffset: { ...this.selectionOffset },
      pasteAnchor: this.pasteAnchor ? { ...this.pasteAnchor } : null,
      clipboard: this.clipboard
        ? {
            name: this.clipboard.name,
            sizeX: this.clipboard.sizeX,
            sizeY: this.clipboard.sizeY,
            sizeZ: this.clipboard.sizeZ,
            count: this.clipboard.voxels.length,
          }
        : null,
      blueprints: this.blueprints,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      toast: this.toast,
    });
  }

  public dispose(): void {
    this.gizmo.detach();
    this.gizmo.dispose();
    this.host.scene.remove(this.gizmo.getHelper());
    this.host.scene.remove(this.rootGroup);
    this.host.scene.remove(this.brushAnchorObj);
    this.host.scene.remove(this.pos1AnchorObj);
    this.host.scene.remove(this.pos2AnchorObj);
    this.host.scene.remove(this.selAnchorObj);
    this.host.scene.remove(this.pasteAnchorObj);
    this.host.scene.remove(this.symAnchorObj);
    this.rootGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    });
  }
}
