export type AlienType = 'ZIPPY' | 'STALKER' | 'PHANTOM' | 'BRUTE' | 'OVERLORD';

export type AlienRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export type AlienAIState =
  | 'IDLE'
  | 'PATROL'
  | 'DETECTED'
  | 'ESCAPE'
  | 'CHASE'
  | 'EXPOSED'
  | 'CAPTURED';

export type ARMode = 'webxr' | 'camera-fallback' | 'demo';

export type GamePhase =
  | 'PREPARING'
  | 'PLACING'
  | 'HUNTING'
  | 'PAUSED'
  | 'CAPTURED_RESULT'
  | 'ERROR';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type PageRoute =
  | 'menu'
  | 'game'
  | 'missions'
  | 'collection'
  | 'inventory'
  | 'settings';

export interface AlienSpeciesConfig {
  type: AlienType;
  name: string;
  rarity: AlienRarity;
  difficulty: number; // 1 to 5
  difficultyLabel: string;
  baseSpeed: number; // m/s
  escapeSpeed: number; // m/s
  detectionRadius: number; // meters
  escapeRadius: number; // meters
  captureRange: number; // meters
  captureDuration: number; // seconds to hold beam
  xpReward: number;
  coinReward: number;
  accentColor: string;
  description: string;
  habitatNote: string;
  scale: number;
}

export interface Alien {
  id: string;
  type: AlienType;
  species: AlienSpeciesConfig;
  state: AlienAIState;
  position: { x: number; y: number; z: number };
  rotationY: number;
  distanceToPlayer: number;
  bearingAngle: number; // radians relative to camera forward
  isTargetLocked: boolean;
  isScanned: boolean;
  captureProgress: number; // 0 to 1
  spawnedAt: number;
}

export interface Player {
  level: number;
  xp: number;
  xpToNextLevel: number;
  coins: number;
  totalCaptures: number;
  totalHuntingTimeSec: number;
  currentStreak: number;
  bestStreak: number;
  totalScans: number;
  equippedBeacon: boolean;
  upgrades: {
    beamLevel: number; // increases capture speed
    stabilizerLevel: number; // slows alien escape speed
    radarLevel: number; // extends scanner & radar info
  };
}

export interface Mission {
  id: string;
  category: 'daily' | 'hunting';
  name: string;
  description: string;
  targetType: 'find_any' | 'capture_species' | 'use_scanner' | 'capture_rare';
  targetSpecies?: AlienType;
  targetCount: number;
  progress: number;
  rewardXp: number;
  rewardCoins: number;
  completed: boolean;
  claimed: boolean;
}

export interface CollectionEntry {
  type: AlienType;
  discovered: boolean;
  totalCaptures: number;
  firstDiscoveredAt: string | null;
  lastCapturedAt: string | null;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  type: 'upgrade_beam' | 'upgrade_stabilizer' | 'upgrade_radar' | 'consumable_beacon';
  level?: number;
  maxLevel?: number;
  ownedCount?: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  graphicsQuality: GraphicsQuality;
}

export interface CaptureResult {
  alienType: AlienType;
  alienName: string;
  rarity: AlienRarity;
  xpEarned: number;
  coinsEarned: number;
  captureTimeSec: number;
  leveledUp: boolean;
  newLevel: number;
  isFirstDiscovery: boolean;
  completedMissions: Mission[];
  streakCount: number;
}

export interface RadarTarget {
  id: string;
  distance: number;
  bearingRad: number; // 0 = straight ahead, + right, - left
  state: AlienAIState;
  type: AlienType;
  isScanned: boolean;
}

export interface ScanResult {
  alienName: string;
  alienType: AlienType;
  rarity: AlienRarity;
  difficultyLabel: string;
  distance: number;
  directionLabel: string;
  timestamp: number;
}

export interface GameState {
  phase: GamePhase;
  arMode: ARMode;
  surfaceDetected: boolean;
  alienPlaced: boolean;
  activeAlien: Alien | null;
  radarTarget: RadarTarget | null;
  scanResult: ScanResult | null;
  scanCooldownRemaining: number;
  captureProgress: number;
  isCapturing: boolean;
  inCaptureRange: boolean;
  isCrosshairOnTarget: boolean;
  sessionElapsedSec: number;
  errorTitle: string | null;
  errorMessage: string | null;
}

export interface SaveData {
  version: number;
  lastDailyResetDate: string;
  player: Player;
  missions: Mission[];
  collection: Record<AlienType, CollectionEntry>;
  overlordBeacons: number;
  settings: GameSettings;
}
