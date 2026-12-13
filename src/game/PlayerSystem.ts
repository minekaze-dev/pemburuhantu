import {
  ALIEN_ORDER,
  xpRequiredForLevel,
} from '../storage/SaveManager';
import type {
  AlienType,
  InventoryItem,
  Player,
  SaveData,
} from '../types/game';

export class PlayerSystem {
  static addXpAndCoins(player: Player, xpGain: number, coinGain: number): {
    updatedPlayer: Player;
    leveledUp: boolean;
  } {
    let xp = player.xp + xpGain;
    let level = player.level;
    let xpToNext = player.xpToNextLevel;
    let leveledUp = false;

    while (xp >= xpToNext) {
      xp -= xpToNext;
      level += 1;
      xpToNext = xpRequiredForLevel(level);
      leveledUp = true;
    }

    return {
      updatedPlayer: {
        ...player,
        level,
        xp,
        xpToNextLevel: xpToNext,
        coins: player.coins + coinGain,
      },
      leveledUp,
    };
  }

  static getCollectionPercentage(save: SaveData): number {
    const discoveredCount = ALIEN_ORDER.filter((t) => save.collection[t]?.discovered).length;
    return Math.round((discoveredCount / ALIEN_ORDER.length) * 100);
  }

  static getInventoryCatalog(save: SaveData): InventoryItem[] {
    const { upgrades } = save.player;
    return [
      {
        id: 'upgrade_beam',
        name: 'Lentera Penyegel Roh',
        description:
          'Mempercepat proses penyegelan hantu sebesar +18% per tingkat.',
        cost: 120 * upgrades.beamLevel,
        type: 'upgrade_beam',
        level: upgrades.beamLevel,
        maxLevel: 5,
      },
      {
        id: 'upgrade_stabilizer',
        name: 'Tasbih Penahan Roh',
        description:
          'Memperlambat gerak kabur hantu saat disegel sebesar 10% per tingkat.',
        cost: 110 * upgrades.stabilizerLevel,
        type: 'upgrade_stabilizer',
        level: upgrades.stabilizerLevel,
        maxLevel: 5,
      },
      {
        id: 'upgrade_radar',
        name: 'Dupa Mata Batin',
        description:
          'Mempercepat waktu tunggu terawang gaib sebesar 0,8 detik per tingkat.',
        cost: 100 * upgrades.radarLevel,
        type: 'upgrade_radar',
        level: upgrades.radarLevel,
        maxLevel: 5,
      },
      {
        id: 'consumable_beacon',
        name: 'Jimat Pemanggil Ratu Gaib',
        description:
          'Memanggil Boss Hantu Ratu Gaib pada sesi perburuan malam berikutnya.',
        cost: 220,
        type: 'consumable_beacon',
        ownedCount: save.overlordBeacons,
      },
    ];
  }

  static purchaseItem(
    save: SaveData,
    itemId: InventoryItem['id'],
  ): { success: boolean; message: string; updatedSave: SaveData } {
    const catalog = this.getInventoryCatalog(save);
    const item = catalog.find((i) => i.id === itemId);
    if (!item) {
      return { success: false, message: 'Item tidak ditemukan.', updatedSave: save };
    }

    if (item.level !== undefined && item.maxLevel !== undefined && item.level >= item.maxLevel) {
      return { success: false, message: 'Level item sudah maksimal.', updatedSave: save };
    }

    if (save.player.coins < item.cost) {
      return { success: false, message: 'Koin tidak mencukupi.', updatedSave: save };
    }

    const nextSave: SaveData = {
      ...save,
      player: {
        ...save.player,
        coins: save.player.coins - item.cost,
        upgrades: { ...save.player.upgrades },
      },
    };

    if (item.type === 'upgrade_beam') {
      nextSave.player.upgrades.beamLevel += 1;
    } else if (item.type === 'upgrade_stabilizer') {
      nextSave.player.upgrades.stabilizerLevel += 1;
    } else if (item.type === 'upgrade_radar') {
      nextSave.player.upgrades.radarLevel += 1;
    } else if (item.type === 'consumable_beacon') {
      nextSave.overlordBeacons += 1;
    }

    return {
      success: true,
      message: `${item.name} berhasil dibeli.`,
      updatedSave: nextSave,
    };
  }

  static getCaptureSpeedMultiplier(player: Player): number {
    return 1 + (player.upgrades.beamLevel - 1) * 0.18;
  }

  static getEscapeSlowMultiplier(player: Player): number {
    return Math.max(0.55, 1 - (player.upgrades.stabilizerLevel - 1) * 0.1);
  }

  static getScannerCooldown(player: Player): number {
    return Math.max(4.5, 8 - (player.upgrades.radarLevel - 1) * 0.8);
  }

  static pickRandomAlienForSpawn(save: SaveData): {
    type: AlienType;
    consumedBeacon: boolean;
  } {
    if (save.player.equippedBeacon && save.overlordBeacons > 0) {
      return { type: 'OVERLORD', consumedBeacon: true };
    }

    // Check if player unlocked hunting progression or roll weighted species
    const roll = Math.random();
    const huntOverlord = save.missions.find((m) => m.id === 'hunt_overlord');
    const previousHuntsDone = save.missions
      .filter((m) => m.category === 'hunting' && m.id !== 'hunt_overlord')
      .every((m) => m.completed);

    if (previousHuntsDone && huntOverlord && !huntOverlord.completed && roll < 0.25) {
      return { type: 'OVERLORD', consumedBeacon: false };
    }

    if (roll < 0.42) return { type: 'ZIPPY', consumedBeacon: false };
    if (roll < 0.68) return { type: 'STALKER', consumedBeacon: false };
    if (roll < 0.86) return { type: 'PHANTOM', consumedBeacon: false };
    if (roll < 0.97) return { type: 'BRUTE', consumedBeacon: false };
    return { type: 'OVERLORD', consumedBeacon: false };
  }
}
