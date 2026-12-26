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
  onClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  titleOverride?: string;
}

export const SlotCell: React.FC<SlotCellProps> = ({
  slot,
  selected = false,
  hotkeyLabel,
  size = 'md',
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

  return (
    <button
      type="button"
      data-no-ui-sound="true"
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu?.(e);
      }}
      title={titleOverride ?? (def ? `${def.name} — ${def.description}` : 'Empty slot')}
      className={`relative ${sizeClass} flex items-center justify-center rounded border-2 transition-transform duration-100 cursor-pointer touch-manipulation ${
        selected
          ? 'bg-[#2C313A] border-[#F2B138] scale-105 shadow-[0_0_0_2px_rgba(242,177,56,0.28)]'
          : 'bg-[#1B1E24] border-[#3A404B] hover:border-[#6A7384]'
      }`}
    >
      {hotkeyLabel && (
        <span className="pointer-events-none absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-mono leading-none text-[#9AA3B2] tabular-nums">
          {hotkeyLabel}
        </span>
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
        <span className="pointer-events-none absolute bottom-0.5 right-0.5 sm:right-1 text-[10px] sm:text-[11px] font-bold font-mono leading-none text-[#F4F1EA] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
          {slot.count}
        </span>
      )}
    </button>
  );
};
