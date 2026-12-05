// The world: ship physics, planets, asteroids, solar flares, scanning, cargo, scoring and
// the exploration log. Pure state and rules — no drawing, no input, no sound. A step is one
// fixed 1/60 s tick; the loop calls step() and reads the events it returns.

import { ASTEROIDS, DEPOSIT_SCORE, FLARE_PERIOD, FLARE_PUSH, FLARE_WARN, MISSION_SECONDS,
  PLANETS, RELIC_BONUS, SCAN, SHIP, STAR, STATION, WORLD } from './config.js';

export const EVENT_SCANNED = 1;
export const EVENT_HIT = 2;
export const EVENT_DEPOSIT = 4;
export const EVENT_FLARE = 8;
export const EVENT_OVER = 16;

function polar(angleDeg, dist) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: STAR.x + Math.cos(a) * dist, y: STAR.y + Math.sin(a) * dist };
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function cargoTotal(cargo) {
  return cargo.ore + cargo.ice + cargo.bio + cargo.relic;
}

export function createWorld(random) {
  const state = {
    ship: { x: STATION.x + 70, y: STATION.y, vx: 0, vy: 0, angle: 0, fuel: SHIP.fuelMax,
      hull: SHIP.hullMax, cargo: { ore: 0, ice: 0, bio: 0, relic: 0 }, invulnerable: 0,
      thrusting: false },
    planets: [],
    asteroids: [],
    stars: [],
    nebulae: [],
    clock: MISSION_SECONDS,
    score: 0,
    deposited: 0,
    surveyed: 0,
    log: [],
    flare: { timer: FLARE_PERIOD, phase: 'idle', t: 0 },
    scan: null,
    selected: -1,
    status: 'playing',
    elapsed: 0,
    depositAcc: 0,
  };

  function log(text) {
    state.log.push({ t: state.elapsed, text });
    if (state.log.length > 40) state.log.shift();
  }

  function build() {
    state.planets = PLANETS.map((p, index) => {
      const pos = polar(p.angle, p.dist);
      return { ...p, index, x: pos.x, y: pos.y, surveyed: false, scanProgress: 0,
        spots: Array.from({ length: 7 }, () => ({ dx: (random() - 0.5) * 1.2, dy: (random() - 0.5) * 1.2, r: 0.08 + random() * 0.16 })) };
    });
    state.asteroids = [];
    for (let i = 0; i < ASTEROIDS.count; i += 1) {
      const a = random() * Math.PI * 2;
      const d = ASTEROIDS.beltInner + random() * (ASTEROIDS.beltOuter - ASTEROIDS.beltInner);
      const speed = 6 + random() * 14;
      state.asteroids.push({
        x: STAR.x + Math.cos(a) * d, y: STAR.y + Math.sin(a) * d,
        vx: -Math.sin(a) * speed, vy: Math.cos(a) * speed,
        r: ASTEROIDS.minRadius + random() * (ASTEROIDS.maxRadius - ASTEROIDS.minRadius),
        rot: random() * Math.PI * 2, rotV: (random() - 0.5) * 0.8,
        verts: Array.from({ length: 8 }, (_, k) => 0.7 + random() * 0.5),
      });
    }
    state.stars = Array.from({ length: 260 }, () => ({
      x: random() * WORLD.width, y: random() * WORLD.height,
      r: 0.5 + random() * 1.6, tw: random() * Math.PI * 2 }));
    state.nebulae = Array.from({ length: 9 }, (_, i) => ({
      x: random() * WORLD.width, y: random() * WORLD.height,
      r: 260 + random() * 380, hue: i % 3 }));
  }

  function reset() {
    state.ship = { x: STATION.x + 70, y: STATION.y, vx: 0, vy: 0, angle: 0, fuel: SHIP.fuelMax,
      hull: SHIP.hullMax, cargo: { ore: 0, ice: 0, bio: 0, relic: 0 }, invulnerable: 0, thrusting: false };
    state.planets.forEach((p) => { p.surveyed = false; p.scanProgress = 0; });
    state.clock = MISSION_SECONDS;
    state.score = 0;
    state.deposited = 0;
    state.surveyed = 0;
    state.log = [];
    state.flare = { timer: FLARE_PERIOD, phase: 'idle', t: 0 };
    state.scan = null;
    state.selected = -1;
    state.status = 'playing';
    state.elapsed = 0;
    state.depositAcc = 0;
    log('Launch from Meridian Station. Survey all 9 sites, deposit cargo here.');
  }

  build();
  reset();

  function nearestPlanet(x, y, unscannedOnly) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.planets) {
      if (unscannedOnly && p.surveyed) continue;
      const d = dist(x, y, p.x, p.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function finishScan(planet) {
    planet.surveyed = true;
    planet.scanProgress = 0;
    state.surveyed += 1;
    state.score += SCAN.score;
    const ship = state.ship;
    const room = SHIP.cargoCap - cargoTotal(ship.cargo);
    let taken = 0;
    for (const key of ['ore', 'ice', 'bio', 'relic']) {
      const want = planet.yield[key];
      const got = Math.min(want, Math.max(0, room - taken));
      ship.cargo[key] += got;
      taken += got;
    }
    if (planet.yield.relic > 0) state.score += RELIC_BONUS;
    log(`Surveyed ${planet.name} — ${planet.find}`);
    if (taken < planet.yield.ore + planet.yield.ice + planet.yield.bio + planet.yield.relic) {
      log('Cargo bay full — deposit at Meridian Station to take more.');
    }
    if (planet.name === 'Pale Choir') {
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 25);
      log('Pale Choir answers: fuel cells topped up by something out there. +25 fuel.');
    }
    if (state.surveyed === state.planets.length) {
      state.status = 'complete';
      state.score += Math.round(state.clock) * 2;
    }
    return EVENT_SCANNED;
  }

  function step(dt, input, attract) {
    if (state.status !== 'playing') return 0;
    let events = 0;
    const ship = state.ship;
    state.elapsed += dt;

    // Mission clock.
    if (!attract) {
      state.clock -= dt;
      if (state.clock <= 0) {
        state.clock = 0;
        state.status = 'timeout';
        return EVENT_OVER;
      }
    }

    // Thrust: 8-way, with inertia and drag. Fuel only burns while thrusting.
    const tx = input.thrustX;
    const ty = input.thrustY;
    ship.thrusting = false;
    if ((tx !== 0 || ty !== 0) && ship.fuel > 0) {
      const len = Math.hypot(tx, ty);
      ship.vx += (tx / len) * SHIP.thrust * dt;
      ship.vy += (ty / len) * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.thrustDrain * dt);
      ship.thrusting = true;
      ship.angle = Math.atan2(ship.vy, ship.vx);
    }
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Soft bounce off the edge of the charted system.
    if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
    if (ship.invulnerable > 0) ship.invulnerable -= dt;

    // The star is hot: flying into it burns the hull.
    const starD = dist(ship.x, ship.y, STAR.x, STAR.y);
    if (starD < STAR.radius + 26 && ship.invulnerable <= 0) {
      ship.hull -= 8;
      ship.invulnerable = 1;
      ship.vx += ((ship.x - STAR.x) / starD) * 260;
      ship.vy += ((ship.y - STAR.y) / starD) * 260;
      events |= EVENT_HIT;
      log('Too close to Vela Prime — hull scorched. Keep clear of the star.');
    }

    // Asteroids drift; a hit costs hull and bounces the ship.
    for (const a of state.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.rotV * dt;
      const ad = dist(a.x, a.y, STAR.x, STAR.y);
      if (ad < ASTEROIDS.beltInner - 60 || ad > ASTEROIDS.beltOuter + 60) {
        a.vx = -a.vx; a.vy = -a.vy;
      }
      if (ship.invulnerable <= 0 && dist(ship.x, ship.y, a.x, a.y) < a.r + SHIP.radius) {
        ship.hull -= ASTEROIDS.hitDamage;
        ship.invulnerable = 1.2;
        const d = dist(ship.x, ship.y, a.x, a.y) || 1;
        ship.vx += ((ship.x - a.x) / d) * 220;
        ship.vy += ((ship.y - a.y) / d) * 220;
        events |= EVENT_HIT;
        log('Asteroid strike — hull down. The belt is no place to rush.');
      }
    }
    if (ship.hull <= 0) {
      ship.hull = 0;
      state.status = 'destroyed';
      return events | EVENT_OVER;
    }

    // Solar flare: warning, then a shove away from the star unless a planet shelters you.
    const flare = state.flare;
    if (flare.phase === 'idle') {
      flare.timer -= dt;
      if (flare.timer <= 0) { flare.phase = 'warn'; flare.t = FLARE_WARN; log('Solar flare incoming — shelter behind a planet!'); }
    } else if (flare.phase === 'warn') {
      flare.t -= dt;
      if (flare.t <= 0) {
        flare.phase = 'burst';
        flare.t = 0.4;
        let sheltered = false;
        for (const p of state.planets) {
          if (dist(ship.x, ship.y, p.x, p.y) < p.radius + 150) { sheltered = true; break; }
        }
        if (!sheltered) {
          const d = starD || 1;
          ship.vx += ((ship.x - STAR.x) / d) * FLARE_PUSH;
          ship.vy += ((ship.y - STAR.y) / d) * FLARE_PUSH;
          ship.hull = Math.max(1, ship.hull - 6);
          log('Flare hit — thrown off course. Next time, hide behind a planet.');
        } else {
          log('Flare washed over the planet above you. Sheltered — nice flying.');
        }
        events |= EVENT_FLARE;
      }
    } else {
      flare.t -= dt;
      if (flare.t <= 0) { flare.phase = 'idle'; flare.timer = FLARE_PERIOD; }
    }

    // Scanning: hold near an unsurveyed planet and the survey completes.
    const near = nearestPlanet(ship.x, ship.y, true);
    let scanning = null;
    if (near && dist(ship.x, ship.y, near.x, near.y) < near.radius + SCAN.range) {
      scanning = near;
      if (input.scan && ship.fuel > 0) {
        near.scanProgress += dt / SCAN.seconds;
        if (near.scanProgress >= 1) {
          ship.fuel = Math.max(0, ship.fuel - SHIP.scanCost);
          events |= finishScan(near);
          scanning = null;
        }
      } else {
        near.scanProgress = Math.max(0, near.scanProgress - dt * 0.5);
      }
    }
    state.scan = scanning;

    // Station: refuel and deposit cargo. Deposits happen in whole units: the fractional
    // rate accumulates until a whole unit is banked, so no cargo is ever lost to rounding.
    const stationD = dist(ship.x, ship.y, STATION.x, STATION.y);
    if (stationD < STATION.dockRange) {
      if (ship.fuel < SHIP.fuelMax) ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + STATION.refuelRate * dt);
      const total = cargoTotal(ship.cargo);
      if (total > 0) {
        state.depositAcc += STATION.depositRate * dt;
        const whole = Math.floor(state.depositAcc);
        if (whole > 0) {
          let moved = 0;
          for (const key of ['ore', 'ice', 'bio', 'relic']) {
            const take = Math.min(ship.cargo[key], whole - moved);
            if (take > 0) { ship.cargo[key] -= take; moved += take; }
            if (moved >= whole) break;
          }
          state.depositAcc -= moved;
          if (moved > 0) {
            state.score += moved * DEPOSIT_SCORE;
            state.deposited += moved;
            events |= EVENT_DEPOSIT;
            if (cargoTotal(ship.cargo) === 0) log(`Cargo deposited at Meridian Station. ${state.deposited} units banked.`);
          }
        }
      }
    }

    // Out of fuel, adrift, away from the station: the mission ends.
    if (ship.fuel <= 0 && stationD > STATION.dockRange) {
      state.status = 'adrift';
      return events | EVENT_OVER;
    }
    return events;
  }

  return { state, reset, step, nearestPlanet, cargoTotal };
}
