import React, { useState } from 'react';
import { Flame, X } from 'lucide-react';
import { getItemIconDataUrl } from '../game/textures';
import { ITEM_DEFS, ItemId } from '../game/types';

interface FurnaceModalProps {
  onSmelt: (inputId: ItemId, fuelId: ItemId) => { ok: boolean; message: string };
  onClose: () => void;
}

const SMELT_RECIPES: Array<{ input: ItemId; output: ItemId }> = [
  { input: 'raw_iron', output: 'iron_ingot' },
  { input: 'raw_gold', output: 'gold_ingot' },
  { input: 'ancient_debris', output: 'netherite_scrap' },
  { input: 'raw_copper', output: 'copper_ingot' },
  { input: 'sand', output: 'glass' },
  { input: 'cobblestone', output: 'stone' },
  { input: 'oak_log', output: 'charcoal' },
  { input: 'raw_beef', output: 'cooked_beef' },
  { input: 'raw_porkchop', output: 'cooked_porkchop' },
];

const FUELS: ItemId[] = ['coal', 'charcoal', 'oak_planks', 'oak_log', 'blaze_rod'];

export const FurnaceModal: React.FC<FurnaceModalProps> = ({ onSmelt, onClose }) => {
  const [inputId, setInputId] = useState<ItemId>('raw_iron');
  const [fuelId, setFuelId] = useState<ItemId>('coal');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [smelting, setSmelting] = useState(false);

  const selected = SMELT_RECIPES.find((r) => r.input === inputId) ?? SMELT_RECIPES[0];

  const handleSmelt = () => {
    if (smelting) return;
    setSmelting(true);
    setTimeout(() => {
      const res = onSmelt(inputId, fuelId);
      setFeedback({ ok: res.ok, text: res.message });
      setSmelting(false);
    }, 320);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-orange-500/35 bg-[#1b1918] p-5 text-white shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600/30">
              <Flame className="h-5 w-5 text-orange-400" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Furnace & Smelter</h2>
              <p className="text-xs text-stone-400">Smelt ores, glass, charcoal & hot meals</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
            aria-label="Close Furnace"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex items-center justify-center gap-4 rounded-xl border border-white/10 bg-black/35 p-4">
          <div className="flex flex-col items-center gap-1">
            <img
              src={getItemIconDataUrl(selected.input)}
              alt={selected.input}
              className="h-11 w-11 [image-rendering:pixelated]"
            />
            <span className="text-[11px] text-stone-300">{ITEM_DEFS[selected.input]?.name}</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Flame className={`h-6 w-6 ${smelting ? 'animate-pulse text-amber-400' : 'text-orange-500'}`} />
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full bg-orange-400 transition-all duration-300 ${
                  smelting ? 'w-full' : 'w-1/3'
                }`}
              />
            </div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <img
              src={getItemIconDataUrl(selected.output)}
              alt={selected.output}
              className="h-11 w-11 [image-rendering:pixelated]"
            />
            <span className="text-[11px] font-semibold text-amber-200">{ITEM_DEFS[selected.output]?.name}</span>
          </div>
        </div>

        <div className="mb-3">
          <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-stone-400">
            Smelt Item
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {SMELT_RECIPES.map((r) => (
              <button
                key={r.input}
                type="button"
                onClick={() => setInputId(r.input)}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] transition ${
                  inputId === r.input
                    ? 'border-orange-400 bg-orange-500/25 text-white'
                    : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                }`}
              >
                <img src={getItemIconDataUrl(r.input)} alt="" className="h-5 w-5 [image-rendering:pixelated]" />
                <span className="truncate">{ITEM_DEFS[r.output]?.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-stone-400">
            Fuel Source
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FUELS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFuelId(f)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition ${
                  fuelId === f
                    ? 'border-amber-400 bg-amber-500/25 text-white'
                    : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                }`}
              >
                <img src={getItemIconDataUrl(f)} alt="" className="h-4 w-4 [image-rendering:pixelated]" />
                {ITEM_DEFS[f]?.name}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div
            className={`mb-3 rounded-lg px-3 py-2 text-xs font-medium ${
              feedback.ok ? 'bg-emerald-500/20 text-emerald-200' : 'bg-rose-500/20 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <button
          type="button"
          onClick={handleSmelt}
          disabled={smelting}
          className="w-full rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-2.5 text-sm font-bold text-white shadow hover:brightness-110 disabled:opacity-60"
        >
          {smelting ? 'Smelting...' : `Smelt ${ITEM_DEFS[selected.output]?.name ?? ''}`}
        </button>
      </div>
    </div>
  );
};
