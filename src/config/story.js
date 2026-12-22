/* Camera keyframes, scroll stops and equipment labels. Edit here; the timeline and page length follow automatically.
   FOCUS entry: target [x,y,z], dist, el/az (degrees), move/hold (scroll length in screens),
   hl = glowing part (p pump / f filter / h heater / s skimmer), lab = indexes into LABELS, cls:'hot' = orange accent. */
export const CAM = {
  top: [0, 13, .5, 0, 0, 0],
  angled: [9, 7.5, 11, 0, -.8, 0],
  room: [6.5, 1.2, 13, 0, -2.7, 0],
  flow: [6.5, 1.2, 13, 0, -2.7, 0]
};

export const FOCUS = [
  { name: 'skimmer', target: [-3.15, -.35, .9], dist: 3.6, el: 14, az: -12, hl: 's', lab: [3], title: 'اسکیمر', text: 'آبِ سطح استخر همراه با برگ و آلودگی‌های شناور وارد اسکیمر می‌شود و از لوله به سمت پمپ می‌رود.' },
  { name: 'pump and motor', target: [-3.15, -4.2, 0], dist: 6, el: 22, az: 16, hl: 'p', lab: [0], title: 'پمپ و موتور', text: 'پمپ، آب را از اسکیمر و کف‌کش می‌گیرد و با فشار پایدار به سمت تصفیه و گرمایش می‌فرستد.' },
  { name: 'sand filter', target: [-.6, -3.9, 0], dist: 6.5, el: 22, az: 0, hl: 'f', lab: [1], title: 'فیلتر شنی', text: 'ذرات و آلودگی‌ها در بستر شن گرفته می‌شوند تا آب پیش از گرمایش کاملاً زلال شود.' },
  { name: 'heating unit', target: [2.8, -4, 0], dist: 6.5, el: 22, az: -16, hl: 'h', lab: [2], cls: 'hot', title: 'واحد گرمایش', text: 'آب تصفیه‌شده به دمای دلخواه می‌رسد و از مسیر نارنجی گرم به استخر برمی‌گردد.' },
  { name: 'overview', target: [0, -3.4, 0], dist: 15, el: 16, az: 0, lab: [3, 0, 1, 2], move: 1.1, hold: .5, title: 'چرخهٔ کامل آب', text: 'آب از استخر خارج می‌شود، پمپ، فیلتر و گرمایش را طی می‌کند و گرم به استخر بازمی‌گردد.' }
];

/* [text, x, y, z, className] */
export const LABELS = [
  ['پمپ و موتور', -3.15, -3.5, 0, ''],
  ['فیلتر شنی', -.6, -2.25, 0, ''],
  ['واحد گرمایش', 2.3, -2.95, 0, 'o'],
  ['اسکیمر', -3.18, .1, .95, '']
];

export const FOCUS_MOVE = .9;
export const FOCUS_HOLD = .8;

/** Camera keyframe [px,py,pz,tx,ty,tz] looking at a FOCUS target from a given distance/angle */
export const viewOf = (f) => {
  const [x, y, z] = f.target, d = f.dist || 6, a = (f.az ?? 0) * Math.PI / 180, e = (f.el ?? 0) * Math.PI / 180;
  return [x + Math.sin(a) * Math.cos(e) * d, y + Math.sin(e) * d, z + Math.cos(a) * Math.cos(e) * d, x, y, z];
};

/** Total scroll length in screens (3 for the opening moves + every stop) */
export const storyLength = () =>
  3 + FOCUS.reduce((a, f) => a + (f.move ?? FOCUS_MOVE) + (f.hold ?? FOCUS_HOLD), 0);
