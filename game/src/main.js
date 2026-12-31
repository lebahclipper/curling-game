// Button & Broom — match flow and input. Four ends against Skip Aila:
// alternate stones, hammer throws last, closest to the button scores.
// Aim with the broom, charge the weight, then sweep the line straight.
import { VIEW, SHEET, TEAMS, ENDS, STONES_PER_END, shotWord } from './config.js';
import { makeStone, stepStones, allRest, settle, scoreEnd, simulate, inGuardZone, speedOf } from './physics.js';
import { chooseShot } from './ai.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

const state = {
  phase: 'title', paused: false,
  stones: [], delivered: null, trail: [], sparks: [],
  end: 1, scores: [Array(ENDS).fill(null), Array(ENDS).fill(null)],
  hammer: 0, turnTeam: 1, thrown: [0, 0],
  aim: 0, weight: 0.46, turn: 1, chargeDir: 1,
  sweep: 0, message: 'Welcome to the Aurora Sheet. Four ends, hammer throws last.',
  banner: null, endResult: null, preview: null,
  timer: 0, aiPlan: null, guardSnapshot: null, mouse: { x: 640, y: 300, scrub: 0 },
};

function total(team) { return state.scores[team].reduce((a, b) => a + (b || 0), 0); }
function stonesLeft(team) { return STONES_PER_END - state.thrown[team]; }
function say(msg) { state.message = msg; statusEl.textContent = msg; }

function startMatch() {
  state.scores = [Array(ENDS).fill(null), Array(ENDS).fill(null)];
  state.end = 1;
  state.hammer = 0; // Ember opens with the hammer — and the pressure
  startEnd();
  say('End 1. Fjord throws first; your hammer stone comes last. Draw one to the button!');
}
function startEnd() {
  state.stones = [];
  state.delivered = null;
  state.trail = [];
  state.thrown = [0, 0];
  state.banner = null;
  state.endResult = null;
  state.turnTeam = 1 - state.hammer;
  nextTurn();
}
function nextTurn() {
  if (state.thrown[0] >= STONES_PER_END && state.thrown[1] >= STONES_PER_END) return finishEnd();
  state.aim = 0; state.weight = 0.46; state.sweep = 0;
  if (state.turnTeam === 1) {
    state.phase = 'aiAim';
    state.timer = 1.15;
    const plan = chooseShot(state.stones, 1, stonesLeft(1), state.hammer);
    state.aiPlan = plan;
    state.aim = plan.aim; state.weight = plan.weight; state.turn = plan.turn;
    say(plan.call);
  } else {
    state.phase = 'aim';
    const last = stonesLeft(0) === 1;
    say(last && state.hammer === 0
      ? 'Hammer stone. The end is yours to take — call it well, skip.'
      : 'Your stone. Aim the broom, pick a turn, hold to charge the weight.');
  }
  refreshPreview();
}
function refreshPreview() {
  if (!['aim', 'charge', 'aiAim'].includes(state.phase)) { state.preview = null; return; }
  state.preview = simulate(state.stones, state.turnTeam, state.aim, state.weight, state.turn, true).path;
}

function deliver() {
  const team = state.turnTeam;
  // Free-guard snapshot: guards standing before one of the first four
  // stones may not be removed by the opponent.
  const throwNumber = state.thrown[0] + state.thrown[1] + 1;
  state.guardSnapshot = throwNumber <= 4
    ? state.stones.filter((s) => s.live && s.team !== team && inGuardZone(s)).map((s) => ({ stone: s, x: s.x, y: s.y }))
    : null;
  const stone = makeStone(team, state.aim, state.weight, state.turn);
  state.stones.push(stone);
  state.delivered = stone;
  state.thrown[team] += 1;
  state.phase = 'sliding';
  state.sweep = 0;
  state.preview = null;
  audio.ensureAudio();
  audio.releaseThump();
  audio.startRumble();
  say(`${TEAMS[team].name} delivers a ${shotWord(state.weight).toLowerCase()}…`);
}

function finishDelivery() {
  audio.stopRumble();
  const hogged = settle(state.stones, state.delivered);
  let note = '';
  if (hogged) note = 'Hogged! It never crossed the hog line — stone removed.';
  // Free guard zone ruling: restore any protected guard knocked out of
  // play and remove the delivered stone instead.
  if (state.guardSnapshot) {
    const removed = state.guardSnapshot.filter((g) => !g.stone.live);
    if (removed.length && state.delivered.live) {
      for (const g of removed) { g.stone.live = true; g.stone.x = g.x; g.stone.y = g.y; g.stone.vx = 0; g.stone.vy = 0; }
      state.delivered.live = false;
      note = 'Free guard zone! Protected guard restored, delivered stone removed.';
    }
  }
  state.guardSnapshot = null;
  const thrower = state.delivered ? state.delivered.team : state.turnTeam;
  state.delivered = null;
  state.sweep = 0;
  if (!note) note = restCommentary(thrower);
  if (note) say(note);
  state.turnTeam = 1 - state.turnTeam;
  // The hammer team must throw last: if alternation would break that
  // (it cannot with equal stones, but stay honest), hand it over.
  if (stonesLeft(state.turnTeam) === 0) state.turnTeam = 1 - state.turnTeam;
  state.timer = note ? 1.25 : 0.6;
  state.phase = 'between'; // hold the frame while the note reads
}

// One honest line about where the stone came to rest, skip-style.
function restCommentary(thrower) {
  const result = scoreEnd(state.stones);
  const mine = thrower === 0;
  if (result.team === thrower && result.points >= 2) {
    return mine ? `Counting ${result.points}! Aila is under real pressure now.` : `Fjord counts ${result.points} — answer needed, skip.`;
  }
  if (result.team === thrower) return mine ? 'Shot stone is yours. Protect it with a guard.' : 'Aila holds shot. Come around it or take it out.';
  if (result.team === 1 - thrower) return mine ? 'Still theirs — the next one has to be braver.' : 'You still hold shot. Make her chase.';
  return 'House is empty — a blank end favours the hammer.';
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.endResult = result;
  state.phase = 'endScore';
  if (result.team === -1) {
    state.scores[0][state.end - 1] = 0;
    state.scores[1][state.end - 1] = 0;
    state.banner = { title: `END ${state.end} BLANKED`, sub: `${TEAMS[state.hammer].name} keeps the hammer · click to continue` };
    say('Blank end — nobody counts, and the hammer stays where it was.');
  } else {
    state.scores[result.team][state.end - 1] = result.points;
    state.scores[1 - result.team][state.end - 1] = 0;
    state.banner = {
      title: `${TEAMS[result.team].name} SCORES ${result.points}`,
      sub: `Score ${total(0)} — ${total(1)} · click to continue`,
    };
    say(result.team === 0
      ? `${result.points} for Ember! The aurora approves.`
      : `Aila takes ${result.points}. Shake it off, skip.`);
    if (result.team === 0) audio.chime(result.points);
    state.hammer = 1 - result.team; // hammer to the team that did not score
  }
}

function advanceAfterEnd() {
  if (state.end >= ENDS) {
    state.phase = 'matchEnd';
    const [a, b] = [total(0), total(1)];
    state.banner = {
      title: a > b ? '🏆 EMBER WINS THE AURORA CUP' : b > a ? 'FJORD TAKES THE CUP' : 'HONOURS EVEN UNDER THE LIGHTS',
      sub: `Final score ${a} — ${b} · click for a rematch`,
    };
    say(a > b ? 'Champions of the Aurora Sheet!' : 'Good game. The rematch is one click away.');
    if (a > b) audio.chime(3);
    return;
  }
  state.end += 1;
  startEnd();
  say(`End ${state.end}. ${TEAMS[state.hammer].name} holds the hammer 🔨 — ${total(0)} to ${total(1)} so far.`);
}

// ---- input ---------------------------------------------------------------
function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.w,
    y: (event.clientY - rect.top) / rect.height * VIEW.h,
  };
}
let charging = false;
canvas.addEventListener('pointermove', (event) => {
  const p = toGame(event);
  const scrub = Math.abs(p.x - state.mouse.x);
  state.mouse = { x: p.x, y: p.y, scrub };
  if (state.phase === 'aim' && state.turnTeam === 0) {
    state.aim = Math.max(-0.22, Math.min(0.22, Math.atan2(p.x - SHEET.cx, SHEET.hackY - Math.min(p.y, SHEET.hackY - 60))));
    refreshPreview();
  }
  if (state.phase === 'sliding' && state.delivered && state.delivered.team === 0) {
    state.sweep = Math.min(1, state.sweep + scrub / 90);
    if (scrub > 26) audio.swish();
  }
});
canvas.addEventListener('pointerdown', (event) => {
  audio.ensureAudio();
  const p = toGame(event);
  state.mouse = { x: p.x, y: p.y, scrub: 0 };
  if (state.phase === 'title') return startMatch();
  if (state.phase === 'endScore') return advanceAfterEnd();
  if (state.phase === 'matchEnd') return startMatch();
  if (state.phase === 'aim' && state.turnTeam === 0) {
    // Clicking the turn buttons in the shot card flips the curl instead.
    if (p.x > 892 && p.x < 1220 && p.y > 192 && p.y < 232) {
      state.turn = p.x < 1056 ? -1 : 1;
      refreshPreview();
      return;
    }
    charging = true;
    state.phase = 'charge';
    state.weight = 0.06;
    state.chargeDir = 1;
  } else if (state.phase === 'sliding' && state.delivered && state.delivered.team === 0) {
    state.sweep = 1; // holding the mouse down is a full sweep call
  }
});
window.addEventListener('pointerup', () => {
  if (charging && state.phase === 'charge') {
    charging = false;
    deliver();
  }
});
const keys = new Set();
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  keys.add(event.code);
  audio.ensureAudio();
  if (event.code === 'KeyM') say(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
  if (event.code === 'KeyP') state.paused = !state.paused;
  if (event.code === 'KeyR' && state.phase !== 'title') startMatch();
  if (event.code === 'Enter' && state.phase === 'title') startMatch();
  if (event.code === 'Enter' && state.phase === 'endScore') advanceAfterEnd();
  if (event.code === 'Enter' && state.phase === 'matchEnd') startMatch();
  if (state.phase === 'aim' && state.turnTeam === 0) {
    if (event.code === 'KeyQ') { state.turn = -1; refreshPreview(); }
    if (event.code === 'KeyE') { state.turn = 1; refreshPreview(); }
    if (event.code === 'Space') {
      event.preventDefault();
      charging = true;
      state.phase = 'charge';
      state.weight = 0.06;
      state.chargeDir = 1;
    }
  }
});
window.addEventListener('keyup', (event) => {
  keys.delete(event.code);
  if (event.code === 'Space' && charging && state.phase === 'charge') {
    charging = false;
    deliver();
  }
});

// ---- main loop -------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused) update(dt);
  draw(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
function update(dt) {
  // Keyboard aiming nudges the broom; the preview follows.
  if (state.phase === 'aim' && state.turnTeam === 0) {
    const nudge = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    if (nudge) {
      state.aim = Math.max(-0.22, Math.min(0.22, state.aim + nudge * dt * 0.09));
      refreshPreview();
    }
  }
  if (state.phase === 'charge') {
    state.weight += state.chargeDir * dt * 0.85;
    if (state.weight >= 1) { state.weight = 1; state.chargeDir = -1; }
    if (state.weight <= 0.05) { state.weight = 0.05; state.chargeDir = 1; }
    refreshPreview();
  }
  if (state.phase === 'aiAim') {
    state.timer -= dt;
    if (state.timer <= 0) deliver();
  }
  if (state.phase === 'between') {
    state.timer -= dt;
    if (state.timer <= 0) nextTurn();
  }
  if (state.phase === 'sliding') {
    const mine = state.delivered && state.delivered.team === 0;
    if (keys.has('KeyS') && mine) state.sweep = Math.min(1, state.sweep + dt * 5);
    else if (!mine && state.delivered) {
      // Aila's sweepers only work when the stone is dying short of the
      // house: project where friction alone would stop it, then decide.
      const s = state.delivered;
      const stopY = s.y - (s.vy * s.vy) / (2 * 66);
      state.sweep = s.vy < -30 && stopY > SHEET.houseY + 46 ? 0.85 : 0;
    }
    else state.sweep = Math.max(0, state.sweep - dt * 1.6);
    const events = [];
    const steps = 3;
    for (let i = 0; i < steps; i++) stepStones(state.stones, dt / steps, state.delivered, state.sweep, events);
    for (const e of events) {
      if (e.type === 'clack') {
        audio.clack(e.power);
        for (let i = 0; i < 8; i++) {
          state.sparks.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.5) * 130, life: 0.7 });
        }
        if (e.power > 120) say('CRACK! What a take-out!');
      }
    }
    const s = state.delivered;
    if (s && s.live && speedOf(s) > 30) {
      audio.setRumble(speedOf(s), state.sweep);
      state.trailTimer = (state.trailTimer || 0) - dt;
      if (state.sweep > 0.15 && state.trailTimer <= 0) {
        state.trailTimer = 0.045;
        const speed = speedOf(s), ux = s.vx / speed, uy = s.vy / speed;
        state.trail.push({
          x: s.x + ux * 36, y: s.y + uy * 36,
          angle: Math.atan2(uy, ux) + (state.trail.length % 2 ? 0.6 : -0.6),
          life: 1,
        });
        if (state.trail.length > 70) state.trail.shift();
      }
    }
    if (allRest(state.stones)) finishDelivery();
  }
  for (const p of state.trail) p.life -= dt * 0.45;
  state.trail = state.trail.filter((p) => p.life > 0);
  for (const p of state.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.8; }
  state.sparks = state.sparks.filter((p) => p.life > 0);
  for (const s of state.stones) if (s.live && speedOf(s) > 2) s.angle = (s.angle || 0) + s.turn * dt * 0.9;
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = VIEW.w * (window.devicePixelRatio || 1);
  canvas.height = VIEW.h * (window.devicePixelRatio || 1);
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
  canvas.style.left = `${(window.innerWidth - VIEW.w * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - VIEW.h * scale) / 2}px`;
  ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
}
window.addEventListener('resize', resize);
resize();

if (params.has('shot')) {
  stageShot(params.get('shot'), state);
  refreshPreview();
  draw(ctx, state, 12.5); // one rich frame, aurora mid-drift
} else {
  requestAnimationFrame(frame);
}
