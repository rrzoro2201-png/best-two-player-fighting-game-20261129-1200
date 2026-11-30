'use strict';
// Senja Clash — shared constants, fighter definitions and controls.
// Original game: two rivals duel on a sunset harbour dock.

const GAME_W = 1280;
const GAME_H = 720;
const GROUND_Y = 604;
const GRAVITY = 0.9;
const WALK_SPEED = 4.2;
const JUMP_VEL = -15.5;
const ROUND_TIME = 60;
const ROUNDS_TO_WIN = 2;
const STAGE_LEFT = 70;
const STAGE_RIGHT = 1210;

// Attack data: startup/active/recovery in frames (60fps), damage, reach, knockback.
const ATTACKS = {
  light: { label: 'Jab', dmg: 6, range: 96, startup: 5, active: 4, recovery: 9, knock: 3.4, hitstun: 13, blockstun: 8, shake: 3, sound: 'punch' },
  heavy: { label: 'Kick', dmg: 12, range: 122, startup: 11, active: 5, recovery: 17, knock: 8.5, hitstun: 22, blockstun: 13, shake: 7, sound: 'heavy' },
};

const FIGHTERS = {
  bara: {
    id: 'bara', name: 'BARA', title: 'Ember Brawler',
    body: '#e8491d', dark: '#8f1d0c', light: '#ffb347', skin: '#f2c184', pants: '#3b2a4d',
    speed: 4.4, jumpVel: -15.5, hp: 100, heavyDmg: 13,
    desc: 'Fast fists, burning kicks.',
  },
  tirta: {
    id: 'tirta', name: 'TIRTA', title: 'Tide Striker',
    body: '#1d7fe8', dark: '#0c3a8f', light: '#7fe3ff', skin: '#e8b98a', pants: '#123a3a',
    speed: 4.0, jumpVel: -16.5, hp: 100, heavyDmg: 11,
    desc: 'Long reach, high jumps.',
  },
};

// P1 left side of the keyboard, P2 right side. Block is hold-back's friend: hold S / Down.
const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyK', heavy: 'KeyL' },
};

const GAME_KEYS = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyK', 'KeyL',
  'Enter', 'KeyR', 'KeyP', 'KeyM', 'Space',
]);
