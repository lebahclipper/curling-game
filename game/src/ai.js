// Skip Aila of Fjord: she reads the house, then searches a grid of real
// deliveries through the same physics the player faces — draws, guards,
// hit-and-rolls and take-outs all fall out of one honest evaluation.
import { SHEET, STONE_R } from './config.js';
import { simulate, scoreEnd, distToButton, inHouse, inGuardZone } from './physics.js';

// How good is this resting position for `team`? Shot stone and counting
// stones dominate; guards in front of our counters and buried stones earn
// a bonus; leaving the opponent shot with the hammer hurts most of all.
export function evaluate(stones, team, stonesLeft, hammerTeam) {
  const scored = scoreEnd(stones);
  let value = 0;
  if (scored.team === team) value += 90 + scored.points * 55;
  else if (scored.team === 1 - team) value -= 90 + scored.points * 55;
  for (const s of stones) {
    if (!s.live) continue;
    const d = distToButton(s);
    const mine = s.team === team;
    if (inHouse(s)) value += (mine ? 1 : -1) * Math.max(0, 46 - d * 0.34);
    else if (inGuardZone(s)) {
      // A guard only matters if it shields something of ours (or theirs).
      const shielded = stones.some((o) => o.live && o.team === s.team && inHouse(o) &&
        Math.abs(o.x - s.x) < STONE_R * 2.2 && o.y < s.y);
      value += (mine ? 1 : -1) * (shielded ? 26 : 7);
    }
  }
  // With the hammer and stones running out, a blank is better than giving
  // up a steal; without it, forcing one point is a quiet win.
  if (stonesLeft <= 1 && scored.team === -1) value += hammerTeam === team ? 24 : -10;
  return value;
}

// Search aim x weight x turn, keep the best few, then let Aila's hand
// wobble a little — more when the shot is a hero take-out than a draw.
export function chooseShot(stones, team, stonesLeft, hammerTeam, rng = Math.random) {
  const before = evaluate(stones, team, stonesLeft, hammerTeam);
  let best = null;
  for (const turn of [-1, 1]) {
    for (let aim = -0.20; aim <= 0.201; aim += 0.02) {
      for (let weight = 0.16; weight <= 0.961; weight += 0.04) {
        const { stones: after } = simulate(stones, team, aim, weight, turn);
        const value = evaluate(after, team, stonesLeft - 1, hammerTeam);
        if (!best || value > best.value) best = { aim, weight, turn, value };
      }
    }
  }
  const wobble = best.weight > 0.7 ? 0.012 : 0.007;
  const shot = {
    aim: best.aim + (rng() - 0.5) * 2 * wobble,
    weight: Math.min(0.98, Math.max(0.08, best.weight + (rng() - 0.5) * 0.03)),
    turn: best.turn,
  };
  shot.call = callFor(best, before, stones, team);
  return shot;
}

function callFor(best, before, stones, team) {
  const gain = best.value - before;
  if (best.weight > 0.72) return gain > 120 ? 'Aila calls the take-out!' : 'Aila goes after it…';
  if (best.weight < 0.37) return 'Aila puts up a guard.';
  if (best.weight < 0.60) {
    const shot = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
    return shot && shot.team !== team ? 'Aila draws around it…' : 'Aila draws to the button.';
  }
  return 'Aila hits and rolls.';
}

export { SHEET };
