import { useRef } from 'react';
import { useEngine } from './hooks/useEngine';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import Loader from './components/Loader';
import SceneCanvas from './components/SceneCanvas';
import FallbackArt from './components/FallbackArt';
import EquipmentLabels from './components/EquipmentLabels';
import Journey from './components/Journey';
import { SITE } from './config/site';

export default function App() {
  const canvasRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const { engine, status, progress } = useEngine(canvasRef, reducedMotion);
  const cls = [reducedMotion || status === 'failed' ? 'static' : '', status === 'failed' ? 'nogl' : ''].join(' ');

  return (
    <div className={cls}>
      <Loader value={progress.value} text={progress.text} done={status !== 'loading'} />
      <SceneCanvas ref={canvasRef} />
      <FallbackArt />
      <EquipmentLabels engine={engine} />
      <a className="portfolio-link" href={SITE.portfolioUrl} target="_blank" rel="noopener noreferrer">
        <span>{SITE.portfolioLabel}</span><b aria-hidden="true">↗</b>
      </a>
      <Journey engine={engine} canvasRef={canvasRef} reducedMotion={reducedMotion || status === 'failed'} />
    </div>
  );
}
