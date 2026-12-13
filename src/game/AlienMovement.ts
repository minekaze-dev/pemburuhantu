import * as THREE from 'three';
import type { AlienAIState, AlienSpeciesConfig } from '../types/game';

export interface MovementState {
  position: THREE.Vector3;
  anchorOrigin: THREE.Vector3;
  waypoint: THREE.Vector3;
  rotationY: number;
  waypointTimer: number;
  arenaRadius: number;
  floorY: number;
}

const _desiredDir = new THREE.Vector3();
const _awayDir = new THREE.Vector3();
const _tangent = new THREE.Vector3();

export class AlienMovement {
  static create(spawnPos: THREE.Vector3, arenaRadius = 7.5): MovementState {
    const wp = this.pickRandomWaypoint(spawnPos, arenaRadius * 0.75, spawnPos.y);
    return {
      position: spawnPos.clone(),
      anchorOrigin: spawnPos.clone(),
      waypoint: wp,
      rotationY: Math.random() * Math.PI * 2,
      waypointTimer: 0,
      arenaRadius,
      floorY: spawnPos.y,
    };
  }

  static pickRandomWaypoint(origin: THREE.Vector3, maxRadius: number, floorY: number): THREE.Vector3 {
    const angle = Math.random() * Math.PI * 2;
    const r = 1.2 + Math.random() * Math.max(1.5, maxRadius - 1.2);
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

    if (state === 'IDLE' || state === 'DETECTED') {
      // Face toward or cautiously sideways to player
      const dx = playerPos.x - move.position.x;
      const dz = playerPos.z - move.position.z;
      const targetRot = Math.atan2(dx, dz);
      move.rotationY = this.dampAngle(move.rotationY, targetRot, 5, dt);
      return;
    }

    let speed = species.baseSpeed;
    if (isBeingCaptured) {
      speed *= 0.42 * stabilizerSlowMultiplier;
    }

    if (state === 'PATROL') {
      const distToWp = move.position.distanceTo(move.waypoint);
      if (distToWp < 0.45 || move.waypointTimer > 4.2) {
        move.waypoint.copy(
          this.pickRandomWaypoint(move.anchorOrigin, move.arenaRadius * 0.85, move.floorY),
        );
        move.waypointTimer = 0;
      }
      _desiredDir.subVectors(move.waypoint, move.position);
      _desiredDir.y = 0;
      if (_desiredDir.lengthSq() > 0.001) {
        _desiredDir.normalize();
      }
    } else if (state === 'ESCAPE') {
      speed = species.escapeSpeed * stabilizerSlowMultiplier;
      _awayDir.subVectors(move.position, playerPos);
      _awayDir.y = 0;
      if (_awayDir.lengthSq() < 0.001) {
        _awayDir.set(Math.cos(move.rotationY), 0, Math.sin(move.rotationY));
      } else {
        _awayDir.normalize();
      }

      // Add erratic dodge for Phantom & Zippy
      const dodge =
        species.type === 'PHANTOM'
          ? Math.sin(performance.now() * 0.005) * 0.75
          : species.type === 'ZIPPY'
            ? Math.sin(performance.now() * 0.004) * 0.45
            : 0.2;
      _tangent.set(-_awayDir.z, 0, _awayDir.x);
      _desiredDir.copy(_awayDir).addScaledVector(_tangent, dodge).normalize();
    } else if (state === 'CHASE' || state === 'EXPOSED') {
      // Orbit/strafe around player while trying to keep optimal distance
      _awayDir.subVectors(move.position, playerPos);
      _awayDir.y = 0;
      const currentDist = _awayDir.length();
      if (currentDist > 0.001) _awayDir.divideScalar(currentDist);
      else _awayDir.set(0, 0, 1);

      _tangent.set(-_awayDir.z, 0, _awayDir.x);
      const strafeDir = species.type === 'PHANTOM' ? Math.sin(performance.now() * 0.0022) : 1;
      const radialPush =
        currentDist < species.escapeRadius + 0.6
          ? 0.55
          : currentDist > species.captureRange - 0.5
            ? -0.35
            : 0;
      _desiredDir
        .copy(_tangent)
        .multiplyScalar(strafeDir * 0.85)
        .addScaledVector(_awayDir, radialPush)
        .normalize();
      speed *= state === 'EXPOSED' ? 0.75 : 0.95;
    }

    // Apply smooth movement
    move.position.x += _desiredDir.x * speed * dt;
    move.position.z += _desiredDir.z * speed * dt;
    move.position.y = move.floorY;

    // Enforce safe virtual arena perimeter around anchorOrigin so alien never leaves play zone
    const offsetX = move.position.x - move.anchorOrigin.x;
    const offsetZ = move.position.z - move.anchorOrigin.z;
    const distFromOrigin = Math.hypot(offsetX, offsetZ);
    if (distFromOrigin > move.arenaRadius) {
      const clampedScale = move.arenaRadius / distFromOrigin;
      move.position.x = move.anchorOrigin.x + offsetX * clampedScale;
      move.position.z = move.anchorOrigin.z + offsetZ * clampedScale;
      // Pick new waypoint back toward center
      move.waypoint.copy(
        this.pickRandomWaypoint(move.anchorOrigin, move.arenaRadius * 0.5, move.floorY),
      );
      move.waypointTimer = 0;
    }

    // Prevent alien from clipping directly inside the player's camera (< 1.1m)
    const pDx = move.position.x - playerPos.x;
    const pDz = move.position.z - playerPos.z;
    const pDist = Math.hypot(pDx, pDz);
    if (pDist < 1.15 && pDist > 0.001) {
      move.position.x = playerPos.x + (pDx / pDist) * 1.15;
      move.position.z = playerPos.z + (pDz / pDist) * 1.15;
    }

    if (_desiredDir.lengthSq() > 0.001) {
      const targetRot = Math.atan2(_desiredDir.x, _desiredDir.z);
      move.rotationY = this.dampAngle(move.rotationY, targetRot, 8, dt);
    }
  }

  private static dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }
}
