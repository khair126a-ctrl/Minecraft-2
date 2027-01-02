import React, { useState } from 'react';
import { Hammer, Sparkles, X } from 'lucide-react';
import { getItemIconDataUrl } from '../game/textures';
import { ITEM_DEFS, NullableSlot } from '../game/types';

interface AnvilModalProps {
  heldSlot: NullableSlot;
  onApply: (customName: string, enchantment: string | null, repair: boolean) => void;
  onClose: () => void;
}

const ENCHANT_OPTIONS = [
  'Sharpness II',
  'Protection II',
  'Efficiency II',
  'Fire Aspect',
  'Unbreaking III',
];

export const AnvilModal: React.FC<AnvilModalProps> = ({
  heldSlot,
  onApply,
  onClose,
}) => {
  const def = heldSlot ? ITEM_DEFS[heldSlot.itemId] : null;
  const [name, setName] = useState(heldSlot?.customName || def?.name || '');
  const [selectedEnch, setSelectedEnch] = useState<string>('Sharpness II');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-500/40 bg-[#1a1d24] p-5 text-white shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-700/80">
              <Hammer className="h-5 w-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Anvil & Enchanting</h2>
              <p className="text-xs text-slate-400">Rename, repair & enchant your held item</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close Anvil"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!heldSlot ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-sm text-slate-300">
            Hold any weapon, tool, or armor piece in your active hotbar slot to forge or rename it.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3">
              <img
                src={getItemIconDataUrl(heldSlot.itemId)}
                alt={def?.name ?? heldSlot.itemId}
                className="h-12 w-12 [image-rendering:pixelated]"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-amber-200">
                  {heldSlot.customName || def?.name || heldSlot.itemId}
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {(heldSlot.enchantments ?? []).length === 0 ? (
                    <span className="text-[11px] text-slate-500">No enchantments yet</span>
                  ) : (
                    heldSlot.enchantments!.map((e) => (
                      <span
                        key={e}
                        className="rounded bg-purple-500/25 px-1.5 py-0.5 text-[10px] font-medium text-purple-200"
                      >
                        {e}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Custom Item Name
              </label>
              <input
                type="text"
                value={name}
                maxLength={28}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Ex: Dragonbane Blade"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Add Enchantment
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ENCHANT_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedEnch(opt)}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      selectedEnch === opt
                        ? 'border-purple-400 bg-purple-500/25 text-purple-100'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => onApply(name, null, true)}
                className="flex-1 rounded-xl border border-white/15 bg-white/10 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                Rename & Repair
              </button>
              <button
                type="button"
                onClick={() => onApply(name, selectedEnch, true)}
                className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-amber-500 py-2.5 text-xs font-bold text-white shadow hover:brightness-110"
              >
                Forge + Enchant (1 XP Lv)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
