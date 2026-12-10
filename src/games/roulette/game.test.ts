import { describe, expect, it } from 'vitest';
import {
  CHIP_VALUE,
  POCKETS,
  SPINS_PER_ROUND,
  SPIN_SECONDS,
  STARTING_CHIPS,
  bloodSplats,
  buttonAt,
  clearBets,
  colorOf,
  createState,
  lostLastSpin,
  placeBet,
  pocketAt,
  settle,
  spin,
  spotAt,
  step,
  totalBet,
  wins,
} from './game';

/** A random function that lands the ball in `pocket`. */
const landOn = (pocket: number) => () =>
  ((POCKETS as readonly number[]).indexOf(pocket) + 0.5) / POCKETS.length;

function spinTo(state: ReturnType<typeof createState>, pocket: number) {
  expect(spin(state, landOn(pocket))).toBe(true);
  step(state, SPIN_SECONDS);
}

describe('roulette', () => {
  it('starts with a full stack of chips and nothing on the table', () => {
    const state = createState();
    expect(state.chips).toBe(STARTING_CHIPS);
    expect(state.bets).toHaveLength(0);
    expect(state.spinsLeft).toBe(SPINS_PER_ROUND);
    expect(state.phase).toBe('betting');
  });

  it('has every number from 0 to 36 on the wheel once', () => {
    expect([...POCKETS].sort((a, b) => a - b)).toEqual(Array.from({ length: 37 }, (_, n) => n));
  });

  it('colours zero green and splits the rest evenly between red and black', () => {
    expect(colorOf(0)).toBe('green');
    expect(colorOf(1)).toBe('red');
    expect(colorOf(2)).toBe('black');
    const reds = POCKETS.filter((p) => colorOf(p) === 'red');
    expect(reds).toHaveLength(18);
  });

  it('stacks chips on a spot and takes them from the bank', () => {
    const state = createState();
    placeBet(state, 'red');
    placeBet(state, 'red');
    expect(state.bets).toEqual([{ spot: 'red', chips: 2 * CHIP_VALUE }]);
    expect(state.chips).toBe(STARTING_CHIPS - 2 * CHIP_VALUE);
    expect(totalBet(state)).toBe(2 * CHIP_VALUE);
  });

  it('cannot bet more chips than the bank holds', () => {
    const state = createState();
    state.chips = 5;
    expect(placeBet(state, 7)).toBe(false);
    expect(state.bets).toHaveLength(0);
  });

  it('gives every chip back when the bets are cleared', () => {
    const state = createState();
    placeBet(state, 17);
    placeBet(state, 'odd');
    clearBets(state);
    expect(state.chips).toBe(STARTING_CHIPS);
    expect(state.bets).toHaveLength(0);
  });

  it('will not spin with nothing on the table', () => {
    const state = createState();
    expect(spin(state)).toBe(false);
    expect(state.phase).toBe('betting');
  });

  it('takes no bets while the wheel is spinning', () => {
    const state = createState();
    placeBet(state, 'red');
    spin(state, landOn(5));
    expect(placeBet(state, 'black')).toBe(false);
    expect(state.phase).toBe('spinning');
  });

  it('pays 35 to 1 on a number and even money on an outside bet', () => {
    expect(settle([{ spot: 17, chips: 10 }], 17)).toBe(360);
    expect(settle([{ spot: 'black', chips: 10 }], 17)).toBe(20);
    expect(settle([{ spot: 'red', chips: 10 }], 17)).toBe(0);
  });

  it('loses every outside bet on zero', () => {
    for (const spot of ['red', 'black', 'odd', 'even', 'low', 'high'] as const) {
      expect(wins(spot, 0), spot).toBe(false);
    }
    expect(wins(0, 0)).toBe(true);
  });

  it('splits the numbers into low and high, odd and even', () => {
    expect(wins('low', 18)).toBe(true);
    expect(wins('high', 18)).toBe(false);
    expect(wins('high', 19)).toBe(true);
    expect(wins('odd', 7)).toBe(true);
    expect(wins('even', 7)).toBe(false);
  });

  it('stops the wheel with the winning pocket under the pointer', () => {
    const state = createState();
    for (const pocket of [26, 0, 13, 32]) {
      placeBet(state, 'red');
      spinTo(state, pocket);
      expect(state.result).toBe(pocket);
      expect(pocketAt(state.angle)).toBe(pocket);
    }
  });

  it('keeps the wheel turning until the spin is over', () => {
    const state = createState();
    placeBet(state, 'red');
    spin(state, landOn(3));
    step(state, SPIN_SECONDS / 2);
    expect(state.phase).toBe('spinning');
    expect(state.chips).toBe(STARTING_CHIPS - CHIP_VALUE);
  });

  it('pays out and clears the table when the wheel stops', () => {
    const state = createState();
    placeBet(state, 'red');
    spinTo(state, 1);
    expect(state.chips).toBe(STARTING_CHIPS + CHIP_VALUE);
    expect(state.lastWin).toBe(2 * CHIP_VALUE);
    expect(state.bets).toHaveLength(0);
    expect(state.spinsLeft).toBe(SPINS_PER_ROUND - 1);
    expect(state.phase).toBe('betting');
  });

  it('ends the round after the last spin', () => {
    const state = createState();
    state.spinsLeft = 1;
    placeBet(state, 'red');
    spinTo(state, 1);
    expect(state.phase).toBe('over');
  });

  it('ends the round when the chips run out', () => {
    const state = createState();
    state.chips = CHIP_VALUE;
    placeBet(state, 'red');
    spinTo(state, 2);
    expect(state.chips).toBe(0);
    expect(state.phase).toBe('over');
  });

  it('finds the betting spot and the button under a click', () => {
    expect(spotAt(395, 150)).toBe(0);
    // The first column holds 3, 2 and 1 from top to bottom.
    expect(spotAt(425, 100)).toBe(3);
    expect(spotAt(425, 180)).toBe(1);
    expect(spotAt(765, 100)).toBe(36);
    expect(spotAt(400, 230)).toBe('low');
    expect(spotAt(760, 230)).toBe('high');
    expect(spotAt(100, 100)).toBeUndefined();
    expect(buttonAt(400, 290)).toBe('spin');
    expect(buttonAt(760, 290)).toBe('clear');
  });
});

describe('blood', () => {
  const betAndSpin = (bet: number, pocket: number) => {
    const state = createState();
    placeBet(state, bet);
    spin(state, landOn(pocket));
    return state;
  };

  it('says when a spin settles', () => {
    const state = betAndSpin(7, 7);
    expect(step(state, SPIN_SECONDS / 2)).toBe(false);
    expect(step(state, SPIN_SECONDS)).toBe(true);
    expect(step(state, SPIN_SECONDS)).toBe(false);
  });

  it('draws blood only once a losing spin settles', () => {
    const state = betAndSpin(8, 7);
    expect(lostLastSpin(state)).toBe(false);
    step(state, SPIN_SECONDS);
    expect(lostLastSpin(state)).toBe(true);
  });

  it('draws no blood after a winning spin', () => {
    const state = betAndSpin(7, 7);
    step(state, SPIN_SECONDS);
    expect(lostLastSpin(state)).toBe(false);
  });

  it('splatters the same blood for the same pocket, inside the canvas', () => {
    expect(bloodSplats(13)).toEqual(bloodSplats(13));
    expect(bloodSplats(13)).not.toEqual(bloodSplats(14));
    for (const s of bloodSplats(13)) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(800);
      expect(s.y).toBeGreaterThanOrEqual(60);
      expect(s.y).toBeLessThanOrEqual(440);
    }
  });
});
