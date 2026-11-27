import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  const joyPointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lookLastPos = useRef({ x: 0, y: 0 });
  const minePointerId = useRef<number | null>(null);
  const jumpPointerId = useRef<number | null>(null);

  const resetAllControls = useCallback(() => {
    joyPointerId.current = null;
    lookPointerId.current = null;
    minePointerId.current = null;
    jumpPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setMiningActive(false);
    setJumpActive(false);
    onMove(0, 0, false);
    onMineChange(false);
    onJumpChange(false);
  }, [onMove, onMineChange, onJumpChange]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) resetAllControls();
    };
    window.addEventListener('orientationchange', resetAllControls);
    window.addEventListener('blur', resetAllControls);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('orientationchange', resetAllControls);
      window.removeEventListener('blur', resetAllControls);
      document.removeEventListener('visibilitychange', onVisibility);
      resetAllControls();
    };
  }, [resetAllControls]);

  const updateJoystickFromPoint = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.max(24, Math.max(rect.width, rect.height) * 0.42);

    const rawDx = clientX - cx;
    const rawDy = clientY - cy;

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

  // Fixed corner joystick with edge-safe pointer capture
  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (joyPointerId.current !== null && joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic event lacks capture support
    }
    updateJoystickFromPoint(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    updateJoystickFromPoint(e.clientX, e.clientY);
  };

  const releaseJoyPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    joyPointerId.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0, false);
  };

  // Full-screen drag-to-look with edge-safe pointer capture
  const handleLookPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (lookPointerId.current !== null && lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = e.pointerId;
    lookLastPos.current = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handleLookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    const vDx = e.clientX - lookLastPos.current.x;
    const vDy = e.clientY - lookLastPos.current.y;
    lookLastPos.current = { x: e.clientX, y: e.clientY };
    const dx = rotatedLandscape ? vDy : vDx;
    const dy = rotatedLandscape ? -vDx : vDy;
    onLookDelta(dx, dy);
  };

  const releaseLookPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    lookPointerId.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  return (
    <>
      <div
        className="absolute inset-0 z-[6] touch-none select-none"
        onPointerDown={handleLookPointerDown}
        onPointerMove={handleLookPointerMove}
        onPointerUp={releaseLookPointer}
        onPointerCancel={releaseLookPointer}
        onLostPointerCapture={releaseLookPointer}
      />

      {/* Left Thumb Fixed Corner Virtual Joystick */}
      <div
        ref={joyRef}
        onPointerDown={handleJoyPointerDown}
        onPointerMove={handleJoyPointerMove}
        onPointerUp={releaseJoyPointer}
        onPointerCancel={releaseJoyPointer}
        onLostPointerCapture={releaseJoyPointer}
        style={{
          left: 'max(14px, var(--sa-left))',
          bottom: 'max(12px, var(--sa-bottom))',
        }}
        className="absolute z-20 w-22 h-22 @3xl:w-26 @3xl:h-26 rounded-full bg-[#121418]/55 border-2 border-[#3C4352] flex items-center justify-center touch-none select-none"
      >
        <div
          className="w-9 h-9 @3xl:w-11 @3xl:h-11 rounded-full bg-[#F4F1EA]/85 border-2 border-[#121418] shadow-lg pointer-events-none"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Thumb Action Cluster */}
      <div
        style={{
          right: 'max(14px, var(--sa-right))',
          bottom: 'max(12px, var(--sa-bottom))',
        }}
        className="absolute z-20 flex flex-col items-end gap-1.5 touch-none select-none"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onPlace();
          }}
          className="w-11 h-11 @3xl:w-13 @3xl:h-13 rounded-full bg-[#121418]/78 active:bg-[#2E3846] border-2 border-[#4B5565] flex flex-col items-center justify-center text-[#F4F1EA] shadow-lg touch-none"
          aria-label="Place Block"
        >
          <Box className="w-4 h-4 text-[#7CD168]" />
          <span className="text-[8px] font-mono leading-none mt-0.5">PLACE</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              minePointerId.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              setMiningActive(true);
              onMineChange(true);
            }}
            onPointerUp={(e) => {
              if (e.pointerId !== minePointerId.current) return;
              e.stopPropagation();
              minePointerId.current = null;
              setMiningActive(false);
              onMineChange(false);
            }}
            onPointerCancel={(e) => {
              if (e.pointerId !== minePointerId.current) return;
              e.stopPropagation();
              minePointerId.current = null;
              setMiningActive(false);
              onMineChange(false);
            }}
            onLostPointerCapture={(e) => {
              if (e.pointerId !== minePointerId.current) return;
              minePointerId.current = null;
              setMiningActive(false);
              onMineChange(false);
            }}
            className={`w-12 h-12 @3xl:w-14 @3xl:h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none ${
              miningActive
                ? 'bg-[#F2B138] border-[#FFF3D1] text-[#121418]'
                : 'bg-[#121418]/78 border-[#4B5565] text-[#F4F1EA]'
            }`}
            aria-label="Mine Block"
          >
            <Pickaxe className="w-4 h-4 @3xl:w-5 @3xl:h-5" />
            <span className="text-[8px] font-mono leading-none mt-0.5">MINE</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              jumpPointerId.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              setJumpActive(true);
              onJumpChange(true);
            }}
            onPointerUp={(e) => {
              if (e.pointerId !== jumpPointerId.current) return;
              e.stopPropagation();
              jumpPointerId.current = null;
              setJumpActive(false);
              onJumpChange(false);
            }}
            onPointerCancel={(e) => {
              if (e.pointerId !== jumpPointerId.current) return;
              e.stopPropagation();
              jumpPointerId.current = null;
              setJumpActive(false);
              onJumpChange(false);
            }}
            onLostPointerCapture={(e) => {
              if (e.pointerId !== jumpPointerId.current) return;
              jumpPointerId.current = null;
              setJumpActive(false);
              onJumpChange(false);
            }}
            className={`w-12 h-12 @3xl:w-14 @3xl:h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none ${
              jumpActive
                ? 'bg-[#5B9A47] border-[#B6E8A5] text-white'
                : 'bg-[#121418]/78 border-[#4B5565] text-[#F4F1EA]'
            }`}
            aria-label="Jump"
          >
            <ArrowUp className="w-4 h-4 @3xl:w-5 @3xl:h-5" />
            <span className="text-[8px] font-mono leading-none mt-0.5">JUMP</span>
          </button>
        </div>
      </div>
    </>
  );
};
