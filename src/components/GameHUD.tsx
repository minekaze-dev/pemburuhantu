import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Compass,
  Pause,
  ShieldAlert,
} from 'lucide-react';
import type { GameState, Mission, Player } from '../types/game';
import { AlienInfo } from './AlienInfo';
import { CaptureButton } from './CaptureButton';
import { Crosshair } from './Crosshair';
import { Radar } from './Radar';
import { ScannerButton } from './ScannerButton';

interface GameHUDProps {
  gameState: GameState;
  player: Player;
  maxScanCooldown: number;
  missionBanner: Mission | null;
  onPause: () => void;
  onScan: () => void;
  onCaptureStart: () => void;
  onCaptureEnd: () => void;
  onPlaceAlien: () => void;
  onVirtualMove: (forward: number, strafe: number) => void;
  onEnableGyro: () => void;
}

export function GameHUD({
  gameState,
  player,
  maxScanCooldown,
  missionBanner,
  onPause,
  onScan,
  onCaptureStart,
  onCaptureEnd,
  onPlaceAlien,
  onVirtualMove,
  onEnableGyro,
}: GameHUDProps) {
  const [scanPulseKey, setScanPulseKey] = useState(0);
  const [showSafetyBanner, setShowSafetyBanner] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSafetyBanner(false), 6500);
    return () => window.clearTimeout(timer);
  }, []);

  const handleScanClick = () => {
    setScanPulseKey((k) => k + 1);
    onScan();
  };

  const bearingDeg = gameState.radarTarget
    ? (gameState.radarTarget.bearingRad * 180) / Math.PI
    : 0;
  const isTargetOffScreen = gameState.phase === 'HUNTING' && Math.abs(bearingDeg) > 28;
  const xpRatio = Math.min(100, Math.round((player.xp / player.xpToNextLevel) * 100));

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between pointer-events-none select-none safe-top safe-bottom px-3">
      {/* Scan wave animation overlay */}
      {scanPulseKey > 0 && (
        <div
          key={scanPulseKey}
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border-2 border-cyan-400/80 pointer-events-none animate-scan-wave"
        />
      )}

      {/* TOP HUD */}
      <div className="flex items-start justify-between gap-2 pt-1">
        {/* Player Level & Mode label */}
        <div className="pointer-events-auto bg-[#100e16]/85 border border-amber-500/20 rounded-xl px-3 py-2 min-w-[116px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-display font-bold text-amber-400">
              TKT {player.level}
            </span>
            <span className="text-[11px] font-mono-num text-stone-300">
              {player.xp}/{player.xpToNextLevel}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${xpRatio}%` }}
            />
          </div>
          {gameState.arMode !== 'webxr' && (
            <div className="mt-1.5 text-[10px] font-mono-num tracking-wider text-amber-300">
              {gameState.arMode === 'camera-fallback' ? 'MODE KAMERA' : 'ALAM MALAM'}
            </div>
          )}
        </div>

        {/* Circular Radar */}
        <div className="shrink-0">
          <Radar target={gameState.radarTarget} />
        </div>

        {/* Pause & Gyro controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={onPause}
            className="w-11 h-11 rounded-xl bg-[#100e16]/85 border border-stone-700/80 flex items-center justify-center text-stone-100 hover:bg-stone-800 active:scale-95 transition-transform"
            aria-label="Jeda Permainan"
          >
            <Pause className="w-5 h-5" />
          </button>
          {gameState.arMode !== 'webxr' && (
            <button
              type="button"
              onClick={onEnableGyro}
              className="w-11 h-11 rounded-xl bg-[#100e16]/85 border border-amber-500/30 flex items-center justify-center text-amber-300 hover:bg-stone-800 active:scale-95 transition-transform"
              title="Aktifkan Sensor Orientasi"
              aria-label="Aktifkan Giroskop"
            >
              <Compass className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* MIDDLE VIEWPORT: Notices, Placement prompt, or Crosshair */}
      <div className="relative flex-1 flex flex-col items-center justify-center">
        {/* Safety notice */}
        {showSafetyBanner && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 max-w-[320px] w-full bg-amber-950/90 border border-amber-500/45 rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] text-amber-100 shadow-lg">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Perhatikan kondisi sekitar Anda. Jangan berlari atau melangkah di tempat berbahaya saat berburu.</span>
          </div>
        )}

        {/* Mission completed toast */}
        {missionBanner && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 bg-emerald-950/90 border border-emerald-400/60 rounded-xl px-3.5 py-2 text-xs text-emerald-100 shadow-lg text-center">
            <div className="font-display font-bold text-emerald-300">Misi Selesai: {missionBanner.name}</div>
            <div className="text-[11px] text-emerald-200">
              +{missionBanner.rewardXp} Ilmu · +{missionBanner.rewardCoins} Koin
            </div>
          </div>
        )}

        {/* Scan result callout */}
        {gameState.scanResult && Date.now() - gameState.scanResult.timestamp < 5200 && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-[#100e16]/90 border border-amber-500/45 rounded-xl px-3.5 py-2 text-center shadow-lg">
            <div className="text-xs font-display font-bold text-amber-300">
              {gameState.scanResult.alienName}
            </div>
            <div className="text-[11px] text-stone-200">
              {gameState.scanResult.directionLabel} ({gameState.scanResult.distance.toFixed(1)}m) · Tingkat{' '}
              {gameState.scanResult.difficultyLabel}
            </div>
          </div>
        )}

        {gameState.phase === 'PLACING' && (
          <div className="pointer-events-auto flex flex-col items-center text-center max-w-[300px] bg-[#100e16]/88 border border-amber-500/35 rounded-2xl p-4 shadow-xl">
            <div className="text-sm font-display font-bold text-amber-300">
              {gameState.arMode === 'webxr'
                ? gameState.surfaceDetected
                  ? 'Ruangan Terdeteksi'
                  : 'Mengarahkan Kamera ke Lantai...'
                : 'Memindai Sekitar...'}
            </div>
            <p className="text-xs text-stone-300 mt-1">
              {gameState.arMode === 'webxr'
                ? 'Arahkan kamera ke lantai untuk memindai ruangan, lalu ketuk tombol di bawah agar hantu muncul secara acak di sekitar Anda.'
                : 'Ketuk tombol di bawah agar hantu muncul secara acak di sekitar Anda.'}
            </p>
            <button
              type="button"
              onClick={onPlaceAlien}
              className="mt-3 w-full h-11 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-display font-bold text-sm tracking-wide active:scale-95 transition-transform"
            >
              MULAI PERBURUAN
            </button>
          </div>
        )}

        {gameState.phase === 'HUNTING' && (
          <>
            <Crosshair
              isLocked={gameState.isCrosshairOnTarget}
              inRange={gameState.inCaptureRange}
              isCapturing={gameState.isCapturing}
              captureProgress={gameState.captureProgress}
            />

            {/* Off-screen direction arrow indicator */}
            {isTargetOffScreen && (
              <div
                className={`mt-4 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#070b12]/85 border border-amber-400/50 text-xs font-medium text-amber-200 ${
                  bearingDeg > 0 ? 'self-end mr-2' : 'self-start ml-2'
                }`}
              >
                {bearingDeg < 0 && <ArrowLeft className="w-4 h-4 text-amber-400" />}
                <span>
                  {bearingDeg > 0 ? 'Putar Kanan' : 'Putar Kiri'} ({Math.abs(Math.round(bearingDeg))}°)
                </span>
                {bearingDeg > 0 && <ArrowRight className="w-4 h-4 text-amber-400" />}
              </div>
            )}

            {/* Range warning when too far */}
            {!gameState.inCaptureRange && gameState.activeAlien && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-300 bg-[#070b12]/75 px-2.5 py-1 rounded-lg border border-amber-500/30">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>
                  {gameState.arMode === 'webxr'
                    ? 'Dekati hantu perlahan untuk menyegelnya'
                    : 'Gunakan tombol arah di kiri bawah untuk mengejar hantu'}
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* BOTTOM ACTION DECK */}
      <div className="flex flex-col gap-2 pb-4 sm:pb-2">
        {gameState.phase === 'HUNTING' && (
          <div className="pointer-events-auto">
            <AlienInfo alien={gameState.activeAlien} scanResult={gameState.scanResult} />
          </div>
        )}

        <div className="flex items-end justify-between gap-2 pointer-events-auto">
          {/* Left slot: Virtual chase pad in Fallback/Demo mode, or Scanner in WebXR */}
          {gameState.arMode !== 'webxr' ? (
            <div className="grid grid-cols-3 gap-1 w-[124px] bg-[#070b12]/75 border border-white/10 p-1.5 rounded-2xl">
              <div />
              <button
                type="button"
                onPointerDown={() => onVirtualMove(1, 0)}
                onPointerUp={() => onVirtualMove(0, 0)}
                onPointerLeave={() => onVirtualMove(0, 0)}
                onPointerCancel={() => onVirtualMove(0, 0)}
                className="h-9 rounded-lg bg-slate-800/90 active:bg-cyan-500/40 flex items-center justify-center text-slate-100 touch-none"
                aria-label="Maju mengejar"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => onVirtualMove(0, -1)}
                onPointerUp={() => onVirtualMove(0, 0)}
                onPointerLeave={() => onVirtualMove(0, 0)}
                onPointerCancel={() => onVirtualMove(0, 0)}
                className="h-9 rounded-lg bg-slate-800/90 active:bg-cyan-500/40 flex items-center justify-center text-slate-100 touch-none"
                aria-label="Geser kiri"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onPointerDown={() => onVirtualMove(-1, 0)}
                onPointerUp={() => onVirtualMove(0, 0)}
                onPointerLeave={() => onVirtualMove(0, 0)}
                onPointerCancel={() => onVirtualMove(0, 0)}
                className="h-9 rounded-lg bg-slate-800/90 active:bg-cyan-500/40 flex items-center justify-center text-slate-100 touch-none"
                aria-label="Mundur"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onPointerDown={() => onVirtualMove(0, 1)}
                onPointerUp={() => onVirtualMove(0, 0)}
                onPointerLeave={() => onVirtualMove(0, 0)}
                onPointerCancel={() => onVirtualMove(0, 0)}
                className="h-9 rounded-lg bg-slate-800/90 active:bg-cyan-500/40 flex items-center justify-center text-slate-100 touch-none"
                aria-label="Geser kanan"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="w-16" />
          )}

          {/* Center Capture Beam Button (elevated for mobile thumb reach) */}
          <div className="mb-7 sm:mb-2">
            <CaptureButton
              disabled={gameState.phase !== 'HUNTING'}
              isLocked={gameState.isCrosshairOnTarget}
              inRange={gameState.inCaptureRange}
              isCapturing={gameState.isCapturing}
              progress={gameState.captureProgress}
              onHoldStart={onCaptureStart}
              onHoldEnd={onCaptureEnd}
            />
          </div>

          {/* Right Scanner Button */}
          <ScannerButton
            cooldownRemaining={gameState.scanCooldownRemaining}
            maxCooldown={maxScanCooldown}
            disabled={gameState.phase !== 'HUNTING'}
            onScan={handleScanClick}
          />
        </div>
      </div>
    </div>
  );
}
