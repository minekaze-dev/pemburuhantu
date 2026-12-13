import * as THREE from 'three';
import type { AlienAIState, AlienSpeciesConfig } from '../types/game';

export interface MovementState {
  position: THREE.Vector3;
  anchorOrigin: THREE.Vector3;
  waypoint: THREE.Vector3;
  currentDir: THREE.Vector3;
  rotationY: number;
  waypointTimer: number;
  nextWaypointDuration: number;
  directionTimer: number;
  nextShiftDuration: number;
  wanderAngle: number;
  strafeSign: 1 | -1;
  escapeDodgeAngle: number;
  arenaRadius: number;
  floorY: number;
}

const _desiredDir = new THREE.Vector3();
const _awayDir = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _rotatedDir = new THREE.Vector3();

export class AlienMovement {
  static create(
    spawnPos: THREE.Vector3,
    arenaOrigin: THREE.Vector3 = spawnPos,
    arenaRadius = 7.5,
  ): MovementState {
    const floorY = spawnPos.y;
    const origin = new THREE.Vector3(arenaOrigin.x, floorY, arenaOrigin.z);
    const wp = this.pickRandomWaypoint(origin, arenaRadius * 0.8, floorY);
    const initialRot = Math.random() * Math.PI * 2;
    const initialDir = new THREE.Vector3(Math.sin(initialRot), 0, Math.cos(initialRot));

    return {
      position: spawnPos.clone(),
      anchorOrigin: origin,
      waypoint: wp,
      currentDir: initialDir,
      rotationY: initialRot,
      waypointTimer: 0,
      nextWaypointDuration: 1.6 + Math.random() * 1.8,
      directionTimer: 0,
      nextShiftDuration: 0.9 + Math.random() * 1.5,
      wanderAngle: (Math.random() - 0.5) * Math.PI * 0.9,
      strafeSign: Math.random() < 0.5 ? 1 : -1,
      escapeDodgeAngle: (Math.random() - 0.5) * 1.3,
      arenaRadius,
      floorY,
    };
  }

  static pickRandomWaypoint(origin: THREE.Vector3, maxRadius: number, floorY: number): THREE.Vector3 {
    const angle = Math.random() * Math.PI * 2;
    const minR = 1.6;
    const r = minR + Math.random() * Math.max(1.8, maxRadius - minR);
    return new THREE.Vector3(
      origin.x + Math.cos(angle) * r,
      floorY,
      origin.z + Math.sin(angle) * r,
    );
  }

  static update(
    move: MovementState,
    state: AlienAIState,
    species: AlienSpeciesConfig,
    playerPos: THREE.Vector3,
    stabilizerSlowMultiplier: number,
    isBeingCaptured: boolean,
    dt: number,
  ): void {
    if (state === 'CAPTURED') return;

    move.waypointTimer += dt;
    move.directionTimer += dt;

    // Keep anchor gently following the player if they walk far in fallback/AR mode
    const playerDx = playerPos.x - move.anchorOrigin.x;
    const playerDz = playerPos.z - move.anchorOrigin.z;
    if (Math.hypot(playerDx, playerDz) > 3.5) {
      move.anchorOrigin.x += playerDx * Math.min(1, dt * 0.8);
      move.anchorOrigin.z += playerDz * Math.min(1, dt * 0.8);
    }

    // Periodically randomize direction bias, orbit polarity, and dodge angle
    if (move.directionTimer >= move.nextShiftDuration) {
      move.directionTimer = 0;
      move.nextShiftDuration = 0.85 + Math.random() * 1.65;
      move.wanderAngle = (Math.random() - 0.5) * Math.PI * 1.05;
      if (Math.random() < 0.6) {
        move.strafeSign = move.strafeSign === 1 ? -1 : 1;
      }
      move.escapeDodgeAngle = (Math.random() - 0.5) * 1.5;
    }

    if (state === 'IDLE' || state === 'DETECTED') {
      // Face generally toward player with slight restless sway
      const dx = playerPos.x - move.position.x;
      const dz = playerPos.z - move.position.z;
      const targetRot = Math.atan2(dx, dz) + Math.sin(performance.now() * 0.002 + move.wanderAngle) * 0.28;
      move.rotationY = this.dampAngle(move.rotationY, targetRot, 4.5, dt);
      return;
    }

    let speed = species.baseSpeed;
    if (isBeingCaptured) {
      speed *= 0.42 * stabilizerSlowMultiplier;
    }

    if (state === 'PATROL') {
      const distToWp = move.position.distanceTo(move.waypoint);
      if (distToWp < 0.55 || move.waypointTimer >= move.nextWaypointDuration) {
        move.waypoint.copy(
          this.pickRandomWaypoint(move.anchorOrigin, move.arenaRadius * 0.85, move.floorY),
        );
        move.waypointTimer = 0;
        move.nextWaypointDuration = 1.5 + Math.random() * 1.9;
      }
      _desiredDir.subVectors(move.waypoint, move.position);
      _desiredDir.y = 0;
      if (_desiredDir.lengthSq() > 0.001) {
        _desiredDir.normalize();
        // Add random angular wander so patrol paths curve and dart unpredictably
        const wanderOffset = move.wanderAngle * 0.42;
        this.rotateHorizontal(_desiredDir, wanderOffset, _rotatedDir);
        _desiredDir.copy(_rotatedDir);
      }
    } else if (state === 'ESCAPE') {
      speed = species.escapeSpeed * stabilizerSlowMultiplier;
      _awayDir.subVectors(move.position, playerPos);
      _awayDir.y = 0;
      if (_awayDir.lengthSq() < 0.001) {
        _awayDir.set(Math.sin(move.rotationY), 0, Math.cos(move.rotationY));
      } else {
        _awayDir.normalize();
      }

      // Randomized erratic zig-zag escape instead of a predictable straight line
      const wave =
        species.type === 'PHANTOM'
          ? Math.sin(performance.now() * 0.0055) * 0.6
          : species.type === 'ZIPPY'
            ? Math.sin(performance.now() * 0.0045) * 0.4
            : Math.sin(performance.now() * 0.003) * 0.25;
      const dodge = move.escapeDodgeAngle * 0.65 + wave;
      _tangent.set(-_awayDir.z, 0, _awayDir.x);
      _desiredDir.copy(_awayDir).addScaledVector(_tangent, dodge).normalize();
    } else if (state === 'CHASE' || state === 'EXPOSED') {
      // Unpredictable circling & weaving around player (flips direction randomly)
      _awayDir.subVectors(move.position, playerPos);
      _awayDir.y = 0;
      const currentDist = _awayDir.length();
      if (currentDist > 0.001) _awayDir.divideScalar(currentDist);
      else _awayDir.set(0, 0, 1);

      _tangent.set(-_awayDir.z, 0, _awayDir.x);
      const weave = Math.sin(performance.now() * 0.0026 + move.wanderAngle) * 0.35;
      const strafeStrength = move.strafeSign * 0.85 + weave;
      const radialPush =
        currentDist < species.escapeRadius + 0.65
          ? 0.58
          : currentDist > species.captureRange - 0.45
            ? -0.42
            : Math.sin(move.wanderAngle) * 0.22;
      _desiredDir
        .copy(_tangent)
        .multiplyScalar(strafeStrength)
        .addScaledVector(_awayDir, radialPush);
      if (_desiredDir.lengthSq() > 0.001) {
        _desiredDir.normalize();
      } else {
        _desiredDir.copy(_tangent);
      }
      speed *= state === 'EXPOSED' ? 0.78 : 0.96;
    }

    // Smooth steering toward desired random direction so turns look natural
    const steerBlend = 1 - Math.exp(-5.5 * dt);
    move.currentDir.lerp(_desiredDir, steerBlend);
    move.currentDir.y = 0;
    if (move.currentDir.lengthSq() > 0.0001) {
      move.currentDir.normalize();
    } else {
      move.currentDir.copy(_desiredDir);
    }

    // Apply movement along steered direction
    move.position.x += move.currentDir.x * speed * dt;
    move.position.z += move.currentDir.z * speed * dt;
    move.position.y = move.floorY;

    // Enforce safe virtual arena perimeter around anchorOrigin so ghost never leaves play zone
    const offsetX = move.position.x - move.anchorOrigin.x;
    const offsetZ = move.position.z - move.anchorOrigin.z;
    const distFromOrigin = Math.hypot(offsetX, offsetZ);
    if (distFromOrigin > move.arenaRadius) {
      const clampedScale = move.arenaRadius / distFromOrigin;
      move.position.x = move.anchorOrigin.x + offsetX * clampedScale;
      move.position.z = move.anchorOrigin.z + offsetZ * clampedScale;
      move.waypoint.copy(
        this.pickRandomWaypoint(move.anchorOrigin, move.arenaRadius * 0.6, move.floorY),
      );
      move.waypointTimer = 0;
      move.wanderAngle = (Math.random() - 0.5) * 0.6;
    }

    // Prevent ghost from clipping directly inside the player's camera (< 1.2m)
    const pDx = move.position.x - playerPos.x;
    const pDz = move.position.z - playerPos.z;
    const pDist = Math.hypot(pDx, pDz);
    if (pDist < 1.2 && pDist > 0.001) {
      move.position.x = playerPos.x + (pDx / pDist) * 1.2;
      move.position.z = playerPos.z + (pDz / pDist) * 1.2;
    }

    if (move.currentDir.lengthSq() > 0.001) {
      const targetRot = Math.atan2(move.currentDir.x, move.currentDir.z);
      move.rotationY = this.dampAngle(move.rotationY, targetRot, 7, dt);
    }
  }

  private static rotateHorizontal(vec: THREE.Vector3, angleRad: number, out: THREE.Vector3): void {
    const c = Math.cos(angleRad);
    const s = Math.sin(angleRad);
    out.set(vec.x * c - vec.z * s, 0, vec.x * s + vec.z * c);
  }

  private static dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }
}
