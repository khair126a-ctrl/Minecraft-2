import { BbsBoneId, BbsSkinPreset } from './bbsTypes';

export type M2sPartShape = 'cube' | 'pyramid';

export interface M2sModelPart {
  id: string;
  name: string;
  shape: M2sPartShape;
  parentBone: BbsBoneId;
  px: number; // local offset in Minecraft pixels relative to bone pivot
  py: number;
  pz: number;
  rx: number; // rotation in degrees
  ry: number;
  rz: number;
  sx: number; // size in Minecraft pixels
  sy: number;
  sz: number;
  color: string;
  opacity?: number;
}

export interface M2sSkinModelBundle {
  format: 'minecraft2-m2s';
  version: 1;
  name: string;
  skinPreset: BbsSkinPreset;
  skinPngDataUrl?: string; // 64x64 Minecraft skin PNG (with outer layer!)
  secondLayerVisible: boolean;
  parts: M2sModelPart[];
  savedAt: number;
}

const ACTIVE_SKIN_MODEL_KEY = 'minecraft2_active_skin_model_v1';

export function createDefaultM2sModel(name = 'My Skin Model'): M2sSkinModelBundle {
  return {
    format: 'minecraft2-m2s',
    version: 1,
    name,
    skinPreset: 'steve',
    skinPngDataUrl: '',
    secondLayerVisible: true,
    parts: [],
    savedAt: Date.now(),
  };
}

export function loadActiveSkinModel(): M2sSkinModelBundle | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SKIN_MODEL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<M2sSkinModelBundle>;
    if (parsed.format !== 'minecraft2-m2s' || !Array.isArray(parsed.parts)) {
      return null;
    }
    return {
      format: 'minecraft2-m2s',
      version: 1,
      name: String(parsed.name || 'Custom Skin'),
      skinPreset: (parsed.skinPreset || 'steve') as BbsSkinPreset,
      skinPngDataUrl: typeof parsed.skinPngDataUrl === 'string' ? parsed.skinPngDataUrl : '',
      secondLayerVisible: parsed.secondLayerVisible !== false,
      parts: parsed.parts.filter(
        (p): p is M2sModelPart => Boolean(p && typeof p.id === 'string' && (p.shape === 'cube' || p.shape === 'pyramid'))
      ),
      savedAt: Number(parsed.savedAt || Date.now()),
    };
  } catch {
    return null;
  }
}

export function saveActiveSkinModel(model: M2sSkinModelBundle): boolean {
  try {
    localStorage.setItem(ACTIVE_SKIN_MODEL_KEY, JSON.stringify({ ...model, savedAt: Date.now() }));
    window.dispatchEvent(new CustomEvent('minecraft2-skin-model-updated', { detail: model }));
    return true;
  } catch {
    return false;
  }
}

export function parseM2sJson(raw: string): { ok: true; model: M2sSkinModelBundle } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<M2sSkinModelBundle>;
    if (!parsed || parsed.format !== 'minecraft2-m2s') {
      return { ok: false, error: 'Not a valid .m2s skin/model file.' };
    }
    const cleanParts: M2sModelPart[] = Array.isArray(parsed.parts)
      ? parsed.parts
          .filter(
            (p): p is M2sModelPart =>
              Boolean(p && typeof p.id === 'string' && (p.shape === 'cube' || p.shape === 'pyramid'))
          )
          .map((p) => ({
            id: String(p.id),
            name: String(p.name || 'Part').slice(0, 32),
            shape: p.shape === 'pyramid' ? 'pyramid' : 'cube',
            parentBone: (['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'].includes(p.parentBone)
              ? p.parentBone
              : 'head') as BbsBoneId,
            px: Number(p.px) || 0,
            py: Number(p.py) || 0,
            pz: Number(p.pz) || 0,
            rx: Number(p.rx) || 0,
            ry: Number(p.ry) || 0,
            rz: Number(p.rz) || 0,
            sx: Math.max(0.5, Number(p.sx) || 4),
            sy: Math.max(0.5, Number(p.sy) || 4),
            sz: Math.max(0.5, Number(p.sz) || 4),
            color: typeof p.color === 'string' && p.color ? p.color : '#F2B138',
            opacity: typeof p.opacity === 'number' ? Math.max(0.1, Math.min(1, p.opacity)) : 1,
          }))
      : [];
    return {
      ok: true,
      model: {
        format: 'minecraft2-m2s',
        version: 1,
        name: String(parsed.name || 'Imported Skin').slice(0, 48),
        skinPreset: (parsed.skinPreset || (parsed.skinPngDataUrl ? 'custom' : 'steve')) as BbsSkinPreset,
        skinPngDataUrl: typeof parsed.skinPngDataUrl === 'string' ? parsed.skinPngDataUrl : '',
        secondLayerVisible: parsed.secondLayerVisible !== false,
        parts: cleanParts,
        savedAt: Date.now(),
      },
    };
  } catch {
    return { ok: false, error: 'Could not read .m2s file (invalid JSON).' };
  }
}

export function normalizeSkinImageTo64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid skin image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d')!;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, 64, 64);
        const w = img.naturalWidth || img.width || 64;
        const h = img.naturalHeight || img.height || 64;
        if (Math.abs(w / Math.max(1, h) - 2) < 0.15) {
          // Legacy 64x32 skin -> copy right limbs onto left limbs
          ctx.drawImage(img, 0, 0, w, h, 0, 0, 64, 32);
          ctx.drawImage(img, 0, h * 0.5, w * 0.25, h * 0.5, 16, 48, 16, 16);
          ctx.drawImage(img, w * (40 / 64), h * 0.5, w * 0.25, h * 0.5, 32, 48, 16, 16);
        } else {
          ctx.drawImage(img, 0, 0, w, h, 0, 0, 64, 64);
        }
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
