import * as THREE from 'three';

export class HitTestManager {
  private hitTestSource: XRHitTestSource | null = null;
  private hitTestRequested = false;
  private hitTestUnavailable = false;
  public readonly reticle: THREE.Group;
  private outerRing: THREE.Mesh;
  private innerRing: THREE.Mesh;
  private lastHitPosition = new THREE.Vector3(0, -0.8, -2.5);
  private hasSurfaceHit = false;

  constructor() {
    this.reticle = new THREE.Group();
    this.reticle.matrixAutoUpdate = false;
    this.reticle.visible = false;

    const outerGeo = new THREE.RingGeometry(0.24, 0.28, 32);
    outerGeo.rotateX(-Math.PI / 2);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    this.outerRing = new THREE.Mesh(outerGeo, outerMat);

    const innerGeo = new THREE.RingGeometry(0.08, 0.12, 24);
    innerGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    this.innerRing = new THREE.Mesh(innerGeo, innerMat);

    const crossGeo = new THREE.PlaneGeometry(0.36, 0.015);
    crossGeo.rotateX(-Math.PI / 2);
    const crossMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const crossA = new THREE.Mesh(crossGeo, crossMat);
    const crossB = new THREE.Mesh(crossGeo, crossMat);
    crossB.rotation.y = Math.PI / 2;

    this.reticle.add(this.outerRing, this.innerRing, crossA, crossB);
  }

  async ensureInitialized(session: XRSession): Promise<void> {
    if (this.hitTestRequested || this.hitTestUnavailable) return;
    this.hitTestRequested = true;

    try {
      const viewerSpace = await session.requestReferenceSpace('viewer');
      if (typeof session.requestHitTestSource === 'function') {
        const source = await session.requestHitTestSource({ space: viewerSpace });
        this.hitTestSource = source ?? null;
      } else {
        this.hitTestUnavailable = true;
      }
    } catch {
      this.hitTestUnavailable = true;
      this.hitTestSource = null;
    }
  }

  update(
    frame: XRFrame | null,
    referenceSpace: XRReferenceSpace | null,
    elapsed: number,
  ): { surfaceDetected: boolean; hitPosition: THREE.Vector3 } {
    this.outerRing.rotation.z = elapsed * 0.9;
    this.innerRing.rotation.z = -elapsed * 1.4;

    if (frame && referenceSpace && this.hitTestSource) {
      const results = frame.getHitTestResults(this.hitTestSource);
      if (results.length > 0) {
        const pose = results[0].getPose(referenceSpace);
        if (pose) {
          this.reticle.visible = true;
          this.reticle.matrix.fromArray(pose.transform.matrix);
          this.lastHitPosition.set(
            pose.transform.position.x,
            pose.transform.position.y,
            pose.transform.position.z,
          );
          this.hasSurfaceHit = true;
          return { surfaceDetected: true, hitPosition: this.lastHitPosition.clone() };
        }
      }
    }

    this.reticle.visible = false;
    this.hasSurfaceHit = false;
    return { surfaceDetected: false, hitPosition: this.lastHitPosition.clone() };
  }

  isHitTestAvailable(): boolean {
    return !this.hitTestUnavailable && this.hitTestSource !== null;
  }

  hasValidHit(): boolean {
    return this.hasSurfaceHit;
  }

  getLastHitPosition(): THREE.Vector3 {
    return this.lastHitPosition.clone();
  }

  hideReticle(): void {
    this.reticle.visible = false;
  }

  dispose(): void {
    if (this.hitTestSource) {
      try {
        this.hitTestSource.cancel();
      } catch {
        // Ignore
      }
      this.hitTestSource = null;
    }
    this.hitTestRequested = false;
    this.hitTestUnavailable = false;
    this.reticle.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
  }
}
