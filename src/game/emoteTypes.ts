import { BbsBoneId, BbsBonePose, DEFAULT_BONE_POSE, lerpAngleRad, lerpBonePose } from './bbsTypes';
import { BlockId, ItemId } from './types';

export interface M2eBoneKeyframe {
  id: string;
  time: number; // seconds (unlimited length)
  pose: BbsBonePose;
}

export interface M2ePropKeyframe {
  id: string;
  time: number;
  px: number;
  py: number;
  pz: number;
  rx: number; // radians
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
}

export type M2eAttachBone = BbsBoneId | 'root';

export interface M2ePropTrack {
  id: string;
  name: string;
  kind: 'block' | 'item' | 'cube' | 'pyramid';
  blockId?: BlockId;
  itemId?: ItemId;
  catalogId?: string;
  color: string;
  parentBone: M2eAttachBone;
  px: number;
  py: number;
  pz: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
  keyframes: M2ePropKeyframe[];
}

export type EmoteFormatMode = 'idle' | 'running';

export interface M2eEmote {
  format: 'm2e';
  version: 1;
  id: string;
  name: string;
  duration: number; // seconds (unlimited >= 0.01)
  loop: boolean;
  /** 'idle' = player must stand still; 'running' = playable while walking/jumping */
  emoteType?: EmoteFormatMode;
  /** When true, holds the last keyframe pose after the emote finishes (instead of resetting) */
  statue?: boolean;
  boneKeyframes: M2eBoneKeyframe[];
  props: M2ePropTrack[];
  updatedAt: number;
}

export interface SampledM2ePropTransform {
  px: number;
  py: number;
  pz: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
}

export const EMOTE_LIBRARY_KEY = 'minecraft2_emotes_v1';
export const EMOTE_WHEEL_KEY = 'minecraft2_emote_wheel_v1';
export const EMOTE_WHEEL_SLOTS = 8;

export function makeEmoteId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function cloneBonePose(p: BbsBonePose): BbsBonePose {
  const bonePos: Partial<Record<BbsBoneId, [number, number, number]>> = {};
  if (p.bonePos) {
    for (const [k, v] of Object.entries(p.bonePos)) {
      if (v) bonePos[k as BbsBoneId] = [v[0], v[1], v[2]];
    }
  }
  const boneScale: Partial<Record<BbsBoneId, [number, number, number]>> = {};
  if (p.boneScale) {
    for (const [k, v] of Object.entries(p.boneScale)) {
      if (v) boneScale[k as BbsBoneId] = [v[0], v[1], v[2]];
    }
  }
  return {
    ...p,
    bonePos: Object.keys(bonePos).length > 0 ? bonePos : undefined,
    boneScale: Object.keys(boneScale).length > 0 ? boneScale : undefined,
  };
}

export function createBlankEmote(name = '', emoteType: EmoteFormatMode = 'idle'): M2eEmote {
  return {
    format: 'm2e',
    version: 1,
    id: makeEmoteId('emote'),
    name,
    duration: 2.5,
    loop: false,
    emoteType,
    statue: false,
    boneKeyframes: [],
    props: [],
    updatedAt: Date.now(),
  };
}

function createWaveStarterEmote(): M2eEmote {
  return {
    format: 'm2e',
    version: 1,
    id: 'builtin_wave',
    name: 'Wave Hello',
    duration: 2.5,
    loop: false,
    boneKeyframes: [
      { id: 'w0', time: 0, pose: cloneBonePose(DEFAULT_BONE_POSE) },
      {
        id: 'w1',
        time: 0.55,
        pose: {
          ...DEFAULT_BONE_POSE,
          headRoll: 0.08,
          rArmX: 0.12,
          rArmZ: 2.45,
          lArmZ: -0.12,
        },
      },
      {
        id: 'w2',
        time: 1.15,
        pose: {
          ...DEFAULT_BONE_POSE,
          headRoll: -0.05,
          rArmX: 0.12,
          rArmZ: 2.05,
          lArmZ: -0.12,
        },
      },
      {
        id: 'w3',
        time: 1.75,
        pose: {
          ...DEFAULT_BONE_POSE,
          headRoll: 0.08,
          rArmX: 0.12,
          rArmZ: 2.5,
          lArmZ: -0.12,
        },
      },
      { id: 'w4', time: 2.5, pose: cloneBonePose(DEFAULT_BONE_POSE) },
    ],
    props: [],
    updatedAt: Date.now(),
  };
}

export function createStarterEmotes(): M2eEmote[] {
  const wave = createWaveStarterEmote();
  const victory: M2eEmote = {
    format: 'm2e',
    version: 1,
    id: 'builtin_victory',
    name: 'Victory Cheer',
    duration: 2.4,
    loop: false,
    boneKeyframes: [
      { id: 'v0', time: 0, pose: cloneBonePose(DEFAULT_BONE_POSE) },
      {
        id: 'v1',
        time: 0.45,
        pose: { ...DEFAULT_BONE_POSE, bodyY: 0.18, headPitch: -0.18, rArmX: 2.8, lArmX: 2.8, rArmZ: 0.28, lArmZ: -0.28 },
      },
      {
        id: 'v2',
        time: 0.9,
        pose: { ...DEFAULT_BONE_POSE, bodyY: 0, headPitch: -0.1, rArmX: 2.5, lArmX: 2.5, rArmZ: 0.4, lArmZ: -0.4 },
      },
      {
        id: 'v3',
        time: 1.45,
        pose: { ...DEFAULT_BONE_POSE, bodyY: 0.22, headPitch: -0.2, rArmX: 2.85, lArmX: 2.85, rArmZ: 0.25, lArmZ: -0.25 },
      },
      { id: 'v4', time: 2.4, pose: cloneBonePose(DEFAULT_BONE_POSE) },
    ],
    props: [],
    updatedAt: Date.now(),
  };
  const salute: M2eEmote = {
    format: 'm2e',
    version: 1,
    id: 'builtin_salute',
    name: 'Royal Salute',
    duration: 2.0,
    loop: false,
    boneKeyframes: [
      { id: 's0', time: 0, pose: cloneBonePose(DEFAULT_BONE_POSE) },
      {
        id: 's1',
        time: 0.4,
        pose: { ...DEFAULT_BONE_POSE, headPitch: -0.06, rArmX: 2.15, rArmY: -0.4, rArmZ: -0.42 },
      },
      {
        id: 's2',
        time: 1.5,
        pose: { ...DEFAULT_BONE_POSE, headPitch: -0.06, rArmX: 2.15, rArmY: -0.4, rArmZ: -0.42 },
      },
      { id: 's3', time: 2.0, pose: cloneBonePose(DEFAULT_BONE_POSE) },
    ],
    props: [],
    updatedAt: Date.now(),
  };
  const dance: M2eEmote = {
    format: 'm2e',
    version: 1,
    id: 'builtin_dance',
    name: 'Block Dance',
    duration: 2.4,
    loop: true,
    boneKeyframes: [
      { id: 'd0', time: 0, pose: { ...DEFAULT_BONE_POSE, bodyY: 0, rArmX: 0.9, lArmX: -0.6, rLegX: 0.35, lLegX: -0.35, headRoll: 0.14 } },
      { id: 'd1', time: 0.6, pose: { ...DEFAULT_BONE_POSE, bodyY: 0.1, torsoYaw: 0.25, rArmX: -0.6, lArmX: 0.9, rLegX: -0.35, lLegX: 0.35, headRoll: -0.14 } },
      { id: 'd2', time: 1.2, pose: { ...DEFAULT_BONE_POSE, bodyY: 0, torsoYaw: -0.25, rArmZ: 1.8, lArmZ: -1.8, headPitch: -0.14 } },
      { id: 'd3', time: 1.8, pose: { ...DEFAULT_BONE_POSE, bodyY: 0.12, torsoYaw: 0.2, rArmX: 1.1, lArmX: 1.1, rLegX: 0.25, lLegX: -0.25, headRoll: 0.18 } },
      { id: 'd4', time: 2.4, pose: { ...DEFAULT_BONE_POSE, bodyY: 0, rArmX: 0.9, lArmX: -0.6, rLegX: 0.35, lLegX: -0.35, headRoll: 0.14 } },
    ],
    props: [],
    updatedAt: Date.now(),
  };
  return [wave, victory, salute, dance];
}

export function sampleEmotePoseAt(emote: M2eEmote, time: number): BbsBonePose {
  const kfs = emote.boneKeyframes;
  if (!kfs || kfs.length === 0) return DEFAULT_BONE_POSE;
  const sorted = [...kfs].sort((a, b) => a.time - b.time);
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
  return sorted[0].pose;
}

export function sampleEmotePropAt(prop: M2ePropTrack, time: number): SampledM2ePropTransform {
  const fallback: SampledM2ePropTransform = {
    px: prop.px, py: prop.py, pz: prop.pz,
    rx: prop.rx, ry: prop.ry, rz: prop.rz,
    sx: prop.sx, sy: prop.sy, sz: prop.sz,
  };
  const kfs = prop.keyframes;
  if (!kfs || kfs.length === 0) return fallback;
  const sorted = [...kfs].sort((a, b) => a.time - b.time);
  const pick = (k: M2ePropKeyframe): SampledM2ePropTransform => ({
    px: k.px, py: k.py, pz: k.pz,
    rx: k.rx, ry: k.ry, rz: k.rz,
    sx: k.sx, sy: k.sy, sz: k.sz,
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
        px: l(a.px, b.px), py: l(a.py, b.py), pz: l(a.pz, b.pz),
        rx: lerpAngleRad(a.rx, b.rx, s),
        ry: lerpAngleRad(a.ry, b.ry, s),
        rz: lerpAngleRad(a.rz, b.rz, s),
        sx: l(a.sx, b.sx), sy: l(a.sy, b.sy), sz: l(a.sz, b.sz),
      };
    }
  }
  return fallback;
}

export function serializeM2eEmote(emote: M2eEmote): string {
  const clean: M2eEmote = {
    ...emote,
    format: 'm2e',
    version: 1,
    name: emote.name.trim(),
    duration: Math.max(0.05, Number.isFinite(emote.duration) ? emote.duration : 2.5),
    emoteType: emote.emoteType === 'running' ? 'running' : 'idle',
    statue: Boolean(emote.statue),
    updatedAt: Date.now(),
  };
  return JSON.stringify(clean, null, 2);
}

export function parseM2eJson(raw: string): { ok: true; emote: M2eEmote } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<M2eEmote>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid .m2e emote file.' };
    }
    if (parsed.format && parsed.format !== 'm2e') {
      return { ok: false, error: 'Not a valid .m2e emote format.' };
    }
    const name = typeof parsed.name === 'string' ? parsed.name.trim() : '';
    if (!name) {
      return { ok: false, error: 'Emote name is required inside .m2e file.' };
    }
    const duration = Math.max(0.05, typeof parsed.duration === 'number' && Number.isFinite(parsed.duration) ? parsed.duration : 2.5);
    const emote: M2eEmote = {
      format: 'm2e',
      version: 1,
      id: typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id : makeEmoteId('emote'),
      name,
      duration,
      loop: Boolean(parsed.loop),
      emoteType: parsed.emoteType === 'running' ? 'running' : 'idle',
      statue: Boolean(parsed.statue),
      boneKeyframes: Array.isArray(parsed.boneKeyframes) ? parsed.boneKeyframes : [],
      props: Array.isArray(parsed.props) ? parsed.props : [],
      updatedAt: Date.now(),
    };
    return { ok: true, emote };
  } catch {
    return { ok: false, error: 'Could not parse .m2e file JSON.' };
  }
}

export function loadSavedEmotes(): M2eEmote[] {
  try {
    const raw = localStorage.getItem(EMOTE_LIBRARY_KEY);
    if (!raw) return createStarterEmotes();
    const list = JSON.parse(raw);
    if (!Array.isArray(list) || list.length === 0) return createStarterEmotes();
    return list;
  } catch {
    return createStarterEmotes();
  }
}

export function saveEmoteToLibrary(emote: M2eEmote): M2eEmote[] {
  const list = loadSavedEmotes();
  const idx = list.findIndex((e) => e.id === emote.id);
  const updated: M2eEmote = { ...emote, updatedAt: Date.now() };
  if (idx >= 0) list[idx] = updated;
  else list.unshift(updated);
  try {
    localStorage.setItem(EMOTE_LIBRARY_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
  return list;
}

export function loadEmoteWheelSlots(): Array<M2eEmote | null> {
  try {
    const raw = localStorage.getItem(EMOTE_WHEEL_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === EMOTE_WHEEL_SLOTS) {
        return arr.map((item) => (item && typeof item === 'object' && item.name ? (item as M2eEmote) : null));
      }
    }
  } catch {
    // ignore
  }
  const starters = createStarterEmotes();
  const slots: Array<M2eEmote | null> = Array(EMOTE_WHEEL_SLOTS).fill(null);
  for (let i = 0; i < Math.min(starters.length, EMOTE_WHEEL_SLOTS); i++) {
    slots[i] = starters[i];
  }
  return slots;
}

export function saveEmoteWheelSlots(slots: Array<M2eEmote | null>): void {
  try {
    const padded = Array(EMOTE_WHEEL_SLOTS).fill(null).map((_, i) => slots[i] ?? null);
    localStorage.setItem(EMOTE_WHEEL_KEY, JSON.stringify(padded));
  } catch {
    // ignore quota errors
  }
}
