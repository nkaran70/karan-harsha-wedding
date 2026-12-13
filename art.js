/* Hand-embroidery, drawn procedurally.
   French-knot marigolds, bullion-knot roses, satin-stitch leaves, jasmine buds,
   strung pearls, kundan stones and gold zari couching, all as SVG. A shared
   emboss filter lights the thread so it reads as raised off the linen. */
window.Art = (() => {
  'use strict';

  const TAU = Math.PI * 2;
  const DEG = 180 / Math.PI;
  const n = v => Math.round(v * 100) / 100;
  const rng = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const use = (id, x, y, s = 1, r = 0) =>
    `<use href="#${id}" transform="translate(${n(x)} ${n(y)})${r ? ` rotate(${n(r)})` : ''}${s !== 1 ? ` scale(${n(s)})` : ''}"/>`;
  const pearl = (x, y, r = 1.8) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#e-pearl)"/>`;
  // Couched gold cord: a soft shadow beneath, the cord itself drawn on as it is "stitched".
  const cord = d => `<path d="${d}" class="zari-shadow" transform="translate(.8 1.5)" pathLength="1"/><path d="${d}" class="zari" pathLength="1"/>`;
  const svg = (cls, vb, body, extra = '') => `<svg class="art ${cls}" viewBox="${vb}" ${extra} aria-hidden="true" focusable="false">${body}</svg>`;
  const raised = body => `<g filter="url(#e-emb)">${body}</g>`;

  /* ── Geometry ── */
  const quadPt = (a, c, b, t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
  const cubicPt = (a, b, c, d, t) => {
    const u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
  };
  // Even spacing along a polyline: [x, y, tangent angle in degrees]
  function resample(poly, step, offset = 0) {
    const out = [];
    let need = offset;
    for (let i = 1; i < poly.length; i++) {
      const [x0, y0] = poly[i - 1], [x1, y1] = poly[i];
      const seg = Math.hypot(x1 - x0, y1 - y0);
      const ang = Math.atan2(y1 - y0, x1 - x0) * DEG;
      let pos = 0;
      while (need <= seg - pos + 1e-9) {
        pos += need;
        const t = seg ? pos / seg : 0;
        out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, ang]);
        need = step;
      }
      need -= seg - pos;
    }
    return out;
  }
  const swagPoly = (x1, y1, x2, y2, sag) => {
    const c = [(x1 + x2) / 2, (y1 + y2) / 2 + sag * 2];
    return Array.from({length: 121}, (_, i) => quadPt([x1, y1], c, [x2, y2], i / 120));
  };
  const swag = (x1, y1, x2, y2, sag, step, offset) => resample(swagPoly(x1, y1, x2, y2, sag), step, offset);
  const cubicPoly = (a, b, c, d, steps = 80) => Array.from({length: steps + 1}, (_, i) => cubicPt(a, b, c, d, i / steps));
  const archPoly = (L, R, base, shoulder, apex, belly = .62) => {
    const cx = (L + R) / 2, half = (R - L) / 2;
    return [
      [L, base], [L, shoulder],
      ...cubicPoly([L, shoulder], [L, shoulder - half * belly], [cx - half * .22, apex + half * .45], [cx, apex]).slice(1),
      ...cubicPoly([cx, apex], [cx + half * .22, apex + half * .45], [R, shoulder - half * belly], [R, shoulder]).slice(1),
      [R, base]
    ];
  };
  const polyPath = poly => 'M' + poly.map(p => `${n(p[0])} ${n(p[1])}`).join('L');
  const archPath = (L, R, base, shoulder, apex, belly = .62) => {
    const cx = (L + R) / 2, half = (R - L) / 2;
    return `M${L} ${base}V${shoulder}C${L} ${n(shoulder - half * belly)} ${n(cx - half * .22)} ${n(apex + half * .45)} ${cx} ${apex}` +
      `C${n(cx + half * .22)} ${n(apex + half * .45)} ${R} ${n(shoulder - half * belly)} ${R} ${shoulder}V${base}`;
  };

  /* ── Shared defs: thread colours, satin texture, lighting ── */
  const radial = (id, stops, fx = .34, fy = .3) =>
    `<radialGradient id="${id}" fx="${fx}" fy="${fy}" r=".64">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
  const linear = (id, stops, x2 = 1, y2 = 1, extra = '') =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}" ${extra}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;

  function marigold(id, main, rim, seed) {
    const r = rng(seed);
    let s = `<g id="${id}">`;
    [[8.5, 21, 1.5, rim], [6.5, 16, 1.5, main], [4.5, 11, 1.45, main], [2.5, 6, 1.35, main], [0, 1, 1.45, rim]].forEach(([rad, count, kr, g]) => {
      const off = r() * TAU;
      for (let i = 0; i < count; i++) {
        const a = off + i / count * TAU + (r() - .5) * .3;
        const rr = rad + (r() - .5) * .9;
        s += `<circle cx="${n(Math.cos(a) * rr)}" cy="${n(Math.sin(a) * rr)}" r="${n(kr * (.86 + r() * .3))}" fill="url(#${g})"/>`;
      }
    });
    return s + '</g>';
  }

  function rose(id, shades, seed) {
    const r = rng(seed);
    let s = `<g id="${id}" fill="none" stroke-linecap="round">`;
    [[6.2, 5, 2.4, shades[2]], [4.3, 4, 2.2, shades[1]], [2.6, 3, 2, shades[0]]].forEach(([rad, count, w, c]) => {
      const off = r() * TAU;
      for (let i = 0; i < count; i++) {
        const a0 = off + i / count * TAU, a1 = a0 + TAU / count * 1.32;
        s += `<path d="M${n(Math.cos(a0) * rad)} ${n(Math.sin(a0) * rad)}A${rad} ${rad} 0 0 1 ${n(Math.cos(a1) * rad)} ${n(Math.sin(a1) * rad)}" stroke="${c}" stroke-width="${w}"/>`;
      }
    });
    return s + `<circle r="1.5" fill="${shades[0]}"/></g>`;
  }

  const leafD = (len, w) => `M0 0C${w} ${-len * .22} ${w * .85} ${-len * .7} 0 ${-len}C${-w * .85} ${-len * .7} ${-w} ${-len * .22} 0 0Z`;
  const leaf = (id, len, w, grad, vein) =>
    `<g id="${id}"><path d="${leafD(len, w)}" fill="url(#${grad})"/><path d="${leafD(len, w)}" fill="url(#e-satin)" opacity=".55"/>` +
    `<path d="M0 -.6Q${n(w * .12)} ${-len * .5} 0 ${-len * .92}" fill="none" stroke="${vein}" stroke-width=".55" opacity=".75"/></g>`;

  const defs = () => `
    ${radial('e-pearl', [[0, '#ffffff'], [.38, '#f9f2ea'], [.78, '#e4d5ca'], [1, '#b7a395']])}
    ${radial('e-mo', [[0, '#ffd47c'], [.55, '#f39a26'], [1, '#c45d14']])}
    ${radial('e-mo-d', [[0, '#f6a43a'], [.6, '#d9741a'], [1, '#9e4410']])}
    ${radial('e-my', [[0, '#fff2ae'], [.55, '#f8c544'], [1, '#d18d18']])}
    ${radial('e-my-d', [[0, '#f9cf55'], [.6, '#e3a223'], [1, '#a86a10']])}
    ${radial('e-mk', [[0, '#c4586d'], [.6, '#7f2439'], [1, '#4a1020']])}
    ${radial('e-jas', [[0, '#ffffff'], [.6, '#f8f1e3'], [1, '#d8cab0']], .4, .25)}
    ${radial('e-goldr', [[0, '#fff6d4'], [.45, '#ecca7a'], [1, '#a37632']])}
    ${radial('e-ruby', [[0, '#ff8f9f'], [.45, '#c4163f'], [1, '#6a0a22']])}
    ${radial('e-emerald', [[0, '#9ff0c2'], [.45, '#1f8a55'], [1, '#0b4a2c']])}
    ${radial('e-coconut', [[0, '#c8946a'], [.6, '#8a5a35'], [1, '#55341c']])}
    ${linear('e-leaf', [[0, '#a5bd8e'], [.5, '#6f8a5b'], [1, '#4a6540']])}
    ${linear('e-leaf2', [[0, '#c3d2a8'], [.55, '#8ea676'], [1, '#64804f']])}
    ${linear('e-mango', [[0, '#8fae6e'], [.5, '#5c7f45'], [1, '#3d5a2f']], 1, 0)}
    ${linear('e-gold', [[0, '#a67a34'], [.28, '#e9c97c'], [.48, '#fff0c0'], [.7, '#d4aa55'], [1, '#987034']])}
    ${linear('e-goldh', [[0, '#b38a3e'], [.5, '#f6de9c'], [1, '#b38a3e']], 0, 1)}
    ${linear('e-wall', [[0, '#fbf1ea'], [.6, '#f2e0d6'], [1, '#e6cdc0']], 0, 1)}
    ${linear('e-dome', [[0, '#fffaf4'], [.55, '#f4e4d9'], [1, '#dcc2b4']], 1, .3)}
    ${linear('e-sand', [[0, '#f7ddd2'], [.55, '#eec2b3'], [1, '#dda292']], 0, 1)}
    ${linear('e-arch', [[0, '#9b4058'], [1, '#541227']], 0, 1)}
    ${linear('e-maroon', [[0, '#a8384f'], [.5, '#7a1f36'], [1, '#4f0f22']], 0, 1)}
    ${linear('e-rosefill', [[0, '#f6c9d2'], [.6, '#dd8ea3'], [1, '#b85b76']], 0, 1)}
    ${linear('e-turmeric', [[0, '#ffe07a'], [1, '#e2a21c']], 0, 1)}
    ${linear('sc-haldi', [[0, '#fff6d2'], [.55, '#fde08a'], [1, '#f6bf45']], 0, 1)}
    ${linear('sc-night', [[0, '#2c1546'], [.55, '#5d2162'], [1, '#93306a']], 0, 1)}
    ${linear('sc-baraat', [[0, '#fff0e2'], [.6, '#fbd3c0'], [1, '#f3a892']], 0, 1)}
    ${linear('sc-muhurat', [[0, '#8a2440'], [.6, '#641530'], [1, '#430b1e']], 0, 1)}
    ${linear('sc-ele', [[0, '#c9bcc6'], [1, '#93849a']], 0, 1)}
    <radialGradient id="sc-fire"><stop offset="0" stop-color="#ffd36a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb23c" stop-opacity="0"/></radialGradient>
    <clipPath id="sc-clip"><circle r="45"/></clipPath>
    <clipPath id="sc-pop"><path d="M-45 0A45 45 0 0 1 45 0V64H-45Z"/></clipPath>
    <radialGradient id="sc-wed-soft" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fffbf4"/><stop offset=".62" stop-color="#fbeadb"/><stop offset="1" stop-color="#f1cdb4"/></radialGradient>
    <radialGradient id="sc-sangeet-soft" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fffaf5"/><stop offset=".62" stop-color="#f9e6e2"/><stop offset="1" stop-color="#efc7c7"/></radialGradient>
    <radialGradient id="sc-haldi-soft" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fffdf6"/><stop offset=".62" stop-color="#fdf0cc"/><stop offset="1" stop-color="#f8d98a"/></radialGradient>
    <pattern id="g-damask" width="48" height="64" patternUnits="userSpaceOnUse"><g fill="none" stroke="#e2cdb6" stroke-width=".8">${gDamask()}</g><g fill="#e8d6c2">${gDamaskDots()}</g></pattern>
    <pattern id="g-damask-gold" width="48" height="64" patternUnits="userSpaceOnUse"><g fill="none" stroke="#b58f4c" stroke-width=".9" opacity=".55">${gDamask()}</g><g fill="#a8803e" opacity=".5">${gDamaskDots()}</g></pattern>
    <linearGradient id="g-ivory" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf7ef"/><stop offset=".55" stop-color="#faefe6"/><stop offset="1" stop-color="#f3dfd6"/></linearGradient>
    <radialGradient id="g-light" gradientUnits="userSpaceOnUse" cx="200" cy="560" r="260"><stop offset="0" stop-color="#fffaf0" stop-opacity=".95"/><stop offset="1" stop-color="#fffaf0" stop-opacity="0"/></radialGradient>
    <linearGradient id="g-panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecd6a8"/><stop offset=".5" stop-color="#e2c48d"/><stop offset="1" stop-color="#d7b475"/></linearGradient>
    <linearGradient id="g-band" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="300" spreadMethod="reflect"><stop offset="0" stop-color="#b58a3f"/><stop offset=".3" stop-color="#e9cd88"/><stop offset=".5" stop-color="#fbebbd"/><stop offset=".72" stop-color="#d9b56a"/><stop offset="1" stop-color="#a77d36"/></linearGradient>
    <linearGradient id="g-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf8" stop-opacity=".92"/><stop offset=".5" stop-color="#f6ecdf" stop-opacity=".7"/><stop offset="1" stop-color="#e9dccb" stop-opacity=".85"/></linearGradient>
    <linearGradient id="g-banana" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4f7a43"/><stop offset=".5" stop-color="#78a463"/><stop offset="1" stop-color="#3f6637"/></linearGradient>
    <radialGradient id="g-wr" fx=".4" fy=".35"><stop offset="0" stop-color="#fffefa"/><stop offset=".6" stop-color="#f3ece0"/><stop offset="1" stop-color="#d6cab6"/></radialGradient>
    <radialGradient id="g-pr" fx=".4" fy=".35"><stop offset="0" stop-color="#fbe3e8"/><stop offset=".6" stop-color="#eeb6c3"/><stop offset="1" stop-color="#c77d92"/></radialGradient>
    <radialGradient id="g-glow" gradientUnits="userSpaceOnUse" cx="200" cy="236" r="130"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd58c" stop-opacity=".35"/><stop offset="1" stop-color="#ffd58c" stop-opacity="0"/></radialGradient>
<radialGradient id="g-halo" gradientUnits="userSpaceOnUse" cx="464" cy="437" r="270"><stop offset="0" stop-color="#fbf3e8" stop-opacity=".9"/><stop offset=".64" stop-color="#fbf3e8" stop-opacity=".82"/><stop offset="1" stop-color="#fbf3e8" stop-opacity="0"/></radialGradient>
    <radialGradient id="g-glow-p" gradientUnits="userSpaceOnUse" cx="464" cy="437" r="270"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd58c" stop-opacity=".35"/><stop offset="1" stop-color="#ffd58c" stop-opacity="0"/></radialGradient>
        <clipPath id="g-clip-l"><rect x="-50" y="-50" width="250" height="960"/></clipPath>
    <clipPath id="g-clip-r"><rect x="200" y="-50" width="250" height="960"/></clipPath>
    ${linear('v-flame', [[0, '#ee7f14'], [.5, '#ffc446'], [1, '#fff2b4']], 0, 1)}
    ${linear('v-ivory', [[0, '#fffaf3'], [.5, '#f8eee3'], [1, '#f1e1d2']], 0, 1)}
    <filter id="v-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
    ${linear('f-foil', [[0, '#9c7432'], [.24, '#d6ad58'], [.44, '#fbe6ad'], [.6, '#e0bc6c'], [.8, '#b2873d'], [1, '#d8b266']])}
    <linearGradient id="f-line" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="120" spreadMethod="reflect"><stop offset="0" stop-color="#a1773a"/><stop offset=".35" stop-color="#c69c50"/><stop offset=".55" stop-color="#ddb96e"/><stop offset=".75" stop-color="#a07634"/><stop offset="1" stop-color="#8f672b"/></linearGradient>
    <linearGradient id="f-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2="0"><stop offset="0" stop-color="#a8803e" stop-opacity="0"/><stop offset=".4" stop-color="#a8803e"/><stop offset=".6" stop-color="#a8803e"/><stop offset="1" stop-color="#a8803e" stop-opacity="0"/></linearGradient>
    <filter id="f-press" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation=".45"/><feOffset dy=".7" result="o"/><feFlood flood-color="#5a3d14" flood-opacity=".32"/><feComposite in2="o" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <pattern id="e-satin" width="1.5" height="1.5" patternUnits="userSpaceOnUse" patternTransform="rotate(42)"><rect width=".5" height="1.5" fill="#fff" fill-opacity=".4"/></pattern>
    <pattern id="e-satin-v" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(90)"><rect width=".5" height="1.6" fill="#fff" fill-opacity=".38"/></pattern>
    <pattern id="e-satin-d" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><rect width=".5" height="1.6" fill="#3a1010" fill-opacity=".14"/></pattern>
    <filter id="e-emb" x="-15%" y="-15%" width="130%" height="135%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation=".85" result="blur"/>
      <feSpecularLighting in="blur" surfaceScale="2.6" specularConstant=".75" specularExponent="15" lighting-color="#fff6e8" result="spec"><feDistantLight azimuth="235" elevation="40"/></feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
      <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3=".85" k4="0" result="lit"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.15" result="sb"/>
      <feOffset in="sb" dx=".8" dy="1.5" result="so"/>
      <feFlood flood-color="#3b1a1c" flood-opacity=".34"/>
      <feComposite in2="so" operator="in" result="shadow"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="lit"/></feMerge>
    </filter>
    ${marigold('e-mari-o', 'e-mo', 'e-mo-d', 11)}
    ${marigold('e-mari-o2', 'e-mo', 'e-mo-d', 29)}
    ${marigold('e-mari-y', 'e-my', 'e-my-d', 17)}
    ${marigold('e-mari-y2', 'e-my', 'e-my-d', 41)}
    ${rose('e-rose-p', ['#8e2c4a', '#c1567a', '#e48aa6'], 5)}
    ${rose('e-rose-m', ['#4f0f22', '#7d2238', '#a8445c'], 9)}
    ${rose('e-rose-b', ['#c0687f', '#e6a3b4', '#f6cfd8'], 13)}
    ${leaf('e-leaf-a', 15, 5.6, 'e-leaf', '#3f5a36')}
    ${leaf('e-leaf-b', 13, 5, 'e-leaf2', '#5a7447')}
    ${leaf('e-mango', 25, 5.4, 'e-mango', '#2f4a24')}
    <g id="e-bud"><ellipse rx="1.9" ry="4" fill="url(#e-jas)"/><path d="M-1.35 3Q0 5.8 1.35 3Z" fill="#7d9668"/></g>
    <g id="e-jasmine">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-3.3" rx="1.9" ry="3.5" transform="rotate(${a})" fill="url(#e-jas)"/>`).join('')}<circle r="1.1" fill="#f0d68a"/></g>
    <g id="e-kundan-r"><rect x="-3.4" y="-4" width="6.8" height="8" rx="1.4" fill="url(#e-gold)"/><rect x="-2.2" y="-2.8" width="4.4" height="5.6" rx=".9" fill="url(#e-ruby)"/></g>
    <g id="e-kundan-e"><rect x="-3.4" y="-4" width="6.8" height="8" rx="1.4" fill="url(#e-gold)"/><rect x="-2.2" y="-2.8" width="4.4" height="5.6" rx=".9" fill="url(#e-emerald)"/></g>
    <g id="e-bell"><path d="M-3 0A3 3 0 0 1 3 0V1.4Q0 3.6-3 1.4Z" fill="url(#e-goldr)"/><circle cy="-3.4" r="1" fill="url(#e-goldr)"/><path d="M-1.8 1.2H1.8" stroke="#6b4a1c" stroke-width=".5"/></g>
    ${rose('e-rose-w', ['#c9bba4', '#e4d9c6', '#f9f4ea'], 21)}
    ${rose('e-rose-w2', ['#cfc2ad', '#ebe2d3', '#fffaf2'], 33)}
    <linearGradient id="g-wp" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#dccfb9"/><stop offset=".55" stop-color="#f4eee3"/><stop offset="1" stop-color="#fffdf9"/></linearGradient>
    <linearGradient id="g-wp2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e2d8c6"/><stop offset=".6" stop-color="#f8f3ea"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
    <linearGradient id="g-pp" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#cf7f96"/><stop offset=".6" stop-color="#f0bccb"/><stop offset="1" stop-color="#fde6ec"/></linearGradient>
    ${petalRose('g-wrose', 'g-wp', '#bfae94', '#e9dfcf', 0)}
    ${petalRose('g-wrose2', 'g-wp2', '#c6b79f', '#efe7da', 30)}
    ${petalRose('g-prose', 'g-pp', '#b4637b', '#e9a9ba', 12)}
    <g id="e-drop"><path d="M0-3.2C2 -0.6 2.4 1.4 0 3.4C-2.4 1.4-2 -0.6 0-3.2Z" fill="url(#e-pearl)"/></g>`;

  /* ── Strings of flowers: the building block for toran drops, ladis and curtains ── */
  function strand(x, y0, len, r, opts = {}) {
    const {marigoldEvery = 5, roseChance = .3, scale = 1, end = 'bell'} = opts;
    let s = `<path d="M${n(x)} ${n(y0)}V${n(y0 + len - 6 * scale)}" stroke="#d6c4a3" stroke-width="${n(.6 * scale)}"/>`;
    let y = y0 + 3 * scale, k = 0;
    while (y < y0 + len - 12 * scale) {
      if (k % marigoldEvery === 0) {
        const big = r() < roseChance ? (r() < .5 ? 'e-rose-p' : 'e-rose-m') : (r() < .5 ? 'e-mari-o' : 'e-mari-y');
        const sz = big.startsWith('e-rose') ? .9 : .82;
        y += 7.5 * scale * sz;
        s += use(big, x, y, sz * scale, r() * 360);
        y += 8 * scale * sz;
      } else if (k % marigoldEvery === marigoldEvery - 1) {
        y += 2.5 * scale;
        s += pearl(x, y, 2.1 * scale);
        y += 2.7 * scale;
      } else {
        y += 3.1 * scale;
        s += use('e-bud', x - 2.5 * scale, y, .9 * scale, 34) + use('e-bud', x + 2.5 * scale, y, .9 * scale, -34);
        y += 3.4 * scale;
      }
      k++;
    }
    if (end === 'bell') s += use('e-bell', x, y + 5 * scale, scale);
    else s += pearl(x, y + 2.4 * scale, 1.8 * scale) + use('e-drop', x, y + 7.4 * scale, .9 * scale);
    return s;
  }

  /* ── The opening page: gold-leaf work pressed into cotton paper ──
        One material throughout: foil-gilt fills with a dark gold edge, fine gilt line drawing,
        and only small maroon accents. Telugu touches (mango-leaf thoranam, jasmine, kalash,
        muggulu) and a Marwari one (the golden Tirumala vimana) are kept quiet. */
  const GILT = '#8c6628';
  const gilt = (w = .45) => `fill="url(#f-foil)" stroke="${GILT}" stroke-width="${w}"`;
  const pressed = body => `<g filter="url(#f-press)">${body}</g>`;
  // A mango leaf hanging tip-down from its stem at (x, y); rotate to point it elsewhere.
  function foilLeaf(x, y, len, w, rot = 0) {
    const d = `M0 0C${n(w)} ${n(len * .12)} ${n(w * .9)} ${n(len * .62)} 0 ${len}C${n(-w * .9)} ${n(len * .62)} ${n(-w)} ${n(len * .12)} 0 0Z`;
    let veins = `M0 1V${n(len * .9)}`;
    [.22, .38, .54, .7].forEach(f => {
      const vy = len * f;
      veins += `M0 ${n(vy)}L${n(w * .6)} ${n(vy + len * .09)}M0 ${n(vy)}L${n(-w * .6)} ${n(vy + len * .09)}`;
    });
    return `<g transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}"><path d="${d}" ${gilt()}/><path d="${veins}" fill="none" stroke="${GILT}" stroke-width=".38" opacity=".7"/></g>`;
  }
  const rosette = (x, y, r) => {
    let s = `<g transform="translate(${n(x)} ${n(y)})">`;
    for (let i = 0; i < 8; i++) s += `<ellipse cy="${n(-r * .62)}" rx="${n(r * .3)}" ry="${n(r * .45)}" transform="rotate(${i * 45})" ${gilt(.3)}/>`;
    return s + `<circle r="${n(r * .32)}" fill="url(#e-ruby)"/></g>`;
  };
  const ghanti = (x, y, s = 1) =>
    `<g transform="translate(${n(x)} ${n(y)}) scale(${s})"><circle cy="-.8" r="1.3" ${gilt(.3)}/>` +
    `<path d="M-3.6 6C-3.8 1.6-2.4.4 0 .4S3.8 1.6 3.6 6L4.6 7.6H-4.6Z" ${gilt(.4)}/><circle cy="9.2" r="1.1" ${gilt(.3)}/></g>`;

  /* ── Thoranam: gilt mango leaves folded over a cord, rosettes between, small bells ── */
  function thoranam() {
    const W = 400, step = 16;
    let back = '', front = '';
    for (let i = 0, x = 8; x <= W - 8; i++, x += step) {
      const long = i % 2 === 0, len = long ? 30 : 21;
      front += `<path d="M${x} 4Q${x + 2.4} .9 ${x} .2" fill="none" stroke="url(#f-foil)" stroke-width=".8"/>` + foilLeaf(x, 4, len, long ? 6.2 : 5.2, (i % 3 - 1) * 2.5);
      if (x + step / 2 < W - 8) front += rosette(x + step / 2, 4.4, 3.3);
      if (long && i % 4 === 0) back += `<path d="M${x} 30V40" stroke="#c4a66a" stroke-width=".5"/>` + ghanti(x, 40, .95);
    }
    const cord = `<path d="M0 3.4H${W}" stroke="url(#f-line)" stroke-width="1.1"/><path d="M0 6H${W}" stroke="url(#f-line)" stroke-width=".45"/>`;
    return svg('toran-art', `0 0 ${W} 52`, pressed(cord + back + front), 'preserveAspectRatio="xMidYMin meet"');
  }

  /* ── A hanging string of gold beads, pearls, jasmine buds and the odd ruby, ending in a bell ── */
  function haar(len, seed) {
    const r = rng(seed);
    let s = `<path d="M0 0V${len - 14}" stroke="#a47a32" stroke-width=".9"/>`;
    let y = 3 + r() * 3, k = 0;
    while (y < len - 26) {
      s += `<circle cy="${n(y)}" r="2" ${gilt(.35)}/>`;
      y += 4.4;
      if (k % 4 === 3) { s += rosette(0, y + 3.6, 4.8); y += 10; }
      else if (k % 2) { s += `<ellipse cy="${n(y + 3)}" rx="2.5" ry="3.8" ${gilt(.35)}/><path d="M-.8 ${n(y + 1)}V${n(y + 4)}" stroke="#ffe9ad" stroke-width=".65"/>`; y += 7.4; }
      else { s += pearl(0, y + 2.1, 2.5); y += 5.2; }
      k++;
    }
    s += ghanti(0, y + 2.4, 1.35);
    return svg('ladi', `-9 0 18 ${len}`, pressed(s), `width="18" height="${len}"`);
  }

  /* ── Kalash crest: the purna kumbham with mango leaves and a coconut ── */
  function crest() {
    let s = '';
    [-64, -33, 33, 64].forEach(a => { s += foilLeaf(0, -2, 15, 4.3, 180 + a); });
    s += `<path d="M0-15.5C4.9-14 6.5-8.2 6-3.6H-6C-6.5-8.2-4.9-14 0-15.5Z" ${gilt()}/>`;
    s += `<path d="M-5-1.4H5L5.7 3H-5.7Z" ${gilt()}/><ellipse cy="-2.4" rx="8.8" ry="1.9" ${gilt()}/>`;
    s += `<path d="M-6 3C-15.2 6.6-14.6 21.2 0 21.8C14.6 21.2 15.2 6.6 6 3Z" ${gilt()}/>`;
    s += `<path d="M-12 10.6Q0 15 12 10.6M-12.4 13.4Q0 17.8 12.4 13.4" fill="none" stroke="${GILT}" stroke-width=".45"/>`;
    for (let i = -2; i <= 2; i++) s += `<circle cx="${i * 4.6}" cy="${n(14.2 + (2 - Math.abs(i)) * .55)}" r=".85" fill="url(#e-ruby)"/>`;
    s += `<path d="M-5 21.6L-6.6 24.6H6.6L5 21.6" ${gilt()}/>`;
    return svg('crest-art', '-22 -19 44 45', pressed(s));
  }

  /* ── A gilt lotus between two hairlines ── */
  function divider() {
    const petal = `<path d="M80 1.5C83.2 4.2 83.2 8.6 80 11.6C76.8 8.6 76.8 4.2 80 1.5Z" ${gilt(.35)}/>`;
    const side = `<path d="M80 11.6C76.2 11.2 73.4 8.6 73 5.4C76.2 5.6 78.8 7.8 80 11.6Z" ${gilt(.35)}/>`;
    return svg('divider-art', '0 0 160 14',
      `<path d="M6 7H68M92 7H154" stroke="url(#f-fade)" stroke-width=".8"/>` +
      pressed(`${side}<g transform="matrix(-1 0 0 1 160 0)">${side}</g>${petal}<circle cx="69.5" cy="7" r="1" ${gilt(.25)}/><circle cx="90.5" cy="7" r="1" ${gilt(.25)}/>`));
  }

  /* ── A small gilt flower where the frame's rules meet, trailing bandhani dots ── */
  function corner() {
    let s = '';
    for (let i = 0; i < 4; i++) s += `<ellipse cy="-3.4" rx="1.5" ry="2.8" transform="rotate(${45 + i * 90})" ${gilt(.3)}/>`;
    s += `<circle r="1.2" fill="url(#e-ruby)"/>`;
    [9, 13.5, 18].forEach((d, i) => { const r = 1 - i * .18; s += `<circle cx="${d}" r="${n(r)}" ${gilt(.2)}/><circle cy="${d}" r="${n(r)}" ${gilt(.2)}/>`; });
    return svg('corner-art', '-6 -6 30 30', pressed(s), 'width="30" height="30"');
  }

  /* ── The golden Ananda Nilayam vimana of Tirumala: a gold etching made from a photograph of the shrine
        (assets/vimana-gold.png). It is revealed from the base upward when the curtains open. ── */
  function temple() {
    return '<span class="wipe"><img class="art palace-art" src="assets/vimana-gold.png?v=23" width="760" height="812" alt="The golden Ananda Nilayam vimana of Tirumala"></span>';
  }

  /* ── The decorated camel (assets/camel-gold.png): gold linework on a faint wash, drawn facing left.
        CSS mirrors it for the right-hand side. ── */
  function camel() {
    return '<img class="art camel-art" src="assets/camel-gold.png?v=33" width="400" height="368" alt="" aria-hidden="true">';
  }

  /* ── A little desert: sand dunes with ripples, scattered grains and two small cacti ── */
  function dunes() {
    const r = rng(7);
    let s = '<defs><linearGradient id="sand-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6b070" stop-opacity=".34"/><stop offset="1" stop-color="#d6b070" stop-opacity="0"/></linearGradient></defs>';
    s += '<path d="M0 15C46 5 90 18 140 12S220 3 270 12S350 17 400 9V36H0Z" fill="url(#sand-fade)"/>';
    s += '<g fill="none" stroke="url(#f-line)" stroke-linecap="round" stroke-linejoin="round">';
    s += '<path d="M0 15C46 5 90 18 140 12S220 3 270 12S350 17 400 9" stroke-width="1.1"/>';
    s += '<path d="M0 24C60 17 112 28 182 22S306 17 400 25" stroke-width=".7" opacity=".8"/>';
    s += '<path d="M18 31q22 -4.4 44 0M120 31q26 -5 52 0M236 30q24 -4.6 48 0M330 31q22 -4.4 44 0" stroke-width=".55" opacity=".7"/>';
    // cacti: a stem with two bent arms
    [[176, 11], [230, 10]].forEach(([x, y]) => {
      s += `<path d="M${x} ${y}V${y - 15}M${x} ${y - 6}H${x - 4.6}V${y - 10.6}M${x} ${y - 8.6}H${x + 4.6}V${y - 12.6}" stroke-width="1.5"/>`;
    });
    s += '</g><g fill="url(#f-foil)">';
    for (let i = 0; i < 26; i++) s += `<circle cx="${n(8 + r() * 384)}" cy="${n(18 + r() * 16)}" r="${n(.5 + r() * .5)}" opacity=".75"/>`;
    s += '</g>';
    return svg('dunes-art', '0 -14 400 50', s);
  }

  /* ── Muggulu: a Telugu kolam chain, two threads looping around a row of dots ── */
  function muggulu() {
    const W = 400, c = 11, a = 6.6, step = 16;
    const wave = sign => {
      let d = '';
      for (let x = 0; x <= W; x += 2) d += `${x ? 'L' : 'M'}${x} ${n(c + sign * a * Math.sin(Math.PI * x / step))}`;
      return d;
    };
    let dots = '';
    for (let x = step / 2; x < W; x += step) dots += `<circle cx="${x}" cy="${c}" r="1.15"/>`;
    for (let x = step; x < W; x += step * 2) dots += `<circle cx="${x}" cy="${c - 9.4}" r=".7"/><circle cx="${x}" cy="${c + 9.4}" r=".7"/>`;
    return svg('muggulu-art', `0 0 ${W} 22`,
      `<g fill="none" stroke="url(#f-line)" stroke-width=".7"><path d="${wave(1)}"/><path d="${wave(-1)}"/></g><g fill="url(#f-foil)">${dots}</g>`,
      'preserveAspectRatio="xMidYMid meet"');
  }

  /* ── Leaf-and-pearl vine: section borders ── */
  function vine(seed = 21, {flip = false} = {}) {
    const r = rng(seed), W = 400, base = 18;
    const poly = Array.from({length: 161}, (_, i) => { const x = -4 + i * (W + 8) / 160; return [x, base + Math.sin(x / W * TAU * 2.5 + seed) * 4.5]; });
    let stem = `<path d="${polyPath(poly)}" fill="none" stroke="#56703f" stroke-width="1.5" stroke-dasharray="2.2 .6" stroke-linecap="round"/>`;
    let leaves = '', flowers = '', pearls = '';
    resample(poly, 12.5, 4).forEach(([x, y, a], k) => {
      const up = k % 2 === 0;
      leaves += use(r() < .5 ? 'e-leaf-a' : 'e-leaf-b', x, y, .95 + r() * .2, up ? a - 55 + (r() - .5) * 20 : a + 235 + (r() - .5) * 20);
    });
    const fl = resample(poly, 48, 22);
    const ids = ['e-rose-p', 'e-mari-o', 'e-rose-m', 'e-mari-y', 'e-rose-b'];
    fl.forEach(([x, y], k) => {
      flowers += use(ids[k % ids.length], x, y, 1.15, r() * 360) + use('e-bud', x + 9, y - 5, .9, 60) + use('e-bud', x - 9, y + 4, .9, -120);
      if (k < fl.length - 1) swag(x, y + 6, fl[k + 1][0], fl[k + 1][1] + 6, 9, 4.3).forEach(([px, py]) => { pearls += pearl(px, py, 1.5); });
    });
    return svg('vine-art', `0 0 ${W} 46`, raised(stem + pearls + leaves + flowers), flip ? 'style="transform:scaleY(-1)"' : '');
  }

  /* ── Flowering arch with hanging mogra strings (Two traditions) ── */
  function floralArch(seed = 31) {
    const r = rng(seed);
    const poly = archPoly(36, 324, 476, 196, 34);
    let leaves = '', flowers = '', strands = '';
    const pts = resample(poly, 8.5, 2);
    const ids = ['e-rose-p', 'e-mari-y', 'e-jasmine', 'e-rose-m', 'e-mari-o', 'e-jasmine', 'e-rose-b', 'e-mari-o2'];
    pts.forEach(([x, y, a], k) => {
      leaves += use(r() < .5 ? 'e-leaf-a' : 'e-leaf-b', x, y, 1 + r() * .25, a - 90 + 50 + (r() - .5) * 30);
      leaves += use(r() < .5 ? 'e-leaf-a' : 'e-leaf-b', x, y, .9 + r() * .2, a + 90 - 50 + (r() - .5) * 30);
      if (k % 3 === 1) flowers += use(ids[(k / 3 | 0) % ids.length], x + (r() - .5) * 3, y + (r() - .5) * 3, 1.05 + r() * .3, r() * 360);
    });
    flowers += use('e-rose-m', 180, 34, 1.7, 20) + use('e-mari-o', 166, 42, 1.2) + use('e-mari-y', 194, 42, 1.2) + use('e-jasmine', 180, 50, 1.2);
    const top = pts.filter(p => p[1] < 150);
    [-60, -40, -20, 0, 20, 40, 60].forEach((dx, i) => {
      const x = 180 + dx;
      const anchor = top.reduce((best, p) => Math.abs(p[0] - x) < Math.abs(best[0] - x) ? p : best, top[0]);
      const len = [34, 50, 64, 76, 64, 50, 34][i];
      strands += strand(x, anchor[1] + 8, len, r, {marigoldEvery: 6, roseChance: 0, scale: .85, end: 'drop'});
    });
    [[36, 476], [324, 476]].forEach(([x, y]) => { flowers += use('e-rose-p', x, y - 4, 1.4) + use('e-mari-o', x + (x < 180 ? 10 : -10), y - 12, 1); });
    return svg('arch-art', '0 0 360 490', raised(leaves + strands + flowers));
  }

  /* ── Jharokha frame in gold zari with flower clusters (Venue) ── */
  function jharokha(seed = 41) {
    const r = rng(seed);
    const B = 476;
    const outer = archPath(22, 338, B, 128, 18, .5);
    const inner = archPath(34, 326, B - 12, 134, 34, .5);
    const lines = cord(`${outer}Z`) + `<path d="${inner}Z" class="zari thin" pathLength="1"/>`;
    let pearls = '', clusters = '', leaves = '';
    resample(archPoly(34, 326, B - 12, 134, 34, .5), 13, 6).forEach(([x, y]) => { pearls += pearl(x, y, 1.7); });
    resample([[22, B - 8], [22, 150]], 24, 10).concat(resample([[338, B - 8], [338, 150]], 24, 10)).forEach(([x, y], k) => {
      leaves += use(k % 2 ? 'e-leaf-a' : 'e-leaf-b', x, y, 1, (x < 180 ? 1 : -1) * (k % 2 ? 40 : 140));
    });
    const cluster = (x, y, s) => use('e-leaf-a', x - 8, y, 1.2 * s, -60) + use('e-leaf-b', x + 8, y, 1.2 * s, 60) + use('e-leaf-a', x, y + 6, 1.1 * s, 180) +
      use('e-rose-m', x, y, 1.45 * s, r() * 360) + use('e-mari-o', x - 10 * s, y + 6 * s, 1 * s, r() * 360) + use('e-mari-y', x + 10 * s, y + 6 * s, .95 * s) + use('e-jasmine', x + 3, y - 11 * s, 1 * s);
    clusters += cluster(22, 136, 1) + cluster(338, 136, 1) + cluster(22, B - 6, .9) + cluster(338, B - 6, .9) + cluster(180, 22, 1.1);
    swag(102, 74, 258, 74, 18, 4.6).forEach(([x, y]) => { pearls += pearl(x, y, 1.8); });
    // Three stacked pictures (card, gold line, flowers), so stitching the line on never re-lights the embroidery.
    const vb = `0 0 360 ${B + 12}`;
    const card = `<path d="${outer}Z" fill="#12020a" opacity=".5" transform="translate(0 7)" filter="url(#v-soft)"/><path d="${outer}Z" fill="url(#v-ivory)"/>`;
    return svg('jharokha-art art-card', vb, card) + svg('art-lines', vb, lines) + svg('art-top', vb, raised(leaves + pearls + clusters));
  }

  /* ── Curtain of hanging garlands (Dress code) ── */
  function curtain(seed = 51) {
    const r = rng(seed), W = 400;
    let top = '', strings = '';
    for (let x = 0; x <= W; x += 11) top += use(r() < .5 ? 'e-leaf-a' : 'e-leaf-b', x, 10, 1, 180 + (r() - .5) * 60);
    for (let k = 0; k < 15; k++) {
      const x = 12 + k * 26.8;
      const len = 34 + Math.abs(k - 7) ** 1.35 * 14 + r() * 14;
      strings += strand(x, 14, len, r, {marigoldEvery: 5, roseChance: .25, scale: .9, end: k % 2 ? 'drop' : 'bell'});
    }
    for (let x = 0; x <= W; x += 12) top += use(Math.round(x / 12) % 2 ? 'e-mari-y' : 'e-mari-o', x, 9, .82, r() * 360);
    return svg('curtain-art', `0 0 ${W} 216`, raised(strings + top));
  }

  /* ── Kundan-and-pearl necklace (beneath the countdown) ── */
  function necklace(seed = 61) {
    const r = rng(seed);
    let s = '';
    const pts = swag(14, 8, 386, 8, 44, 6.2);
    pts.forEach(([x, y, a], k) => {
      if (k % 3 === 0) {
        s += use(k % 6 === 0 ? 'e-kundan-r' : 'e-kundan-e', x, y, 1.05, a);
        const mid = Math.abs(x - 200) / 186;
        const drops = 1 + Math.round((1 - mid) * 2);
        let dy = y + 6;
        for (let d = 0; d < drops; d++) { s += pearl(x, dy, 1.5); dy += 3.4; }
        s += use('e-drop', x, dy + 2.4, 1);
      } else s += pearl(x, y, 2.1);
    });
    const c = pts[Math.floor(pts.length / 2)];
    s += use('e-kundan-r', c[0], c[1] + 6, 1.6) + use('e-kundan-e', c[0], c[1] + 18, 1.3) + use('e-drop', c[0], c[1] + 30, 1.6);
    return svg('necklace-art', '0 0 400 104', raised(s));
  }

  /* ── Pearl-ringed medallion for countdown numbers ── */
  function medallionRing() {
    let s = `<circle cx="40" cy="40" r="31" fill="url(#e-wall)"/><circle cx="40" cy="40" r="31" fill="url(#e-satin)" opacity=".35"/>`;
    s += `<circle cx="40" cy="40" r="29" fill="none" stroke="url(#e-gold)" stroke-width="1.2" stroke-dasharray="2 .6"/>`;
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; s += pearl(40 + Math.cos(a) * 34.5, 40 + Math.sin(a) * 34.5, 2.9); }
    return svg('medal-art', '0 0 80 80', raised(s));
  }

  /* ── Door monogram: a scalloped satin plaque ringed in pearls and zari ── */
  function monogram(guestLine) {
    const rx = 66, ry = 78, cx = 80, cy = 92, N = 20;
    let d = '';
    for (let i = 0; i <= N; i++) {
      const a = -Math.PI / 2 + i / N * TAU;
      const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      if (i === 0) { d += `M${n(x)} ${n(y)}`; continue; }
      const m = a - TAU / N / 2;
      d += `Q${n(cx + Math.cos(m) * rx * 1.12)} ${n(cy + Math.sin(m) * ry * 1.1)} ${n(x)} ${n(y)}`;
    }
    let s = `<path d="${d}Z" fill="url(#e-wall)"/><path d="${d}Z" fill="url(#e-satin)" opacity=".4"/>`;
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; s += pearl(cx + Math.cos(a) * (rx - 4), cy + Math.sin(a) * (ry - 4), 2.3); }
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 11}" ry="${ry - 11}" fill="none" stroke="url(#e-gold)" stroke-width="1.8" stroke-dasharray="2.4 .7"/>`;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 15}" ry="${ry - 15}" fill="none" stroke="url(#e-gold)" stroke-width=".6"/>`;
    s += use('e-mari-o', cx, cy - ry + 2, 1.15) + use('e-leaf-a', cx - 12, cy - ry + 4, 1, -70) + use('e-leaf-b', cx + 12, cy - ry + 4, 1, 70);
    s += use('e-rose-m', cx, cy + ry - 2, 1.1) + use('e-leaf-a', cx - 12, cy + ry - 4, 1, -110) + use('e-leaf-b', cx + 12, cy + ry - 4, 1, 110);
    const text = `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-family="Cormorant, serif" font-size="40" fill="#5c1a2e" letter-spacing="1">K<tspan font-style="italic" font-size="28" fill="#a8803e" dx="5" dy="-2">&amp;</tspan><tspan dx="5" dy="2">H</tspan></text>` +
      `<text x="${cx}" y="${cy + 34}" text-anchor="middle" font-family="Cormorant, serif" font-size="7.6" letter-spacing="1.4" fill="#7a5458" dx=".7">24 · 25 · II · 2027</text>` +
      `<path d="M${cx - 24} ${cy - 26}H${cx - 6}M${cx + 6} ${cy - 26}H${cx + 24}" stroke="url(#e-gold)" stroke-width=".8"/><path d="M${cx} ${cy - 29.5}l3.5 3.5-3.5 3.5-3.5-3.5z" fill="url(#e-gold)"/>`;
    return svg('monogram-art', '0 0 160 184', raised(s) + text);
  }

  /* ── Timeline icons ── */
  /* Haldi: a brass thali heaped with turmeric paste, turmeric roots and a small katori */
  function iconHaldi() {
    const r = rng(71);
    let s = `<ellipse cx="0" cy="14" rx="31" ry="9" fill="url(#e-goldh)"/><path d="M-31 14Q-30 21 0 23Q30 21 31 14Z" fill="url(#e-gold)"/><path d="M-31 14Q-30 21 0 23Q30 21 31 14Z" fill="url(#e-satin-d)"/>`;
    s += `<ellipse cx="0" cy="14" rx="26" ry="6.2" fill="url(#e-gold)"/><ellipse cx="0" cy="14.4" rx="22" ry="4.6" fill="#b88a3a" opacity=".5"/>`;
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; s += pearl(Math.cos(a) * 28.6, 14 + Math.sin(a) * 7.5, 1); }
    // the heap of turmeric
    s += `<path d="M-14 15Q-10 -2 0 -7Q10 -2 14 15Q0 19 -14 15Z" fill="url(#e-my)"/><path d="M-14 15Q-10 -2 0 -7Q10 -2 14 15Q0 19 -14 15Z" fill="url(#e-satin)" opacity=".4"/>`;
    for (let i = 0; i < 22; i++) { const x = (r() - .5) * 22, top = -6 + Math.abs(x) * 1.1; s += `<circle cx="${n(x)}" cy="${n(top + r() * (15 - top + 4))}" r="${n(.6 + r() * .5)}" fill="url(#e-mo)" opacity=".8"/>`; }
    // two turmeric roots
    [[-23, 12, -24], [-18, 15, 18]].forEach(([x, y, rot]) => {
      s += `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-7 0C-7 -3 -2 -3.4 1 -3C5 -2.6 8 -1 7.6 1C7 3.2 2 3.6 -2 3.2C-5 3 -7 2 -7 0Z" fill="#cf8a16"/><path d="M-7 0C-7 -3 -2 -3.4 1 -3" fill="none" stroke="#f0c25a" stroke-width=".7"/><path d="M-3 -2.6V3M1 -2.8V3.4M5 -1.6V2.6" stroke="#8c5a0e" stroke-width=".5"/></g>`;
    });
    // a katori with its own little heap
    s += `<path d="M16 8H30Q29 16 23 16Q17 16 16 8Z" fill="url(#e-gold)"/><path d="M16 8H30Q29 16 23 16Q17 16 16 8Z" fill="url(#e-satin-d)"/><ellipse cx="23" cy="8" rx="7" ry="1.9" fill="url(#e-goldh)"/><path d="M17.4 8Q23 -2 28.6 8Z" fill="url(#e-my)"/>`;
    s += use('e-mari-o', 26, 1, .8) + use('e-leaf-a', 10, 4, .9, 25) + use('e-leaf-b', -10, 3, .9, -30) + use('e-mari-y', -26, 4, .75) + use('e-jasmine', 4, 0, .8);
    return svg('icon-art', '-33 -13 66 38', raised(s));
  }
  /* Sangeet: a sitar, tilted on the diagonal, with ghungroo bells and a marigold */
  function iconSitar() {
    let s = '<g transform="rotate(-42)">';
    // strings, drawn first so the neck and gourd sit over their ends
    s += `<path d="M-1.6 18V-36M0 18V-36M1.6 18V-36" stroke="#e9dcc0" stroke-width=".35"/>`;
    // neck with arched frets
    s += `<rect x="-4" y="-34" width="8" height="52" rx="1.4" fill="url(#e-maroon)"/><rect x="-4" y="-34" width="8" height="52" rx="1.4" fill="url(#e-satin-v)" opacity=".5"/>`;
    for (let y = -28; y < 14; y += 4.6) s += `<path d="M-4 ${n(y)}Q0 ${n(y - 1.6)} 4 ${n(y)}" fill="none" stroke="url(#e-gold)" stroke-width=".8"/>`;
    // peg box and pegs
    s += `<path d="M-5.5 -34H5.5L4 -44H-4Z" fill="url(#e-goldh)"/><path d="M-5.5 -34H5.5L4 -44H-4Z" fill="url(#e-satin-d)"/>`;
    [-40, -36].forEach(y => { s += `<circle cx="-7" cy="${y}" r="1.6" fill="url(#e-goldr)"/><circle cx="7" cy="${y}" r="1.6" fill="url(#e-goldr)"/>`; });
    s += `<circle cx="0" cy="-45" r="1.4" fill="url(#e-goldr)"/>`;
    // the small upper gourd
    s += `<circle cx="0" cy="-22" r="4.8" fill="url(#e-goldr)" opacity=".92"/>`;
    // the large gourd with a gold inlay and a ring of pearls
    s += `<path d="M-5 14C-19 14 -22 30 -12 38C-6 43 6 43 12 38C22 30 19 14 5 14Z" fill="url(#e-maroon)"/><path d="M-5 14C-19 14 -22 30 -12 38C-6 43 6 43 12 38C22 30 19 14 5 14Z" fill="url(#e-satin)" opacity=".5"/>`;
    s += `<path d="M-12 34Q0 40 12 34M-14 28Q0 34 14 28M-12 22Q0 27 12 22" fill="none" stroke="url(#e-gold)" stroke-width=".9"/>`;
    for (let i = 0; i < 11; i++) { const a = Math.PI * .1 + i / 10 * Math.PI * .8; s += pearl(Math.cos(a) * 14, 27 + Math.sin(a) * 13.5, 1.15); }
    s += `<rect x="-5" y="17" width="10" height="2.4" rx="1" fill="url(#e-goldh)"/><path d="M-2 -1L0 -7L2 -1" fill="none" stroke="url(#e-gold)" stroke-width=".8"/>`;
    s += '</g>';
    // ghungroo bells and a marigold where the neck meets the gourd
    s += use('e-mari-o', -15, 14, .85) + use('e-leaf-a', -8, 20, .8, 140);
    [[18, 22], [23, 26], [27, 21]].forEach(([x, y]) => { s += `<path d="M${x} ${y - 5}V${y - 1.6}" stroke="#d6c4a3" stroke-width=".5"/>` + use('e-bell', x, y, .85); });
    return svg('icon-art', '-40 -32 80 72', raised(s));
  }
  function iconChhatri() {
    let s = `<path d="M0-2V40" stroke="url(#e-gold)" stroke-width="2"/>`;
    s += `<path d="M-30 6Q-28-20 0-24Q28-20 30 6Z" fill="url(#e-maroon)"/><path d="M-30 6Q-28-20 0-24Q28-20 30 6Z" fill="url(#e-satin)" opacity=".45"/>`;
    s += `<path d="M0-24Q-10-8-12 6M0-24Q10-8 12 6" fill="none" stroke="url(#e-gold)" stroke-width=".8"/>`;
    let hem = 'M-30 6';
    for (let x = -30; x < 30; x += 7.5) { hem += `Q${x + 3.75} 12 ${x + 7.5} 6`; }
    s += `<path d="${hem}" fill="url(#e-gold)" stroke="url(#e-gold)" stroke-width="1"/>`;
    for (let x = -26.25; x < 30; x += 7.5) s += pearl(x, 12.4, 1.5) + use('e-drop', x, 16.2, .7);
    s += `<circle cx="0" cy="-26" r="2.6" fill="url(#e-goldr)"/><path d="M0-28.5V-33" stroke="url(#e-gold)" stroke-width="1.2"/><circle cx="0" cy="-34" r="1.4" fill="url(#e-goldr)"/>`;
    s += use('e-mari-o', -30, 8, .7) + use('e-mari-y', 30, 8, .7);
    return svg('icon-art', '-38 -38 76 82', raised(s));
  }
  function iconKalash() {
    let s = '';
    [-62, -32, 0, 32, 62].forEach(a => { s += use('e-mango', 0, -12, .9, a); });
    s += `<ellipse cx="0" cy="-20" rx="9" ry="10.5" fill="url(#e-coconut)"/><path d="M-6-27Q0-32 6-27" fill="none" stroke="#5b3a20" stroke-width=".8"/>`;
    s += `<path d="M-16-10H16L13-5H-13Z" fill="url(#e-goldh)"/>`;
    s += `<path d="M-12-5C-26 3-25 26 0 28C25 26 26 3 12-5Z" fill="url(#e-gold)"/><path d="M-12-5C-26 3-25 26 0 28C25 26 26 3 12-5Z" fill="url(#e-satin-d)"/>`;
    s += `<path d="M-19 4Q0 9 19 4" fill="none" stroke="#b3123b" stroke-width="2" stroke-dasharray="1.6 .6"/>`;
    s += `<path d="M-10 27L-12 32H12L10 27" fill="url(#e-goldh)"/>`;
    s += use('e-mari-o', 0, 14, .75) + use('e-jasmine', -9, 13, .7) + use('e-jasmine', 9, 13, .7);
    return svg('icon-art', '-36 -40 72 76', raised(s));
  }
  function lotus() {
    let s = '';
    s += use('e-leaf-a', -16, 10, 1.5, -100) + use('e-leaf-b', 16, 10, 1.5, 100);
    [-64, -40, 40, 64].forEach(a => { s += `<path d="M0 10C${n(5)} 2 ${n(5)} -12 0 -20C-5 -12 -5 2 0 10Z" transform="rotate(${a} 0 10)" fill="url(#e-rosefill)"/><path d="M0 10C5 2 5-12 0-20C-5-12-5 2 0 10Z" transform="rotate(${a} 0 10)" fill="url(#e-satin)" opacity=".5"/>`; });
    [-20, 20, 0].forEach(a => { s += `<path d="M0 10C7 0 7-16 0-26C-7-16-7 0 0 10Z" transform="rotate(${a} 0 10)" fill="url(#e-rosefill)" stroke="#b85b76" stroke-width=".5"/><path d="M0 10C7 0 7-16 0-26C-7-16-7 0 0 10Z" transform="rotate(${a} 0 10)" fill="url(#e-satin)" opacity=".5"/>`; });
    s += pearl(-4, 8, 1.6) + pearl(0, 6.5, 1.8) + pearl(4, 8, 1.6);
    return svg('lotus-art', '-36 -30 72 46', raised(s));
  }

  /* ── Zari gift frame (Blessings) ── */
  function giftFrame(seed = 81) {
    const r = rng(seed);
    const cut = 26, W = 340, H = 300, x0 = 10, y0 = 14;
    const frame = (o) => `M${x0 + cut + o} ${y0 + o}H${x0 + W - cut - o}L${x0 + W - o} ${y0 + cut + o}V${y0 + H - cut - o}L${x0 + W - cut - o} ${y0 + H - o}H${x0 + cut + o}L${x0 + o} ${y0 + H - cut - o}V${y0 + cut + o}Z`;
    const lines = cord(frame(0)) + `<path d="${frame(8)}" class="zari thin" pathLength="1"/>`;
    let s = '';
    const poly = [[x0 + cut, y0], [x0 + W - cut, y0], [x0 + W, y0 + cut], [x0 + W, y0 + H - cut], [x0 + W - cut, y0 + H], [x0 + cut, y0 + H], [x0, y0 + H - cut], [x0, y0 + cut], [x0 + cut, y0]];
    resample(poly, 22, 11).forEach(([x, y, a], k) => {
      s += use(k % 2 ? 'e-leaf-a' : 'e-leaf-b', x, y, .95, a + (k % 2 ? -60 : -120));
      if (k % 3 === 0) s += use(k % 2 ? 'e-rose-b' : 'e-jasmine', x, y, .9, r() * 360);
    });
    [[x0, y0 + cut], [x0 + W, y0 + cut], [x0, y0 + H - cut], [x0 + W, y0 + H - cut]].forEach(([x, y]) => { s += use('e-rose-p', x, y, 1.3, r() * 360) + use('e-mari-y', x, y + (y < 200 ? 12 : -12), .9); });
    return svg('gift-art art-lines', `0 0 360 ${H + 30}`, lines) + svg('art-top', `0 0 360 ${H + 30}`, raised(s));
  }

  /* ── V2 ── */
  /* A marigold garland in four swags, a string of pearls behind it, mango leaves and a hanging string at each tie. */
  function garland(seed = 91) {
    const r = rng(seed), W = 400, posts = [0, 100, 200, 300, 400];
    let pearls = '', flowers = '', leaves = '', drops = '', ties = '';
    for (let i = 0; i < 4; i++) {
      const x1 = posts[i], x2 = posts[i + 1];
      swag(x1, 9, x2, 9, 22, 4.6).forEach(([x, y]) => { pearls += pearl(x, y, 1.45); });
      swag(x1, 9, x2, 9, 13, 8.6, 6).forEach(([x, y], k) => { flowers += use(['e-mari-o', 'e-mari-y', 'e-mari-o2', 'e-mari-y2'][(k + i) % 4], x, y, .6, r() * 360); });
    }
    posts.forEach((x, i) => {
      leaves += use('e-mango', x - 4, 9, .78, 204) + use('e-mango', x + 4, 9, .78, 156) + use('e-mango', x, 9, .9, 180);
      if (i > 0 && i < 4) drops += strand(x, 16, i === 2 ? 44 : 34, r, {marigoldEvery: 4, roseChance: 0, scale: .7, end: 'bell'});
      ties += use('e-rose-m', x, 9, 1.3, r() * 360) + use('e-jasmine', x - 9, 6, .8) + use('e-jasmine', x + 9, 6, .8);
    });
    return svg('garland-art', `0 0 ${W} 66`, raised(pearls + leaves + drops + flowers + ties));
  }

  /* A gilt diya; the flame is its own group so it can flicker. */
  function diya() {
    let s = `<path d="M-13.5 2C-12.6 10.4-6.4 14 0 14S12.6 10.4 13.5 2Q0 6-13.5 2Z" ${gilt()}/>`;
    s += `<ellipse cy="2" rx="13.5" ry="2.7" fill="#6e4514" stroke="${GILT}" stroke-width=".45"/><ellipse cy="2.2" rx="10.5" ry="1.7" fill="#e8b24a" opacity=".55"/>`;
    s += `<path d="M-9.6 8.2Q0 11.4 9.6 8.2" fill="none" stroke="${GILT}" stroke-width=".45"/>`;
    [-6, -2, 2, 6].forEach(x => { s += `<circle cx="${x}" cy="${n(11.4 - Math.abs(x) * .22)}" r=".8" fill="url(#e-ruby)"/>`; });
    s += `<path d="M-5 13.6L-6.4 16.4H6.4L5 13.6" ${gilt()}/>`;
    s += `<g class="flame"><path d="M0-19C4.8-11.4 6-5.6 0-.4C-6-5.6-4.8-11.4 0-19Z" fill="url(#v-flame)"/><path d="M0-9.6C2.2-6.4 2.6-3.6 0-1.4C-2.6-3.6-2.2-6.4 0-9.6Z" fill="#fff8dc"/></g>`;
    return svg('diya-art', '-16 -21 32 39', s);
  }

  /* ── Timeline scenes: a small painted roundel for each event, ringed in gilt and pearls ── */
  const INK = '#7a5a26';
  function scene(sky, body) {
    let ring = '';
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; ring += pearl(Math.cos(a) * 48.6, Math.sin(a) * 48.6, 1.75); }
    return svg('scene-art', '-51 -51 102 102',
      `<circle r="45" fill="url(#${sky})"/><g clip-path="url(#sc-clip)">${body}</g>` +
      `<circle r="45.3" fill="none" stroke="url(#f-foil)" stroke-width="2.4"/><circle r="44.1" fill="none" stroke="${GILT}" stroke-width=".35" opacity=".8"/>${ring}`);
  }
  const star = (x, y, s, fill = '#fbe6ad') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6Q.7-.7 6 0Q.7.7 0 6Q-.7.7-6 0Q-.7-.7 0-6Z" fill="${fill}"/>`;

  /* A picture of the couple in a gilt-and-pearl roundel: the top stays inside the ring, the hem spills over
     its lower edge. box = [x, y, width, height] in the roundel's units (radius 45). */
  function photoScene(bg, extras, src, [x, y, w, h]) {
    let ring = '';
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; ring += pearl(Math.cos(a) * 48.6, Math.sin(a) * 48.6, 1.75); }
    return svg('scene-art', '-51 -51 102 102',
      `<circle r="45" fill="url(#${bg})"/>${extras}` +
      `<circle r="45.3" fill="none" stroke="url(#f-foil)" stroke-width="2.4"/><circle r="44.1" fill="none" stroke="${GILT}" stroke-width=".35" opacity=".8"/>${ring}` +
      `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" clip-path="url(#sc-pop)" preserveAspectRatio="xMidYMid meet"/>`);
  }

  /* Wedding Muhurat: the couple walking together through falling rose petals (assets/wedding-pheras.webp,
     illustration by @mallikainvitestudio, credited under the timeline) */
  function sceneMuhuratCouple() {
    let petals = '';
    [[-35, -16, 22], [-31, 12, -30], [34, -12, 40], [33, 16, -15], [-20, -34, 70], [23, -33, -50]].forEach(([x, y, r]) => { petals += `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="2.2" transform="rotate(${r} ${x} ${y})" fill="#c8243f" opacity=".75"/>`; });
    return photoScene('sc-wed-soft', petals, 'assets/wedding-pheras.webp?v=1', [-30.5, -40, 61, 92]);
  }

  /* Baraat: the groom arriving on his decorated horse among dancing friends (assets/baraat-scene.webp).
     A full painted scene: it fills the roundel, set a little low with the sky continued above the turban,
     and the horse's hooves step out past the ring. */
  function sceneBaraatScene() {
    let ring = '';
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; ring += pearl(Math.cos(a) * 48.6, Math.sin(a) * 48.6, 1.75); }
    return svg('scene-art', '-51 -51 102 102',
      `<circle r="45" fill="#b3dbe2"/><image href="assets/baraat-scene.webp?v=1" x="-45" y="-41" width="90" height="90" clip-path="url(#sc-clip)" preserveAspectRatio="xMidYMid slice"/>` +
      `<circle r="45.3" fill="none" stroke="url(#f-foil)" stroke-width="2.4"/><circle r="44.1" fill="none" stroke="${GILT}" stroke-width=".35" opacity=".8"/>${ring}` +
      // the horse steps out: its lower legs (cut from the same picture, aligned to it) continue past the ring
      `<ellipse cx="-4" cy="60.6" rx="20" ry="2.6" fill="#5a3a24" opacity=".2"/>` +
      `<image href="assets/baraat-legs.png?v=1" x="-21.214" y="34.086" width="30.214" height="27.257"/>`);
  }

  /* Haldi: the couple on a marigold-and-jasmine jhula (assets/haldi-couple.webp) */
  function sceneHaldiCouple() {
    let confetti = '';
    [[-34, -14, 'e-mo'], [-30, 10, 'e-my'], [34, -10, 'e-my'], [31, 14, 'e-mo'], [-22, -32, 'e-my'], [24, -30, 'e-mo']].forEach(([x, y, g]) => { confetti += `<circle cx="${x}" cy="${y}" r="1.6" fill="url(#${g})"/>`; });
    return photoScene('sc-haldi-soft', confetti, 'assets/haldi-couple.webp?v=1', [-34, -31.5, 68, 82.2]);
  }

  /* Sangeet: the couple mid-twirl (assets/sangeet-couple.webp), under festoon lights and rising notes */
  function sceneSangeetCouple() {
    let lights = '';
    swag(-45, -17, 45, -17, 5, 6.4, 3).forEach(([x, y], k) => { lights += `<circle cx="${n(x)}" cy="${n(y)}" r="1.3" fill="${['#e9b949', '#d4637f', '#f6dc8e'][k % 3]}"/>`; });
    let s = `<path d="M-45-17Q0-7 45-17" fill="none" stroke="#c9a050" stroke-width=".35" opacity=".8"/>${lights}`;
    s += star(-30, -29, .42, '#d4a24a') + star(31, -27, .5, '#d4a24a') + star(36, 4, .3, '#d4a24a') + star(-37, 6, .3, '#d4a24a');
    const note = (x, y, sc, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})" fill="#b8904a"><ellipse rx="2.7" ry="2" transform="rotate(-22)"/><path d="M2.4-.6V-11.5Q6.5-10.5 7.2-6" fill="none" stroke="#b8904a" stroke-width="1.15" stroke-linecap="round"/></g>`;
    s += note(-31, 22, .8, -10) + note(31, 18, .65, 12);
    return photoScene('sc-sangeet-soft', s, 'assets/sangeet-couple.webp?v=1', [-32, -39, 64.3, 94]);
  }

  /* Haldi: the morning sun rising behind a brass urli heaped with turmeric, marigolds either side */
  function sceneHaldi() {
    let s = '';
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI + (i + .5) / 13 * Math.PI, long = i % 2 === 0, r0 = 23, r1 = long ? 40 : 33;
      s += `<path d="M${n(Math.cos(a) * r0)} ${n(-6 + Math.sin(a) * r0)}L${n(Math.cos(a) * r1)} ${n(-6 + Math.sin(a) * r1)}" stroke="#eda01f" stroke-width="${long ? 1.5 : 1}" stroke-linecap="round" opacity=".85"/>`;
    }
    s += `<circle cy="-6" r="19" fill="url(#e-my)"/><circle cy="-6" r="19" fill="none" stroke="#e39a17" stroke-width=".6"/>`;
    s += `<path d="M-50 10Q-24 3 0 8T50 9V50H-50Z" fill="#f9e2a6"/><path d="M-50 10Q-24 3 0 8T50 9" fill="none" stroke="#d9a53a" stroke-width=".6"/>`;
    // the urli and its heap
    s += `<path d="M-19 20Q-12 2 0 0Q12 2 19 20Q0 25-19 20Z" fill="url(#e-turmeric)" stroke="#c98810" stroke-width=".5"/>`;
    [[-7, 12], [3, 7], [8, 15], [-2, 17], [-11, 18], [12, 19], [0, 3.6], [-4.6, 7.4]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r=".9" fill="#e58d12"/>`; });
    s += `<path d="M-25 20C-24 33-13 37.5 0 37.500S24 33 25 20Q0 26-25 20Z" ${gilt(.5)}/>`;
    s += `<path d="M-25 20Q0 26 25 20" fill="none" stroke="${INK}" stroke-width=".5"/><path d="M-21.5 27Q0 32.5 21.5 27" fill="none" stroke="${INK}" stroke-width=".45" opacity=".8"/>`;
    [-12, -6, 0, 6, 12].forEach(x => { s += `<circle cx="${x}" cy="${n(31.6 - Math.abs(x) * .14)}" r="1" fill="url(#e-ruby)"/>`; });
    s += `<path d="M-25 20q-4.5-.5-4.5 2.5t5 2.5M25 20q4.5-.5 4.5 2.5t-5 2.5" fill="none" stroke="url(#f-foil)" stroke-width="1.5"/>`;
    s += `<path d="M-8 37L-10.5 41.5H10.5L8 37" ${gilt(.45)}/>`;
    s += use('e-leaf-a', -30, 34, 1, -40) + use('e-leaf-b', 30, 34, 1, 40) + use('e-mari-o', -33, 36, .82) + use('e-mari-y', -24, 41, .6) + use('e-mari-y2', 33, 36, .82) + use('e-mari-o2', 24, 41, .6);
    return scene('sc-haldi', s);
  }

  /* Sangeet: a crescent moon and stars, festoon lights, a pair of tabla and notes in the air */
  function sceneSangeet() {
    let s = `<path d="M-23-35a9.5 9.5 0 1 0 10.5 12.5a8 8 0 1 1-10.5-12.5Z" fill="#fbe6ad"/>`;
    s += star(14, -30, .62) + star(27, -17, .42) + star(2, -18, .36) + star(-33, -10, .4) + star(34, -2, .3) + star(-8, -37, .3);
    // festoon lights
    swag(-45, -9, 45, -9, 6, 7.5, 4).forEach(([x, y], k) => { s += `<circle cx="${n(x)}" cy="${n(y)}" r="1.25" fill="${['#ffd36a', '#ff9fb8', '#fff3c4'][k % 3]}"/>`; });
    s += `<path d="M-45-9Q0 3 45-9" fill="none" stroke="#e9c97c" stroke-width=".35" opacity=".7"/>`;
    s += `<path d="M-50 33Q0 27 50 33V50H-50Z" fill="#3a1238" opacity=".65"/>`;
    // bayan: the wide brass drum
    s += `<path d="M-29 13C-30.5 28-25 37-15 37S.5 28-1 13Z" ${gilt(.5)}/>`;
    [-24, -19.5, -15, -10.5, -6].forEach(x => { s += `<path d="M${x} 16Q${n(-15 + (x + 15) * 1.12)} 27 ${n(-15 + (x + 15) * .7)} 36" fill="none" stroke="${INK}" stroke-width=".45" opacity=".8"/>`; });
    s += `<ellipse cx="-15" cy="13" rx="14" ry="4.6" fill="#fbf1e0" stroke="url(#f-foil)" stroke-width="1.3"/><ellipse cx="-13.5" cy="13.3" rx="5.6" ry="1.9" fill="#2a1218"/>`;
    s += `<ellipse cx="-15" cy="37.5" rx="10.5" ry="2.8" fill="url(#e-ruby)" stroke="#e9c97c" stroke-width=".5"/>`;
    // dayan: the taller wooden drum
    s += `<path d="M5 8C3.5 20 5 34 8 36.5H24C27 34 28.5 20 27 8Z" fill="url(#e-maroon)" stroke="#e9c97c" stroke-width=".5"/>`;
    [8.5, 12.5, 16, 19.5, 23.500].forEach(x => { s += `<path d="M${x} 11L${n(16 + (x - 16) * .82)} 35" stroke="#e9c97c" stroke-width=".5" opacity=".9"/>`; });
    [10, 14, 18, 22].forEach(x => { s += `<rect x="${x - 1.2}" y="20" width="2.4" height="5" rx="1" fill="url(#f-foil)"/>`; });
    s += `<ellipse cx="16" cy="8" rx="11" ry="3.7" fill="#fbf1e0" stroke="url(#f-foil)" stroke-width="1.3"/><ellipse cx="16" cy="8.2" rx="4.6" ry="1.6" fill="#2a1218"/>`;
    s += `<ellipse cx="16" cy="37" rx="9.5" ry="2.6" fill="url(#e-ruby)" stroke="#e9c97c" stroke-width=".5"/>`;
    // notes
    const note = (x, y, sc, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})" fill="#fbe6ad" stroke="#fbe6ad"><ellipse rx="2.7" ry="2" transform="rotate(-22)" stroke="none"/><path d="M2.4-.6V-11.5Q6.5-10.5 7.2-6" fill="none" stroke-width="1.15" stroke-linecap="round"/></g>`;
    s += note(-3, -2, .95, -8) + note(33, 3, .7, 12) + note(-36, 6, .62, -14);
    return scene('sc-night', s);
  }

  /* Baraat: a caparisoned elephant carrying the groom in a canopied howdah */
  function sceneBaraat() {
    const E = 'fill="url(#sc-ele)" stroke="#6c5c70" stroke-width=".55"';
    let s = `<circle cx="-27" cy="-27" r="8" fill="#ffd98a" opacity=".8"/>`;
    s += star(22, -33, .5, '#e3a63c') + star(33, -19, .34, '#e3a63c') + star(-6, -38, .3, '#e3a63c');
    s += `<path d="M-50 34Q-10 29 50 33V50H-50Z" fill="#eec29f"/><path d="M-50 34Q-10 29 50 33" fill="none" stroke="#c98f5e" stroke-width=".5"/>`;
    // far legs, tail, body, near legs
    s += `<rect x="-15" y="16" width="8" height="18.5" rx="3" fill="#8d7e94" stroke="#6c5c70" stroke-width=".5"/><rect x="9" y="16" width="8" height="18.5" rx="3" fill="#8d7e94" stroke="#6c5c70" stroke-width=".5"/>`;
    s += `<path d="M-27 3Q-33 10-31 19" fill="none" stroke="#6c5c70" stroke-width="1.4" stroke-linecap="round"/><path d="M-31 19l-1.6 3.4M-31 19l1 3.6" stroke="#6c5c70" stroke-width=".8" stroke-linecap="round"/>`;
    s += `<ellipse cx="-5" cy="8" rx="23.5" ry="15.5" ${E}/>`;
    s += `<rect x="-25" y="15" width="8.5" height="20.5" rx="3.2" ${E}/><rect x="1" y="15" width="8.5" height="20.5" rx="3.2" ${E}/>`;
    [-25, 1].forEach(x => { s += `<path d="M${x + 1.400} 34.3h1.8M${x + 5.300} 34.3h1.8" stroke="#f6ead8" stroke-width="1.1" stroke-linecap="round"/>`; });
    // head, trunk, tusk, ear, eye
    s += `<path d="M30 7C36 12 35 22 31 26C28.5 29 32 32.5 35.5 29.5" fill="none" stroke="#6c5c70" stroke-width="6.6" stroke-linecap="round"/><path d="M30 7C36 12 35 22 31 26C28.5 29 32 32.5 35.5 29.5" fill="none" stroke="#b3a4b4" stroke-width="5.5" stroke-linecap="round"/>`;
    s += `<circle cx="21" cy="1" r="12" ${E}/>`;
    s += `<path d="M25 10Q31 15.5 35 11" fill="none" stroke="#6c5c70" stroke-width="2.8" stroke-linecap="round"/><path d="M25 10Q31 15.5 35 11" fill="none" stroke="#fff6e4" stroke-width="1.9" stroke-linecap="round"/>`;
    s += `<path d="M15-8C5-11 2 5 11 13C17 10 19 0 15-8Z" fill="#d3c6cf" stroke="#6c5c70" stroke-width=".55"/>`;
    s += `<circle cx="25" cy="-1.5" r="1.150" fill="#2a1a22"/>`;
    // forehead ornament and anklets
    s += `<path d="M19-11Q26-9 31-3Q26-3.5 24 1Q21-5 19-11Z" fill="url(#e-maroon)" stroke="url(#f-foil)" stroke-width=".8"/><circle cx="24.5" cy="-5" r="1" fill="url(#f-foil)"/>`;
    [-25, 1].forEach(x => { s += `<path d="M${x} 29.5h8.5" stroke="url(#f-foil)" stroke-width="1.3"/>`; });
    // jhool: the saddle cloth
    s += `<path d="M-21-5Q-5-11 11-5L12.5 17Q-5 22-22.5 17Z" fill="url(#e-maroon)" stroke="url(#f-foil)" stroke-width="1.1"/>`;
    s += `<path d="M-19-1.5Q-5-7 9-1.5M-20.5 12.5Q-5 17 10.5 12.5" fill="none" stroke="#e9c97c" stroke-width=".55"/>`;
    [[-12, 3], [-5, 1.500], [2, 3], [-12, 9.500], [-5, 8], [2, 9.500]].forEach(([x, y]) => { s += `<path d="M${x} ${y - 2}l1.7 2-1.7 2-1.7-2Z" fill="#f3d78c"/>`; });
    for (let x = -21; x <= 11; x += 4) s += `<circle cx="${x}" cy="${n(18.6 + (1 - Math.abs(x + 5) / 17) * 3.200)}" r="1.050" fill="url(#f-foil)"/>`;
    // howdah, canopy and the groom
    s += `<path d="M-16-15H6L4.5-7.5H-14.5Z" ${gilt(.45)}/><path d="M-13.5-15V-27M3.5-15V-27" stroke="url(#f-foil)" stroke-width="1.3"/>`;
    s += `<circle cx="-5" cy="-19.5" r="3.2" fill="#f1cfae" stroke="#9c7350" stroke-width=".4"/><path d="M-8.6-20.5Q-5-27.5-1.4-20.5Q-5-22.5-8.6-20.5Z" fill="url(#e-ruby)"/><circle cx="-5" cy="-24.5" r=".9" fill="url(#f-foil)"/>`;
    s += `<path d="M-8.5-15Q-5-18.5-1.5-15Z" fill="#fbf1e0" stroke="#9c7350" stroke-width=".35"/>`;
    s += `<path d="M-18.5-27Q-5-44.5 8.5-27Z" fill="url(#e-maroon)" stroke="url(#f-foil)" stroke-width=".9"/><path d="M-5-36Q-9-31-10.5-27M-5-36Q-1-31 .5-27" fill="none" stroke="#e9c97c" stroke-width=".45"/>`;
    for (let x = -17; x <= 7; x += 4) s += `<circle cx="${x}" cy="-25.8" r=".95" fill="url(#f-foil)"/>`;
    s += `<circle cx="-5" cy="-38.5" r="1.7" fill="url(#f-foil)"/>`;
    s += use('e-mari-o', -38, 38, .6) + use('e-mari-y', 39, 39, .55);
    return scene('sc-baraat', s);
  }

  /* Muhurat: a gilt mandap hung with marigolds, the sacred fire burning at its centre */
  function sceneMuhurat() {
    let s = star(-30, -22, .42) + star(31, -25, .5) + star(-37, 2, .3) + star(38, 4, .3) + star(-17, -37, .3) + star(17, -38, .26);
    let m = `<circle cy="16" r="24" fill="url(#sc-fire)"/>`;
    // dome and roof
    m += `<path d="M-21-15C-21-29-9-33 0-43C9-33 21-29 21-15Z" ${gilt(.5)}/><path d="M0-43V-15M-10.5-31.5Q-12-22-11.5-15M10.5-31.5Q12-22 11.5-15" fill="none" stroke="${INK}" stroke-width=".45" opacity=".8"/>`;
    m += `<circle cy="-45.5" r="2.3" ${gilt(.4)}/><path d="M0-48V-52" stroke="url(#f-foil)" stroke-width="1.1"/>`;
    [-30, 30].forEach(x => { m += `<path d="M${x - 6.500}-15Q${x}-27 ${x + 6.500}-15Z" ${gilt(.45)}/><circle cx="${x}" cy="-22.5" r="1.3" ${gilt(.3)}/>`; });
    m += `<rect x="-38" y="-15" width="76" height="5.5" rx="1" ${gilt(.5)}/>`;
    for (let x = -34; x <= 34; x += 6.800) m += `<path d="M${n(x - 3.400)}-9.5Q${n(x)}-4.5 ${n(x + 3.400)}-9.5Z" ${gilt(.35)}/>`;
    // pillars
    [-32, 32].forEach(x => {
      m += `<rect x="${x - 3}" y="-8" width="6" height="40" ${gilt(.5)}/><rect x="${x - 4.500}" y="-9.5" width="9" height="3.2" rx=".8" ${gilt(.4)}/><rect x="${x - 4.500}" y="28.5" width="9" height="3.5" rx=".8" ${gilt(.4)}/>`;
      m += `<path d="M${x - 3} 2h6M${x - 3} 12h6M${x - 3} 22h6" stroke="${INK}" stroke-width=".45" opacity=".8"/>`;
    });
    // marigold swags and hanging strings
    swag(-29, -8, 0, -8, 7, 3.3, 1.600).concat(swag(0, -8, 29, -8, 7, 3.3, 1.600)).forEach(([x, y], k) => { m += `<circle cx="${n(x)}" cy="${n(y)}" r="1.9" fill="url(#${k % 2 ? 'e-my' : 'e-mo'})"/>`; });
    [-14.5, 14.500].forEach(x => { for (let y = -1; y < 9; y += 3.300) m += `<circle cx="${x}" cy="${n(y + 2)}" r="1.350" fill="#fffaf0"/>`; });
    for (let y = -6; y < 4; y += 3.300) m += `<circle cx="0" cy="${n(y)}" r="1.5" fill="url(#e-my)"/>`;
    m += use('e-rose-p', 0, -8.5, .62);
    // steps, the kund and the fire
    m += `<rect x="-40" y="32" width="80" height="5" rx="1" ${gilt(.5)}/><rect x="-45" y="37" width="90" height="5" rx="1" ${gilt(.5)}/>`;
    m += `<path d="M-8 16C-13 21-11.5 27-7 31H7C11.5 27 13 21 8 16C8.5 20 6 22 5 19C4 13 1 10 0 4C-1 10-4 13-5 19C-6 22-8.5 20-8 16Z" fill="url(#v-flame)"/>`;
    m += `<path d="M0 14C3 19 4.5 23 2.5 29H-2.5C-4.5 23-3 19 0 14Z" fill="#fff6d0"/>`;
    m += `<path d="M-11 32L-8.5 25H8.5L11 32Z" fill="#a8562a" stroke="#f3d78c" stroke-width=".6"/><path d="M-9.5 28.5H9.5" stroke="#f3d78c" stroke-width=".4"/>`;
    s += `<g transform="translate(0 4) scale(.8)">${m}</g>`;
    return scene('sc-muhurat', s);
  }

  /* ══ The entrance: a carved gold arch, a rose-draped pavilion and the seal ══
        Drawn as stacked full-screen layers (same viewBox, same crop) so each can move on the compositor:
        the arch halves part, the greenery slides away, the view travels through the pavilion. */
  const GV = '0 0 400 860';
  const layer = (cls, body) => `<svg class="gate-svg ${cls}" viewBox="${GV}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${body}</svg>`;
  // A rose seen from above: five outer petals, four inner, a cupped spiral centre.
  function petalRose(id, grad, edge, core, turn) {
    const petal = 'M0 0C-5.4-1.6-6.6-8.2 0-10C6.6-8.2 5.4-1.6 0 0Z';
    let s = `<g id="${id}"><g transform="rotate(${turn})">`;
    for (let i = 0; i < 5; i++) s += `<path d="${petal}" transform="rotate(${i * 72})" fill="url(#${grad})" stroke="${edge}" stroke-width=".35"/>`;
    for (let i = 0; i < 4; i++) s += `<path d="${petal}" transform="rotate(${i * 90 + 40}) scale(.66)" fill="url(#${grad})" stroke="${edge}" stroke-width=".45"/>`;
    s += `<circle r="3.1" fill="${core}" stroke="${edge}" stroke-width=".35"/><path d="M.2-1.3A1.4 1.4 0 1 1-1.3.5M.4-2.6A2.6 2.6 0 0 1 2.2 1.5" fill="none" stroke="${edge}" stroke-width=".45" stroke-linecap="round"/>`;
    return s + '</g></g>';
  }
  function gDamask() {
    let d = '';
    [[24, 0], [0, 16], [48, 16]].forEach(([c, ph]) => {
      [1, -1].forEach(sg => {
        let p = '';
        for (let y = -2; y <= 66; y += 2) p += `${p ? 'L' : 'M'}${n(c + sg * 11 * Math.sin((y + ph) / 64 * TAU))} ${y}`;
        d += `<path d="${p}"/>`;
      });
    });
    return d;
  }
  function gDamaskDots() {
    let s = '';
    [[24, 16], [24, 48], [0, 0], [48, 0], [0, 32], [48, 32], [0, 64], [48, 64]].forEach(([x, y]) => {
      for (let i = 0; i < 4; i++) s += `<ellipse cx="${x}" cy="${y - 2.4}" rx="1.1" ry="2" transform="rotate(${i * 90} ${x} ${y})"/>`;
    });
    return s;
  }
  // The arch opening: a pointed arch broken into cusped lobes.
  function archOpening() {
    const L = 46, R = 354, sp = 330, ap = 70, half = (R - L) / 2, cx = 200;
    const curve = cubicPoly([L, sp], [L, sp - half * .62], [cx - half * .22, ap + half * .45], [cx, ap], 60)
      .concat(cubicPoly([cx, ap], [cx + half * .22, ap + half * .45], [R, sp - half * .62], [R, sp], 60).slice(1));
    const pts = [[L, sp]].concat(resample(curve, 1, 0).length ? (() => {
      let total = 0; for (let i = 1; i < curve.length; i++) total += Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]);
      return resample(curve, total / 13, total / 13).map(p => [p[0], p[1]]);
    })() : []);
    pts[pts.length - 1] = [R, sp];
    let d = `M${L} 900V${sp}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = mx - cx, dy = my - (sp + 20), k = 13 / Math.hypot(dx, dy);
      d += `Q${n(mx + dx * k)} ${n(my + dy * k)} ${n(x1)} ${n(y1)}`;
    }
    return {d: d + `V900Z`, curve, pts};
  }
  const gRosette = (x, y, r) => {
    let s = `<g transform="translate(${n(x)} ${n(y)})">`;
    for (let i = 0; i < 12; i++) s += `<ellipse cy="${n(-r * .62)}" rx="${n(r * .22)}" ry="${n(r * .42)}" transform="rotate(${i * 30})" ${gilt(.35)}/>`;
    return s + `<circle r="${n(r * .36)}" ${gilt(.35)}/><circle r="${n(r * .18)}" fill="url(#e-ruby)"/></g>`;
  };

  function gateBg() {
    return layer('g-bg', `<rect width="400" height="860" fill="url(#g-ivory)"/><rect width="400" height="860" fill="url(#g-damask)"/><rect width="400" height="860" fill="url(#g-light)"/>`);
  }

  function gateArch(side) {
    const {d, curve} = archOpening();
    let s = `<path d="M-60-60H460V920H-60Z${d}" fill="url(#g-panel)" fill-rule="evenodd"/>`;
    s += `<path d="M-60-60H460V920H-60Z${d}" fill="url(#g-damask-gold)" fill-rule="evenodd"/>`;
    // the carved band around the opening: stacked strokes give parallel mouldings either side of the edge
    s += `<path d="${d}" fill="none" stroke="#8c6628" stroke-width="42"/><path d="${d}" fill="none" stroke="url(#g-band)" stroke-width="39"/>`;
    s += `<path d="${d}" fill="none" stroke="#9c7434" stroke-width="28"/><path d="${d}" fill="none" stroke="url(#g-band)" stroke-width="26"/>`;
    s += `<path d="${d}" fill="none" stroke="#9c7434" stroke-width="18" stroke-dasharray="1.4 3.2" opacity=".55"/>`;
    s += `<path d="${d}" fill="none" stroke="#8c6628" stroke-width="7"/><path d="${d}" fill="none" stroke="#f6e2a8" stroke-width="5"/>`;
    resample(curve, 10.5, 4).forEach(([x, y]) => { s += pearl(x, y, 1.75); });
    s += `<path d="${d}" fill="none" stroke="#7a5620" stroke-width=".7" transform="translate(0 0)"/>`;
    // ornament: rosettes in the spandrels, a crown at the apex, fine rules along the screen edges
    s += gRosette(62, 104, 20) + gRosette(338, 104, 20) + gRosette(200, 34, 13);
    [[22, 230], [378, 230], [22, 520], [378, 520]].forEach(([x, y]) => { s += gRosette(x, y, 9); });
    s += `<rect x="9" y="9" width="382" height="842" fill="none" stroke="#8c6628" stroke-width=".9"/><rect x="14" y="14" width="372" height="832" fill="none" stroke="#8c6628" stroke-width=".45"/>`;
    return layer(`g-arch g-arch-${side}`, `<g clip-path="url(#g-clip-${side})">${s}</g>`);
  }

  function bananaLeaf(x, y, len, w, rot, flip = 1) {
    let s = `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip} 1)">`;
    s += `<path d="M0 0C${n(w * 1.1)} ${n(-len * .2)} ${n(w * .95)} ${n(-len * .72)} ${n(w * .1)} ${-len}C${n(-w * .7)} ${n(-len * .74)} ${n(-w * .95)} ${n(-len * .22)} 0 0Z" fill="url(#g-banana)" stroke="#355a2e" stroke-width=".6"/>`;
    s += `<path d="M0 0Q${n(w * .1)} ${n(-len * .5)} 0 ${-len}" fill="none" stroke="#d8e4b8" stroke-width="1.6" opacity=".8"/>`;
    for (let t = .12; t < .92; t += .07) { const yy = -len * t, ww = w * Math.sin(Math.PI * Math.min(.98, t + .05)) * .92; s += `<path d="M0 ${n(yy)}Q${n(ww * .5)} ${n(yy - 5)} ${n(ww)} ${n(yy - 9)}M0 ${n(yy)}Q${n(-ww * .5)} ${n(yy - 5)} ${n(-ww)} ${n(yy - 9)}" fill="none" stroke="#3b6233" stroke-width=".45" opacity=".55"/>`; }
    return s + '</g>';
  }
  function gateFoliage(side) {
    const r = rng(side === 'l' ? 501 : 733);
    let s = '';
    if (side === 'l') {
      s += bananaLeaf(40, 860, 250, 50, -34) + bananaLeaf(66, 850, 280, 54, -14) + bananaLeaf(30, 840, 200, 46, -58) + bananaLeaf(96, 860, 210, 44, 6);
      // a jasmine branch climbing the left side of the arch
      const stem = cubicPoly([104, 640], [70, 540], [112, 440], [86, 330], 80);
      s += `<path d="${polyPath(stem)}" fill="none" stroke="#5f7a48" stroke-width="2" stroke-linecap="round"/>`;
      resample(stem, 15, 6).forEach(([x, y, a], k) => {
        const out = k % 2 ? 1 : -1;
        s += use(r() < .5 ? 'e-leaf-a' : 'e-leaf-b', x, y, 1.5, a + 90 * out + (r() - .5) * 30);
        if (k % 2 === 0) s += use('e-jasmine', x + out * 9, y - 4, 1.5 + r() * .5, r() * 72);
        else s += use('e-bud', x + out * 7, y - 6, 1.3, out * 30);
      });
    } else {
      s += bananaLeaf(360, 860, 250, 50, 34, -1) + bananaLeaf(334, 850, 280, 54, 14, -1) + bananaLeaf(370, 840, 200, 46, 58, -1) + bananaLeaf(304, 860, 210, 44, -6, -1);
      // a leafy vine hanging from the right of the arch
      const stem = cubicPoly([318, 330], [290, 380], [324, 450], [300, 530], 60);
      s += `<path d="${polyPath(stem)}" fill="none" stroke="#5f7a48" stroke-width="1.8" stroke-linecap="round"/>`;
      resample(stem, 13, 4).forEach(([x, y, a], k) => {
        const out = k % 2 ? 1 : -1;
        s += use(k % 3 ? 'e-leaf-a' : 'e-leaf-b', x, y, 1.9 - k * .03, a + 70 * out);
        if (k % 4 === 1) s += use('e-jasmine', x - out * 6, y + 3, 1.4, r() * 72);
      });
    }
    return layer(`g-fol g-fol-${side}`, s);
  }

  // A heap of white roses (with the odd blush one), drawn back to front.
  function roseMound(cx, base, w, h, count, seed) {
    const r = rng(seed);
    let s = `<path d="M${cx - w / 2} ${base}Q${cx - w / 2} ${base - h * 1.05} ${cx} ${base - h * 1.1}Q${cx + w / 2} ${base - h * 1.05} ${cx + w / 2} ${base}Z" fill="url(#e-leaf)"/>`;
    const items = [];
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1, x = cx + u * w / 2, top = base - h * Math.sqrt(Math.max(0, 1 - u * u)) * (.85 + r() * .25);
      items.push([x, top + r() * (base - top) * .9, r()]);
    }
    items.sort((a, b) => a[1] - b[1]).forEach(([x, y, q]) => {
      if (q < .35) s += use(q < .17 ? 'e-leaf-a' : 'e-leaf-b', x + (q - .17) * 40, y + 3, 2, q * 900);
      s += use(q > .9 ? 'g-prose' : q > .45 ? 'g-wrose' : 'g-wrose2', x, y, 1.5 + q * 1.1, q * 360);
    });
    return s;
  }
  function gatePavilion() {
    const r = rng(907);
    let s = `<ellipse cx="200" cy="772" rx="150" ry="16" fill="#8a6a50" opacity=".14"/>`;
    // steps
    s += `<rect x="86" y="762" width="228" height="10" fill="#f1e2c6" stroke="${GILT}" stroke-width=".6"/><rect x="98" y="754" width="204" height="9" fill="#f5e8cf" stroke="${GILT}" stroke-width=".6"/><rect x="110" y="746" width="180" height="9" fill="#f8eedb" stroke="${GILT}" stroke-width=".6"/>`;
    // back pillars, then the couple walking in, then the front pillars
    [150, 250].forEach(x => { s += `<rect x="${x - 3.5}" y="560" width="7" height="187" fill="#e6d1a6" stroke="${GILT}" stroke-width=".4"/>`; });
    s += `<image href="assets/wedding-pheras.webp?v=1" x="152" y="600" width="96" height="144.8" preserveAspectRatio="xMidYMax meet"/>`;
    [125, 275].forEach(x => {
      s += `<rect x="${x - 7}" y="566" width="14" height="180" ${gilt(.6)}/>`;
      [x - 3.5, x, x + 3.5].forEach(fx => { s += `<path d="M${fx} 576V738" stroke="#8c6628" stroke-width=".5" opacity=".7"/>`; });
      s += `<rect x="${x - 10}" y="560" width="20" height="7" rx="1.5" ${gilt(.5)}/><rect x="${x - 10}" y="738" width="20" height="8" rx="1.5" ${gilt(.5)}/>`;
    });
    // cusped arch between the front pillars, and a hanging lamp
    s += `<path d="M132 610Q134 588 150 584Q156 568 172 570Q180 556 200 556Q220 556 228 570Q244 568 250 584Q266 588 268 610" fill="none" stroke="url(#f-foil)" stroke-width="3.2"/><path d="M132 610Q134 588 150 584Q156 568 172 570Q180 556 200 556Q220 556 228 570Q244 568 250 584Q266 588 268 610" fill="none" stroke="#8c6628" stroke-width=".5"/>`;
    s += `<path d="M200 560V574" stroke="#a37a34" stroke-width=".7"/><path d="M194 574H206L203 584H197Z" ${gilt(.4)}/><circle cx="200" cy="587" r="1.6" fill="url(#e-ruby)"/>`;
    // cornice
    s += `<rect x="98" y="536" width="204" height="24" ${gilt(.7)}/><path d="M98 543H302M98 553H302" stroke="#8c6628" stroke-width=".55"/>`;
    for (let x = 102; x < 300; x += 6) s += `<rect x="${x}" y="545" width="3" height="6" fill="#a37a34" opacity=".6"/>`;
    // dome, ribs, finial and corner urns
    s += `<path d="M106 536C106 468 158 440 200 410C242 440 294 468 294 536Z" fill="url(#g-glass)" stroke="url(#f-foil)" stroke-width="2"/>`;
    for (let k = -3; k <= 3; k++) s += `<path d="M200 412Q${200 + k * 34} ${452 + Math.abs(k) * 4} ${200 + k * 29} 536" fill="none" stroke="${k === 0 ? '#c9a050' : 'url(#f-foil)'}" stroke-width="${k === 0 ? 1.8 : 1.3}"/>`;
    s += `<path d="M118 492Q200 470 282 492" fill="none" stroke="url(#f-foil)" stroke-width="1.4"/><path d="M110 516Q200 498 290 516" fill="none" stroke="url(#f-foil)" stroke-width="1.2"/>`;
    s += `<path d="M192 412Q200 400 208 412Z" ${gilt(.5)}/><ellipse cx="200" cy="398" rx="6" ry="7" ${gilt(.5)}/><path d="M200 391V376" stroke="#c9a050" stroke-width="1.6"/><circle cx="200" cy="374" r="2.4" ${gilt(.4)}/>`;
    [104, 296].forEach(x => { s += `<path d="M${x - 6} 536Q${x - 8} 522 ${x} 516Q${x + 8} 522 ${x + 6} 536Z" ${gilt(.5)}/><path d="M${x} 516V506" stroke="#c9a050" stroke-width="1.2"/><circle cx="${x}" cy="505" r="1.8" ${gilt(.35)}/>`; });
    // white roses along the cornice and cascading down the front pillars
    let roses = '';
    for (let x = 100; x <= 300; x += 8.5) roses += use(r() < .5 ? 'e-leaf-a' : 'e-leaf-b', x, 532, 1.4, 180 + (r() - .5) * 120);
    for (let x = 100; x <= 300; x += 9) roses += use(r() < .1 ? 'g-prose' : r() < .5 ? 'g-wrose' : 'g-wrose2', x + (r() - .5) * 3, 532 + (r() - .5) * 5, 1.15 + r() * .35, r() * 360);
    [[104, 534], [296, 534]].forEach(([x, y]) => { roses += roseMound(x, y + 22, 44, 30, 16, x); });
    [125, 275].forEach((x, i) => {
      for (let y = 566, k = 0; y < 690; y += 9, k++) {
        const sc = 1.5 - k * .055;
        roses += use(k % 2 ? 'e-leaf-a' : 'e-leaf-b', x + (k % 2 ? 9 : -9), y, 1.3, k % 2 ? 60 : -60) + use(r() < .12 ? 'g-prose' : 'g-wrose', x + (r() - .5) * 6, y, sc, r() * 360);
      }
    });
    s += roses;
    // the big rose mounds either side of the steps
    s += roseMound(70, 880, 230, 150, 70, 11) + roseMound(330, 880, 230, 150, 70, 23);
    return layer('g-pav', s);
  }

  function gateSeal() {
    let s = `<circle cx="200" cy="236" r="64" fill="#fff"/><circle cx="200" cy="236" r="64" fill="none" stroke="#c9a050" stroke-width="1.5"/><circle cx="200" cy="236" r="68.5" fill="none" stroke="#d8b261" stroke-width="1.6"/>`;
    s += `<image href="assets/seal-gold.png?v=56" x="143" y="177.5" width="114" height="118.6"/>`;
    const sprig = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">${use('e-leaf-a', -12, 2, 1.7, -70)}${use('e-leaf-b', 12, 4, 1.6, 70)}${use('e-leaf-a', 2, 12, 1.5, 175)}${use('g-prose', 0, 0, 1.55)}${use('g-prose', -13, 9, 1.05, 40)}${use('g-wrose', 12, -9, 1, 80)}${use('e-bud', -20, -4, 1.3, -60)}</g>`;
    s += sprig(124, 172, -28) + sprig(277, 302, 152);
    s += `<text x="200" y="336" text-anchor="middle" font-family="Cormorant, 'Cormorant Garamond', Georgia, serif" font-weight="600" font-size="13.5" letter-spacing="3.4" fill="#8a6326">24 &amp; 25 FEBRUARY 2027</text>`;
    return layer('g-seal', s);
  }
  const gateGlow = () => layer('g-glow', `<circle cx="200" cy="236" r="130" fill="url(#g-glow)"/>`);
  const gateDrawn = () => [gateBg(), gateFoliage('l'), gateFoliage('r'), gatePavilion(), gateArch('l'), gateArch('r'), gateGlow(), gateSeal()];

  /* The entrance in use: a painted arch-and-pavilion scene (assets/entrance.webp, by a friend of the couple), with
     the couple's own wedding illustration walking up into the pavilion, and the HK seal where the monogram sits. */
  const PV = '0 0 926 1617';
  const player = (cls, body) => `<svg class="gate-svg ${cls}" viewBox="${PV}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${body}</svg>`;
  function gateScene() {
    return player('g-bg', `<image href="assets/entrance.webp?v=5" width="926" height="1617"/>`);
  }
  function gateSealOver() {
    const cx = 464, cy = 437, R = 165;
    // a soft ivory halo, so the seal sits in light rather than on a patch of pattern
    let s = `<circle cx="${cx}" cy="${cy}" r="270" fill="url(#g-halo)"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#c9a050" stroke-width="3.2"/><circle cx="${cx}" cy="${cy}" r="${R + 10}" fill="none" stroke="#d8b261" stroke-width="3.4"/>`;
    // two crescents of roses and leaves hugging the ring from outside, clear of the lettering
    const r = rng(1207);
    const crescent = (a0, a1, heart) => {
      let leaves = '', flowers = '';
      const RR = 202, n = Math.round(Math.abs(a1 - a0) / 7);
      for (let i = 0; i <= n; i++) {
        const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, x = cx + Math.cos(a) * RR, y = cy + Math.sin(a) * RR;
        const tan = (a * 180 / Math.PI) + 90;
        leaves += use(i % 2 ? 'e-leaf-a' : 'e-leaf-b', x, y, 2.5 + r() * .5, tan + (i % 2 ? 62 : -62) + (r() - .5) * 20);
        if (i % 3 === 1) leaves += use('e-leaf-a', x + Math.cos(a) * 14, y + Math.sin(a) * 14, 2.2, tan + 180 + (r() - .5) * 40);
      }
      const at = (deg, rad = RR) => { const a = deg * Math.PI / 180; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]; };
      const span = a1 - a0;
      [[.5, 'g-prose', 2.7], [.32, 'g-wrose', 2.25], [.68, 'g-wrose2', 2.25], [.16, 'g-prose', 1.8], [.84, 'g-prose', 1.8]].forEach(([t, id, sc]) => {
        const [x, y] = at(a0 + span * t, RR + 4); flowers += use(id, x, y, sc, r() * 360);
      });
      [[.04, -1], [.96, 1]].forEach(([t, sg]) => { const [x, y] = at(a0 + span * t, RR + 2); flowers += use('e-bud', x, y, 2.4, a0 + span * t + 90 * sg); });
      const [hx, hy] = at(a0 + span * .5, RR + 22); flowers += use('e-jasmine', hx, hy, 2.4, r() * 72);
      return leaves + flowers;
    };
    s += crescent(-128, -52) + crescent(52, 128);   // mirror images: centred above and below the seal
    return player('g-seal', s);
  }
  const gateGlowOver = () => player('g-glow', `<circle cx="464" cy="437" r="270" fill="url(#g-glow-p)"/>`);
  const gateMono = () => player('g-mono', `<image href="assets/seal-gold.png?v=56" x="315.5" y="282.5" width="297" height="309"/>`);
  const gate = () => [gateScene(), gateGlowOver(), gateSealOver(), gateMono()];

  return {gate, gateDrawn, sceneBaraatScene, sceneHaldiCouple, sceneSangeetCouple, sceneMuhuratCouple, sceneHaldi, sceneSangeet, sceneBaraat, sceneMuhurat, garland, diya, defs, thoranam, haar, crest, divider, corner, temple, camel, dunes, muggulu, vine, floralArch, jharokha, curtain, necklace, medallionRing, monogram, iconHaldi, iconSitar, iconChhatri, iconKalash, lotus, giftFrame};
})();
