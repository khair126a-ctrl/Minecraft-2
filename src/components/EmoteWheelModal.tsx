import React from 'react';
import {
  EMOTE_WHEEL_SLOTS,
  M2eEmote,
  saveEmoteWheelSlots,
} from '../game/emoteTypes';

interface EmoteWheelModalProps {
  open: boolean;
  mode: 'play' | 'assign';
  slots: Array<M2eEmote | null>;
  emoteToAssign?: M2eEmote | null;
  onSlotsChange: (next: Array<M2eEmote | null>) => void;
  onPlayEmote: (emote: M2eEmote) => void;
  onAssigned?: (slotIndex: number, emote: M2eEmote) => void;
  onClose: () => void;
}

export const EmoteWheelModal: React.FC<EmoteWheelModalProps> = ({
  open,
  mode,
  slots,
  emoteToAssign,
  onSlotsChange,
  onPlayEmote,
  onAssigned,
  onClose,
}) => {
  if (!open) return null;

  const handleSelectSlot = (idx: number) => {
    if (mode === 'assign' && emoteToAssign) {
      const next = Array(EMOTE_WHEEL_SLOTS)
        .fill(null)
        .map((_, i) => (i === idx ? emoteToAssign : slots[i] ?? null));
      saveEmoteWheelSlots(next);
      onSlotsChange(next);
      onAssigned?.(idx, emoteToAssign);
      onClose();
      return;
    }
    const emote = slots[idx];
    if (!emote) return;
    onPlayEmote(emote);
    onClose();
  };

  const handleClearSlot = (e: React.MouseEvent, idx: number) => {
    e.stopPropagation();
    const next = Array(EMOTE_WHEEL_SLOTS)
      .fill(null)
      .map((_, i) => (i === idx ? null : slots[i] ?? null));
    saveEmoteWheelSlots(next);
    onSlotsChange(next);
  };

  const radius = 122;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col items-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 px-4 py-2 bg-[#232325] border-2 border-[#0e0e10] shadow-[inset_2px_2px_0_rgba(255,255,255,0.18)] text-center">
          <div className="text-sm font-bold tracking-wider uppercase text-[#F5D76E]">
            {mode === 'assign' ? 'Apply Emote to Wheel' : 'Emote Wheel'}
          </div>
          <div className="text-[11px] text-[#C8CFD6] mt-0.5">
            {mode === 'assign'
              ? `Pick a slot for "${emoteToAssign?.name ?? 'Emote'}"`
              : 'Click a slot to play (.m2e)'}
          </div>
        </div>

        <div className="relative w-[330px] h-[330px] flex items-center justify-center">
          {/* Outer ring backdrop */}
          <div className="absolute inset-4 rounded-full bg-[#17181B]/90 border-4 border-[#3E424A] shadow-[0_0_40px_rgba(0,0,0,0.65)]" />
          <div className="absolute w-24 h-24 rounded-full bg-[#2A2D33] border-2 border-[#595F6B] flex flex-col items-center justify-center text-center px-2 z-10">
            <span className="text-[10px] uppercase tracking-wider text-[#9AA4B2] font-bold">
              {mode === 'assign' ? 'SELECT' : 'EMOTES'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="mt-1 px-2.5 py-0.5 text-[10px] font-bold bg-[#C6C6C6] text-[#1E1E1E] border border-black hover:bg-white cursor-pointer"
            >
              Close
            </button>
          </div>

          {Array.from({ length: EMOTE_WHEEL_SLOTS }).map((_, idx) => {
            const angleDeg = idx * (360 / EMOTE_WHEEL_SLOTS) - 90;
            const rad = (angleDeg * Math.PI) / 180;
            const x = Math.cos(rad) * radius;
            const y = Math.sin(rad) * radius;
            const emote = slots[idx] ?? null;
            const disabled = mode === 'play' && !emote;

            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectSlot(idx)}
                style={{
                  transform: `translate(${x}px, ${y}px)`,
                }}
                className={`absolute z-20 w-[86px] h-[64px] px-1.5 py-1 flex flex-col items-center justify-center text-center border-2 transition-transform cursor-pointer ${
                  emote
                    ? 'bg-[#C6C6C6] border-[#1A1A1D] text-[#1E1E1E] shadow-[inset_2px_2px_0_#fff,inset_-2px_-2px_0_#666] hover:scale-105 hover:bg-[#5EBB47] hover:text-white'
                    : mode === 'assign'
                    ? 'bg-[#363A42] border-dashed border-[#8C96A6] text-[#DCE2EA] hover:scale-105 hover:bg-[#4E7A3E] hover:border-white'
                    : 'bg-[#26282E]/80 border-[#42464F] text-[#7A828F] cursor-not-allowed'
                }`}
              >
                <span className="text-[9px] font-bold opacity-70">SLOT {idx + 1}</span>
                <span className="text-[10px] font-bold leading-tight line-clamp-2 mt-0.5">
                  {emote ? emote.name : mode === 'assign' ? '+ Assign' : 'Empty'}
                </span>
                {emote && (
                  <span className="text-[8px] opacity-80 leading-tight">
                    {emote.duration.toFixed(2)}s · {emote.emoteType === 'running' ? 'RUN' : 'IDLE'}
                    {emote.loop ? ' ∞' : emote.statue ? ' ■' : ''}
                  </span>
                )}
                {mode === 'assign' && emote && (
                  <span
                    onClick={(e) => handleClearSlot(e, idx)}
                    className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#B92F2F] text-white text-[9px] leading-none flex items-center justify-center border border-black hover:bg-[#E04343]"
                    title="Clear slot"
                  >
                    ×
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
