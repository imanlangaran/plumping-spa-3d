/* Camera keyframes, scroll sections and equipment labels. Edit here; page length, nav and timeline follow automatically.
   FOCUS entry: target [x,y,z], dist, el/az (degrees), move/hold (scroll length in screens),
   hl = glowing part (p pump / f filter / h heater / s skimmer), lab = indexes into LABELS, cls:'hot' = orange accent. */
export const CAM = {
  top: [0, 13, .5, 0, 0, 0],
  angled: [9, 7.5, 11, 0, -.8, 0],
  room: [6.5, 1.2, 13, 0, -2.7, 0],
  flow: [6.5, 1.2, 13, 0, -2.7, 0]
};

export const FOCUS = [
  { id: 'skimmer', name: 'skimmer', navLabel: 'اسکیمر', target: [-3.15, -.35, .9], dist: 3.6, el: 14, az: -12, hl: 's', lab: [3], title: 'اسکیمر', text: 'آبِ سطح استخر همراه با برگ و آلودگی‌های شناور وارد اسکیمر می‌شود و از لوله به سمت پمپ می‌رود.' },
  { id: 'pump', name: 'pump and motor', navLabel: 'پمپ', target: [-3.15, -4.2, 0], dist: 6, el: 22, az: 16, hl: 'p', lab: [0], title: 'پمپ و موتور', text: 'پمپ، آب را از اسکیمر و کف‌کش می‌گیرد و با فشار پایدار به سمت تصفیه و گرمایش می‌فرستد.' },
  { id: 'filter', name: 'sand filter', navLabel: 'فیلتر', target: [-.6, -3.9, 0], dist: 6.5, el: 22, az: 0, hl: 'f', lab: [1], title: 'فیلتر شنی', text: 'ذرات و آلودگی‌ها در بستر شن گرفته می‌شوند تا آب پیش از گرمایش کاملاً زلال شود.' },
  { id: 'heater', name: 'heating unit', navLabel: 'گرمایش', target: [2.8, -4, 0], dist: 6.5, el: 22, az: -16, hl: 'h', lab: [2], cls: 'hot', title: 'واحد گرمایش', text: 'آب تصفیه‌شده به دمای دلخواه می‌رسد و از مسیر نارنجی گرم به استخر برمی‌گردد.' },
  { id: 'overview', name: 'overview', navLabel: 'چرخهٔ کامل', target: [0, -3.4, 0], dist: 15, el: 16, az: 0, lab: [3, 0, 1, 2], move: 1.1, hold: .5, credit: true, title: 'چرخهٔ کامل آب', text: 'آب از استخر خارج می‌شود، پمپ، فیلتر و گرمایش را طی می‌کند و گرم به استخر بازمی‌گردد.' }
];

/* [text, x, y, z, className] */
export const LABELS = [
  ['پمپ و موتور', -3.15, -3.5, 0, ''],
  ['فیلتر شنی', -.6, -2.25, 0, ''],
  ['واحد گرمایش', 2.3, -2.95, 0, 'o'],
  ['اسکیمر', -3.18, .1, .95, '']
];

/* Clickable 3D hit boxes per component (world space) used by the engine's ray picker. */
export const PICK_BOXES = [
  { id: 'skimmer', min: [-3.55, -.72, .45], max: [-2.82, .18, 1.15] },
  { id: 'pump', min: [-4.45, -4.86, -.62], max: [-2.32, -3.64, .62] },
  { id: 'filter', min: [-1.38, -4.86, -.78], max: [.18, -2.45, .78] },
  { id: 'heater', min: [1.62, -4.86, -.82], max: [3.98, -2.98, .85] }
];

export const FOCUS_MOVE = .9;
export const FOCUS_HOLD = .8;

/** Camera keyframe [px,py,pz,tx,ty,tz] looking at a FOCUS target from a given distance/angle */
export const viewOf = (f) => {
  const [x, y, z] = f.target, d = f.dist || 6, a = (f.az ?? 0) * Math.PI / 180, e = (f.el ?? 0) * Math.PI / 180;
  return [x + Math.sin(a) * Math.cos(e) * d, y + Math.sin(e) * d, z + Math.cos(a) * Math.cos(e) * d, x, y, z];
};

const sectionOfFocus = (f, hold = 60) => ({
  id: f.id, kind: 'component', component: f.id,
  camera: viewOf(f), cut: .9, hold,
  title: f.title, text: f.text, hot: f.cls === 'hot', credit: !!f.credit, navLabel: f.navLabel,
  labels: f.lab || [], glow: f.hl || null
});

/**
 * Sticky scroll story. Each section owns one camera target, content panel and scroll hold.
 * hold = extra scroll length in vh after the sticky stage arrives (the stage stays pinned while holding).
 */
export const SECTIONS = [
  {
    id: 'intro', kind: 'intro', component: null,
    camera: CAM.top, cut: 4.2, hold: 50, navLabel: 'شروع',
    heroTitle: 'چرخهٔ گرمایش استخر',
    heroText: 'نمای تعاملی و سه‌بعدی از اسکیمر تا واحد گرمایش',
    labels: [], glow: null
  },
  {
    id: 'overview', kind: 'overview', component: 'overview',
    camera: CAM.angled, cut: .9, hold: 60, navLabel: 'نمای کلی',
    title: 'نمای کلی سیستم', text: 'استخر، اتاق تجهیزات و مسیر گردش آب در یک نگاه؛ از اسکیمر تا پمپ، فیلتر شنی و واحد گرمایش.',
    labels: [], glow: null
  },
  ...FOCUS.slice(0, 4).map((f) => sectionOfFocus(f, 60)),
  {
    id: 'ending', kind: 'ending', component: 'overview',
    camera: viewOf(FOCUS[4]), cut: .9, hold: 70, navLabel: FOCUS[4].navLabel,
    title: FOCUS[4].title, text: FOCUS[4].text, hot: false, credit: !!FOCUS[4].credit,
    labels: FOCUS[4].lab, glow: null
  }
];

/** Component id (also section id) -> section index, used by 3D picking and nav. */
export const SECTION_INDEX_BY_COMPONENT = Object.fromEntries(SECTIONS.map((s, i) => [s.id, i]));

/** Total scroll length in screens; kept for reference/tests. */
export const storyLength = () =>
  SECTIONS.reduce((a, s) => a + 1 + s.hold / 100, 0);
