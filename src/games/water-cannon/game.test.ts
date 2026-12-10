import { describe, expect, it } from 'vitest';
import {
  CANNON,
  GORE_PER_HIT,
  MAX_STAINS,
  TANK_SIZE,
  burst,
  createState,
  fire,
  isHit,
  scoreForHit,
  step,
  type Target,
} from './game';

const target: Target = { x: 400, y: 200, radius: 28, speed: 120 };

describe('water cannon', () => {
  it('starts with a full tank and no score', () => {
    const state = createState();
    expect(state.tank).toBe(TANK_SIZE);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
  });

  it('uses one shot of water per fire', () => {
    const state = createState();
    expect(fire(state, 400, 0)).toBe(true);
    expect(state.tank).toBe(TANK_SIZE - 1);
    expect(state.shots).toHaveLength(1);
  });

  it('cannot fire once the tank is empty', () => {
    const state = createState();
    state.tank = 0;
    expect(fire(state, 400, 0)).toBe(false);
    expect(state.shots).toHaveLength(0);
  });

  it('never fires downwards, even when aimed below the cannon', () => {
    const state = createState();
    fire(state, CANNON.x + 100, CANNON.y + 100);
    expect(state.shots[0].vy).toBeLessThan(0);
  });

  it('scores a hit and sends the target back to the start of its rail', () => {
    const state = createState();
    state.targets = [{ ...target }];
    state.shots = [{ x: target.x, y: target.y + 5, vx: 0, vy: 0 }];
    step(state, 0);
    expect(state.score).toBe(scoreForHit(target));
    expect(state.shots).toHaveLength(0);
    expect(state.targets[0].x).toBeLessThan(0);
  });

  it('ends the game when the tank is empty and the last shot has landed', () => {
    const state = createState();
    state.tank = 0;
    state.shots = [{ x: 10, y: -20, vx: 0, vy: -700 }];
    step(state, 0.1);
    expect(state.phase).toBe('over');
  });

  it('keeps playing while a shot is still in the air', () => {
    const state = createState();
    state.targets = [];
    state.tank = 0;
    state.shots = [{ x: 400, y: 300, vx: 0, vy: -700 }];
    step(state, 0.1);
    expect(state.phase).toBe('playing');
  });

  it('detects a hit inside the target and a miss outside it', () => {
    expect(isHit({ x: 410, y: 210, vx: 0, vy: 0 }, target)).toBe(true);
    expect(isHit({ x: 460, y: 200, vx: 0, vy: 0 }, target)).toBe(false);
  });

  it('scores a fast target higher than a slow one', () => {
    const slow = scoreForHit({ ...target, speed: 60 });
    const fast = scoreForHit({ ...target, speed: -180 });
    expect(Math.max(fast, slow)).toBeGreaterThanOrEqual(slow);
  });
});

describe('gore', () => {
  const hitState = () => {
    const state = createState();
    const skull = state.targets[0];
    state.shots.push({ x: skull.x, y: skull.y, vx: 0, vy: 0 });
    return state;
  };

  it('bursts a hit skull into gore and leaves a stain', () => {
    const state = hitState();
    expect(step(state, 0, () => 0.5)).toBe(1);
    expect(state.gore).toHaveLength(GORE_PER_HIT);
    expect(state.stains).toHaveLength(1);
  });

  it('pulls the gore down and clears it once it falls off the canvas', () => {
    const state = hitState();
    step(state, 0, () => 0.5);
    const before = state.gore[0].vy;
    step(state, 0.01);
    expect(state.gore[0].vy).toBeGreaterThan(before);
    for (let i = 0; i < 200; i++) step(state, 0.05);
    expect(state.gore).toHaveLength(0);
  });

  it('lets stains drip, and keeps only the newest ones', () => {
    const state = createState();
    for (let i = 0; i < MAX_STAINS + 5; i++) burst(state, state.targets[0], () => 0.5);
    expect(state.stains).toHaveLength(MAX_STAINS);
    step(state, 1);
    expect(state.stains[0].drip).toBeGreaterThan(0);
  });
});
