import * as THREE from 'three';

const _centerNDC = new THREE.Vector2(0, 0);
const _emitterPos = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _midPos = new THREE.Vector3();
const _beamDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();

export class CaptureSystem {
  private raycaster = new THREE.Raycaster();
  public readonly beamGroup: THREE.Group;
  private beamCylinder: THREE.Mesh;
  private beamCore: THREE.Mesh;
  private captureRings: THREE.Mesh[] = [];

  constructor() {
    this.beamGroup = new THREE.Group();
    this.beamGroup.visible = false;

    const outerGeo = new THREE.CylinderGeometry(0.055, 0.14, 1, 12, 1, true);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.beamCylinder = new THREE.Mesh(outerGeo, outerMat);

    const coreGeo = new THREE.CylinderGeometry(0.02, 0.04, 1, 10);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    this.beamCore = new THREE.Mesh(coreGeo, coreMat);

    this.beamGroup.add(this.beamCylinder, this.beamCore);

    for (let i = 0; i < 3; i++) {
      const ringGeo = new THREE.TorusGeometry(0.24, 0.018, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x22c55e : 0x22d3ee,
        transparent: true,
        opacity: 0.85,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      this.captureRings.push(ring);
      this.beamGroup.add(ring);
    }
  }

  checkCrosshairHit(camera: THREE.Camera, hitbox: THREE.Object3D | null): boolean {
    if (!hitbox) return false;
    this.raycaster.setFromCamera(_centerNDC, camera);
    const hits = this.raycaster.intersectObject(hitbox, false);
    return hits.length > 0;
  }

  updateBeamVisual(
    active: boolean,
    camera: THREE.Camera,
    alienWorldPos: THREE.Vector3,
    alienHeightOffset: number,
    elapsed: number,
    progress: number,
  ): void {
    this.beamGroup.visible = active;
    if (!active) return;

    camera.updateMatrixWorld();
    _camForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);

    // Emit beam from lower-center handheld device position
    _emitterPos
      .copy(camera.position)
      .addScaledVector(_camForward, 0.42)
      .addScaledVector(_camUp, -0.34);

    _targetPos.copy(alienWorldPos);
    _targetPos.y += alienHeightOffset * 0.65;

    const length = Math.max(0.2, _emitterPos.distanceTo(_targetPos));
    _midPos.addVectors(_emitterPos, _targetPos).multiplyScalar(0.5);
    _beamDir.subVectors(_targetPos, _emitterPos).normalize();

    this.beamCylinder.position.copy(_midPos);
    this.beamCylinder.scale.set(1 + progress * 0.6, length, 1 + progress * 0.6);
    this.beamCylinder.quaternion.setFromUnitVectors(_upVec, _beamDir);

    this.beamCore.position.copy(_midPos);
    this.beamCore.scale.set(1, length, 1);
    this.beamCore.quaternion.setFromUnitVectors(_upVec, _beamDir);

    // Animate vortex capture rings tightening around alien
    this.captureRings.forEach((ring, idx) => {
      const cycle = ((elapsed * 1.8 + idx * 0.33) % 1);
      ring.position.copy(alienWorldPos);
      ring.position.y += 0.15 + cycle * (alienHeightOffset * 1.4);
      const scale = 1.6 - cycle * 0.75 - progress * 0.35;
      ring.scale.setScalar(Math.max(0.35, scale));
      ring.rotation.z = elapsed * (idx % 2 === 0 ? 4 : -4);
    });
  }

  dispose(): void {
    this.beamGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
  }
}
