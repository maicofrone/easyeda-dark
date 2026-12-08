// EasyEDA Dark — settings popup
let S = null;
let timer = null;

const get = (obj, path) => path.split('.').reduce((o, k) => o[k], obj);
function set(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], obj)[last] = value;
}

function label(input) {
  const out = input.parentElement.querySelector('output');
  if (!out) return;
  const key = input.dataset.key;
  if (input.type === 'color') out.textContent = input.value;
  else if (key === 'ui.shade') out.textContent = shadeHex(+input.value);
  else out.textContent = input.value + '%';
}

// shows the gray that white turns into at this shade
function shadeHex(shade) {
  const v = Math.round((1 - shade / 100) * 255).toString(16).padStart(2, '0');
  return '#' + v + v + v;
}

function fill() {
  document.querySelectorAll('[data-key]').forEach(input => {
    const v = get(S, input.dataset.key);
    if (input.type === 'checkbox') input.checked = v;
    else input.value = v;
    label(input);
  });
  document.body.classList.toggle('off', !S.enabled);
  document.querySelectorAll('section[data-section]').forEach(sec => {
    sec.classList.toggle('off', !S[sec.dataset.section].enabled);
  });
}

// save after a short delay (browser storage limits writes per minute)
function save() {
  clearTimeout(timer);
  timer = setTimeout(() => eedSave(S), 150);
}

document.querySelectorAll('[data-key]').forEach(input => {
  input.addEventListener('input', () => {
    let v;
    if (input.type === 'checkbox') v = input.checked;
    else if (input.type === 'range') v = +input.value;
    else v = input.value;
    set(S, input.dataset.key, v);
    label(input);
    if (input.type === 'checkbox') fill();
    save();
  });
});

document.querySelectorAll('[data-reset]').forEach(btn => {
  btn.addEventListener('click', () => {
    const what = btn.dataset.reset;
    const d = JSON.parse(JSON.stringify(EED_DEFAULTS));
    if (what === 'all') S = d;
    else S[what] = d[what];
    fill();
    save();
  });
});

eedLoad().then(s => { S = s; fill(); });
