import { forwardRef } from 'react';
import logoUrl from '../assets/logo.svg';

/** Caption card for one scroll section; GSAP fades it in and out as the active section changes */
const FocusPanel = forwardRef(function FocusPanel({ title, text, hot, credit }, ref) {
  return (
    <div className={`panel${hot ? ' hot' : ''}`} ref={ref}>
      <h3>{title}</h3>
      <p>{text}</p>
      {credit && (
        <p className="panel-credit">
          ساخته‌شده توسط <a href="https://imanlangaran.github.io/" target="_blank" rel="noopener"><img className="credit-logo" src={logoUrl} alt="" aria-hidden="true" width="24" height="24" />ایمان لنگران طرقبه</a>
        </p>
      )}
    </div>
  );
});
export default FocusPanel;
