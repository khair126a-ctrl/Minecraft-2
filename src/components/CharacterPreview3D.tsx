import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CHARACTER_SCALE, SteveCharacterRig } from '../game/steve';
import { loadActiveSkinModel, M2sSkinModelBundle } from '../game/skinModelTypes';

import { NullableSlot } from '../game/types';

interface CharacterPreview3DProps {
  className?: string;
  showArmor?: boolean;
  equippedArmor?: ReadonlyArray<NullableSlot>;
  interactive?: boolean;
  autoRotate?: boolean;
  modelOverride?: M2sSkinModelBundle | null;
  cameraDistance?: number;
  background?: 'transparent' | 'black';
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  className = '',
  showArmor = false,
  equippedArmor,
  interactive = true,
  autoRotate = true,
  modelOverride,
  cameraDistance = 5.4,
  background = 'transparent',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<SteveCharacterRig | null>(null);
  const yawRef = useRef(0.38);
  const pitchRef = useRef(0.06);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const applyModel = (rig: SteveCharacterRig, m: M2sSkinModelBundle | null) => {
    if (!m) {
      rig.setSkin('steve', '', true);
      rig.setSecondLayerVisible(true);
      rig.setCustomModelParts([]);
      return;
    }
    if (m.skinPngDataUrl) {
      rig.setSkin('custom', m.skinPngDataUrl, true);
    } else {
      rig.setSkin(m.skinPreset || 'steve', '', true);
    }
    rig.setSecondLayerVisible(m.secondLayerVisible !== false);
    rig.setCustomModelParts(Array.isArray(m.parts) ? m.parts : []);
  };

  useEffect(() => {
    if (rigRef.current && modelOverride !== undefined) {
      applyModel(rigRef.current, modelOverride);
    }
  }, [modelOverride]);

  useEffect(() => {
    if (!rigRef.current) return;
    if (equippedArmor) {
      rigRef.current.setEquippedArmor(equippedArmor);
    } else {
      rigRef.current.setArmorVisible(showArmor);
    }
  }, [showArmor, equippedArmor]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    if (background === 'black') {
      scene.background = new THREE.Color('#000000');
    }

    const w = Math.max(80, host.clientWidth || 160);
    const h = Math.max(80, host.clientHeight || 220);
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 40);
    camera.position.set(0, 1.32, cameraDistance);
    camera.lookAt(0, 1.24, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: background === 'transparent',
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const amb = new THREE.AmbientLight('#ffffff', 0.92);
    const key = new THREE.DirectionalLight('#fff5dc', 1.35);
    key.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight('#9ad0ff', 0.55);
    rim.position.set(-4, 2, -3);
    scene.add(amb, key, rim);

    const rig = new SteveCharacterRig(false);
    rig.root.visible = true;
    rig.root.scale.setScalar(CHARACTER_SCALE * 0.92);
    if (equippedArmor) {
      rig.setEquippedArmor(equippedArmor);
    } else {
      rig.setArmorVisible(showArmor);
    }
    applyModel(rig, modelOverride !== undefined ? modelOverride : loadActiveSkinModel());
    scene.add(rig.root);
    rigRef.current = rig;

    const onModelUpdated = (ev: Event) => {
      if (modelOverride !== undefined) return;
      const custom = (ev as CustomEvent<M2sSkinModelBundle | null>).detail ?? loadActiveSkinModel();
      applyModel(rig, custom);
    };
    window.addEventListener('minecraft2-skin-model-updated', onModelUpdated);

    const resizeObserver = new ResizeObserver(() => {
      const nw = Math.max(64, host.clientWidth || 160);
      const nh = Math.max(64, host.clientHeight || 220);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    });
    resizeObserver.observe(host);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (autoRotate && !dragRef.current.active) {
        yawRef.current += dt * 0.5;
      }

      // Steve faces -Z in local coords; rotate +PI to face the camera nicely
      rig.update(dt, {
        x: 0,
        y: 0,
        z: 0,
        yaw: Math.PI + yawRef.current,
        pitch: pitchRef.current,
        horizSpeed: 0,
        onGround: true,
        inWater: false,
        sprinting: false,
        crouching: false,
        swingTimer: 0,
        elapsedSec: elapsed,
      });

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      window.removeEventListener('minecraft2-skin-model-updated', onModelUpdated);
      rig.dispose();
      rigRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [background, cameraDistance]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!interactive || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    yawRef.current += dx * 0.015;
    pitchRef.current = Math.max(-0.55, Math.min(0.55, pitchRef.current + dy * 0.01));
  };
  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      ref={hostRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`select-none touch-none ${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
    />
  );
};
