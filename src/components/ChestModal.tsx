import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, Box, SplitSquareHorizontal, X } from 'lucide-react';
import { getItemIconDataUrl } from '../game/textures';
import { HudSnapshot, ITEM_DEFS } from '../game/types';
import { SlotCell } from './SlotCell';

interface ChestModalProps {
  hud: HudSnapshot;
  touchMode: boolean;
  rotatedLandscape: boolean;
  viewportWidth: number;
  compactHeight: boolean;
  onSlotClick: (
    zone: 'hotbar' | 'bag' | 'chest',
    index: number,
    rightClick: boolean
  ) => void;
  onTakeAll: () => void;
  onClose: () => void;
}

export const ChestModal: React.FC<ChestModalProps> = ({
  hud,
  touchMode,
  rotatedLandscape,
  viewportWidth,
  compactHeight,
  onSlotClick,
  onTakeAll,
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

  const chestSlots = hud.activeChestSlots ?? Array(27).fill(null);
  const cursorDef = hud.cursorSlot ? ITEM_DEFS[hud.cursorSlot.itemId] : null;
  const cursorIcon = hud.cursorSlot ? getItemIconDataUrl(hud.cursorSlot.itemId) : null;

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
        className={`w-full max-w-[540px] max-h-[94%] overflow-y-auto bg-[#161920] border-2 border-[#B37F43] rounded-xl shadow-2xl ${
          compactHeight ? 'p-2.5' : 'p-3.5 @3xl:p-5'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2.5 @3xl:mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Box className="w-4 h-4 text-[#F2B138] shrink-0" />
            <h2 className="text-xs @3xl:text-sm font-bold tracking-wide uppercase text-[#F4F1EA] truncate">
              Storage Chest
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onTakeAll}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#243225] hover:bg-[#2F4330] border border-[#5B9A47] text-[#A9EB99] text-[10px] @3xl:text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              title="Move all chest items to Bag"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Take All</span>
            </button>

            <button
              type="button"
              onClick={() => setSplitTapMode((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] @3xl:text-[11px] font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                splitTapMode
                  ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                  : 'bg-[#222630] border-[#383F4D] text-[#C7CED8]'
              }`}
            >
              <SplitSquareHorizontal className="w-3.5 h-3.5" />
              <span>{splitTapMode ? 'Split / 1' : 'Move Stack'}</span>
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

        {hud.cursorSlot && cursorIcon && (
          <div className="mb-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#1B2029] border border-[#F2B138]/60">
            <img src={cursorIcon} alt="" className="w-5 h-5 pixelated" />
            <span className="text-[11px] font-mono text-[#F4F1EA] tabular-nums">
              Holding {cursorDef?.name} x{hud.cursorSlot.count}
            </span>
          </div>
        )}

        {/* 27-Slot Chest Grid */}
        <div className="mb-2.5 p-2 rounded-lg bg-[#101318] border border-[#3E3224]">
          <div className="text-[10px] @3xl:text-[11px] font-mono uppercase tracking-wider text-[#E5B874] mb-1">
            Chest Inventory (27 Slots)
          </div>
          <div className="grid grid-cols-9 gap-1 @3xl:gap-1.5">
            {chestSlots.map((slot, idx) => (
              <SlotCell
                key={idx}
                slot={slot}
                size="xs"
                onClick={() => onSlotClick('chest', idx, splitTapMode)}
                onContextMenu={() => onSlotClick('chest', idx, true)}
              />
            ))}
          </div>
        </div>

        {/* 27-Slot Bag */}
        <div className="mb-1.5 @3xl:mb-2">
          <div className="text-[10px] @3xl:text-[11px] font-mono uppercase tracking-wider text-[#9BA5B4] mb-1">
            Bag Storage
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
