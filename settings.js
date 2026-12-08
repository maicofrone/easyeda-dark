// EasyEDA Dark — default settings and load/save
// Used by content.js (page) and popup.js (settings popup).
/* eslint-disable no-unused-vars */
const EED_KEY = 'easyedaDark';

const EED_DEFAULTS = {
  enabled: true,          // turns everything on/off
  hideChat: true,         // hides the "Online Chat" button
  ui: {                   // interface (outer area)
    enabled: true,
    shade: 87,            // how dark white becomes: 87 = gray #212121; 100 = black
    brightness: 100,      // %
    contrast: 100,        // %
    saturation: 100,      // %
    sepia: 0,             // %
    grayscale: 0          // %
  },
  canvas: {               // canvas (drawing area)
    enabled: true,
    bg: '#212121',        // background
    grid: '#3b3b3b',      // grid
    lightness: 72,        // max lightness of colored lines (%): lower = more vivid
    brightness: 100,
    contrast: 100,
    saturation: 100,
    sepia: 0,
    grayscale: 0
  }
};

// merge saved settings with defaults (new fields get the default value)
function eedMerge(saved) {
  const s = saved || {};
  return {
    ...EED_DEFAULTS,
    ...s,
    ui: { ...EED_DEFAULTS.ui, ...(s.ui || {}) },
    canvas: { ...EED_DEFAULTS.canvas, ...(s.canvas || {}) }
  };
}

function eedLoad() {
  return new Promise(resolve => {
    chrome.storage.sync.get(EED_KEY, r => resolve(eedMerge(r && r[EED_KEY])));
  });
}

function eedSave(settings) {
  return new Promise(resolve => {
    chrome.storage.sync.set({ [EED_KEY]: settings }, resolve);
  });
}
