import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Briefcase,
  Flame,
  Moon,
  ScrollText,
  SlidersHorizontal,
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
  const mistCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [featuredIndex, setFeaturedIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setFeaturedIndex((prev) => (prev + 1) % ALIEN_ORDER.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, []);

  // Floating nocturnal embers & mist fireflies backdrop
  useEffect(() => {
    const canvas = mistCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const embers = Array.from({ length: 55 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 1.9,
      speedY: 0.16 + Math.random() * 0.36,
      drift: (Math.random() - 0.5) * 0.25,
      alpha: 0.18 + Math.random() * 0.5,
      warm: idx % 3 !== 0,
    }));

    let rafId = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const e of embers) {
        if (!prefersReduced) {
          e.y -= e.speedY;
          e.x += e.drift;
          if (e.y < -8) {
            e.y = height + 8;
            e.x = Math.random() * width;
          }
          if (e.x < 0) e.x = width;
          if (e.x > width) e.x = 0;
        }
        ctx.fillStyle = e.warm
          ? `rgba(245, 158, 11, ${e.alpha})`
          : `rgba(214, 211, 209, ${e.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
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
    <div className="relative min-h-dvh w-full bg-[#09080d] text-stone-100 overflow-x-hidden flex flex-col items-center">
      {/* Nocturnal embers & moonlight mist backdrop */}
      <canvas
        ref={mistCanvasRef}
        className="fixed inset-0 w-full h-full pointer-events-none opacity-80"
      />
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 22%, rgba(180, 83, 9, 0.14), rgba(18, 15, 24, 0.78) 45%, rgba(9, 8, 13, 0.98) 80%)',
        }}
      />

      <main className="relative z-10 w-full max-w-md md:max-w-2xl flex-1 flex flex-col justify-between px-4 py-5 safe-top safe-bottom">
        {/* Mystical Crest Header */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center pt-1"
        >
          <div className="inline-flex items-center gap-2 text-xs text-amber-400/90 font-medium tracking-widest">
            <Moon className="w-3.5 h-3.5" />
            <span>Penjaga Batas Alam Gaib</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-stone-100 mt-1.5">
            PEMBURU <span className="text-amber-400">HANTU</span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            Dunia Gaib Lebih Dekat Dari Yang Kamu Kira.
          </p>
        </motion.header>

        {/* 3D Ghost Specimen Sanctuary + Hunter Stats */}
        <motion.section
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="my-3 flex flex-col items-center"
        >
          <div className="relative w-full h-52 sm:h-60 rounded-3xl bg-[#121017]/85 border border-amber-500/20 overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
            {/* Soft moonlight halo behind specimen */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(217, 119, 6, 0.09), rgba(20, 18, 28, 0.2) 55%, transparent 80%)',
              }}
            />
            <AlienPreview3D alienType={featuredType} interactive />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs pointer-events-none">
              <span className="font-display font-semibold text-stone-100 tracking-wide">
                {featuredSpecies.name}
              </span>
              <span className="text-stone-400">
                {RARITY_LABELS_ID[featuredSpecies.rarity] ?? featuredSpecies.rarity} · Tingkat{' '}
                {featuredSpecies.difficultyLabel}
              </span>
            </div>
          </div>

          <div className="w-full mt-3 grid grid-cols-4 divide-x divide-stone-800 bg-[#121017]/90 border border-stone-800 rounded-2xl py-2.5 text-center">
            <div>
              <div className="text-[11px] text-stone-400">Tingkat</div>
              <div className="font-mono-num text-base font-bold text-amber-400">
                {saveData.player.level}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-stone-400">Ilmu</div>
              <div className="font-mono-num text-base font-bold text-stone-200">
                {saveData.player.xp}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-stone-400">Tersegel</div>
              <div className="font-mono-num text-base font-bold text-emerald-400">
                {saveData.player.totalCaptures}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-stone-400">Koin</div>
              <div className="font-mono-num text-base font-bold text-amber-300">
                {saveData.player.coins}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Classical Mystical Navigation Actions */}
        <motion.nav
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14 }}
          className="flex flex-col gap-2.5"
        >
          <button
            type="button"
            onClick={() => handleNav('game')}
            className="w-full h-14 rounded-2xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-display font-bold text-base tracking-wider flex items-center justify-center gap-2.5 shadow-[0_8px_24px_rgba(217,119,6,0.28)] active:scale-[0.98] transition-transform"
          >
            <Flame className="w-5 h-5 fill-current" />
            <span>MULAI BERBURU</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleNav('missions')}
              className="h-13 rounded-2xl bg-[#14121a] hover:bg-[#1c1924] border border-amber-500/20 text-stone-100 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform px-3"
            >
              <ScrollText className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">Misi ({activeMissionsCount})</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('collection')}
              className="h-13 rounded-2xl bg-[#14121a] hover:bg-[#1c1924] border border-amber-500/20 text-stone-100 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform px-3"
            >
              <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">Kitab Hantu</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('inventory')}
              className="h-13 rounded-2xl bg-[#14121a] hover:bg-[#1c1924] border border-stone-800 text-stone-100 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform px-3"
            >
              <Briefcase className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate">Peralatan</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="h-13 rounded-2xl bg-[#14121a] hover:bg-[#1c1924] border border-stone-800 text-stone-100 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform px-3"
            >
              <SlidersHorizontal className="w-4 h-4 text-stone-300 shrink-0" />
              <span className="truncate">Pengaturan</span>
            </button>
          </div>
        </motion.nav>
      </main>
    </div>
  );
}
