import { ALIEN_SPECIES } from '../storage/SaveManager';
import type { AlienType, Mission } from '../types/game';

export type MissionEvent =
  | { type: 'find_alien' }
  | { type: 'use_scanner' }
  | { type: 'capture_alien'; alienType: AlienType };

export class MissionSystem {
  static applyEvent(
    missions: Mission[],
    event: MissionEvent,
  ): { updatedMissions: Mission[]; newlyCompleted: Mission[] } {
    const newlyCompleted: Mission[] = [];

    const updatedMissions = missions.map((mission) => {
      if (mission.completed) return mission;

      let increment = 0;

      if (event.type === 'find_alien' && mission.targetType === 'find_any') {
        increment = 1;
      } else if (event.type === 'use_scanner' && mission.targetType === 'use_scanner') {
        increment = 1;
      } else if (event.type === 'capture_alien') {
        if (
          mission.targetType === 'capture_species' &&
          mission.targetSpecies === event.alienType
        ) {
          increment = 1;
        } else if (mission.targetType === 'capture_rare') {
          const rarity = ALIEN_SPECIES[event.alienType].rarity;
          if (rarity === 'Rare' || rarity === 'Epic' || rarity === 'Legendary') {
            increment = 1;
          }
        }
      }

      if (increment === 0) return mission;

      const nextProgress = Math.min(mission.targetCount, mission.progress + increment);
      const isNowComplete = nextProgress >= mission.targetCount;

      const nextMission: Mission = {
        ...mission,
        progress: nextProgress,
        completed: isNowComplete,
        claimed: isNowComplete ? true : mission.claimed,
      };

      if (isNowComplete) {
        newlyCompleted.push(nextMission);
      }

      return nextMission;
    });

    return { updatedMissions, newlyCompleted };
  }
}
