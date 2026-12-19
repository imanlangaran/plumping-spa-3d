import { forwardRef } from 'react';

/** The single WebGL canvas. The 3D engine owns it; React never re-renders it. */
const SceneCanvas = forwardRef(function SceneCanvas(_, ref) {
  return <canvas id="c" ref={ref} aria-hidden="true" />;
});
export default SceneCanvas;
