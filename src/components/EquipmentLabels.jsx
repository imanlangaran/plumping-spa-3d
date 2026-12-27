import { useEffect, useRef } from 'react';
import { LABELS } from '../config/story';

/** HTML labels pinned to 3D positions. The engine moves them with transforms (no React state per frame). */
export default function EquipmentLabels({ engine }) {
  const els = useRef([]);
  useEffect(() => {
    if (!engine) return;
    engine.setLabels(LABELS.map((l, i) => ({ el: els.current[i], pos: [l[1], l[2], l[3]] })));
  }, [engine]);
  return (
    <div id="labels" aria-hidden="true">
      {LABELS.map((l, i) => <span key={`${l[0]}-${i}`} ref={(el) => { els.current[i] = el; }} className={l[4] || undefined}>{l[0]}</span>)}
    </div>
  );
}
