import { useEffect, useState } from 'react';
import { SITE } from '../config/site';

export default function Loader({ value, text, done }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 700); // after the fade-out
    return () => clearTimeout(t);
  }, [done]);
  if (gone) return null;
  return (
    <div id="ld" className={done ? 'out' : ''} role="status" aria-live="polite">
      <div className="brand"><i /><span>{SITE.brand}</span></div>
      <div className="bar"><i style={{ width: `${Math.round(value * 100)}%` }} /></div>
      <small>{text}…</small>
    </div>
  );
}
