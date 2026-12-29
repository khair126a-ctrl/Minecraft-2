import React, { useMemo, useRef, useState } from 'react';
import {
  CustomModBlock,
  CustomModItem,
  CustomModItemKind,
  downscaleTextureDataUrl,
  getProxyBlockForModBlock,
  getProxyItemForModKind,
  loadUserMods,
  makeModId,
  saveUserMods,
  UserMod,
} from '../game/modStorage';

interface ModCreatorModalProps {
  onClose: () => void;
}

const ITEM_KINDS: Array<{ id: CustomModItemKind; label: string }> = [
  { id: 'sword', label: 'Sword' },
  { id: 'pickaxe', label: 'Pickaxe' },
  { id: 'axe', label: 'Axe' },
  { id: 'shovel', label: 'Shovel' },
  { id: 'food', label: 'Food' },
  { id: 'item', label: 'Item' },
];

export const ModCreatorModal: React.FC<ModCreatorModalProps> = ({ onClose }) => {
  const [mods, setMods] = useState<UserMod[]>(() => loadUserMods());
  const [selectedModId, setSelectedModId] = useState<string | null>(null);
  const [creatingMod, setCreatingMod] = useState<boolean>(() => loadUserMods().length === 0);
  const [newModName, setNewModName] = useState('');
  const [newModAuthor, setNewModAuthor] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [nameError, setNameError] = useState('');

  const [activeTab, setActiveTab] = useState<'items' | 'blocks'>('items');
  const [statusMsg, setStatusMsg] = useState('');

  // New Item form state
  const [itemName, setItemName] = useState('');
  const [itemKind, setItemKind] = useState<CustomModItemKind>('sword');
  const [itemColor, setItemColor] = useState('#38BDF8');
  const [itemTex, setItemTex] = useState('');
  const [itemDamage, setItemDamage] = useState(10);
  const [itemDurability, setItemDurability] = useState(500);
  const [itemSpeed, setItemSpeed] = useState(1.6);
  const [itemHunger, setItemHunger] = useState(6);
  const [itemHealth, setItemHealth] = useState(2);
  const [itemDesc, setItemDesc] = useState('');

  // New Block form state
  const [blockName, setBlockName] = useState('');
  const [blockColor, setBlockColor] = useState('#8B5CF6');
  const [blockTex, setBlockTex] = useState('');
  const [blockSolid, setBlockSolid] = useState(true);
  const [blockGlowing, setBlockGlowing] = useState(false);
  const [blockHardness, setBlockHardness] = useState(2.5);

  const itemFileRef = useRef<HTMLInputElement>(null);
  const blockFileRef = useRef<HTMLInputElement>(null);

  const selectedMod = useMemo(
    () => mods.find((m) => m.id === selectedModId) ?? null,
    [mods, selectedModId]
  );

  const persist = (next: UserMod[]) => {
    setMods(next);
    saveUserMods(next);
  };

  const flash = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg((cur) => (cur === msg ? '' : cur)), 2400);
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
      description: newModDesc.trim().slice(0, 140),
      version: '1.0.0',
      enabled: true,
      createdAt: now,
      updatedAt: now,
      blocks: [],
      items: [],
    };
    const next = [created, ...mods];
    persist(next);
    setSelectedModId(created.id);
    setCreatingMod(false);
    setNewModName('');
    setNewModAuthor('');
    setNewModDesc('');
    flash(`Created mod "${created.name}"`);
  };

  const handleToggleMod = (id: string) => {
    persist(
      mods.map((m) => (m.id === id ? { ...m, enabled: !m.enabled, updatedAt: Date.now() } : m))
    );
  };

  const handleDeleteMod = (id: string) => {
    const next = mods.filter((m) => m.id !== id);
    persist(next);
    if (selectedModId === id) {
      setSelectedModId(null);
      if (next.length === 0) setCreatingMod(true);
    }
    flash('Mod deleted');
  };

  const handleUploadTex = async (
    file: File | undefined,
    setter: (dataUrl: string) => void
  ) => {
    if (!file) return;
    try {
      const url = await downscaleTextureDataUrl(file, 64);
      setter(url);
      flash('Texture loaded from gallery!');
    } catch {
      flash('Could not load image.');
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    const trimmed = itemName.trim();
    if (!trimmed) {
      flash('Item name is required!');
      return;
    }
    const newItem: CustomModItem = {
      id: makeModId('item'),
      name: trimmed.slice(0, 32),
      kind: itemKind,
      textureDataUrl: itemTex || undefined,
      color: itemColor,
      damage: Math.max(1, Math.min(999, Number(itemDamage) || 1)),
      durability: Math.max(1, Math.min(99999, Number(itemDurability) || 100)),
      speedMultiplier: Math.max(0.5, Math.min(10, Number(itemSpeed) || 1)),
      hungerRestore: Math.max(0, Math.min(20, Number(itemHunger) || 0)),
      healthRestore: Math.max(0, Math.min(20, Number(itemHealth) || 0)),
      description: itemDesc.trim().slice(0, 100),
      proxyItemId: getProxyItemForModKind(itemKind),
    };
    persist(
      mods.map((m) =>
        m.id === selectedMod.id
          ? { ...m, updatedAt: Date.now(), items: [...m.items, newItem] }
          : m
      )
    );
    setItemName('');
    setItemTex('');
    setItemDesc('');
    flash(`Added "${newItem.name}" to ${selectedMod.name}`);
  };

  const handleDeleteItem = (itemId: string) => {
    if (!selectedMod) return;
    persist(
      mods.map((m) =>
        m.id === selectedMod.id
          ? { ...m, updatedAt: Date.now(), items: m.items.filter((i) => i.id !== itemId) }
          : m
      )
    );
  };

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMod) return;
    const trimmed = blockName.trim();
    if (!trimmed) {
      flash('Block name is required!');
      return;
    }
    const newBlock: CustomModBlock = {
      id: makeModId('block'),
      name: trimmed.slice(0, 32),
      textureDataUrl: blockTex || undefined,
      color: blockColor,
      solid: blockSolid,
      glowing: blockGlowing,
      hardness: Math.max(0.2, Math.min(50, Number(blockHardness) || 1.5)),
      baseBlockId: getProxyBlockForModBlock(blockSolid, blockGlowing),
    };
    persist(
      mods.map((m) =>
        m.id === selectedMod.id
          ? { ...m, updatedAt: Date.now(), blocks: [...m.blocks, newBlock] }
          : m
      )
    );
    setBlockName('');
    setBlockTex('');
    flash(`Added block "${newBlock.name}" to ${selectedMod.name}`);
  };

  const handleDeleteBlock = (blockId: string) => {
    if (!selectedMod) return;
    persist(
      mods.map((m) =>
        m.id === selectedMod.id
          ? { ...m, updatedAt: Date.now(), blocks: m.blocks.filter((b) => b.id !== blockId) }
          : m
      )
    );
  };

  const mcBtn =
    'bg-[#C6C6C6] hover:bg-[#D8D8D8] active:bg-[#B2B2B2] text-[#1E1E1E] font-bold border-t-2 border-l-2 border-[#FFFFFF] border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] outline outline-2 outline-[#1E1E1E] transition-colors cursor-pointer';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden bg-[#C6C6C6] text-[#1E1E1E] border-t-[3px] border-l-[3px] border-[#FFFFFF] border-b-[3px] border-r-[3px] border-b-[#555555] border-r-[#555555] outline outline-2 outline-[#141414] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#555555] bg-[#B4B4B4] px-3 py-2 sm:px-4">
          <div className="flex items-center gap-3">
            {selectedMod && (
              <button
                type="button"
                onClick={() => setSelectedModId(null)}
                className={`${mcBtn} px-2.5 py-1 text-xs`}
              >
                ← Back
              </button>
            )}
            <h2 className="font-mono text-base font-black tracking-wide text-[#222] sm:text-lg">
              {selectedMod ? `Mod: ${selectedMod.name}` : 'Mod Creator'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!selectedMod && !creatingMod && (
              <button
                type="button"
                onClick={() => setCreatingMod(true)}
                className={`${mcBtn} px-3 py-1 text-xs !bg-[#5E9C3C] !text-white !border-t-[#8BD162] !border-l-[#8BD162] !border-b-[#2F5919] !border-r-[#2F5919]`}
              >
                + Create Mod
              </button>
            )}
            <button type="button" onClick={onClose} className={`${mcBtn} px-3 py-1 text-xs`}>
              Close
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="bg-[#2F5919] px-4 py-1 text-center font-mono text-xs font-bold text-[#E6FFD6]">
            {statusMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {!selectedMod && creatingMod ? (
            <form
              onSubmit={handleCreateMod}
              className="mx-auto max-w-md space-y-3 bg-[#B4B4B4] p-4 border-t-2 border-l-2 border-[#555555] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF]"
            >
              <div className="text-center">
                <p className="font-mono text-base font-black text-[#1E1E1E]">
                  {mods.length === 0 ? 'Create a mod' : 'New Mod'}
                </p>
                {mods.length === 0 && (
                  <p className="mt-1 text-xs text-[#444]">
                    No mods yet. Give your mod a name to start adding blocks, swords &amp; items.
                  </p>
                )}
              </div>

              <div>
                <label className="block font-mono text-xs font-bold text-[#222]">
                  Mod Name <span className="text-[#991B1B]">*</span>
                </label>
                <input
                  type="text"
                  value={newModName}
                  onChange={(e) => {
                    setNewModName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="e.g. Emerald Weapons Pack"
                  className="mt-1 w-full bg-[#222] px-3 py-2 font-mono text-sm text-white border-2 border-[#555] focus:border-[#FFE536] focus:outline-none"
                  autoFocus
                />
                {nameError && (
                  <p className="mt-1 text-xs font-bold text-[#991B1B]">{nameError}</p>
                )}
              </div>

              <div>
                <label className="block font-mono text-xs font-bold text-[#222]">
                  Author (optional)
                </label>
                <input
                  type="text"
                  value={newModAuthor}
                  onChange={(e) => setNewModAuthor(e.target.value)}
                  placeholder="Your name"
                  className="mt-1 w-full bg-[#222] px-3 py-1.5 font-mono text-sm text-white border-2 border-[#555] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-xs font-bold text-[#222]">
                  Description (optional)
                </label>
                <textarea
                  rows={2}
                  value={newModDesc}
                  onChange={(e) => setNewModDesc(e.target.value)}
                  placeholder="What does this mod add?"
                  className="mt-1 w-full bg-[#222] px-3 py-1.5 font-mono text-sm text-white border-2 border-[#555] focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-1">
                {mods.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCreatingMod(false)}
                    className={`${mcBtn} flex-1 py-2 text-xs`}
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className={`${mcBtn} flex-1 py-2 text-xs !bg-[#5E9C3C] !text-white !border-t-[#8BD162] !border-l-[#8BD162] !border-b-[#2F5919] !border-r-[#2F5919]`}
                >
                  Create Mod
                </button>
              </div>
            </form>
          ) : !selectedMod ? (
            <div className="space-y-2.5">
              {mods.map((mod) => (
                <div
                  key={mod.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-[#A8A8A8] p-3 border-t-2 border-l-2 border-[#555555] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-mono text-sm font-black text-[#111]">
                        {mod.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          mod.enabled
                            ? 'bg-[#2F5919] text-[#E6FFD6]'
                            : 'bg-[#555] text-[#DDD]'
                        }`}
                      >
                        {mod.enabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[#333]">
                      by {mod.author} • {mod.items.length} items • {mod.blocks.length} blocks
                    </p>
                    {mod.description && (
                      <p className="mt-0.5 text-xs text-[#222]">{mod.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleMod(mod.id)}
                      className={`${mcBtn} px-2.5 py-1 text-[11px]`}
                    >
                      {mod.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedModId(mod.id)}
                      className={`${mcBtn} px-2.5 py-1 text-[11px]`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMod(mod.id)}
                      className={`${mcBtn} px-2.5 py-1 text-[11px] !bg-[#B33A3A] !text-white !border-t-[#DF6868] !border-l-[#DF6868] !border-b-[#6B1C1C] !border-r-[#6B1C1C]`}
                    >
                      Del
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Tabs */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('items')}
                  className={`${mcBtn} flex-1 py-1.5 text-xs ${
                    activeTab === 'items' ? '!bg-[#5E9C3C] !text-white' : ''
                  }`}
                >
                  Items &amp; Swords ({selectedMod.items.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('blocks')}
                  className={`${mcBtn} flex-1 py-1.5 text-xs ${
                    activeTab === 'blocks' ? '!bg-[#5E9C3C] !text-white' : ''
                  }`}
                >
                  Blocks ({selectedMod.blocks.length})
                </button>
              </div>

              {activeTab === 'items' ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <form
                    onSubmit={handleAddItem}
                    className="space-y-2.5 bg-[#B4B4B4] p-3 border-t-2 border-l-2 border-[#555555] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF]"
                  >
                    <h3 className="font-mono text-xs font-black uppercase text-[#222]">
                      Add Item / Sword / Tool / Food
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-mono text-[10px] font-bold">Name *</label>
                        <input
                          type="text"
                          value={itemName}
                          onChange={(e) => setItemName(e.target.value)}
                          placeholder="Ruby Sword"
                          className="mt-0.5 w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[10px] font-bold">Type</label>
                        <select
                          value={itemKind}
                          onChange={(e) => setItemKind(e.target.value as CustomModItemKind)}
                          className="mt-0.5 w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                        >
                          {ITEM_KINDS.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#333] bg-[#8B8B8B]"
                        style={{ backgroundColor: itemTex ? '#8B8B8B' : itemColor }}
                      >
                        {itemTex ? (
                          <img
                            src={itemTex}
                            alt=""
                            className="h-10 w-10 object-contain [image-rendering:pixelated]"
                          />
                        ) : (
                          <span className="font-mono text-[9px] font-bold text-white drop-shadow">
                            {itemKind.slice(0, 3).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col gap-1">
                        <input
                          ref={itemFileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            void handleUploadTex(e.target.files?.[0], setItemTex);
                            e.currentTarget.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => itemFileRef.current?.click()}
                          className={`${mcBtn} px-2 py-1 text-[11px]`}
                        >
                          Texture from Gallery
                        </button>
                        <label className="flex items-center gap-2 font-mono text-[10px] font-bold">
                          Tint:
                          <input
                            type="color"
                            value={itemColor}
                            onChange={(e) => setItemColor(e.target.value)}
                            className="h-5 w-10 cursor-pointer border border-[#333]"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-mono text-[10px] font-bold">Damage</label>
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={itemDamage}
                          onChange={(e) => setItemDamage(Number(e.target.value))}
                          className="mt-0.5 w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[10px] font-bold">Durability</label>
                        <input
                          type="number"
                          min={1}
                          max={99999}
                          value={itemDurability}
                          onChange={(e) => setItemDurability(Number(e.target.value))}
                          className="mt-0.5 w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[10px] font-bold">Speed</label>
                        <input
                          type="number"
                          step="0.1"
                          min={0.5}
                          max={10}
                          value={itemSpeed}
                          onChange={(e) => setItemSpeed(Number(e.target.value))}
                          className="mt-0.5 w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                        />
                      </div>
                    </div>

                    {itemKind === 'food' && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-mono text-[10px] font-bold">
                            Hunger Restore
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={itemHunger}
                            onChange={(e) => setItemHunger(Number(e.target.value))}
                            className="mt-0.5 w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[10px] font-bold">
                            Health Restore
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={itemHealth}
                            onChange={(e) => setItemHealth(Number(e.target.value))}
                            className="mt-0.5 w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                          />
                        </div>
                      </div>
                    )}

                    <input
                      type="text"
                      value={itemDesc}
                      onChange={(e) => setItemDesc(e.target.value)}
                      placeholder="Short description (optional)"
                      className="w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                    />

                    <button
                      type="submit"
                      className={`${mcBtn} w-full py-1.5 text-xs !bg-[#5E9C3C] !text-white`}
                    >
                      + Add Item
                    </button>
                  </form>

                  <div className="space-y-2">
                    <h3 className="font-mono text-xs font-black uppercase text-[#222]">
                      Saved Items
                    </h3>
                    {selectedMod.items.length === 0 ? (
                      <div className="bg-[#A8A8A8] p-4 text-center font-mono text-xs text-[#444]">
                        No items added yet.
                      </div>
                    ) : (
                      selectedMod.items.map((it) => (
                        <div
                          key={it.id}
                          className="flex items-center gap-2.5 bg-[#A8A8A8] p-2 border-t-2 border-l-2 border-[#555] border-b-2 border-r-2 border-b-[#FFF] border-r-[#FFF]"
                        >
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#333]"
                            style={{ backgroundColor: it.textureDataUrl ? '#8B8B8B' : it.color }}
                          >
                            {it.textureDataUrl ? (
                              <img
                                src={it.textureDataUrl}
                                alt=""
                                className="h-8 w-8 object-contain [image-rendering:pixelated]"
                              />
                            ) : (
                              <span className="font-mono text-[9px] font-bold text-white">
                                {it.kind.slice(0, 3).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1 font-mono text-[11px]">
                            <div className="truncate font-black text-[#111]">
                              {it.name}{' '}
                              <span className="font-normal uppercase text-[#444]">({it.kind})</span>
                            </div>
                            <div className="text-[#222]">
                              DMG {it.damage} • DUR {it.durability} • SPD {it.speedMultiplier}x
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(it.id)}
                            className={`${mcBtn} px-2 py-0.5 text-[10px] !bg-[#B33A3A] !text-white`}
                          >
                            X
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  <form
                    onSubmit={handleAddBlock}
                    className="space-y-2.5 bg-[#B4B4B4] p-3 border-t-2 border-l-2 border-[#555555] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF]"
                  >
                    <h3 className="font-mono text-xs font-black uppercase text-[#222]">
                      Add Custom Block
                    </h3>
                    <div>
                      <label className="block font-mono text-[10px] font-bold">Block Name *</label>
                      <input
                        type="text"
                        value={blockName}
                        onChange={(e) => setBlockName(e.target.value)}
                        placeholder="Crystal Brick"
                        className="mt-0.5 w-full bg-[#222] px-2 py-1 font-mono text-xs text-white border border-[#555]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#333]"
                        style={{ backgroundColor: blockTex ? '#8B8B8B' : blockColor }}
                      >
                        {blockTex ? (
                          <img
                            src={blockTex}
                            alt=""
                            className="h-10 w-10 object-cover [image-rendering:pixelated]"
                          />
                        ) : (
                          <span className="font-mono text-[9px] font-bold text-white drop-shadow">
                            BLK
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col gap-1">
                        <input
                          ref={blockFileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            void handleUploadTex(e.target.files?.[0], setBlockTex);
                            e.currentTarget.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => blockFileRef.current?.click()}
                          className={`${mcBtn} px-2 py-1 text-[11px]`}
                        >
                          Block Texture from Gallery
                        </button>
                        <label className="flex items-center gap-2 font-mono text-[10px] font-bold">
                          Color:
                          <input
                            type="color"
                            value={blockColor}
                            onChange={(e) => setBlockColor(e.target.value)}
                            className="h-5 w-10 cursor-pointer border border-[#333]"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 font-mono text-xs font-bold">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={blockSolid}
                          onChange={(e) => setBlockSolid(e.target.checked)}
                        />
                        Solid
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={blockGlowing}
                          onChange={(e) => setBlockGlowing(e.target.checked)}
                        />
                        Glowing
                      </label>
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] font-bold">
                        Hardness: {blockHardness.toFixed(1)}
                      </label>
                      <input
                        type="range"
                        min={0.5}
                        max={20}
                        step={0.5}
                        value={blockHardness}
                        onChange={(e) => setBlockHardness(Number(e.target.value))}
                        className="w-full"
                      />
                    </div>

                    <button
                      type="submit"
                      className={`${mcBtn} w-full py-1.5 text-xs !bg-[#5E9C3C] !text-white`}
                    >
                      + Add Block
                    </button>
                  </form>

                  <div className="space-y-2">
                    <h3 className="font-mono text-xs font-black uppercase text-[#222]">
                      Saved Blocks
                    </h3>
                    {selectedMod.blocks.length === 0 ? (
                      <div className="bg-[#A8A8A8] p-4 text-center font-mono text-xs text-[#444]">
                        No blocks added yet.
                      </div>
                    ) : (
                      selectedMod.blocks.map((blk) => (
                        <div
                          key={blk.id}
                          className="flex items-center gap-2.5 bg-[#A8A8A8] p-2 border-t-2 border-l-2 border-[#555] border-b-2 border-r-2 border-b-[#FFF] border-r-[#FFF]"
                        >
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#333]"
                            style={{ backgroundColor: blk.textureDataUrl ? '#8B8B8B' : blk.color }}
                          >
                            {blk.textureDataUrl ? (
                              <img
                                src={blk.textureDataUrl}
                                alt=""
                                className="h-8 w-8 object-cover [image-rendering:pixelated]"
                              />
                            ) : (
                              <span className="font-mono text-[9px] font-bold text-white">BLK</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1 font-mono text-[11px]">
                            <div className="truncate font-black text-[#111]">{blk.name}</div>
                            <div className="text-[#222]">
                              {blk.solid ? 'Solid' : 'Passable'} •{' '}
                              {blk.glowing ? 'Glowing' : 'Standard'} • H {blk.hardness}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteBlock(blk.id)}
                            className={`${mcBtn} px-2 py-0.5 text-[10px] !bg-[#B33A3A] !text-white`}
                          >
                            X
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t-2 border-[#555] bg-[#B4B4B4] px-3 py-1.5 font-mono text-[10px] text-[#333]">
          Enabled mod items &amp; blocks appear inside your in-game Inventory under the &quot;Mods&quot; tab.
        </div>
      </div>
    </div>
  );
};
