'use strict';
// Senja Clash — tiny WebAudio synth for fight sounds. No audio files, no network.
// The context is created lazily on the first key press or click, so browsers that
// block audio before a gesture stay silent instead of throwing.

let audioCtx = null;
let muted = false;

function audioEnsure() {
  if (audioCtx || muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
  } catch (e) { audioCtx = null; }
}

function audioResume() {
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function tone(freq, dur, type, vol, slideTo) {
  if (!audioCtx || muted) return;
  try {
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (e) { /* audio is decoration, never fatal */ }
}

function noiseBurst(dur, vol, filterFreq) {
  if (!audioCtx || muted) return;
  try {
    const t = audioCtx.currentTime;
    const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const f = audioCtx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq || 1200;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(vol || 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(audioCtx.destination);
    src.start(t);
  } catch (e) { /* audio is decoration, never fatal */ }
}

// One name per game moment. Every call is safe before any gesture (no-op).
function sfx(name) {
  if (!audioCtx || muted) return;
  audioResume();
  switch (name) {
    case 'punch': tone(150, 0.09, 'sine', 0.35, 55); noiseBurst(0.07, 0.22, 1800); break;
    case 'heavy': tone(95, 0.16, 'sine', 0.45, 38); noiseBurst(0.14, 0.3, 900); break;
    case 'block': tone(240, 0.06, 'square', 0.12, 180); noiseBurst(0.04, 0.1, 3200); break;
    case 'jump': tone(280, 0.14, 'sine', 0.1, 620); break;
    case 'land': noiseBurst(0.06, 0.12, 700); break;
    case 'bell': tone(880, 0.5, 'sine', 0.22); tone(1318, 0.4, 'sine', 0.1); break;
    case 'ko': tone(110, 1.1, 'sine', 0.4, 55); tone(165, 1.0, 'sine', 0.2, 82); noiseBurst(0.5, 0.25, 500); break;
    case 'win': [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.22, 'triangle', 0.18); }, i * 110); }); break;
    case 'select': tone(660, 0.08, 'triangle', 0.18, 880); break;
    default: break;
  }
}
