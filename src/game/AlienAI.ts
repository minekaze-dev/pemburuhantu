import type { AlienAIState, AlienSpeciesConfig } from '../types/game';

export interface AlienAIContext {
  state: AlienAIState;
  stateTimer: number;
  idleDuration: number;
  patrolDuration: number;
  wasDetectedNotified: boolean;
  lastEscapeSoundAt: number;
}

export class AlienAI {
  static createContext(): AlienAIContext {
    return {
      state: Math.random() < 0.78 ? 'PATROL' : 'IDLE',
      stateTimer: 0,
      idleDuration: 0.7 + Math.random() * 1.1,
      patrolDuration: 2.0 + Math.random() * 2.5,
      wasDetectedNotified: false,
      lastEscapeSoundAt: 0,
    };
  }

  static update(
    ctx: AlienAIContext,
    species: AlienSpeciesConfig,
    distanceToPlayer: number,
    isBeingCaptured: boolean,
    captureProgress: number,
    dt: number,
    nowSec: number,
  ): {
    stateChanged: boolean;
    previousState: AlienAIState;
    triggerDetectedSound: boolean;
    triggerEscapeSound: boolean;
  } {
    const previousState = ctx.state;
    ctx.stateTimer += dt;

    if (ctx.state === 'CAPTURED') {
      return {
        stateChanged: false,
        previousState,
        triggerDetectedSound: false,
        triggerEscapeSound: false,
      };
    }

    if (captureProgress >= 1) {
      ctx.state = 'CAPTURED';
      ctx.stateTimer = 0;
      return {
        stateChanged: true,
        previousState,
        triggerDetectedSound: false,
        triggerEscapeSound: false,
      };
    }

    let triggerDetectedSound = false;
    let triggerEscapeSound = false;

    // Proximity overrides
    if (isBeingCaptured || distanceToPlayer <= species.captureRange * 0.92) {
      if (distanceToPlayer < species.escapeRadius && !isBeingCaptured) {
        if (ctx.state !== 'ESCAPE') {
          ctx.state = 'ESCAPE';
          ctx.stateTimer = 0;
          if (nowSec - ctx.lastEscapeSoundAt > 2.8) {
            triggerEscapeSound = true;
            ctx.lastEscapeSoundAt = nowSec;
          }
        }
      } else {
        if (ctx.state !== 'EXPOSED') {
          ctx.state = 'EXPOSED';
          ctx.stateTimer = 0;
        }
      }
    } else if (distanceToPlayer < species.escapeRadius) {
      if (ctx.state !== 'ESCAPE') {
        ctx.state = 'ESCAPE';
        ctx.stateTimer = 0;
        if (nowSec - ctx.lastEscapeSoundAt > 2.8) {
          triggerEscapeSound = true;
          ctx.lastEscapeSoundAt = nowSec;
        }
      }
    } else if (distanceToPlayer <= species.detectionRadius) {
      if (ctx.state === 'IDLE' || ctx.state === 'PATROL') {
        ctx.state = 'DETECTED';
        ctx.stateTimer = 0;
        if (!ctx.wasDetectedNotified) {
          ctx.wasDetectedNotified = true;
          triggerDetectedSound = true;
        }
      } else if (ctx.state === 'DETECTED' && ctx.stateTimer > 1.2) {
        ctx.state = 'CHASE';
        ctx.stateTimer = 0;
      } else if (ctx.state === 'ESCAPE' && distanceToPlayer > species.escapeRadius + 1.2) {
        ctx.state = 'CHASE';
        ctx.stateTimer = 0;
      } else if (ctx.state === 'EXPOSED' && distanceToPlayer > species.captureRange) {
        ctx.state = 'CHASE';
        ctx.stateTimer = 0;
      }
    } else {
      // Far away -> alternate IDLE & PATROL
      if (ctx.state === 'DETECTED' || ctx.state === 'CHASE' || ctx.state === 'ESCAPE' || ctx.state === 'EXPOSED') {
        ctx.state = 'PATROL';
        ctx.stateTimer = 0;
      } else if (ctx.state === 'IDLE' && ctx.stateTimer >= ctx.idleDuration) {
        ctx.state = 'PATROL';
        ctx.stateTimer = 0;
        ctx.patrolDuration = 3.0 + Math.random() * 3.5;
      } else if (ctx.state === 'PATROL' && ctx.stateTimer >= ctx.patrolDuration) {
        ctx.state = 'IDLE';
        ctx.stateTimer = 0;
        ctx.idleDuration = 1.2 + Math.random() * 1.6;
      }
    }

    return {
      stateChanged: ctx.state !== previousState,
      previousState,
      triggerDetectedSound,
      triggerEscapeSound,
    };
  }
}
