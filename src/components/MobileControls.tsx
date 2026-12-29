import React, { useCallback, useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp, Box, Pickaxe, Zap } from 'lucide-react';
import { CustomControlLayout } from '../game/storage';

interface MobileControlsProps {
  rotatedLandscape: boolean;
  isFlying?: boolean;
  inWater?: boolean;
  disableLookLayer?: boolean;
  controlScale?: number;
  controlOpacity?: number;
  swapControls?: boolean;
  showSprintButton?: boolean;
  autoSprint?: boolean;
  customControlLayout?: CustomControlLayout;
  onMove: (x: number, y: number, sprint: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onMineChange: (active: boolean) => void;
  onPlace: () => void;
  onJumpChange: (active: boolean) => void;
  onCrouchChange: (active: boolean) => void;
}

function findTouchById(list: TouchList, id: number): Touch | null {
  for (let i = 0; i < list.length; i++) {
    const t = list.item(i);
    if (t && t.identifier === id) return t;
  }
  return null;
}

function isPointInsideRect(x: number, y: number, rect: DOMRect, pad = 12): boolean {
  return (
    x >= rect.left - pad &&
    x <= rect.right + pad &&
    y >= rect.top - pad &&
    y <= rect.bottom + pad
  );
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  rotatedLandscape,
  isFlying = false,
  inWater = false,
  disableLookLayer = false,
  controlScale = 1,
  controlOpacity = 0.9,
  swapControls = false,
  showSprintButton = true,
  autoSprint = false,
  customControlLayout,
  onMove,
  onLookDelta,
  onMineChange,
  onPlace,
  onJumpChange,
  onCrouchChange,
}) => {
  const lookLayerRef = useRef<HTMLDivElement | null>(null);
  const joyRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const actionClusterRef = useRef<HTMLDivElement | null>(null);
  const crouchBtnRef = useRef<HTMLButtonElement | null>(null);
  const placeBtnRef = useRef<HTMLButtonElement | null>(null);
  const mineBtnRef = useRef<HTMLButtonElement | null>(null);
  const jumpBtnRef = useRef<HTMLButtonElement | null>(null);

  const joyTouchId = useRef<number | null>(null);
  const lookTouchId = useRef<number | null>(null);
  const mineTouchId = useRef<number | null>(null);
  const jumpTouchId = useRef<number | null>(null);
  const placeTouchId = useRef<number | null>(null);
  const crouchTouchId = useRef<number | null>(null);
  const crouchActiveRef = useRef(false);
  const sprintBtnRef = useRef<HTMLButtonElement | null>(null);
  const sprintTouchId = useRef<number | null>(null);
  const sprintToggleRef = useRef(false);
  const lastMoveRef = useRef({ x: 0, y: 0, stickSprint: false });
  const lookLastPos = useRef({ x: 0, y: 0 });
  const lastTouchMs = useRef(0);

  // Desktop mouse fallback state (ignored on touch input)
  const mouseMode = useRef<'none' | 'joy' | 'look' | 'mine' | 'jump' | 'crouch'>('none');

  // Latest prop refs so native listeners never rebind mid-touch
  const rotatedRef = useRef(rotatedLandscape);
  const isFlyingRef = useRef(isFlying);
  const disableLookRef = useRef(disableLookLayer);
  const onMoveRef = useRef(onMove);
  const onLookDeltaRef = useRef(onLookDelta);
  const onMineChangeRef = useRef(onMineChange);
  const onPlaceRef = useRef(onPlace);
  const onJumpChangeRef = useRef(onJumpChange);
  const onCrouchChangeRef = useRef(onCrouchChange);

  rotatedRef.current = rotatedLandscape;
  isFlyingRef.current = isFlying;
  disableLookRef.current = disableLookLayer;
  onMoveRef.current = onMove;
  onLookDeltaRef.current = onLookDelta;
  onMineChangeRef.current = onMineChange;
  onPlaceRef.current = onPlace;
  onJumpChangeRef.current = onJumpChange;
  onCrouchChangeRef.current = onCrouchChange;

  const setKnobDom = useCallback((dx: number, dy: number) => {
    const knob = knobRef.current;
    if (knob) {
      knob.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }
  }, []);

  const setBtnActive = useCallback((el: HTMLButtonElement | null, active: boolean) => {
    if (!el) return;
    if (active) {
      el.setAttribute('data-active', 'true');
    } else {
      el.removeAttribute('data-active');
    }
  }, []);

  const resetAllControls = useCallback(() => {
    joyTouchId.current = null;
    lookTouchId.current = null;
    mineTouchId.current = null;
    jumpTouchId.current = null;
    placeTouchId.current = null;
    crouchTouchId.current = null;
    sprintTouchId.current = null;
    crouchActiveRef.current = false;
    mouseMode.current = 'none';
    setKnobDom(0, 0);
    setBtnActive(mineBtnRef.current, false);
    setBtnActive(jumpBtnRef.current, false);
    setBtnActive(placeBtnRef.current, false);
    setBtnActive(crouchBtnRef.current, false);
    onMoveRef.current(0, 0, false);
    onMineChangeRef.current(false);
    onJumpChangeRef.current(false);
    onCrouchChangeRef.current(false);
  }, [setBtnActive, setKnobDom]);

  const updateJoystickFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = joyRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxRadius = Math.max(24, Math.max(rect.width, rect.height) * 0.42);

      const rawDx = clientX - cx;
      const rawDy = clientY - cy;

      let dx = rotatedRef.current ? rawDy : rawDx;
      let dy = rotatedRef.current ? -rawDx : rawDy;

      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }

      setKnobDom(dx, dy);
      const normX = dx / maxRadius;
      const normY = -dy / maxRadius;
      const stickSprint = dist / maxRadius > 0.85 && normY > 0.4;
      lastMoveRef.current = { x: normX, y: normY, stickSprint };
      onMoveRef.current(normX, normY, stickSprint || sprintToggleRef.current);
    },
    [setKnobDom]
  );

  useEffect(() => {
    const reconcileTouches = (touches: TouchList) => {
      if (joyTouchId.current !== null && !findTouchById(touches, joyTouchId.current)) {
        joyTouchId.current = null;
        setKnobDom(0, 0);
        onMoveRef.current(0, 0, false);
      }
      if (lookTouchId.current !== null && !findTouchById(touches, lookTouchId.current)) {
        lookTouchId.current = null;
      }
      if (mineTouchId.current !== null && !findTouchById(touches, mineTouchId.current)) {
        mineTouchId.current = null;
        setBtnActive(mineBtnRef.current, false);
        onMineChangeRef.current(false);
      }
      if (jumpTouchId.current !== null && !findTouchById(touches, jumpTouchId.current)) {
        jumpTouchId.current = null;
        setBtnActive(jumpBtnRef.current, false);
        onJumpChangeRef.current(false);
      }
      if (placeTouchId.current !== null && !findTouchById(touches, placeTouchId.current)) {
        placeTouchId.current = null;
        setBtnActive(placeBtnRef.current, false);
      }
      if (crouchTouchId.current !== null && !findTouchById(touches, crouchTouchId.current)) {
        crouchTouchId.current = null;
        if (isFlyingRef.current) {
          crouchActiveRef.current = false;
          setBtnActive(crouchBtnRef.current, false);
          onCrouchChangeRef.current(false);
        }
      }
      if (sprintTouchId.current !== null && !findTouchById(touches, sprintTouchId.current)) {
        sprintTouchId.current = null;
      }
    };

    const hasActiveControlTouch = () =>
      joyTouchId.current !== null ||
      lookTouchId.current !== null ||
      mineTouchId.current !== null ||
      jumpTouchId.current !== null ||
      placeTouchId.current !== null ||
      crouchTouchId.current !== null;

    const processMoveFromTouchList = (touches: TouchList) => {
      if (joyTouchId.current !== null) {
        const jt = findTouchById(touches, joyTouchId.current);
        if (jt) {
          updateJoystickFromPoint(jt.clientX, jt.clientY);
        } else {
          joyTouchId.current = null;
          setKnobDom(0, 0);
          onMoveRef.current(0, 0, false);
        }
      }

      if (lookTouchId.current !== null) {
        const lt = findTouchById(touches, lookTouchId.current);
        if (lt) {
          const vDx = lt.clientX - lookLastPos.current.x;
          const vDy = lt.clientY - lookLastPos.current.y;
          lookLastPos.current = { x: lt.clientX, y: lt.clientY };
          if (vDx !== 0 || vDy !== 0) {
            const dx = rotatedRef.current ? vDy : vDx;
            const dy = rotatedRef.current ? -vDx : vDy;
            onLookDeltaRef.current(dx, dy);
          }
        } else {
          lookTouchId.current = null;
        }
      }
    };

    const assignControlTouch = (t: Touch): boolean => {
      const id = t.identifier;
      if (
        id === joyTouchId.current ||
        id === lookTouchId.current ||
        id === mineTouchId.current ||
        id === jumpTouchId.current ||
        id === placeTouchId.current ||
        id === crouchTouchId.current ||
        id === sprintTouchId.current
      ) {
        return true;
      }

      const x = t.clientX;
      const y = t.clientY;

      const sprintRect = sprintBtnRef.current?.getBoundingClientRect();
      if (sprintRect && isPointInsideRect(x, y, sprintRect, 10)) {
        sprintTouchId.current = id;
        const nextSprint = !sprintToggleRef.current;
        sprintToggleRef.current = nextSprint;
        setBtnActive(sprintBtnRef.current, nextSprint);
        onMoveRef.current(
          lastMoveRef.current.x,
          lastMoveRef.current.y,
          lastMoveRef.current.stickSprint || nextSprint
        );
        return true;
      }

      const crouchRect = crouchBtnRef.current?.getBoundingClientRect();
      if (crouchRect && isPointInsideRect(x, y, crouchRect, 10)) {
        crouchTouchId.current = id;
        if (isFlyingRef.current) {
          crouchActiveRef.current = true;
          setBtnActive(crouchBtnRef.current, true);
          onCrouchChangeRef.current(true);
        } else {
          const nextCrouch = !crouchActiveRef.current;
          crouchActiveRef.current = nextCrouch;
          setBtnActive(crouchBtnRef.current, nextCrouch);
          onCrouchChangeRef.current(nextCrouch);
        }
        return true;
      }

      const placeRect = placeBtnRef.current?.getBoundingClientRect();
      if (placeRect && isPointInsideRect(x, y, placeRect, 12)) {
        placeTouchId.current = id;
        setBtnActive(placeBtnRef.current, true);
        onPlaceRef.current();
        return true;
      }

      const mineRect = mineBtnRef.current?.getBoundingClientRect();
      if (mineRect && isPointInsideRect(x, y, mineRect, 12)) {
        mineTouchId.current = id;
        setBtnActive(mineBtnRef.current, true);
        onMineChangeRef.current(true);
        return true;
      }

      const jumpRect = jumpBtnRef.current?.getBoundingClientRect();
      if (jumpRect && isPointInsideRect(x, y, jumpRect, 12)) {
        jumpTouchId.current = id;
        setBtnActive(jumpBtnRef.current, true);
        onJumpChangeRef.current(true);
        return true;
      }

      const joyRect = joyRef.current?.getBoundingClientRect();
      if (joyTouchId.current === null && joyRect && isPointInsideRect(x, y, joyRect, 18)) {
        joyTouchId.current = id;
        updateJoystickFromPoint(x, y);
        return true;
      }

      return false;
    };

    const onControlTouchStart = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      lastTouchMs.current = Date.now();
      reconcileTouches(e.touches);
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches.item(i);
        if (!t) continue;
        const claimed = assignControlTouch(t);
        if (!claimed && lookTouchId.current === null) {
          lookTouchId.current = t.identifier;
          lookLastPos.current = { x: t.clientX, y: t.clientY };
        }
      }
    };

    const onLookTouchStart = (e: TouchEvent) => {
      if (disableLookRef.current) return;
      if (e.cancelable) e.preventDefault();
      lastTouchMs.current = Date.now();
      reconcileTouches(e.touches);
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches.item(i);
        if (!t) continue;
        if (!assignControlTouch(t) && lookTouchId.current === null) {
          lookTouchId.current = t.identifier;
          lookLastPos.current = { x: t.clientX, y: t.clientY };
        }
      }
    };

    const onControlTouchMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      lastTouchMs.current = Date.now();
      processMoveFromTouchList(e.touches);
    };

    const onControlTouchEnd = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      lastTouchMs.current = Date.now();
      reconcileTouches(e.touches);
      if (e.touches.length === 0) {
        joyTouchId.current = null;
        lookTouchId.current = null;
        mineTouchId.current = null;
        jumpTouchId.current = null;
        placeTouchId.current = null;
        crouchTouchId.current = null;
        setKnobDom(0, 0);
        setBtnActive(mineBtnRef.current, false);
        setBtnActive(jumpBtnRef.current, false);
        setBtnActive(placeBtnRef.current, false);
        onMoveRef.current(0, 0, false);
        onMineChangeRef.current(false);
        onJumpChangeRef.current(false);
        if (isFlyingRef.current) {
          crouchActiveRef.current = false;
          setBtnActive(crouchBtnRef.current, false);
          onCrouchChangeRef.current(false);
        }
      }
    };

    const onWindowTouchStart = (e: TouchEvent) => {
      lastTouchMs.current = Date.now();
      reconcileTouches(e.touches);
    };

    // Non-passive window capture touchmove prevents Android WebView from hijacking multi-finger drags
    const onWindowTouchMove = (e: TouchEvent) => {
      lastTouchMs.current = Date.now();
      if (hasActiveControlTouch()) {
        if (e.cancelable) e.preventDefault();
        processMoveFromTouchList(e.touches);
      }
    };

    const onWindowTouchEnd = (e: TouchEvent) => {
      lastTouchMs.current = Date.now();
      reconcileTouches(e.touches);
      if (e.touches.length === 0) {
        joyTouchId.current = null;
        lookTouchId.current = null;
        mineTouchId.current = null;
        jumpTouchId.current = null;
        placeTouchId.current = null;
        crouchTouchId.current = null;
        setKnobDom(0, 0);
        setBtnActive(mineBtnRef.current, false);
        setBtnActive(jumpBtnRef.current, false);
        setBtnActive(placeBtnRef.current, false);
        onMoveRef.current(0, 0, false);
        onMineChangeRef.current(false);
        onJumpChangeRef.current(false);
        if (isFlyingRef.current) {
          crouchActiveRef.current = false;
          setBtnActive(crouchBtnRef.current, false);
          onCrouchChangeRef.current(false);
        }
      }
    };

    // Mouse fallback handlers for desktop testing of virtual controls
    const onWindowMouseMove = (e: MouseEvent) => {
      if (mouseMode.current === 'joy') {
        updateJoystickFromPoint(e.clientX, e.clientY);
      } else if (mouseMode.current === 'look') {
        const vDx = e.clientX - lookLastPos.current.x;
        const vDy = e.clientY - lookLastPos.current.y;
        lookLastPos.current = { x: e.clientX, y: e.clientY };
        const dx = rotatedRef.current ? vDy : vDx;
        const dy = rotatedRef.current ? -vDx : vDy;
        onLookDeltaRef.current(dx, dy);
      }
    };

    const onWindowMouseUp = () => {
      if (mouseMode.current === 'none') return;
      if (mouseMode.current === 'joy') {
        setKnobDom(0, 0);
        onMoveRef.current(0, 0, false);
      } else if (mouseMode.current === 'mine') {
        setBtnActive(mineBtnRef.current, false);
        onMineChangeRef.current(false);
      } else if (mouseMode.current === 'jump') {
        setBtnActive(jumpBtnRef.current, false);
        onJumpChangeRef.current(false);
      } else if (mouseMode.current === 'crouch') {
        crouchActiveRef.current = false;
        setBtnActive(crouchBtnRef.current, false);
        onCrouchChangeRef.current(false);
      }
      mouseMode.current = 'none';
      setBtnActive(placeBtnRef.current, false);
    };

    const onVisibility = () => {
      if (document.hidden) resetAllControls();
    };

    const lookEl = lookLayerRef.current;
    const joyEl = joyRef.current;
    const clusterEl = actionClusterRef.current;

    lookEl?.addEventListener('touchstart', onLookTouchStart, { passive: false });
    lookEl?.addEventListener('touchmove', onControlTouchMove, { passive: false });
    lookEl?.addEventListener('touchend', onControlTouchEnd, { passive: false });
    lookEl?.addEventListener('touchcancel', onControlTouchEnd, { passive: false });

    joyEl?.addEventListener('touchstart', onControlTouchStart, { passive: false });
    joyEl?.addEventListener('touchmove', onControlTouchMove, { passive: false });
    joyEl?.addEventListener('touchend', onControlTouchEnd, { passive: false });
    joyEl?.addEventListener('touchcancel', onControlTouchEnd, { passive: false });

    clusterEl?.addEventListener('touchstart', onControlTouchStart, { passive: false });
    clusterEl?.addEventListener('touchmove', onControlTouchMove, { passive: false });
    clusterEl?.addEventListener('touchend', onControlTouchEnd, { passive: false });
    clusterEl?.addEventListener('touchcancel', onControlTouchEnd, { passive: false });

    window.addEventListener('touchstart', onWindowTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onWindowTouchMove, { passive: false, capture: true });
    window.addEventListener('touchend', onWindowTouchEnd, { passive: true, capture: true });
    window.addEventListener('touchcancel', onWindowTouchEnd, { passive: true, capture: true });
    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);
    window.addEventListener('orientationchange', resetAllControls);
    window.addEventListener('blur', resetAllControls);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      lookEl?.removeEventListener('touchstart', onLookTouchStart);
      lookEl?.removeEventListener('touchmove', onControlTouchMove);
      lookEl?.removeEventListener('touchend', onControlTouchEnd);
      lookEl?.removeEventListener('touchcancel', onControlTouchEnd);

      joyEl?.removeEventListener('touchstart', onControlTouchStart);
      joyEl?.removeEventListener('touchmove', onControlTouchMove);
      joyEl?.removeEventListener('touchend', onControlTouchEnd);
      joyEl?.removeEventListener('touchcancel', onControlTouchEnd);

      clusterEl?.removeEventListener('touchstart', onControlTouchStart);
      clusterEl?.removeEventListener('touchmove', onControlTouchMove);
      clusterEl?.removeEventListener('touchend', onControlTouchEnd);
      clusterEl?.removeEventListener('touchcancel', onControlTouchEnd);

      window.removeEventListener('touchstart', onWindowTouchStart, { capture: true });
      window.removeEventListener('touchmove', onWindowTouchMove, { capture: true });
      window.removeEventListener('touchend', onWindowTouchEnd, { capture: true });
      window.removeEventListener('touchcancel', onWindowTouchEnd, { capture: true });
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
      window.removeEventListener('orientationchange', resetAllControls);
      window.removeEventListener('blur', resetAllControls);
      document.removeEventListener('visibilitychange', onVisibility);
      resetAllControls();
    };
  }, [resetAllControls, setBtnActive, setKnobDom, updateJoystickFromPoint]);

  useEffect(() => {
    // Clear sticky crouch toggle whenever entering or exiting flight mode
    crouchTouchId.current = null;
    crouchActiveRef.current = false;
    setBtnActive(crouchBtnRef.current, false);
    onCrouchChangeRef.current(false);
  }, [isFlying, setBtnActive]);

  const isRealMouseEvent = () => Date.now() - lastTouchMs.current > 1000;

  return (
    <>
      <div
        ref={lookLayerRef}
        className={`absolute inset-0 z-[6] touch-none select-none ${
          disableLookLayer ? 'pointer-events-none' : ''
        }`}
        onMouseDown={(e) => {
          if (disableLookRef.current) return;
          if (!isRealMouseEvent() || e.button !== 0) return;
          mouseMode.current = 'look';
          lookLastPos.current = { x: e.clientX, y: e.clientY };
        }}
      />

      {/* Virtual Joystick */}
      <div
        ref={joyRef}
        onMouseDown={(e) => {
          e.stopPropagation();
          if (!isRealMouseEvent() || e.button !== 0) return;
          mouseMode.current = 'joy';
          updateJoystickFromPoint(e.clientX, e.clientY);
        }}
        style={
          customControlLayout?.joy
            ? {
                left: `${customControlLayout.joy.x}%`,
                top: `${customControlLayout.joy.y}%`,
                opacity: controlOpacity,
                transform: `translate(-50%, -50%) scale(${controlScale})`,
              }
            : {
                ...(swapControls
                  ? { right: 'max(14px, var(--sa-right))' }
                  : { left: 'max(14px, var(--sa-left))' }),
                bottom: 'max(12px, var(--sa-bottom))',
                opacity: controlOpacity,
                transform: `scale(${controlScale})`,
                transformOrigin: swapControls ? 'bottom right' : 'bottom left',
              }
        }
        className="absolute z-20 w-22 h-22 @3xl:w-26 @3xl:h-26 rounded-full bg-[#121418]/55 border-2 border-[#3C4352] flex items-center justify-center touch-none select-none"
      >
        <div
          ref={knobRef}
          className="w-9 h-9 @3xl:w-11 @3xl:h-11 rounded-full bg-[#F4F1EA]/85 border-2 border-[#121418] shadow-lg pointer-events-none will-change-transform"
          style={{
            transform: 'translate3d(0px, 0px, 0)',
          }}
        />
      </div>

      {/* Action Cluster */}
      <div
        ref={actionClusterRef}
        data-no-ui-sound="true"
        style={
          customControlLayout
            ? {
                inset: 0,
                opacity: controlOpacity,
                pointerEvents: 'none',
              }
            : {
                ...(swapControls
                  ? { left: 'max(14px, var(--sa-left))' }
                  : { right: 'max(14px, var(--sa-right))' }),
                bottom: 'max(12px, var(--sa-bottom))',
                opacity: controlOpacity,
                transform: `scale(${controlScale})`,
                transformOrigin: swapControls ? 'bottom left' : 'bottom right',
              }
        }
        className={`absolute z-20 flex flex-col gap-1.5 touch-none select-none ${
          swapControls ? 'items-start' : 'items-end'
        }`}
      >
        <div className={customControlLayout ? 'contents' : 'flex items-center gap-1.5'}>
          {showSprintButton && !autoSprint && (
            <button
              ref={sprintBtnRef}
              type="button"
              tabIndex={-1}
              style={
                customControlLayout?.sprint
                  ? {
                      position: 'absolute',
                      left: `${customControlLayout.sprint.x}%`,
                      top: `${customControlLayout.sprint.y}%`,
                      transform: `translate(-50%, -50%) scale(${controlScale})`,
                      pointerEvents: 'auto',
                    }
                  : undefined
              }
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isRealMouseEvent() || e.button !== 0) return;
                const nextSprint = !sprintToggleRef.current;
                sprintToggleRef.current = nextSprint;
                setBtnActive(sprintBtnRef.current, nextSprint);
                onMove(
                  lastMoveRef.current.x,
                  lastMoveRef.current.y,
                  lastMoveRef.current.stickSprint || nextSprint
                );
              }}
              className="w-11 h-11 @3xl:w-13 @3xl:h-13 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none select-none bg-[#121418]/78 border-[#4B5565] text-[#F4F1EA] data-[active=true]:bg-[#705613] data-[active=true]:border-[#FFE536] data-[active=true]:text-[#FFE536]"
              aria-label="Sprint Toggle"
            >
              <Zap className="w-4 h-4 pointer-events-none" />
              <span className="text-[7px] font-mono leading-none mt-0.5 pointer-events-none">
                SPRINT
              </span>
            </button>
          )}
          <button
            ref={crouchBtnRef}
            type="button"
            tabIndex={-1}
            style={
              customControlLayout?.crouch
                ? {
                    position: 'absolute',
                    left: `${customControlLayout.crouch.x}%`,
                    top: `${customControlLayout.crouch.y}%`,
                    transform: `translate(-50%, -50%) scale(${controlScale})`,
                    pointerEvents: 'auto',
                  }
                : undefined
            }
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!isRealMouseEvent() || e.button !== 0) return;
              if (isFlyingRef.current) {
                mouseMode.current = 'crouch';
                crouchActiveRef.current = true;
                setBtnActive(crouchBtnRef.current, true);
                onCrouchChange(true);
              } else {
                const nextCrouch = !crouchActiveRef.current;
                crouchActiveRef.current = nextCrouch;
                setBtnActive(crouchBtnRef.current, nextCrouch);
                onCrouchChange(nextCrouch);
              }
            }}
            className={`w-11 h-11 @3xl:w-13 @3xl:h-13 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none select-none text-[#F4F1EA] data-[active=true]:bg-[#2D678F] data-[active=true]:border-[#74D4FF] ${
              isFlying
                ? 'bg-[#132638]/82 border-[#5BAFE0]'
                : 'bg-[#121418]/78 border-[#4B5565]'
            }`}
            aria-label={isFlying ? 'Fly Down' : 'Crouch Toggle'}
          >
            <ArrowDown className="w-4 h-4 pointer-events-none" />
            <span className="text-[7px] font-mono leading-none mt-0.5 pointer-events-none">
              {isFlying ? 'DOWN' : 'CROUCH'}
            </span>
          </button>

          <button
            ref={placeBtnRef}
            type="button"
            tabIndex={-1}
            style={
              customControlLayout?.place
                ? {
                    position: 'absolute',
                    left: `${customControlLayout.place.x}%`,
                    top: `${customControlLayout.place.y}%`,
                    transform: `translate(-50%, -50%) scale(${controlScale})`,
                    pointerEvents: 'auto',
                  }
                : undefined
            }
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!isRealMouseEvent() || e.button !== 0) return;
              setBtnActive(placeBtnRef.current, true);
              onPlace();
            }}
            className="w-11 h-11 @3xl:w-13 @3xl:h-13 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none select-none bg-[#121418]/78 border-[#4B5565] text-[#F4F1EA] data-[active=true]:bg-[#2E3846] data-[active=true]:border-[#7CD168]"
            aria-label="Place Block"
          >
            <Box className="w-4 h-4 text-[#7CD168] pointer-events-none" />
            <span className="text-[8px] font-mono leading-none mt-0.5 pointer-events-none">
              PLACE
            </span>
          </button>
        </div>

        <div className={customControlLayout ? 'contents' : 'flex items-center gap-1.5'}>
          <button
            ref={mineBtnRef}
            type="button"
            tabIndex={-1}
            style={
              customControlLayout?.mine
                ? {
                    position: 'absolute',
                    left: `${customControlLayout.mine.x}%`,
                    top: `${customControlLayout.mine.y}%`,
                    transform: `translate(-50%, -50%) scale(${controlScale})`,
                    pointerEvents: 'auto',
                  }
                : undefined
            }
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!isRealMouseEvent() || e.button !== 0) return;
              mouseMode.current = 'mine';
              setBtnActive(mineBtnRef.current, true);
              onMineChange(true);
            }}
            className="w-12 h-12 @3xl:w-14 @3xl:h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none select-none bg-[#121418]/78 border-[#4B5565] text-[#F4F1EA] data-[active=true]:bg-[#F2B138] data-[active=true]:border-[#FFF3D1] data-[active=true]:text-[#121418]"
            aria-label="Mine Block"
          >
            <Pickaxe className="w-4 h-4 @3xl:w-5 @3xl:h-5 pointer-events-none" />
            <span className="text-[8px] font-mono leading-none mt-0.5 pointer-events-none">
              MINE
            </span>
          </button>

          <button
            ref={jumpBtnRef}
            type="button"
            tabIndex={-1}
            style={
              customControlLayout?.jump
                ? {
                    position: 'absolute',
                    left: `${customControlLayout.jump.x}%`,
                    top: `${customControlLayout.jump.y}%`,
                    transform: `translate(-50%, -50%) scale(${controlScale})`,
                    pointerEvents: 'auto',
                  }
                : undefined
            }
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!isRealMouseEvent() || e.button !== 0) return;
              mouseMode.current = 'jump';
              setBtnActive(jumpBtnRef.current, true);
              onJumpChange(true);
            }}
            className={`w-12 h-12 @3xl:w-14 @3xl:h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-lg touch-none select-none text-[#F4F1EA] data-[active=true]:text-white ${
              isFlying
                ? 'bg-[#132638]/82 border-[#74D4FF] data-[active=true]:bg-[#2D7EB8] data-[active=true]:border-[#C9EEFF]'
                : 'bg-[#121418]/78 border-[#4B5565] data-[active=true]:bg-[#5B9A47] data-[active=true]:border-[#B6E8A5]'
            }`}
            aria-label={isFlying ? 'Fly Up' : 'Jump'}
          >
            <ArrowUp className="w-4 h-4 @3xl:w-5 @3xl:h-5 pointer-events-none" />
            <span className="text-[8px] font-mono leading-none mt-0.5 pointer-events-none">
              {isFlying ? 'UP' : inWater ? 'SWIM' : 'JUMP'}
            </span>
          </button>
        </div>
      </div>
    </>
  );
};
