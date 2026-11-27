import React, { useEffect, useRef, useState } from 'react';
import { Compass, Terminal, X } from 'lucide-react';
import { ALL_BIOMES, BiomeType } from '../game/types';

interface CommandBarProps {
  onTeleportBiome: (biome: BiomeType) => void;
  onClose: () => void;
}

const BIOME_META: Record<BiomeType, { desc: string; dot: string }> = {
  'Oak Forest': { desc: 'Lush green oak woods', dot: 'bg-[#5B9A47]' },
  'Cherry Blossom': { desc: 'Pink blossom trees', dot: 'bg-[#F29CB8]' },
  Mountain: { desc: 'Towering stone peaks only', dot: 'bg-[#949CA8]' },
  Herobrine: { desc: 'Leafless oak woods', dot: 'bg-[#E5E7EB]' },
  'Sandy Cove': { desc: 'Warm sand & clear water', dot: 'bg-[#D9C789]' },
};

export const CommandBar: React.FC<CommandBarProps> = ({ onTeleportBiome, onClose }) => {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(t);
  }, []);

  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  // Mode 1: User typed `/` (or partial `/t`, `/tp` without space?):
  // User spec: "if you type / there will be the all commands that exist in suggestion
  // but for now we will have only one /tp and then after /tp all the biomes that exist
  // will show you just need to click one"
  const isTpStage = lower === '/tp' || lower.startsWith('/tp ');
  const showCommandSuggestions = !isTpStage && trimmed.startsWith('/');

  const biomeFilter = isTpStage ? lower.slice(3).trim() : '';
  const matchingBiomes = isTpStage
    ? ALL_BIOMES.filter((b) =>
        biomeFilter ? b.toLowerCase().includes(biomeFilter) : true
      )
    : [];

  const handleSelectTpCommand = () => {
    setInput('/tp ');
    inputRef.current?.focus();
  };

  const handlePickBiome = (biome: BiomeType) => {
    onTeleportBiome(biome);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showCommandSuggestions && '/tp'.startsWith(lower)) {
      handleSelectTpCommand();
      return;
    }
    if (isTpStage && matchingBiomes.length > 0) {
      const exact = matchingBiomes.find(
        (b) => b.toLowerCase() === biomeFilter
      );
      if (exact || matchingBiomes.length === 1) {
        handlePickBiome(exact ?? matchingBiomes[0]);
      }
    }
  };

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col items-center justify-start bg-[#0B0D10]/45"
      style={{
        paddingTop: 'max(10px, var(--sa-top))',
        paddingLeft: 'max(12px, var(--sa-left))',
        paddingRight: 'max(12px, var(--sa-right))',
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-[#14171D]/96 border border-[#3B4252] rounded-xl shadow-2xl overflow-hidden">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 px-3 py-2 border-b border-[#282D38]"
        >
          <Terminal className="w-4 h-4 text-[#F2B138] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                onClose();
              }
            }}
            placeholder="Type / to see commands..."
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-sm font-mono text-[#F4F1EA] placeholder-[#7B8494] focus:outline-none"
          />
          {!trimmed && (
            <button
              type="button"
              onClick={() => {
                setInput('/');
                inputRef.current?.focus();
              }}
              className="px-2 py-1 rounded bg-[#232833] hover:bg-[#2E3544] border border-[#3E4656] text-xs font-mono font-bold text-[#F2B138] cursor-pointer"
              title="Insert /"
            >
              /
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#232833] text-[#9BA5B4] cursor-pointer"
            aria-label="Close Command Bar"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        {/* Suggestions Dropdown */}
        {!trimmed && (
          <div className="px-3 py-2 text-[11px] text-[#8E98A8] flex items-center justify-between gap-2">
            <span>Type <span className="font-mono text-[#F2B138]">/</span> to list commands</span>
            <button
              type="button"
              onClick={() => {
                setInput('/');
                inputRef.current?.focus();
              }}
              className="text-[11px] font-mono text-[#7CD168] hover:underline cursor-pointer"
            >
              Show commands
            </button>
          </div>
        )}

        {showCommandSuggestions && (
          <div className="p-1.5 flex flex-col gap-1 max-h-48 overflow-y-auto">
            {'/tp'.startsWith(lower) ? (
              <button
                type="button"
                onClick={handleSelectTpCommand}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1D222B] hover:bg-[#272E3A] border border-[#343C4B] text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#F2B138]">/tp</span>
                  <span className="text-xs text-[#D6DCE5]">Teleport to a biome</span>
                </div>
                <span className="text-[10px] font-mono text-[#8E98A8]">Tap to pick biome</span>
              </button>
            ) : (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">
                Unknown command. Try <span className="font-mono text-[#F2B138]">/tp</span>
              </div>
            )}
          </div>
        )}

        {isTpStage && (
          <div className="p-1.5 flex flex-col gap-1 max-h-56 overflow-y-auto">
            <div className="px-2 pt-0.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8E98A8] flex items-center gap-1.5">
              <Compass className="w-3 h-3 text-[#7CD168]" />
              <span>Select Biome to Teleport</span>
            </div>
            {matchingBiomes.length > 0 ? (
              matchingBiomes.map((biome) => {
                const meta = BIOME_META[biome];
                return (
                  <button
                    key={biome}
                    type="button"
                    onClick={() => handlePickBiome(biome)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1D222B] hover:bg-[#28313F] border border-[#343C4B] hover:border-[#5B9A47] text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                      <span className="text-xs font-semibold text-[#F4F1EA]">{biome}</span>
                    </div>
                    <span className="text-[11px] text-[#9BA5B4]">{meta.desc}</span>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-2 text-xs text-[#9BA5B4]">No matching biome found</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
