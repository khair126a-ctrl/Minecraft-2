import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Box, Pickaxe } from 'lucide-react';

interface MobileControlsProps {
  rotatedLandscape: boolean;
  onMove: (x: number, y: number, sprint: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onMineChange: (active: boolean) => void;
  onPlace: () => void;
  onJumpChange: (active: boolean) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  rotatedLandscape,
  onMove,
  onLookDelta,
  onMineChange,
  onPlace,
  onJumpChange,
}) => {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [miningActive, setMiningActive] = useState(false);
  const [jumpActive, setJumpActive] = useState(false);

  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyTouchId = useRef<number | null>(null);
  const lookTouchId = useRef<number | null>(null);
  const lookLastPos = useRef({ x: 0, y: 0 });
  const mineTouchId = useRef<number | null>(null);
  const jumpTouchId = useRef<number | null>(null);

  useEffect(() => {
    const resetAll = () => {
      joyTouchId.current = null;
      lookTouchId.current = null;
      mineTouchId.current = null;
      jumpTouchId.current = null;
      setKnobOffset({ x: 0, y: 0 });
      setMiningActive(false);
      setJumpActive(false);
      onMove(0, 0, false);
      onMineChange(false);
      onJumpChange(false);
    };
    window.addEventListener('orientationchange', resetAll);
    window.addEventListener('blur', resetAll);
    return () => {
      window.removeEventListener('orientationchange', resetAll);
      window.removeEventListener('blur', resetAll);
    };
  }, [onMove, onMineChange, onJumpChange]);

  const updateJoystickFromPoint = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.max(rect.width, rect.height) * 0.42;

    const rawDx = clientX - cx;
    const rawDy = clientY - cy;

    // Map viewport coordinates to landscape container space when CSS-rotated +90deg
    let dx = rotatedLandscape ? rawDy : rawDx;
    let dy = rotatedLandscape ? -rawDx : rawDy;

    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });
    const normX = dx / maxRadius;
    const normY = -dy / maxRadius;
    const sprint = dist / maxRadius > 0.85 && normY > 0.4;
    onMove(normX, normY, sprint);
  };

  const handleJoyTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchId.current = t.identifier;
    updateJoystickFromPoint(t.clientX, t.clientY);
  };

  const handleJoyTouchMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId.current) {
        updateJoystickFromPoint(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleJoyTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
        setKnobOffset({ x: 0, y: 0 });
        onMove(0, 0, false);
        break;
      }
    }
  };

  const handleLookTouchStart = (e: React.TouchEvent) => {
    if (lookTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    lookTouchId.current = t.identifier;
    lookLastPos.current = { x: t.clientX, y: t.clientY };
  };

  const handleLookTouchMove = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchId.current) {
        const vDx = t.clientX - lookLastPos.current.x;
        const vDy = t.clientY - lookLastPos.current.y;
        lookLastPos.current = { x: t.clientX, y: t.clientY };
        const dx = rotatedLandscape ? vDy : vDx;
        const dy = rotatedLandscape ? -vDx : vDy;
        onLookDelta(dx, dy);
        break;
      }
    }
  };

  const handleLookTouchEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
        break;
      }
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[6] touch-none"
        onTouchStart={handleLookTouchStart}
        onTouchMove={handleLookTouchMove}
        onTouchEnd={handleLookTouchEnd}
        onTouchCancel={handleLookTouchEnd}
      />

      {/* Left Thumb Virtual Joystick */}
      <div
        ref={joyRef}
        onTouchStart={handleJoyTouchStart}
        onTouchMove={handleJoyTouchMove}
        onTouchEnd={handleJoyTouchEnd}
        onTouchCancel={handleJoyTouchEnd}
        style={{
          left: 'max(14px, env(safe-area-inset-left))',
          bottom: 'max(14px, env(safe-area-inset-bottom))',
        }}
        className="fixed z-20 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#121418]/55 border-2 border-[#3C4352] flex items-center justify-center touch-none"
      >
        <div
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#F4F1EA]/85 border-2 border-[#121418] shadow-lg pointer-events-none"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Thumb Action Cluster */}
      <div
        style={{
          right: 'max(14px, env(safe-area-inset-right))',
          bottom: 'max(14px, env(safe-area-inset-bottom))',
        }}
        className="fixed z-20 flex flex-col items-end gap-2 touch-none"
      >
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onPlace();
          }}
          onClick={(e) => {
            e.stopPropagation();
            onPlace();
          }}
          className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#121418]/78 active:bg-[#2E3846] border-2 border-[#4B5565] flex flex-col items-center justify-center text-[#F4F1EA] shadow-lg touch-none"
          aria-label="Place Block"
        >
          <Box className="w-4 h-4 text-[#7CD168]" />
          <span className="text-[9px] font-mono leading-none mt-0.5">PLACE</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              e.preventDefault();
              const t = e.changedTouches[0];
              if (t) mineTouchId.current = t.identifier;
              setMiningActive(true);
              onMineChange(true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === mineTouchId.current) {
                  mineTouchId.current = null;
                  setMiningActive(false);
                  onMineChange(false);
                  break;
                }
              }
            }}
            onTouchCancel={(e) => {
              e.stopPropagation();
              mineTouchId.current = null;
              setMiningActive(false);
              onMineChange(false);
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
              setMiningActive(true);
              onMineChange(true);
            }}
            onMouseUp={(e) => {
              e.stopPropagation();
              setMiningActive(false);
              onMineChange(false);
            }}
            onMouseLeave={() => {
              if (miningActive) {
                setMiningActive(false);
                onMineChange(false);
              }
            }}
            className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none ${
              miningActive
                ? 'bg-[#F2B138] border-[#FFF3D1] text-[#121418]'
                : 'bg-[#121418]/78 border-[#4B5565] text-[#F4F1EA]'
            }`}
            aria-label="Mine Block"
          >
            <Pickaxe className="w-5 h-5" />
            <span className="text-[9px] font-mono leading-none mt-0.5">MINE</span>
          </button>

          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              e.preventDefault();
              const t = e.changedTouches[0];
              if (t) jumpTouchId.current = t.identifier;
              setJumpActive(true);
              onJumpChange(true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === jumpTouchId.current) {
                  jumpTouchId.current = null;
                  setJumpActive(false);
                  onJumpChange(false);
                  break;
                }
              }
            }}
            onTouchCancel={(e) => {
              e.stopPropagation();
              jumpTouchId.current = null;
              setJumpActive(false);
              onJumpChange(false);
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
              setJumpActive(true);
              onJumpChange(true);
            }}
            onMouseUp={(e) => {
              e.stopPropagation();
              setJumpActive(false);
              onJumpChange(false);
            }}
            className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none ${
              jumpActive
                ? 'bg-[#5B9A47] border-[#B6E8A5] text-white'
                : 'bg-[#121418]/78 border-[#4B5565] text-[#F4F1EA]'
            }`}
            aria-label="Jump"
          >
            <ArrowUp className="w-5 h-5" />
            <span className="text-[9px] font-mono leading-none mt-0.5">JUMP</span>
          </button>
        </div>
      </div>
    </>
  );
};
