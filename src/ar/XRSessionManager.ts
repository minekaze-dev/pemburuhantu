import * as THREE from 'three';

export interface XRSupportStatus {
  isHttps: boolean;
  hasNavigatorXR: boolean;
  immersiveArSupported: boolean;
}

export class XRSessionManager {
  private session: XRSession | null = null;
  private localRefSpace: XRReferenceSpace | null = null;
  private activeAnchor: XRAnchor | null = null;
  private onSessionEndedCallback: (() => void) | null = null;

  static async checkSupport(): Promise<XRSupportStatus> {
    const isHttps = window.isSecureContext;
    const hasNavigatorXR = typeof navigator !== 'undefined' && 'xr' in navigator && !!navigator.xr;
    let immersiveArSupported = false;

    if (isHttps && hasNavigatorXR && navigator.xr) {
      try {
        immersiveArSupported = await navigator.xr.isSessionSupported('immersive-ar');
      } catch {
        immersiveArSupported = false;
      }
    }

    return {
      isHttps,
      hasNavigatorXR,
      immersiveArSupported,
    };
  }

  async startSession(
    renderer: THREE.WebGLRenderer,
    overlayRoot: HTMLElement | null,
    onEnded?: () => void,
  ): Promise<XRSession> {
    if (!navigator.xr) {
      throw new Error('WebXR API tidak tersedia pada browser ini.');
    }

    const sessionInit: XRSessionInit = {
      requiredFeatures: ['local'],
      optionalFeatures: overlayRoot
        ? ['hit-test', 'anchors', 'dom-overlay']
        : ['hit-test', 'anchors'],
    };

    if (overlayRoot) {
      (sessionInit as XRSessionInit & { domOverlay?: { root: Element } }).domOverlay = {
        root: overlayRoot,
      };
    }

    const session = await navigator.xr.requestSession('immersive-ar', sessionInit);
    this.session = session;
    this.onSessionEndedCallback = onEnded ?? null;

    session.addEventListener('end', this.handleSessionEnd);

    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);

    this.localRefSpace = await session.requestReferenceSpace('local');
    return session;
  }

  private handleSessionEnd = (): void => {
    this.cleanupAnchor();
    this.session = null;
    this.localRefSpace = null;
    if (this.onSessionEndedCallback) {
      const cb = this.onSessionEndedCallback;
      this.onSessionEndedCallback = null;
      cb();
    }
  };

  getSession(): XRSession | null {
    return this.session;
  }

  getReferenceSpace(): XRReferenceSpace | null {
    return this.localRefSpace;
  }

  async tryCreateAnchor(frame: XRFrame, position: THREE.Vector3): Promise<boolean> {
    if (!this.localRefSpace || typeof (frame as unknown as { createAnchor?: unknown }).createAnchor !== 'function') {
      return false;
    }
    try {
      this.cleanupAnchor();
      const pose = new XRRigidTransform({
        x: position.x,
        y: position.y,
        z: position.z,
        w: 1,
      });
      const anchor = await (
        frame as unknown as {
          createAnchor: (p: XRRigidTransform, s: XRReferenceSpace) => Promise<XRAnchor>;
        }
      ).createAnchor(pose, this.localRefSpace);
      this.activeAnchor = anchor;
      return true;
    } catch {
      return false;
    }
  }

  getAnchorOrigin(frame: XRFrame): THREE.Vector3 | null {
    if (!this.activeAnchor || !this.localRefSpace) return null;
    try {
      const pose = frame.getPose(this.activeAnchor.anchorSpace, this.localRefSpace);
      if (!pose) return null;
      const p = pose.transform.position;
      return new THREE.Vector3(p.x, p.y, p.z);
    } catch {
      return null;
    }
  }

  private cleanupAnchor(): void {
    if (this.activeAnchor) {
      try {
        this.activeAnchor.delete();
      } catch {
        // Ignore anchor deletion errors
      }
      this.activeAnchor = null;
    }
  }

  async endSession(): Promise<void> {
    this.cleanupAnchor();
    if (this.session) {
      const s = this.session;
      this.onSessionEndedCallback = null;
      s.removeEventListener('end', this.handleSessionEnd);
      try {
        await s.end();
      } catch {
        // Ignore already ended
      }
      this.session = null;
      this.localRefSpace = null;
    }
  }
}
