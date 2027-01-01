import React, { useMemo, useRef, useState } from 'react';
import {
  Blocks,
  Box,
  Copy,
  Download,
  Egg,
  Hammer,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CustomModBlock,
  CustomModItem,
  CustomModItemKind,
  CustomModMob,
  CustomModRecipe,
  downloadMobFile,
  downloadModPackFile,
  getProxyBlockForModBlock,
  getProxyItemForModKind,
  loadUserMods,
  makeModId,
  MOD_BLOCK_TEMPLATES,
  MOD_EFFECT_META,
  MOD_ITEM_TEMPLATES,
  MOD_MOB_TEMPLATES,
  MOD_RARITY_META,
  MOD_SPAWN_BIOME_OPTIONS,
  ModEffect,
  ModMobBehavior,
  ModRarity,
  ModStepSound,
  parseMobFileJson,
  parseModPackJson,
  saveUserMods,
  UserMod,
} from '../game/modStorage';
import { ALL_ITEM_IDS, ArmorSlotKind, ITEM_DEFS } from '../game/types';
import { getItemIconDataUrl } from '../game/textures';
import { ModPixelPainter } from './ModPixelPainter';
import { MobModelEditorModal } from './MobModelEditorModal';

interface ModCreatorModalProps {
  onClose: () => void;
}

type StudioTab = 'items' | 'blocks' | 'mobs' | 'recipes' | 'settings';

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

  // Block form (create or edit)
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [blockName, setBlockName] = useState('');
  const [blockColor, setBlockColor] = useState('#8B5CF6');
  const [blockTex, setBlockTex] = useState('');
  const [blockSolid, setBlockSolid] = useState(true);
  const [blockGlowing, setBlockGlowing] = useState(false);
  const [blockHardness, setBlockHardness] = useState(2.5);
  const [blockLightLevel, setBlockLightLevel] = useState(0);
  const [blockStepSound, setBlockStepSound] = useState<ModStepSound>('stone');
  const [blockFlammable, setBlockFlammable] = useState(false);
  const [blockStackSize, setBlockStackSize] = useState(64);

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
    setBlockSolid(true);
    setBlockGlowing(false);
    setBlockHardness(2.5);
    setBlockLightLevel(0);
    setBlockStepSound('stone');
    setBlockFlammable(false);
    setBlockStackSize(64);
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
    const blockData: CustomModBlock = {
      id: editingBlockId ?? makeModId('block'),
      name: trimmed.slice(0, 36),
      textureDataUrl: blockTex || undefined,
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
    setBlockSolid(bl.solid);
    setBlockGlowing(bl.glowing);
    setBlockHardness(bl.hardness);
    setBlockLightLevel(bl.lightLevel ?? 0);
    setBlockStepSound(bl.stepSound ?? 'stone');
    setBlockFlammable(Boolean(bl.flammable));
    setBlockStackSize(bl.stackSize ?? 64);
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
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0B0F17] text-slate-100">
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
              onClick={() => {
                downloadModPackFile(selectedMod);
                flash(`Exported "${selectedMod.name}.m2mod"`);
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

                      <ModPixelPainter
                        value={blockTex}
                        baseColor={blockColor}
                        onChange={setBlockTex}
                        onColorPick={setBlockColor}
                        label="Block Face Texture (16×16)"
                      />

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
                                onClick={() => downloadMobFile(mb)}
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
                          onClick={() => {
                            downloadModPackFile(selectedMod);
                            flash(`Exported "${selectedMod.name}.m2mod"`);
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
