// Stone physics: sliding, curling, sweeping and collisions.
// Pure functions over plain stone objects {x, y, vx, vy, team, turn, live}
// so the AI can simulate candidate shots on clones and the aim preview can
// trace the same path the real stone will take.
import { SHEET, STONE_R, ICE, weightToSpeed } from './config.js';

export function makeStone(team, aim, weight, turn) {
  const speed = weightToSpeed(weight);
  return {
    team, turn, live: true, thrown: true,
    x: SHEET.cx, y: SHEET.hackY,
    vx: Math.sin(aim) * speed, vy: -Math.cos(aim) * speed,
    spin: turn, rest: false,
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }
export function distToButton(s) { return Math.hypot(s.x - SHEET.cx, s.y - SHEET.houseY); }
export function inHouse(s) { return s.live && distToButton(s) <= SHEET.rings[0] + STONE_R * 0.4; }
export function inGuardZone(s) {
  // Between the hog line and the front of the house, not counting the house.
  return s.live && s.y < SHEET.hogY && s.y > SHEET.houseY + SHEET.rings[0] - STONE_R;
}

// Advance every live stone by dt. `sweeping` is 0..1 for the delivered stone
// only: hard sweeping melts a film of water ahead of it, so it slides
// farther and curls less — the line visibly bends straighter.
export function stepStones(stones, dt, delivered = null, sweeping = 0, events = null) {
  for (const s of stones) {
    if (!s.live) continue;
    const speed = speedOf(s);
    if (speed <= 0) { s.rest = true; continue; }
    s.rest = false;
    const isDelivered = s === delivered;
    const sweep = isDelivered ? sweeping : 0;
    // Curl grows as the stone slows: late break is the soul of the sport.
    const curliness = Math.min(1.25, 0.35 + (1 - speed / ICE.maxSpeed));
    const lat = s.turn * ICE.curl * curliness * (1 - sweep * (1 - ICE.sweepCurl));
    const ux = s.vx / speed, uy = s.vy / speed;
    s.vx += -uy * lat * dt;
    s.vy += ux * lat * dt;
    const friction = ICE.friction * (1 - sweep * (1 - ICE.sweepFriction));
    const next = speed - friction * dt;
    if (next <= ICE.stopSpeed && speed < 26) { s.vx = 0; s.vy = 0; s.rest = true; }
    else {
      const scale = Math.max(next, 0) / speed;
      s.vx *= scale; s.vy *= scale;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    // Out of play: over the back line, past the hog on the way back, or
    // off either side line. (A stone that never crosses the far hog line
    // is judged when everything stops, in settle().)
    if (s.y < SHEET.backY - STONE_R || s.y > SHEET.bottom + 10 ||
        s.x < SHEET.left - 2 || s.x > SHEET.right + 2) {
      s.live = false; s.vx = 0; s.vy = 0;
      if (events) events.push({ type: 'out', stone: s });
    }
  }
  collide(stones, events);
}

function collide(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.live) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = STONE_R * 2;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Equal masses: exchange the normal components, softened a touch.
      const van = a.vx * nx + a.vy * ny, vbn = b.vx * nx + b.vy * ny;
      const rel = van - vbn;
      if (rel <= 0) continue;
      const impulse = rel * (1 + ICE.restitution) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // The struck stone picks up a whisper of the shooter's turn.
      b.turn = b.turn * 0.4 + a.turn * 0.3;
      if (events && rel > 18) events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: rel });
    }
  }
}

export function allRest(stones) {
  return stones.every((s) => !s.live || speedOf(s) === 0);
}

// Called once everything stops: a delivered stone that never crossed the
// hog line is removed, as the rule book demands.
export function settle(stones, delivered) {
  if (delivered && delivered.live && delivered.y - STONE_R > SHEET.hogY) {
    delivered.live = false;
    return 'hogged';
  }
  return null;
}

// Score an end: only the team holding shot stone counts, one point for
// each of its stones closer than the opponent's best. Blank end = nobody.
export function scoreEnd(stones) {
  const inPlay = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!inPlay.length) return { team: -1, points: 0, shot: null };
  const winner = inPlay[0].team;
  const bestOther = inPlay.find((s) => s.team !== winner);
  const limit = bestOther ? distToButton(bestOther) : Infinity;
  const points = inPlay.filter((s) => s.team === winner && distToButton(s) < limit).length;
  return { team: winner, points, shot: inPlay[0] };
}

export function shotStone(stones) {
  const inPlay = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  return inPlay[0] || null;
}

// Run a candidate delivery to rest on clones; used by the AI's shot search
// and by the dotted aim preview (which keeps the sampled path).
export function simulate(stones, team, aim, weight, turn, keepPath = false) {
  const sim = cloneStones(stones.filter((s) => s.live));
  const stone = makeStone(team, aim, weight, turn);
  sim.push(stone);
  const path = keepPath ? [{ x: stone.x, y: stone.y }] : null;
  let t = 0;
  while (!allRest(sim) && t < 14) {
    stepStones(sim, 1 / 90, stone, 0);
    t += 1 / 90;
    if (path && Math.round(t * 90) % 9 === 0) path.push({ x: stone.x, y: stone.y });
  }
  settle(sim, stone);
  return { stones: sim, stone, path };
}
