'use strict';
// Puts the saved look on the page before anything is drawn, so it never flashes the wrong colors.
// The looks are in version.js. Optional: an app with one look can leave this file and "looks" out.
if (APP.looks) {
  let look = {};
  try { look = JSON.parse(localStorage.getItem(APP.id + '.look')) || {}; } catch { /* starts with the standard look */ }
  const pick = (value, choices) => (choices.includes(value) ? value : choices[0]);
  Object.assign(document.documentElement.dataset, {
    look: pick(look.look, Object.keys(APP.looks)),
    mode: pick(look.mode, ['auto', 'light', 'dark']),
    text: pick(look.text, ['normal', 'large', 'xl', 'xxl']),
    contrast: look.contrast === true ? 'high' : 'normal'
  });
}
