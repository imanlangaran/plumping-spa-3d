import { useEffect, useState } from 'react';
import { SITE } from '../config/site';

export default function Loader({ value, text, done, reducedMotion = false }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) {
      setGone(false);
      return;
    }
    if (reducedMotion) {
      setGone(true);
      return;
    }
    const t = setTimeout(() => setGone(true), 700); // after the fade-out
    return () => clearTimeout(t);
  }, [done, reducedMotion]);
  if (gone || (done && reducedMotion)) return null;
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  const cleanText = String(text || '').replace(/(?:\.\.\.|…)+$/, '');
  return (
    <div id="ld" className={done ? 'out' : ''} role="status" aria-live="polite" aria-busy={!done} aria-hidden={done}>
      <div className="brand"><i aria-hidden="true" /><span>{SITE.brand}</span></div>
      <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="پیشرفت بارگذاری"><i style={{ width: `${pct}%` }} /></div>
      <small>{cleanText}…</small>
    </div>
  );
}
