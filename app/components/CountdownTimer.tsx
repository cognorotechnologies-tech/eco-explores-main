'use client';

import { useEffect, useState } from 'react';

function calcRemaining(deadline: string) {
  const diff = Math.max(0, new Date(deadline).getTime() - Date.now());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    mins: Math.floor((diff % 3600000) / 60000),
    secs: Math.floor((diff % 60000) / 1000),
    expired: diff <= 0,
  };
}

export function CountdownTimer({ deadline }: { deadline: string }) {
  const [t, setT] = useState<null | ReturnType<typeof calcRemaining>>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setT(calcRemaining(deadline));
    const id = setInterval(() => setT(calcRemaining(deadline)), 1000);
    return () => clearInterval(id);
  }, [deadline]);

  // Only render after client-side mount to prevent hydration mismatch
  if (!mounted || !t) return null;

  if (t.expired) return null;

  const boxes: [number, string][] = [
    [t.days, 'Days'],
    [t.hours, 'Hours'],
    [t.mins, 'Mins'],
    [t.secs, 'Secs'],
  ];

  return (
    <div className="mt-8 flex justify-center gap-3 sm:gap-4">
      {boxes.map(([val, lbl]) => (
        <div key={lbl} className="countdown-box">
          <div className="font-display text-3xl sm:text-4xl text-white tabular-nums">{String(val).padStart(2, '0')}</div>
          <div className="mt-1.5 font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-white/60">{lbl}</div>
        </div>
      ))}
    </div>
  );
}
