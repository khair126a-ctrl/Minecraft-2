import React, { useMemo, useRef, useState } from 'react';
import {
  Blocks,
  Box,
  Copy,
  Download,
  Egg,
  Globe,
  Hammer,
  Layers,
  Mountain,
  PackagePlus,
  Pencil,
  Play,
  Plus,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Trees,
  Upload,
  X,
} from 'lucide-react';
import {
  BlockFaceKey,
  CustomBlockFaces,
  CustomModBiome,
  CustomModBlock,
  CustomModDimension,
  CustomModItem,
  CustomModItemKind,
  CustomModMob,
  CustomModRecipe,
  CustomModTree,
  DIMENSION_PARTICLE_PRESETS,
  DIMENSION_PORTAL_BLOCK_REFS,
  DimensionMobPool,
  DimensionParticleType,
  DimensionSurfaceDecor,
  DimensionTerrainStyle,
  DimensionTimeLock,
  downloadDimensionFile,
  downloadMobFile,
  downloadModPackFile,
  getNextDimensionSlotIndex,
  getProxyBlockForModBlock,
  getProxyItemForModKind,
  loadUserMods,
  makeModId,
  MOD_BLOCK_TEMPLATES,
  MOD_DIMENSION_PRESETS,
  MOD_EFFECT_META,
  MOD_ITEM_TEMPLATES,
  MOD_MOB_TEMPLATES,
  MOD_RARITY_META,
  MOD_SPAWN_BIOME_OPTIONS,
  ModEffect,
  ModMobBehavior,
  ModRarity,
  ModStepSound,
  parseDimensionFileJson,
  parseMobFileJson,
  parseModPackJson,
  saveUserMods,
  TreeCanopyShape,
  UserMod,
} from '../game/modStorage';
import { ALL_ITEM_IDS, ArmorSlotKind, ITEM_DEFS } from '../game/types';
import { getItemIconDataUrl } from '../game/textures';
import { ModPixelPainter } from './ModPixelPainter';
import { MobModelEditorModal } from './MobModelEditorModal';

interface ModCreatorModalProps {
  onClose: () => void;
}

type StudioTab = 'items' | 'blocks' | 'dimensions' | 'trees' | 'biomes' | 'mobs' | 'recipes' | 'settings';

const BLOCK_FACE_META: Array<{ key: BlockFaceKey; short: string; label: string }> = [
  { key: 'top', short: 'Top', label: 'Top (+Y)' },
  { key: 'bottom', short: 'Bot', label: 'Bottom (-Y)' },
  { key: 'north', short: 'N', label: 'North (-Z)' },
  { key: 'south', short: 'S', label: 'South (+Z)' },
  { key: 'east', short: 'E', label: 'East (+X)' },
  { key: 'west', short: 'W', label: 'West (-X)' },
];

const Cube6FacePreview: React.FC<{
  faces: CustomBlockFaces;
  fallback: string;
  color: string;
  glowing?: boolean;
}> = ({ faces, fallback, color, glowing }) => {
  const [rot, setRot] = useState({ x: -24, y: 36 });
  const dragRef = useRef<{ active: boolean; lx: number; ly: number }>({ active: false, lx: 0, ly: 0 });
  const size = 68;
  const half = size / 2;

  const faceStyle = (url: string | undefined, transform: string): React.CSSProperties => ({
    position: 'absolute',
    width: size,
    height: size,
    transform,
    backgroundColor: color || '#8B5CF6',
    backgroundImage: url ? `url(${url})` : undefined,
    backgroundSize: '100% 100%',
    imageRendering: 'pixelated',
    border: '1px solid rgba(255,255,255,0.22)',
    boxShadow: glowing ? `0 0 12px ${color}66 inset` : undefined,
    backfaceVisibility: 'hidden',
  });

  return (
    <div
      className="flex flex-col items-center gap-1.5 select-none"
      onPointerDown={(e) => {
        dragRef.current = { active: true, lx: e.clientX, ly: e.clientY };
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lx;
        const dy = e.clientY - dragRef.current.ly;
        dragRef.current.lx = e.clientX;
        dragRef.current.ly = e.clientY;
        setRot((r) => ({
          x: Math.max(-85, Math.min(85, r.x - dy * 0.8)),
          y: r.y + dx * 0.9,
        }));
      }}
      onPointerUp={(e) => {
        dragRef.current.active = false;
        try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      }}
      onPointerCancel={() => { dragRef.current.active = false; }}
      style={{ touchAction: 'none' }}
    >
      <div
        className="w-[108px] h-[108px] rounded-lg border border-white/15 bg-[#090D16] flex items-center justify-center cursor-grab active:cursor-grabbing"
        style={{ perspective: '420px' }}
        title="Drag to spin 3D block"
      >
        <div
          style={{
            width: size,
            height: size,
            position: 'relative',
            transformStyle: 'preserve-3d',
            transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
          }}
        >
          <div style={faceStyle(faces.south || fallback, `translateZ(${half}px)`)} />
          <div style={faceStyle(faces.north || fallback, `rotateY(180deg) translateZ(${half}px)`)} />
          <div style={faceStyle(faces.east || fallback, `rotateY(90deg) translateZ(${half}px)`)} />
          <div style={faceStyle(faces.west || fallback, `rotateY(-90deg) translateZ(${half}px)`)} />
          <div style={faceStyle(faces.top || fallback, `rotateX(90deg) translateZ(${half}px)`)} />
          <div style={faceStyle(faces.bottom || fallback, `rotateX(-90deg) translateZ(${half}px)`)} />
        </div>
      </div>
      <span className="text-[10px] text-slate-400">Drag to spin 3D block</span>
    </div>
  );
};

const ITEM_KINDS: Array<{ id: CustomModItemKind; label: string }> = [
  { id: 'sword', label: 'Sword' },
  { id: 'pickaxe', label: 'Pickaxe' },
  { id: 'axe', label: 'Axe' },
  { id: 'shovel', label: 'Shovel' },
  { id: 'armor', label: 'Armor' },
  { id: 'bow', label: 'Ranged' },
  { id: 'food', label: 'Food' },
  { id: 'item', label: 'Item' },
];

const ARMOR_SLOTS: Array<{ id: ArmorSlotKind; label: string }> = [
  { id: 'helmet', label: 'Helmet' },
  { id: 'chestplate', label: 'Chestplate' },
  { id: 'leggings', label: 'Leggings' },
  { id: 'boots', label: 'Boots' },
];

const stopKey = (e: React.KeyboardEvent) => e.stopPropagation();

const emptyGrid = (): string[] => Array.from({ length: 9 }, () => '');

export const ModCreatorModal: React.FC<ModCreatorModalProps> = ({ onClose }) => {
  const [mods, setMods] = useState<UserMod[]>(() => loadUserMods());
  const [selectedModId, setSelectedModId] = useState<string | null>(() => {
    const initial = loadUserMods();
    return initial.length > 0 ? initial[0].id : null;
  });
  const [modSearch, setModSearch] = useState('');
  const [creatingMod, setCreatingMod] = useState<boolean>(() => loadUserMods().length === 0);
  const [newModName, setNewModName] = useState('');
  const [newModAuthor, setNewModAuthor] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [nameError, setNameError] = useState('');

  const [activeTab, setActiveTab] = useState<StudioTab>('items');
  const [entrySearch, setEntrySearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | CustomModItemKind>('all');
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  // Item form (create or edit)
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemKind, setItemKind] = useState<CustomModItemKind>('sword');
  const [itemColor, setItemColor] = useState('#38BDF8');
  const [itemTex, setItemTex] = useState('');
  const [itemDamage, setItemDamage] = useState(10);
  const [itemDurability, setItemDurability] = useState(500);
  const [itemSpeed, setItemSpeed] = useState(1.6);
  const [itemHunger, setItemHunger] = useState(6);
  const [itemHealth, setItemHealth] = useState(2);
  const [itemArmorSlot, setItemArmorSlot] = useState<ArmorSlotKind>('chestplate');
  const [itemDefense, setItemDefense] = useState(6);
  const [itemRangedPower, setItemRangedPower] = useState(12);
  const [itemRarity, setItemRarity] = useState<ModRarity>('rare');
  const [itemEffect, setItemEffect] = useState<ModEffect>('none');
  const [itemStackSize, setItemStackSize] = useState(1);
  const [itemDesc, setItemDesc] = useState('');

  // Block form (create or edit) with 6-side individual textures
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [blockName, setBlockName] = useState('');
  const [blockColor, setBlockColor] = useState('#8B5CF6');
  const [blockTex, setBlockTex] = useState('');
  const [blockFaces, setBlockFaces] = useState<CustomBlockFaces>({});
  const [activeBlockFace, setActiveBlockFace] = useState<BlockFaceKey>('north');
  const [blockSolid, setBlockSolid] = useState(true);
  const [blockGlowing, setBlockGlowing] = useState(false);
  const [blockHardness, setBlockHardness] = useState(2.5);
  const [blockLightLevel, setBlockLightLevel] = useState(0);
  const [blockStepSound, setBlockStepSound] = useState<ModStepSound>('stone');
  const [blockFlammable, setBlockFlammable] = useState(false);
  const [blockStackSize, setBlockStackSize] = useState(64);

  // Dimension Creator form
  const [editingDimId, setEditingDimId] = useState<string | null>(null);
  const [dimName, setDimName] = useState('');
  const [dimDesc, setDimDesc] = useState('');
  const [dimTopBlock, setDimTopBlock] = useState('prismarine_bricks');
  const [dimMidBlock, setDimMidBlock] = useState('prismarine');
  const [dimBottomBlock, setDimBottomBlock] = useState('dark_prismarine');
  const [dimAccentBlock, setDimAccentBlock] = useState('glowstone');
  const [dimLiquidBlock, setDimLiquidBlock] = useState('water');
  const [dimPortalFrame, setDimPortalFrame] = useState('prismarine');
  const [dimPortalColor, setDimPortalColor] = useState('#2DD4BF');
  const [dimSkyColor, setDimSkyColor] = useState('#0D4F63');
  const [dimFogColor, setDimFogColor] = useState('#083344');
  const [dimFogPercent, setDimFogPercent] = useState(35);
  const [dimParticleType, setDimParticleType] = useState<DimensionParticleType>('sparkles');
  const [dimParticleDensity, setDimParticleDensity] = useState(55);
  const [dimParticleColor, setDimParticleColor] = useState('#2DD4BF');
  const [dimTreeIds, setDimTreeIds] = useState<string[]>([]);
  const [dimTerrainStyle, setDimTerrainStyle] = useState<DimensionTerrainStyle>('hills');
  const [dimSurfaceDecor, setDimSurfaceDecor] = useState<DimensionSurfaceDecor>('pillars');
  const [dimBaseHeight, setDimBaseHeight] = useState(14);
  const [dimGravity, setDimGravity] = useState(0.85);
  const [dimTimeLock, setDimTimeLock] = useState<DimensionTimeLock>('day');
  const [dimMobPool, setDimMobPool] = useState<DimensionMobPool>('none');
  const dimImportRef = useRef<HTMLInputElement>(null);

  // Tree Creator form
  const [editingTreeId, setEditingTreeId] = useState<string | null>(null);
  const [treeName, setTreeName] = useState('');
  const [treeTrunkBlock, setTreeTrunkBlock] = useState('oak_log');
  const [treeLeavesBlock, setTreeLeavesBlock] = useState('ruby_block');
  const [treeAccentBlock, setTreeAccentBlock] = useState('air');
  const [treeHeight, setTreeHeight] = useState(6);
  const [treeCanopyRadius, setTreeCanopyRadius] = useState(2);
  const [treeCanopyShape, setTreeCanopyShape] = useState<TreeCanopyShape>('round');
  const [treeSpawnChance, setTreeSpawnChance] = useState(85);
  const [treeGlowingLeaves, setTreeGlowingLeaves] = useState(false);

  // Biome Creator form
  const [editingBiomeId, setEditingBiomeId] = useState<string | null>(null);
  const [biomeName, setBiomeName] = useState('');
  const [biomeTopBlock, setBiomeTopBlock] = useState('ruby_block');
  const [biomeMidBlock, setBiomeMidBlock] = useState('stone');
  const [biomeBottomBlock, setBiomeBottomBlock] = useState('deepslate');
  const [biomeLiquidBlock, setBiomeLiquidBlock] = useState('water');
  const [biomeAccentBlock, setBiomeAccentBlock] = useState('glowstone');
  const [biomeSkyColor, setBiomeSkyColor] = useState('#3B0764');
  const [biomeFogColor, setBiomeFogColor] = useState('#1E1B4B');
  const [biomeFogPercent, setBiomeFogPercent] = useState(40);
  const [biomeParticleType, setBiomeParticleType] = useState<DimensionParticleType>('ash');
  const [biomeParticleDensity, setBiomeParticleDensity] = useState(60);
  const [biomeParticleColor, setBiomeParticleColor] = useState('#CBD5E1');
  const [biomeTreeIds, setBiomeTreeIds] = useState<string[]>([]);
  const [biomeMobPool, setBiomeMobPool] = useState<DimensionMobPool>('none');
  const [biomeRarity, setBiomeRarity] = useState(5);
  const [biomeWidthBlocks, setBiomeWidthBlocks] = useState(144);
  const [biomeEnabled, setBiomeEnabled] = useState(true);

  // Mob form (create or edit)
  const [editingMobId, setEditingMobId] = useState<string | null>(null);
  const [mobName, setMobName] = useState('');
  const [mobBehavior, setMobBehavior] = useState<ModMobBehavior>('passive');
  const [mobMaxHp, setMobMaxHp] = useState(20);
  const [mobAttack, setMobAttack] = useState(4);
  const [mobSpeed, setMobSpeed] = useState(1.2);
  const [mobScale, setMobScale] = useState(1.0);
  const [mobDropRef, setMobDropRef] = useState('ruby');
  const [mobColor, setMobColor] = useState('#E11D48');
  const [mobTex, setMobTex] = useState('');
  const [mobSpawnBiomes, setMobSpawnBiomes] = useState<string[]>(['Nether']);
  const [mobSpawnChance, setMobSpawnChance] = useState(40);
  const [mobEditorTarget, setMobEditorTarget] = useState<CustomModMob | null | 'new'>(null);

  // Recipe form (create or edit)
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [recipeName, setRecipeName] = useState('');
  const [recipeGrid, setRecipeGrid] = useState<string[]>(emptyGrid);
  const [recipeBrush, setRecipeBrush] = useState<string>('diamond');
  const [recipeOutputRef, setRecipeOutputRef] = useState<string>('');
  const [recipeOutputCount, setRecipeOutputCount] = useState(1);

  const importRef = useRef<HTMLInputElement>(null);
  const mobImportRef = useRef<HTMLInputElement>(null);

  const selectedMod = useMemo(
    () => mods.find((m) => m.id === selectedModId) ?? null,
    [mods, selectedModId]
  );

  const filteredMods = useMemo(() => {
    const q = modSearch.trim().toLowerCase();
    if (!q) return mods;
    return mods.filter(
      (m) => m.name.toLowerCase().includes(q) || m.author.toLowerCase().includes(q)
    );
  }, [mods, modSearch]);

  const filteredItems = useMemo(() => {
    if (!selectedMod) return [];
    const q = entrySearch.trim().toLowerCase();
    return selectedMod.items.filter((it) => {
      if (kindFilter !== 'all' && it.kind !== kindFilter) return false;
      if (!q) return true;
      return it.name.toLowerCase().includes(q) || it.kind.includes(q);
    });
  }, [selectedMod, entrySearch, kindFilter]);

  const filteredBlocks = useMemo(() => {
    if (!selectedMod) return [];
    const q = entrySearch.trim().toLowerCase();
    return selectedMod.blocks.filter((bl) => {
      if (!q) return true;
      return bl.name.toLowerCase().includes(q);
    });
  }, [selectedMod, entrySearch]);

  // All selectable ingredients/outputs for the 3x3 recipe builder
  const recipeCatalog = useMemo(() => {
    const list: Array<{ ref: string; name: string; icon?: string; color: string; custom: boolean }> = [];
    if (selectedMod) {
      for (const it of selectedMod.items) {
        list.push({
          ref: `mod:${it.id}`,
          name: it.name,
          icon: it.textureDataUrl,
          color: it.color,
          custom: true,
        });
      }
      for (const bl of selectedMod.blocks) {
        list.push({
          ref: `mod:${bl.id}`,
          name: bl.name,
          icon: bl.textureDataUrl,
          color: bl.color,
          custom: true,
        });
      }
    }
    for (const id of ALL_ITEM_IDS) {
      list.push({
        ref: id,
        name: ITEM_DEFS[id].name,
        icon: getItemIconDataUrl(id),
        color: ITEM_DEFS[id].accentColor ?? '#94A3B8',
        custom: false,
      });
    }
    return list;
  }, [selectedMod]);

  const recipeLookup = useMemo(() => {
    const map = new Map<string, (typeof recipeCatalog)[number]>();
    for (const r of recipeCatalog) map.set(r.ref, r);
    return map;
  }, [recipeCatalog]);

  const persist = (next: UserMod[]) => {
    setMods(next);
    saveUserMods(next);
  };

  const flash = (msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
    window.setTimeout(() => setToast((cur) => (cur?.msg === msg ? null : cur)), 2600);
  };

  const updateSelectedMod = (updater: (m: UserMod) => UserMod) => {
    if (!selectedMod) return;
    persist(mods.map((m) => (m.id === selectedMod.id ? { ...updater(m), updatedAt: Date.now() } : m)));
  };

  const resetItemForm = () => {
    setEditingItemId(null);
    setItemName('');
    setItemKind('sword');
    setItemColor('#38BDF8');
    setItemTex('');
    setItemDamage(10);
    setItemDurability(500);
    setItemSpeed(1.6);
    setItemHunger(6);
    setItemHealth(2);
    setItemArmorSlot('chestplate');
    setItemDefense(6);
    setItemRangedPower(12);
    setItemRarity('rare');
    setItemEffect('none');
    setItemStackSize(1);
    setItemDesc('');
  };

  const resetBlockForm = () => {
    setEditingBlockId(null);
    setBlockName('');
    setBlockColor('#8B5CF6');
    setBlockTex('');
    setBlockFaces({});
    setActiveBlockFace('north');
    setBlockSolid(true);
    setBlockGlowing(false);
    setBlockHardness(2.5);
    setBlockLightLevel(0);
    setBlockStepSound('stone');
    setBlockFlammable(false);
    setBlockStackSize(64);
  };

  const resetDimForm = () => {
    setEditingDimId(null);
    setDimName('');
    setDimDesc('');
    setDimTopBlock('prismarine_bricks');
    setDimMidBlock('prismarine');
    setDimBottomBlock('dark_prismarine');
    setDimAccentBlock('glowstone');
    setDimLiquidBlock('water');
    setDimPortalFrame('prismarine');
    setDimPortalColor('#2DD4BF');
    setDimSkyColor('#0D4F63');
    setDimFogColor('#083344');
    setDimFogPercent(35);
    setDimParticleType('sparkles');
    setDimParticleDensity(55);
    setDimParticleColor('#2DD4BF');
    setDimTreeIds([]);
    setDimTerrainStyle('hills');
    setDimSurfaceDecor('pillars');
    setDimBaseHeight(14);
    setDimGravity(0.85);
    setDimTimeLock('day');
    setDimMobPool('none');
  };

  const resetTreeForm = () => {
    setEditingTreeId(null);
    setTreeName('');
    setTreeTrunkBlock('oak_log');
    setTreeLeavesBlock('ruby_block');
    setTreeAccentBlock('air');
    setTreeHeight(6);
    setTreeCanopyRadius(2);
    setTreeCanopyShape('round');
    setTreeSpawnChance(85);
    setTreeGlowingLeaves(false);
  };

  const resetBiomeForm = () => {
    setEditingBiomeId(null);
    setBiomeName('');
    setBiomeTopBlock('ruby_block');
    setBiomeMidBlock('stone');
    setBiomeBottomBlock('deepslate');
    setBiomeLiquidBlock('water');
    setBiomeAccentBlock('glowstone');
    setBiomeSkyColor('#3B0764');
    setBiomeFogColor('#1E1B4B');
    setBiomeFogPercent(40);
    setBiomeParticleType('ash');
    setBiomeParticleDensity(60);
    setBiomeParticleColor('#CBD5E1');
    setBiomeTreeIds([]);
    setBiomeMobPool('none');
    setBiomeRarity(5);
    setBiomeWidthBlocks(144);
    setBiomeEnabled(true);
  };

  const resetMobForm = () => {
    setEditingMobId(null);
    setMobName('');
    setMobBehavior('passive');
    setMobMaxHp(20);
    setMobAttack(4);
    setMobSpeed(1.2);
    setMobScale(1.0);
    setMobDropRef('ruby');
    setMobColor('#E11D48');
    setMobTex('');
    setMobSpawnBiomes(['Nether']);
    setMobSpawnChance(40);
  };

  const resetRecipeForm = () => {
    setEditingRecipeId(null);
    setRecipeName('');
    setRecipeGrid(emptyGrid());
    setRecipeOutputCount(1);
    setRecipeOutputRef(
      selectedMod?.items[0]
        ? `mod:${selectedMod.items[0].id}`
        : selectedMod?.blocks[0]
          ? `mod:${selectedMod.blocks[0].id}`
          : ''
    );
  };

  const handleCreateMod = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newModName.trim();
    if (!trimmed) {
      setNameError('Mod name is required.');
      return;
    }
    setNameError('');
    const now = Date.now();
    const created: UserMod = {
      id: makeModId('mod'),
      name: trimmed.slice(0, 40),
      author: newModAuthor.trim().slice(0, 28) || 'Player',
      description: newModDesc.trim().slice(0, 180),
      version: '1.0.0',
      enabled: true,
      createdAt: now,
      updatedAt: now,
      blocks: [],
      items: [],
      recipes: [],
    };
    const next = [created, ...mods];
    persist(next);
    setSelectedModId(created.id);
    setCreatingMod(false);
    setNewModName('');
    setNewModAuthor('');
    setNewModDesc('');
    setActiveTab('items');
    flash(`Created mod "${created.name}"`);
  };

  const handleDuplicateMod = (mod: UserMod) => {
    const now = Date.now();
    const copy: UserMod = {
      ...mod,
      id: makeModId('mod'),
      name: `${mod.name} Copy`.slice(0, 40),
      createdAt: now,
      updatedAt: now,
      items: mod.items.map((it) => ({ ...it })),
      blocks: mod.blocks.map((bl) => ({ ...bl })),
      recipes: (mod.recipes ?? []).map((r) => ({ ...r, grid: [...r.grid] })),
    };
    const next = [copy, ...mods];
    persist(next);
    setSelectedModId(copy.id);
    flash(`Duplicated "${mod.name}"`);
  };

  const handleToggleMod = (id: string) => {
    persist(mods.map((m) => (m.id === id ? { ...m, enabled: !m.enabled, updatedAt: Date.now() } : m)));
  };

  const handleDeleteMod = (id: string) => {
    const target = mods.find((m) => m.id === id);
    const next = mods.filter((m) => m.id !== id);
    persist(next);
    if (selectedModId === id) {
      setSelectedModId(next[0]?.id ?? null);
      if (next.length === 0) setCreatingMod(true);
    }
    if (target) flash(`Deleted mod "${target.name}"`);
  };

  const handleImportPack = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = parseModPackJson(text);
    if (!res.ok) {
      flash(res.error, 'err');
      return;
    }
    const next = [res.mod, ...mods];
    persist(next);
    setSelectedModId(res.mod.id);
    setCreatingMod(false);
    setActiveTab('items');
    flash(`Imported "${res.mod.name}"`);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    const trimmed = itemName.trim();
    if (!trimmed) {
      flash('Enter an item name first.', 'err');
      return;
    }
    const itemData: CustomModItem = {
      id: editingItemId ?? makeModId('item'),
      name: trimmed.slice(0, 36),
      kind: itemKind,
      textureDataUrl: itemTex || undefined,
      color: itemColor,
      damage: Math.max(0, Number(itemDamage) || 0),
      durability: Math.max(1, Number(itemDurability) || 1),
      speedMultiplier: Math.max(0.2, Number(itemSpeed) || 1),
      hungerRestore: Math.max(0, Number(itemHunger) || 0),
      healthRestore: Math.max(0, Number(itemHealth) || 0),
      armorSlot: itemKind === 'armor' ? itemArmorSlot : undefined,
      defense: itemKind === 'armor' ? Math.max(1, Number(itemDefense) || 1) : undefined,
      rangedPower: itemKind === 'bow' ? Math.max(1, Number(itemRangedPower) || 1) : undefined,
      rarity: itemRarity,
      effect: itemEffect,
      stackSize: Math.max(1, Math.min(64, Number(itemStackSize) || 1)),
      description: itemDesc.trim().slice(0, 120),
      proxyItemId: getProxyItemForModKind(itemKind, itemKind === 'armor' ? itemArmorSlot : undefined),
    };
    updateSelectedMod((m) => ({
      ...m,
      items: editingItemId
        ? m.items.map((it) => (it.id === editingItemId ? itemData : it))
        : [itemData, ...m.items],
    }));
    flash(editingItemId ? `Updated "${itemData.name}"` : `Added "${itemData.name}" to Creative Inventory`);
    resetItemForm();
  };

  const startEditItem = (it: CustomModItem) => {
    setEditingItemId(it.id);
    setItemName(it.name);
    setItemKind(it.kind);
    setItemColor(it.color);
    setItemTex(it.textureDataUrl ?? '');
    setItemDamage(it.damage);
    setItemDurability(it.durability);
    setItemSpeed(it.speedMultiplier);
    setItemHunger(it.hungerRestore);
    setItemHealth(it.healthRestore);
    setItemArmorSlot(it.armorSlot ?? 'chestplate');
    setItemDefense(it.defense ?? 6);
    setItemRangedPower(it.rangedPower ?? 12);
    setItemRarity(it.rarity ?? 'rare');
    setItemEffect(it.effect ?? 'none');
    setItemStackSize(it.stackSize ?? 1);
    setItemDesc(it.description ?? '');
  };

  const duplicateItem = (it: CustomModItem) => {
    const copy: CustomModItem = {
      ...it,
      id: makeModId('item'),
      name: `${it.name} Copy`.slice(0, 36),
    };
    updateSelectedMod((m) => ({ ...m, items: [copy, ...m.items] }));
    flash(`Duplicated "${it.name}"`);
  };

  const deleteItem = (id: string) => {
    updateSelectedMod((m) => ({ ...m, items: m.items.filter((it) => it.id !== id) }));
    if (editingItemId === id) resetItemForm();
    flash('Item deleted');
  };

  const handleSaveBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    const trimmed = blockName.trim();
    if (!trimmed) {
      flash('Enter a block name first.', 'err');
      return;
    }
    const cleanFaces: CustomBlockFaces = {
      top: blockFaces.top || undefined,
      bottom: blockFaces.bottom || undefined,
      north: blockFaces.north || undefined,
      south: blockFaces.south || undefined,
      east: blockFaces.east || undefined,
      west: blockFaces.west || undefined,
    };
    const hasAnyFace = Object.values(cleanFaces).some(Boolean);
    const primaryTex =
      cleanFaces.north || cleanFaces.top || cleanFaces.south || cleanFaces.east || cleanFaces.west || cleanFaces.bottom || blockTex || undefined;
    const blockData: CustomModBlock = {
      id: editingBlockId ?? makeModId('block'),
      name: trimmed.slice(0, 36),
      textureDataUrl: primaryTex,
      faceTextures: hasAnyFace ? cleanFaces : undefined,
      color: blockColor,
      solid: blockSolid,
      glowing: blockGlowing,
      hardness: Math.max(0.2, Number(blockHardness) || 1),
      lightLevel: blockGlowing ? Math.max(1, Math.min(15, Number(blockLightLevel) || 12)) : 0,
      stepSound: blockStepSound,
      flammable: blockFlammable,
      stackSize: Math.max(1, Math.min(64, Number(blockStackSize) || 64)),
      baseBlockId: getProxyBlockForModBlock(blockSolid, blockGlowing),
    };
    updateSelectedMod((m) => ({
      ...m,
      blocks: editingBlockId
        ? m.blocks.map((bl) => (bl.id === editingBlockId ? blockData : bl))
        : [blockData, ...m.blocks],
    }));
    flash(editingBlockId ? `Updated "${blockData.name}"` : `Added "${blockData.name}" to Creative Inventory`);
    resetBlockForm();
  };

  const startEditBlock = (bl: CustomModBlock) => {
    setEditingBlockId(bl.id);
    setBlockName(bl.name);
    setBlockColor(bl.color);
    setBlockTex(bl.textureDataUrl ?? '');
    setBlockFaces(bl.faceTextures ?? (bl.textureDataUrl ? { north: bl.textureDataUrl, south: bl.textureDataUrl, east: bl.textureDataUrl, west: bl.textureDataUrl, top: bl.textureDataUrl, bottom: bl.textureDataUrl } : {}));
    setActiveBlockFace('north');
    setBlockSolid(bl.solid);
    setBlockGlowing(bl.glowing);
    setBlockHardness(bl.hardness);
    setBlockLightLevel(bl.lightLevel ?? 0);
    setBlockStepSound(bl.stepSound ?? 'stone');
    setBlockFlammable(Boolean(bl.flammable));
    setBlockStackSize(bl.stackSize ?? 64);
  };

  const handleSaveDimension = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    const trimmed = dimName.trim();
    if (!trimmed) {
      flash('Enter a dimension name first.', 'err');
      return;
    }
    const existing = editingDimId
      ? (selectedMod.dimensions ?? []).find((d) => d.id === editingDimId)
      : undefined;
    const dimData: CustomModDimension = {
      id: editingDimId ?? makeModId('dim'),
      name: trimmed.slice(0, 32),
      slotIndex: existing?.slotIndex ?? getNextDimensionSlotIndex(mods),
      topBlock: dimTopBlock,
      midBlock: dimMidBlock,
      bottomBlock: dimBottomBlock,
      accentBlock: dimAccentBlock,
      liquidBlock: dimLiquidBlock,
      portalFrameRef: dimPortalFrame,
      portalColor: dimPortalColor,
      skyColor: dimSkyColor,
      fogColor: dimFogColor,
      fogPercent: Math.max(0, Math.min(100, Math.round(dimFogPercent))),
      particleType: dimParticleType,
      particleDensity: Math.max(0, Math.min(100, Math.round(dimParticleDensity))),
      particleColor: dimParticleColor,
      treeIds: dimTreeIds,
      terrainStyle: dimTerrainStyle,
      surfaceDecor: dimSurfaceDecor,
      baseHeight: Math.max(8, Math.min(28, Number(dimBaseHeight) || 14)),
      gravityScale: Math.max(0.3, Math.min(1.8, Number(dimGravity) || 1.0)),
      timeLock: dimTimeLock,
      mobPool: dimMobPool,
      description: dimDesc.trim().slice(0, 140),
    };
    updateSelectedMod((m) => {
      const list = m.dimensions ?? [];
      return {
        ...m,
        dimensions: editingDimId
          ? list.map((d) => (d.id === editingDimId ? dimData : d))
          : [dimData, ...list],
      };
    });
    flash(editingDimId ? `Updated "${dimData.name}"` : `Created dimension "${dimData.name}"`);
    resetDimForm();
  };

  const startEditDimension = (d: CustomModDimension) => {
    setEditingDimId(d.id);
    setDimName(d.name);
    setDimDesc(d.description ?? '');
    setDimTopBlock(d.topBlock);
    setDimMidBlock(d.midBlock);
    setDimBottomBlock(d.bottomBlock);
    setDimAccentBlock(d.accentBlock);
    setDimLiquidBlock(d.liquidBlock);
    setDimPortalFrame(d.portalFrameRef);
    setDimPortalColor(d.portalColor);
    setDimSkyColor(d.skyColor);
    setDimFogColor(d.fogColor);
    setDimFogPercent(d.fogPercent ?? 35);
    setDimParticleType(d.particleType ?? 'sparkles');
    setDimParticleDensity(d.particleDensity ?? 55);
    setDimParticleColor(d.particleColor ?? d.portalColor);
    setDimTreeIds(d.treeIds ?? []);
    setDimTerrainStyle(d.terrainStyle);
    setDimSurfaceDecor(d.surfaceDecor);
    setDimBaseHeight(d.baseHeight);
    setDimGravity(d.gravityScale);
    setDimTimeLock(d.timeLock);
    setDimMobPool(d.mobPool);
  };

  const deleteDimension = (id: string) => {
    updateSelectedMod((m) => ({
      ...m,
      dimensions: (m.dimensions ?? []).filter((d) => d.id !== id),
    }));
    if (editingDimId === id) resetDimForm();
    flash('Dimension deleted');
  };

  const handleSaveTree = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    const trimmed = treeName.trim();
    if (!trimmed) {
      flash('Enter a tree name first.', 'err');
      return;
    }
    const treeData: CustomModTree = {
      id: editingTreeId ?? makeModId('tree'),
      name: trimmed.slice(0, 32),
      trunkBlock: treeTrunkBlock,
      leavesBlock: treeLeavesBlock,
      accentBlock: treeAccentBlock === 'air' ? undefined : treeAccentBlock,
      height: Math.max(3, Math.min(14, Math.round(treeHeight))),
      canopyRadius: Math.max(1, Math.min(4, Math.round(treeCanopyRadius))),
      canopyShape: treeCanopyShape,
      spawnChance: Math.max(5, Math.min(100, Math.round(treeSpawnChance))),
      glowingLeaves: treeGlowingLeaves,
    };
    updateSelectedMod((m) => {
      const list = m.trees ?? [];
      return {
        ...m,
        trees: editingTreeId ? list.map((t) => (t.id === editingTreeId ? treeData : t)) : [treeData, ...list],
      };
    });
    flash(editingTreeId ? `Updated tree "${treeData.name}"` : `Created tree "${treeData.name}"`);
    resetTreeForm();
  };

  const startEditTree = (t: CustomModTree) => {
    setEditingTreeId(t.id);
    setTreeName(t.name);
    setTreeTrunkBlock(t.trunkBlock);
    setTreeLeavesBlock(t.leavesBlock);
    setTreeAccentBlock(t.accentBlock ?? 'air');
    setTreeHeight(t.height);
    setTreeCanopyRadius(t.canopyRadius);
    setTreeCanopyShape(t.canopyShape);
    setTreeSpawnChance(t.spawnChance);
    setTreeGlowingLeaves(Boolean(t.glowingLeaves));
  };

  const deleteTree = (id: string) => {
    updateSelectedMod((m) => ({
      ...m,
      trees: (m.trees ?? []).filter((t) => t.id !== id),
      dimensions: (m.dimensions ?? []).map((d) => ({
        ...d,
        treeIds: (d.treeIds ?? []).filter((tid) => tid !== id),
      })),
      biomes: (m.biomes ?? []).map((b) => ({
        ...b,
        treeIds: (b.treeIds ?? []).filter((tid) => tid !== id),
      })),
    }));
    if (editingTreeId === id) resetTreeForm();
    flash('Tree deleted');
  };

  const handleSaveBiome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    const trimmed = biomeName.trim();
    if (!trimmed) {
      flash('Enter a biome name first.', 'err');
      return;
    }
    const biomeData: CustomModBiome = {
      id: editingBiomeId ?? makeModId('biome'),
      name: trimmed.slice(0, 32),
      topBlock: biomeTopBlock,
      midBlock: biomeMidBlock,
      bottomBlock: biomeBottomBlock,
      liquidBlock: biomeLiquidBlock,
      accentBlock: biomeAccentBlock,
      skyColor: biomeSkyColor,
      fogColor: biomeFogColor,
      fogPercent: Math.max(0, Math.min(100, Math.round(biomeFogPercent))),
      particleType: biomeParticleType,
      particleDensity: Math.max(0, Math.min(100, Math.round(biomeParticleDensity))),
      particleColor: biomeParticleColor,
      treeIds: biomeTreeIds,
      mobPool: biomeMobPool,
      rarity: Math.max(1, Math.min(10, Math.round(biomeRarity))),
      widthBlocks: Math.max(16, Math.round(Number(biomeWidthBlocks) || 144)),
      enabled: biomeEnabled,
    };
    updateSelectedMod((m) => {
      const list = m.biomes ?? [];
      return {
        ...m,
        biomes: editingBiomeId
          ? list.map((b) => (b.id === editingBiomeId ? biomeData : b))
          : [biomeData, ...list],
      };
    });
    flash(editingBiomeId ? `Updated biome "${biomeData.name}"` : `Created biome "${biomeData.name}"`);
    resetBiomeForm();
  };

  const startEditBiome = (b: CustomModBiome) => {
    setEditingBiomeId(b.id);
    setBiomeName(b.name);
    setBiomeTopBlock(b.topBlock);
    setBiomeMidBlock(b.midBlock);
    setBiomeBottomBlock(b.bottomBlock);
    setBiomeLiquidBlock(b.liquidBlock);
    setBiomeAccentBlock(b.accentBlock);
    setBiomeSkyColor(b.skyColor);
    setBiomeFogColor(b.fogColor);
    setBiomeFogPercent(b.fogPercent ?? 40);
    setBiomeParticleType(b.particleType ?? 'ash');
    setBiomeParticleDensity(b.particleDensity ?? 60);
    setBiomeParticleColor(b.particleColor ?? '#CBD5E1');
    setBiomeTreeIds(b.treeIds ?? []);
    setBiomeMobPool(b.mobPool ?? 'none');
    setBiomeRarity(b.rarity ?? 5);
    setBiomeWidthBlocks(b.widthBlocks ?? 144);
    setBiomeEnabled(b.enabled !== false);
  };

  const deleteBiome = (id: string) => {
    updateSelectedMod((m) => ({
      ...m,
      biomes: (m.biomes ?? []).filter((b) => b.id !== id),
    }));
    if (editingBiomeId === id) resetBiomeForm();
    flash('Biome deleted');
  };

  const handleImportDimension = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedMod) return;
    try {
      const text = await file.text();
      const parsed = parseDimensionFileJson(text);
      if (!parsed.ok) {
        flash(parsed.error, 'err');
        return;
      }
      updateSelectedMod((m) => ({ ...m, dimensions: [parsed.dimension, ...(m.dimensions ?? [])] }));
      flash(`Imported dimension "${parsed.dimension.name}"`);
    } catch {
      flash('Could not read .m2dim file.', 'err');
    }
  };

  const enterDimensionNow = (dim: CustomModDimension) => {
    if (!selectedMod?.enabled) {
      updateSelectedMod((m) => ({ ...m, enabled: true }));
    }
    window.dispatchEvent(new CustomEvent('minecraft2-enter-dimension', { detail: dim }));
    onClose();
  };

  const handleSaveMob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    const trimmed = mobName.trim();
    if (!trimmed) {
      flash('Enter a mob name first.', 'err');
      return;
    }
    const existingMob = editingMobId ? (selectedMod.mobs ?? []).find((x) => x.id === editingMobId) : undefined;
    const mobData: CustomModMob = {
      id: editingMobId ?? makeModId('mob'),
      name: trimmed.slice(0, 32),
      behavior: mobBehavior,
      maxHp: Math.max(1, Math.min(500, Number(mobMaxHp) || 20)),
      attackDamage: Math.max(0, Math.min(100, Number(mobAttack) || 0)),
      speed: Math.max(0.2, Math.min(5, Number(mobSpeed) || 1.2)),
      scale: Math.max(0.4, Math.min(4, Number(mobScale) || 1)),
      dropItemRef: mobDropRef,
      color: mobColor,
      textureDataUrl: mobTex || undefined,
      spawnBiomes: mobSpawnBiomes,
      spawnChance: Math.max(1, Math.min(100, Number(mobSpawnChance) || 40)),
      lootTable: existingMob?.lootTable,
      modelParts: existingMob?.modelParts,
    };
    updateSelectedMod((m) => {
      const list = m.mobs ?? [];
      return {
        ...m,
        mobs: editingMobId
          ? list.map((x) => (x.id === editingMobId ? mobData : x))
          : [mobData, ...list],
      };
    });
    flash(editingMobId ? `Updated "${mobData.name}"` : `Added "${mobData.name}" + Spawn Egg`);
    resetMobForm();
  };

  const handleSaveMobFrom3D = (mobData: CustomModMob) => {
    if (!selectedMod) return;
    updateSelectedMod((m) => {
      const list = m.mobs ?? [];
      const exists = list.some((x) => x.id === mobData.id);
      return {
        ...m,
        mobs: exists ? list.map((x) => (x.id === mobData.id ? mobData : x)) : [mobData, ...list],
      };
    });
    setMobEditorTarget(null);
    flash(`Saved 3D mob "${mobData.name}" + Spawn Egg`);
  };

  const handleImportMobFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedMod) return;
    const text = await file.text();
    const res = parseMobFileJson(text);
    if (!res.ok) {
      flash(res.error, 'err');
      return;
    }
    updateSelectedMod((m) => ({
      ...m,
      mobs: [res.mob, ...(m.mobs ?? [])],
    }));
    flash(`Imported "${res.mob.name}" (.m2mob)`);
  };

  const startEditMob = (mb: CustomModMob) => {
    setEditingMobId(mb.id);
    setMobName(mb.name);
    setMobBehavior(mb.behavior);
    setMobMaxHp(mb.maxHp);
    setMobAttack(mb.attackDamage);
    setMobSpeed(mb.speed);
    setMobScale(mb.scale);
    setMobDropRef(mb.dropItemRef);
    setMobColor(mb.color);
    setMobTex(mb.textureDataUrl ?? '');
    setMobSpawnBiomes(mb.spawnBiomes ?? ['Nether']);
    setMobSpawnChance(mb.spawnChance ?? 40);
  };

  const deleteMob = (id: string) => {
    updateSelectedMod((m) => ({ ...m, mobs: (m.mobs ?? []).filter((x) => x.id !== id) }));
    if (editingMobId === id) resetMobForm();
    flash('Entity deleted');
  };

  const duplicateBlock = (bl: CustomModBlock) => {
    const copy: CustomModBlock = {
      ...bl,
      id: makeModId('block'),
      name: `${bl.name} Copy`.slice(0, 36),
    };
    updateSelectedMod((m) => ({ ...m, blocks: [copy, ...m.blocks] }));
    flash(`Duplicated "${bl.name}"`);
  };

  const deleteBlock = (id: string) => {
    updateSelectedMod((m) => ({ ...m, blocks: m.blocks.filter((bl) => bl.id !== id) }));
    if (editingBlockId === id) resetBlockForm();
    flash('Block deleted');
  };

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    if (!recipeGrid.some(Boolean)) {
      flash('Place at least one ingredient in the 3×3 grid.', 'err');
      return;
    }
    const outEntry = recipeLookup.get(recipeOutputRef);
    if (!outEntry) {
      flash('Pick a crafting output item or block.', 'err');
      return;
    }
    const recipe: CustomModRecipe = {
      id: editingRecipeId ?? makeModId('recipe'),
      name: recipeName.trim().slice(0, 36) || outEntry.name,
      grid: [...recipeGrid],
      outputRef: recipeOutputRef,
      outputName: outEntry.name,
      outputCount: Math.max(1, Math.min(64, Number(recipeOutputCount) || 1)),
    };
    updateSelectedMod((m) => {
      const list = m.recipes ?? [];
      return {
        ...m,
        recipes: editingRecipeId
          ? list.map((r) => (r.id === editingRecipeId ? recipe : r))
          : [recipe, ...list],
      };
    });
    flash(editingRecipeId ? `Updated recipe "${recipe.name}"` : `Saved recipe "${recipe.name}"`);
    resetRecipeForm();
  };

  const startEditRecipe = (r: CustomModRecipe) => {
    setEditingRecipeId(r.id);
    setRecipeName(r.name);
    setRecipeGrid([...r.grid]);
    setRecipeOutputRef(r.outputRef);
    setRecipeOutputCount(r.outputCount);
  };

  const deleteRecipe = (id: string) => {
    updateSelectedMod((m) => ({
      ...m,
      recipes: (m.recipes ?? []).filter((r) => r.id !== id),
    }));
    if (editingRecipeId === id) resetRecipeForm();
    flash('Recipe deleted');
  };

  const inputCls =
    'w-full px-3 py-2 rounded-md bg-[#0B0F17] border border-white/15 text-xs text-slate-100 placeholder-slate-500 select-text focus:outline-none focus:border-amber-400 transition-colors';

  const labelCls = 'block text-[11px] font-medium text-slate-400 mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0B0F17] text-slate-100"
      onKeyDown={(e) => e.stopPropagation()}
      onKeyUp={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <input
        ref={importRef}
        type="file"
        accept=".m2mod,application/json"
        className="hidden"
        onChange={handleImportPack}
      />

      {/* Top Bar */}
      <header className="flex items-center justify-between gap-4 px-5 py-3 bg-[#111622] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <PackagePlus className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="min-w-0 flex items-baseline gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
              Mod Studio
            </h1>
            {selectedMod && !creatingMod && (
              <>
                <span className="text-slate-600 text-xs">/</span>
                <span className="text-xs text-slate-300 truncate">{selectedMod.name}</span>
                <span className="text-slate-500 text-xs font-mono tabular-nums hidden sm:inline">
                  v{selectedMod.version}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#182030] hover:bg-[#222D42] text-slate-200 border border-white/10 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import .m2mod</span>
          </button>
          {selectedMod && !creatingMod && (
            <button
              type="button"
              onClick={async () => {
                const res = await downloadModPackFile(selectedMod);
                flash(res.message);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md bg-[#182030] hover:bg-[#222D42] text-slate-300 border border-white/10 cursor-pointer"
            aria-label="Close Mod Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row">
        {/* Sidebar: Mod Packs */}
        <aside className="w-full md:w-[268px] max-h-[210px] md:max-h-none shrink-0 flex flex-col bg-[#0F141F] border-b md:border-b-0 md:border-r border-white/10">
          <div className="p-3 space-y-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreatingMod(true);
                  setNameError('');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Mod</span>
              </button>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={modSearch}
                onChange={(e) => setModSearch(e.target.value)}
                onKeyDown={stopKey}
                placeholder="Search mods..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-md bg-[#0B0F17] border border-white/10 text-xs text-slate-100 placeholder-slate-500 select-text focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredMods.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-slate-500">
                {mods.length === 0 ? 'No mods created yet.' : 'No matching mods.'}
              </div>
            ) : (
              filteredMods.map((mod) => {
                const active = !creatingMod && selectedModId === mod.id;
                const rCount = mod.recipes?.length ?? 0;
                return (
                  <div
                    key={mod.id}
                    onClick={() => {
                      setSelectedModId(mod.id);
                      setCreatingMod(false);
                      resetItemForm();
                      resetBlockForm();
                      resetRecipeForm();
                    }}
                    className={`p-2.5 rounded-md border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#182132] border-amber-400/60'
                        : 'bg-transparent border-transparent hover:bg-[#141B29]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {mod.iconDataUrl ? (
                        <img
                          src={mod.iconDataUrl}
                          alt={mod.name}
                          className="w-8 h-8 rounded border border-white/15 bg-[#0B0F17] pixelated shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded border border-white/10 bg-[#1B2436] flex items-center justify-center shrink-0">
                          <Blocks className="w-4 h-4 text-amber-400" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {mod.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate tabular-nums">
                          {mod.items.length} items · {mod.blocks.length} blocks · {rCount} recipes
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleToggleMod(mod.id);
                        }}
                        className={`px-2 py-0.5 rounded border cursor-pointer font-medium ${
                          mod.enabled
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                            : 'bg-[#121722] border-white/10 text-slate-400'
                        }`}
                      >
                        {mod.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            handleDuplicateMod(mod);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                          title="Duplicate mod"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            handleDeleteMod(mod.id);
                          }}
                          className="p-1 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                          title="Delete mod"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Workbench */}
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {creatingMod || !selectedMod ? (
            <div className="flex-1 overflow-y-auto p-6 md:p-10 flex items-start justify-center">
              <form
                onSubmit={handleCreateMod}
                className="w-full max-w-lg bg-[#111622] border border-white/10 rounded-lg p-6 space-y-5"
              >
                <div>
                  <h2 className="text-lg font-semibold text-white">Create a Mod Pack</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Design custom weapons, armor, tools, food, blocks, painted textures, and crafting recipes.
                  </p>
                </div>

                <div>
                  <label className={labelCls}>Mod Name *</label>
                  <input
                    type="text"
                    value={newModName}
                    onChange={(e) => {
                      setNewModName(e.target.value);
                      if (nameError && e.target.value.trim()) setNameError('');
                    }}
                    onKeyDown={stopKey}
                    placeholder="e.g. Emerald Expansion"
                    className={inputCls}
                  />
                  {nameError && <p className="mt-1 text-xs text-rose-400">{nameError}</p>}
                </div>

                <div>
                  <label className={labelCls}>Author</label>
                  <input
                    type="text"
                    value={newModAuthor}
                    onChange={(e) => setNewModAuthor(e.target.value)}
                    onKeyDown={stopKey}
                    placeholder="Your name"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Description</label>
                  <textarea
                    rows={3}
                    value={newModDesc}
                    onChange={(e) => setNewModDesc(e.target.value)}
                    onKeyDown={stopKey}
                    placeholder="What does this mod add?"
                    className={inputCls}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                  {mods.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCreatingMod(false)}
                      className="px-4 py-2 rounded-md text-xs font-medium text-slate-300 bg-[#182030] hover:bg-[#222D42] border border-white/10 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                  >
                    Create Mod
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <>
              {/* Workspace Tabs */}
              <div className="px-5 py-2.5 bg-[#0F141F] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#0B0F17] border border-white/10 overflow-x-auto">
                  {([
                    { id: 'items', label: `Items (${selectedMod.items.length})`, Icon: Swords },
                    { id: 'blocks', label: `Blocks (${selectedMod.blocks.length})`, Icon: Box },
                    { id: 'dimensions', label: `Dimensions (${selectedMod.dimensions?.length ?? 0})`, Icon: Globe },
                    { id: 'trees', label: `Trees (${selectedMod.trees?.length ?? 0})`, Icon: Trees },
                    { id: 'biomes', label: `Biomes (${selectedMod.biomes?.length ?? 0})`, Icon: Mountain },
                    { id: 'mobs', label: `Entities (${selectedMod.mobs?.length ?? 0})`, Icon: Egg },
                    { id: 'recipes', label: `Recipes (${selectedMod.recipes?.length ?? 0})`, Icon: Hammer },
                    { id: 'settings', label: 'Pack Settings', Icon: Settings2 },
                  ] as const).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                        activeTab === id
                          ? 'bg-[#1D273A] text-amber-300'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {(activeTab === 'items' || activeTab === 'blocks') && (
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2 pointer-events-none" />
                      <input
                        type="text"
                        value={entrySearch}
                        onChange={(e) => setEntrySearch(e.target.value)}
                        onKeyDown={stopKey}
                        placeholder={`Filter ${activeTab}...`}
                        className="pl-8 pr-2.5 py-1 rounded-md bg-[#0B0F17] border border-white/10 text-xs text-slate-100 placeholder-slate-500 select-text focus:outline-none focus:border-amber-400 w-40 sm:w-52"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-5">
                {activeTab === 'items' && (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    {/* Form */}
                    <form
                      onSubmit={handleSaveItem}
                      className="xl:col-span-6 bg-[#111622] border border-white/10 rounded-lg p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                        <h2 className="text-sm font-semibold text-white">
                          {editingItemId ? 'Edit Item' : 'Create Custom Item'}
                        </h2>
                        <div className="flex flex-wrap items-center gap-1">
                          {!editingItemId && MOD_ITEM_TEMPLATES.map((tpl) => (
                            <button
                              key={tpl.name}
                              type="button"
                              onClick={() => {
                                setItemName(tpl.name);
                                setItemKind(tpl.kind);
                                setItemColor(tpl.color);
                                setItemDamage(tpl.damage);
                                setItemDurability(tpl.durability);
                                setItemSpeed(tpl.speedMultiplier);
                                setItemHunger(tpl.hungerRestore);
                                setItemHealth(tpl.healthRestore);
                                setItemArmorSlot(tpl.armorSlot ?? 'chestplate');
                                setItemDefense(tpl.defense ?? 6);
                                setItemRarity(tpl.rarity ?? 'rare');
                                setItemEffect(tpl.effect ?? 'none');
                                setItemDesc(tpl.description);
                              }}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#232E44] text-slate-300 border border-white/10 cursor-pointer"
                            >
                              + {tpl.name}
                            </button>
                          ))}
                          {editingItemId && (
                            <button
                              type="button"
                              onClick={resetItemForm}
                              className="text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Item Name *</label>
                          <input
                            type="text"
                            value={itemName}
                            onChange={(e) => setItemName(e.target.value)}
                            onKeyDown={stopKey}
                            placeholder="e.g. Frostbite Blade"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Type</label>
                          <select
                            value={itemKind}
                            onChange={(e) => setItemKind(e.target.value as CustomModItemKind)}
                            className={inputCls}
                          >
                            {ITEM_KINDS.map((k) => (
                              <option key={k.id} value={k.id}>{k.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <ModPixelPainter
                        value={itemTex}
                        baseColor={itemColor}
                        onChange={setItemTex}
                        onColorPick={setItemColor}
                        label="Item Texture (16×16)"
                      />

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {itemKind !== 'armor' && (
                          <div>
                            <label className={labelCls}>Damage</label>
                            <input
                              type="number"
                              min={0}
                              max={999}
                              value={itemDamage}
                              onChange={(e) => setItemDamage(Number(e.target.value))}
                              onKeyDown={stopKey}
                              className={`${inputCls} font-mono tabular-nums`}
                            />
                          </div>
                        )}
                        <div>
                          <label className={labelCls}>Durability</label>
                          <input
                            type="number"
                            min={1}
                            max={99999}
                            value={itemDurability}
                            onChange={(e) => setItemDurability(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                        {itemKind === 'armor' && (
                          <>
                            <div>
                              <label className={labelCls}>Armor Slot</label>
                              <select
                                value={itemArmorSlot}
                                onChange={(e) => setItemArmorSlot(e.target.value as ArmorSlotKind)}
                                className={inputCls}
                              >
                                {ARMOR_SLOTS.map((s) => (
                                  <option key={s.id} value={s.id}>{s.label}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className={labelCls}>Defense</label>
                              <input
                                type="number"
                                min={1}
                                max={50}
                                value={itemDefense}
                                onChange={(e) => setItemDefense(Number(e.target.value))}
                                onKeyDown={stopKey}
                                className={`${inputCls} font-mono tabular-nums`}
                              />
                            </div>
                          </>
                        )}
                        {itemKind === 'bow' && (
                          <div>
                            <label className={labelCls}>Ranged Power</label>
                            <input
                              type="number"
                              min={1}
                              max={200}
                              value={itemRangedPower}
                              onChange={(e) => setItemRangedPower(Number(e.target.value))}
                              onKeyDown={stopKey}
                              className={`${inputCls} font-mono tabular-nums`}
                            />
                          </div>
                        )}
                        {itemKind === 'food' && (
                          <>
                            <div>
                              <label className={labelCls}>Hunger</label>
                              <input
                                type="number"
                                min={0}
                                max={20}
                                value={itemHunger}
                                onChange={(e) => setItemHunger(Number(e.target.value))}
                                onKeyDown={stopKey}
                                className={`${inputCls} font-mono tabular-nums`}
                              />
                            </div>
                            <div>
                              <label className={labelCls}>Heal</label>
                              <input
                                type="number"
                                min={0}
                                max={20}
                                value={itemHealth}
                                onChange={(e) => setItemHealth(Number(e.target.value))}
                                onKeyDown={stopKey}
                                className={`${inputCls} font-mono tabular-nums`}
                              />
                            </div>
                          </>
                        )}
                        {(itemKind === 'pickaxe' || itemKind === 'axe' || itemKind === 'shovel' || itemKind === 'sword' || itemKind === 'bow') && (
                          <div>
                            <label className={labelCls}>Speed</label>
                            <input
                              type="number"
                              step={0.1}
                              min={0.2}
                              max={20}
                              value={itemSpeed}
                              onChange={(e) => setItemSpeed(Number(e.target.value))}
                              onKeyDown={stopKey}
                              className={`${inputCls} font-mono tabular-nums`}
                            />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelCls}>Rarity</label>
                          <select
                            value={itemRarity}
                            onChange={(e) => setItemRarity(e.target.value as ModRarity)}
                            className={inputCls}
                          >
                            {(Object.keys(MOD_RARITY_META) as ModRarity[]).map((rk) => (
                              <option key={rk} value={rk}>{MOD_RARITY_META[rk].label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Effect / Enchantment</label>
                          <select
                            value={itemEffect}
                            onChange={(e) => setItemEffect(e.target.value as ModEffect)}
                            className={inputCls}
                          >
                            {(Object.keys(MOD_EFFECT_META) as ModEffect[]).map((ek) => (
                              <option key={ek} value={ek}>{MOD_EFFECT_META[ek]}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Max Stack</label>
                          <input
                            type="number"
                            min={1}
                            max={64}
                            value={itemStackSize}
                            onChange={(e) => setItemStackSize(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelCls}>Notes / Tooltip</label>
                        <input
                          type="text"
                          value={itemDesc}
                          onChange={(e) => setItemDesc(e.target.value)}
                          onKeyDown={stopKey}
                          placeholder="Short description shown in inventory..."
                          className={inputCls}
                        />
                      </div>

                      {/* Live In-Game Tooltip Preview */}
                      <div className="flex items-center gap-3 p-3 rounded-md bg-[#0B0F17] border border-white/10">
                        {itemTex ? (
                          <img src={itemTex} alt="" className="w-10 h-10 rounded border border-white/15 pixelated shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded border border-white/15 shrink-0" style={{ backgroundColor: itemColor }} />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate" style={{ color: MOD_RARITY_META[itemRarity].color }}>
                            {itemName.trim() || 'Untitled Item'}
                            <span className="text-slate-500 font-normal ml-1.5">· {MOD_RARITY_META[itemRarity].label}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {itemDesc.trim() || `Custom ${itemKind}`}
                            {itemEffect !== 'none' ? ` · ${MOD_EFFECT_META[itemEffect]}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          {editingItemId ? 'Save Changes' : 'Add to Creative Inventory'}
                        </button>
                      </div>
                    </form>

                    {/* Existing Items */}
                    <div className="xl:col-span-6 space-y-3">
                      <div className="flex flex-wrap items-center gap-1">
                        {(['all', ...ITEM_KINDS.map((k) => k.id)] as const).map((kf) => (
                          <button
                            key={kf}
                            type="button"
                            onClick={() => setKindFilter(kf)}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer capitalize ${
                              kindFilter === kf
                                ? 'bg-[#1D273A] text-amber-300 border-amber-400/50'
                                : 'bg-[#111622] text-slate-400 border-white/10 hover:text-white'
                            }`}
                          >
                            {kf}
                          </button>
                        ))}
                      </div>

                      <div className="bg-[#111622] border border-white/10 rounded-lg divide-y divide-white/5">
                        {filteredItems.length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-500">
                            No custom items yet. Use the workbench to create your first item.
                          </div>
                        ) : (
                          filteredItems.map((it) => (
                            <div
                              key={it.id}
                              className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-white/[0.03]"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {it.textureDataUrl ? (
                                  <img
                                    src={it.textureDataUrl}
                                    alt={it.name}
                                    className="w-9 h-9 rounded border border-white/15 bg-[#0B0F17] pixelated shrink-0"
                                  />
                                ) : (
                                  <div
                                    className="w-9 h-9 rounded border border-white/15 flex items-center justify-center shrink-0"
                                    style={{ backgroundColor: `${it.color}28` }}
                                  >
                                    {it.kind === 'armor' ? (
                                      <Shield className="w-4 h-4" style={{ color: it.color }} />
                                    ) : (
                                      <Sparkles className="w-4 h-4" style={{ color: it.color }} />
                                    )}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-white truncate">{it.name}</div>
                                  <div className="text-[11px] text-slate-400 tabular-nums capitalize">
                                    {it.kind === 'armor'
                                      ? `${it.armorSlot ?? 'chestplate'} · DEF ${it.defense ?? 6} · DUR ${it.durability}`
                                      : it.kind === 'food'
                                        ? `Food · +${it.hungerRestore} hunger · +${it.healthRestore} hp`
                                        : it.kind === 'bow'
                                          ? `Ranged · PWR ${it.rangedPower ?? 12} · DUR ${it.durability}`
                                          : `${it.kind} · DMG ${it.damage} · DUR ${it.durability}`}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditItem(it)}
                                  className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                  title="Edit item"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => duplicateItem(it)}
                                  className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                  title="Duplicate item"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteItem(it.id)}
                                  className="p-1.5 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                                  title="Delete item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'blocks' && (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <form
                      onSubmit={handleSaveBlock}
                      className="xl:col-span-6 bg-[#111622] border border-white/10 rounded-lg p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                        <h2 className="text-sm font-semibold text-white">
                          {editingBlockId ? 'Edit Block' : 'Create Custom Block'}
                        </h2>
                        <div className="flex flex-wrap items-center gap-1">
                          {!editingBlockId && MOD_BLOCK_TEMPLATES.map((tpl) => (
                            <button
                              key={tpl.name}
                              type="button"
                              onClick={() => {
                                setBlockName(tpl.name);
                                setBlockColor(tpl.color);
                                setBlockSolid(tpl.solid);
                                setBlockGlowing(tpl.glowing);
                                setBlockHardness(tpl.hardness);
                                setBlockLightLevel(tpl.lightLevel ?? 0);
                                setBlockStepSound(tpl.stepSound ?? 'stone');
                                setBlockFlammable(Boolean(tpl.flammable));
                                setBlockStackSize(tpl.stackSize ?? 64);
                              }}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#232E44] text-slate-300 border border-white/10 cursor-pointer"
                            >
                              + {tpl.name}
                            </button>
                          ))}
                          {editingBlockId && (
                            <button
                              type="button"
                              onClick={resetBlockForm}
                              className="text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Block Name *</label>
                          <input
                            type="text"
                            value={blockName}
                            onChange={(e) => setBlockName(e.target.value)}
                            onKeyDown={stopKey}
                            placeholder="e.g. Obsidian Crystal"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Hardness</label>
                          <input
                            type="number"
                            step={0.1}
                            min={0.2}
                            max={50}
                            value={blockHardness}
                            onChange={(e) => setBlockHardness(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                      </div>

                      {/* Six-Side Block Texture Studio + Live 3D Rotatable Cube */}
                      <div className="rounded-lg border border-white/10 bg-[#0B0F17] p-3 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">
                            6-Side Block Textures
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const src = blockFaces[activeBlockFace] || blockTex;
                                if (!src) { flash('Paint this face first.', 'err'); return; }
                                setBlockFaces({ top: src, bottom: src, north: src, south: src, east: src, west: src });
                                setBlockTex(src);
                                flash('Copied to all 6 sides');
                              }}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#232E44] text-amber-200 border border-white/10 cursor-pointer"
                            >
                              Copy → All 6
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const src = blockFaces[activeBlockFace] || blockTex;
                                if (!src) { flash('Paint this face first.', 'err'); return; }
                                setBlockFaces((p) => ({ ...p, north: src, south: src, east: src, west: src }));
                                flash('Copied to 4 side faces');
                              }}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#232E44] text-sky-200 border border-white/10 cursor-pointer"
                            >
                              Copy → 4 Sides
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const src = blockFaces.top || blockTex;
                                if (!src) { flash('Paint Top face first.', 'err'); return; }
                                setBlockFaces((p) => ({ ...p, bottom: src }));
                                flash('Copied Top → Bottom');
                              }}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#232E44] text-slate-200 border border-white/10 cursor-pointer"
                            >
                              Top → Bot
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 items-center sm:items-start">
                          <Cube6FacePreview
                            faces={blockFaces}
                            fallback={blockTex}
                            color={blockColor}
                            glowing={blockGlowing}
                          />
                          <div className="flex-1 grid grid-cols-3 gap-1.5 w-full">
                            {BLOCK_FACE_META.map(({ key, short, label }) => {
                              const url = blockFaces[key] || blockTex;
                              const active = activeBlockFace === key;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => setActiveBlockFace(key)}
                                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded border text-left cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                      : 'bg-[#121826] border-white/10 text-slate-300 hover:bg-[#1A2233]'
                                  }`}
                                  title={`Paint ${label}`}
                                >
                                  {url ? (
                                    <img
                                      src={url}
                                      alt={label}
                                      className="w-6 h-6 rounded-sm border border-white/15 pixelated shrink-0"
                                    />
                                  ) : (
                                    <span
                                      className="w-6 h-6 rounded-sm border border-white/15 shrink-0"
                                      style={{ backgroundColor: blockColor }}
                                    />
                                  )}
                                  <span className="text-[10px] font-semibold truncate">{short}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <ModPixelPainter
                          value={blockFaces[activeBlockFace] ?? blockTex}
                          baseColor={blockColor}
                          onChange={(url) => {
                            setBlockFaces((prev) => ({ ...prev, [activeBlockFace]: url }));
                            if (!blockTex || activeBlockFace === 'north' || activeBlockFace === 'top') {
                              setBlockTex(url);
                            }
                          }}
                          onColorPick={setBlockColor}
                          label={`Editing Face: ${BLOCK_FACE_META.find((f) => f.key === activeBlockFace)?.label ?? activeBlockFace} (16×16)`}
                        />
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelCls}>Step Sound</label>
                          <select
                            value={blockStepSound}
                            onChange={(e) => setBlockStepSound(e.target.value as ModStepSound)}
                            className={inputCls}
                          >
                            <option value="stone">Stone</option>
                            <option value="wood">Wood</option>
                            <option value="grass">Grass</option>
                            <option value="glass">Glass</option>
                            <option value="metal">Metal</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Light Level (0–15)</label>
                          <input
                            type="number"
                            min={0}
                            max={15}
                            value={blockGlowing ? blockLightLevel || 12 : 0}
                            disabled={!blockGlowing}
                            onChange={(e) => setBlockLightLevel(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums disabled:opacity-40`}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Stack Size</label>
                          <input
                            type="number"
                            min={1}
                            max={64}
                            value={blockStackSize}
                            onChange={(e) => setBlockStackSize(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={blockSolid}
                            onChange={(e) => setBlockSolid(e.target.checked)}
                            className="accent-amber-400"
                          />
                          <span>Solid collision</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={blockGlowing}
                            onChange={(e) => {
                              setBlockGlowing(e.target.checked);
                              if (e.target.checked && blockLightLevel === 0) setBlockLightLevel(12);
                            }}
                            className="accent-amber-400"
                          />
                          <span>Emits light</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={blockFlammable}
                            onChange={(e) => setBlockFlammable(e.target.checked)}
                            className="accent-amber-400"
                          />
                          <span>Flammable</span>
                        </label>
                      </div>

                      <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          {editingBlockId ? 'Save Changes' : 'Add to Creative Inventory'}
                        </button>
                      </div>
                    </form>

                    <div className="xl:col-span-6 bg-[#111622] border border-white/10 rounded-lg divide-y divide-white/5">
                      {filteredBlocks.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          No custom blocks yet. Paint a block texture and add it here.
                        </div>
                      ) : (
                        filteredBlocks.map((bl) => (
                          <div
                            key={bl.id}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-white/[0.03]"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {bl.textureDataUrl ? (
                                <img
                                  src={bl.textureDataUrl}
                                  alt={bl.name}
                                  className="w-9 h-9 rounded border border-white/15 bg-[#0B0F17] pixelated shrink-0"
                                />
                              ) : (
                                <div
                                  className="w-9 h-9 rounded border border-white/15 shrink-0"
                                  style={{ backgroundColor: bl.color }}
                                />
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-white truncate">{bl.name}</div>
                                <div className="text-[11px] text-slate-400 tabular-nums">
                                  Hardness {bl.hardness.toFixed(1)} · {bl.solid ? 'Solid' : 'Non-solid'}
                                  {bl.glowing ? ' · Glowing' : ''}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditBlock(bl)}
                                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                title="Edit block"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateBlock(bl)}
                                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                title="Duplicate block"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteBlock(bl.id)}
                                className="p-1.5 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                                title="Delete block"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'dimensions' && (() => {
                  const blockOptions = recipeCatalog.filter((entry) => {
                    if (entry.custom) {
                      return selectedMod.blocks.some((b) => `mod:${b.id}` === entry.ref);
                    }
                    const def = ITEM_DEFS[entry.ref];
                    return def?.placeBlock !== undefined || entry.ref === 'water';
                  });
                  const getSwatch = (ref: string) => {
                    if (ref === 'air') return { name: 'Air (Empty)', color: '#0F172A', icon: '' };
                    if (ref === 'water') return { name: 'Water', color: '#0EA5E9', icon: '' };
                    const hit = recipeLookup.get(ref);
                    return {
                      name: hit?.name ?? ref,
                      color: hit?.color ?? '#64748B',
                      icon: hit?.icon ?? '',
                    };
                  };
                  const topS = getSwatch(dimTopBlock);
                  const midS = getSwatch(dimMidBlock);
                  const botS = getSwatch(dimBottomBlock);
                  const frameS = getSwatch(dimPortalFrame);
                  const portalCustomBlocks = selectedMod.blocks.map((b) => ({
                    ref: `mod:${b.id}`,
                    label: `${b.name} (Custom)`,
                  }));

                  return (
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                      <form
                        onSubmit={handleSaveDimension}
                        className="xl:col-span-7 bg-[#111622] border border-white/10 rounded-lg p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Globe className="w-4 h-4 text-sky-400" />
                            <span>{editingDimId ? 'Edit Dimension' : 'Dimension Creator'}</span>
                          </h2>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => dimImportRef.current?.click()}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#232E44] text-slate-200 border border-white/10 cursor-pointer"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Import .m2dim</span>
                            </button>
                            <input
                              ref={dimImportRef}
                              type="file"
                              accept=".m2dim,.json"
                              className="hidden"
                              onChange={handleImportDimension}
                            />
                            {editingDimId && (
                              <button
                                type="button"
                                onClick={resetDimForm}
                                className="text-xs text-slate-400 hover:text-white cursor-pointer"
                              >
                                Cancel Edit
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Presets */}
                        {!editingDimId && (
                          <div className="space-y-1">
                            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                              Quick Dimension Presets
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {MOD_DIMENSION_PRESETS.map((p) => (
                                <button
                                  key={p.name}
                                  type="button"
                                  onClick={() => {
                                    setDimName(p.name);
                                    setDimDesc(p.description ?? '');
                                    setDimTopBlock(p.topBlock);
                                    setDimMidBlock(p.midBlock);
                                    setDimBottomBlock(p.bottomBlock);
                                    setDimAccentBlock(p.accentBlock);
                                    setDimLiquidBlock(p.liquidBlock);
                                    setDimPortalFrame(p.portalFrameRef);
                                    setDimPortalColor(p.portalColor);
                                    setDimSkyColor(p.skyColor);
                                    setDimFogColor(p.fogColor);
                                    setDimTerrainStyle(p.terrainStyle);
                                    setDimSurfaceDecor(p.surfaceDecor);
                                    setDimBaseHeight(p.baseHeight);
                                    setDimGravity(p.gravityScale);
                                    setDimTimeLock(p.timeLock);
                                    setDimMobPool(p.mobPool);
                                  }}
                                  className="px-2 py-1 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#243048] text-slate-200 border border-white/10 cursor-pointer flex items-center gap-1.5"
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-white/30"
                                    style={{ backgroundColor: p.portalColor }}
                                  />
                                  {p.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Live Cross-Section + Portal Frame Preview */}
                        <div
                          className="rounded-lg border border-white/15 p-3 flex items-end justify-between gap-4 relative overflow-hidden h-32"
                          style={{
                            background: `linear-gradient(180deg, ${dimSkyColor} 0%, ${dimFogColor} 100%)`,
                          }}
                        >
                          <div className="flex flex-col gap-0.5 w-44 rounded overflow-hidden border border-black/40 shadow-lg shrink-0 z-10">
                            {[
                              { label: 'Upper', s: topS, h: 'h-6' },
                              { label: 'Middle', s: midS, h: 'h-7' },
                              { label: 'Lowest', s: botS, h: 'h-7' },
                            ].map(({ label, s, h }) => (
                              <div
                                key={label}
                                className={`${h} flex items-center gap-1.5 px-2 text-[10px] font-semibold text-white/95 drop-shadow`}
                                style={{
                                  backgroundColor: s.color,
                                  backgroundImage: s.icon ? `url(${s.icon})` : undefined,
                                  backgroundSize: '24px 24px',
                                  imageRendering: 'pixelated',
                                }}
                              >
                                <span className="bg-black/55 px-1 rounded text-[9px]">{label}</span>
                                <span className="truncate bg-black/45 px-1 rounded text-[9px]">{s.name}</span>
                              </div>
                            ))}
                          </div>
                          {/* Mini Portal Frame Preview */}
                          <div className="flex flex-col items-center gap-1 z-10">
                            <div
                              className="w-16 h-20 rounded-sm p-1.5 border border-black/50 shadow-lg flex"
                              style={{
                                backgroundColor: frameS.color,
                                backgroundImage: frameS.icon ? `url(${frameS.icon})` : undefined,
                                backgroundSize: '16px 16px',
                                imageRendering: 'pixelated',
                              }}
                            >
                              <div
                                className="flex-1 rounded-[1px] animate-pulse"
                                style={{
                                  backgroundColor: `${dimPortalColor}CC`,
                                  boxShadow: `0 0 14px ${dimPortalColor}`,
                                }}
                              />
                            </div>
                            <span className="text-[9px] font-medium text-white/90 bg-black/55 px-1.5 py-0.5 rounded">
                              Frame: {frameS.name}
                            </span>
                          </div>
                          <div className="text-right z-10 hidden sm:block">
                            <div className="text-xs font-bold text-white drop-shadow">
                              {dimName.trim() || 'Untitled Dimension'}
                            </div>
                            <div className="text-[10px] text-white/85 capitalize">
                              {dimTerrainStyle} · {dimGravity.toFixed(2)}× Grav
                            </div>
                            <div className="text-[10px] text-white/75 capitalize">
                              Time: {dimTimeLock} · Mobs: {dimMobPool}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelCls}>Dimension Name *</label>
                            <input
                              type="text"
                              value={dimName}
                              onChange={(e) => setDimName(e.target.value)}
                              onKeyDown={stopKey}
                              placeholder="e.g. Prismarine Sky"
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Description</label>
                            <input
                              type="text"
                              value={dimDesc}
                              onChange={(e) => setDimDesc(e.target.value)}
                              onKeyDown={stopKey}
                              placeholder="Optional realm tagline"
                              className={inputCls}
                            />
                          </div>
                        </div>

                        {/* Terrain Layer Block Pickers */}
                        <div className="rounded-md border border-white/10 bg-[#0B0F17] p-3 space-y-2.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                            <Layers className="w-3.5 h-3.5 text-amber-400" />
                            <span>Layer Blocks & Portal Frame (Supports Custom Mod Blocks!)</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className={labelCls}>Upper Layer (Top)</label>
                              <select
                                value={dimTopBlock}
                                onChange={(e) => setDimTopBlock(e.target.value)}
                                className={inputCls}
                              >
                                {blockOptions.map((o) => (
                                  <option key={`t-${o.ref}`} value={o.ref}>
                                    {o.custom ? `★ ${o.name}` : o.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className={labelCls}>Middle Layer</label>
                              <select
                                value={dimMidBlock}
                                onChange={(e) => setDimMidBlock(e.target.value)}
                                className={inputCls}
                              >
                                {blockOptions.map((o) => (
                                  <option key={`m-${o.ref}`} value={o.ref}>
                                    {o.custom ? `★ ${o.name}` : o.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className={labelCls}>Lowest Layer (Deep)</label>
                              <select
                                value={dimBottomBlock}
                                onChange={(e) => setDimBottomBlock(e.target.value)}
                                className={inputCls}
                              >
                                {blockOptions.map((o) => (
                                  <option key={`b-${o.ref}`} value={o.ref}>
                                    {o.custom ? `★ ${o.name}` : o.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className={labelCls}>Accent / Pillar Block</label>
                              <select
                                value={dimAccentBlock}
                                onChange={(e) => setDimAccentBlock(e.target.value)}
                                className={inputCls}
                              >
                                {blockOptions.map((o) => (
                                  <option key={`a-${o.ref}`} value={o.ref}>
                                    {o.custom ? `★ ${o.name}` : o.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className={labelCls}>Basin Fill</label>
                              <select
                                value={dimLiquidBlock}
                                onChange={(e) => setDimLiquidBlock(e.target.value)}
                                className={inputCls}
                              >
                                <option value="air">Air (Empty)</option>
                                <option value="water">Water</option>
                                <option value="magma_block">Magma Block</option>
                                {blockOptions.map((o) => (
                                  <option key={`l-${o.ref}`} value={o.ref}>
                                    {o.custom ? `★ ${o.name}` : o.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className={labelCls}>Portal Frame Block</label>
                              <select
                                value={dimPortalFrame}
                                onChange={(e) => setDimPortalFrame(e.target.value)}
                                className={inputCls}
                              >
                                <optgroup label="Custom Mod Blocks">
                                  {portalCustomBlocks.length === 0 ? (
                                    <option disabled value="__none__">No custom blocks yet</option>
                                  ) : (
                                    portalCustomBlocks.map((pb) => (
                                      <option key={pb.ref} value={pb.ref}>★ {pb.label}</option>
                                    ))
                                  )}
                                </optgroup>
                                <optgroup label="Classic Portal Blocks">
                                  {DIMENSION_PORTAL_BLOCK_REFS.map((pb) => (
                                    <option key={pb.ref} value={pb.ref}>{pb.label}</option>
                                  ))}
                                </optgroup>
                              </select>
                            </div>
                          </div>
                        </div>

                        {/* World Rules, Colors & Spawns */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className={labelCls}>Terrain Shape</label>
                            <select
                              value={dimTerrainStyle}
                              onChange={(e) => setDimTerrainStyle(e.target.value as DimensionTerrainStyle)}
                              className={inputCls}
                            >
                              <option value="hills">Rolling Hills</option>
                              <option value="islands">Sky Islands</option>
                              <option value="flat">Superflat</option>
                              <option value="cavern">Cavern Vault</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Decor</label>
                            <select
                              value={dimSurfaceDecor}
                              onChange={(e) => setDimSurfaceDecor(e.target.value as DimensionSurfaceDecor)}
                              className={inputCls}
                            >
                              <option value="none">None</option>
                              <option value="pillars">Pillars</option>
                              <option value="crystals">Crystals</option>
                              <option value="pools">Surface Pools</option>
                              <option value="trees">Custom Trees</option>
                              <option value="shrines">Boss Shrines</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Time Lock</label>
                            <select
                              value={dimTimeLock}
                              onChange={(e) => setDimTimeLock(e.target.value as DimensionTimeLock)}
                              className={inputCls}
                            >
                              <option value="day">Eternal Day</option>
                              <option value="sunset">Golden Sunset</option>
                              <option value="night">Eternal Night</option>
                              <option value="cycle">Day/Night Cycle</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Mob Spawns</label>
                            <select
                              value={dimMobPool}
                              onChange={(e) => setDimMobPool(e.target.value as DimensionMobPool)}
                              className={inputCls}
                            >
                              <option value="none">Peaceful (None)</option>
                              <option value="passive">Passive Animals</option>
                              <option value="nether">Zombies & Piglins</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end">
                          <div>
                            <label className={labelCls}>Sky Color</label>
                            <input
                              type="color"
                              value={dimSkyColor}
                              onChange={(e) => setDimSkyColor(e.target.value)}
                              className="w-full h-8 rounded border border-white/15 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Fog Color</label>
                            <input
                              type="color"
                              value={dimFogColor}
                              onChange={(e) => setDimFogColor(e.target.value)}
                              className="w-full h-8 rounded border border-white/15 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Portal Glow</label>
                            <input
                              type="color"
                              value={dimPortalColor}
                              onChange={(e) => setDimPortalColor(e.target.value)}
                              className="w-full h-8 rounded border border-white/15 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Height ({dimBaseHeight})</label>
                            <input
                              type="range"
                              min={8}
                              max={28}
                              step={1}
                              value={dimBaseHeight}
                              onChange={(e) => setDimBaseHeight(Number(e.target.value))}
                              className="w-full accent-sky-400 cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Gravity ({dimGravity.toFixed(2)}×)</label>
                            <input
                              type="range"
                              min={0.3}
                              max={1.8}
                              step={0.05}
                              value={dimGravity}
                              onChange={(e) => setDimGravity(Number(e.target.value))}
                              className="w-full accent-amber-400 cursor-pointer"
                            />
                          </div>
                        </div>

                        {/* Atmosphere: Fog %, Ash & Particles */}
                        <div className="p-3 rounded-lg bg-[#0B0F17] border border-white/10 space-y-2.5">
                          <div className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-slate-300" />
                            <span>Fog Density & Atmospheric Particles (Ash, Embers, Snow, Spores)</span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
                            <div>
                              <label className={labelCls}>Fog % ({dimFogPercent}%)</label>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={1}
                                value={dimFogPercent}
                                onChange={(e) => setDimFogPercent(Number(e.target.value))}
                                className="w-full accent-slate-300 cursor-pointer"
                              />
                            </div>
                            <div>
                              <label className={labelCls}>Particles</label>
                              <select
                                value={dimParticleType}
                                onChange={(e) => {
                                  const next = e.target.value as DimensionParticleType;
                                  setDimParticleType(next);
                                  const p = DIMENSION_PARTICLE_PRESETS.find((x) => x.id === next);
                                  if (p && next !== 'none') setDimParticleColor(p.defaultColor);
                                }}
                                className={inputCls}
                              >
                                {DIMENSION_PARTICLE_PRESETS.map((p) => (
                                  <option key={p.id} value={p.id}>{p.label}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className={labelCls}>Density ({dimParticleDensity}%)</label>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={dimParticleDensity}
                                onChange={(e) => setDimParticleDensity(Number(e.target.value))}
                                className="w-full accent-purple-400 cursor-pointer"
                              />
                            </div>
                            <div>
                              <label className={labelCls}>Particle Color</label>
                              <input
                                type="color"
                                value={dimParticleColor}
                                onChange={(e) => setDimParticleColor(e.target.value)}
                                className="w-full h-8 rounded border border-white/15 bg-transparent cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Dimension Trees Selector */}
                        <div className="p-3 rounded-lg bg-[#0B0F17] border border-white/10 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
                              <Trees className="w-3.5 h-3.5" />
                              <span>Dimension Trees Selector</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveTab('trees')}
                              className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                            >
                              + Create Custom Tree
                            </button>
                          </div>
                          {(selectedMod.trees ?? []).length === 0 ? (
                            <p className="text-[11px] text-slate-500">
                              No custom trees yet. Switch to the Trees tab to make Ruby/custom-block trees!
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {(selectedMod.trees ?? []).map((t) => {
                                const picked = dimTreeIds.includes(t.id);
                                return (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() =>
                                      setDimTreeIds((prev) =>
                                        prev.includes(t.id) ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                                      )
                                    }
                                    className={`px-2.5 py-1 rounded-md text-[11px] border cursor-pointer transition-colors ${
                                      picked
                                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                        : 'bg-[#121722] border-white/10 text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {picked ? '✓ ' : '+ '}
                                    {t.name} ({t.canopyShape})
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-white/10">
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                          >
                            {editingDimId ? 'Save Dimension' : 'Create Dimension'}
                          </button>
                        </div>
                      </form>

                      {/* Saved Dimensions List */}
                      <div className="xl:col-span-5 bg-[#111622] border border-white/10 rounded-lg divide-y divide-white/5">
                        {(selectedMod.dimensions ?? []).length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-500 space-y-1">
                            <div>No custom dimensions yet.</div>
                            <div className="text-[11px] text-slate-600">
                              Pick a preset or choose Upper/Middle/Lowest blocks + a Portal Frame block, then step inside!
                            </div>
                          </div>
                        ) : (
                          (selectedMod.dimensions ?? []).map((dim) => {
                            const pf = getSwatch(dim.portalFrameRef);
                            return (
                              <div key={dim.id} className="p-3.5 space-y-2.5 hover:bg-white/[0.02]">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      className="w-10 h-10 rounded-md border border-white/20 shrink-0 flex items-center justify-center"
                                      style={{
                                        background: `linear-gradient(135deg, ${dim.skyColor}, ${dim.fogColor})`,
                                        boxShadow: `0 0 10px ${dim.portalColor}44 inset`,
                                      }}
                                    >
                                      <Globe className="w-5 h-5" style={{ color: dim.portalColor }} />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-white truncate">{dim.name}</div>
                                      <div className="text-[10px] text-slate-400 capitalize">
                                        {dim.terrainStyle} · {dim.gravityScale.toFixed(2)}× Grav · {dim.timeLock}
                                      </div>
                                      <div className="text-[10px] text-amber-300/90 truncate">
                                        Portal Frame: {pf.name} (light w/ Flint & Steel)
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => enterDimensionNow(dim)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer"
                                      title="Teleport straight into this dimension"
                                    >
                                      <Play className="w-3 h-3" />
                                      <span>Enter</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const res = await downloadDimensionFile(dim);
                                        flash(res.message);
                                      }}
                                      className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                      title="Export .m2dim file"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => startEditDimension(dim)}
                                      className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                      title="Edit dimension"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteDimension(dim.id)}
                                      className="p-1.5 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                                      title="Delete dimension"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })()}

                {activeTab === 'trees' && (() => {
                  const blockOptions = recipeCatalog.filter((entry) => {
                    if (entry.custom) {
                      return selectedMod.blocks.some((b) => `mod:${b.id}` === entry.ref);
                    }
                    const def = ITEM_DEFS[entry.ref];
                    return def?.placeBlock !== undefined;
                  });
                  const getBlockSwatch = (ref: string) => {
                    if (!ref || ref === 'air') return { name: 'None', color: 'transparent' };
                    const hit = recipeLookup.get(ref);
                    return { name: hit?.name ?? ref, color: hit?.color ?? '#64748B' };
                  };
                  const trunkS = getBlockSwatch(treeTrunkBlock);
                  const leafS = getBlockSwatch(treeLeavesBlock);
                  const accS = getBlockSwatch(treeAccentBlock);

                  // Build tiny 7x8 voxel preview grid
                  const previewCells: Array<{ x: number; y: number; color: string; glow?: boolean }> = [];
                  const tH = treeCanopyShape === 'giant' ? 4 : Math.max(2, Math.min(4, Math.round(treeHeight / 2)));
                  for (let y = 0; y < tH; y++) {
                    previewCells.push({ x: 3, y: 7 - y, color: trunkS.color });
                    if (treeCanopyShape === 'giant') {
                      previewCells.push({ x: 4, y: 7 - y, color: trunkS.color });
                    }
                  }
                  const topRow = 7 - tH;
                  if (treeCanopyShape === 'pine') {
                    for (let r = 0; r < 3; r++) {
                      const span = 2 - r;
                      for (let dx = -span; dx <= span; dx++) {
                        previewCells.push({ x: 3 + dx, y: topRow + 1 - r, color: leafS.color, glow: treeGlowingLeaves });
                      }
                    }
                    previewCells.push({ x: 3, y: Math.max(0, topRow - 2), color: leafS.color, glow: treeGlowingLeaves });
                  } else if (treeCanopyShape === 'flat') {
                    for (let dx = -2; dx <= 2; dx++) {
                      previewCells.push({ x: 3 + dx, y: topRow, color: leafS.color, glow: treeGlowingLeaves });
                    }
                    for (let dx = -1; dx <= 1; dx++) {
                      previewCells.push({ x: 3 + dx, y: topRow - 1, color: leafS.color, glow: treeGlowingLeaves });
                    }
                  } else if (treeCanopyShape === 'weeping') {
                    for (let dx = -2; dx <= 2; dx++) {
                      previewCells.push({ x: 3 + dx, y: topRow, color: leafS.color, glow: treeGlowingLeaves });
                      if (Math.abs(dx) <= 1) {
                        previewCells.push({ x: 3 + dx, y: topRow - 1, color: leafS.color, glow: treeGlowingLeaves });
                      }
                    }
                    previewCells.push({ x: 1, y: topRow + 1, color: leafS.color, glow: treeGlowingLeaves });
                    previewCells.push({ x: 1, y: topRow + 2, color: leafS.color, glow: treeGlowingLeaves });
                    previewCells.push({ x: 5, y: topRow + 1, color: leafS.color, glow: treeGlowingLeaves });
                    previewCells.push({ x: 5, y: topRow + 2, color: leafS.color, glow: treeGlowingLeaves });
                  } else {
                    for (let dx = -2; dx <= 2; dx++) {
                      previewCells.push({ x: 3 + dx, y: topRow, color: leafS.color, glow: treeGlowingLeaves });
                    }
                    for (let dx = -1; dx <= 1; dx++) {
                      previewCells.push({ x: 3 + dx, y: topRow - 1, color: leafS.color, glow: treeGlowingLeaves });
                    }
                    if (treeAccentBlock !== 'air') {
                      previewCells.push({ x: 2, y: topRow, color: accS.color, glow: true });
                      previewCells.push({ x: 4, y: topRow - 1, color: accS.color, glow: true });
                    }
                  }

                  return (
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                      <form
                        onSubmit={handleSaveTree}
                        className="xl:col-span-7 bg-[#111622] border border-white/10 rounded-lg p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Trees className="w-4 h-4 text-emerald-400" />
                            <span>{editingTreeId ? 'Edit Custom Tree' : 'Trees Creator'}</span>
                          </h2>
                          {editingTreeId && (
                            <button
                              type="button"
                              onClick={resetTreeForm}
                              className="px-2.5 py-1 rounded text-[11px] bg-[#182030] hover:bg-[#232E44] text-slate-200 border border-white/10 cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>

                        {/* Live Voxel Preview */}
                        <div className="flex items-center gap-4 p-3 rounded-lg bg-[#0B0F17] border border-white/10">
                          <div className="w-24 h-28 grid grid-cols-7 grid-rows-8 gap-0.5 p-1.5 rounded bg-[#0F172A] border border-white/10 shrink-0">
                            {Array.from({ length: 56 }).map((_, idx) => {
                              const cx = idx % 7;
                              const cy = Math.floor(idx / 7);
                              const cell = previewCells.find((c) => c.x === cx && c.y === cy);
                              return (
                                <div
                                  key={idx}
                                  className="rounded-[2px]"
                                  style={{
                                    backgroundColor: cell ? cell.color : 'transparent',
                                    boxShadow: cell?.glow ? `0 0 6px ${cell.color}` : undefined,
                                  }}
                                />
                              );
                            })}
                          </div>
                          <div className="min-w-0 space-y-1 text-xs">
                            <div className="font-semibold text-white truncate">
                              {treeName.trim() || 'Ruby Crystal Tree'}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Trunk: <span className="text-slate-200">{trunkS.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Leaves: <span className="text-slate-200">{leafS.name}</span>
                            </div>
                            <div className="text-[11px] text-emerald-300 capitalize">
                              {treeCanopyShape} · H {treeHeight} · Radius {treeCanopyRadius} · {treeSpawnChance}% spawn
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelCls}>Tree Name *</label>
                            <input
                              type="text"
                              autoComplete="off"
                              value={treeName}
                              onChange={(e) => setTreeName(e.target.value)}
                              onKeyDown={stopKey}
                              placeholder="e.g. Ruby Blossom Tree"
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Canopy Shape</label>
                            <select
                              value={treeCanopyShape}
                              onChange={(e) => setTreeCanopyShape(e.target.value as TreeCanopyShape)}
                              className={inputCls}
                            >
                              <option value="round">Classic Round</option>
                              <option value="pine">Tall Pine</option>
                              <option value="flat">Flat Acacia</option>
                              <option value="giant">Giant 2×2 Trunk</option>
                              <option value="weeping">Weeping Vines</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className={labelCls}>Log / Trunk Block</label>
                            <select
                              value={treeTrunkBlock}
                              onChange={(e) => setTreeTrunkBlock(e.target.value)}
                              className={inputCls}
                            >
                              {blockOptions.map((o) => (
                                <option key={`tr-${o.ref}`} value={o.ref}>
                                  {o.custom ? `★ ${o.name}` : o.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Leaves Block (Ruby, Custom, etc.)</label>
                            <select
                              value={treeLeavesBlock}
                              onChange={(e) => setTreeLeavesBlock(e.target.value)}
                              className={inputCls}
                            >
                              {blockOptions.map((o) => (
                                <option key={`lv-${o.ref}`} value={o.ref}>
                                  {o.custom ? `★ ${o.name}` : o.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Fruit / Glow Accent</label>
                            <select
                              value={treeAccentBlock}
                              onChange={(e) => setTreeAccentBlock(e.target.value)}
                              className={inputCls}
                            >
                              <option value="air">None</option>
                              {blockOptions.map((o) => (
                                <option key={`ta-${o.ref}`} value={o.ref}>
                                  {o.custom ? `★ ${o.name}` : o.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div>
                            <label className={labelCls}>Trunk Height ({treeHeight})</label>
                            <input
                              type="range"
                              min={3}
                              max={14}
                              value={treeHeight}
                              onChange={(e) => setTreeHeight(Number(e.target.value))}
                              className="w-full accent-emerald-400 cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Canopy Radius ({treeCanopyRadius})</label>
                            <input
                              type="range"
                              min={1}
                              max={4}
                              value={treeCanopyRadius}
                              onChange={(e) => setTreeCanopyRadius(Number(e.target.value))}
                              className="w-full accent-emerald-400 cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Spawn Chance ({treeSpawnChance}%)</label>
                            <input
                              type="range"
                              min={5}
                              max={100}
                              step={5}
                              value={treeSpawnChance}
                              onChange={(e) => setTreeSpawnChance(Number(e.target.value))}
                              className="w-full accent-amber-400 cursor-pointer"
                            />
                          </div>
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={treeGlowingLeaves}
                            onChange={(e) => setTreeGlowingLeaves(e.target.checked)}
                            className="accent-amber-400"
                          />
                          <span>Glowing Canopy Preview</span>
                        </label>

                        <div className="flex justify-end pt-2 border-t border-white/10">
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-md text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                          >
                            {editingTreeId ? 'Save Tree' : 'Create Tree'}
                          </button>
                        </div>
                      </form>

                      <div className="xl:col-span-5 bg-[#111622] border border-white/10 rounded-lg divide-y divide-white/5">
                        {(selectedMod.trees ?? []).length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-500 space-y-1">
                            <div>No custom trees yet.</div>
                            <div className="text-[11px] text-slate-600">
                              Pick any log and leaves (like Ruby Block or your custom mod blocks) and use them in Dimensions or Biomes!
                            </div>
                          </div>
                        ) : (
                          (selectedMod.trees ?? []).map((t) => {
                            const trS = getBlockSwatch(t.trunkBlock);
                            const lvS = getBlockSwatch(t.leavesBlock);
                            return (
                              <div key={t.id} className="p-3.5 flex items-center justify-between gap-2 hover:bg-white/[0.02]">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-9 h-9 rounded border border-white/15 shrink-0 flex flex-col overflow-hidden">
                                    <div className="flex-1" style={{ backgroundColor: lvS.color }} />
                                    <div className="h-3" style={{ backgroundColor: trS.color }} />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white truncate">{t.name}</div>
                                    <div className="text-[11px] text-slate-400 truncate capitalize">
                                      {t.canopyShape} · H {t.height} · R {t.canopyRadius} · {t.spawnChance}%
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => startEditTree(t)}
                                    className="p-1.5 rounded bg-[#182030] hover:bg-[#232E44] text-slate-200 border border-white/10 cursor-pointer"
                                    title="Edit tree"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteTree(t.id)}
                                    className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/30 cursor-pointer"
                                    title="Delete tree"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })()}

                {activeTab === 'biomes' && (() => {
                  const blockOptions = recipeCatalog.filter((entry) => {
                    if (entry.custom) {
                      return selectedMod.blocks.some((b) => `mod:${b.id}` === entry.ref);
                    }
                    const def = ITEM_DEFS[entry.ref];
                    return def?.placeBlock !== undefined || entry.ref === 'water';
                  });
                  const getBlockSwatch = (ref: string) => {
                    if (ref === 'air') return { name: 'Air', color: '#0F172A' };
                    if (ref === 'water') return { name: 'Water', color: '#0EA5E9' };
                    const hit = recipeLookup.get(ref);
                    return { name: hit?.name ?? ref, color: hit?.color ?? '#64748B' };
                  };
                  const bTop = getBlockSwatch(biomeTopBlock);
                  const bMid = getBlockSwatch(biomeMidBlock);
                  const bBot = getBlockSwatch(biomeBottomBlock);

                  return (
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                      <form
                        onSubmit={handleSaveBiome}
                        className="xl:col-span-7 bg-[#111622] border border-white/10 rounded-lg p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Mountain className="w-4 h-4 text-violet-400" />
                            <span>{editingBiomeId ? 'Edit Custom Biome' : 'Biomes Creator'}</span>
                          </h2>
                          {editingBiomeId && (
                            <button
                              type="button"
                              onClick={resetBiomeForm}
                              className="px-2.5 py-1 rounded text-[11px] bg-[#182030] hover:bg-[#232E44] text-slate-200 border border-white/10 cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>

                        {/* Live Biome Strata & Atmosphere Banner */}
                        <div className="rounded-lg overflow-hidden border border-white/15">
                          <div
                            className="h-16 px-3 flex items-end justify-between pb-2"
                            style={{ background: `linear-gradient(180deg, ${biomeSkyColor}, ${biomeFogColor})` }}
                          >
                            <span className="text-xs font-semibold text-white drop-shadow">
                              {biomeName.trim() || 'Ashfall Ruby Woods'}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-black/45 text-slate-100 border border-white/15">
                              Fog {biomeFogPercent}% · {biomeParticleType}
                            </span>
                          </div>
                          <div className="h-3" style={{ backgroundColor: bTop.color }} title={`Top: ${bTop.name}`} />
                          <div className="h-3" style={{ backgroundColor: bMid.color }} title={`Mid: ${bMid.name}`} />
                          <div className="h-3" style={{ backgroundColor: bBot.color }} title={`Bottom: ${bBot.name}`} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelCls}>Biome Name *</label>
                            <input
                              type="text"
                              autoComplete="off"
                              value={biomeName}
                              onChange={(e) => setBiomeName(e.target.value)}
                              onKeyDown={stopKey}
                              placeholder="e.g. Ashfall Ruby Forest"
                              className={inputCls}
                            />
                          </div>
                          <div className="flex items-end gap-3">
                            <div className="flex-1">
                              <label className={labelCls}>Rarity ({biomeRarity}/10)</label>
                              <input
                                type="range"
                                min={1}
                                max={10}
                                value={biomeRarity}
                                onChange={(e) => setBiomeRarity(Number(e.target.value))}
                                className="w-full accent-violet-400 cursor-pointer"
                              />
                            </div>
                            <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 pb-1.5 cursor-pointer whitespace-nowrap">
                              <input
                                type="checkbox"
                                checked={biomeEnabled}
                                onChange={(e) => setBiomeEnabled(e.target.checked)}
                                className="accent-emerald-400"
                              />
                              <span>Enabled</span>
                            </label>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                          <div>
                            <label className={labelCls}>Biome Width (blocks · no max limit)</label>
                            <input
                              type="number"
                              min={16}
                              step={1}
                              value={biomeWidthBlocks}
                              onChange={(e) => setBiomeWidthBlocks(Math.max(16, Math.round(Number(e.target.value) || 16)))}
                              onKeyDown={stopKey}
                              placeholder="e.g. 144, 500, 2000, 10000..."
                              className={inputCls}
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5 pb-1">
                            {[64, 144, 500, 1500, 5000].map((w) => (
                              <button
                                key={w}
                                type="button"
                                onClick={() => setBiomeWidthBlocks(w)}
                                className={`px-2 py-1 rounded text-[10px] border cursor-pointer ${
                                  biomeWidthBlocks === w
                                    ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                                    : 'bg-[#0B0F17] border-white/10 text-slate-400 hover:text-white'
                                }`}
                              >
                                {w} blk
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className={labelCls}>Top Surface</label>
                            <select value={biomeTopBlock} onChange={(e) => setBiomeTopBlock(e.target.value)} className={inputCls}>
                              {blockOptions.map((o) => (
                                <option key={`bt-${o.ref}`} value={o.ref}>
                                  {o.custom ? `★ ${o.name}` : o.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Middle Layer</label>
                            <select value={biomeMidBlock} onChange={(e) => setBiomeMidBlock(e.target.value)} className={inputCls}>
                              {blockOptions.map((o) => (
                                <option key={`bm-${o.ref}`} value={o.ref}>
                                  {o.custom ? `★ ${o.name}` : o.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Deep Layer</label>
                            <select value={biomeBottomBlock} onChange={(e) => setBiomeBottomBlock(e.target.value)} className={inputCls}>
                              {blockOptions.map((o) => (
                                <option key={`bb-${o.ref}`} value={o.ref}>
                                  {o.custom ? `★ ${o.name}` : o.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Accent Patch</label>
                            <select value={biomeAccentBlock} onChange={(e) => setBiomeAccentBlock(e.target.value)} className={inputCls}>
                              {blockOptions.map((o) => (
                                <option key={`ba-${o.ref}`} value={o.ref}>
                                  {o.custom ? `★ ${o.name}` : o.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Water / Liquid</label>
                            <select value={biomeLiquidBlock} onChange={(e) => setBiomeLiquidBlock(e.target.value)} className={inputCls}>
                              <option value="water">Water</option>
                              <option value="air">Dry (Air)</option>
                              {blockOptions.map((o) => (
                                <option key={`bl-${o.ref}`} value={o.ref}>
                                  {o.custom ? `★ ${o.name}` : o.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Mob Spawns</label>
                            <select
                              value={biomeMobPool}
                              onChange={(e) => setBiomeMobPool(e.target.value as DimensionMobPool)}
                              className={inputCls}
                            >
                              <option value="none">Default</option>
                              <option value="passive">Passive Animals</option>
                              <option value="nether">Zombies & Piglins</option>
                            </select>
                          </div>
                        </div>

                        <div className="p-3 rounded-lg bg-[#0B0F17] border border-white/10 space-y-2.5">
                          <div className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-slate-300" />
                            <span>Sky, Fog Percentage & Ash / Particles</span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-end">
                            <div>
                              <label className={labelCls}>Sky Color</label>
                              <input
                                type="color"
                                value={biomeSkyColor}
                                onChange={(e) => setBiomeSkyColor(e.target.value)}
                                className="w-full h-8 rounded border border-white/15 bg-transparent cursor-pointer"
                              />
                            </div>
                            <div>
                              <label className={labelCls}>Fog Color</label>
                              <input
                                type="color"
                                value={biomeFogColor}
                                onChange={(e) => setBiomeFogColor(e.target.value)}
                                className="w-full h-8 rounded border border-white/15 bg-transparent cursor-pointer"
                              />
                            </div>
                            <div>
                              <label className={labelCls}>Fog % ({biomeFogPercent}%)</label>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={biomeFogPercent}
                                onChange={(e) => setBiomeFogPercent(Number(e.target.value))}
                                className="w-full accent-slate-300 cursor-pointer"
                              />
                            </div>
                            <div>
                              <label className={labelCls}>Particles</label>
                              <select
                                value={biomeParticleType}
                                onChange={(e) => {
                                  const next = e.target.value as DimensionParticleType;
                                  setBiomeParticleType(next);
                                  const p = DIMENSION_PARTICLE_PRESETS.find((x) => x.id === next);
                                  if (p && next !== 'none') setBiomeParticleColor(p.defaultColor);
                                }}
                                className={inputCls}
                              >
                                {DIMENSION_PARTICLE_PRESETS.map((p) => (
                                  <option key={p.id} value={p.id}>{p.label}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className={labelCls}>Density ({biomeParticleDensity}%)</label>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={biomeParticleDensity}
                                onChange={(e) => setBiomeParticleDensity(Number(e.target.value))}
                                className="w-full accent-violet-400 cursor-pointer"
                              />
                            </div>
                            <div>
                              <label className={labelCls}>Particle Color</label>
                              <input
                                type="color"
                                value={biomeParticleColor}
                                onChange={(e) => setBiomeParticleColor(e.target.value)}
                                className="w-full h-8 rounded border border-white/15 bg-transparent cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="p-3 rounded-lg bg-[#0B0F17] border border-white/10 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-emerald-300">Biome Custom Trees</span>
                            <button
                              type="button"
                              onClick={() => setActiveTab('trees')}
                              className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                            >
                              + Create Custom Tree
                            </button>
                          </div>
                          {(selectedMod.trees ?? []).length === 0 ? (
                            <p className="text-[11px] text-slate-500">Create a tree in the Trees tab to populate this biome!</p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {(selectedMod.trees ?? []).map((t) => {
                                const picked = biomeTreeIds.includes(t.id);
                                return (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() =>
                                      setBiomeTreeIds((prev) =>
                                        prev.includes(t.id) ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                                      )
                                    }
                                    className={`px-2.5 py-1 rounded-md text-[11px] border cursor-pointer ${
                                      picked
                                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                        : 'bg-[#121722] border-white/10 text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {picked ? '✓ ' : '+ '}
                                    {t.name}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="flex justify-end pt-2 border-t border-white/10">
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-md text-xs font-semibold bg-violet-500 hover:bg-violet-400 text-white cursor-pointer"
                          >
                            {editingBiomeId ? 'Save Biome' : 'Create Biome'}
                          </button>
                        </div>
                      </form>

                      <div className="xl:col-span-5 bg-[#111622] border border-white/10 rounded-lg divide-y divide-white/5">
                        {(selectedMod.biomes ?? []).length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-500 space-y-1">
                            <div>No custom biomes yet.</div>
                            <div className="text-[11px] text-slate-600">
                              Enabled custom biomes automatically generate across your Overworld outside spawn!
                            </div>
                          </div>
                        ) : (
                          (selectedMod.biomes ?? []).map((b) => (
                            <div key={b.id} className="p-3.5 flex items-center justify-between gap-2 hover:bg-white/[0.02]">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className="w-9 h-9 rounded border border-white/15 shrink-0"
                                  style={{ background: `linear-gradient(135deg, ${b.skyColor}, ${b.fogColor})` }}
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-white truncate">
                                    {b.name} {!b.enabled && <span className="text-slate-500">(Off)</span>}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate">
                                    Width {b.widthBlocks ?? 144} blk · Fog {b.fogPercent}% · {b.particleType} · Rarity {b.rarity}/10
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditBiome(b)}
                                  className="p-1.5 rounded bg-[#182030] hover:bg-[#232E44] text-slate-200 border border-white/10 cursor-pointer"
                                  title="Edit biome"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteBiome(b.id)}
                                  className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/30 cursor-pointer"
                                  title="Delete biome"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()}

                {activeTab === 'mobs' && (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <form
                      onSubmit={handleSaveMob}
                      className="xl:col-span-6 bg-[#111622] border border-white/10 rounded-lg p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                        <h2 className="text-sm font-semibold text-white">
                          {editingMobId ? 'Edit Entity' : 'Create Custom Entity + Spawn Egg'}
                        </h2>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            ref={mobImportRef}
                            type="file"
                            accept=".m2mob,.json"
                            onChange={handleImportMobFile}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => mobImportRef.current?.click()}
                            className="px-2 py-1 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#232E44] text-slate-200 border border-white/10 flex items-center gap-1 cursor-pointer"
                          >
                            <Upload className="w-3 h-3" /> .m2mob
                          </button>
                          <button
                            type="button"
                            onClick={() => setMobEditorTarget('new')}
                            className="px-2.5 py-1 rounded text-[10px] font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center gap-1 cursor-pointer"
                          >
                            <Box className="w-3 h-3" /> 3D Mob Editor
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                          {!editingMobId && MOD_MOB_TEMPLATES.map((tpl) => (
                            <button
                              key={tpl.name}
                              type="button"
                              onClick={() => {
                                setMobName(tpl.name);
                                setMobBehavior(tpl.behavior);
                                setMobMaxHp(tpl.maxHp);
                                setMobAttack(tpl.attackDamage);
                                setMobSpeed(tpl.speed);
                                setMobScale(tpl.scale);
                                setMobDropRef(tpl.dropItemRef);
                                setMobColor(tpl.color);
                              }}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#182030] hover:bg-[#232E44] text-slate-300 border border-white/10 cursor-pointer"
                            >
                              + {tpl.name}
                            </button>
                          ))}
                          {editingMobId && (
                            <button
                              type="button"
                              onClick={resetMobForm}
                              className="text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Entity Name *</label>
                          <input
                            type="text"
                            value={mobName}
                            onChange={(e) => setMobName(e.target.value)}
                            onKeyDown={stopKey}
                            placeholder="e.g. Frost Golem"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Behavior</label>
                          <select
                            value={mobBehavior}
                            onChange={(e) => setMobBehavior(e.target.value as ModMobBehavior)}
                            className={inputCls}
                          >
                            <option value="passive">Passive (Friendly)</option>
                            <option value="neutral">Neutral</option>
                            <option value="hostile">Hostile (Attacks Player)</option>
                          </select>
                        </div>
                      </div>

                      <ModPixelPainter
                        value={mobTex}
                        baseColor={mobColor}
                        onChange={setMobTex}
                        onColorPick={setMobColor}
                        label="Spawn Egg / Icon (16×16)"
                      />

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <label className={labelCls}>Max HP</label>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={mobMaxHp}
                            onChange={(e) => setMobMaxHp(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Damage</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={mobAttack}
                            onChange={(e) => setMobAttack(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Speed</label>
                          <input
                            type="number"
                            step={0.1}
                            min={0.2}
                            max={5}
                            value={mobSpeed}
                            onChange={(e) => setMobSpeed(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Scale</label>
                          <input
                            type="number"
                            step={0.1}
                            min={0.4}
                            max={4}
                            value={mobScale}
                            onChange={(e) => setMobScale(Number(e.target.value))}
                            onKeyDown={stopKey}
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelCls}>Drops on Defeat</label>
                        <select
                          value={mobDropRef}
                          onChange={(e) => setMobDropRef(e.target.value)}
                          className={inputCls}
                        >
                          {recipeCatalog.map((c) => (
                            <option key={c.ref} value={c.ref}>
                              {c.custom ? `[Mod] ${c.name}` : c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between">
                          <label className={labelCls}>Spawn Biomes</label>
                          <span className="text-[11px] font-mono text-amber-300">{mobSpawnChance}% chance</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={100}
                          value={mobSpawnChance}
                          onChange={(e) => setMobSpawnChance(Number(e.target.value))}
                          className="w-full accent-amber-400"
                        />
                        <div className="flex flex-wrap gap-1">
                          {MOD_SPAWN_BIOME_OPTIONS.map((biome) => {
                            const on = mobSpawnBiomes.includes(biome);
                            return (
                              <button
                                key={biome}
                                type="button"
                                onClick={() =>
                                  setMobSpawnBiomes((prev) =>
                                    prev.includes(biome) ? prev.filter((x) => x !== biome) : [...prev, biome]
                                  )
                                }
                                className={`px-2 py-0.5 rounded text-[10px] border cursor-pointer ${
                                  on
                                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                                    : 'bg-[#182030] border-white/10 text-slate-400 hover:text-white'
                                }`}
                              >
                                {biome}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => setMobEditorTarget('new')}
                          className="px-3 py-2 rounded-md text-xs font-medium bg-[#182030] hover:bg-[#243048] text-sky-300 border border-sky-400/30 cursor-pointer flex items-center gap-1"
                        >
                          <Box className="w-3.5 h-3.5" /> Design in 3D
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          {editingMobId ? 'Save Entity' : 'Add Entity + Egg'}
                        </button>
                      </div>
                    </form>

                    <div className="xl:col-span-6 bg-[#111622] border border-white/10 rounded-lg divide-y divide-white/5">
                      {(selectedMod.mobs ?? []).length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          No custom entities yet. Each entity automatically adds its Spawn Egg to Creative Inventory.
                        </div>
                      ) : (
                        (selectedMod.mobs ?? []).map((mb) => (
                          <div
                            key={mb.id}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-white/[0.03]"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {mb.textureDataUrl ? (
                                <img
                                  src={mb.textureDataUrl}
                                  alt={mb.name}
                                  className="w-9 h-9 rounded border border-white/15 bg-[#0B0F17] pixelated shrink-0"
                                />
                              ) : (
                                <div
                                  className="w-9 h-9 rounded border border-white/15 flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: `${mb.color}33` }}
                                >
                                  <Egg className="w-4 h-4" style={{ color: mb.color }} />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-white truncate">{mb.name}</div>
                                <div className="text-[11px] text-slate-400 tabular-nums capitalize">
                                  {mb.behavior} · HP {mb.maxHp} · DMG {mb.attackDamage} · {(mb.modelParts?.length ?? 0)} parts
                                  {mb.spawnBiomes?.length ? ` · ${mb.spawnBiomes.slice(0, 2).join(', ')}` : ''}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => setMobEditorTarget(mb)}
                                className="px-2 py-1 rounded text-[10px] font-semibold bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/30 cursor-pointer flex items-center gap-1"
                                title="Edit 3D model"
                              >
                                <Box className="w-3 h-3" /> 3D
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await downloadMobFile(mb);
                                  flash(res.message);
                                }}
                                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                title="Export .m2mob"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditMob(mb)}
                                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                title="Edit entity"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteMob(mb.id)}
                                className="p-1.5 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                                title="Delete entity"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'recipes' && (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <form
                      onSubmit={handleSaveRecipe}
                      className="xl:col-span-6 bg-[#111622] border border-white/10 rounded-lg p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                        <h2 className="text-sm font-semibold text-white">
                          {editingRecipeId ? 'Edit Recipe' : '3×3 Crafting Recipe Builder'}
                        </h2>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setRecipeGrid(emptyGrid())}
                            className="text-xs text-slate-400 hover:text-white cursor-pointer"
                          >
                            Clear Grid
                          </button>
                          {editingRecipeId && (
                            <button
                              type="button"
                              onClick={resetRecipeForm}
                              className="text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Recipe Name</label>
                          <input
                            type="text"
                            value={recipeName}
                            onChange={(e) => setRecipeName(e.target.value)}
                            onKeyDown={stopKey}
                            placeholder="Optional label"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Ingredient Brush</label>
                          <select
                            value={recipeBrush}
                            onChange={(e) => setRecipeBrush(e.target.value)}
                            className={inputCls}
                          >
                            <option value="">Empty (Erase Slot)</option>
                            {recipeCatalog.map((c) => (
                              <option key={c.ref} value={c.ref}>
                                {c.custom ? `[Mod] ${c.name}` : c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-5 py-2">
                        <div>
                          <div className="text-[11px] text-slate-400 mb-1.5">Click slots to place ingredient</div>
                          <div className="grid grid-cols-3 gap-1.5 p-2 rounded-md bg-[#0B0F17] border border-white/10">
                            {recipeGrid.map((slotRef, idx) => {
                              const entry = slotRef ? recipeLookup.get(slotRef) : undefined;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() =>
                                    setRecipeGrid((prev) =>
                                      prev.map((v, i) => (i === idx ? (v === recipeBrush ? '' : recipeBrush) : v))
                                    )
                                  }
                                  className="w-12 h-12 rounded bg-[#161D2C] hover:bg-[#1F293D] border border-white/15 flex items-center justify-center cursor-pointer"
                                  title={entry ? entry.name : 'Empty slot'}
                                >
                                  {entry?.icon ? (
                                    <img src={entry.icon} alt={entry.name} className="w-8 h-8 pixelated" />
                                  ) : entry ? (
                                    <span
                                      className="w-6 h-6 rounded-sm"
                                      style={{ backgroundColor: entry.color }}
                                    />
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <span className="text-slate-500 text-lg font-mono">→</span>

                        <div className="flex-1 w-full space-y-2.5">
                          <div>
                            <label className={labelCls}>Output Item / Block</label>
                            <select
                              value={recipeOutputRef}
                              onChange={(e) => setRecipeOutputRef(e.target.value)}
                              className={inputCls}
                            >
                              <option value="">Select output...</option>
                              {recipeCatalog.map((c) => (
                                <option key={c.ref} value={c.ref}>
                                  {c.custom ? `[Mod] ${c.name}` : c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Output Count</label>
                            <input
                              type="number"
                              min={1}
                              max={64}
                              value={recipeOutputCount}
                              onChange={(e) => setRecipeOutputCount(Number(e.target.value))}
                              onKeyDown={stopKey}
                              className={`${inputCls} font-mono tabular-nums`}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end pt-2 border-t border-white/10">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          {editingRecipeId ? 'Save Recipe' : 'Add Recipe'}
                        </button>
                      </div>
                    </form>

                    <div className="xl:col-span-6 bg-[#111622] border border-white/10 rounded-lg divide-y divide-white/5">
                      {(selectedMod.recipes ?? []).length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          No crafting recipes defined yet.
                        </div>
                      ) : (
                        (selectedMod.recipes ?? []).map((r) => {
                          const out = recipeLookup.get(r.outputRef);
                          return (
                            <div
                              key={r.id}
                              className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/[0.03]"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="grid grid-cols-3 gap-0.5 p-1 rounded bg-[#0B0F17] border border-white/10 shrink-0">
                                  {r.grid.map((cell, i) => {
                                    const ing = cell ? recipeLookup.get(cell) : undefined;
                                    return (
                                      <div
                                        key={i}
                                        className="w-4 h-4 rounded-[2px] bg-[#161D2C] flex items-center justify-center"
                                      >
                                        {ing?.icon ? (
                                          <img src={ing.icon} alt={ing.name} className="w-3.5 h-3.5 pixelated" />
                                        ) : ing ? (
                                          <span className="w-2.5 h-2.5 rounded-[1px]" style={{ backgroundColor: ing.color }} />
                                        ) : null}
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-white truncate">{r.name}</div>
                                  <div className="text-[11px] text-slate-400 tabular-nums truncate">
                                    Output: {out?.name ?? r.outputName} ×{r.outputCount}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditRecipe(r)}
                                  className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                                  title="Edit recipe"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteRecipe(r.id)}
                                  className="p-1.5 rounded text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                                  title="Delete recipe"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'settings' && (
                  <div className="max-w-2xl bg-[#111622] border border-white/10 rounded-lg p-6 space-y-5">
                    <h2 className="text-sm font-semibold text-white pb-2 border-b border-white/10">
                      Mod Pack Settings
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Pack Name</label>
                        <input
                          type="text"
                          value={selectedMod.name}
                          onChange={(e) =>
                            updateSelectedMod((m) => ({ ...m, name: e.target.value.slice(0, 40) }))
                          }
                          onKeyDown={stopKey}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Author</label>
                        <input
                          type="text"
                          value={selectedMod.author}
                          onChange={(e) =>
                            updateSelectedMod((m) => ({ ...m, author: e.target.value.slice(0, 28) }))
                          }
                          onKeyDown={stopKey}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Version</label>
                        <input
                          type="text"
                          value={selectedMod.version}
                          onChange={(e) =>
                            updateSelectedMod((m) => ({ ...m, version: e.target.value.slice(0, 16) }))
                          }
                          onKeyDown={stopKey}
                          className={`${inputCls} font-mono tabular-nums`}
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={() => handleToggleMod(selectedMod.id)}
                          className={`w-full py-2 px-3 rounded-md text-xs font-medium border cursor-pointer ${
                            selectedMod.enabled
                              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                              : 'bg-[#182030] border-white/10 text-slate-300'
                          }`}
                        >
                          {selectedMod.enabled ? 'Pack Enabled in Game' : 'Pack Disabled'}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Description</label>
                      <textarea
                        rows={3}
                        value={selectedMod.description}
                        onChange={(e) =>
                          updateSelectedMod((m) => ({ ...m, description: e.target.value.slice(0, 180) }))
                        }
                        onKeyDown={stopKey}
                        className={inputCls}
                      />
                    </div>

                    <ModPixelPainter
                      value={selectedMod.iconDataUrl ?? ''}
                      baseColor="#F59E0B"
                      onChange={(url) => updateSelectedMod((m) => ({ ...m, iconDataUrl: url || undefined }))}
                      label="Mod Pack Icon (16×16)"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDuplicateMod(selectedMod)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium bg-[#182030] hover:bg-[#222D42] text-slate-200 border border-white/10 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplicate Pack</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await downloadModPackFile(selectedMod);
                            flash(res.message);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export .m2mod</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMod(selectedMod.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium bg-rose-600/85 hover:bg-rose-500 text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Pack</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-[60] px-3.5 py-2 rounded-md border text-xs font-medium shadow-lg ${
            toast.tone === 'err'
              ? 'bg-rose-950/95 border-rose-400/60 text-rose-200'
              : 'bg-[#141E2E]/95 border-emerald-400/50 text-emerald-200'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {mobEditorTarget && (
        <MobModelEditorModal
          initialMob={mobEditorTarget === 'new' ? null : mobEditorTarget}
          availableItems={recipeCatalog.map((c) => ({ ref: c.ref, name: c.custom ? `[Mod] ${c.name}` : c.name }))}
          onSave={handleSaveMobFrom3D}
          onClose={() => setMobEditorTarget(null)}
        />
      )}
    </div>
  );
};
