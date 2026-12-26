import React, { useEffect, useState } from 'react';
import { ArrowRight, Hammer, Shield, SplitSquareHorizontal, X } from 'lucide-react';
import { getItemIconDataUrl } from '../game/textures';
import {
  CRAFTING_RECIPES,
  CraftingRecipe,
  HudSnapshot,
  ITEM_DEFS,
} from '../game/types';
import { SlotCell } from './SlotCell';

const ARMOR_LABELS = ['Helm', 'Chest', 'Legs', 'Boots'];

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
  onClose,
}) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [splitTapMode, setSplitTapMode] = useState(false);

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
  const visibleCraftIndices = isTable
    ? [0, 1, 2, 3, 4, 5, 6, 7, 8]
    : [0, 1, 3, 4];

  return (
    <div
      style={{
        paddingTop: 'max(8px, var(--sa-top))',
        paddingBottom: 'max(8px, var(--sa-bottom))',
        paddingLeft: 'max(8px, var(--sa-left))',
        paddingRight: 'max(8px, var(--sa-right))',
      }}
      className="absolute inset-0 z-30 bg-[#0B0D10]/76 flex items-center justify-center p-2 @3xl:p-4"
    >
      <div
        className={`w-full max-w-[780px] max-h-[94%] overflow-y-auto bg-[#161920] border-2 border-[#39404E] rounded-xl shadow-2xl flex flex-col @xl:flex-row gap-3 @3xl:gap-5 ${
          compactHeight ? 'p-2.5' : 'p-3.5 @3xl:p-5'
        }`}
      >
        {/* Left column: 2x2 or 3x3 Crafting + 27-slot Bag + 9-slot Hotbar */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-2 @3xl:mb-3">
            <div className="flex items-center gap-2">
              <Hammer className="w-4 h-4 text-[#F2B138]" />
              <h2 className="text-xs @3xl:text-sm font-bold tracking-wide uppercase text-[#F4F1EA]">
                {isTable ? 'Minecraft 2 · Crafting Table' : 'Minecraft 2 · Crafting & Pack'}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSplitTapMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] @3xl:text-[11px] font-mono cursor-pointer transition-colors ${
                  splitTapMode
                    ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                    : 'bg-[#222630] border-[#383F4D] text-[#C7CED8]'
                }`}
                title="Toggle single-item / split-stack tap mode"
              >
                <SplitSquareHorizontal className="w-3.5 h-3.5" />
                <span>{splitTapMode ? 'Tap: Split / 1' : 'Tap: Move Stack'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-[#222630] hover:bg-[#2E3442] text-[#C7CED8] cursor-pointer"
                title="Close (E / Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Armor Equipment + Crafting Area (2x2 Pack or 3x3 Crafting Table) */}
          <div
            className={`mb-2 @3xl:mb-3 p-2 @3xl:p-3 rounded-lg bg-[#101318] border flex flex-wrap items-center justify-between gap-3 ${
              isTable ? 'border-[#A97843]' : 'border-[#2C323E]'
            }`}
          >
            {/* 4-Slot Armor Column */}
            <div>
              <div className="flex items-center gap-1.5 text-[10px] @3xl:text-[11px] font-mono uppercase tracking-wider text-[#4CE0D2] mb-1 tabular-nums">
                <Shield className="w-3 h-3" />
                <span>Armor {hud.armorDefense}/20</span>
              </div>
              <div className="flex items-center gap-1">
                {hud.armor.map((slot, idx) => (
                  <SlotCell
                    key={idx}
                    slot={slot}
                    size="xs"
                    hotkeyLabel={slot ? undefined : ARMOR_LABELS[idx].slice(0, 1)}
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
            </div>

            <div>
              <div
                className={`text-[10px] @3xl:text-[11px] font-mono uppercase tracking-wider mb-1 ${
                  isTable ? 'text-[#F2B138]' : 'text-[#9BA5B4]'
                }`}
              >
                {isTable ? '3x3 Crafting Table' : '2x2 Crafting Grid'}
              </div>
              <div className="flex items-center gap-2 @3xl:gap-3">
                <div
                  className={`grid gap-1 ${isTable ? 'grid-cols-3' : 'grid-cols-2'}`}
                >
                  {visibleCraftIndices.map((slotIdx) => (
                    <SlotCell
                      key={slotIdx}
                      slot={hud.craftGrid[slotIdx] ?? null}
                      size="sm"
                      onClick={() => onSlotClick('craft', slotIdx, splitTapMode)}
                      onContextMenu={() => onSlotClick('craft', slotIdx, true)}
                    />
                  ))}
                </div>

                <ArrowRight className="w-4 h-4 @3xl:w-5 @3xl:h-5 text-[#7A8496]" />

                <SlotCell
                  slot={hud.craftOutput}
                  size="md"
                  selected={Boolean(hud.craftOutput)}
                  onClick={onTakeCraftOutput}
                  titleOverride={
                    hud.craftOutput
                      ? `Click to craft ${ITEM_DEFS[hud.craftOutput.itemId].name}`
                      : 'Crafting Output'
                  }
                />
              </div>
            </div>

            {hud.cursorSlot && cursorIcon && (
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#1B2029] border border-[#F2B138]/60">
                <img src={cursorIcon} alt="" className="w-6 h-6 pixelated" />
                <div className="text-[11px] font-mono text-[#F4F1EA] tabular-nums">
                  Holding x{hud.cursorSlot.count}
                </div>
              </div>
            )}
          </div>

          {/* 27-Slot Bag (3x9) */}
          <div className="mb-1.5 @3xl:mb-2.5">
            <div className="text-[10px] @3xl:text-[11px] font-mono uppercase tracking-wider text-[#9BA5B4] mb-1">
              Bag Storage (27 Slots)
            </div>
            <div className="grid grid-cols-9 gap-1 @3xl:gap-1.5">
              {hud.bag.map((slot, idx) => (
                <SlotCell
                  key={idx}
                  slot={slot}
                  size="xs"
                  onClick={() => onSlotClick('bag', idx, splitTapMode)}
                  onContextMenu={() => onSlotClick('bag', idx, true)}
                />
              ))}
            </div>
          </div>

          {/* 9-Slot Hotbar */}
          <div>
            <div className="text-[10px] @3xl:text-[11px] font-mono uppercase tracking-wider text-[#9BA5B4] mb-1">
              Active Hotbar
            </div>
            <div className="grid grid-cols-9 gap-1 @3xl:gap-1.5">
              {hud.hotbar.map((slot, idx) => (
                <SlotCell
                  key={idx}
                  slot={slot}
                  selected={idx === hud.selectedHotbarIndex}
                  hotkeyLabel={touchMode ? undefined : `${idx + 1}`}
                  size="xs"
                  onClick={() => onSlotClick('hotbar', idx, splitTapMode)}
                  onContextMenu={() => onSlotClick('hotbar', idx, true)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right column: Quick-Craft Recipe Guide */}
        <div
          className={`w-full @xl:w-[215px] @3xl:w-[235px] shrink-0 bg-[#101318] border border-[#2C323E] rounded-lg p-2.5 @3xl:p-3 flex flex-col ${
            compactHeight ? 'max-h-[285px]' : 'max-h-[220px] @xl:max-h-[385px]'
          }`}
        >
          <div className="text-[10px] @3xl:text-[11px] font-mono uppercase tracking-wider text-[#F2B138] mb-1.5">
            Quick-Craft Recipes
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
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
                  className={`w-full flex items-center gap-2 p-1.5 @3xl:p-2 rounded-lg border text-left transition-colors ${
                    ready
                      ? 'bg-[#1D242C] hover:bg-[#27313D] border-[#4A6B42] cursor-pointer'
                      : 'bg-[#14171D] border-[#252A34] opacity-55 cursor-not-allowed'
                  }`}
                >
                  <img
                    src={icon}
                    alt={recipe.name}
                    className="w-6 h-6 @3xl:w-7 @3xl:h-7 pixelated shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] @3xl:text-xs font-semibold text-[#F4F1EA] truncate">
                      {recipe.name}
                    </div>
                    <div className="text-[10px] text-[#9BA5B4] truncate">
                      {recipe.hint}
                    </div>
                  </div>
                </button>
              );
            })}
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
              <span className="absolute bottom-0 right-0 text-xs font-bold font-mono text-[#F4F1EA] drop-shadow-[0_1px_2px_rgba(0,0,0,1)] tabular-nums">
                {hud.cursorSlot.count}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
