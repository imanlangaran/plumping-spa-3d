import { forwardRef } from 'react';
import logoUrl from '../assets/logo.svg';

const faNumber = new Intl.NumberFormat('fa-IR');

/** Caption card for one scroll section; GSAP fades it in and out as the active section changes */
const FocusPanel = forwardRef(function FocusPanel({
  title,
  text,
  hot,
  credit,
  headingId,
  step,
  total,
  onPrev,
  onNext,
  prevLabel = 'قبلی',
  nextLabel = 'بعدی',
  showControls
}, ref) {
  return (
    <article className={`panel${hot ? ' hot' : ''}`} ref={ref} aria-labelledby={headingId}>
      <div className="panel-head">
        <h2 id={headingId}>{title}</h2>
        {step && total ? (
          <span className="panel-step">{faNumber.format(step)} از {faNumber.format(total)}</span>
        ) : null}
      </div>
      <p>{text}</p>
      {showControls && (onPrev || onNext) && (
        <div className="panel-actions">
          <button
            type="button"
            className="panel-nav-btn"
            disabled={!onPrev}
            onClick={onPrev || undefined}
          >
            {prevLabel}
          </button>
          <button
            type="button"
            className="panel-nav-btn"
            disabled={!onNext}
            onClick={onNext || undefined}
          >
            {nextLabel}
          </button>
        </div>
      )}
      {credit && (
        <p className="panel-credit">
          ساخته‌شده توسط <a href="https://imanlangaran.github.io/" target="_blank" rel="noopener noreferrer"><img className="credit-logo" src={logoUrl} alt="" aria-hidden="true" width="24" height="24" />ایمان لنگران طرقبه<span className="sr-only"> (در تب جدید)</span></a>
        </p>
      )}
    </article>
  );
});
export default FocusPanel;
