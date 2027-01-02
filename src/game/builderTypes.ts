import { BLOCK_DEFS, BlockId, ITEM_DEFS, ItemId } from './types';

export type BuilderTool =
  | 'brush'
  | 'paint'
  | 'smooth'
  | 'raise'
  | 'lower'
  | 'line'
  | 'select'
  | 'paste';

export type BrushShape = 'sphere' | 'cube' | 'cylinder' | 'dome';
export type BrushMask = 'all' | 'air' | 'solid' | 'surface';
export type SymmetryMode = 'off' | 'x' | 'z' | 'xz';
export type BuilderGizmoTarget =
  | 'none'
  | 'brush'
  | 'pos1'
  | 'pos2'
  | 'selection'
  | 'paste'
  | 'symmetry';
export type BuilderGizmoMode = 'translate' | 'rotate';
export type BuilderInputMode = 'look' | 'draw';

export interface Vec3Int {
  x: number;
  y: number;
  z: number;
}

export interface BuilderPaletteEntry {
  blockId: BlockId;
  itemId?: ItemId;
  weight: number;
}

export interface BuilderVoxel {
  dx: number;
  dy: number;
  dz: number;
  blockId: BlockId;
  itemId?: ItemId;
}

export interface BuilderClipboard {
  name: string;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  voxels: BuilderVoxel[];
}

export interface BuilderBlueprint extends BuilderClipboard {
  id: string;
  createdAt: number;
}

export interface BuilderChange {
  x: number;
  y: number;
  z: number;
  oldId: BlockId;
  oldMod?: ItemId;
  newId: BlockId;
  newMod?: ItemId;
}

export interface BuilderSnapshot {
  open: boolean;
  freeCam: boolean;
  inputMode: BuilderInputMode;
  flySpeed: number;
  tool: BuilderTool;
  brushShape: BrushShape;
  brushRadius: number;
  brushHollow: boolean;
  brushMask: BrushMask;
  brushStrength: number;
  palette: BuilderPaletteEntry[];
  replaceFromBlockId: BlockId | 'any_solid';
  symmetry: SymmetryMode;
  symmetryOrigin: Vec3Int;
  gizmoTarget: BuilderGizmoTarget;
  gizmoMode: BuilderGizmoMode;
  gizmoSize: number;
  camPos: { x: number; y: number; z: number };
  hitPos: Vec3Int | null;
  brushAnchor: Vec3Int;
  useGizmoBrush: boolean;
  lineA: Vec3Int | null;
  lineB: Vec3Int | null;
  pos1: Vec3Int | null;
  pos2: Vec3Int | null;
  selectionOffset: Vec3Int;
  pasteAnchor: Vec3Int | null;
  clipboard: { name: string; sizeX: number; sizeY: number; sizeZ: number; count: number } | null;
  blueprints: BuilderBlueprint[];
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  toast: string | null;
}

export interface BuilderBlockChoice {
  key: string;
  blockId: BlockId;
  itemId: ItemId;
  name: string;
  isMod: boolean;
  color: string;
}

const BLUEPRINTS_KEY = 'minecraft_builder_blueprints_v1';

export function makeBlueprintId(): string {
  return `bp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function loadBuilderBlueprints(): BuilderBlueprint[] {
  try {
    const raw = window.localStorage.getItem(BLUEPRINTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b): b is BuilderBlueprint =>
        b &&
        typeof b.id === 'string' &&
        typeof b.name === 'string' &&
        typeof b.sizeX === 'number' &&
        typeof b.sizeY === 'number' &&
        typeof b.sizeZ === 'number' &&
        Array.isArray(b.voxels)
    );
  } catch {
    return [];
  }
}

export function saveBuilderBlueprints(list: BuilderBlueprint[]): void {
  try {
    window.localStorage.setItem(BLUEPRINTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function listAllBuilderBlocks(): BuilderBlockChoice[] {
  const seenBlocks = new Set<BlockId>();
  const out: BuilderBlockChoice[] = [];

  // First include all placeable items (including custom mod blocks!)
  for (const rawId of Object.keys(ITEM_DEFS)) {
    const itemId = rawId as ItemId;
    const def = ITEM_DEFS[itemId];
    if (!def || def.placeBlock === undefined) continue;
    const bid = def.placeBlock;
    if (bid === BlockId.AIR || bid === BlockId.BED_HEAD) continue;
    const isMod = Boolean(def.isModEntry && def.modKind === 'block');
    if (!isMod) {
      if (seenBlocks.has(bid)) continue;
      seenBlocks.add(bid);
    }
    const bdef = BLOCK_DEFS[bid];
    out.push({
      key: isMod ? `mod:${itemId}` : `van:${bid}`,
      blockId: bid,
      itemId,
      name: def.name || bdef?.name || `Block ${bid}`,
      isMod,
      color: def.accentColor || bdef?.particleColor || '#94a3b8',
    });
  }

  // Sort: custom mod blocks first, then alphabetically
  out.sort((a, b) => {
    if (a.isMod !== b.isMod) return a.isMod ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return out;
}

export function pickPaletteEntry(
  palette: BuilderPaletteEntry[],
  seedX: number,
  seedY: number,
  seedZ: number
): BuilderPaletteEntry {
  if (palette.length === 0) return { blockId: BlockId.STONE, weight: 100 };
  if (palette.length === 1) return palette[0];
  let total = 0;
  for (const p of palette) total += Math.max(0.01, p.weight);
  // Deterministic spatial hash so blends feel organic and repeatable
  let h = (Math.imul(seedX, 374761393) + Math.imul(seedY, 668265263) + Math.imul(seedZ, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  const r = (((h ^ (h >>> 16)) >>> 0) / 4294967296) * total;
  let acc = 0;
  for (const p of palette) {
    acc += Math.max(0.01, p.weight);
    if (r <= acc) return p;
  }
  return palette[0];
}

export function rotateClipboardY(clip: BuilderClipboard): BuilderClipboard {
  const newSizeX = clip.sizeZ;
  const newSizeZ = clip.sizeX;
  return {
    name: clip.name,
    sizeX: newSizeX,
    sizeY: clip.sizeY,
    sizeZ: newSizeZ,
    voxels: clip.voxels.map((v) => ({
      ...v,
      dx: clip.sizeZ - 1 - v.dz,
      dz: v.dx,
    })),
  };
}

export function flipClipboardX(clip: BuilderClipboard): BuilderClipboard {
  return {
    ...clip,
    voxels: clip.voxels.map((v) => ({
      ...v,
      dx: clip.sizeX - 1 - v.dx,
    })),
  };
}

export function flipClipboardZ(clip: BuilderClipboard): BuilderClipboard {
  return {
    ...clip,
    voxels: clip.voxels.map((v) => ({
      ...v,
      dz: clip.sizeZ - 1 - v.dz,
    })),
  };
}

export function mirrorCoordsForSymmetry(
  x: number,
  y: number,
  z: number,
  mode: SymmetryMode,
  origin: Vec3Int
): Vec3Int[] {
  const pts: Vec3Int[] = [{ x, y, z }];
  if (mode === 'off') return pts;
  const mx = origin.x * 2 - x;
  const mz = origin.z * 2 - z;
  const addUnique = (nx: number, ny: number, nz: number) => {
    if (!pts.some((p) => p.x === nx && p.y === ny && p.z === nz)) {
      pts.push({ x: nx, y: ny, z: nz });
    }
  };
  if (mode === 'x' || mode === 'xz') addUnique(mx, y, z);
  if (mode === 'z' || mode === 'xz') addUnique(x, y, mz);
  if (mode === 'xz') addUnique(mx, y, mz);
  return pts;
}

export function getSelectionBounds(pos1: Vec3Int | null, pos2: Vec3Int | null): {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
} | null {
  if (!pos1 || !pos2) return null;
  const minX = Math.min(pos1.x, pos2.x);
  const maxX = Math.max(pos1.x, pos2.x);
  const minY = Math.min(pos1.y, pos2.y);
  const maxY = Math.max(pos1.y, pos2.y);
  const minZ = Math.min(pos1.z, pos2.z);
  const maxZ = Math.max(pos1.z, pos2.z);
  return {
    minX,
    minY,
    minZ,
    maxX,
    maxY,
    maxZ,
    sizeX: maxX - minX + 1,
    sizeY: maxY - minY + 1,
    sizeZ: maxZ - minZ + 1,
  };
}
