'use strict';
/* Three short, soft sounds, made by the device. No sound files. They play only while sound is on. */
self.Sounds = (() => {
  let out = null;
  function note(from, to, start, length, loud, shape = 'sine') {
    const at = out.currentTime + start, wave = out.createOscillator(), level = out.createGain();
    wave.type = shape; wave.frequency.setValueAtTime(from, at); wave.frequency.linearRampToValueAtTime(to, at + length);
    level.gain.setValueAtTime(0, at); level.gain.linearRampToValueAtTime(loud, at + .03); level.gain.exponentialRampToValueAtTime(.0001, at + length);
    wave.connect(level).connect(out.destination); wave.start(at); wave.stop(at + length + .05);
  }
  const TUNES = {
    found: () => { note(523, 523, 0, .16, .12); note(784, 784, .11, .28, .12); },
    wrong: () => { note(150, 120, 0, .38, .16, 'triangle'); note(153, 121, 0, .38, .1, 'triangle'); }, // low and quiet on purpose
    done: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, f, i * .12, .32, .1)); }
  };
  function play(name) {
    try { out ??= new AudioContext(); if (out.state === 'suspended') out.resume(); TUNES[name](); } catch { /* a device without sound still plays the game */ }
  }
  return { play };
})();
