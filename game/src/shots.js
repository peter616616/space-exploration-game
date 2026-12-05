// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed time, steered by a simple autopilot (fly to the nearest
// unsurveyed planet, scan it; go home to refuel and deposit when the tank or the hold says
// so), so the frame is what a real game looks like and the same seed always gives the same
// frame. The autopilot flies the same inputs a player would: thrust direction and scan.
import { SCAN, SHIP, STATION, STEP } from './config.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 600;

/**
 * Thrust toward `target` and slow down as it gets close, so the ship arrives instead of
 * overshooting; returns {x, y} in -1..1. `scan` is true when the ship is close enough to
 * scan a planet it is sitting on.
 */
function autopilot(state) {
  const ship = state.ship;
  const total = ship.cargo.ore + ship.cargo.ice + ship.cargo.bio + ship.cargo.relic;
  const needHome = total >= SHIP.cargoCap - 6 || (ship.fuel < 32 && total > 0) || ship.fuel < 18;
  let target;
  let scanning = false;
  if (needHome) {
    target = { x: STATION.x, y: STATION.y, stop: 60 };
  } else {
    let best = null;
    let bestD = Infinity;
    for (const p of state.planets) {
      if (p.surveyed) continue;
      const d = Math.hypot(ship.x - p.x, ship.y - p.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (!best) return { x: 0, y: 0, scan: false };
    if (bestD < best.radius + SCAN.range - 6) {
      // Park on the planet and scan: brake hard, then hold position against the drift
      // while the scan runs, so the survey actually completes.
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 30) {
        return { x: -ship.vx / speed, y: -ship.vy / speed, scan: false };
      }
      if (speed > 5) {
        return { x: -ship.vx / speed, y: -ship.vy / speed, scan: true };
      }
      return { x: 0, y: 0, scan: true };
    }
    target = { x: best.x, y: best.y, stop: best.radius + SCAN.range - 24 };
    scanning = false;
  }
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = Math.hypot(ship.vx, ship.vy);
  const want = Math.min(420, Math.max(60, (d - target.stop) * 1.1));
  const vx = (dx / d) * want;
  const vy = (dy / d) * want;
  const ax = vx - ship.vx;
  const ay = vy - ship.vy;
  const al = Math.hypot(ax, ay) || 1;
  return { x: ax / al, y: ay / al, scan: scanning };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { thrustX: 0, thrustY: 0, scan: false }, true);
    }
    return { screen: 0, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const input = autopilot(world.state);
    const events = world.step(STEP, { thrustX: input.x, thrustY: input.y, scan: input.scan }, false);
    if (world.state.status !== 'playing') break;
    void events;
  }
  const over = world.state.status !== 'playing';
  return { screen: over ? 3 : 1, best: world.state.score };
}
