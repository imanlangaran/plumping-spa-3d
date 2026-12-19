import { useRef } from 'react';
import { FOCUS, storyLength } from '../config/story';
import { useScrollStory } from '../hooks/useScrollStory';
import FocusPanel from './FocusPanel';

/** The tall scroll area: sticky stage with one caption panel per stop, plus the scroll cue. */
export default function Journey({ engine, reducedMotion }) {
  const journeyRef = useRef(null), cueRef = useRef(null), panelRefs = useRef([]);
  useScrollStory({ engine, journeyRef, cueRef, panelRefs, reducedMotion });
  return (
    <main id="top">
      <div id="journey" ref={journeyRef}>
        <div className="scroll cue" ref={cueRef}>اسکرول کنید<b /></div>
        <section id="story" aria-label="مسیر آب از استخر تا اتاق تجهیزات" style={reducedMotion ? undefined : { height: `${(storyLength() + 1) * 100}vh` }}>
          <div className="stage">
            {FOCUS.map((f, i) => (
              <FocusPanel key={f.name} title={f.title} text={f.text} hot={f.cls === 'hot'} ref={(el) => { panelRefs.current[i] = el; }} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
