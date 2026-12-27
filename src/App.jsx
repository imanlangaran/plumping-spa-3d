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
  const { engine, status, progress, retry } = useEngine(canvasRef, reducedMotion);
  const cls = [
    status === 'loading' ? 'is-loading' : '',
    reducedMotion || status === 'failed' ? 'static' : '',
    status === 'failed' ? 'nogl' : ''
  ].filter(Boolean).join(' ');

  return (
    <div className={cls || undefined}>
      <a className="skip-link" href="#story">رفتن به محتوا</a>
      <Loader value={progress.value} text={progress.text} done={status !== 'loading'} reducedMotion={reducedMotion} />
      <SceneCanvas ref={canvasRef} />
      <FallbackArt />
      {status === 'failed' && (
        <div className="nogl-notice" role="alert">
          <span>نمایش سه‌بعدی در دسترس نیست یا زمان بارگذاری آن تمام شد؛ راهنمای تصویری نمایش داده می‌شود.</span>
          <button type="button" onClick={retry}>تلاش مجدد</button>
        </div>
      )}
      <EquipmentLabels engine={engine} />
      <Journey engine={engine} canvasRef={canvasRef} reducedMotion={reducedMotion || status === 'failed'} />
      <footer className="site-footer">
        <span>ساخته‌شده توسط</span>{' '}
        <a href="https://imanlangaran.github.io/" target="_blank" rel="noopener noreferrer"><img className="credit-logo" src={logoUrl} alt="" aria-hidden="true" width="24" height="24" />ایمان لنگران طرقبه<span className="sr-only"> (در تب جدید)</span></a>
      </footer>
    </div>
  );
}
