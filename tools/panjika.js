// Kolkata civil dates, fixed IST. Astronomy Engine positions are of date.
const Panjika = (() => {
  const A = Astronomy;
  const observer = new A.Observer(22.5726, 88.3639, 0);
  const minute = 60000;
  const midnight = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - 330 * minute;
  const wrap = x => (x % 360 + 360) % 360;
  const stars = 'অশ্বিনী ভরণী কৃত্তিকা রোহিণী মৃগশিরা আর্দ্রা পুনর্বসু পুষ্যা অশ্লেষা মঘা পূর্বফাল্গুনী উত্তরফাল্গুনী হস্তা চিত্রা স্বাতী বিশাখা অনুরাধা জ্যেষ্ঠা মূলা পূর্বাষাঢ়া উত্তরাষাঢ়া শ্রবণা ধনিষ্ঠা শতভিষা পূর্বভাদ্রপদ উত্তরভাদ্রপদ রেবতী'.split(' ');
  const signs = 'মেষ বৃষ মিথুন কর্কট সিংহ কন্যা তুলা বৃশ্চিক ধনু মকর কুম্ভ মীন'.split(' ');
  const yogas = 'বিষ্কম্ভ প্রীতি আয়ুষ্মান সৌভাগ্য শোভন অতিগণ্ড সুকর্মা ধৃতি শূল গণ্ড বৃদ্ধি ধ্রুব ব্যাঘাত হর্ষণ বজ্র সিদ্ধি ব্যতীপাত বরীয়ান পরিঘ শিব সিদ্ধ সাধ্য শুভ শুক্ল ব্রহ্ম ইন্দ্র বৈধৃতি'.split(' ');
  const movable = 'বব বালব কৌলব তৈতিল গর বণিজ বিষ্টি'.split(' ');
  const cache = new Map();
  function solar(d) {
    const start = midnight(d);
    if (!cache.has(start)) {
      const at = direction => (A.SearchRiseSet('Sun', observer, direction, new Date(start), 1).date.getTime() - start) / minute;
      const sr = at(1);
      const ss = at(-1);
      const idx = Math.floor(A.MoonPhase(new Date(start + sr * minute)) / 12);
      if (cache.size >= 512) cache.clear();
      cache.set(start, {sr, ss, idx});
    }
    return cache.get(start);
  }
  // Linear approximation to Lahiri ayanamsha around J2000.
  const offset = t => 23.857 + (t - Date.UTC(2000,0,1,12)) / 31557600000 * 50.29 / 3600;
  function asc(t) {
    const rad = Math.PI / 180;
    const theta = (A.SiderealTime(new Date(t)) * 15 + observer.longitude) * rad;
    const e = 23.4393 * rad;
    const y = Math.sin(theta) * Math.cos(e) + Math.tan(observer.latitude * rad) * Math.sin(e);
    return Math.floor(wrap(Math.atan2(Math.cos(theta), -y) / rad - offset(t)) / 30);
  }
  function boundary(t, index, upper) {
    const current = index(t);
    let lo = t, hi = upper;
    while (hi - lo > 1000) {
      const mid = Math.floor((hi + lo) / 2);
      if (index(mid) === current) lo = mid;
      else hi = mid;
    }
    return hi;
  }
  function lagnas(d) {
    const start = midnight(d), stop = start + 1440 * minute;
    const result = [];
    for (let t = start; t < stop;) {
      const end = Math.min(stop, boundary(t, asc, t + 4 * 3600000));
      result.push([signs[asc(t)], (t-start)/minute, (end-start)/minute]);
      t = end;
    }
    return result;
  }
  function details(d, mins) {
    const start = midnight(d), t = start + mins * minute;
    const time = new Date(t);
    const phase = A.MoonPhase(time);
    const idx = Math.floor(phase / 12);
    const end = A.SearchMoonPhase(((idx + 1) * 12) % 360, time, 3).date;
    const moon = wrap(A.EclipticGeoMoon(time).lon - offset(t));
    const star = Math.floor(moon * 27 / 360);
    const yoga = Math.floor(wrap(moon + A.SunPosition(time).elon - offset(t)) * 27 / 360);
    const half = Math.floor(phase / 6);
    const karana = half === 0 ? 'কিংস্তুঘ্ন' : half >= 57 ? ['শকুনি','চতুষ্পদ','নাগ'][half-57] : movable[(half-1)%7];
    const weekday = (d.getDay() + (mins < solar(d).sr ? 6 : 0)) % 7;
    const points = [
      [0,2,6].includes(weekday) ? 1 : 0,
      [1,6,11].includes(idx%15) ? 1 : 0,
      [2,6,11,15,20,24].includes(star) ? 2 : 0
    ];
    return {idx, endMinutes: Math.round((end-start)/minute), star: stars[star], yoga: yogas[yoga],
      karana, weekday, points, sign: signs[asc(t)], moon: signs[Math.floor(moon/30)]};
  }
  return {solar, details, lagnas};
})();
