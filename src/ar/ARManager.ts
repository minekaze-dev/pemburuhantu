import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ARMode, GraphicsQuality } from '../types/game';
import { CameraFallback } from './CameraFallback';
import { DemoEnvironment } from './DemoEnvironment';
import { HitTestManager } from './HitTestManager';
import { XRSessionManager } from './XRSessionManager';

export interface ARCapabilities {
  isHttps: boolean;
  webXRSupported: boolean;
  cameraSupported: boolean;
  cameraPermission: 'granted' | 'denied' | 'prompt' | 'unknown';
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ARManager {
  public readonly isSoftwareGl: boolean;
  public readonly xrManager = new XRSessionManager();
  public readonly hitTestManager = new HitTestManager();
  public readonly cameraFallback = new CameraFallback();
  public demoEnv: DemoEnvironment | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  constructor() {
    this.isSoftwareGl = detectSoftwareWebGL();
  }

  static async probeCapabilities(): Promise<ARCapabilities> {
    const [xr, cam] = await Promise.all([
      XRSessionManager.checkSupport(),
      CameraFallback.checkPermission(),
    ]);
    return {
      isHttps: xr.isHttps,
      webXRSupported: xr.immersiveArSupported,
      cameraSupported: cam.supported,
      cameraPermission: cam.permissionState,
    };
  }

  createRenderer(
    container: HTMLElement,
    quality: GraphicsQuality,
    alpha: boolean,
  ): THREE.WebGLRenderer {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl && quality !== 'low',
        alpha,
        powerPreference: 'high-performance',
      });
    } catch {
      throw new Error(
        'WebGL gagal diinisialisasi pada browser ini. Aktifkan akselerasi grafis atau gunakan browser Android Chrome terbaru.',
      );
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const maxDpr = quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2;
    renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.setClearColor(0x000000, alpha ? 0 : 1);
    renderer.shadowMap.enabled = false; // Lightweight for mobile AR FPS

    container.appendChild(renderer.domElement);
    return renderer;
  }

  setupEnvironmentAndLights(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    mode: ARMode,
  ): void {
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    keyLight.position.set(3, 6, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.65);
    rimLight.position.set(-4, 3, -5);
    scene.add(rimLight);

    if (mode === 'demo') {
      scene.background = new THREE.Color(0x060a10);
      scene.fog = new THREE.FogExp2(0x060a10, 0.042);
      this.demoEnv = new DemoEnvironment(renderer);
      scene.add(this.demoEnv.group);
    } else {
      scene.background = null;
      scene.fog = null;
    }
  }

  async initializeMode(
    mode: ARMode,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    videoEl: HTMLVideoElement | null,
    overlayRoot: HTMLElement | null,
    onXREnded: () => void,
  ): Promise<void> {
    if (mode === 'webxr') {
      scene.add(this.hitTestManager.reticle);
      await this.xrManager.startSession(renderer, overlayRoot, onXREnded);
    } else if (mode === 'camera-fallback') {
      if (!videoEl) throw new Error('Elemen video kamera tidak tersedia.');
      await this.cameraFallback.startCamera(videoEl);
      this.cameraFallback.attachInput(renderer.domElement);
    } else {
      this.cameraFallback.attachInput(renderer.domElement);
    }
  }

  dispose(): void {
    void this.xrManager.endSession();
    this.hitTestManager.dispose();
    this.cameraFallback.dispose();
    this.demoEnv?.dispose();
    this.demoEnv = null;
    this.envRenderTarget?.dispose();
    this.envRenderTarget = null;
  }
}
