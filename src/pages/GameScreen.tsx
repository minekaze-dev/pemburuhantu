import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Cpu,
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
  arMode: 'demo',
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
    } else if (capabilities.cameraSupported && capabilities.isHttps) {
      await launchMode('camera-fallback');
    } else {
      await launchMode('demo');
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
      className="relative w-full h-dvh bg-[#07090d] text-slate-100 overflow-hidden select-none"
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

      {/* 1. AR PREPARATION SCREEN */}
      {gameState.phase === 'PREPARING' && (
        <div className="relative z-30 h-full w-full flex flex-col items-center justify-between px-4 py-6 safe-top safe-bottom overflow-y-auto bg-[#07090d]">
          <div className="w-full max-w-md flex items-center justify-between">
            <button
              type="button"
              onClick={handleExit}
              className="h-11 px-3 rounded-xl bg-slate-900 border border-white/10 flex items-center gap-2 text-sm text-slate-200"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Menu</span>
            </button>
            <span className="text-xs font-display font-semibold text-cyan-300 tracking-wider">
              PERSIAPAN PEMBURU AR
            </span>
          </div>

          <div className="w-full max-w-md bg-[#0d131d] border border-cyan-500/25 rounded-3xl p-5 space-y-4 my-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Kalibrasi Sensor Gaib
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Sistem memeriksa dukungan WebXR AR dan izin kamera smartphone Anda.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300">Koneksi Aman (HTTPS)</span>
                <span
                  className={
                    capabilities?.isHttps ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'
                  }
                >
                  {probing ? 'Memeriksa...' : capabilities?.isHttps ? 'Aktif' : 'Tidak Tersedia'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300">WebXR AR Spasial</span>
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
              <div className="flex items-center justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300">Kamera Belakang</span>
                <span
                  className={
                    capabilities?.cameraSupported
                      ? 'text-cyan-300 font-semibold'
                      : 'text-amber-300 font-semibold'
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
                className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <Camera className="w-4 h-4" />
                <span>
                  {launching
                    ? 'MENGAKTIFKAN...'
                    : capabilities?.webXRSupported
                      ? 'MULAI BERBURU (WEBXR AR)'
                      : 'MULAI BERBURU (KAMERA AR)'}
                </span>
              </button>

              <button
                type="button"
                disabled={launching}
                onClick={() => launchMode('demo')}
                className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 border border-cyan-500/30 font-medium text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <Cpu className="w-4 h-4" />
                <span>MODE DEMO VIRTUAL (TANPA KAMERA)</span>
              </button>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 text-center">
            WebXR berjalan optimal di Chrome Android dengan Layanan AR Google Play.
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
          <div className="w-full max-w-sm bg-[#0d131d] border border-cyan-500/30 rounded-3xl p-5 space-y-4 text-center">
            <h3 className="font-display text-xl font-bold text-white">PERMAINAN DIJEDA</h3>
            <p className="text-xs text-slate-400">
              Pergerakan hantu dan waktu perburuan dihentikan sementara.
            </p>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  AudioSystem.playButtonClick();
                  engineRef.current?.resume();
                }}
                className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2"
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
                className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm flex items-center justify-center gap-2"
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
          <div className="w-full max-w-sm bg-[#0d131d] border border-emerald-500/40 rounded-3xl p-5 space-y-4 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <div className="text-xs font-display tracking-widest text-emerald-400">
                {captureResult.isFirstDiscovery ? 'HANTU BARU DITEMUKAN!' : 'PENYEGELAN BERHASIL'}
              </div>
              <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                {captureResult.alienName}
              </h3>
              <div className="text-xs text-slate-400 mt-0.5">
                {RARITY_LABELS_ID[captureResult.rarity] ?? captureResult.rarity} · Waktu{' '}
                {captureResult.captureTimeSec} dtk · Beruntun #{captureResult.streakCount}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 bg-slate-900/80 border border-white/10 rounded-2xl p-3">
              <div>
                <div className="text-[11px] text-slate-400">XP Diperoleh</div>
                <div className="font-mono-num text-lg font-bold text-cyan-300">
                  +{captureResult.xpEarned}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Koin Diperoleh</div>
                <div className="font-mono-num text-lg font-bold text-amber-300">
                  +{captureResult.coinsEarned}
                </div>
              </div>
            </div>

            {captureResult.leveledUp && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/50 py-2 px-3 text-xs font-display font-bold text-emerald-300">
                NAIK LEVEL! Anda sekarang Level {captureResult.newLevel}
              </div>
            )}

            {captureResult.completedMissions.length > 0 && (
              <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-2.5 text-left space-y-1">
                <div className="text-[11px] font-semibold text-cyan-300">Misi Selesai:</div>
                {captureResult.completedMissions.map((m) => (
                  <div key={m.id} className="text-xs text-slate-200">
                    {m.name} (+{m.rewardXp} XP · +{m.rewardCoins} Koin)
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
                className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm"
              >
                BURU HANTU BERIKUTNYA
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm"
              >
                KEMBALI KE MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. ERROR & FALLBACK RECOVERY OVERLAY */}
      {gameState.phase === 'ERROR' && (
        <div className="absolute inset-0 z-40 bg-[#07090d]/95 flex items-center justify-center px-4">
          <div className="w-full max-w-sm bg-[#0d131d] border border-red-500/40 rounded-3xl p-5 space-y-4 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-500/15 border border-red-400/50 flex items-center justify-center text-red-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                {gameState.errorTitle ?? 'Kendala Sistem AR'}
              </h3>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                {gameState.errorMessage ??
                  'Tidak dapat memulai kamera atau WebXR. Anda tetap dapat bermain melalui Mode Demo Virtual.'}
              </p>
            </div>

            <div className="space-y-2">
              {gameState.arMode === 'webxr' && (
                <button
                  type="button"
                  onClick={() => launchMode('camera-fallback')}
                  className="w-full h-11 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-xs"
                >
                  GUNAKAN MODE KAMERA
                </button>
              )}
              <button
                type="button"
                onClick={() => launchMode('demo')}
                className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs"
              >
                MAIN DI MODE DEMO VIRTUAL
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.dispose();
                  engineRef.current = null;
                  setGameState(INITIAL_GAME_STATE);
                  void probeDevice();
                }}
                className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs"
              >
                COBA LAGI
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="w-full h-10 rounded-xl text-slate-400 hover:text-slate-200 text-xs"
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
