import * as THREE from 'three';

export class DemoEnvironment {
  public readonly group: THREE.Group;
  private groundTexture: THREE.CanvasTexture | null = null;
  private lanternOrbs: THREE.Mesh[] = [];

  constructor(renderer: THREE.WebGLRenderer) {
    this.group = new THREE.Group();

    // Procedural nocturnal earth & subtle ritual stone ring floor
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0c0b10';
      ctx.fillRect(0, 0, 512, 512);
      // Subtle organic soil/stone texture speckles
      for (let i = 0; i < 900; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const r = 1 + Math.random() * 2.5;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(68, 64, 60, 0.25)' : 'rgba(28, 25, 23, 0.35)';
        ctx.fillRect(x, y, r, r);
      }
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 12);
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    this.groundTexture = tex;

    const floorGeo = new THREE.CircleGeometry(28, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.92,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    this.group.add(floor);

    // Subtle sacred perimeter boundary ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd97706,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const arenaRing = new THREE.Mesh(new THREE.RingGeometry(8.8, 8.92, 64), ringMat);
    arenaRing.rotation.x = -Math.PI / 2;
    arenaRing.position.y = 0.02;
    this.group.add(arenaRing);

    // 6 weathered stone boundary pillars with warm lantern flames
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x292524,
      roughness: 0.88,
      metalness: 0.08,
    });
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const px = Math.cos(angle) * 9.2;
      const pz = Math.sin(angle) * 9.2;

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.5, 0.32), stoneMat);
      pillar.position.set(px, 0.75, pz);
      this.group.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), stoneMat);
      cap.position.set(px, 1.54, pz);
      this.group.add(cap);

      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), flameMat);
      lantern.position.set(px, 1.78, pz);
      this.group.add(lantern);
      this.lanternOrbs.push(lantern);
    }

    // Floating night mist wisps overhead
    const wispCount = 90;
    const wispGeo = new THREE.SphereGeometry(0.055, 6, 6);
    const wispMat = new THREE.MeshBasicMaterial({ color: 0xa8a29e });
    const wisps = new THREE.InstancedMesh(wispGeo, wispMat, wispCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < wispCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.4;
      const r = 18 + Math.random() * 14;
      dummy.position.set(
        Math.cos(theta) * Math.cos(phi) * r,
        Math.sin(phi) * r + 1.5,
        Math.sin(theta) * Math.cos(phi) * r,
      );
      dummy.scale.setScalar(0.6 + Math.random() * 0.9);
      dummy.updateMatrix();
      wisps.setMatrixAt(i, dummy.matrix);
    }
    wisps.instanceMatrix.needsUpdate = true;
    wisps.computeBoundingSphere();
    this.group.add(wisps);
  }

  update(elapsed: number): void {
    this.lanternOrbs.forEach((orb, idx) => {
      orb.position.y = 1.78 + Math.sin(elapsed * 2.2 + idx) * 0.06;
      orb.rotation.y = elapsed * 0.9;
    });
  }

  dispose(): void {
    this.groundTexture?.dispose();
    this.groundTexture = null;
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
  }
}
