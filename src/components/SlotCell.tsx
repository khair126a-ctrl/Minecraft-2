import React, { useSyncExternalStore } from 'react';
import {
  getItemIconDataUrl,
  getTextureRevision,
  subscribeTextureReady,
} from '../game/textures';
import { ITEM_DEFS, NullableSlot } from '../game/types';

interface SlotCellProps {
  slot: NullableSlot;
  selected?: boolean;
  hotkeyLabel?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  mcStyle?: boolean;
  emptyPlaceholder?: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  titleOverride?: string;
}

export const SlotCell: React.FC<SlotCellProps> = ({
  slot,
  selected = false,
  hotkeyLabel,
  size = 'md',
  mcStyle = false,
  emptyPlaceholder,
  onClick,
  onContextMenu,
  titleOverride,
}) => {
  const textureRev = useSyncExternalStore(subscribeTextureReady, getTextureRevision);
  void textureRev;

  const sizeClass =
    size === 'xs'
      ? 'w-7.5 h-7.5 @3xl:w-10 @3xl:h-10'
      : size === 'sm'
        ? 'w-8 h-8 @3xl:w-11 @3xl:h-11'
        : size === 'lg'
          ? 'w-11 h-11 @3xl:w-14 @3xl:h-14'
          : 'w-9 h-9 @3xl:w-12 @3xl:h-12';

  const imgSizeClass =
    size === 'xs'
      ? 'w-5 h-5 @3xl:w-7 @3xl:h-7'
      : size === 'sm'
        ? 'w-6 h-6 @3xl:w-8 @3xl:h-8'
        : 'w-7 h-7 @3xl:w-8 @3xl:h-8';

  const def = slot ? ITEM_DEFS[slot.itemId] : null;
  const iconUrl = slot ? getItemIconDataUrl(slot.itemId) : null;

  const styleClasses = mcStyle
    ? selected
      ? 'bg-[#A6A6A6] border-t-2 border-l-2 border-t-[#FFE536] border-l-[#FFE536] border-b-2 border-r-2 border-b-[#B58900] border-r-[#B58900] rounded-none'
      : 'bg-[#8B8B8B] hover:bg-[#9D9D9D] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-[#FFFFFF] border-r-[#FFFFFF] rounded-none'
    : selected
      ? 'rounded border-2 bg-[#2C313A] border-[#F2B138] scale-105 shadow-[0_0_0_2px_rgba(242,177,56,0.28)]'
      : 'rounded border-2 bg-[#1B1E24] border-[#3A404B] hover:border-[#6A7384]';

  const rarityBorder =
    def?.isModEntry && def.modRarity === 'legendary'
      ? '#CA8A04'
      : def?.isModEntry && def.modRarity === 'epic'
        ? '#9333EA'
        : def?.isModEntry && def.modRarity === 'rare'
          ? '#0284C7'
          : def?.isModEntry && def.modRarity === 'uncommon'
            ? '#16A34A'
            : undefined;

  return (
    <button
      type="button"
      data-no-ui-sound="true"
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu?.(e);
      }}
      style={rarityBorder && !selected ? { boxShadow: `inset 0 0 0 1.5px ${rarityBorder}` } : undefined}
      title={titleOverride ?? (def ? `${def.name} — ${def.description}` : 'Empty slot')}
      className={`relative ${sizeClass} flex items-center justify-center transition-colors duration-75 cursor-pointer touch-manipulation ${styleClasses}`}
    >
      {hotkeyLabel && (
        <span
          className={`pointer-events-none absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-mono leading-none tabular-nums ${
            mcStyle ? 'text-[#3A3A3A] font-bold' : 'text-[#9AA3B2]'
          }`}
        >
          {hotkeyLabel}
        </span>
      )}

      {!iconUrl && emptyPlaceholder && (
        <div className="pointer-events-none opacity-45">{emptyPlaceholder}</div>
      )}

      {iconUrl && (
        <img
          src={iconUrl}
          alt={def?.name ?? ''}
          draggable={false}
          className={`${imgSizeClass} pixelated pointer-events-none select-none`}
        />
      )}

      {slot && slot.count > 1 && (
        <span className="pointer-events-none absolute bottom-0.5 right-0.5 sm:right-1 text-[10px] sm:text-[11px] font-bold font-mono leading-none text-[#FFFFFF] drop-shadow-[0_1px_0_#222222] tabular-nums">
          {slot.count}
        </span>
      )}
    </button>
  );
};
