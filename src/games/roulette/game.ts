import {
  canvasFont,
  howl,
  recordScore,
  scream,
  splat,
  theme,
  unlockSound,
  type CarnivalGame,
} from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;
const TAU = Math.PI * 2;

export const STARTING_CHIPS = 100;
export const CHIP_VALUE = 10;
export const SPINS_PER_ROUND = 10;
export const SPIN_SECONDS = 3;
/** Full turns the wheel makes before it settles. */
const SPIN_TURNS = 4;

/** The pockets of a single-zero wheel, in order around it. */
export const POCKETS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14,
  31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;
const SLICE = TAU / POCKETS.length;

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export type OutsideBet = 'red' | 'black' | 'odd' | 'even' | 'low' | 'high';
/** A single number from 0 to 36, or one of the outside bets. */
export type BetSpot = number | OutsideBet;

export const OUTSIDE_BETS: readonly OutsideBet[] = ['low', 'even', 'red', 'black', 'odd', 'high'];
const OUTSIDE_LABELS: Record<OutsideBet, string> = {
  low: '1-18',
  even: 'Even',
  red: 'Red',
  black: 'Black',
  odd: 'Odd',
  high: '19-36',
};

export interface Bet {
  spot: BetSpot;
  chips: number;
}

export interface RouletteState {
  chips: number;
  bets: Bet[];
  spinsLeft: number;
  /** The wheel's rotation in radians. */
  angle: number;
  spinFrom: number;
  spinTo: number;
  spinTime: number;
  /** The pocket the current or last spin lands on. */
  result: number | undefined;
  /** Chips the last spin paid back, stakes included. */
  lastWin: number;
  phase: 'betting' | 'spinning' | 'over';
}

export function createState(): RouletteState {
  return {
    chips: STARTING_CHIPS,
    bets: [],
    spinsLeft: SPINS_PER_ROUND,
    angle: 0,
    spinFrom: 0,
    spinTo: 0,
    spinTime: 0,
    result: undefined,
    lastWin: 0,
    phase: 'betting',
  };
}

export function colorOf(pocket: number): 'red' | 'black' | 'green' {
  if (pocket === 0) return 'green';
  return RED_NUMBERS.has(pocket) ? 'red' : 'black';
}

/** Whether a bet on `spot` wins when the ball lands in `pocket`. Zero loses every outside bet. */
export function wins(spot: BetSpot, pocket: number): boolean {
  if (typeof spot === 'number') return spot === pocket;
  if (pocket === 0) return false;
  switch (spot) {
    case 'red':
    case 'black':
      return colorOf(pocket) === spot;
    case 'odd':
      return pocket % 2 === 1;
    case 'even':
      return pocket % 2 === 0;
    case 'low':
      return pocket <= 18;
    case 'high':
      return pocket >= 19;
  }
}

/** Winnings per chip staked: 35 to 1 on a number, even money on an outside bet. */
export function payoutFor(spot: BetSpot): number {
  return typeof spot === 'number' ? 35 : 1;
}

/** Chips a set of bets pays back when the ball lands in `pocket`, stakes included. */
export function settle(bets: readonly Bet[], pocket: number): number {
  return bets
    .filter((bet) => wins(bet.spot, pocket))
    .reduce((total, bet) => total + bet.chips * (payoutFor(bet.spot) + 1), 0);
}

/** Puts one chip on `spot`. Returns false if no chip was placed. */
export function placeBet(state: RouletteState, spot: BetSpot): boolean {
  if (state.phase !== 'betting' || state.chips < CHIP_VALUE) return false;
  const bet = state.bets.find((b) => b.spot === spot);
  if (bet) bet.chips += CHIP_VALUE;
  else state.bets.push({ spot, chips: CHIP_VALUE });
  state.chips -= CHIP_VALUE;
  return true;
}

/** Takes every bet back off the table. */
export function clearBets(state: RouletteState): void {
  if (state.phase !== 'betting') return;
  for (const bet of state.bets) state.chips += bet.chips;
  state.bets = [];
}

export function totalBet(state: RouletteState): number {
  return state.bets.reduce((total, bet) => total + bet.chips, 0);
}

/** The pocket under the pointer at the top of the wheel. */
export function pocketAt(angle: number): number {
  const turned = (((-angle % TAU) + TAU) % TAU) / SLICE;
  return POCKETS[Math.round(turned) % POCKETS.length];
}

/** Spins the wheel. `random` returns a number in [0, 1). Returns false if there is nothing to spin for. */
export function spin(state: RouletteState, random: () => number = Math.random): boolean {
  if (state.phase !== 'betting' || state.bets.length === 0) return false;
  const index = Math.min(Math.floor(random() * POCKETS.length), POCKETS.length - 1);
  const offset = (((-index * SLICE - state.angle) % TAU) + TAU) % TAU;
  state.result = POCKETS[index];
  state.spinFrom = state.angle;
  state.spinTo = state.angle + SPIN_TURNS * TAU + offset;
  state.spinTime = 0;
  state.phase = 'spinning';
  return true;
}

/** Whether the spin that just settled paid nothing back: the house draws blood. */
export function lostLastSpin(state: RouletteState): boolean {
  return state.phase !== 'spinning' && state.result !== undefined && state.lastWin === 0;
}

/** Where the blood lands on a losing spin: a few splats, the same ones every time for a pocket. */
export function bloodSplats(pocket: number): { x: number; y: number; r: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const seed = Math.sin((pocket + 1) * 12.9898 + i * 78.233) * 43758.5453;
    const a = seed - Math.floor(seed);
    const b = (seed * 7.13) % 1;
    return { x: a * WIDTH, y: 60 + Math.abs(b) * (HEIGHT - 120), r: 18 + ((a * 97) % 1) * 40 };
  });
}

/** Advances the game by `dt` seconds. Returns true when a spin settles. */
export function step(state: RouletteState, dt: number): boolean {
  if (state.phase !== 'spinning' || state.result === undefined) return false;
  state.spinTime = Math.min(state.spinTime + dt, SPIN_SECONDS);
  const t = state.spinTime / SPIN_SECONDS;
  // Ease out, so the wheel slows to a stop.
  const eased = 1 - (1 - t) ** 3;
  state.angle = state.spinFrom + (state.spinTo - state.spinFrom) * eased;
  if (t < 1) return false;

  state.angle = state.spinTo;
  state.lastWin = settle(state.bets, state.result);
  state.chips += state.lastWin;
  state.bets = [];
  state.spinsLeft -= 1;
  state.phase = state.spinsLeft === 0 || state.chips < CHIP_VALUE ? 'over' : 'betting';
  return true;
}

// The betting board: a zero cell, then twelve columns of three numbers.
export const BOARD = { x: 380, y: 80, cell: 30, rowHeight: 40 } as const;
const OUTSIDE_Y = BOARD.y + BOARD.rowHeight * 3 + 10;
const OUTSIDE_WIDTH = (BOARD.cell * 13) / OUTSIDE_BETS.length;
const BUTTON_Y = OUTSIDE_Y + BOARD.rowHeight + 20;
const BUTTON_WIDTH = (BOARD.cell * 13 - 10) / 2;
const BUTTON_HEIGHT = 44;
const BUTTONS = {
  spin: { x: BOARD.x, label: 'Spin' },
  clear: { x: BOARD.x + BUTTON_WIDTH + 10, label: 'Clear bets' },
} as const;
const WHEEL = { x: 190, y: 270, radius: 150 } as const;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function spotRect(spot: BetSpot): Rect {
  if (spot === 0) return { x: BOARD.x, y: BOARD.y, w: BOARD.cell, h: BOARD.rowHeight * 3 };
  if (typeof spot === 'number') {
    const column = Math.floor((spot - 1) / 3);
    const row = 2 - ((spot - 1) % 3);
    return {
      x: BOARD.x + BOARD.cell * (column + 1),
      y: BOARD.y + BOARD.rowHeight * row,
      w: BOARD.cell,
      h: BOARD.rowHeight,
    };
  }
  const i = OUTSIDE_BETS.indexOf(spot);
  return { x: BOARD.x + OUTSIDE_WIDTH * i, y: OUTSIDE_Y, w: OUTSIDE_WIDTH, h: BOARD.rowHeight };
}

function buttonRect(button: keyof typeof BUTTONS): Rect {
  return { x: BUTTONS[button].x, y: BUTTON_Y, w: BUTTON_WIDTH, h: BUTTON_HEIGHT };
}

const ALL_SPOTS: readonly BetSpot[] = [
  ...Array.from({ length: POCKETS.length }, (_, n) => n),
  ...OUTSIDE_BETS,
];

const inside = (r: Rect, x: number, y: number) =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/** The betting spot at a point on the canvas, if any. */
export function spotAt(x: number, y: number): BetSpot | undefined {
  return ALL_SPOTS.find((spot) => inside(spotRect(spot), x, y));
}

/** The button at a point on the canvas, if any. */
export function buttonAt(x: number, y: number): keyof typeof BUTTONS | undefined {
  return (Object.keys(BUTTONS) as (keyof typeof BUTTONS)[]).find((b) =>
    inside(buttonRect(b), x, y),
  );
}

function pocketColor(pocket: number): string {
  const { colors } = theme;
  const color = colorOf(pocket);
  // The zero is poison green.
  if (color === 'green') return colors.poison;
  return color === 'red' ? colors.stripeA : colors.background;
}

function drawWheel(ctx: CanvasRenderingContext2D, state: RouletteState, t: number) {
  const { colors } = theme;
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, WHEEL.radius + 12, 0, TAU);
  ctx.fill();

  // Blood seeping over the rim and dripping off the bottom of the wheel.
  ctx.fillStyle = colors.blood;
  for (let i = 0; i < 9; i++) {
    const x = WHEEL.x - WHEEL.radius * 0.8 + i * WHEEL.radius * 0.2;
    const rim = WHEEL.y + Math.sqrt(Math.max(0, (WHEEL.radius + 12) ** 2 - (x - WHEEL.x) ** 2));
    const length = 6 + ((t * 18 + i * 13) % 34);
    ctx.fillRect(x - 2, rim - 8, 4, length);
    ctx.beginPath();
    ctx.arc(x, rim - 8 + length, 3.5, 0, TAU);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(WHEEL.x, WHEEL.y);
  ctx.rotate(state.angle - Math.PI / 2);
  ctx.font = canvasFont('small', 'bold');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  POCKETS.forEach((pocket, i) => {
    const middle = i * SLICE;
    ctx.fillStyle = pocketColor(pocket);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, WHEEL.radius, middle - SLICE / 2, middle + SLICE / 2);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.rotate(middle);
    ctx.translate(WHEEL.radius - 16, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = colors.text;
    ctx.fillText(String(pocket), 0, 0);
    ctx.restore();
  });
  ctx.restore();
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = colors.surface;
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, WHEEL.radius * 0.55, 0, TAU);
  ctx.fill();
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, 14, 0, TAU);
  ctx.fill();

  // The pointer, and the ball sitting under it.
  const top = WHEEL.y - WHEEL.radius;
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.moveTo(WHEEL.x - 12, top - 18);
  ctx.lineTo(WHEEL.x + 12, top - 18);
  ctx.lineTo(WHEEL.x, top + 2);
  ctx.closePath();
  ctx.fill();
  if (state.phase !== 'spinning' && state.result !== undefined) {
    ctx.fillStyle = colors.text;
    ctx.beginPath();
    ctx.arc(WHEEL.x, top + 34, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.textAlign = 'center';
    ctx.fillText(String(state.result), WHEEL.x, WHEEL.y + 11);
  }
}

function drawBoard(ctx: CanvasRenderingContext2D, state: RouletteState) {
  const { colors } = theme;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const spot of ALL_SPOTS) {
    const r = spotRect(spot);
    if (typeof spot === 'number') ctx.fillStyle = pocketColor(spot);
    else if (spot === 'red') ctx.fillStyle = colors.stripeA;
    else if (spot === 'black') ctx.fillStyle = colors.background;
    else ctx.fillStyle = colors.surface;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('small', 'bold');
    const label = typeof spot === 'number' ? String(spot) : OUTSIDE_LABELS[spot];
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2);
  }

  for (const bet of state.bets) {
    const r = spotRect(bet.spot);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h - 10;
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, TAU);
    ctx.fill();
    ctx.fillStyle = colors.background;
    ctx.font = canvasFont('small', 'bold');
    ctx.fillText(String(bet.chips), cx, cy + 1);
  }

  for (const button of Object.keys(BUTTONS) as (keyof typeof BUTTONS)[]) {
    const r = buttonRect(button);
    const enabled = state.phase === 'betting' && state.bets.length > 0;
    ctx.fillStyle = enabled ? colors.accent : colors.surface;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = enabled ? colors.background : colors.muted;
    ctx.font = canvasFont('body', 'bold');
    ctx.fillText(BUTTONS[button].label, r.x + r.w / 2, r.y + r.h / 2);
  }
  ctx.textBaseline = 'alphabetic';
}

function drawBlood(ctx: CanvasRenderingContext2D, state: RouletteState, bleed: number) {
  if (bleed <= 0 || !lostLastSpin(state) || state.result === undefined) return;
  const { colors } = theme;
  ctx.globalAlpha = Math.min(1, bleed) * 0.85;
  for (const s of bloodSplats(state.result)) {
    ctx.fillStyle = colors.blood;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TAU + s.r;
      ctx.beginPath();
      ctx.arc(
        s.x + Math.cos(angle) * s.r * 1.4,
        s.y + Math.sin(angle) * s.r * 1.4,
        s.r * 0.18,
        0,
        TAU,
      );
      ctx.fill();
    }
    // A run of blood down the screen.
    ctx.fillStyle = colors.gore;
    ctx.fillRect(s.x - s.r * 0.15, s.y, s.r * 0.3, s.r + (1.5 - Math.min(1.5, bleed)) * 120);
  }
  ctx.globalAlpha = 1;
}

function draw(ctx: CanvasRenderingContext2D, state: RouletteState, t: number, bleed: number) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  drawWheel(ctx, state, t);
  drawBoard(ctx, state);
  drawBlood(ctx, state, bleed);

  ctx.textAlign = 'left';
  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  const infoY = BUTTON_Y + BUTTON_HEIGHT + 40;
  ctx.fillText(`Chips ${state.chips}`, BOARD.x, infoY);
  ctx.fillText(`On the table ${totalBet(state)}`, BOARD.x + 140, infoY);
  ctx.fillText(`Spins left ${state.spinsLeft}`, BOARD.x, infoY + 30);
  ctx.fillStyle = colors.muted;
  ctx.font = canvasFont('small');
  let message = 'Click the board to bet 10 chips, then spin.';
  if (state.phase === 'spinning') message = 'No more bets!';
  else if (state.result !== undefined) {
    message =
      state.lastWin > 0
        ? `${state.result} ${colorOf(state.result)}: you won ${state.lastWin} chips!`
        : `${state.result} ${colorOf(state.result)}: the house draws blood.`;
  }
  ctx.fillText(message, BOARD.x, infoY + 60);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`You crawled out with ${state.chips} chips`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const roulette: CarnivalGame = {
  id: 'roulette',
  name: 'Blood Roulette',
  description:
    'Bet your chips on a number or a colour and spin the bleeding wheel. Ten spins a round.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;

    const onDown = (event: PointerEvent) => {
      unlockSound();
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
      const y = ((event.clientY - rect.top) / rect.height) * HEIGHT;
      const button = buttonAt(x, y);
      if (button === 'spin') spin(state);
      else if (button === 'clear') clearBets(state);
      else {
        const spot = spotAt(x, y);
        if (spot !== undefined) placeBet(state, spot);
      }
    };
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    /** How fresh the blood of the last losing spin is: 1.5 when it lands, fading to 0. */
    let bleed = 0;
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't skip the spin.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      if (step(state, dt)) {
        if (lostLastSpin(state)) {
          bleed = 1.5;
          splat();
          scream();
        } else {
          howl();
        }
      }
      bleed = Math.max(0, bleed - dt * 0.25);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(roulette.id, state.chips);
        scoreRecorded = true;
      }
      draw(ctx, state, time / 1000, bleed);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default roulette;
