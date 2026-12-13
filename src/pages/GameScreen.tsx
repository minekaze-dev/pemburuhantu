import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Flame,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ARManager, type ARCapabilities } from '../ar/ARManager';
import { GameHUD } from '../components/GameHUD';
import { AudioSystem } from '../game/AudioSystem';
import { GameEngine } from '../game/GameEngine';
import { PlayerSystem } from '../game/PlayerSystem';
import { RARITY_LABELS_ID } from '../storage/SaveManager';
import type {
  ARMode,
  CaptureResult,
  GameState,
  Mission,
  SaveData,
} from '../types/game';

interface GameScreenProps {
  saveData: SaveData;
  onSaveChange: (save: SaveData) => void;
  onExitToMenu: () => void;
}

const INITIAL_GAME_STATE: GameState = {
  phase: 'PREPARING',
  arMode: 'camera-fallback',
  surfaceDetected: false,
  alienPlaced: false,
  activeAlien: null,
  radarTarget: null,
  scanResult: null,
  scanCooldownRemaining: 0,
  captureProgress: 0,
  isCapturing: false,
  inCaptureRange: false,
  isCrosshairOnTarget: false,
  sessionElapsedSec: 0,
  errorTitle: null,
  errorMessage: null,
};

export function GameScreen({ saveData, onSaveChange, onExitToMenu }: GameScreenProps) {
  const rootOverlayRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [capabilities, setCapabilities] = useState<ARCapabilities | null>(null);
  const [probing, setProbing] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);
  const [captureResult, setCaptureResult] = useState<CaptureResult | null>(null);
  const [missionBanner, setMissionBanner] = useState<Mission | null>(null);

  const probeDevice = useCallback(async () => {
    setProbing(true);
    const caps = await ARManager.probeCapabilities();
    setCapabilities(caps);
    setProbing(false);
  }, []);

  useEffect(() => {
    void probeDevice();
  }, [probeDevice]);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const launchMode = async (requestedMode: ARMode) => {
    if (!canvasMountRef.current || launching) return;
    setLaunching(true);
    setCaptureResult(null);
    AudioSystem.unlock();
    AudioSystem.playButtonClick();

    engineRef.current?.dispose();
    engineRef.current = null;

    const engine = new GameEngine(
      canvasMountRef.current,
      videoRef.current,
      rootOverlayRef.current,
      {
        onStateChange: (nextState) => {
          setGameState(nextState);
        },
        onCaptureComplete: (res) => {
          setCaptureResult(res);
        },
        onSaveUpdated: (updatedSave) => {
          onSaveChange(updatedSave);
        },
        onMissionNotify: (m) => {
          setMissionBanner(m);
          window.setTimeout(() => setMissionBanner(null), 4000);
        },
      },
    );

    engineRef.current = engine;
    await engine.start(requestedMode);
    setLaunching(false);
  };

  const handleSmartStartAR = async () => {
    if (!capabilities) return;
    if (capabilities.webXRSupported) {
      await launchMode('webxr');
    } else {
      await launchMode('camera-fallback');
    }
  };

  const handleExit = () => {
    AudioSystem.playButtonClick();
    engineRef.current?.dispose();
    engineRef.current = null;
    onExitToMenu();
  };

  const maxScanCooldown = PlayerSystem.getScannerCooldown(saveData.player);

  return (
    <div
      ref={rootOverlayRef}
      className="relative w-full h-dvh bg-[#09080d] text-stone-100 overflow-hidden select-none"
    >
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 w-full h-full object-cover ${
          gameState.arMode === 'camera-fallback' &&
          gameState.phase !== 'PREPARING' &&
          gameState.phase !== 'ERROR'
            ? 'block'
            : 'hidden'
        }`}
      />

      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* 1. PREPARATION SCREEN */}
      {gameState.phase === 'PREPARING' && (
        <div className="relative z-30 h-full w-full flex flex-col items-center justify-between px-4 py-6 safe-top safe-bottom overflow-y-auto bg-[#09080d]">
          <div className="w-full max-w-md flex items-center justify-between">
            <button
              type="button"
              onClick={handleExit}
              className="h-11 px-3 rounded-xl bg-[#121017] border border-stone-800 flex items-center gap-2 text-sm text-stone-200"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Menu</span>
            </button>
            <span className="text-xs font-display font-semibold text-amber-400 tracking-wider">
              PERSIAPAN PERBURUAN
            </span>
          </div>

          <div className="w-full max-w-md bg-[#121017] border border-amber-500/20 rounded-3xl p-5 space-y-4 my-4">
            <div>
              <h2 className="font-display text-xl font-bold text-stone-100">
                Membuka Pandangan Gaib
              </h2>
              <p className="text-xs text-stone-400 mt-1">
                Periksa kesiapan kamera dan pelacakan ruang sebelum melangkah ke alam gaib.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-stone-800">
                <span className="text-stone-300">Koneksi Aman (HTTPS)</span>
                <span
                  className={
                    capabilities?.isHttps ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'
                  }
                >
                  {probing ? 'Memeriksa...' : capabilities?.isHttps ? 'Aktif' : 'Tidak Tersedia'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-stone-800">
                <span className="text-stone-300">Pelacakan Ruang (WebXR)</span>
                <span
                  className={
                    capabilities?.webXRSupported
                      ? 'text-emerald-400 font-semibold'
                      : 'text-amber-300 font-semibold'
                  }
                >
                  {probing
                    ? 'Memeriksa...'
                    : capabilities?.webXRSupported
                      ? 'Didukung Penuh'
                      : 'Mode Kamera'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-stone-800">
                <span className="text-stone-300">Kamera Belakang</span>
                <span
                  className={
                    capabilities?.cameraSupported
                      ? 'text-amber-300 font-semibold'
                      : 'text-stone-400 font-semibold'
                  }
                >
                  {probing
                    ? 'Memeriksa...'
                    : capabilities?.cameraSupported
                      ? capabilities.cameraPermission === 'denied'
                        ? 'Izin Ditolak'
                        : 'Siap'
                      : 'Tidak Tersedia'}
                </span>
              </div>
            </div>

            {saveData.player.equippedBeacon && saveData.overlordBeacons > 0 && (
              <div className="rounded-xl bg-red-950/60 border border-red-500/40 px-3 py-2 text-xs text-red-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-red-400 shrink-0" />
                <span>Jimat Pemanggil aktif: Ratu Gaib akan muncul pada perburuan ini.</span>
              </div>
            )}

            <div className="rounded-xl bg-amber-950/40 border border-amber-500/30 px-3 py-2.5 text-[11px] text-amber-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Selalu perhatikan lingkungan fisik di sekitar Anda. Jangan berlari atau melangkah di area berbahaya saat mengejar hantu.
              </span>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={probing || launching}
                onClick={handleSmartStartAR}
                className="w-full h-12 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-stone-950 font-display font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                {capabilities?.webXRSupported ? (
                  <Flame className="w-4 h-4 fill-current" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                <span>
                  {launching
                    ? 'MEMBUKA GERBANG...'
                    : capabilities?.webXRSupported
                      ? 'MULAI BERBURU (AR)'
                      : 'BUKA KAMERA PERBURUAN'}
                </span>
              </button>
            </div>
          </div>

          <div className="text-[11px] text-stone-500 text-center">
            Pelacakan ruang penuh berjalan optimal di Chrome Android dengan Layanan AR.
          </div>
        </div>
      )}

      {/* 2. ACTIVE GAMEPLAY HUD */}
      {(gameState.phase === 'PLACING' || gameState.phase === 'HUNTING') && (
        <GameHUD
          gameState={gameState}
          player={saveData.player}
          maxScanCooldown={maxScanCooldown}
          missionBanner={missionBanner}
          onPause={() => engineRef.current?.pause()}
          onScan={() => engineRef.current?.triggerScan()}
          onCaptureStart={() => engineRef.current?.setCaptureHold(true)}
          onCaptureEnd={() => engineRef.current?.setCaptureHold(false)}
          onPlaceAlien={() => engineRef.current?.placeAlienAtReticle()}
          onVirtualMove={(f, s) => engineRef.current?.setVirtualMove(f, s)}
          onEnableGyro={() => void engineRef.current?.requestGyroPermission()}
        />
      )}

      {/* 3. PAUSE OVERLAY */}
      {gameState.phase === 'PAUSED' && (
        <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center px-4">
          <div className="w-full max-w-sm bg-[#121017] border border-amber-500/30 rounded-3xl p-5 space-y-4 text-center">
            <h3 className="font-display text-xl font-bold text-stone-100">PERBURUAN DIJEDA</h3>
            <p className="text-xs text-stone-400">
              Pergerakan roh halus dan waktu perburuan dihentikan sementara.
            </p>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  AudioSystem.playButtonClick();
                  engineRef.current?.resume();
                }}
                className="w-full h-12 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-display font-bold text-sm flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>LANJUTKAN</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  AudioSystem.playButtonClick();
                  engineRef.current?.restart();
                }}
                className="w-full h-11 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-medium text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>ULANGI</span>
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="w-full h-11 rounded-xl bg-red-950/60 hover:bg-red-900/60 border border-red-500/30 text-red-200 font-medium text-sm"
              >
                KELUAR KE MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. CAPTURE RESULT MODAL */}
      {gameState.phase === 'CAPTURED_RESULT' && captureResult && (
        <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center px-4">
          <div className="w-full max-w-sm bg-[#121017] border border-amber-500/35 rounded-3xl p-5 space-y-4 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <div className="text-xs font-display tracking-widest text-amber-400">
                {captureResult.isFirstDiscovery ? 'SOSOK BARU TERCATAT!' : 'PENYEGELAN BERHASIL'}
              </div>
              <h3 className="font-display text-2xl font-bold text-stone-100 mt-0.5">
                {captureResult.alienName}
              </h3>
              <div className="text-xs text-stone-400 mt-0.5">
                {RARITY_LABELS_ID[captureResult.rarity] ?? captureResult.rarity} · Waktu{' '}
                {captureResult.captureTimeSec} dtk · Beruntun #{captureResult.streakCount}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 bg-stone-900/80 border border-stone-800 rounded-2xl p-3">
              <div>
                <div className="text-[11px] text-stone-400">Ilmu Diperoleh</div>
                <div className="font-mono-num text-lg font-bold text-emerald-400">
                  +{captureResult.xpEarned}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Koin Diperoleh</div>
                <div className="font-mono-num text-lg font-bold text-amber-300">
                  +{captureResult.coinsEarned}
                </div>
              </div>
            </div>

            {captureResult.leveledUp && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/50 py-2 px-3 text-xs font-display font-bold text-amber-300">
                NAIK TINGKAT! Anda sekarang Tingkat {captureResult.newLevel}
              </div>
            )}

            {captureResult.completedMissions.length > 0 && (
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/35 p-2.5 text-left space-y-1">
                <div className="text-[11px] font-semibold text-emerald-300">Misi Selesai:</div>
                {captureResult.completedMissions.map((m) => (
                  <div key={m.id} className="text-xs text-stone-200">
                    {m.name} (+{m.rewardXp} Ilmu · +{m.rewardCoins} Koin)
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  AudioSystem.playButtonClick();
                  setCaptureResult(null);
                  engineRef.current?.spawnNextAlien();
                }}
                className="w-full h-12 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-display font-bold text-sm"
              >
                BURU HANTU BERIKUTNYA
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="w-full h-11 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium text-sm"
              >
                KEMBALI KE MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. ERROR & FALLBACK RECOVERY OVERLAY */}
      {gameState.phase === 'ERROR' && (
        <div className="absolute inset-0 z-40 bg-[#09080d]/95 flex items-center justify-center px-4">
          <div className="w-full max-w-sm bg-[#121017] border border-red-500/40 rounded-3xl p-5 space-y-4 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-500/15 border border-red-400/50 flex items-center justify-center text-red-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-stone-100">
                {gameState.errorTitle ?? 'Kendala Kamera / AR'}
              </h3>
              <p className="text-xs text-stone-300 mt-1.5 leading-relaxed">
                {gameState.errorMessage ??
                  'Tidak dapat membuka kamera atau pelacakan AR. Pastikan izin kamera aktif dan berjalan melalui HTTPS.'}
              </p>
            </div>

            <div className="space-y-2">
              {gameState.arMode === 'webxr' && (
                <button
                  type="button"
                  onClick={() => launchMode('camera-fallback')}
                  className="w-full h-11 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-display font-bold text-xs"
                >
                  GUNAKAN MODE KAMERA
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.dispose();
                  engineRef.current = null;
                  setGameState(INITIAL_GAME_STATE);
                  void probeDevice();
                }}
                className="w-full h-11 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium text-xs"
              >
                COBA LAGI
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="w-full h-10 rounded-xl text-stone-400 hover:text-stone-200 text-xs"
              >
                Kembali ke Menu Utama
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
