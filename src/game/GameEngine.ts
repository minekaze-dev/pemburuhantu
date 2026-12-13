import * as THREE from 'three';
import { ARManager } from '../ar/ARManager';
import { ALIEN_SPECIES, SaveManager } from '../storage/SaveManager';
import type {
  ARMode,
  Alien,
  AlienType,
  CaptureResult,
  GamePhase,
  GameState,
  Mission,
  SaveData,
  ScanResult,
} from '../types/game';
import { AlienAI, type AlienAIContext } from './AlienAI';
import { AlienFactory, type AlienRig } from './AlienFactory';
import { AlienMovement, type MovementState } from './AlienMovement';
import { AudioSystem } from './AudioSystem';
import { CaptureSystem } from './CaptureSystem';
import { MissionSystem } from './MissionSystem';
import { PlayerSystem } from './PlayerSystem';

export interface GameEngineCallbacks {
  onStateChange: (state: GameState) => void;
  onCaptureComplete: (result: CaptureResult) => void;
  onSaveUpdated: (save: SaveData) => void;
  onMissionNotify: (mission: Mission) => void;
}

const _camPos = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _toAlien = new THREE.Vector3();
const _reticlePos = new THREE.Vector3();

export class GameEngine {
  private container: HTMLElement;
  private videoEl: HTMLVideoElement | null;
  private overlayEl: HTMLElement | null;
  private callbacks: GameEngineCallbacks;

  private arManager = new ARManager();
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer | null = null;
  private captureSystem = new CaptureSystem();

  // Virtual placement ring for non-WebXR fallback/demo
  private fallbackReticle: THREE.Group;

  private saveData: SaveData;
  private arMode: ARMode = 'demo';
  private phase: GamePhase = 'PREPARING';

  private alienRig: AlienRig | null = null;
  private alienAI: AlienAIContext | null = null;
  private alienMove: MovementState | null = null;
  private activeAlienType: AlienType = 'ZIPPY';
  private activeAlienId = '';
  private alienSpawnedAt = 0;
  private alienScannedThisHunt = false;

  private captureProgress = 0;
  private isHoldingCapture = false;
  private scanCooldownRemaining = 0;
  private scanResult: ScanResult | null = null;
  private sessionElapsedSec = 0;
  private surfaceDetected = false;
  private alienPlaced = false;
  private lastFloorY = 0;
  private capturedDissolveTimer = 0;
  private pendingCaptureFinish = false;

  private clock = new THREE.Clock();
  private frameId = 0;
  private timeoutId = 0;
  private isDisposed = false;
  private lastUiSync = 0;

  constructor(
    container: HTMLElement,
    videoEl: HTMLVideoElement | null,
    overlayEl: HTMLElement | null,
    callbacks: GameEngineCallbacks,
  ) {
    this.container = container;
    this.videoEl = videoEl;
    this.overlayEl = overlayEl;
    this.callbacks = callbacks;
    this.saveData = SaveManager.load();
    AudioSystem.configure(this.saveData.settings);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(65, w / h, 0.08, 120);
    this.camera.position.set(0, 1.55, 0);

    this.fallbackReticle = this.createFallbackReticle();
    this.fallbackReticle.visible = false;
    this.scene.add(this.fallbackReticle);
    this.scene.add(this.captureSystem.beamGroup);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private createFallbackReticle(): THREE.Group {
    const g = new THREE.Group();
    const ring1 = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.35, 32),
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    ring1.rotation.x = -Math.PI / 2;

    const ring2 = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.16, 24),
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      }),
    );
    ring2.rotation.x = -Math.PI / 2;
    g.add(ring1, ring2);
    return g;
  }

  async start(mode: ARMode): Promise<void> {
    if (this.isDisposed) return;
    this.arMode = mode;
    this.saveData = SaveManager.load();
    AudioSystem.configure(this.saveData.settings);
    AudioSystem.unlock();

    try {
      const needsAlpha = mode === 'webxr' || mode === 'camera-fallback';
      this.renderer = this.arManager.createRenderer(
        this.container,
        this.saveData.settings.graphicsQuality,
        needsAlpha,
      );
      this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

      this.arManager.setupEnvironmentAndLights(this.renderer, this.scene, mode);

      await this.arManager.initializeMode(
        mode,
        this.renderer,
        this.scene,
        this.videoEl,
        this.overlayEl,
        () => {
          // XR session ended externally
          if (!this.isDisposed && this.phase !== 'CAPTURED_RESULT') {
            this.phase = 'ERROR';
            this.emitState('Sesi WebXR berakhir', 'Sesi AR ditutup oleh sistem perangkat.');
          }
        },
      );

      if (!this.arManager.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      if (mode === 'webxr') {
        this.phase = 'PLACING';
        this.surfaceDetected = false;
        this.alienPlaced = false;
        this.fallbackReticle.visible = false;
        this.clock.start();
        this.emitState();
        this.renderer.setAnimationLoop(this.onXRFrame);
      } else {
        this.lastFloorY = 0;
        this.surfaceDetected = true;
        this.fallbackReticle.visible = false;
        this.clock.start();
        const randomSpawn = this.computeRandomSpawnPosition(this.lastFloorY);
        this.spawnAlienAt(randomSpawn);
        this.alienPlaced = true;
        this.phase = 'HUNTING';
        AudioSystem.playAlienDetected();
        this.vibrate(40);
        this.emitState();
        this.loopNonXR();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memulai sistem AR.';
      this.phase = 'ERROR';
      this.emitState('Inisialisasi AR Gagal', msg);
    }
  }

  private computeRandomSpawnPosition(floorY: number): THREE.Vector3 {
    const angle = Math.random() * Math.PI * 2;
    const distance = 2.6 + Math.random() * 2.9;
    return new THREE.Vector3(
      this.camera.position.x + Math.sin(angle) * distance,
      floorY,
      this.camera.position.z + Math.cos(angle) * distance,
    );
  }

  placeAlienAtReticle(): void {
    if (this.phase !== 'PLACING' || this.isDisposed) return;
    AudioSystem.unlock();

    if (this.arMode === 'webxr') {
      if (this.arManager.hitTestManager.hasValidHit()) {
        this.lastFloorY = this.arManager.hitTestManager.getLastHitPosition().y;
      } else {
        this.lastFloorY = this.camera.position.y - 1.25;
      }
      this.arManager.hitTestManager.hideReticle();
    } else {
      this.lastFloorY = 0;
      this.fallbackReticle.visible = false;
    }

    const spawnPos = this.computeRandomSpawnPosition(this.lastFloorY);
    this.spawnAlienAt(spawnPos);
    this.alienPlaced = true;
    this.phase = 'HUNTING';
    AudioSystem.playAlienDetected();
    this.vibrate(40);
    this.emitState();
  }

  private spawnAlienAt(position: THREE.Vector3): void {
    this.clearActiveAlien();

    const { type, consumedBeacon } = PlayerSystem.pickRandomAlienForSpawn(this.saveData);
    if (consumedBeacon) {
      this.saveData.overlordBeacons = Math.max(0, this.saveData.overlordBeacons - 1);
      this.saveData.player.equippedBeacon = false;
      SaveManager.save(this.saveData);
      this.callbacks.onSaveUpdated({ ...this.saveData });
    }

    this.activeAlienType = type;
    this.activeAlienId = `alien_${Date.now()}`;
    this.alienRig = AlienFactory.create(type, { alienId: this.activeAlienId });
    this.alienRig.root.position.copy(position);
    this.scene.add(this.alienRig.root);

    const arenaOrigin = new THREE.Vector3(this.camera.position.x, position.y, this.camera.position.z);
    this.alienAI = AlienAI.createContext();
    this.alienMove = AlienMovement.create(
      position,
      arenaOrigin,
      this.arMode === 'webxr' ? 5.8 : 7.8,
    );
    this.alienRig.root.rotation.y = this.alienMove.rotationY;
    this.alienSpawnedAt = performance.now();
    this.alienScannedThisHunt = false;
    this.captureProgress = 0;
    this.pendingCaptureFinish = false;
    this.capturedDissolveTimer = 0;
    this.scanResult = null;
  }

  spawnNextAlien(): void {
    if (this.isDisposed) return;
    this.captureProgress = 0;
    this.isHoldingCapture = false;
    this.pendingCaptureFinish = false;
    this.capturedDissolveTimer = 0;
    this.scanResult = null;

    if (this.arMode !== 'webxr' || this.arManager.hitTestManager.hasValidHit()) {
      const floorY =
        this.arMode === 'webxr'
          ? this.arManager.hitTestManager.getLastHitPosition().y
          : this.lastFloorY;
      this.lastFloorY = floorY;
      const randomSpawn = this.computeRandomSpawnPosition(floorY);
      this.spawnAlienAt(randomSpawn);
      this.alienPlaced = true;
      this.phase = 'HUNTING';
      this.fallbackReticle.visible = false;
      AudioSystem.playAlienDetected();
      this.vibrate(35);
    } else {
      this.alienPlaced = false;
      this.phase = 'PLACING';
      this.fallbackReticle.visible = false;
    }
    this.emitState();
  }

  triggerScan(): void {
    if (this.phase !== 'HUNTING' || this.scanCooldownRemaining > 0) return;
    AudioSystem.unlock();
    AudioSystem.playScanner();
    this.vibrate(25);

    this.scanCooldownRemaining = PlayerSystem.getScannerCooldown(this.saveData.player);
    this.saveData.player.totalScans += 1;

    this.applyMissionEvent({ type: 'use_scanner' });
    if (this.alienRig && !this.alienScannedThisHunt) {
      this.alienScannedThisHunt = true;
      this.applyMissionEvent({ type: 'find_alien' });
    }
    SaveManager.save(this.saveData);
    this.callbacks.onSaveUpdated({ ...this.saveData });

    if (this.alienMove) {
      const species = ALIEN_SPECIES[this.activeAlienType];
      const { distance, bearing } = this.computeTargetMetrics();
      this.scanResult = {
        alienName: species.name,
        alienType: species.type,
        rarity: species.rarity,
        difficultyLabel: species.difficultyLabel,
        distance,
        directionLabel: this.bearingToDirectionLabel(bearing),
        timestamp: Date.now(),
      };
    }

    this.emitState();
  }

  setCaptureHold(holding: boolean): void {
    if (this.phase !== 'HUNTING') {
      this.isHoldingCapture = false;
      AudioSystem.stopCaptureBeam();
      return;
    }
    if (holding) AudioSystem.unlock();
    this.isHoldingCapture = holding;
    if (!holding) {
      AudioSystem.stopCaptureBeam();
    }
  }

  setVirtualMove(forward: number, strafe: number): void {
    this.arManager.cameraFallback.setVirtualMove(forward, strafe);
  }

  async requestGyroPermission(): Promise<boolean> {
    return this.arManager.cameraFallback.requestGyroPermission();
  }

  pause(): void {
    if (this.phase === 'HUNTING' || this.phase === 'PLACING') {
      this.phase = 'PAUSED';
      this.isHoldingCapture = false;
      AudioSystem.stopCaptureBeam();
      this.captureSystem.updateBeamVisual(false, this.camera, _reticlePos, 0.5, 0, 0);
      this.emitState();
    }
  }

  resume(): void {
    if (this.phase === 'PAUSED') {
      this.clock.getDelta();
      this.phase = this.alienPlaced ? 'HUNTING' : 'PLACING';
      this.emitState();
    }
  }

  restart(): void {
    if (this.isDisposed) return;
    this.clearActiveAlien();
    this.sessionElapsedSec = 0;
    this.scanCooldownRemaining = 0;
    this.captureProgress = 0;
    this.isHoldingCapture = false;
    this.pendingCaptureFinish = false;
    this.arManager.cameraFallback.resetPose();
    this.spawnNextAlien();
  }

  private onXRFrame = (_time: number, frame: XRFrame | null): void => {
    if (this.isDisposed || !this.renderer) return;
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.elapsedTime;

    const xrSession = this.arManager.xrManager.getSession();
    const refSpace = this.arManager.xrManager.getReferenceSpace();

    if (this.phase === 'PLACING' && xrSession && frame && refSpace) {
      void this.arManager.hitTestManager.ensureInitialized(xrSession);
      const hit = this.arManager.hitTestManager.update(frame, refSpace, elapsed);
      this.surfaceDetected = hit.surfaceDetected;
    }

    if (this.phase === 'HUNTING') {
      this.stepGameplay(dt, elapsed);
    }

    this.renderer.render(this.scene, this.camera);
    this.throttledUiSync();
  };

  private loopNonXR = (): void => {
    if (this.isDisposed || !this.renderer) return;
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.elapsedTime;

    if (this.phase === 'PLACING' || this.phase === 'HUNTING') {
      this.arManager.cameraFallback.updateCamera(this.camera, dt);
      this.arManager.demoEnv?.update(elapsed);
    }

    if (this.phase === 'PLACING') {
      this.updateFallbackReticle(elapsed);
    } else if (this.phase === 'HUNTING') {
      this.stepGameplay(dt, elapsed);
    }

    this.renderer.render(this.scene, this.camera);
    this.throttledUiSync();

    if (this.arManager.isSoftwareGl) {
      this.scheduleAfterDraw();
    } else {
      this.frameId = requestAnimationFrame(this.loopNonXR);
    }
  };

  private scheduleAfterDraw(): void {
    if (!this.renderer || this.isDisposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.timeoutId = window.setTimeout(this.loopNonXR, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timeoutId = window.setTimeout(this.loopNonXR, 80);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  private updateFallbackReticle(elapsed: number): void {
    this.camera.updateMatrixWorld();
    _camForward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    _camForward.y = 0;
    if (_camForward.lengthSq() < 0.001) _camForward.set(0, 0, -1);
    _camForward.normalize();

    _reticlePos.copy(this.camera.position).addScaledVector(_camForward, 3.2);
    _reticlePos.y = 0.02;
    this.fallbackReticle.position.copy(_reticlePos);
    this.fallbackReticle.rotation.y = elapsed * 0.9;
    this.surfaceDetected = true;
  }

  private stepGameplay(dt: number, elapsed: number): void {
    this.sessionElapsedSec += dt;
    if (this.scanCooldownRemaining > 0) {
      this.scanCooldownRemaining = Math.max(0, this.scanCooldownRemaining - dt);
    }

    if (!this.alienRig || !this.alienAI || !this.alienMove) return;

    const species = ALIEN_SPECIES[this.activeAlienType];
    const { distance } = this.computeTargetMetrics();

    if (this.pendingCaptureFinish) {
      this.capturedDissolveTimer += dt;
      const dissolveRatio = Math.min(1, this.capturedDissolveTimer / 0.75);
      AlienFactory.animate(this.alienRig, 'CAPTURED', elapsed, dt, dissolveRatio);
      this.captureSystem.updateBeamVisual(
        true,
        this.camera,
        this.alienMove.position,
        this.alienRig.baseYOffset,
        elapsed,
        1,
      );

      if (this.capturedDissolveTimer >= 0.75) {
        this.completeCapture();
      }
      return;
    }

    const inRange = distance <= species.captureRange;
    const hitCrosshair = this.captureSystem.checkCrosshairHit(this.camera, this.alienRig.hitbox);
    const beamLocked = this.isHoldingCapture && inRange && hitCrosshair;

    if (beamLocked) {
      const speedMult = PlayerSystem.getCaptureSpeedMultiplier(this.saveData.player);
      this.captureProgress = Math.min(
        1,
        this.captureProgress + (dt / species.captureDuration) * speedMult,
      );
      AudioSystem.startCaptureBeam();
      AudioSystem.updateCaptureBeamPitch(this.captureProgress);
      if (Math.random() < dt * 8) this.vibrate(12);
    } else {
      AudioSystem.stopCaptureBeam();
      if (this.captureProgress > 0) {
        this.captureProgress = Math.max(0, this.captureProgress - dt * 0.45);
      }
      if (this.isHoldingCapture && !inRange && Math.random() < dt * 1.5) {
        AudioSystem.playWarning();
      }
    }

    this.captureSystem.updateBeamVisual(
      beamLocked,
      this.camera,
      this.alienMove.position,
      this.alienRig.baseYOffset,
      elapsed,
      this.captureProgress,
    );

    const aiEvents = AlienAI.update(
      this.alienAI,
      species,
      distance,
      beamLocked,
      this.captureProgress,
      dt,
      elapsed,
    );

    if (aiEvents.triggerDetectedSound) {
      AudioSystem.playAlienDetected();
      if (!this.alienScannedThisHunt) {
        this.alienScannedThisHunt = true;
        this.applyMissionEvent({ type: 'find_alien' });
        SaveManager.save(this.saveData);
        this.callbacks.onSaveUpdated({ ...this.saveData });
      }
    }
    if (aiEvents.triggerEscapeSound) {
      AudioSystem.playAlienRunning();
    }

    if (this.alienAI.state === 'CAPTURED') {
      this.pendingCaptureFinish = true;
      this.capturedDissolveTimer = 0;
      AudioSystem.playCaptureSuccess();
      this.vibrate([45, 35, 70]);
      return;
    }

    const slowMult = PlayerSystem.getEscapeSlowMultiplier(this.saveData.player);
    AlienMovement.update(
      this.alienMove,
      this.alienAI.state,
      species,
      this.camera.position,
      slowMult,
      beamLocked,
      dt,
    );

    this.alienRig.root.position.copy(this.alienMove.position);
    this.alienRig.root.rotation.y = this.alienMove.rotationY;

    AlienFactory.animate(this.alienRig, this.alienAI.state, elapsed, dt, this.captureProgress);
  }

  private completeCapture(): void {
    this.captureSystem.updateBeamVisual(false, this.camera, _reticlePos, 0.5, 0, 0);
    AudioSystem.stopCaptureBeam();
    this.isHoldingCapture = false;

    const species = ALIEN_SPECIES[this.activeAlienType];
    const captureTimeSec = Math.max(1, Math.round((performance.now() - this.alienSpawnedAt) / 1000));

    // Update collection
    const prevEntry = this.saveData.collection[species.type];
    const isFirstDiscovery = !prevEntry.discovered;
    const nowIso = new Date().toISOString();
    this.saveData.collection[species.type] = {
      type: species.type,
      discovered: true,
      totalCaptures: prevEntry.totalCaptures + 1,
      firstDiscoveredAt: prevEntry.firstDiscoveredAt ?? nowIso,
      lastCapturedAt: nowIso,
    };

    // Update player stats
    this.saveData.player.totalCaptures += 1;
    this.saveData.player.totalHuntingTimeSec += Math.round(this.sessionElapsedSec);
    this.sessionElapsedSec = 0;
    this.saveData.player.currentStreak += 1;
    this.saveData.player.bestStreak = Math.max(
      this.saveData.player.bestStreak,
      this.saveData.player.currentStreak,
    );

    // Apply mission progress
    const completedMissions = this.applyMissionEvent({
      type: 'capture_alien',
      alienType: species.type,
    });

    const missionBonusXp = completedMissions.reduce((acc, m) => acc + m.rewardXp, 0);
    const missionBonusCoins = completedMissions.reduce((acc, m) => acc + m.rewardCoins, 0);

    const totalXp = species.xpReward + missionBonusXp;
    const totalCoins = species.coinReward + missionBonusCoins;

    const { updatedPlayer, leveledUp } = PlayerSystem.addXpAndCoins(
      this.saveData.player,
      totalXp,
      totalCoins,
    );
    this.saveData.player = updatedPlayer;
    SaveManager.save(this.saveData);
    this.callbacks.onSaveUpdated({ ...this.saveData });

    this.clearActiveAlien();
    this.phase = 'CAPTURED_RESULT';
    this.emitState();

    this.callbacks.onCaptureComplete({
      alienType: species.type,
      alienName: species.name,
      rarity: species.rarity,
      xpEarned: totalXp,
      coinsEarned: totalCoins,
      captureTimeSec,
      leveledUp,
      newLevel: updatedPlayer.level,
      isFirstDiscovery,
      completedMissions,
      streakCount: updatedPlayer.currentStreak,
    });
  }

  private applyMissionEvent(event: Parameters<typeof MissionSystem.applyEvent>[1]): Mission[] {
    const { updatedMissions, newlyCompleted } = MissionSystem.applyEvent(
      this.saveData.missions,
      event,
    );
    this.saveData.missions = updatedMissions;
    if (newlyCompleted.length > 0) {
      AudioSystem.playMissionCompleted();
      for (const m of newlyCompleted) {
        // Non-capture missions award XP/coins immediately
        if (event.type !== 'capture_alien') {
          const { updatedPlayer } = PlayerSystem.addXpAndCoins(
            this.saveData.player,
            m.rewardXp,
            m.rewardCoins,
          );
          this.saveData.player = updatedPlayer;
        }
        this.callbacks.onMissionNotify(m);
      }
    }
    return newlyCompleted;
  }

  private computeTargetMetrics(): { distance: number; bearing: number } {
    if (!this.alienMove) return { distance: 0, bearing: 0 };

    this.camera.updateMatrixWorld();
    _camPos.copy(this.camera.position);
    _camForward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    _camForward.y = 0;
    if (_camForward.lengthSq() < 0.0001) _camForward.set(0, 0, -1);
    _camForward.normalize();

    _toAlien.subVectors(this.alienMove.position, _camPos);
    const horizontalDist = Math.hypot(_toAlien.x, _toAlien.z);

    _toAlien.y = 0;
    if (_toAlien.lengthSq() < 0.0001) return { distance: horizontalDist, bearing: 0 };
    _toAlien.normalize();

    // Angle relative to camera forward (+ right, - left)
    const camAngle = Math.atan2(_camForward.x, _camForward.z);
    const targetAngle = Math.atan2(_toAlien.x, _toAlien.z);
    let bearing = camAngle - targetAngle;
    while (bearing > Math.PI) bearing -= Math.PI * 2;
    while (bearing < -Math.PI) bearing += Math.PI * 2;

    return { distance: horizontalDist, bearing };
  }

  private bearingToDirectionLabel(bearing: number): string {
    const deg = THREE.MathUtils.radToDeg(bearing);
    if (Math.abs(deg) < 25) return 'Di Depan Anda';
    if (deg >= 25 && deg < 70) return 'Serong Kanan Depan';
    if (deg >= 70 && deg < 120) return 'Sisi Kanan';
    if (deg <= -25 && deg > -70) return 'Serong Kiri Depan';
    if (deg <= -70 && deg > -120) return 'Sisi Kiri';
    return 'Di Belakang Anda';
  }

  private throttledUiSync(): void {
    const now = performance.now();
    if (now - this.lastUiSync < 80) return;
    this.lastUiSync = now;
    this.emitState();
  }

  private emitState(errorTitle: string | null = null, errorMessage: string | null = null): void {
    const species = ALIEN_SPECIES[this.activeAlienType];
    const { distance, bearing } = this.computeTargetMetrics();
    const inRange = !!this.alienMove && distance <= species.captureRange;
    const isHit =
      this.phase === 'HUNTING' &&
      !!this.alienRig &&
      this.captureSystem.checkCrosshairHit(this.camera, this.alienRig.hitbox);

    const activeAlien: Alien | null =
      this.alienRig && this.alienAI && this.alienMove
        ? {
            id: this.activeAlienId,
            type: this.activeAlienType,
            species,
            state: this.alienAI.state,
            position: {
              x: this.alienMove.position.x,
              y: this.alienMove.position.y,
              z: this.alienMove.position.z,
            },
            rotationY: this.alienMove.rotationY,
            distanceToPlayer: distance,
            bearingAngle: bearing,
            isTargetLocked: isHit,
            isScanned: this.alienScannedThisHunt,
            captureProgress: this.captureProgress,
            spawnedAt: this.alienSpawnedAt,
          }
        : null;

    this.callbacks.onStateChange({
      phase: this.phase,
      arMode: this.arMode,
      surfaceDetected: this.surfaceDetected,
      alienPlaced: this.alienPlaced,
      activeAlien,
      radarTarget: activeAlien
        ? {
            id: activeAlien.id,
            distance,
            bearingRad: bearing,
            state: activeAlien.state,
            type: activeAlien.type,
            isScanned: activeAlien.isScanned,
          }
        : null,
      scanResult: this.scanResult,
      scanCooldownRemaining: this.scanCooldownRemaining,
      captureProgress: this.captureProgress,
      isCapturing: this.isHoldingCapture && inRange && isHit,
      inCaptureRange: inRange,
      isCrosshairOnTarget: isHit,
      sessionElapsedSec: this.sessionElapsedSec,
      errorTitle,
      errorMessage,
    });
  }

  private clearActiveAlien(): void {
    if (this.alienRig) {
      this.scene.remove(this.alienRig.root);
      AlienFactory.dispose(this.alienRig.root);
      this.alienRig = null;
    }
    this.alienAI = null;
    this.alienMove = null;
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.saveData.settings.vibrationEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore vibration block
      }
    }
  }

  private onResize = (): void => {
    if (!this.renderer || this.isDisposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onVisibilityChange = (): void => {
    if (document.hidden && this.phase === 'HUNTING') {
      this.pause();
    }
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.isHoldingCapture = false;
    AudioSystem.stopCaptureBeam();
    this.phase = 'ERROR';
    this.emitState(
      'Konteks WebGL Terputus',
      'GPU perangkat menghentikan sesi grafis sementara. Tekan Coba Lagi untuk memulai ulang kamera perburuan.',
    );
  };

  dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.timeoutId);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    AudioSystem.stopCaptureBeam();
    this.clearActiveAlien();
    this.captureSystem.dispose();
    AlienFactory.dispose(this.fallbackReticle);

    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
      this.renderer.setAnimationLoop(null);
      if (this.renderer.domElement.parentElement === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
      this.renderer.dispose();
      this.renderer = null;
    }

    this.arManager.dispose();
  }
}
