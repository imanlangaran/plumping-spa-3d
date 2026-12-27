import { useCallback, useEffect, useState } from 'react';
import { createEngine } from '../three/createEngine';
import { LABELS, PICK_BOXES } from '../config/story';

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('init timeout')), ms))]);

/**
 * Creates the 3D engine on the given canvas and reports loading state.
 * status: 'loading' | 'ready' | 'failed' (no WebGL or init error -> CSS fallback art)
 */
export function useEngine(canvasRef, reducedMotion) {
  const [engine, setEngine] = useState(null);
  const [status, setStatus] = useState('loading');
  const [progress, setProgress] = useState({ value: 0, text: 'در حال آماده‌سازی' });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setStatus('loading');
    setProgress({ value: 0, text: 'در حال آماده‌سازی' });
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let dead = false, eng = null;
    (async () => {
      try {
        eng = createEngine(canvasRef.current, { reducedMotion, labelCount: LABELS.length, pickBoxes: PICK_BOXES });
        await withTimeout(eng.init((value, text) => { if (!dead) setProgress({ value, text }); }), 20000);
        if (dead) return;
        setEngine(eng); setStatus('ready');
      } catch (e) {
        console.warn(e);
        if (!dead) setStatus('failed');
      }
    })();
    return () => { dead = true; if (eng) eng.dispose(); setEngine(null); };
  }, [canvasRef, reducedMotion, attempt]);

  return { engine, status, progress, retry };
}
