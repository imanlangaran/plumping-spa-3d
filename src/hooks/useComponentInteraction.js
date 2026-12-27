import { useEffect, useRef } from 'react';

/**
 * Handles pointer clicks and hover cursor on the WebGL canvas.
 * Taps only select when the pointer barely moved, so touch scrolling never triggers navigation.
 */
export function useComponentInteraction({ engine, canvasRef, onSelect, onHover, enabled = true }) {
  const selectRef = useRef(onSelect);
  const hoverRef = useRef(onHover);
  useEffect(() => { selectRef.current = onSelect; }, [onSelect]);
  useEffect(() => { hoverRef.current = onHover; }, [onHover]);

  useEffect(() => {
    const canvas = canvasRef && canvasRef.current;
    if (!engine || !canvas || !enabled) return;

    let down = null;
    let raf = 0;
    let hoverX = 0, hoverY = 0;
    let lastHover = null;

    const setHoverState = (id) => {
      const next = id || null;
      if (next === lastHover) return;
      lastHover = next;
      engine.setHover?.(next);
      hoverRef.current?.(next);
    };

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch') {
        setHoverState(null);
      } else if (e.button !== undefined && e.button !== 0) {
        return;
      }
      down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };

    const onPointerUp = (e) => {
      if (!down || (e.pointerId !== undefined && down.id !== e.pointerId)) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down = null;
      if (Math.hypot(dx, dy) > 8) return;
      const id = engine.pick(e.clientX, e.clientY);
      if (id && selectRef.current) selectRef.current(id);
    };

    const onPointerCancel = () => { down = null; };

    const runHoverPick = () => {
      raf = 0;
      if (!engine || !canvas.isConnected) return;
      const id = engine.pick(hoverX, hoverY);
      canvas.style.cursor = id ? 'pointer' : '';
      setHoverState(id);
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      hoverX = e.clientX; hoverY = e.clientY;
      if (!raf) raf = requestAnimationFrame(runHoverPick);
    };

    const onPointerLeave = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      canvas.style.cursor = '';
      setHoverState(null);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      canvas.style.cursor = '';
      setHoverState(null);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [engine, canvasRef, enabled]);
}
