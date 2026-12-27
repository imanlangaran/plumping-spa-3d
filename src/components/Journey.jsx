import { useCallback, useEffect, useRef, useState } from 'react';
import { SECTIONS, SECTION_INDEX_BY_COMPONENT } from '../config/story';
import { useScrollStory } from '../hooks/useScrollStory';
import { useComponentInteraction } from '../hooks/useComponentInteraction';
import FocusPanel from './FocusPanel';

const EXPLICIT_SOURCES = new Set(['nav', 'scene', 'cue', 'panel', 'hash']);

/** Tall sticky scroll story: one sticky stage + caption per section, plus a synchronized section nav. */
export default function Journey({ engine, canvasRef, reducedMotion }) {
  const journeyRef = useRef(null), cueRef = useRef(null);
  const sectionRefs = useRef([]), panelRefs = useRef([]), navBtnRefs = useRef([]);
  const [hoveredId, setHoveredId] = useState(null);
  const [liveText, setLiveText] = useState('');
  const { activeIndex, activeSection, activeComponent, navigateTo, lastSource } = useScrollStory({
    engine, journeyRef, cueRef, sectionRefs, panelRefs, reducedMotion
  });

  const handleSceneSelect = useCallback((componentId) => {
    const idx = SECTION_INDEX_BY_COMPONENT[componentId];
    if (idx !== undefined) navigateTo(idx, { source: 'scene' });
  }, [navigateTo]);

  useComponentInteraction({
    engine, canvasRef, onSelect: handleSceneSelect, onHover: setHoveredId, enabled: !reducedMotion && !!engine
  });

  useEffect(() => {
    if (!lastSource || !EXPLICIT_SOURCES.has(lastSource)) return;
    const section = activeSection || SECTIONS[activeIndex];
    if (!section) return;
    const label = section.title || section.heroTitle || section.navLabel;
    setLiveText(label ? `بخش ${label}` : '');
  }, [activeIndex, activeSection, lastSource]);

  useEffect(() => {
    const btn = navBtnRefs.current[activeIndex];
    if (btn && !reducedMotion && window.innerWidth <= 720 && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeIndex, reducedMotion]);

  const hoveredSection = hoveredId ? SECTIONS[SECTION_INDEX_BY_COMPONENT[hoveredId]] : null;
  const hoveredLabel = hoveredSection?.title || hoveredSection?.navLabel;

  return (
    <main id="top">
      <div id="journey" ref={journeyRef} data-active-component={activeComponent || ''}>
        <div className="sr-only" role="status" aria-live="polite">{liveText}</div>
        {!reducedMotion && engine && hoveredLabel && (
          <div className="hover-chip" aria-hidden="true">{hoveredLabel} (برای مشاهده کلیک کنید)</div>
        )}
        <button
          type="button"
          className="scroll cue"
          ref={cueRef}
          onClick={() => navigateTo(1, { source: 'cue' })}
          aria-label="رفتن به نمای کلی سیستم"
        >
          اسکرول کنید<b aria-hidden="true" />
        </button>
        <div id="story" aria-label="مسیر آب از استخر تا اتاق تجهیزات">
          {SECTIONS.map((s, i) => {
            const headingId = s.title ? `heading-${s.id}` : undefined;
            const heroHeadingId = s.heroTitle ? `hero-heading-${s.id}` : undefined;
            return (
              <section
                key={s.id}
                id={`section-${s.id}`}
                ref={(el) => { sectionRefs.current[i] = el; }}
                className={`story-section story-section--${s.kind}${i === activeIndex ? ' is-active' : ''}`}
                data-section={s.id}
                aria-labelledby={headingId || heroHeadingId}
                style={reducedMotion ? undefined : { '--hold': `${s.hold}vh` }}
              >
                <div className="story-pin">
                  <div className="stage">
                    {s.heroTitle && (
                      <header className="hero-intro">
                        <h1 id={heroHeadingId}>{s.heroTitle}</h1>
                        {s.heroText && <p>{s.heroText}</p>}
                      </header>
                    )}
                    {s.title && (
                      <FocusPanel
                        title={s.title}
                        text={s.text}
                        hot={s.hot}
                        credit={s.credit}
                        headingId={headingId}
                        step={i + 1}
                        total={SECTIONS.length}
                        showControls={!reducedMotion}
                        onPrev={i > 0 ? () => navigateTo(i - 1, { source: 'panel' }) : null}
                        onNext={i < SECTIONS.length - 1 ? () => navigateTo(i + 1, { source: 'panel' }) : null}
                        ref={(el) => { panelRefs.current[i] = el; }}
                      />
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
        <nav className="story-nav" aria-label="بخش‌های مسیر">
          {SECTIONS.map((s, i) => (
            <button
              key={s.id}
              ref={(el) => { navBtnRefs.current[i] = el; }}
              type="button"
              className={`nav-btn${i === activeIndex ? ' is-active' : ''}${s.hot ? ' is-hot' : ''}`}
              aria-current={!reducedMotion && i === activeIndex ? 'step' : undefined}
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
