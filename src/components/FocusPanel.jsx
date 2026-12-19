import { forwardRef } from 'react';

/** Caption card for one scroll stop; GSAP fades it in and out */
const FocusPanel = forwardRef(function FocusPanel({ title, text, hot }, ref) {
  return (
    <div className={`panel${hot ? ' hot' : ''}`} ref={ref}>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
});
export default FocusPanel;
