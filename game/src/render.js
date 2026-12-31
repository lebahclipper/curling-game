// Rendering: the whole rink from above — aurora sky, pine shore, wooden
// boards, pebbled ice, painted house — plus the scoreboard and shot card
// a skip actually reads. Everything is drawn; there are no image assets.
import { VIEW, SHEET, STONE_R, TEAMS, ENDS, STONES_PER_END, COLOURS, shotWord } from './config.js';
import { distToButton, inHouse } from './physics.js';

const C = COLOURS;
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, size, colour, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
// Deterministic pebble grain for the ice, so every frame matches.
function pebble(i) {
  let n = (i * 2654435761) >>> 0;
  n ^= n >> 13; n = (n * 1274126177) >>> 0;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#06101d'); grad.addColorStop(0.55, C.night2); grad.addColorStop(1, '#081a28');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Stars
  for (let i = 0; i < 130; i++) {
    const x = pebble(i * 3 + 1) * VIEW.w, y = pebble(i * 3 + 2) * 300;
    ctx.globalAlpha = 0.25 + pebble(i) * 0.6;
    ctx.fillStyle = '#dff3ff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Aurora ribbons drifting over the far shore
  const ribbons = [
    ['rgba(64,224,170,0.20)', 26, 0.9], ['rgba(80,180,255,0.16)', 52, 1.4],
    ['rgba(170,110,255,0.12)', 80, 0.6],
  ];
  for (const [colour, base, speed] of ribbons) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 32) {
      const y = base + Math.sin(x / 210 + time * 0.25 * speed) * 16 + Math.sin(x / 67 - time * 0.4 * speed) * 6;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = VIEW.w; x >= 0; x -= 32) {
      const y = base + 44 + Math.sin(x / 210 + time * 0.25 * speed) * 16;
      ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
  }
  // Pine silhouettes along both shores
  ctx.fillStyle = '#04101a';
  for (let i = 0; i < 26; i++) {
    const side = i % 2 === 0 ? 6 + pebble(i * 7) * 30 : VIEW.w - 36 - pebble(i * 7) * 30;
    const y = 120 + pebble(i * 7 + 3) * 560, h = 46 + pebble(i * 7 + 5) * 54;
    ctx.beginPath();
    ctx.moveTo(side, y); ctx.lineTo(side + 13, y - h); ctx.lineTo(side + 26, y);
    ctx.closePath(); ctx.fill();
  }
}

function drawSheet(ctx) {
  // Wooden boards around the ice
  ctx.fillStyle = C.woodDark;
  rr(ctx, SHEET.left - 22, SHEET.top - 16, SHEET.right - SHEET.left + 44, SHEET.bottom - SHEET.top + 32, 18); ctx.fill();
  ctx.fillStyle = C.wood;
  rr(ctx, SHEET.left - 14, SHEET.top - 9, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 18, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
  for (let y = SHEET.top; y < SHEET.bottom; y += 46) {
    ctx.beginPath(); ctx.moveTo(SHEET.left - 14, y); ctx.lineTo(SHEET.right + 14, y); ctx.stroke();
  }
  // Ice
  const ice = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, C.iceShade); ice.addColorStop(0.5, C.ice); ice.addColorStop(1, C.iceShade);
  ctx.fillStyle = ice;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  for (let i = 0; i < 900; i++) {
    const x = SHEET.left + pebble(i * 2) * (SHEET.right - SHEET.left);
    const y = SHEET.top + pebble(i * 2 + 1) * (SHEET.bottom - SHEET.top);
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.35)' : 'rgba(110,160,185,0.28)';
    ctx.fillRect(x, y, 2, 2);
  }
  // Painted lines: centre, tee, back, hog (red), hack
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(36,86,166,0.55)';
  ctx.beginPath(); ctx.moveTo(SHEET.cx, SHEET.top); ctx.lineTo(SHEET.cx, SHEET.bottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.left, SHEET.teeY); ctx.lineTo(SHEET.right, SHEET.teeY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.left, SHEET.backY); ctx.lineTo(SHEET.right, SHEET.backY); ctx.stroke();
  ctx.strokeStyle = 'rgba(214,58,47,0.85)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(SHEET.left, SHEET.hogY); ctx.lineTo(SHEET.right, SHEET.hogY); ctx.stroke();
  text(ctx, 'HOG LINE', SHEET.right - 8, SHEET.hogY - 14, 11, 'rgba(160,40,32,0.9)', 'right', 700, 'Arial, sans-serif');
  text(ctx, 'BACK LINE', SHEET.left + 8, SHEET.backY - 13, 11, 'rgba(36,86,166,0.85)', 'left', 700, 'Arial, sans-serif');
  // The house: blue ring, white, red ring, white, gold button
  const ringColours = [C.ringBlue, C.ringWhite, C.ringRed, C.ringWhite];
  SHEET.rings.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(SHEET.cx, SHEET.houseY, r, 0, Math.PI * 2);
    ctx.fillStyle = ringColours[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,80,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(SHEET.cx, SHEET.houseY, 7, 0, Math.PI * 2);
  ctx.fillStyle = C.button; ctx.fill();
  // The hack: two footholds the delivery pushes from
  ctx.fillStyle = '#33424e';
  rr(ctx, SHEET.cx - 26, SHEET.hackY + 12, 20, 12, 4); ctx.fill();
  rr(ctx, SHEET.cx + 6, SHEET.hackY + 12, 20, 12, 4); ctx.fill();
  text(ctx, 'THE HACK', SHEET.cx, SHEET.hackY + 40, 11, 'rgba(36,86,166,0.85)', 'center', 700, 'Arial, sans-serif');
}

export function drawStone(ctx, s, highlighted = false, time = 0) {
  const team = TEAMS[s.team];
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 5, STONE_R, STONE_R * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,50,70,0.30)'; ctx.fill();
  const granite = ctx.createRadialGradient(s.x - 5, s.y - 6, 3, s.x, s.y, STONE_R + 2);
  granite.addColorStop(0, '#9fb2bc'); granite.addColorStop(0.7, '#637985'); granite.addColorStop(1, '#3d4f5a');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = granite; ctx.fill();
  ctx.strokeStyle = '#2c3d47'; ctx.lineWidth = 1.5; ctx.stroke();
  // Striking band in the team colour, then the handle on top
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 3.5, 0, Math.PI * 2);
  ctx.strokeStyle = team.color; ctx.lineWidth = 4; ctx.stroke();
  const angle = (s.spin || 1) * 0.7 + (s.angle || 0);
  ctx.save();
  ctx.translate(s.x, s.y); ctx.rotate(angle);
  ctx.fillStyle = team.dark;
  rr(ctx, -3.5, -11, 7, 22, 3.5); ctx.fill();
  ctx.fillStyle = team.color;
  rr(ctx, -3.5, -11, 7, 9, 3.5); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(s.x, s.y, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#e8f2f6'; ctx.fill();
  if (highlighted) {
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 5 + Math.sin(time * 5) * 1.6, 0, Math.PI * 2);
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.stroke();
  }
}

function drawTrailAndBrooms(ctx, state, time) {
  // The brush trail: glossy swept streaks left on the ice ahead of the stone
  for (const p of state.trail) {
    ctx.globalAlpha = Math.max(0, p.life) * 0.42;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(p.angle) * 13, p.y - Math.sin(p.angle) * 13);
    ctx.lineTo(p.x + Math.cos(p.angle) * 13, p.y + Math.sin(p.angle) * 13);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const s = state.delivered;
  if (!s || !s.live || state.phase !== 'sliding') return;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed < 8) return;
  const ux = s.vx / speed, uy = s.vy / speed;
  const scrub = state.sweep > 0.15 ? Math.sin(time * 34) * 13 : Math.sin(time * 6) * 3;
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 34 + -uy * (side * 17 + scrub * side);
    const by = s.y + uy * 34 + ux * (side * 17 + scrub * side);
    // Broom shaft trailing back toward the sweepers, head on the ice
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.lineTo(bx - ux * 52 + -uy * side * 20, by - uy * 52 + ux * side * 20); ctx.stroke();
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
    ctx.fillStyle = state.sweep > 0.15 ? TEAMS[s.team].color : '#8a97a0';
    rr(ctx, -17, -5, 34, 10, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = -14; i <= 14; i += 5) ctx.fillRect(i, 3, 2.5, 5);
    ctx.restore();
  }
  if (state.sweep > 0.15) {
    text(ctx, 'SWEEP! SWEEP!', s.x, s.y - 46, 17, C.gold, 'center', 900, 'Arial, sans-serif');
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,32,48,0.92)';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2; ctx.stroke();
}

function drawScoreboard(ctx, state) {
  panel(ctx, 28, 28, 392, 664);
  text(ctx, 'BUTTON & BROOM', 224, 66, 34, C.ink, 'center', 900);
  text(ctx, '— THE AURORA SHEET —', 224, 96, 15, C.gold, 'center', 700, 'Arial, sans-serif');
  text(ctx, 'Ember vs Fjord · four ends · six stones each', 224, 120, 13.5, C.dim, 'center', 400, 'Arial, sans-serif');
  // End / hammer / score, big enough to read at a glance
  const total = [0, 1].map((t) => state.scores[t].reduce((a, b) => a + (b || 0), 0));
  ctx.fillStyle = 'rgba(242,182,60,0.14)';
  rr(ctx, 48, 140, 352, 64, 12); ctx.fill();
  text(ctx, `END ${Math.min(state.end, ENDS)} OF ${ENDS}`, 66, 162, 19, C.ink, 'left', 900, 'Arial, sans-serif');
  text(ctx, `HAMMER 🔨 ${TEAMS[state.hammer].name}`, 66, 188, 17, TEAMS[state.hammer].color, 'left', 900, 'Arial, sans-serif');
  text(ctx, `${total[0]} — ${total[1]}`, 382, 172, 38, C.ink, 'right', 900);
  // The scoreboard proper: a row per team, a column per end
  const gx = 44, gy = 228, colW = 52, rowH = 46;
  text(ctx, '', gx, gy, 14, C.dim);
  for (let e = 0; e < ENDS; e++) {
    text(ctx, `${e + 1}`, gx + 118 + e * colW + colW / 2, gy, 16, e + 1 === state.end ? C.gold : C.dim, 'center', 900, 'Arial, sans-serif');
  }
  text(ctx, 'TOT', gx + 118 + ENDS * colW + 22, gy, 14, C.dim, 'center', 900, 'Arial, sans-serif');
  TEAMS.forEach((team, t) => {
    const y = gy + 34 + t * rowH;
    ctx.fillStyle = t === state.turnTeam && state.phase !== 'title' ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)';
    rr(ctx, gx, y - 20, 352, 42, 9); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + 20, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = team.color; ctx.fill();
    text(ctx, team.name, gx + 40, y, 19, C.ink, 'left', 900, 'Arial, sans-serif');
    if (state.hammer === t) text(ctx, '🔨', gx + 40 + ctx.measureText(team.name).width + 34, y, 16, C.gold, 'left');
    for (let e = 0; e < ENDS; e++) {
      const v = state.scores[t][e];
      text(ctx, v === null || v === undefined ? '·' : `${v}`, gx + 118 + e * colW + colW / 2, y, 21,
        v ? C.gold : C.dim, 'center', 900, 'Arial, sans-serif');
    }
    text(ctx, `${total[t]}`, gx + 118 + ENDS * colW + 22, y, 24, C.ink, 'center', 900, 'Arial, sans-serif');
  });
  // Stones still to come this end, as little handles in a row
  text(ctx, 'STONES TO COME', 48, 372, 13, C.dim, 'left', 900, 'Arial, sans-serif');
  TEAMS.forEach((team, t) => {
    const y = 398 + t * 34;
    text(ctx, team.name, 48, y, 14, team.color, 'left', 900, 'Arial, sans-serif');
    for (let i = 0; i < STONES_PER_END; i++) {
      const x = 150 + i * 40;
      const used = i < state.thrown[t];
      ctx.globalAlpha = used ? 0.22 : 1;
      drawStone(ctx, { x, y, team: t, spin: 1, angle: 0 });
      ctx.globalAlpha = 1;
    }
  });
  // Who holds shot right now
  const shot = state.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  rr(ctx, 48, 478, 352, 58, 11); ctx.fill();
  if (shot) {
    text(ctx, `SHOT STONE: ${TEAMS[shot.team].name}`, 224, 498, 18, TEAMS[shot.team].color, 'center', 900, 'Arial, sans-serif');
    text(ctx, `${Math.round(distToButton(shot))} px from the button — beat that to score`, 224, 521, 13, C.dim, 'center', 400, 'Arial, sans-serif');
  } else {
    text(ctx, 'HOUSE IS EMPTY', 224, 498, 18, C.ink, 'center', 900, 'Arial, sans-serif');
    text(ctx, 'first stone in the rings holds shot', 224, 521, 13, C.dim, 'center', 400, 'Arial, sans-serif');
  }
  const help = [
    'Closest stone to the button scores —',
    'one point per stone beating their best.',
    'Blank the end and the hammer stays put.',
    'Guards are protected for the first',
    'four stones: knock one out, lose yours.',
  ];
  help.forEach((line, i) => text(ctx, line, 224, 566 + i * 23, 14.5, C.dim, 'center', 400, 'Arial, sans-serif'));
}

function drawShotCard(ctx, state, time) {
  panel(ctx, 860, 28, 392, 664);
  const team = TEAMS[state.turnTeam];
  text(ctx, 'THE SHOT', 1056, 62, 15, C.dim, 'center', 900, 'Arial, sans-serif');
  const phaseLine = {
    title: 'A friendly under the lights',
    aim: state.turnTeam === 0 ? 'Your stone — call it, skip' : 'Aila is reading the ice…',
    charge: 'Weight coming on… release!',
    sliding: state.sweep > 0.15 ? 'Sweeping — line bending straight!' : 'Stone away — sweep to bend it!',
    aiAim: 'Aila settles in the hack…',
    endScore: 'End complete — measure up!',
    matchEnd: 'Match complete',
  }[state.phase] || '';
  text(ctx, phaseLine, 1056, 92, 19, C.ink, 'center', 700);
  ctx.beginPath(); ctx.arc(920, 132, 13, 0, Math.PI * 2);
  ctx.fillStyle = team.color; ctx.fill();
  text(ctx, `${team.name} TO THROW`, 944, 128, 20, team.color, 'left', 900, 'Arial, sans-serif');
  if (state.hammer === state.turnTeam) text(ctx, '🔨 hammer stone advantage', 944, 152, 13.5, C.gold, 'left', 700, 'Arial, sans-serif');
  // Curl selector: in-turn curls right, out-turn curls left
  text(ctx, 'TURN (Q / E)', 892, 176, 13, C.dim, 'left', 900, 'Arial, sans-serif');
  [['◀ OUT-TURN', -1], ['IN-TURN ▶', 1]].forEach(([label, turn], i) => {
    const x = 892 + i * 168, active = state.turn === turn;
    ctx.fillStyle = active ? team.color : 'rgba(255,255,255,0.07)';
    rr(ctx, x, 192, 156, 40, 10); ctx.fill();
    text(ctx, label, x + 78, 212, 16, active ? '#10222f' : C.dim, 'center', 900, 'Arial, sans-serif');
  });
  // Weight meter with the skip's zones painted on it
  text(ctx, `WEIGHT — ${shotWord(state.weight)}`, 892, 262, 13, C.dim, 'left', 900, 'Arial, sans-serif');
  const mx = 892, mw = 328, my = 282;
  const zones = [[0, 0.37, '#3d7ea6', 'GUARD'], [0.37, 0.60, '#2fae72', 'DRAW'], [0.60, 0.72, '#e0a83c', 'HIT+ROLL'], [0.72, 1, '#d63a2f', 'TAKE-OUT']];
  for (const [a, b, colour, label] of zones) {
    ctx.fillStyle = colour;
    ctx.fillRect(mx + a * mw, my, (b - a) * mw, 30);
    text(ctx, label, mx + (a + b) / 2 * mw, my + 15, 11.5, '#ffffff', 'center', 900, 'Arial, sans-serif');
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(mx, my, mw, 30);
  const needleX = mx + Math.min(1, state.weight) * mw;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, my - 9); ctx.lineTo(needleX - 8, my - 22); ctx.lineTo(needleX + 8, my - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2, my - 4, 4, 38);
  text(ctx, 'hold SPACE or mouse to charge · release to deliver', 1056, 334, 13, C.dim, 'center', 400, 'Arial, sans-serif');
  // Sweep meter
  text(ctx, 'SWEEPING', 892, 370, 13, C.dim, 'left', 900, 'Arial, sans-serif');
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  rr(ctx, 892, 384, 328, 20, 9); ctx.fill();
  if (state.sweep > 0.02) {
    ctx.fillStyle = C.gold;
    rr(ctx, 892, 384, 328 * Math.min(1, state.sweep), 20, 9); ctx.fill();
  }
  text(ctx, 'scrub the mouse / hold S while it slides', 1056, 422, 13, C.dim, 'center', 400, 'Arial, sans-serif');
  // The skip's call / last word from the ice
  ctx.fillStyle = 'rgba(242,182,60,0.12)';
  rr(ctx, 892, 444, 328, 74, 12); ctx.fill();
  wrapText(ctx, state.message, 1056, 470, 300, 17, C.ink);
  // Controls
  const controls = [
    ['Mouse / ← →', 'aim the broom'],
    ['Q / E', 'out-turn / in-turn'],
    ['Hold + release', 'set weight, deliver'],
    ['Scrub / hold S', 'sweep — bend the line'],
    ['P pause · M mute · R restart', ''],
  ];
  controls.forEach(([key, what], i) => {
    const y = 552 + i * 27;
    text(ctx, key, 892, y, 14.5, C.gold, 'left', 700, 'Arial, sans-serif');
    text(ctx, what, 1220, y, 14.5, C.dim, 'right', 400, 'Arial, sans-serif');
  });
  if (state.paused) text(ctx, '❚❚ PAUSED', 1056, 668, 17, C.gold, 'center', 900, 'Arial, sans-serif');
  void time;
}

function wrapText(ctx, str, cx, y, maxW, size, colour) {
  ctx.font = `700 ${size}px Georgia, serif`;
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => text(ctx, l, cx, y + (i - (lines.length - 1) / 2) * (size + 5), size, colour, 'center', 700));
}

function drawAim(ctx, state) {
  if (!['aim', 'charge', 'aiAim'].includes(state.phase)) return;
  const team = TEAMS[state.turnTeam];
  // The skip's broom planted on the target line
  const bx = SHEET.cx + Math.sin(state.aim) * 470;
  const by = SHEET.hackY - Math.cos(state.aim) * 470;
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 26, by - 74); ctx.stroke();
  ctx.save(); ctx.translate(bx, by); ctx.rotate(state.aim);
  ctx.fillStyle = team.color; rr(ctx, -20, -6, 40, 12, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = -16; i <= 16; i += 6) ctx.fillRect(i, 4, 3, 6);
  ctx.restore();
  // Dotted preview of the true curling path at the current weight
  if (state.preview) {
    state.preview.forEach((p, i) => {
      if (i % 2) return;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = i === state.preview.length - 1 ? C.gold : 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,50,80,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    });
    const last = state.preview[state.preview.length - 1];
    if (last) {
      ctx.beginPath(); ctx.arc(last.x, last.y, STONE_R, 0, Math.PI * 2);
      ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // The stone waiting in the hack
  drawStone(ctx, { x: SHEET.cx, y: SHEET.hackY, team: state.turnTeam, spin: state.turn, angle: 0 }, true, performance.now() / 1000);
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  ctx.fillStyle = 'rgba(6,20,32,0.82)';
  rr(ctx, 452, 452, 376, 118, 16); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.stroke();
  wrapText(ctx, state.banner.title, 640, 492, 340, 26, C.ink);
  text(ctx, state.banner.sub, 640, 538, 16, C.gold, 'center', 700, 'Arial, sans-serif');
}

export function draw(ctx, state, time) {
  drawSky(ctx, time);
  drawSheet(ctx);
  drawTrailAndBrooms(ctx, state, time);
  // Counting stones glow gold when the end is being measured
  const counting = new Set();
  if (state.phase === 'endScore' && state.endResult && state.endResult.team >= 0) {
    const sorted = state.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
    const bestOther = sorted.find((s) => s.team !== state.endResult.team);
    for (const s of sorted) {
      if (s.team === state.endResult.team && (!bestOther || distToButton(s) < distToButton(bestOther))) counting.add(s);
    }
    if (sorted[0]) {
      ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(SHEET.cx, SHEET.houseY); ctx.lineTo(sorted[0].x, sorted[0].y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  const shot = state.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  for (const s of state.stones) {
    if (!s.live) continue;
    drawStone(ctx, s, counting.has(s) || s === shot, time);
    if (s === shot) {
      ctx.fillStyle = 'rgba(6,20,32,0.85)';
      rr(ctx, s.x - 24, s.y - STONE_R - 26, 48, 18, 8); ctx.fill();
      text(ctx, 'SHOT', s.x, s.y - STONE_R - 17, 11, C.gold, 'center', 900, 'Arial, sans-serif');
    }
  }
  // Collision sparks
  for (const p of state.sparks) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawAim(ctx, state);
  drawScoreboard(ctx, state);
  drawShotCard(ctx, state, time);
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(6,20,32,0.86)';
    rr(ctx, 462, 386, 356, 196, 18); ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, 'BUTTON & BROOM', 640, 430, 31, C.ink, 'center', 900);
    text(ctx, 'Curling under the aurora', 640, 462, 17, C.gold, 'center', 700);
    text(ctx, 'Draw, guard, take out — and sweep', 640, 494, 15.5, C.dim, 'center', 400, 'Arial, sans-serif');
    text(ctx, 'the line straight when it matters.', 640, 516, 15.5, C.dim, 'center', 400, 'Arial, sans-serif');
    ctx.fillStyle = C.gold; rr(ctx, 500, 534, 280, 36, 10); ctx.fill();
    text(ctx, '▶  CLICK OR PRESS ENTER TO PLAY', 640, 552, 16, '#10222f', 'center', 900, 'Arial, sans-serif');
  }
  drawBanner(ctx, state);
}
