import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, PackagePlus, Sparkles, X } from 'lucide-react';
import {
  CATALOG_CATEGORIES,
  CatalogCategory,
  getCatalogIconDataUrl,
  getFullCatalog,
} from '../game/catalog';
import { getEnabledModBlocks, getEnabledModItems } from '../game/modStorage';
import { getItemIconDataUrl } from '../game/textures';
import {
  ALL_ITEM_IDS,
  CRAFTING_RECIPES,
  CraftingRecipe,
  HudSnapshot,
  ITEM_DEFS,
  ItemId,
} from '../game/types';
import { CharacterPreview3D } from './CharacterPreview3D';
import { SlotCell } from './SlotCell';

const ARMOR_LABELS = ['Helmet', 'Chestplate', 'Leggings', 'Boots'];

const ArmorSilhouette: React.FC<{ index: number }> = ({ index }) => {
  if (index === 0) {
    return (
      <svg viewBox="0 0 16 16" className="w-5 h-5 fill-[#555555]">
        <path d="M4 3h8v2h1v6h-2V8H5v3H3V5h1V3z" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 16 16" className="w-5 h-5 fill-[#555555]">
        <path d="M2 3h4v2h4V3h4v4h-2v6H4V7H2V3z" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <svg viewBox="0 0 16 16" className="w-5 h-5 fill-[#555555]">
        <path d="M3 2h10v12H9V7H7v7H3V2z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-5 h-5 fill-[#555555]">
      <path d="M3 6h4v5H2v3h6V6h1v8h6v-3h-2V6h-4v2H7V6H3z" />
    </svg>
  );
};

interface InventoryModalProps {
  hud: HudSnapshot;
  touchMode: boolean;
  rotatedLandscape: boolean;
  viewportWidth: number;
  compactHeight: boolean;
  canQuickCraft: (recipe: CraftingRecipe) => boolean;
  onSlotClick: (
    zone: 'hotbar' | 'bag' | 'craft' | 'armor',
    index: number,
    rightClick: boolean
  ) => void;
  onTakeCraftOutput: () => void;
  onQuickCraft: (recipeIndex: number) => void;
  onGiveItem?: (itemId: ItemId, count?: number) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  touchMode,
  rotatedLandscape,
  viewportWidth,
  compactHeight,
  canQuickCraft,
  onSlotClick,
  onTakeCraftOutput,
  onQuickCraft,
  onGiveItem,
  onClose,
}) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [splitTapMode, setSplitTapMode] = useState(false);
  const [sidePanel, setSidePanel] = useState<'none' | 'recipes' | 'mods' | 'creative'>(() =>
    hud.isCreative ? 'creative' : 'none'
  );
  const [creativeQuery, setCreativeQuery] = useState('');
  const [creativeCategory, setCreativeCategory] = useState<CatalogCategory>('All');
  const [creativePage, setCreativePage] = useState(0);
  const [creativeTab, setCreativeTab] = useState<'core' | 'all4k'>('all4k');

  const creativeItems = useMemo(() => {
    if (!hud.isCreative || creativeTab !== 'core') return [];
    const q = creativeQuery.trim().toLowerCase();
    return ALL_ITEM_IDS.filter((id) => {
      if (!q) return true;
      const def = ITEM_DEFS[id];
      return (
        id.includes(q) ||
        def.name.toLowerCase().includes(q) ||
        def.category.toLowerCase().includes(q)
      );
    });
  }, [hud.isCreative, creativeQuery, creativeTab]);

  const fullCatalog = useMemo(() => (hud.isCreative ? getFullCatalog() : []), [hud.isCreative]);
  const filteredCatalog = useMemo(() => {
    if (!hud.isCreative || creativeTab !== 'all4k') return [];
    const q = creativeQuery.trim().toLowerCase();
    return fullCatalog.filter((entry) => {
      if (creativeCategory !== 'All' && entry.category !== creativeCategory) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.id.includes(q)
      );
    });
  }, [hud.isCreative, creativeTab, fullCatalog, creativeCategory, creativeQuery]);

  const pageSize = 40;
  const totalPages = Math.max(1, Math.ceil(filteredCatalog.length / pageSize));
  const safePage = Math.min(creativePage, totalPages - 1);
  const visibleCatalogPage = filteredCatalog.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const modItems = useMemo(() => getEnabledModItems(), []);
  const modBlocks = useMemo(() => getEnabledModBlocks(), []);
  const hasMods = modItems.length > 0 || modBlocks.length > 0;

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (rotatedLandscape) {
        setMousePos({
          x: e.clientY,
          y: viewportWidth - e.clientX,
        });
      } else {
        setMousePos({ x: e.clientX, y: e.clientY });
      }
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [rotatedLandscape, viewportWidth]);

  const cursorDef = hud.cursorSlot ? ITEM_DEFS[hud.cursorSlot.itemId] : null;
  const cursorIcon = hud.cursorSlot ? getItemIconDataUrl(hud.cursorSlot.itemId) : null;
  const isTable = hud.usingCraftingTable;
  const visibleCraftIndices = isTable ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 3, 4];

  return (
    <div
      style={{
        paddingTop: 'max(8px, var(--sa-top))',
        paddingBottom: 'max(8px, var(--sa-bottom))',
        paddingLeft: 'max(8px, var(--sa-left))',
        paddingRight: 'max(8px, var(--sa-right))',
      }}
      className="absolute inset-0 z-30 bg-black/68 flex items-center justify-center p-2 @3xl:p-4"
    >
      <div className="flex max-h-[95%] max-w-full flex-col @xl:flex-row items-stretch justify-center gap-2">
        {/* Optional side drawer: Real Recipe Book OR Enabled Mod Items */}
        {sidePanel === 'recipes' && (
          <div className="flex max-h-[190px] w-full flex-col bg-[#C6C6C6] text-[#1E1E1E] border-t-[3px] border-l-[3px] border-t-[#FFF] border-l-[#FFF] border-b-[3px] border-r-[3px] border-b-[#555] border-r-[#555] outline outline-2 outline-[#141414] p-2.5 @xl:max-h-[420px] @xl:w-56">
            <div className="mb-2 flex items-center justify-between border-b-2 border-[#555] pb-1">
              <span className="font-mono text-xs font-black">Recipes</span>
              <button
                type="button"
                onClick={() => setSidePanel('none')}
                className="cursor-pointer hover:opacity-70"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
              {CRAFTING_RECIPES.map((recipe, idx) => {
                const ready = canQuickCraft(recipe);
                const icon = getItemIconDataUrl(recipe.output.itemId);
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    data-no-ui-sound="true"
                    disabled={!ready}
                    onClick={() => onQuickCraft(idx)}
                    className={`w-full flex items-center gap-2 p-1.5 border-t-2 border-l-2 border-b-2 border-r-2 text-left transition-colors ${
                      ready
                        ? 'bg-[#A6C497] hover:bg-[#B8D7A8] border-t-[#DCEFD2] border-l-[#DCEFD2] border-b-[#466838] border-r-[#466838] cursor-pointer'
                        : 'bg-[#8B8B8B] border-t-[#373737] border-l-[#373737] border-b-[#FFF] border-r-[#FFF] opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <img
                      src={icon}
                      alt={recipe.name}
                      className="w-6 h-6 pixelated shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[11px] font-bold text-[#141414] truncate">
                        {recipe.name}
                      </div>
                      <div className="font-mono text-[9px] text-[#333] truncate">
                        {recipe.hint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sidePanel === 'creative' && hud.isCreative && (
          <div className="flex max-h-[240px] w-full flex-col bg-[#C6C6C6] text-[#1E1E1E] border-t-[3px] border-l-[3px] border-t-[#FFF] border-l-[#FFF] border-b-[3px] border-r-[3px] border-b-[#555] border-r-[#555] outline outline-2 outline-[#141414] p-2.5 @xl:max-h-[430px] @xl:w-72">
            <div className="mb-1.5 flex items-center justify-between border-b-2 border-[#555] pb-1">
              <span className="font-mono text-xs font-black">
                Creative ({creativeTab === 'all4k' ? `${fullCatalog.length}+` : ALL_ITEM_IDS.length})
              </span>
              <button
                type="button"
                onClick={() => setSidePanel('none')}
                className="cursor-pointer hover:opacity-70"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mb-1.5 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  setCreativeTab('all4k');
                  setCreativePage(0);
                }}
                className={`py-0.5 font-mono text-[10px] font-bold border cursor-pointer ${
                  creativeTab === 'all4k'
                    ? 'bg-[#5E9C3C] text-white border-[#2F5919]'
                    : 'bg-[#9E9E9E] text-[#1E1E1E] border-[#555]'
                }`}
              >
                4,000+ Pack ({fullCatalog.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreativeTab('core');
                  setCreativePage(0);
                }}
                className={`py-0.5 font-mono text-[10px] font-bold border cursor-pointer ${
                  creativeTab === 'core'
                    ? 'bg-[#5E9C3C] text-white border-[#2F5919]'
                    : 'bg-[#9E9E9E] text-[#1E1E1E] border-[#555]'
                }`}
              >
                Core ({ALL_ITEM_IDS.length})
              </button>
            </div>
            <input
              type="text"
              value={creativeQuery}
              onChange={(e) => {
                setCreativeQuery(e.target.value);
                setCreativePage(0);
              }}
              placeholder="Search 4,200+ items & blocks..."
              className="mb-1.5 w-full bg-[#8B8B8B] px-2 py-1 font-mono text-[11px] text-white placeholder-[#E5E5E5] border-t border-l border-t-[#373737] border-l-[#373737] border-b border-r border-b-[#FFF] border-r-[#FFF] focus:outline-none"
            />
            {creativeTab === 'all4k' && (
              <div className="mb-1.5 flex gap-1 overflow-x-auto pb-0.5">
                {CATALOG_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCreativeCategory(cat);
                      setCreativePage(0);
                    }}
                    className={`shrink-0 px-1.5 py-0.5 font-mono text-[9px] font-bold border cursor-pointer ${
                      creativeCategory === cat
                        ? 'bg-[#3C85FF] text-white border-[#1E4B9E]'
                        : 'bg-[#A8A8A8] text-[#1E1E1E] border-[#555]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
            <div className="flex-1 overflow-y-auto grid grid-cols-5 gap-1 pr-0.5 content-start">
              {creativeTab === 'core'
                ? creativeItems.map((id) => {
                    const def = ITEM_DEFS[id];
                    const icon = getItemIconDataUrl(id);
                    const qty = def.maxStack === 1 ? 1 : 64;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onGiveItem?.(id, qty)}
                        title={`${def.name} (x${qty})`}
                        className="flex aspect-square items-center justify-center bg-[#8B8B8B] hover:bg-[#A6A6A6] border-t border-l border-t-[#373737] border-l-[#373737] border-b border-r border-b-[#FFF] border-r-[#FFF] cursor-pointer"
                      >
                        <img src={icon} alt={def.name} className="w-6 h-6 pixelated" />
                      </button>
                    );
                  })
                : visibleCatalogPage.map((entry) => {
                    const icon = getCatalogIconDataUrl(entry);
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => onGiveItem?.(entry.proxyItemId, entry.maxStack)}
                        title={`${entry.name} [${entry.category}] (x${entry.maxStack})`}
                        className="flex aspect-square items-center justify-center bg-[#8B8B8B] hover:bg-[#A6A6A6] border-t border-l border-t-[#373737] border-l-[#373737] border-b border-r border-b-[#FFF] border-r-[#FFF] cursor-pointer"
                      >
                        <img src={icon} alt={entry.name} className="w-6 h-6 pixelated" />
                      </button>
                    );
                  })}
            </div>
            {creativeTab === 'all4k' && (
              <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-[#555] pt-1 font-mono text-[10px]">
                <button
                  type="button"
                  disabled={safePage <= 0}
                  onClick={() => setCreativePage((p) => Math.max(0, p - 1))}
                  className="px-2 py-0.5 bg-[#A8A8A8] border border-[#555] disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span className="tabular-nums font-bold">
                  {safePage + 1}/{totalPages} ({filteredCatalog.length})
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setCreativePage((p) => Math.min(totalPages - 1, p + 1))}
                  className="px-2 py-0.5 bg-[#A8A8A8] border border-[#555] disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {sidePanel === 'mods' && hasMods && (
          <div className="flex max-h-[190px] w-full flex-col bg-[#C6C6C6] text-[#1E1E1E] border-t-[3px] border-l-[3px] border-t-[#FFF] border-l-[#FFF] border-b-[3px] border-r-[3px] border-b-[#555] border-r-[#555] outline outline-2 outline-[#141414] p-2.5 @xl:max-h-[420px] @xl:w-56">
            <div className="mb-2 flex items-center justify-between border-b-2 border-[#555] pb-1">
              <span className="font-mono text-xs font-black">Mod Items</span>
              <button
                type="button"
                onClick={() => setSidePanel('none')}
                className="cursor-pointer hover:opacity-70"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
              {modItems.map(({ modName, item }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onGiveItem?.(item.proxyItemId, 1)}
                  className="w-full flex items-center gap-2 p-1.5 bg-[#9E9E9E] hover:bg-[#B2B2B2] border-t-2 border-l-2 border-t-[#FFF] border-l-[#FFF] border-b-2 border-r-2 border-b-[#555] border-r-[#555] text-left cursor-pointer"
                >
                  <div
                    className="w-7 h-7 flex items-center justify-center border border-[#333] shrink-0"
                    style={{ backgroundColor: item.textureDataUrl ? '#8B8B8B' : item.color }}
                  >
                    {item.textureDataUrl ? (
                      <img
                        src={item.textureDataUrl}
                        alt=""
                        className="w-6 h-6 object-contain pixelated"
                      />
                    ) : (
                      <span className="font-mono text-[8px] font-bold text-white">
                        {item.kind.slice(0, 3).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[11px] font-bold text-[#141414] truncate">
                      {item.name}
                    </div>
                    <div className="font-mono text-[9px] text-[#333] truncate">
                      {modName} · DMG {item.damage}
                    </div>
                  </div>
                </button>
              ))}
              {modBlocks.map(({ modName, block }) => (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => {
                    const proxyItem = Object.values(ITEM_DEFS).find(
                      (d) => d.placeBlock === block.baseBlockId
                    );
                    if (proxyItem) onGiveItem?.(proxyItem.id, 16);
                  }}
                  className="w-full flex items-center gap-2 p-1.5 bg-[#9E9E9E] hover:bg-[#B2B2B2] border-t-2 border-l-2 border-t-[#FFF] border-l-[#FFF] border-b-2 border-r-2 border-b-[#555] border-r-[#555] text-left cursor-pointer"
                >
                  <div
                    className="w-7 h-7 flex items-center justify-center border border-[#333] shrink-0"
                    style={{ backgroundColor: block.textureDataUrl ? '#8B8B8B' : block.color }}
                  >
                    {block.textureDataUrl ? (
                      <img
                        src={block.textureDataUrl}
                        alt=""
                        className="w-6 h-6 object-cover pixelated"
                      />
                    ) : (
                      <span className="font-mono text-[8px] font-bold text-white">BLK</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[11px] font-bold text-[#141414] truncate">
                      {block.name}
                    </div>
                    <div className="font-mono text-[9px] text-[#333] truncate">
                      {modName} · x16 Block
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Classic Minecraft Inventory Panel (#C6C6C6 beveled gray) */}
        <div
          className={`overflow-y-auto bg-[#C6C6C6] text-[#3F3F3F] border-t-[3px] border-l-[3px] border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-[3px] border-r-[3px] border-b-[#555555] border-r-[#555555] outline outline-2 outline-[#141414] shadow-2xl ${
            compactHeight ? 'p-2.5' : 'p-3 @3xl:p-4'
          }`}
        >
          {/* Upper Section: 4 Vertical Armor Slots + Live Black 3D Player Box + Crafting Grid */}
          <div className="flex items-start justify-between gap-3 @3xl:gap-4 mb-2.5 @3xl:mb-3.5">
            {/* Left: Armor Column + Black 3D Preview Box */}
            {!isTable && (
              <div className="flex items-stretch gap-1">
                <div className="flex flex-col gap-0.5">
                  {hud.armor.map((slot, idx) => (
                    <SlotCell
                      key={idx}
                      slot={slot}
                      size="xs"
                      mcStyle
                      emptyPlaceholder={<ArmorSilhouette index={idx} />}
                      onClick={() => onSlotClick('armor', idx, splitTapMode)}
                      onContextMenu={() => onSlotClick('armor', idx, true)}
                      titleOverride={
                        slot
                          ? `${ITEM_DEFS[slot.itemId].name} — Equipped`
                          : `${ARMOR_LABELS[idx]} Slot`
                      }
                    />
                  ))}
                </div>

                {/* Black 3D Player Box (matching reference image!) */}
                <div className="relative w-[84px] @3xl:w-[118px] bg-[#000000] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF] flex items-center justify-center overflow-hidden">
                  <CharacterPreview3D
                    className="w-full h-full"
                    background="black"
                    equippedArmor={hud.armor}
                    autoRotate={false}
                    interactive
                    cameraDistance={5.3}
                  />
                </div>
              </div>
            )}

            {/* Right: Crafting Header + Grid + Arrow + Output + Real Recipe Book Toggle */}
            <div className="flex flex-1 flex-col justify-between self-stretch min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-xs @3xl:text-sm font-bold text-[#3F3F3F]">
                  {isTable ? 'Crafting Table' : 'Crafting'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSplitTapMode((v) => !v)}
                    className={`px-1.5 py-0.5 font-mono text-[10px] font-bold border-t border-l border-b border-r cursor-pointer ${
                      splitTapMode
                        ? 'bg-[#FFE536] border-t-[#FFF9B3] border-l-[#FFF9B3] border-b-[#8A6D00] border-r-[#8A6D00] text-[#1E1E1E]'
                        : 'bg-[#C6C6C6] border-t-[#FFF] border-l-[#FFF] border-b-[#555] border-r-[#555] text-[#222]'
                    }`}
                    title="Toggle move stack vs split 1"
                  >
                    {splitTapMode ? 'Split' : 'Move'}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-0.5 bg-[#C6C6C6] hover:bg-[#D8D8D8] border-t border-l border-t-[#FFF] border-l-[#FFF] border-b border-r border-b-[#555] border-r-[#555] text-[#222] cursor-pointer"
                    title="Close (E / Esc)"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 @3xl:gap-2">
                <div className={`grid gap-0.5 ${isTable ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {visibleCraftIndices.map((slotIdx) => (
                    <SlotCell
                      key={slotIdx}
                      slot={hud.craftGrid[slotIdx] ?? null}
                      size="xs"
                      mcStyle
                      onClick={() => onSlotClick('craft', slotIdx, splitTapMode)}
                      onContextMenu={() => onSlotClick('craft', slotIdx, true)}
                    />
                  ))}
                </div>

                {/* Classic Minecraft Crafting Arrow */}
                <svg viewBox="0 0 24 18" className="w-6 h-5 @3xl:w-8 @3xl:h-6 fill-[#8B8B8B] shrink-0">
                  <path d="M1 7h13V2l9 7-9 7v-5H1V7z" />
                </svg>

                <SlotCell
                  slot={hud.craftOutput}
                  size="sm"
                  mcStyle
                  selected={Boolean(hud.craftOutput)}
                  onClick={onTakeCraftOutput}
                  titleOverride={
                    hud.craftOutput
                      ? `Click to craft ${ITEM_DEFS[hud.craftOutput.itemId].name}`
                      : 'Crafting Output'
                  }
                />
              </div>

              {/* Real functional toggles: Recipe Book + Mod Items (if mods exist) */}
              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSidePanel((p) => (p === 'recipes' ? 'none' : 'recipes'))}
                  className={`inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] font-bold border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer ${
                    sidePanel === 'recipes'
                      ? 'bg-[#5E9C3C] text-white border-t-[#8CD162] border-l-[#8CD162] border-b-[#2F5919] border-r-[#2F5919]'
                      : 'bg-[#B4B4B4] hover:bg-[#D0D0D0] text-[#1E1E1E] border-t-[#FFF] border-l-[#FFF] border-b-[#555] border-r-[#555]'
                  }`}
                  title="Toggle Crafting Recipes"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Recipes</span>
                </button>

                {hud.isCreative && (
                  <button
                    type="button"
                    onClick={() => setSidePanel((p) => (p === 'creative' ? 'none' : 'creative'))}
                    className={`inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] font-bold border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer ${
                      sidePanel === 'creative'
                        ? 'bg-[#C99B1D] text-white border-t-[#FFE58F] border-l-[#FFE58F] border-b-[#6B4F00] border-r-[#6B4F00]'
                        : 'bg-[#B4B4B4] hover:bg-[#D0D0D0] text-[#1E1E1E] border-t-[#FFF] border-l-[#FFF] border-b-[#555] border-r-[#555]'
                    }`}
                    title="Creative Item Catalog"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Creative</span>
                  </button>
                )}

                {hasMods && (
                  <button
                    type="button"
                    onClick={() => setSidePanel((p) => (p === 'mods' ? 'none' : 'mods'))}
                    className={`inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] font-bold border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer ${
                      sidePanel === 'mods'
                        ? 'bg-[#5E9C3C] text-white border-t-[#8CD162] border-l-[#8CD162] border-b-[#2F5919] border-r-[#2F5919]'
                        : 'bg-[#B4B4B4] hover:bg-[#D0D0D0] text-[#1E1E1E] border-t-[#FFF] border-l-[#FFF] border-b-[#555] border-r-[#555]'
                    }`}
                    title="Get Custom Mod Items"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    <span>Mods</span>
                  </button>
                )}

                {hud.cursorSlot && cursorIcon && (
                  <div className="ml-auto flex items-center gap-1 bg-[#8B8B8B] px-1.5 py-0.5 border border-[#373737] text-white font-mono text-[10px]">
                    <img src={cursorIcon} alt="" className="w-4 h-4 pixelated" />
                    <span>x{hud.cursorSlot.count}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 9x3 Main Bag Storage */}
          <div className="grid grid-cols-9 gap-0.5 mb-2 @3xl:mb-2.5">
            {hud.bag.map((slot, idx) => (
              <SlotCell
                key={idx}
                slot={slot}
                size="xs"
                mcStyle
                onClick={() => onSlotClick('bag', idx, splitTapMode)}
                onContextMenu={() => onSlotClick('bag', idx, true)}
              />
            ))}
          </div>

          {/* 9x1 Active Hotbar */}
          <div className="grid grid-cols-9 gap-0.5">
            {hud.hotbar.map((slot, idx) => (
              <SlotCell
                key={idx}
                slot={slot}
                selected={idx === hud.selectedHotbarIndex}
                hotkeyLabel={touchMode ? undefined : `${idx + 1}`}
                size="xs"
                mcStyle
                onClick={() => onSlotClick('hotbar', idx, splitTapMode)}
                onContextMenu={() => onSlotClick('hotbar', idx, true)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Floating Held Cursor Stack (Desktop pointer) */}
      {!touchMode && hud.cursorSlot && cursorIcon && (
        <div
          className="absolute pointer-events-none z-50"
          style={{
            left: mousePos.x + 8,
            top: mousePos.y + 8,
          }}
        >
          <div className="relative w-10 h-10 flex items-center justify-center">
            <img
              src={cursorIcon}
              alt={cursorDef?.name ?? ''}
              className="w-9 h-9 pixelated"
            />
            {hud.cursorSlot.count > 1 && (
              <span className="absolute bottom-0 right-0 text-xs font-bold font-mono text-white drop-shadow-[0_1px_0_#000] tabular-nums">
                {hud.cursorSlot.count}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
