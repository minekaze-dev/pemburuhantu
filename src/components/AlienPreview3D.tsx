import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { detectSoftwareWebGL } from '../ar/ARManager';
import { AlienFactory } from '../game/AlienFactory';
import type { AlienType } from '../types/game';

interface AlienPreview3DProps {
  alienType: AlienType;
  silhouette?: boolean;
  className?: string;
  interactive?: boolean;
}

export function AlienPreview3D({
  alienType,
  silhouette = false,
  className = '',
  interactive = true,
}: AlienPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 240;
    const height = container.clientHeight || 220;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTex.texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.9);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.4);
    key.position.set(2.5, 4, 3);
    const rim = new THREE.DirectionalLight(0x06b6d4, 0.8);
    rim.position.set(-3, 2, -2);
    scene.add(hemi, key, rim);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 20);
    const camY = alienType === 'OVERLORD' || alienType === 'BRUTE' ? 1.1 : 0.72;
    const camZ = alienType === 'OVERLORD' ? 3.2 : alienType === 'BRUTE' ? 2.85 : 2.3;
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, camY * 0.78, 0);

    const rig = AlienFactory.create(alienType, { silhouette });
    scene.add(rig.root);

    let dragRot = 0;
    let isDragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      if (!interactive) return;
      isDragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      dragRot += dx * 0.012;
    };
    const onUp = () => {
      isDragging = false;
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const clock = new THREE.Clock();
    let frameId = 0;
    let timeoutId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;

      if (!isDragging) {
        dragRot += dt * 0.55;
      }
      rig.root.rotation.y = dragRot;
      AlienFactory.animate(rig, 'IDLE', elapsed, dt, 0);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timeoutId = window.setTimeout(() => {
          frameId = requestAnimationFrame(tick);
        }, 80);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 240;
      const h = container.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      AlienFactory.dispose(rig.root);
      envTex.dispose();
      if (el.parentElement === container) container.removeChild(el);
      renderer.dispose();
    };
  }, [alienType, silhouette, interactive]);

  return <div ref={mountRef} className={`w-full h-full touch-pan-y ${className}`} />;
}
