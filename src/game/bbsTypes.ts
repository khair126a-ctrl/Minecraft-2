import { BlockId, ChallengeGoals, ItemId } from './types';

export type BbsSkinPreset = 'steve' | 'herobrine' | 'builder' | 'shadow' | 'crimson' | 'custom';

export type BbsEmotePreset =
  | 'stand'
  | 'wave'
  | 'sit'
  | 'crouch'
  | 'salute'
  | 'hero'
  | 'point'
  | 'lie'
  | 'tpose';

export type BbsCameraInterp = 'catmull' | 'linear' | 'ease' | 'step';

export type BbsAspectGuide = 'none' | 'thirds' | '16:9' | '2.39:1';

export type BbsTab = 'projects' | 'actors' | 'props' | 'model' | 'animation' | 'camera';

export type BbsBoneId = 'head' | 'torso' | 'rightArm' | 'leftArm' | 'rightLeg' | 'leftLeg';

export type BbsGizmoMode = 'rotate' | 'translate' | 'scale';

export const BBS_BONE_LIST: Array<{ id: BbsBoneId; label: string }> = [
  { id: 'head', label: 'Head' },
  { id: 'torso', label: 'Torso' },
  { id: 'rightArm', label: 'R Arm' },
  { id: 'leftArm', label: 'L Arm' },
  { id: 'rightLeg', label: 'R Leg' },
  { id: 'leftLeg', label: 'L Leg' },
];

export interface BbsBonePose {
  bodyY: number; // vertical offset in blocks (-0.9..1.2)
  bodyPitch: number; // whole-body radians (e.g. lie down)
  bodyYaw: number; // extra local yaw radians
  torsoPitch?: number; // waist-bend forward/back radians (negative = forward crouch lean)
  torsoYaw?: number;
  torsoRoll?: number;
  bonePos?: Partial<Record<BbsBoneId, [number, number, number]>>;
  boneScale?: Partial<Record<BbsBoneId, [number, number, number]>>;
  headYaw: number;
  headPitch: number;
  headRoll: number;
  rArmX: number;
  rArmY: number;
  rArmZ: number;
  lArmX: number;
  lArmY: number;
  lArmZ: number;
  rLegX: number;
  rLegZ: number;
  lLegX: number;
  lLegZ: number;
}

export interface BbsPoseKeyframe {
  id: string;
  time: number; // seconds
  pose: BbsBonePose;
}

export interface BbsReplayFrame {
  t: number; // seconds from start of clip
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  horizSpeed: number;
  onGround: boolean;
  inWater: boolean;
  sprinting: boolean;
  crouching: boolean;
  flying?: boolean;
  swinging: boolean;
  heldItemId: ItemId | null;
}

export interface BbsBlockEvent {
  t: number; // seconds from start of clip
  action: 'break' | 'place';
  x: number;
  y: number;
  z: number;
  prevBlockId: BlockId;
  nextBlockId: BlockId;
}

export interface BbsDropEvent {
  t: number; // seconds from start of clip
  itemId: ItemId;
  count: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export interface BbsReplayClip {
  id: string;
  name: string;
  duration: number;
  createdAt: number;
  frames: BbsReplayFrame[];
  blockEvents?: BbsBlockEvent[];
  dropEvents?: BbsDropEvent[];
}

export interface BbsActor {
  id: string;
  name: string;
  skin: BbsSkinPreset;
  customSkinDataUrl?: string;
  scale: number;
  visible: boolean;
  // Static transform when not playing a replay
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  heldItemId: ItemId | null;
  wearArmor: boolean;
  emote: BbsEmotePreset;
  useCustomPose: boolean;
  customPose: BbsBonePose;
  poseKeyframes: BbsPoseKeyframe[];
  replayId: string | null;
  replayOffset: number; // start delay seconds
  replayLoop: boolean;
  damageable?: boolean;
}

export type BbsPropKind = 'cube' | 'plane';

export type BbsPropTextureSource = 'block' | 'custom' | 'color';

export interface BbsPropKeyframe {
  id: string;
  time: number;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
}

export interface BbsProp {
  id: string;
  name: string;
  kind: BbsPropKind;
  visible: boolean;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
  color: string;
  textureSource: BbsPropTextureSource;
  blockId?: BlockId;
  customTextureDataUrl?: string;
  keyframes: BbsPropKeyframe[];
}

export interface BbsCameraKeyframe {
  id: string;
  time: number; // seconds
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number; // radians
  fov: number; // degrees
}

export interface BbsProject {
  id: string;
  name: string;
  worldId?: string;
  worldSeed: number;
  createdAt: number;
  updatedAt: number;
  duration: number; // seconds
  fps: number;
  loop: boolean;
  cameraInterp: BbsCameraInterp;
  useCameraPath: boolean;
  aspectGuide: BbsAspectGuide;
  overrideTimeOfDay: boolean;
  timeOfDay: number; // 0..1 day progress
  actors: BbsActor[];
  props?: BbsProp[];
  replays: BbsReplayClip[];
  cameraKeyframes: BbsCameraKeyframe[];
}

export interface RenderedVideoResult {
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  label: string;
  isFallbackWebm: boolean;
  blob: Blob;
}

export interface Bm2FilmBundle {
  format: 'minecraft2-bm2';
  version: 1;
  savedAt: number;
  world: {
    id: string;
    name: string;
    seed: number;
    playerPos: [number, number, number];
    yaw: number;
    pitch: number;
    dayElapsed: number;
    endlessMode: boolean;
    goals: ChallengeGoals;
    selectedHotbarIndex: number;
    hotbar: Array<{ itemId: string; count: number } | null>;
    bag: Array<{ itemId: string; count: number } | null>;
    armor?: Array<{ itemId: string; count: number } | null>;
    chestInventories?: Array<{ key: string; slots: Array<{ itemId: string; count: number } | null> }>;
    bedFacings?: Array<{ key: string; dir: number }>;
    modifiedChunks: Array<{ key: string; dataBase64: string }>;
    isFlying?: boolean;
    canFly?: boolean;
    povMode?: string;
  };
  project: BbsProject;
  studio?: {
    playhead: number;
    freeCam: boolean;
    freeCamPos: [number, number, number];
    cameraRoll: number;
    cameraFov: number;
  };
}

export interface BbsStudioSnapshot {
  open: boolean;
  activeTab: BbsTab;
  drawerExpanded: boolean;
  hideUi: boolean;
  recordingReplay: boolean;
  recordingActorId: string | null;
  recordingElapsed: number;
  recordingVideo: boolean;
  renderProgress?: number;
  renderFormatLabel?: string;
  playing: boolean;
  playhead: number;
  playbackSpeed: number;
  freeCam: boolean;
  cameraRoll: number;
  cameraFov: number;
  selectedActorId: string | null;
  selectedPropId: string | null;
  selectedBone: BbsBoneId;
  gizmoMode: BbsGizmoMode;
  selectedKeyframeId: string | null;
  hasLoadedDb: boolean;
  projects: Array<{ id: string; name: string; actorCount: number; replayCount: number; keyframeCount: number; duration: number; updatedAt: number }>;
  activeProject: BbsProject;
  showPathPreview: boolean;
}

export const DEFAULT_BONE_POSE: BbsBonePose = {
  bodyY: 0,
  bodyPitch: 0,
  bodyYaw: 0,
  torsoPitch: 0,
  headYaw: 0,
  headPitch: 0,
  headRoll: 0,
  rArmX: 0,
  rArmY: 0,
  rArmZ: 0.04,
  lArmX: 0,
  lArmY: 0,
  lArmZ: -0.04,
  rLegX: 0,
  rLegZ: 0,
  lLegX: 0,
  lLegZ: 0,
};

export const BBS_POSE_PRESETS: Record<BbsEmotePreset, { label: string; pose: BbsBonePose }> = {
  stand: {
    label: 'Stand',
    pose: { ...DEFAULT_BONE_POSE },
  },
  wave: {
    label: 'Wave',
    pose: {
      ...DEFAULT_BONE_POSE,
      headPitch: -0.08,
      headRoll: 0.08,
      rArmX: 0.15,
      rArmZ: 2.55,
      lArmX: -0.08,
      lArmZ: -0.14,
    },
  },
  sit: {
    label: 'Sit',
    pose: {
      ...DEFAULT_BONE_POSE,
      bodyY: -0.62,
      rLegX: 1.45,
      lLegX: 1.45,
      rLegZ: 0.12,
      lLegZ: -0.12,
      rArmX: 0.35,
      lArmX: 0.35,
      rArmZ: 0.18,
      lArmZ: -0.18,
    },
  },
  crouch: {
    label: 'Crouch',
    pose: {
      ...DEFAULT_BONE_POSE,
      bodyY: 0,
      bodyPitch: 0,
      torsoPitch: -0.5,
      headPitch: 0.48,
      rArmX: 0.64,
      lArmX: 0.64,
      rArmZ: 0.08,
      lArmZ: -0.08,
      rLegX: 0.06,
      lLegX: -0.06,
    },
  },
  salute: {
    label: 'Salute',
    pose: {
      ...DEFAULT_BONE_POSE,
      headPitch: -0.05,
      rArmX: 2.15,
      rArmY: -0.4,
      rArmZ: -0.45,
      lArmZ: -0.05,
    },
  },
  hero: {
    label: 'Hero',
    pose: {
      ...DEFAULT_BONE_POSE,
      bodyPitch: 0,
      torsoPitch: 0.06,
      headYaw: -0.18,
      headPitch: -0.15,
      rArmX: 0.38,
      rArmZ: 0.48,
      lArmX: -0.22,
      lArmZ: -0.35,
      rLegX: 0.28,
      lLegX: -0.28,
    },
  },
  point: {
    label: 'Point',
    pose: {
      ...DEFAULT_BONE_POSE,
      headPitch: -0.06,
      rArmX: 1.56,
      rArmY: 0,
      rArmZ: 0.02,
      lArmX: -0.18,
      lArmZ: -0.15,
    },
  },
  lie: {
    label: 'Lie Down',
    pose: {
      ...DEFAULT_BONE_POSE,
      bodyY: -0.58,
      bodyPitch: -Math.PI / 2,
      headPitch: 0,
      rArmZ: 0.25,
      lArmZ: -0.25,
    },
  },
  tpose: {
    label: 'T-Pose',
    pose: {
      ...DEFAULT_BONE_POSE,
      rArmZ: Math.PI / 2,
      lArmZ: -Math.PI / 2,
    },
  },
};

export const BBS_SKIN_PRESETS: Array<{ id: BbsSkinPreset; label: string; swatch: string }> = [
  { id: 'steve', label: 'Steve', swatch: '#00AAAA' },
  { id: 'herobrine', label: 'Herobrine', swatch: '#F5F5F5' },
  { id: 'builder', label: 'Builder', swatch: '#D97B29' },
  { id: 'shadow', label: 'Shadow', swatch: '#2A2F3A' },
  { id: 'crimson', label: 'Crimson', swatch: '#B32E3A' },
  { id: 'custom', label: 'PNG', swatch: '#5B9A47' },
];

export const BBS_HELD_ITEMS: Array<{ id: ItemId | null; label: string }> = [
  { id: null, label: 'None' },
  { id: 'diamond_pickaxe', label: 'Diamond Pickaxe' },
  { id: 'stone_pickaxe', label: 'Stone Pickaxe' },
  { id: 'wood_pickaxe', label: 'Wood Pickaxe' },
  { id: 'diamond_axe', label: 'Diamond Axe' },
  { id: 'torch', label: 'Torch' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'oak_log', label: 'Oak Log' },
  { id: 'oak_planks', label: 'Oak Planks' },
  { id: 'crafting_table', label: 'Craft Table' },
  { id: 'white_wool', label: 'White Wool' },
];

export const BBS_PROP_BLOCK_PRESETS: Array<{ id: BlockId; label: string }> = [
  { id: BlockId.GRASS, label: 'Grass' },
  { id: BlockId.DIRT, label: 'Dirt' },
  { id: BlockId.STONE, label: 'Stone' },
  { id: BlockId.COBBLESTONE, label: 'Cobble' },
  { id: BlockId.OAK_PLANKS, label: 'Oak Planks' },
  { id: BlockId.OAK_LOG, label: 'Oak Log' },
  { id: BlockId.CHERRY_PLANKS, label: 'Cherry' },
  { id: BlockId.CHERRY_LOG, label: 'Cherry Log' },
  { id: BlockId.BIRCH_PLANKS, label: 'Birch' },
  { id: BlockId.SPRUCE_PLANKS, label: 'Spruce' },
  { id: BlockId.DARK_OAK_PLANKS, label: 'Dark Oak' },
  { id: BlockId.GLASS, label: 'Glass' },
  { id: BlockId.BRICKS, label: 'Bricks' },
  { id: BlockId.STONE_BRICKS, label: 'Stone Brick' },
  { id: BlockId.GOLD_BLOCK, label: 'Gold' },
  { id: BlockId.DIAMOND_BLOCK, label: 'Diamond' },
  { id: BlockId.EMERALD_BLOCK, label: 'Emerald' },
  { id: BlockId.IRON_BLOCK, label: 'Iron' },
  { id: BlockId.LAPIS_BLOCK, label: 'Lapis' },
  { id: BlockId.REDSTONE_BLOCK, label: 'Redstone' },
  { id: BlockId.COPPER_BLOCK, label: 'Copper' },
  { id: BlockId.OBSIDIAN, label: 'Obsidian' },
  { id: BlockId.QUARTZ_BLOCK, label: 'Quartz' },
  { id: BlockId.AMETHYST_BLOCK, label: 'Amethyst' },
  { id: BlockId.BOOKSHELF, label: 'Bookshelf' },
  { id: BlockId.CRAFTING_TABLE, label: 'Crafting' },
  { id: BlockId.HAY_BALE, label: 'Hay Bale' },
  { id: BlockId.MELON, label: 'Melon' },
  { id: BlockId.PUMPKIN, label: 'Pumpkin' },
  { id: BlockId.JACK_O_LANTERN, label: 'Jack o L.' },
  { id: BlockId.GLOWSTONE, label: 'Glowstone' },
  { id: BlockId.SAND, label: 'Sand' },
  { id: BlockId.SANDSTONE, label: 'Sandstone' },
  { id: BlockId.SNOW, label: 'Snow' },
  { id: BlockId.ICE, label: 'Ice' },
  { id: BlockId.NETHERRACK, label: 'Netherrack' },
  { id: BlockId.NETHER_BRICKS, label: 'Nether Brk' },
  { id: BlockId.WHITE_WOOL, label: 'Wool' },
  { id: BlockId.TERRACOTTA, label: 'Terracotta' },
  { id: BlockId.BLUE_LEAVES, label: 'Blue Leaf' },
];

export function makeBbsId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function createEmptyProject(name: string, worldSeed: number, worldId = ''): BbsProject {
  const now = Date.now();
  return {
    id: makeBbsId('proj'),
    name,
    worldId,
    worldSeed,
    createdAt: now,
    updatedAt: now,
    duration: 12,
    fps: 30,
    loop: true,
    cameraInterp: 'catmull',
    useCameraPath: false,
    aspectGuide: 'none',
    overrideTimeOfDay: false,
    timeOfDay: 0.28,
    actors: [],
    props: [],
    replays: [],
    cameraKeyframes: [],
  };
}

export function lerpAngleRad(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function lerpBonePose(a: BbsBonePose, b: BbsBonePose, t: number): BbsBonePose {
  const fin = (v: number | undefined, fb = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
  const l = (x: number | undefined, y: number | undefined, fb = 0) => {
    const a0 = fin(x, fb);
    const b0 = fin(y, fb);
    return a0 + (b0 - a0) * t;
  };
  const la = (x: number | undefined, y: number | undefined) => lerpAngleRad(fin(x, 0), fin(y, 0), t);
  const bonePos: Partial<Record<BbsBoneId, [number, number, number]>> = {};
  const boneScale: Partial<Record<BbsBoneId, [number, number, number]>> = {};
  for (const { id } of BBS_BONE_LIST) {
    const pa = a.bonePos?.[id];
    const pb = b.bonePos?.[id];
    if (pa || pb) {
      const x0 = fin(pa?.[0], 0), y0 = fin(pa?.[1], 0), z0 = fin(pa?.[2], 0);
      const x1 = fin(pb?.[0], 0), y1 = fin(pb?.[1], 0), z1 = fin(pb?.[2], 0);
      bonePos[id] = [l(x0, x1), l(y0, y1), l(z0, z1)];
    }
    const sa = a.boneScale?.[id];
    const sb = b.boneScale?.[id];
    if (sa || sb) {
      const x0 = Math.max(0.05, fin(sa?.[0], 1)), y0 = Math.max(0.05, fin(sa?.[1], 1)), z0 = Math.max(0.05, fin(sa?.[2], 1));
      const x1 = Math.max(0.05, fin(sb?.[0], 1)), y1 = Math.max(0.05, fin(sb?.[1], 1)), z1 = Math.max(0.05, fin(sb?.[2], 1));
      boneScale[id] = [l(x0, x1, 1), l(y0, y1, 1), l(z0, z1, 1)];
    }
  }
  return {
    bodyY: l(a.bodyY, b.bodyY),
    bodyPitch: l(a.bodyPitch, b.bodyPitch),
    bodyYaw: la(a.bodyYaw, b.bodyYaw),
    torsoPitch: l(a.torsoPitch, b.torsoPitch),
    torsoYaw: la(a.torsoYaw, b.torsoYaw),
    torsoRoll: l(a.torsoRoll, b.torsoRoll),
    bonePos: Object.keys(bonePos).length > 0 ? bonePos : undefined,
    boneScale: Object.keys(boneScale).length > 0 ? boneScale : undefined,
    headYaw: la(a.headYaw, b.headYaw),
    headPitch: l(a.headPitch, b.headPitch),
    headRoll: l(a.headRoll, b.headRoll),
    rArmX: l(a.rArmX, b.rArmX),
    rArmY: l(a.rArmY, b.rArmY),
    rArmZ: l(a.rArmZ, b.rArmZ),
    lArmX: l(a.lArmX, b.lArmX),
    lArmY: l(a.lArmY, b.lArmY),
    lArmZ: l(a.lArmZ, b.lArmZ),
    rLegX: l(a.rLegX, b.rLegX),
    rLegZ: l(a.rLegZ, b.rLegZ),
    lLegX: l(a.lLegX, b.lLegX),
    lLegZ: l(a.lLegZ, b.lLegZ),
  };
}

export function samplePoseKeyframes(
  keyframes: BbsPoseKeyframe[],
  time: number,
  fallback: BbsBonePose
): BbsBonePose {
  if (!keyframes || keyframes.length === 0) return fallback;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  if (time <= sorted[0].time) return sorted[0].pose;
  if (time >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].pose;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = Math.max(0.0001, b.time - a.time);
      const u = (time - a.time) / span;
      const smooth = u * u * (3 - 2 * u);
      return lerpBonePose(a.pose, b.pose, smooth);
    }
  }
  return fallback;
}

export interface SampledPropTransform {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
}

export function samplePropKeyframes(
  keyframes: BbsPropKeyframe[],
  time: number,
  fallback: SampledPropTransform
): SampledPropTransform {
  if (!keyframes || keyframes.length === 0) return fallback;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  const pick = (k: BbsPropKeyframe): SampledPropTransform => ({
    x: k.x,
    y: k.y,
    z: k.z,
    rx: k.rx,
    ry: k.ry,
    rz: k.rz,
    sx: k.sx,
    sy: k.sy,
    sz: k.sz,
  });
  if (time <= sorted[0].time) return pick(sorted[0]);
  if (time >= sorted[sorted.length - 1].time) return pick(sorted[sorted.length - 1]);
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = Math.max(0.0001, b.time - a.time);
      const u = (time - a.time) / span;
      const s = u * u * (3 - 2 * u);
      const l = (p: number, q: number) => p + (q - p) * s;
      return {
        x: l(a.x, b.x),
        y: l(a.y, b.y),
        z: l(a.z, b.z),
        rx: lerpAngleRad(a.rx, b.rx, s),
        ry: lerpAngleRad(a.ry, b.ry, s),
        rz: lerpAngleRad(a.rz, b.rz, s),
        sx: l(a.sx, b.sx),
        sy: l(a.sy, b.sy),
        sz: l(a.sz, b.sz),
      };
    }
  }
  return fallback;
}
