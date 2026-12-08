// EasyEDA Dark — runs on the editor page and inside the canvas (iframe)
//
// Interface (outer area): inverts each part of the interface except the path to the
// canvas, so the filter does not wash out the drawing colors.
//   Path: body > #main > #editorTabbar > #tabbar_bodies > div > iframe.editframe
//
// Canvas (drawing area): does what Dark Reader's Dynamic mode does.
// Keeps each color's hue and saturation and only changes lightness: dark colors get
// lighter, black becomes near-white, white becomes the background. It never changes
// drawing attributes: it generates CSS rules per color, so nothing reaches the saved file.
(() => {
  const isTop = window.top === window;
  let S = eedMerge(cached());

  // ---------- local cache: applies the theme on load, before storage responds ----------
  function cached() {
    try { return JSON.parse(localStorage.getItem(EED_KEY) || 'null'); } catch (e) { return null; }
  }
  function cache(s) {
    try { localStorage.setItem(EED_KEY, JSON.stringify(s)); } catch (e) { /* no cache */ }
  }

  // ---------- styles ----------
  function styleEl(id) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      (document.head || document.documentElement).appendChild(el);
    }
    return el;
  }

  function filters(o) {
    return `brightness(${o.brightness / 100}) contrast(${o.contrast / 100}) ` +
           `saturate(${o.saturation / 100}) sepia(${o.sepia / 100}) grayscale(${o.grayscale / 100})`;
  }

  // color white becomes after the interface filters (used to paint the path to the canvas)
  function uiBackground(o) {
    let v = 1 - o.shade / 100;                           // invert
    let c = [v, v, v];
    c = c.map(x => x * o.brightness / 100);              // brightness
    c = c.map(x => (x - 0.5) * o.contrast / 100 + 0.5);  // contrast
    const sp = o.sepia / 100;                            // sepia (gray stays gray under saturate and grayscale)
    if (sp > 0) {
      const [r, g, b] = c;
      const s = [0.393 * r + 0.769 * g + 0.189 * b, 0.349 * r + 0.686 * g + 0.168 * b, 0.272 * r + 0.534 * g + 0.131 * b];
      c = c.map((x, i) => x * (1 - sp) + s[i] * sp);
    }
    return toHex(c.map(x => Math.min(1, Math.max(0, x))));
  }

  function uiCss() {
    const parts = [];
    if (S.hideChat) parts.push('#jlcChatDragger { display: none !important; }');
    if (!S.enabled || !S.ui.enabled) return parts.join('\n');
    const o = S.ui;
    parts.push(`
body:has(> #main) > :not(#main),
#main > :not(#editorTabbar),
#editorTabbar > :not(#tabbar_bodies),
#tabbar_bodies > :not(:has(> iframe.editframe)),
#tabbar_bodies > * > :not(iframe.editframe) {
  filter: invert(${o.shade / 100}) hue-rotate(180deg) ${filters(o)} !important;
}
html:has(iframe.editframe), html:has(iframe.editframe) body,
#main, #editorTabbar, #tabbar_bodies, #tabbar_bodies > :has(> iframe.editframe) {
  background-color: ${uiBackground(o)} !important;
}`);
    return parts.join('\n');
  }

  function canvasCss() {
    if (!S.enabled || !S.canvas.enabled) return '';
    const o = S.canvas;
    const neutral = o.brightness === 100 && o.contrast === 100 && o.saturation === 100 &&
                    o.sepia === 0 && o.grayscale === 0;
    return `
html:has(svg#root) { ${neutral ? '' : `filter: ${filters(o)} !important;`} }
html:has(svg#root), html:has(svg#root) body { background: ${o.bg} !important; }
html:has(svg#root) #gridBg { fill: ${o.bg} !important; }
html:has(svg#root) #gridCell { fill: ${o.grid} !important; }
html:has(svg#root) #gridCell2 { stroke: ${o.grid} !important; }`;
    // #gridCell is the grid dot (filled); #gridCell2 is the grid line (stroke only).
    // Filling #gridCell2 turned each cell into a solid triangle.
  }

  // ---------- canvas color conversion ----------
  const MIN_LUM = 0.16;          // minimum perceived brightness of a colored line
  const BG_L = 0.17;             // light neutral (white) becomes this gray
  const seen = new Map();        // original color (lowercase) -> parsed RGB, or null if ignored
  let ctx = null;

  function parse(value) {
    const c = value.trim().toLowerCase();
    if (!c || c === 'none' || c === 'transparent' || c.startsWith('url(') ||
        c === 'currentcolor' || c === 'inherit') return null;
    ctx = ctx || document.createElement('canvas').getContext('2d');
    ctx.fillStyle = '#010203';
    ctx.fillStyle = c;
    const v = ctx.fillStyle;
    if (v === '#010203' && c !== '#010203') return null;       // invalid color
    if (v[0] === '#') return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
    const m = v.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(parseFloat);
    if (p[3] === 0) return null;
    return p.slice(0, 3).map(x => x / 255);
  }

  function toHsl([r, g, b]) {
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return [h / 6, s, l];
  }

  function toRgb(h, s, l) {
    if (s === 0) return [l, l, l];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const f = t => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
  }

  // perceived brightness (blue looks darker than green at the same HSL lightness)
  function luminance(rgb) {
    const lin = x => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
    return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
  }

  function toHex(c) {
    return '#' + c.map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  }

  function convert(rgb) {
    const maxL = S.canvas.lightness / 100;
    const minL = Math.min(0.55, maxL - 0.05);
    let [h, s, l] = toHsl(rgb);
    if (s < 0.12) {
      // neutral (black, gray, white): invert lightness
      l = Math.min(Math.max(1 - l, BG_L), 0.87);
      return toHex([l, l, l]);
    }
    // colored: dark gets lighter, light stays; hue and saturation kept
    if (l < 0.5) l = 1 - l;
    l = Math.min(Math.max(l, minL), maxL);
    let out = toRgb(h, s, l);
    // keep it readable on dark background: lighten up to a minimum perceived brightness
    while (luminance(out) < MIN_LUM && l < 0.9) {
      l += 0.01;
      out = toRgb(h, s, l);
    }
    // pure blue looks purple on dark: like Dark Reader, map 205°–245° to 205°–220°
    // (after the lightness step, so blue does not get darker)
    const deg = h * 360;
    if (deg > 205 && deg < 245) out = toRgb((205 + (deg - 205) * 15 / 40) / 360, s, l);
    return toHex(out);
  }

  function check(el) {
    let added = false;
    for (const a of ['fill', 'stroke']) {
      const v = el.getAttribute && el.getAttribute(a);
      if (!v) continue;
      const k = v.trim().toLowerCase();
      if (seen.has(k)) continue;
      const rgb = parse(k);
      seen.set(k, rgb);
      if (rgb) added = true;
    }
    return added;
  }

  function colorsCss() {
    if (!S.enabled || !S.canvas.enabled) return '';
    const rules = [];
    for (const [k, rgb] of seen) {
      if (!rgb) continue;
      const v = convert(rgb);
      const q = JSON.stringify(k);
      rules.push(`svg [fill=${q} i]{fill:${v} !important}`);
      rules.push(`svg [stroke=${q} i]{stroke:${v} !important}`);
    }
    return rules.join('\n');
  }

  let svgRoot = null;

  function watchCanvas(svg) {
    svgRoot = svg;
    svg.querySelectorAll('[fill],[stroke]').forEach(check);
    renderColors();
    new MutationObserver(recs => {
      let added = false;
      for (const r of recs) {
        if (r.type === 'attributes') {
          added = check(r.target) || added;
        } else {
          for (const n of r.addedNodes) {
            if (n.nodeType !== 1) continue;
            added = check(n) || added;
            n.querySelectorAll('[fill],[stroke]').forEach(el => { added = check(el) || added; });
          }
        }
      }
      if (added) renderColors();
    }).observe(svg, { subtree: true, childList: true, attributes: true, attributeFilter: ['fill', 'stroke'] });
  }

  // ---------- apply ----------
  function renderColors() {
    if (svgRoot) styleEl('easyeda-dark-colors').textContent = colorsCss();
  }

  function render() {
    if (isTop) styleEl('easyeda-dark-ui').textContent = uiCss();
    else styleEl('easyeda-dark-canvas').textContent = canvasCss();
    renderColors();
  }

  render();

  // saved settings: apply and store in the local cache
  eedLoad().then(s => { S = s; cache(S); render(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes[EED_KEY]) {
      S = eedMerge(changes[EED_KEY].newValue);
      cache(S);
      render();
    }
  });

  // canvas: wait for svg#root to appear (only exists inside the iframe)
  if (!isTop) {
    const found = () => {
      const svg = document.querySelector('svg#root');
      if (svg) { watchCanvas(svg); return true; }
      return false;
    };
    if (!found()) {
      const mo = new MutationObserver(() => { if (found()) mo.disconnect(); });
      mo.observe(document.documentElement || document, { childList: true, subtree: true });
      setTimeout(() => mo.disconnect(), 30000);
    }
  }
})();
