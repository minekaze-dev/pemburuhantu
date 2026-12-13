import type {
  AlienSpeciesConfig,
  AlienType,
  CollectionEntry,
  GameSettings,
  Mission,
  Player,
  SaveData,
} from '../types/game';

const STORAGE_KEY = 'pemburu_hantu_ar_save_v1';
const SAVE_VERSION = 2;

export const ALIEN_SPECIES: Record<AlienType, AlienSpeciesConfig> = {
  ZIPPY: {
    type: 'ZIPPY',
    name: 'Tuyul',
    rarity: 'Common',
    difficulty: 1,
    difficultyLabel: 'Rendah',
    baseSpeed: 1.55,
    escapeSpeed: 2.35,
    detectionRadius: 7.5,
    escapeRadius: 2.6,
    captureRange: 5.5,
    captureDuration: 2.2,
    xpReward: 120,
    coinReward: 35,
    accentColor: '#22c55e',
    description:
      'Makhluk halus mungil yang sangat lincah dengan aura hijau pucat. Gemar berlari cepat menjauh begitu menyadari kehadiran pemburu.',
    habitatNote: 'Sering berkeliaran di sudut ruangan dan langsung kabur saat tersorot pemindai EMF.',
    scale: 0.72,
  },
  STALKER: {
    type: 'STALKER',
    name: 'Pocong',
    rarity: 'Uncommon',
    difficulty: 2,
    difficultyLabel: 'Sedang',
    baseSpeed: 1.1,
    escapeSpeed: 1.9,
    detectionRadius: 8.5,
    escapeRadius: 2.8,
    captureRange: 5.2,
    captureDuration: 2.8,
    xpReward: 210,
    coinReward: 65,
    accentColor: '#06b6d4',
    description:
      'Arwah terbungkus kain kafan putih dengan tatapan mata cyan tajam. Bergerak dengan lompatan mantap sambil mengintai pemburu.',
    habitatNote: 'Mengikuti pola melingkar sebelum melompat menjauh ketika didekati.',
    scale: 0.96,
  },
  PHANTOM: {
    type: 'PHANTOM',
    name: 'Kuntilanak',
    rarity: 'Rare',
    difficulty: 3,
    difficultyLabel: 'Tinggi',
    baseSpeed: 1.35,
    escapeSpeed: 2.15,
    detectionRadius: 9.0,
    escapeRadius: 3.1,
    captureRange: 5.0,
    captureDuration: 3.4,
    xpReward: 340,
    coinReward: 110,
    accentColor: '#38bdf8',
    description:
      'Sosok roh perempuan melayang dengan gaun putih semi-transparan dan rambut panjang terurai. Gerakannya tak terduga dan sulit dikunci.',
    habitatNote: 'Melayang di atas permukaan dan berosilasi cepat saat dibidik sinar penangkap.',
    scale: 0.94,
  },
  BRUTE: {
    type: 'BRUTE',
    name: 'Genderuwo',
    rarity: 'Epic',
    difficulty: 4,
    difficultyLabel: 'Sangat Tinggi',
    baseSpeed: 0.85,
    escapeSpeed: 1.45,
    detectionRadius: 7.0,
    escapeRadius: 2.3,
    captureRange: 5.4,
    captureDuration: 4.2,
    xpReward: 500,
    coinReward: 180,
    accentColor: '#a855f7',
    description:
      'Jin raksasa berbayangan ungu gelap dengan bahu kekar dan mata menyala oranye. Langkahnya berat namun energi gaibnya sangat kuat.',
    habitatNote: 'Membutuhkan penahanan Sinar Penangkap lebih lama untuk melemahkan wujudnya.',
    scale: 1.25,
  },
  OVERLORD: {
    type: 'OVERLORD',
    name: 'Ratu Gaib',
    rarity: 'Legendary',
    difficulty: 5,
    difficultyLabel: 'Boss / Ekstrem',
    baseSpeed: 1.15,
    escapeSpeed: 1.95,
    detectionRadius: 10.5,
    escapeRadius: 3.2,
    captureRange: 5.8,
    captureDuration: 5.2,
    xpReward: 950,
    coinReward: 350,
    accentColor: '#ef4444',
    description:
      'Penguasa alam gaib tingkat Boss dengan mahkota mistis dan cincin mantra merah berputar. Hanya muncul melalui misi khusus atau Jimat Pemanggil.',
    habitatNote: 'Sangat langka. Selesaikan misi berburu atau aktifkan Jimat Ratu Gaib di menu Peralatan.',
    scale: 1.4,
  },
};

export const ALIEN_ORDER: AlienType[] = ['ZIPPY', 'STALKER', 'PHANTOM', 'BRUTE', 'OVERLORD'];

export const RARITY_LABELS_ID: Record<string, string> = {
  Common: 'Umum',
  Uncommon: 'Jarang',
  Rare: 'Langka',
  Epic: 'Epik',
  Legendary: 'Legendaris',
};

export function xpRequiredForLevel(level: number): number {
  return Math.round(250 * Math.pow(1.28, Math.max(0, level - 1)));
}

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
}

export function createDefaultDailyMissions(): Mission[] {
  return [
    {
      id: 'daily_find_3',
      category: 'daily',
      name: 'Patroli Malam',
      description: 'Temukan dan pindai 3 penampakan hantu di sekitar.',
      targetType: 'find_any',
      targetCount: 3,
      progress: 0,
      rewardXp: 180,
      rewardCoins: 60,
      completed: false,
      claimed: false,
    },
    {
      id: 'daily_capture_2_zippy',
      category: 'daily',
      name: 'Penertiban Tuyul',
      description: 'Tangkap 2 hantu Tuyul.',
      targetType: 'capture_species',
      targetSpecies: 'ZIPPY',
      targetCount: 2,
      progress: 0,
      rewardXp: 240,
      rewardCoins: 80,
      completed: false,
      claimed: false,
    },
    {
      id: 'daily_scan_5',
      category: 'daily',
      name: 'Menajamkan Mata Batin',
      description: 'Gunakan tombol TERAWANG sebanyak 5 kali saat berburu.',
      targetType: 'use_scanner',
      targetCount: 5,
      progress: 0,
      rewardXp: 160,
      rewardCoins: 55,
      completed: false,
      claimed: false,
    },
    {
      id: 'daily_capture_rare',
      category: 'daily',
      name: 'Roh Tingkat Tinggi',
      description: 'Tangkap 1 hantu kategori Langka, Epik, atau Legendaris.',
      targetType: 'capture_rare',
      targetCount: 1,
      progress: 0,
      rewardXp: 350,
      rewardCoins: 140,
      completed: false,
      claimed: false,
    },
  ];
}

export function createDefaultHuntingMissions(): Mission[] {
  return [
    {
      id: 'hunt_stalker',
      category: 'hunting',
      name: 'Lompatan Kafan',
      description: 'Lacak dan tangkap 1 Pocong.',
      targetType: 'capture_species',
      targetSpecies: 'STALKER',
      targetCount: 1,
      progress: 0,
      rewardXp: 300,
      rewardCoins: 120,
      completed: false,
      claimed: false,
    },
    {
      id: 'hunt_phantom',
      category: 'hunting',
      name: 'Tangisan di Kegelapan',
      description: 'Temukan dan tangkap 1 Kuntilanak.',
      targetType: 'capture_species',
      targetSpecies: 'PHANTOM',
      targetCount: 1,
      progress: 0,
      rewardXp: 450,
      rewardCoins: 180,
      completed: false,
      claimed: false,
    },
    {
      id: 'hunt_brute',
      category: 'hunting',
      name: 'Penakluk Bayangan',
      description: 'Hadapi dan tangkap 1 Genderuwo.',
      targetType: 'capture_species',
      targetSpecies: 'BRUTE',
      targetCount: 1,
      progress: 0,
      rewardXp: 650,
      rewardCoins: 260,
      completed: false,
      claimed: false,
    },
    {
      id: 'hunt_overlord',
      category: 'hunting',
      name: 'Ritual Ratu Gaib',
      description: 'Hadapi dan segel Boss Hantu Ratu Gaib.',
      targetType: 'capture_species',
      targetSpecies: 'OVERLORD',
      targetCount: 1,
      progress: 0,
      rewardXp: 1200,
      rewardCoins: 500,
      completed: false,
      claimed: false,
    },
  ];
}

export function createDefaultPlayer(): Player {
  return {
    level: 1,
    xp: 0,
    xpToNextLevel: xpRequiredForLevel(1),
    coins: 100,
    totalCaptures: 0,
    totalHuntingTimeSec: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalScans: 0,
    equippedBeacon: false,
    upgrades: {
      beamLevel: 1,
      stabilizerLevel: 1,
      radarLevel: 1,
    },
  };
}

export function createDefaultCollection(): Record<AlienType, CollectionEntry> {
  return {
    ZIPPY: { type: 'ZIPPY', discovered: false, totalCaptures: 0, firstDiscoveredAt: null, lastCapturedAt: null },
    STALKER: { type: 'STALKER', discovered: false, totalCaptures: 0, firstDiscoveredAt: null, lastCapturedAt: null },
    PHANTOM: { type: 'PHANTOM', discovered: false, totalCaptures: 0, firstDiscoveredAt: null, lastCapturedAt: null },
    BRUTE: { type: 'BRUTE', discovered: false, totalCaptures: 0, firstDiscoveredAt: null, lastCapturedAt: null },
    OVERLORD: { type: 'OVERLORD', discovered: false, totalCaptures: 0, firstDiscoveredAt: null, lastCapturedAt: null },
  };
}

export function createDefaultSettings(): GameSettings {
  return {
    soundEnabled: true,
    musicEnabled: false,
    vibrationEnabled: true,
    graphicsQuality: 'medium',
  };
}

export function createInitialSaveData(): SaveData {
  return {
    version: SAVE_VERSION,
    lastDailyResetDate: getTodayDateString(),
    player: createDefaultPlayer(),
    missions: [...createDefaultDailyMissions(), ...createDefaultHuntingMissions()],
    collection: createDefaultCollection(),
    overlordBeacons: 1,
    settings: createDefaultSettings(),
  };
}

export class SaveManager {
  static load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createInitialSaveData();
        this.save(fresh);
        return fresh;
      }

      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const defaults = createInitialSaveData();

      const merged: SaveData = {
        version: SAVE_VERSION,
        lastDailyResetDate: parsed.lastDailyResetDate ?? defaults.lastDailyResetDate,
        player: {
          ...defaults.player,
          ...(parsed.player ?? {}),
          upgrades: {
            ...defaults.player.upgrades,
            ...(parsed.player?.upgrades ?? {}),
          },
        },
        missions:
          Array.isArray(parsed.missions) && parsed.missions.length > 0
            ? parsed.missions
            : defaults.missions,
        collection: {
          ...defaults.collection,
          ...(parsed.collection ?? {}),
        },
        overlordBeacons:
          typeof parsed.overlordBeacons === 'number'
            ? parsed.overlordBeacons
            : defaults.overlordBeacons,
        settings: {
          ...defaults.settings,
          ...(parsed.settings ?? {}),
        },
      };

      const today = getTodayDateString();
      if (merged.lastDailyResetDate !== today) {
        const huntingMissions = merged.missions.filter((m) => m.category === 'hunting');
        merged.missions = [
          ...createDefaultDailyMissions(),
          ...(huntingMissions.length > 0 ? huntingMissions : createDefaultHuntingMissions()),
        ];
        merged.lastDailyResetDate = today;
        this.save(merged);
      }

      return merged;
    } catch {
      const fresh = createInitialSaveData();
      this.save(fresh);
      return fresh;
    }
  }

  static save(data: SaveData): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  static reset(): SaveData {
    const fresh = createInitialSaveData();
    this.save(fresh);
    return fresh;
  }
}
