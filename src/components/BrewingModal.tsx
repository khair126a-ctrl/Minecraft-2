import React, { useState } from 'react';
import { FlaskConical, X } from 'lucide-react';
import { getItemIconDataUrl } from '../game/textures';
import { ItemId } from '../game/types';

interface BrewingModalProps {
  onBrew: (potionId: ItemId) => { ok: boolean; message: string };
  onClose: () => void;
}

const POTIONS: Array<{ id: ItemId; name: string; ingredient: string; effect: string; color: string }> = [
  { id: 'potion_speed', name: 'Potion of Speed', ingredient: 'Glass Bottle + Coal', effect: '+52% Move Speed (45s)', color: '#38BDF8' },
  { id: 'potion_healing', name: 'Potion of Healing', ingredient: 'Glass Bottle + Apple', effect: '+5 Hearts & +3 Hunger', color: '#F43F5E' },
  { id: 'potion_fire_res', name: 'Fire Resistance', ingredient: 'Glass Bottle + Magma Block', effect: 'Immune to Fire (60s)', color: '#F97316' },
  { id: 'potion_jump', name: 'Jump Boost', ingredient: 'Glass Bottle + Emerald', effect: '+38% Jump Height (45s)', color: '#4ADE80' },
  { id: 'potion_regen', name: 'Regeneration', ingredient: 'Glass Bottle + Golden Apple', effect: 'Heals over time (30s)', color: '#EC4899' },
];

export const BrewingModal: React.FC<BrewingModalProps> = ({ onBrew, onClose }) => {
  const [status, setStatus] = useState<string | null>(null);
  const [statusOk, setStatusOk] = useState(true);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-purple-500/40 bg-[#181622] p-5 text-white shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600/30">
              <FlaskConical className="h-5 w-5 text-purple-300" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Brewing Stand</h2>
              <p className="text-xs text-slate-400">Craft potions with lasting buffs (free in Creative)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close Brewing Stand"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2">
          {POTIONS.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5"
            >
              <img
                src={getItemIconDataUrl(p.id)}
                alt={p.name}
                className="h-10 w-10 [image-rendering:pixelated]"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold" style={{ color: p.color }}>
                  {p.name}
                </div>
                <div className="text-[11px] text-slate-400">
                  {p.ingredient} · <span className="text-slate-200">{p.effect}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = onBrew(p.id);
                  setStatus(res.message);
                  setStatusOk(res.ok);
                }}
                className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-500 active:scale-95"
              >
                Brew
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
