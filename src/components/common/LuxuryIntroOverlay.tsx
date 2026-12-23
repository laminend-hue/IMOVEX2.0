import React, { useEffect, useState } from 'react';

const INTRO_SESSION_KEY = 'imovex_luxury_intro_seen_v1';

export const LuxuryIntroOverlay: React.FC = () => {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'done';
    try {
      return sessionStorage.getItem(INTRO_SESSION_KEY) ? 'done' : 'visible';
    } catch {
      return 'visible';
    }
  });

  useEffect(() => {
    if (phase !== 'visible') return;
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }

    const exitTimer = window.setTimeout(() => setPhase('exiting'), 950);
    const doneTimer = window.setTimeout(() => setPhase('done'), 1650);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white px-6 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        phase === 'exiting'
          ? '-translate-y-full opacity-0 pointer-events-none'
          : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center max-w-md">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-white/20 mb-5 animate-luxury-scale shadow-2xl">
          <img
            src="/assets/brand/logo.jpg"
            alt="imovex"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="text-[10px] font-mono uppercase tracking-[0.34em] text-neutral-400 animate-luxury-rise">
          DAKAR · SÉNÉGAL
        </div>

        <div className="w-24 h-px bg-white/35 my-3.5 animate-luxury-line" />

        <div className="font-luxury italic text-2xl sm:text-3xl font-medium tracking-wide text-white animate-luxury-rise-delay-1">
          L&apos;art d&apos;habiter Dakar
        </div>
      </div>
    </div>
  );
};
