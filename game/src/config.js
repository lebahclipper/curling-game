// Button & Broom — The Aurora Sheet: every shared constant in one place.
// A top-down sheet under northern lights: Ember (coral) against Fjord (teal).
export const VIEW = { w: 1280, h: 720 };

// The sheet, seen from above. The house sits near the top, the hack at the
// bottom; stones are delivered upward, curl, and settle around the button.
export const SHEET = {
  left: 452, right: 828, top: 46, bottom: 694,
  cx: 640, houseY: 198, hackY: 634,
  hogY: 368, teeY: 198, backY: 76,
  rings: [118, 80, 44, 17], // house, blue ring inner edge, red ring, button
};
export const STONE_R = 15;
export const ENDS = 4;
export const STONES_PER_END = 6; // per team; a full end is twelve stones

export const TEAMS = [
  { id: 0, name: 'EMBER', skip: 'You', color: '#ff6b4a', dark: '#c63d22', pale: '#ffd9cf' },
  { id: 1, name: 'FJORD', skip: 'Skip Aila', color: '#17b6a6', dark: '#0b7d72', pale: '#c8f2ec' },
];

// Delivery physics, in pixels and seconds. Weight 0..1 maps to a launch
// speed; ice friction then decides where the stone dies. Measured on this
// ice: a guard dies near weight 0.33, a draw to the button near 0.46, the
// back of the house near 0.55, and a firm take-out above 0.72.
export const ICE = {
  friction: 66,          // px/s^2 of deceleration on clean ice
  sweepFriction: 0.42,   // sweeping multiplies friction by this
  curl: 8.5,             // peak lateral acceleration from the turn, px/s^2
  sweepCurl: 0.30,       // sweeping straightens the line this much
  restitution: 0.93,     // stone-on-stone bounce
  minSpeed: 105, maxSpeed: 400,
  stopSpeed: 4,
};

export const COLOURS = {
  night: '#07131f', night2: '#0b2233', panel: '#0e2a3d', panelEdge: '#1d4a63',
  ice: '#dceef5', iceShade: '#c3dde9', iceLine: '#7fb3c8',
  ringBlue: '#2456a6', ringRed: '#d63a2f', ringWhite: '#f4f9fb', button: '#f2b63c',
  ink: '#eaf6fb', dim: '#9fc3d4', gold: '#f2b63c', wood: '#5a3d27', woodDark: '#3d2919',
};

export function weightToSpeed(weight) {
  return ICE.minSpeed + (ICE.maxSpeed - ICE.minSpeed) * weight;
}
export function speedToWeight(speed) {
  return (speed - ICE.minSpeed) / (ICE.maxSpeed - ICE.minSpeed);
}
// The word a skip would call for a given weight.
export function shotWord(weight) {
  if (weight < 0.37) return 'GUARD';
  if (weight < 0.60) return 'DRAW';
  if (weight < 0.72) return 'HIT & ROLL';
  return 'TAKE-OUT';
}
