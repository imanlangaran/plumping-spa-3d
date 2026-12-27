import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { CAM, SECTIONS } from '../config/story';
import { createCameraController } from '../three/cameraController';
import { resolveCamera } from '../three/framing';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
ScrollTrigger.config({ ignoreMobileResize: true }); // mobile URL bar must not trigger refreshes

const CAMERA_DURATION = 1.05;
const CAMERA_EASE = 'power3.inOut';

/** Snap magnet radius around a section rest position, as a fraction of the viewport height. */
const SNAP_RADIUS = .4;
/** Small moves in a direction away from a rest position let the user scroll freely instead of snapping back. */
const SNAP_ESCAPE = 14;
const SCROLL_KEYS = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ']);

const scrollY = () => window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
const viewportHeight = () => window.innerHeight || document.documentElement.clientHeight || 1;
const viewportAspect = () => (window.innerWidth || document.documentElement.clientWidth || 1) / viewportHeight();
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Document-space top of a non-sticky element (sticky elements report their stuck offsetTop). */
const docTop = (el) => el.getBoundingClientRect().top + scrollY();

const sectionIndexFromHash = () => {
  try {
    const raw = (window.location.hash || '').replace(/^#/, '').trim();
    if (!raw) return -1;
    const normalized = raw.startsWith('section-') ? raw.slice(8) : raw;
    return SECTIONS.findIndex((s) => s.id === normalized || `section-${s.id}` === raw);
  } catch {
    return -1;
  }
};

const syncHash = (section) => {
  if (!section) return;
  try {
    const isIntro = section.id === 'intro';
    const target = isIntro
      ? window.location.pathname + window.location.search
      : `#${section.id}`;
    const current = isIntro
      ? (window.location.hash ? window.location.pathname + window.location.search + window.location.hash : target)
      : window.location.hash;
    if (current !== target) {
      window.history.replaceState(null, '', target);
    }
  } catch {
    // Ignore restricted history environments.
  }
};

/**
 * Scroll-driven story and navigation state.
 * Sticky sections are laid out as overlapping sticky panels; one ScrollTrigger tracks which
 * section owns the viewport. Scroll changes, nav clicks and 3D component picks all call the same
 * activate()/camera-controller path so active component, active section, panel, labels and camera
 * can never diverge.
 */
export function useScrollStory({ engine, journeyRef, cueRef, sectionRefs, panelRefs, reducedMotion }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lastSource, setLastSource] = useState('init');
  const navRef = useRef({ navigate: null });
  const navigateTo = useCallback((index, opts = {}) => {
    if (navRef.current.navigate) navRef.current.navigate(index, opts);
  }, []);

  useEffect(() => {
    if (!engine) return;
    if (reducedMotion) {
      engine.showStaticView(resolveCamera(CAM.room, viewportAspect()));
      navRef.current.navigate = null;
      return;
    }

    const controller = createCameraController(engine);
    const { cut, glow, labelAlpha } = engine;
    const sections = sectionRefs.current;
    const panels = panelRefs.current;

    const state = {
      active: -1,
      geometry: null,
      programmatic: false,
      programmaticTween: null,
    };
    let trigger = null;
    let disposed = false;

    /* ---------- section geometry & snapping ---------- */
    const measure = () => {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - viewportHeight());
      // Each section is a tall flow wrapper containing a sticky viewport-sized pin. Derive flow
      // positions from the non-sticky story container plus each section's stable wrapper height.
      const parent = sections[0] ? sections[0].parentElement : null;
      let cursor = parent ? docTop(parent) : 0;
      const starts = [], rests = [];
      sections.forEach((el, i) => {
        starts[i] = cursor;
        const height = el ? el.offsetHeight : viewportHeight();
        const holdPx = Math.max(0, height - viewportHeight());
        // Intro rests at the top (initial view); later sections rest in the middle of their hold.
        rests[i] = SECTIONS[i] && SECTIONS[i].id === 'intro' ? cursor : cursor + holdPx * .5;
        cursor += height;
      });
      return { maxScroll, starts, rests };
    };

    const sectionIndexAt = (y) => {
      const g = state.geometry;
      if (!g) return 0;
      let idx = 0;
      for (let i = 0; i < g.starts.length; i++) {
        if (y + 1 >= g.starts[i]) idx = i; else break;
      }
      return idx;
    };

    /* ---------- visuals (panels, nav cue, glow, labels) ---------- */
    const applyVisuals = (index, instant) => {
      const section = SECTIONS[index];
      panels.forEach((panel, j) => {
        if (!panel) return;
        gsap.killTweensOf(panel);
        const on = j === index;
        if (instant) {
          gsap.set(panel, { autoAlpha: on ? 1 : 0, y: on ? 0 : 16 });
        } else if (on) {
          gsap.to(panel, { autoAlpha: 1, y: 0, duration: .35, ease: 'power2.out', overwrite: 'auto' });
        } else {
          gsap.to(panel, { autoAlpha: 0, y: -10, duration: .2, ease: 'power2.out', overwrite: 'auto' });
        }
      });

      if (cueRef.current) {
        gsap.killTweensOf(cueRef.current);
        const show = index === 0;
        if (instant) gsap.set(cueRef.current, { autoAlpha: show ? 1 : 0 });
        else gsap.to(cueRef.current, { autoAlpha: show ? 1 : 0, duration: .25, ease: 'power2.out', overwrite: 'auto' });
      }

      const glowTo = { p: 0, f: 0, h: 0, s: 0 };
      if (section.glow) glowTo[section.glow] = 1;
      const labelsTo = {};
      const wanted = section.labels || [];
      Object.keys(labelAlpha).forEach((k) => { labelsTo[k] = wanted.includes(Number(k)) ? 1 : 0; });

      gsap.killTweensOf(glow);
      gsap.killTweensOf(labelAlpha);
      if (instant) {
        gsap.set(glow, glowTo);
        gsap.set(labelAlpha, labelsTo);
      } else {
        gsap.to(glow, { ...glowTo, duration: .45, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(labelAlpha, { ...labelsTo, duration: .35, ease: 'power2.out', overwrite: 'auto' });
      }
    };

    /* ---------- single navigation state ---------- */
    const activate = (index, { instant = false, source = 'scroll', duration = CAMERA_DURATION } = {}) => {
      const section = SECTIONS[index];
      if (!section) return;
      const changed = state.active !== index;
      state.active = index;
      setActiveIndex(index);
      if (changed || source) setLastSource(source);

      // Resolve responsive framing before tweening so orientation never flips mid-transition.
      const camera = resolveCamera(section.camera, viewportAspect());
      if (instant) {
        controller.setImmediate(camera, { cutTo: section.cut });
      } else {
        controller.goTo(camera, {
          cutTo: section.cut, duration, ease: CAMERA_EASE, source
        });
      }
      if (changed || instant) applyVisuals(index, instant);
      if (changed && source !== 'init') syncHash(section);
    };

    const syncActiveFromScroll = ({ instant = false, source = 'scroll' } = {}) => {
      const idx = sectionIndexAt(scrollY());
      if (idx !== state.active || instant) activate(idx, { instant, source });
    };

    const cancelProgrammatic = () => {
      const tw = state.programmaticTween;
      state.programmaticTween = null;
      state.programmatic = false;
      if (tw) tw.kill();
    };

    const startProgrammaticScroll = (index) => {
      const g = state.geometry;
      if (!g) return;
      cancelProgrammatic();
      const targetY = Math.max(0, Math.min(g.maxScroll, Math.round(g.rests[index] || 0)));
      const startY = scrollY();
      if (Math.abs(targetY - startY) < 2) return;
      const dist = Math.abs(targetY - startY);
      const duration = gsap.utils.clamp(.55, 1.25, .45 + dist / (viewportHeight() * 3.2));
      state.programmatic = true;
      let tw = null;
      tw = gsap.to(window, {
        scrollTo: { y: targetY, autoKill: false },
        duration, ease: 'power2.inOut', overwrite: true,
        onComplete: () => {
          if (state.programmaticTween !== tw) return;
          state.programmaticTween = null;
          state.programmatic = false;
          syncActiveFromScroll({ source: 'sync' });
          syncHash(SECTIONS[state.active]);
        }
      });
      state.programmaticTween = tw;
    };

    const navigate = (index, { source = 'nav' } = {}) => {
      if (disposed) return;
      const i = Math.max(0, Math.min(SECTIONS.length - 1, Math.round(index)));
      if (!SECTIONS[i]) return;
      cancelProgrammatic();
      activate(i, { source });
      syncHash(SECTIONS[i]);
      if (state.geometry) startProgrammaticScroll(i);
    };

    /* ---------- user input interrupts a click-driven scroll ---------- */
    const onUserInput = (e) => {
      if (!state.programmatic) return;
      if (e && e.type === 'keydown' && !SCROLL_KEYS.has(e.key)) return;
      cancelProgrammatic();
      // Put the state back in sync with wherever the interrupted scroll currently is.
      syncActiveFromScroll({ source: 'input' });
    };

    /* ---------- resize / layout refresh ---------- */
    const handleLayoutChange = () => {
      if (disposed) return;
      state.geometry = measure();
      if (state.programmatic) {
        // Keep the selected section and re-target the scroll animation to its new rest position.
        const target = state.active;
        cancelProgrammatic();
        activate(target, { source: 'refresh', duration: .35 });
        startProgrammaticScroll(target);
      } else {
        // Always re-activate (not just on index change) so a viewport rotation/aspect change
        // recomputes the responsive camera framing for the active section.
        activate(sectionIndexAt(scrollY()), { source: 'refresh', duration: .35 });
      }
    };
    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeTimer = 0;
        handleLayoutChange();
      }, 100);
    };

    /* ---------- setup ---------- */
    state.geometry = measure();
    for (const panel of panels) if (panel) gsap.set(panel, { autoAlpha: 0, y: 16 });
    const hashIdx = sectionIndexFromHash();
    const hasHash = hashIdx >= 0;
    const initialIndex = hasHash ? hashIdx : sectionIndexAt(scrollY());
    if (hasHash) {
      const targetY = Math.max(0, Math.min(state.geometry.maxScroll, Math.round(state.geometry.rests[hashIdx] || 0)));
      window.scrollTo(0, targetY);
    }
    activate(initialIndex, { instant: true, source: hasHash ? 'hash' : 'init' });

    trigger = ScrollTrigger.create({
      trigger: journeyRef.current,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (state.programmatic) return;
        const idx = sectionIndexAt(self.scroll());
        if (idx !== state.active) activate(idx, { source: 'scroll' });
      },
      onRefresh: () => {
        handleLayoutChange();
      },
      snap: {
        inertia: false,
        delay: .16,
        duration: { min: .25, max: .65 },
        ease: 'power2.inOut',
        snapTo: (p, self) => {
          const g = state.geometry;
          if (!g || state.programmatic || !self) return p;
          const span = self.end - self.start;
          if (span <= 0) return p;
          const y = self.start + p * span;
          const dir = self.direction || 0;
          const radius = SNAP_RADIUS * viewportHeight();
          const { rests } = g;

          let best = -1, bd = Infinity;
          for (let i = 0; i < rests.length; i++) {
            const d = Math.abs(y - rests[i]);
            if (d < bd) { bd = d; best = i; }
          }
          if (best < 0 || bd > radius) return p;

          // Moving away from a rest: don't pull back to it; only snap to a rest ahead in the scroll direction.
          if (dir && (rests[best] - y) * dir < -SNAP_ESCAPE) {
            let ahead = -1, ad = Infinity;
            for (let i = 0; i < rests.length; i++) {
              const along = (rests[i] - y) * dir;
              const d = Math.abs(rests[i] - y);
              if (along >= -SNAP_ESCAPE && along <= radius && d < ad) { ahead = i; ad = d; }
            }
            if (ahead < 0) return p;
            best = ahead;
          }
          return clamp01((rests[best] - self.start) / span);
        }
      }
    });

    window.addEventListener('wheel', onUserInput, { passive: true });
    window.addEventListener('touchstart', onUserInput, { passive: true });
    window.addEventListener('keydown', onUserInput);
    window.addEventListener('resize', onResize);
    navRef.current.navigate = navigate;

    // pause rendering once the story scrolls out of view
    const io = new IntersectionObserver((e) => engine.setVisible(e[0].isIntersecting), { rootMargin: '100px' });
    if (journeyRef.current) io.observe(journeyRef.current);

    return () => {
      disposed = true;
      navRef.current.navigate = null;
      window.removeEventListener('wheel', onUserInput);
      window.removeEventListener('touchstart', onUserInput);
      window.removeEventListener('keydown', onUserInput);
      window.removeEventListener('resize', onResize);
      clearTimeout(resizeTimer);
      io.disconnect();
      cancelProgrammatic();
      if (trigger) { trigger.kill(); trigger = null; }
      controller.dispose();
      for (const panel of panels) if (panel) gsap.killTweensOf(panel);
      if (cueRef.current) gsap.killTweensOf(cueRef.current);
      gsap.killTweensOf(glow);
      gsap.killTweensOf(labelAlpha);
    };
  }, [engine, reducedMotion, journeyRef, cueRef, sectionRefs, panelRefs]);

  const activeSection = SECTIONS[activeIndex] || SECTIONS[0];
  return {
    activeIndex,
    activeSection,
    activeComponent: activeSection ? activeSection.component : null,
    navigateTo,
    lastSource
  };
}
