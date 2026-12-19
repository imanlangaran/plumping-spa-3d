import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CAM, FOCUS, FOCUS_MOVE, FOCUS_HOLD, viewOf } from '../config/story';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true }); // mobile URL bar must not trigger refreshes

/** Magnet radius around each stop, in screens (1 timeline unit = 1 screen of scroll). Raise for a stickier feel. */
const STICK = .45;

const to = (k) => ({ px: k[0], py: k[1], pz: k[2], tx: k[3], ty: k[4], tz: k[5], ease: 'power2.inOut' });

/**
 * Scroll-driven story: top view -> angled -> ground slice -> one stop per FOCUS entry.
 * Tweens the engine's plain objects (view, cut, labelAlpha, glow); the engine renders only what changed.
 */
export function useScrollStory({ engine, journeyRef, cueRef, panelRefs, reducedMotion }) {
  useEffect(() => {
    if (!engine) return;
    if (reducedMotion) { engine.showStaticView(CAM.room); return; }

    const { view: C, cut: CUT, labelAlpha: LB, glow: HL } = engine;
    const ctx = gsap.context(() => {
      const stops = []; // timeline times where each component is fully framed
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: journeyRef.current, start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true,
          // sticky stops: when scrolling ends near a component, ease into the spot where it is fully framed
          snap: {
            snapTo: (p) => {
              const D = tl.duration(), t = p * D;
              let best = -1, bd = Infinity;
              for (const s of stops) { const d = Math.abs(t - s); if (d < bd) { bd = d; best = s; } }
              return best >= 0 && bd < STICK ? best / D : p;
            },
            delay: .12, duration: { min: .25, max: .7 }, ease: 'power2.inOut'
          }
        }
      });
      tl.to(cueRef.current, { autoAlpha: 0, duration: .25 }, 0)
        .to(C, { ...to(CAM.angled), duration: 1 }, 0)
        .to(CUT, { constant: .9, duration: 1.4, ease: 'power1.inOut' }, 1)  // the slice
        .to(C, { ...to(CAM.flow), duration: 2 }, 1);

      let at = 3;
      FOCUS.forEach((f, i) => {
        const mv = f.move ?? FOCUS_MOVE, hd = f.hold ?? FOCUS_HOLD, e = at + mv, out = e + hd, last = i === FOCUS.length - 1;
        const panel = panelRefs.current[i];
        stops.push(e + hd * .4);
        tl.to(C, { ...to(viewOf(f)), duration: mv, ease: 'power3.inOut' }, at);
        // slow push-in and sideways drift while holding, so a stop never feels frozen
        tl.to(C, { ...to(viewOf({ ...f, dist: (f.dist || 6) * .93, az: (f.az ?? 0) - 6 })), ease: 'none', duration: hd }, e);
        gsap.set(panel, { autoAlpha: 0, y: 16 });
        tl.to(panel, { autoAlpha: 1, y: 0, duration: .25, ease: 'power2.out' }, e - .15);
        if (!last) tl.to(panel, { autoAlpha: 0, y: -10, duration: .2 }, out - .1);
        (f.lab || []).forEach((j) => {
          tl.to(LB, { [j]: 1, duration: .25 }, e - .05);
          if (!last) tl.to(LB, { [j]: 0, duration: .2 }, out - .1);
        });
        if (f.hl) {
          tl.to(HL, { [f.hl]: 1, duration: .4 }, e - .1);
          if (!last) tl.to(HL, { [f.hl]: 0, duration: .3 }, out - .1);
        }
        at = out;
      });
      tl.to({}, { duration: .001 }, at - .001);
    }, journeyRef);

    // pause rendering once the story scrolls out of view
    const io = new IntersectionObserver((e) => engine.setVisible(e[0].isIntersecting), { rootMargin: '100px' });
    io.observe(journeyRef.current);
    return () => { io.disconnect(); ctx.revert(); };
  }, [engine, reducedMotion, journeyRef, cueRef, panelRefs]);
}
