import * as THREE from 'three';

export class DemoEnvironment {
  public readonly group: THREE.Group;
  private gridTexture: THREE.CanvasTexture | null = null;
  private beaconRings: THREE.Mesh[] = [];

  constructor(renderer: THREE.WebGLRenderer) {
    this.group = new THREE.Group();

    // Procedural dark sci-fi radar grid floor
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 32; i < 512; i += 64) {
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
    tex.repeat.set(16, 16);
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    this.gridTexture = tex;

    const floorGeo = new THREE.CircleGeometry(28, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.75,
      metalness: 0.2,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    this.group.add(floor);

    // Containment perimeter rings
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const arenaRing = new THREE.Mesh(new THREE.RingGeometry(8.8, 8.95, 64), ringMat);
    arenaRing.rotation.x = -Math.PI / 2;
    arenaRing.position.y = 0.02;
    this.group.add(arenaRing);

    // 6 perimeter sector pylons
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x16202e,
      roughness: 0.4,
      metalness: 0.7,
    });
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const px = Math.cos(angle) * 9.2;
      const pz = Math.sin(angle) * 9.2;

      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.8, 6), pylonMat);
      pylon.position.set(px, 0.9, pz);
      this.group.add(pylon);

      const cap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 20), beaconMat);
      cap.position.set(px, 1.9, pz);
      cap.rotation.x = Math.PI / 2;
      this.group.add(cap);
      this.beaconRings.push(cap);
    }

    // Instanced starfield dome for deep sci-fi atmosphere
    const starCount = 160;
    const starGeo = new THREE.OctahedronGeometry(0.08, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 20 + Math.random() * 14;
      dummy.position.set(
        Math.cos(theta) * Math.cos(phi) * r,
        Math.sin(phi) * r + 2,
        Math.sin(theta) * Math.cos(phi) * r,
      );
      dummy.scale.setScalar(0.6 + Math.random() * 0.9);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
    stars.computeBoundingSphere();
    this.group.add(stars);
  }

  update(elapsed: number): void {
    this.beaconRings.forEach((ring, idx) => {
      ring.position.y = 1.9 + Math.sin(elapsed * 2 + idx) * 0.08;
      ring.rotation.z = elapsed * 0.8;
    });
  }

  dispose(): void {
    this.gridTexture?.dispose();
    this.gridTexture = null;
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
