import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Backpack,
  Database,
  Ghost,
  Play,
  Settings as SettingsIcon,
  Target,
} from 'lucide-react';
import { AlienPreview3D } from '../components/AlienPreview3D';
import { AudioSystem } from '../game/AudioSystem';
import { ALIEN_ORDER, ALIEN_SPECIES, RARITY_LABELS_ID } from '../storage/SaveManager';
import type { AlienType, PageRoute, SaveData } from '../types/game';

interface MainMenuProps {
  saveData: SaveData;
  onNavigate: (page: PageRoute) => void;
}

export function MainMenu({ saveData, onNavigate }: MainMenuProps) {
  const spaceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [featuredIndex, setFeaturedIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setFeaturedIndex((prev) => (prev + 1) % ALIEN_ORDER.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, []);

  // Subtle animated nocturnal spirit particles backdrop
  useEffect(() => {
    const canvas = spaceCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const wisps = Array.from({ length: 75 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.8,
      speed: 0.14 + Math.random() * 0.42,
      alpha: 0.2 + Math.random() * 0.6,
    }));

    let rafId = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of wisps) {
        if (!prefersReduced) {
          s.y -= s.speed;
          if (s.y < 0) {
            s.y = height;
            s.x = Math.random() * width;
          }
        }
        ctx.fillStyle = `rgba(103, 232, 249, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      if (prefersReduced) draw();
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const featuredType: AlienType = ALIEN_ORDER[featuredIndex];
  const featuredSpecies = ALIEN_SPECIES[featuredType];
  const activeMissionsCount = saveData.missions.filter((m) => !m.completed).length;

  const handleNav = (page: PageRoute) => {
    AudioSystem.unlock();
    AudioSystem.playButtonClick();
    onNavigate(page);
  };

  return (
    <div className="relative min-h-dvh w-full bg-[#07090d] text-slate-100 overflow-x-hidden flex flex-col items-center">
      {/* Nocturnal mist & wisps backdrop */}
      <canvas
        ref={spaceCanvasRef}
        className="fixed inset-0 w-full h-full pointer-events-none opacity-75"
      />
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(6, 182, 212, 0.14), rgba(7, 9, 13, 0.94) 65%)',
        }}
      />

      <main className="relative z-10 w-full max-w-md md:max-w-2xl flex-1 flex flex-col justify-between px-4 py-5 safe-top safe-bottom">
        {/* Brand Header */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="text-center pt-1"
        >
          <div className="inline-flex items-center gap-2 text-xs text-cyan-300/90 font-medium tracking-widest">
            <Ghost className="w-3.5 h-3.5" />
            <span>EKSPEDISI PARANORMAL AR</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mt-1">
            PEMBURU <span className="text-emerald-400">HANTU</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Dunia Gaib Lebih Dekat Dari Yang Kamu Kira.
          </p>
        </motion.header>

        {/* 3D Ghost Showcase + Player Telemetry */}
        <motion.section
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="my-3 flex flex-col items-center"
        >
          <div className="relative w-full h-52 sm:h-60 rounded-3xl bg-[#0c111a]/75 border border-cyan-500/20 overflow-hidden">
            <AlienPreview3D alienType={featuredType} interactive />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs pointer-events-none">
              <span className="font-display font-semibold text-white">
                {featuredSpecies.name}
              </span>
              <span className="text-slate-400">
                {RARITY_LABELS_ID[featuredSpecies.rarity] ?? featuredSpecies.rarity} · Tingkat{' '}
                {featuredSpecies.difficultyLabel}
              </span>
            </div>
          </div>

          <div className="w-full mt-3 grid grid-cols-4 divide-x divide-slate-800/80 bg-[#0c111a]/80 border border-white/10 rounded-2xl py-2.5 text-center">
            <div>
              <div className="text-[11px] text-slate-400">Level</div>
              <div className="font-mono-num text-base font-bold text-emerald-400">
                {saveData.player.level}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Total XP</div>
              <div className="font-mono-num text-base font-bold text-cyan-300">
                {saveData.player.xp}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Tertangkap</div>
              <div className="font-mono-num text-base font-bold text-white">
                {saveData.player.totalCaptures}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Koin</div>
              <div className="font-mono-num text-base font-bold text-amber-300">
                {saveData.player.coins}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Primary Navigation Actions */}
        <motion.nav
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14 }}
          className="flex flex-col gap-2.5"
        >
          <button
            type="button"
            onClick={() => handleNav('game')}
            className="w-full h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-base tracking-wide flex items-center justify-center gap-2.5 shadow-[0_0_24px_rgba(34,197,94,0.28)] active:scale-[0.98] transition-transform"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>BERBURU AR</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleNav('missions')}
              className="h-13 rounded-2xl bg-[#0e1520] hover:bg-[#141e2e] border border-cyan-500/25 text-slate-100 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform px-3"
            >
              <Target className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">MISI ({activeMissionsCount})</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('collection')}
              className="h-13 rounded-2xl bg-[#0e1520] hover:bg-[#141e2e] border border-cyan-500/25 text-slate-100 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform px-3"
            >
              <Database className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">KOLEKSI HANTU</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('inventory')}
              className="h-13 rounded-2xl bg-[#0e1520] hover:bg-[#141e2e] border border-white/10 text-slate-100 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform px-3"
            >
              <Backpack className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">PERALATAN</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="h-13 rounded-2xl bg-[#0e1520] hover:bg-[#141e2e] border border-white/10 text-slate-100 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform px-3"
            >
              <SettingsIcon className="w-4 h-4 text-slate-300 shrink-0" />
              <span className="truncate">PENGATURAN</span>
            </button>
          </div>
        </motion.nav>
      </main>
    </div>
  );
}
