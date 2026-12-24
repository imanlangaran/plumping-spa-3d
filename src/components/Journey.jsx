import { useCallback, useRef } from 'react';
import { SECTIONS, SECTION_INDEX_BY_COMPONENT } from '../config/story';
import { SITE } from '../config/site';
import { useScrollStory } from '../hooks/useScrollStory';
import { useComponentInteraction } from '../hooks/useComponentInteraction';
import FocusPanel from './FocusPanel';

/** Tall sticky scroll story: one sticky stage + caption per section, plus a synchronized section nav. */
export default function Journey({ engine, canvasRef, reducedMotion }) {
  const journeyRef = useRef(null), cueRef = useRef(null);
  const sectionRefs = useRef([]), panelRefs = useRef([]);
  const { activeIndex, activeComponent, navigateTo } = useScrollStory({
    engine, journeyRef, cueRef, sectionRefs, panelRefs, reducedMotion
  });

  const handleSceneSelect = useCallback((componentId) => {
    const idx = SECTION_INDEX_BY_COMPONENT[componentId];
    if (idx !== undefined) navigateTo(idx, { source: 'scene' });
  }, [navigateTo]);

  useComponentInteraction({
    engine, canvasRef, onSelect: handleSceneSelect, enabled: !reducedMotion && !!engine
  });

  return (
    <main id="top">
      <div id="journey" ref={journeyRef} data-active-component={activeComponent || ''}>
        <div className="scroll cue" ref={cueRef}>اسکرول کنید<b /></div>
        <div id="story" aria-label="مسیر آب از استخر تا اتاق تجهیزات">
          {SECTIONS.map((s, i) => (
            <section
              key={s.id}
              id={`section-${s.id}`}
              ref={(el) => { sectionRefs.current[i] = el; }}
              className={`story-section story-section--${s.kind}${i === activeIndex ? ' is-active' : ''}`}
              data-section={s.id}
              aria-current={i === activeIndex ? 'step' : undefined}
              style={reducedMotion ? undefined : { marginBottom: `${s.hold}vh` }}
            >
              <div className="stage">
                {s.title && (
                  <FocusPanel
                    title={s.title}
                    text={s.text}
                    hot={s.hot}
                    ref={(el) => { panelRefs.current[i] = el; }}
                  >
                    {s.id === 'ending' && (
                      <p className="panel-credit">
                        طراحی و توسعه:{' '}
                        <a href={SITE.portfolioUrl} target="_blank" rel="noopener noreferrer">
                          {SITE.portfolioLabel} ↗
                        </a>
                      </p>
                    )}
                  </FocusPanel>
                )}
              </div>
            </section>
          ))}
        </div>
        <nav className="story-nav" aria-label="بخش‌های مسیر">
          {SECTIONS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`nav-btn${i === activeIndex ? ' is-active' : ''}${s.hot ? ' is-hot' : ''}`}
              aria-current={i === activeIndex ? 'step' : undefined}
              onClick={() => navigateTo(i, { source: 'nav' })}
            >
              <i aria-hidden="true" />
              <span>{s.navLabel}</span>
            </button>
          ))}
        </nav>
      </div>
    </main>
  );
}
