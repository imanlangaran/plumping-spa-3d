import { useRef } from 'react';
import logoUrl from './assets/logo.svg';
import { useEngine } from './hooks/useEngine';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import Loader from './components/Loader';
import SceneCanvas from './components/SceneCanvas';
import FallbackArt from './components/FallbackArt';
import EquipmentLabels from './components/EquipmentLabels';
import Journey from './components/Journey';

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
      <Journey engine={engine} canvasRef={canvasRef} reducedMotion={reducedMotion || status === 'failed'} />
      <footer className="site-footer">
        <span>ساخته‌شده توسط</span>{' '}
        <a href="https://imanlangaran.github.io/" target="_blank" rel="noopener"><img className="credit-logo" src={logoUrl} alt="" aria-hidden="true" width="24" height="24" />ایمان لنگران طرقبه</a>
      </footer>
    </div>
  );
}
