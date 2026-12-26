import dirtPng from '../assets/textures/terrain/dirt.png';
import grassTopOverlayPng from '../assets/textures/terrain/grass_top_overlay.png';
import grassSideBasePng from '../assets/textures/terrain/grass_side_base.png';
import grassSideOverlayPng from '../assets/textures/terrain/grass_side_overlay.png';
import stonePng from '../assets/textures/terrain/stone.png';
import cobblestonePng from '../assets/textures/terrain/cobblestone.png';
import coalOrePng from '../assets/textures/terrain/coal_ore.png';
import ironOrePng from '../assets/textures/terrain/iron_ore.png';
import diamondOrePng from '../assets/textures/terrain/diamond_ore.png';
import oakLogSidePng from '../assets/textures/terrain/oak_log_side.png';
import logTopPng from '../assets/textures/terrain/log_top.png';
import planksPng from '../assets/textures/terrain/planks.png';
import oakLeavesPng from '../assets/textures/terrain/oak_leaves_opaque.png';
import spruceLogSidePng from '../assets/textures/terrain/spruce_log_side.png';
import spruceLeavesPng from '../assets/textures/terrain/spruce_leaves_opaque.png';
import sandPng from '../assets/textures/terrain/sand.png';
import waterPng from '../assets/textures/terrain/water.png';
import glassPng from '../assets/textures/terrain/glass.png';
import craftingTopPng from '../assets/textures/terrain/crafting_table_top.png';
import craftingSidePng from '../assets/textures/terrain/crafting_table_side.png';
import whiteWoolPng from '../assets/textures/terrain/white_wool.png';
import chestTopPng from '../assets/textures/terrain/chest_top.png';
import chestFrontPng from '../assets/textures/terrain/chest_front.png';
import chestSidePng from '../assets/textures/terrain/chest_side.png';
import gravelPng from '../assets/textures/terrain/gravel.png';

import crack0Png from '../assets/textures/terrain/breaking_stage_0.png';
import crack2Png from '../assets/textures/terrain/breaking_stage_2.png';
import crack4Png from '../assets/textures/terrain/breaking_stage_4.png';
import crack6Png from '../assets/textures/terrain/breaking_stage_6.png';
import crack8Png from '../assets/textures/terrain/breaking_stage_8.png';
import crack9Png from '../assets/textures/terrain/breaking_stage_9.png';

import stickPng from '../assets/textures/gui/items/stick.png';
import diamondPng from '../assets/textures/gui/items/diamond.png';
import woodPickaxePng from '../assets/textures/gui/items/wooden_pickaxe.png';
import stonePickaxePng from '../assets/textures/gui/items/stone_pickaxe.png';
import diamondPickaxePng from '../assets/textures/gui/items/diamond_pickaxe.png';
import diamondHelmetPng from '../assets/textures/gui/items/diamond_helmet.png';
import diamondChestplatePng from '../assets/textures/gui/items/diamond_chestplate.png';
import diamondLeggingsPng from '../assets/textures/gui/items/diamond_leggings.png';
import diamondBootsPng from '../assets/textures/gui/items/diamond_boots.png';

import stevePng from '../assets/textures/mob/steve.png';
import pigPng from '../assets/textures/mob/pig.png';
import cowPng from '../assets/textures/mob/cow.png';

export interface DecodedSprite {
  rows: string[];
  palette: Record<string, string>;
}

export interface LoadedWebTexturePack {
  dirt: HTMLImageElement;
  grassTopOverlay: HTMLImageElement;
  grassSideBase: HTMLImageElement;
  grassSideOverlay: HTMLImageElement;
  stone: HTMLImageElement;
  cobblestone: HTMLImageElement;
  coalOre: HTMLImageElement;
  ironOre: HTMLImageElement;
  diamondOre: HTMLImageElement;
  oakLogSide: HTMLImageElement;
  logTop: HTMLImageElement;
  planks: HTMLImageElement;
  oakLeaves: HTMLImageElement;
  spruceLogSide: HTMLImageElement;
  spruceLeaves: HTMLImageElement;
  sand: HTMLImageElement;
  water: HTMLImageElement;
  glass: HTMLImageElement;
  craftingTop: HTMLImageElement;
  craftingSide: HTMLImageElement;
  whiteWool: HTMLImageElement;
  chestTop: HTMLImageElement;
  chestFront: HTMLImageElement;
  chestSide: HTMLImageElement;
  gravel: HTMLImageElement;
  cracks: HTMLImageElement[];
  items: {
    stick: HTMLImageElement;
    diamond: HTMLImageElement;
    woodPickaxe: HTMLImageElement;
    stonePickaxe: HTMLImageElement;
    diamondPickaxe: HTMLImageElement;
    diamondHelmet: HTMLImageElement;
    diamondChestplate: HTMLImageElement;
    diamondLeggings: HTMLImageElement;
    diamondBoots: HTMLImageElement;
  };
  steve: HTMLImageElement;
  pig: HTMLImageElement;
  cow: HTMLImageElement;
}

const SRC_ENTRIES = {
  dirt: dirtPng,
  grassTopOverlay: grassTopOverlayPng,
  grassSideBase: grassSideBasePng,
  grassSideOverlay: grassSideOverlayPng,
  stone: stonePng,
  cobblestone: cobblestonePng,
  coalOre: coalOrePng,
  ironOre: ironOrePng,
  diamondOre: diamondOrePng,
  oakLogSide: oakLogSidePng,
  logTop: logTopPng,
  planks: planksPng,
  oakLeaves: oakLeavesPng,
  spruceLogSide: spruceLogSidePng,
  spruceLeaves: spruceLeavesPng,
  sand: sandPng,
  water: waterPng,
  glass: glassPng,
  craftingTop: craftingTopPng,
  craftingSide: craftingSidePng,
  whiteWool: whiteWoolPng,
  chestTop: chestTopPng,
  chestFront: chestFrontPng,
  chestSide: chestSidePng,
  gravel: gravelPng,
  crack0: crack0Png,
  crack2: crack2Png,
  crack4: crack4Png,
  crack6: crack6Png,
  crack8: crack8Png,
  crack9: crack9Png,
  stick: stickPng,
  diamond: diamondPng,
  woodPickaxe: woodPickaxePng,
  stonePickaxe: stonePickaxePng,
  diamondPickaxe: diamondPickaxePng,
  diamondHelmet: diamondHelmetPng,
  diamondChestplate: diamondChestplatePng,
  diamondLeggings: diamondLeggingsPng,
  diamondBoots: diamondBootsPng,
  steve: stevePng,
  pig: pigPng,
  cow: cowPng,
} as const;

let cachedPack: LoadedWebTexturePack | null = null;
let loadPromise: Promise<LoadedWebTexturePack | null> | null = null;
const readyListeners = new Set<(pack: LoadedWebTexturePack) => void>();

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function ensureWebTexturesLoaded(): Promise<LoadedWebTexturePack | null> {
  if (cachedPack) return Promise.resolve(cachedPack);
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const keys = Object.keys(SRC_ENTRIES) as Array<keyof typeof SRC_ENTRIES>;
      const imgs = await Promise.all(keys.map((k) => loadImg(SRC_ENTRIES[k])));
      const byKey = {} as Record<keyof typeof SRC_ENTRIES, HTMLImageElement>;
      keys.forEach((k, i) => {
        byKey[k] = imgs[i];
      });

      const pack: LoadedWebTexturePack = {
        dirt: byKey.dirt,
        grassTopOverlay: byKey.grassTopOverlay,
        grassSideBase: byKey.grassSideBase,
        grassSideOverlay: byKey.grassSideOverlay,
        stone: byKey.stone,
        cobblestone: byKey.cobblestone,
        coalOre: byKey.coalOre,
        ironOre: byKey.ironOre,
        diamondOre: byKey.diamondOre,
        oakLogSide: byKey.oakLogSide,
        logTop: byKey.logTop,
        planks: byKey.planks,
        oakLeaves: byKey.oakLeaves,
        spruceLogSide: byKey.spruceLogSide,
        spruceLeaves: byKey.spruceLeaves,
        sand: byKey.sand,
        water: byKey.water,
        glass: byKey.glass,
        craftingTop: byKey.craftingTop,
        craftingSide: byKey.craftingSide,
        whiteWool: byKey.whiteWool,
        chestTop: byKey.chestTop,
        chestFront: byKey.chestFront,
        chestSide: byKey.chestSide,
        gravel: byKey.gravel,
        cracks: [
          byKey.crack0,
          byKey.crack2,
          byKey.crack4,
          byKey.crack6,
          byKey.crack8,
          byKey.crack9,
        ],
        items: {
          stick: byKey.stick,
          diamond: byKey.diamond,
          woodPickaxe: byKey.woodPickaxe,
          stonePickaxe: byKey.stonePickaxe,
          diamondPickaxe: byKey.diamondPickaxe,
          diamondHelmet: byKey.diamondHelmet,
          diamondChestplate: byKey.diamondChestplate,
          diamondLeggings: byKey.diamondLeggings,
          diamondBoots: byKey.diamondBoots,
        },
        steve: byKey.steve,
        pig: byKey.pig,
        cow: byKey.cow,
      };
      cachedPack = pack;
      readyListeners.forEach((fn) => fn(pack));
      return pack;
    } catch {
      return null;
    }
  })();

  return loadPromise;
}

export function onWebTexturesReady(cb: (pack: LoadedWebTexturePack) => void): () => void {
  if (cachedPack) {
    cb(cachedPack);
    return () => {};
  }
  readyListeners.add(cb);
  void ensureWebTexturesLoaded();
  return () => {
    readyListeners.delete(cb);
  };
}

export function getCachedWebTextures(): LoadedWebTexturePack | null {
  return cachedPack;
}

let scratchCanvas: HTMLCanvasElement | null = null;
function getScratch16(): CanvasRenderingContext2D {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCanvas.width = 16;
    scratchCanvas.height = 16;
  }
  const ctx = scratchCanvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function drawPngTile(
  targetCtx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  img: HTMLImageElement,
  tintHex?: string,
  compositeOnExisting = false
): void {
  const sCtx = getScratch16();
  sCtx.clearRect(0, 0, 16, 16);
  sCtx.drawImage(img, 0, 0, 16, 16);
  const srcData = sCtx.getImageData(0, 0, 16, 16);
  const d = srcData.data;

  if (tintHex) {
    const [tr, tg, tb] = hexToRgb(tintHex);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      d[i] = Math.min(255, Math.round((d[i] * tr) / 225));
      d[i + 1] = Math.min(255, Math.round((d[i + 1] * tg) / 225));
      d[i + 2] = Math.min(255, Math.round((d[i + 2] * tb) / 225));
    }
  }

  sCtx.putImageData(srcData, 0, 0);
  if (!compositeOnExisting) {
    targetCtx.clearRect(ox, oy, 16, 16);
  }
  targetCtx.drawImage(scratchCanvas!, ox, oy, 16, 16);
}

export function extractSpriteFromPng(img: HTMLImageElement): DecodedSprite {
  const sCtx = getScratch16();
  sCtx.clearRect(0, 0, 16, 16);
  sCtx.drawImage(img, 0, 0, 16, 16);
  const data = sCtx.getImageData(0, 0, 16, 16).data;

  const palette: Record<string, string> = {};
  const hexToChar = new Map<string, string>();
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*-+=';
  let nextCharIdx = 0;

  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let row = '';
    for (let x = 0; x < 16; x++) {
      const idx = (y * 16 + x) * 4;
      const a = data[idx + 3];
      if (a < 32) {
        row += '.';
        continue;
      }
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const hex =
        '#' +
        ((1 << 24) | (r << 16) | (g << 8) | b)
          .toString(16)
          .slice(1)
          .toUpperCase();
      let ch = hexToChar.get(hex);
      if (!ch) {
        ch = chars[nextCharIdx % chars.length];
        nextCharIdx += 1;
        hexToChar.set(hex, ch);
        palette[ch] = hex;
      }
      row += ch;
    }
    rows.push(row);
  }
  return { rows, palette };
}
