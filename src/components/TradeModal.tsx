import React, { useState } from 'react';
import { Store, X } from 'lucide-react';
import { getItemIconDataUrl } from '../game/textures';
import { ItemId } from '../game/types';

interface TradeModalProps {
  onTrade: (
    costItem: ItemId,
    costCount: number,
    rewardItem: ItemId,
    rewardCount: number
  ) => { ok: boolean; message: string };
  onClose: () => void;
}

const TRADES: Array<{
  costItem: ItemId;
  costCount: number;
  rewardItem: ItemId;
  rewardCount: number;
  label: string;
}> = [
  { costItem: 'emerald', costCount: 4, rewardItem: 'diamond_sword', rewardCount: 1, label: 'Diamond Sword' },
  { costItem: 'emerald', costCount: 2, rewardItem: 'golden_apple', rewardCount: 1, label: 'Golden Apple' },
  { costItem: 'emerald', costCount: 3, rewardItem: 'ender_pearl', rewardCount: 2, label: '2× Ender Pearl' },
  { costItem: 'emerald', costCount: 2, rewardItem: 'potion_healing', rewardCount: 1, label: 'Healing Potion' },
  { costItem: 'emerald', costCount: 1, rewardItem: 'arrow', rewardCount: 12, label: '12× Arrows' },
  { costItem: 'emerald', costCount: 6, rewardItem: 'totem_of_undying', rewardCount: 1, label: 'Totem of Undying' },
  { costItem: 'emerald', costCount: 1, rewardItem: 'cooked_beef', rewardCount: 4, label: '4× Steak' },
];

export const TradeModal: React.FC<TradeModalProps> = ({ onTrade, onClose }) => {
  const [status, setStatus] = useState<string | null>(null);
  const [statusOk, setStatusOk] = useState(true);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-emerald-500/40 bg-[#14201b] p-5 text-white shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600/30">
              <Store className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Villager Trading</h2>
              <p className="text-xs text-slate-400">Spend Emeralds for rare gear & supplies</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close Trading"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
          {TRADES.map((t, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5"
            >
              <div className="flex items-center gap-2">
                <img
                  src={getItemIconDataUrl(t.costItem)}
                  alt={t.costItem}
                  className="h-8 w-8 [image-rendering:pixelated]"
                />
                <span className="font-mono text-xs font-bold text-emerald-300">
                  {t.costCount}×
                </span>
                <span className="text-slate-500">→</span>
                <img
                  src={getItemIconDataUrl(t.rewardItem)}
                  alt={t.label}
                  className="h-8 w-8 [image-rendering:pixelated]"
                />
                <span className="text-sm font-semibold text-white">{t.label}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = onTrade(t.costItem, t.costCount, t.rewardItem, t.rewardCount);
                  setStatus(res.message);
                  setStatusOk(res.ok);
                }}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 active:scale-95"
              >
                Trade
              </button>
            </div>
          ))}
        </div>

        {status && (
          <div
            className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
              statusOk
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
            }`}
          >
            {status}
          </div>
        )}
      </div>
    </div>
  );
};
