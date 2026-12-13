import * as THREE from 'three';

export interface CameraPermissionInfo {
  supported: boolean;
  isHttps: boolean;
  permissionState: 'granted' | 'denied' | 'prompt' | 'unknown';
}

export class CameraFallback {
  private stream: MediaStream | null = null;
  private videoElement: HTMLVideoElement | null = null;

  // Virtual look & chase controls for non-WebXR play
  private yaw = 0;
  private pitch = -0.06;
  private gyroEnabled = false;
  private gyroActive = false;
  private baseAlpha: number | null = null;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private moveInput = { forward: 0, strafe: 0 };
  private cameraPosition = new THREE.Vector3(0, 1.55, 0);
  private targetEl: HTMLElement | null = null;

  static async checkPermission(): Promise<CameraPermissionInfo> {
    const isHttps = window.isSecureContext;
    const supported =
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function';

    let permissionState: CameraPermissionInfo['permissionState'] = 'unknown';
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const res = await navigator.permissions.query({ name: 'camera' as PermissionName });
        if (res.state === 'granted' || res.state === 'denied' || res.state === 'prompt') {
          permissionState = res.state;
        }
      }
    } catch {
      permissionState = 'unknown';
    }

    return { supported, isHttps, permissionState };
  }

  async startCamera(videoEl: HTMLVideoElement): Promise<void> {
    if (!window.isSecureContext) {
      throw new Error('Akses kamera memerlukan koneksi HTTPS yang aman.');
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Perangkat atau browser tidak mendukung HTML5 Camera API.');
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      this.stream = stream;
      this.videoElement = videoEl;
      videoEl.srcObject = stream;
      videoEl.setAttribute('playsinline', 'true');
      videoEl.muted = true;
      await videoEl.play();
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        throw new Error('Izin kamera ditolak oleh pengguna. Izinkan akses kamera pada pengaturan browser Anda lalu coba lagi.');
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        throw new Error('Kamera belakang tidak ditemukan pada perangkat ini.');
      }
      if (name === 'NotReadableError') {
        throw new Error('Kamera sedang digunakan oleh aplikasi lain.');
      }
      throw new Error('Gagal menginisialisasi kamera perangkat.');
    }
  }

  attachInput(domElement: HTMLElement): void {
    this.targetEl = domElement;
    domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.tryEnableGyro();
  }

  async requestGyroPermission(): Promise<boolean> {
    try {
      const DevOrient = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DevOrient && typeof DevOrient.requestPermission === 'function') {
        const result = await DevOrient.requestPermission();
        if (result === 'granted') {
          this.tryEnableGyro();
          return true;
        }
        return false;
      }
      this.tryEnableGyro();
      return true;
    } catch {
      return false;
    }
  }

  private tryEnableGyro(): void {
    if (this.gyroEnabled || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return;
    }
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (typeof DevOrient?.requestPermission === 'function') {
      // Requires explicit user tap on iOS; keep drag controls active until user taps gyro button
      return;
    }
    window.addEventListener('deviceorientation', this.onDeviceOrientation);
    this.gyroEnabled = true;
  }

  private onDeviceOrientation = (e: DeviceOrientationEvent): void => {
    if (e.alpha === null || e.beta === null) return;
    if (!this.gyroActive) {
      this.gyroActive = true;
      this.baseAlpha = e.alpha;
    }
    if (this.isDragging) return;

    const deltaAlpha = THREE.MathUtils.degToRad((e.alpha - (this.baseAlpha ?? e.alpha)));
    const betaRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(e.beta - 75, -55, 55));
    this.yaw = deltaAlpha;
    this.pitch = THREE.MathUtils.clamp(betaRad * 0.65, -0.85, 0.85);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    this.yaw -= dx * 0.0045;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0038, -0.9, 0.9);
    if (this.gyroActive) {
      this.baseAlpha = null;
      this.gyroActive = false;
    }
  };

  private onPointerUp = (): void => {
    this.isDragging = false;
  };

  private keysPressed = new Set<string>();

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keysPressed.add(e.code);
    this.syncKeyboardMovement();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
    this.syncKeyboardMovement();
  };

  private syncKeyboardMovement(): void {
    const f =
      (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp') ? 1 : 0) -
      (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown') ? 1 : 0);
    const s =
      (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight') ? 1 : 0) -
      (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft') ? 1 : 0);
    this.moveInput.forward = f;
    this.moveInput.strafe = s;
  }

  setVirtualMove(forward: number, strafe: number): void {
    this.moveInput.forward = THREE.MathUtils.clamp(forward, -1, 1);
    this.moveInput.strafe = THREE.MathUtils.clamp(strafe, -1, 1);
  }

  resetPose(): void {
    this.yaw = 0;
    this.pitch = -0.06;
    this.cameraPosition.set(0, 1.55, 0);
  }

  updateCamera(camera: THREE.PerspectiveCamera, dt: number): void {
    camera.rotation.order = 'YXZ';
    camera.rotation.y = this.yaw;
    camera.rotation.x = this.pitch;
    camera.rotation.z = 0;

    if (this.moveInput.forward !== 0 || this.moveInput.strafe !== 0) {
      const speed = 2.8;
      const forwardX = -Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);

      this.cameraPosition.x += (forwardX * this.moveInput.forward + rightX * this.moveInput.strafe) * speed * dt;
      this.cameraPosition.z += (forwardZ * this.moveInput.forward + rightZ * this.moveInput.strafe) * speed * dt;

      // Clamp player within virtual 10m arena radius
      const dist = Math.hypot(this.cameraPosition.x, this.cameraPosition.z);
      if (dist > 9.5) {
        this.cameraPosition.x = (this.cameraPosition.x / dist) * 9.5;
        this.cameraPosition.z = (this.cameraPosition.z / dist) * 9.5;
      }
    }

    camera.position.copy(this.cameraPosition);
  }

  isGyroActive(): boolean {
    return this.gyroActive;
  }

  dispose(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
      this.videoElement = null;
    }
    if (this.targetEl) {
      this.targetEl.removeEventListener('pointerdown', this.onPointerDown);
      this.targetEl = null;
    }
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    if (this.gyroEnabled) {
      window.removeEventListener('deviceorientation', this.onDeviceOrientation);
      this.gyroEnabled = false;
    }
  }
}
