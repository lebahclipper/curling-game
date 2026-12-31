// Screenshot scenes (?shot=cover|aim|sweep|score). Each stages a real
// position through the game's own state — stones placed where honest shots
// leave them, a live brush trail, the scoreboard mid-match — so the frame
// is exactly what a player sees, never a mock-up.
import { SHEET } from './config.js';

function stone(team, x, y, turn = 1) {
  return { team, x, y, vx: 0, vy: 0, turn, spin: turn, live: true, thrown: true, rest: true, angle: (x * 7 + y * 3) % 6 };
}

// A rich third end: Ember shot stone buried behind a guard, Fjord counting
// second, stones of both colours in the rings — end, hammer and score on
// the board, exactly the complete game in one frame.
function midEnd(state) {
  state.end = 3;
  state.scores = [[2, 0, null, null], [0, 3, null, null]];
  state.hammer = 0;
  state.thrown = [4, 4];
  state.turnTeam = 0;
  state.stones = [
    stone(0, SHEET.cx - 14, SHEET.houseY + 10, 1),          // shot, on the button
    stone(1, SHEET.cx + 34, SHEET.houseY - 22, -1),         // Fjord second
    stone(0, SHEET.cx + 62, SHEET.houseY + 44, -1),         // Ember in the blue
    stone(1, SHEET.cx - 78, SHEET.houseY - 34, 1),          // Fjord top of house
    stone(0, SHEET.cx - 30, SHEET.houseY + 128, 1),         // centre guard
    stone(1, SHEET.cx + 96, SHEET.houseY + 96, -1),         // corner guard
    stone(1, SHEET.cx - 118, SHEET.houseY + 58, 1),         // wide Fjord stone
  ];
  state.message = 'Shot stone buried behind your guard. Aila must come around it — or take it out.';
}

export function stageShot(name, state) {
  state.trail = [];
  state.sparks = [];
  state.banner = null;
  state.delivered = null;
  state.sweep = 0;
  if (name === 'aim') {
    midEnd(state);
    state.phase = 'charge';
    state.aim = -0.055;
    state.turn = 1;
    state.weight = 0.46;
    state.message = 'In-turn draw around the guard: hold for weight, release, then sweep it home.';
    return;
  }
  if (name === 'sweep') {
    midEnd(state);
    state.end = 2;
    state.scores = [[2, null, null, null], [0, null, null, null]];
    state.hammer = 1;
    state.phase = 'sliding';
    state.thrown = [3, 3];
    const sliding = stone(0, SHEET.cx + 72, 438, -1);
    sliding.vx = -34; sliding.vy = -188; sliding.rest = false;
    state.stones.push(sliding);
    state.delivered = sliding;
    state.sweep = 0.92;
    state.weight = 0.5;
    // A glossy brush trail curving up the sheet behind the stone
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      state.trail.push({
        x: SHEET.cx + 118 - Math.sin(t * 2.2) * 44 + (i % 2 ? 9 : -9),
        y: 606 - t * 150,
        angle: (i % 2 ? 0.5 : -0.5),
        life: 0.35 + t * 0.65,
      });
    }
    state.message = 'Hard sweeping melts the ice: the stone runs farther and the curl bends straight.';
    return;
  }
  if (name === 'score') {
    midEnd(state);
    state.phase = 'endScore';
    state.thrown = [6, 6];
    state.endResult = { team: 0, points: 2, shot: state.stones[0] };
    state.scores = [[2, 0, 2, null], [0, 3, 0, null]];
    state.banner = { title: 'EMBER SCORES 2', sub: 'Hammer to Fjord · click to continue' };
    state.message = 'Two Ember stones beat Fjord’s best. The hammer changes hands.';
    return;
  }
  // Cover: the sweep scene at its richest — both teams in the house, a
  // guard up, brush trail on the ice, end/hammer/score all on screen.
  stageShot('sweep', state);
  // Restore the richer third-end board for the cover frame
  state.end = 3;
  state.scores = [[2, 0, null, null], [0, 3, null, null]];
  state.hammer = 0;
  state.thrown = [5, 4];
  state.message = 'End 3, hammer with Ember: draw around the guard, or sweep the take-out straight.';
}
