import { forwardRef } from 'react';

/** Caption card for one scroll section; GSAP fades it in and out as the active section changes */
const FocusPanel = forwardRef(function FocusPanel({ title, text, hot, children }, ref) {
  return (
    <div className={`panel${hot ? ' hot' : ''}`} ref={ref}>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
});
export default FocusPanel;
