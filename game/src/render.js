// The renderer: everything the eye sees. The world is drawn through a camera that follows
// the ship; the HUD (fuel, hull, cargo, resources, exploration log, minimap, clock, score)
// is drawn in screen space on top. Four screens: title, play, paused and mission over.

import { FONT, PALETTE, STAR, STATION, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function fmtClock(elapsed) {
  const s = Math.floor(elapsed);
  return `T+${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let cssW = 1280;
  let cssH = 720;
  let scale = 1;
  let offX = 0;
  let offY = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cssW = canvas.clientWidth || 1280;
    cssH = canvas.clientHeight || 720;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(cssW / VIEW.width, cssH / VIEW.height);
    offX = (cssW - VIEW.width * scale) / 2;
    offY = (cssH - VIEW.height * scale) / 2;
  }

  function cameraFor(state, screen, time) {
    if (screen === SCREEN_TITLE) {
      const a = time * 0.05;
      return {
        x: clamp(STAR.x + Math.cos(a) * 320 - VIEW.width / 2, 0, WORLD.width - VIEW.width),
        y: clamp(STAR.y + Math.sin(a) * 200 - VIEW.height / 2, 0, WORLD.height - VIEW.height),
      };
    }
    const ship = state.ship;
    return {
      x: clamp(ship.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
      y: clamp(ship.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
    };
  }

  function toScreen(x, y, cam) {
    return { x: offX + (x - cam.x) * scale, y: offY + (y - cam.y) * scale };
  }

  function inView(x, y, r, cam) {
    return x + r > cam.x - 40 && x - r < cam.x + VIEW.width + 40 && y + r > cam.y - 40 && y - r < cam.y + VIEW.height + 40;
  }

  function drawBackground(state, cam, time) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, cssW, cssH);
    // Nebulae, fixed in the world.
    const nebCols = [PALETTE.nebulaA, PALETTE.nebulaB, PALETTE.nebulaC];
    for (const n of state.nebulae) {
      if (!inView(n.x, n.y, n.r, cam)) continue;
      const p = toScreen(n.x, n.y, cam);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, n.r * scale);
      g.addColorStop(0, nebCols[n.hue]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, n.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stars, with a little parallax and twinkle.
    for (const s of state.stars) {
      const px = offX + (((s.x - cam.x * 0.5) % WORLD.width) + WORLD.width) % WORLD.width * scale;
      const py = offY + (((s.y - cam.y * 0.5) % WORLD.height) + WORLD.height) % WORLD.height * scale;
      if (px < 0 || px > cssW || py < 0 || py > cssH) continue;
      const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.5 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(px, py, s.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStarBody(cam, time) {
    if (!inView(STAR.x, STAR.y, 260, cam)) return;
    const p = toScreen(STAR.x, STAR.y, cam);
    const pulse = 1 + 0.03 * Math.sin(time * 2);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 240 * scale * pulse);
    g.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
    g.addColorStop(0.25, 'rgba(255, 170, 60, 0.35)');
    g.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 240 * scale * pulse, 0, Math.PI * 2);
    ctx.fill();
    const core = ctx.createRadialGradient(p.x - 8 * scale, p.y - 8 * scale, 0, p.x, p.y, STAR.radius * scale);
    core.addColorStop(0, '#fff6d8');
    core.addColorStop(0.6, '#ffd98a');
    core.addColorStop(1, '#ff9a2e');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(p.x, p.y, STAR.radius * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('VELA PRIME', p.x, p.y + (STAR.radius + 22) * scale);
  }

  function drawPlanet(p, cam, time) {
    if (!inView(p.x, p.y, p.radius + 90, cam)) return;
    const pos = toScreen(p.x, p.y, cam);
    const r = p.radius * scale;
    // Light comes from the star.
    const la = Math.atan2(STAR.y - p.y, STAR.x - p.x);
    const lx = pos.x + Math.cos(la) * r * 0.35;
    const ly = pos.y + Math.sin(la) * r * 0.35;
    const g = ctx.createRadialGradient(lx, ly, r * 0.1, pos.x, pos.y, r);
    g.addColorStop(0, p.light);
    g.addColorStop(0.55, p.base);
    g.addColorStop(1, p.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Surface marks.
    ctx.fillStyle = p.dark;
    for (const s of p.spots) {
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(pos.x + s.dx * r, pos.y + s.dy * r, Math.max(1.5, s.r * r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Gas giant ring.
    if (p.ring) {
      ctx.strokeStyle = 'rgba(240, 201, 138, 0.75)';
      ctx.lineWidth = Math.max(2, 5 * scale);
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Atmosphere.
    ctx.strokeStyle = p.surveyed ? 'rgba(123, 228, 149, 0.9)' : 'rgba(238, 242, 250, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r + 2, 0, Math.PI * 2);
    ctx.stroke();
    // Name and kind.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase(), pos.x, pos.y - r - 24);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(p.surveyed ? `${p.kind} — SURVEYED ✓` : p.kind, pos.x, pos.y - r - 8);
    // Scan progress ring.
    if (p.scanProgress > 0 && !p.surveyed) {
      ctx.strokeStyle = PALETTE.teal;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r + 10, -Math.PI / 2, -Math.PI / 2 + p.scanProgress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.teal;
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(`SCANNING ${Math.round(p.scanProgress * 100)}%`, pos.x, pos.y + r + 26);
    }
  }

  function drawStation(state, cam, time) {
    if (!inView(STATION.x, STATION.y, 160, cam)) return;
    const pos = toScreen(STATION.x, STATION.y, cam);
    const r = STATION.radius * scale;
    const shipD = Math.hypot(state.ship.x - STATION.x, state.ship.y - STATION.y);
    if (shipD < STATION.dockRange + 40) {
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(79, 216, 199, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, STATION.dockRange * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = '#c8d4ea';
    ctx.lineWidth = Math.max(2, 4 * scale);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(time * 0.4);
    ctx.strokeStyle = '#8fa2c4';
    ctx.lineWidth = Math.max(1.5, 2.5 * scale);
    for (let i = 0; i < 3; i += 1) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#e8f1ff';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    const blink = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(255, 200, 87, ${0.4 + 0.6 * blink})`;
    ctx.beginPath();
    ctx.arc(pos.x + r * 0.7, pos.y - r * 0.7, 3.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('MERIDIAN STATION', pos.x, pos.y - r - 24);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('dock to refuel + deposit', pos.x, pos.y - r - 8);
  }

  function drawAsteroids(state, cam) {
    ctx.fillStyle = '#7d8598';
    for (const a of state.asteroids) {
      if (!inView(a.x, a.y, a.r + 10, cam)) continue;
      const p = toScreen(a.x, a.y, cam);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a.rot);
      ctx.beginPath();
      for (let i = 0; i < a.verts.length; i += 1) {
        const ang = (i / a.verts.length) * Math.PI * 2;
        const rr = a.r * a.verts[i] * scale;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShip(state, cam, time) {
    const ship = state.ship;
    const p = toScreen(ship.x, ship.y, cam);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ship.angle);
    // Engine flame.
    if (ship.thrusting) {
      const flick = 0.7 + 0.3 * Math.sin(time * 40);
      const flame = ctx.createLinearGradient(-14, 0, -14 - 26 * flick, 0);
      flame.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
      flame.addColorStop(1, 'rgba(255, 90, 30, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-14 - 26 * flick, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a sleek dart with swept wings.
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a3a5c';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-2, -6);
    ctx.lineTo(-2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.arc(4, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Invulnerability shimmer.
    if (ship.invulnerable > 0 && Math.floor(time * 10) % 2 === 0) {
      ctx.strokeStyle = 'rgba(255, 93, 93, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 24 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Selection line to the selected planet.
    if (state.selected >= 0) {
      const planet = state.planets[state.selected];
      if (planet) {
        const pp = toScreen(planet.x, planet.y, cam);
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = 'rgba(79, 216, 199, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(pp.x, pp.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const d = Math.round(Math.hypot(ship.x - planet.x, ship.y - planet.y));
        ctx.fillStyle = PALETTE.teal;
        ctx.font = `700 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${d} km`, (p.x + pp.x) / 2, (p.y + pp.y) / 2 - 8);
        ctx.strokeStyle = PALETTE.teal;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, (planet.radius + 14) * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Scan beam.
    if (state.scan) {
      const planet = state.scan;
      const pp = toScreen(planet.x, planet.y, cam);
      ctx.strokeStyle = 'rgba(79, 216, 199, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(pp.x, pp.y);
      ctx.stroke();
      const rr = (planet.radius + 22 + 6 * Math.sin(time * 6)) * scale;
      ctx.strokeStyle = 'rgba(79, 216, 199, 0.5)';
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function bar(x, y, w, h, frac, color, label, valueText) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 6);
    ctx.textAlign = 'right';
    ctx.fillText(valueText, x + w, y - 6);
  }

  function drawMinimap(state) {
    const mw = 150;
    const mh = 104;
    const x = offX + VIEW.width * scale - mw - 16;
    const y = offY + 16;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, mw, mh);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, mw, mh);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('CHART', x + 6, y + 14);
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(x + STAR.x * sx, y + STAR.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
    for (const p of state.planets) {
      ctx.fillStyle = p.surveyed ? PALETTE.green : p.base;
      ctx.beginPath();
      ctx.arc(x + p.x * sx, y + p.y * sy, p.surveyed ? 2.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + STATION.x * sx - 2.5, y + STATION.y * sy - 2.5, 5, 5);
    const ship = state.ship;
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(x + ship.x * sx + 6, y + ship.y * sy);
    ctx.lineTo(x + ship.x * sx - 4, y + ship.y * sy - 4);
    ctx.lineTo(x + ship.x * sx - 4, y + ship.y * sy + 4);
    ctx.closePath();
    ctx.fill();
  }

  function drawHud(state, best) {
    const ship = state.ship;
    // Top-left: title + objective.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText('STARFALL SURVEY', offX + 16, offY + 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`Survey ${state.surveyed}/9 sites  •  Deposit cargo at Meridian Station`, offX + 16, offY + 50);
    // Top-centre: clock + score.
    ctx.textAlign = 'center';
    ctx.fillStyle = state.clock < 60 ? PALETTE.red : PALETTE.text;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(fmtTime(state.clock), offX + (VIEW.width * scale) / 2, offY + 36);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText(`SCORE ${state.score}`, offX + (VIEW.width * scale) / 2, offY + 62);
    drawMinimap(state);
    // Left panel: fuel, hull, cargo, resources.
    const px = offX + 16;
    const py = offY + 84;
    const pw = 218;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(px, py, pw, 196);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pw, 196);
    bar(px + 12, py + 34, pw - 24, 12, ship.fuel / 100, ship.fuel < 25 ? PALETTE.red : PALETTE.amber, 'FUEL', `${Math.round(ship.fuel)}`);
    bar(px + 12, py + 72, pw - 24, 12, ship.hull / 100, ship.hull < 30 ? PALETTE.red : PALETTE.green, 'HULL', `${Math.round(ship.hull)}`);
    const total = ship.cargo.ore + ship.cargo.ice + ship.cargo.bio + ship.cargo.relic;
    bar(px + 12, py + 110, pw - 24, 12, total / 40, PALETTE.teal, 'CARGO', `${total}/40`);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('RESOURCES', px + 12, py + 140);
    const res = [
      ['ORE', ship.cargo.ore, '#e8a34c'],
      ['ICE', ship.cargo.ice, '#9fd8ef'],
      ['BIO', ship.cargo.bio, '#7be495'],
      ['RELIC', ship.cargo.relic, '#c9c2ff'],
    ];
    res.forEach(([name, val, col], i) => {
      const rx = px + 12 + i * 50;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(rx + 6, py + 156, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText(`${val}`, rx + 16, py + 161);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT}`;
      ctx.fillText(name, rx, py + 178);
    });
    // Right panel: exploration log.
    const lx = offX + VIEW.width * scale - 316;
    const ly = offY + 136;
    const lw = 300;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(lx, ly, lw, 240);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(lx, ly, lw, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('EXPLORATION LOG', lx + 12, ly + 22);
    ctx.font = `13px ${FONT}`;
    const entries = state.log.slice(-5);
    let ey = ly + 46;
    for (const e of entries) {
      ctx.fillStyle = PALETTE.amber;
      ctx.fillText(fmtClock(e.t), lx + 12, ey);
      ctx.fillStyle = PALETTE.text;
      const lines = wrapText(ctx, e.text, lw - 24);
      for (const line of lines.slice(0, 2)) {
        ey += 16;
        ctx.fillText(line, lx + 12, ey);
      }
      ey += 10;
      if (ey > ly + 228) break;
    }
    // Bottom-left: controls.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('WASD / arrows — thrust    •    SPACE / E — scan    •    Click a planet — set course    •    P — pause    •    M — mute',
      offX + 16, offY + VIEW.height * scale - 12);
    // Selected planet card.
    if (state.selected >= 0) {
      const p = state.planets[state.selected];
      if (p) {
        const cx = offX + (VIEW.width * scale) / 2 - 190;
        const cy = offY + VIEW.height * scale - 92;
        ctx.fillStyle = PALETTE.panel;
        ctx.fillRect(cx, cy, 380, 72);
        ctx.strokeStyle = PALETTE.teal;
        ctx.strokeRect(cx, cy, 380, 72);
        ctx.fillStyle = PALETTE.text;
        ctx.font = `800 16px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${p.name.toUpperCase()} — ${p.kind}`, cx + 12, cy + 24);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `13px ${FONT}`;
        const d = Math.round(Math.hypot(ship.x - p.x, ship.y - p.y));
        const parts = [];
        if (p.yield.ore) parts.push(`${p.yield.ore} ore`);
        if (p.yield.ice) parts.push(`${p.yield.ice} ice`);
        if (p.yield.bio) parts.push(`${p.yield.bio} bio`);
        if (p.yield.relic) parts.push(`${p.yield.relic} relic`);
        ctx.fillText(`${d} km away  •  holds ${parts.join(', ') || 'nothing'}  •  ${p.surveyed ? 'SURVEYED ✓' : 'fly close + hold SPACE to scan'}`,
          cx + 12, cy + 48);
      }
    }
    // Flare warning.
    if (state.flare.phase === 'warn') {
      ctx.fillStyle = 'rgba(255, 93, 93, 0.92)';
      ctx.fillRect(offX + (VIEW.width * scale) / 2 - 260, offY + 76, 520, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('⚠ SOLAR FLARE INCOMING — SHELTER BEHIND A PLANET', offX + (VIEW.width * scale) / 2, offY + 99);
    }
    if (ship.fuel < 25 && state.status === 'playing') {
      ctx.fillStyle = PALETTE.red;
      ctx.font = `800 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('LOW FUEL — RETURN TO MERIDIAN STATION', offX + (VIEW.width * scale) / 2, offY + 122);
    }
  }

  function overlayPanel(title, lines, accent) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.72)';
    ctx.fillRect(0, 0, cssW, cssH);
    const w = 620;
    const h = 120 + lines.length * 30;
    const x = (cssW - w) / 2;
    const y = (cssH - h) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = accent;
    ctx.font = `800 40px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, cssW / 2, y + 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `16px ${FONT}`;
    lines.forEach((line, i) => {
      ctx.fillText(line, cssW / 2, y + 104 + i * 30);
    });
  }

  function drawTitle(state, best) {
    overlayPanel('STARFALL SURVEY', [
      'Chart the unmapped Vela Reach in the survey ship Wayfarer.',
      'Fly to 9 worlds. Hold SPACE to scan each one. Deposit cargo at Meridian Station.',
      'Fuel burns when you thrust. Asteroids hurt. Flares shove. The clock runs 6:00.',
      best > 0 ? `Best survey score: ${best}` : 'No survey flown yet — the Reach is waiting.',
      'Press SPACE or click to launch.',
    ], PALETTE.teal);
  }

  function drawOver(state, best) {
    const s = state.status;
    if (s === 'complete') {
      overlayPanel('SURVEY COMPLETE', [
        `All 9 worlds charted. ${state.deposited} cargo units banked.`,
        `Final score: ${state.score}   •   Best: ${Math.max(best, state.score)}`,
        'The Vela Reach is on the charts now — because you flew it.',
        'Press SPACE to fly again.',
      ], PALETTE.green);
    } else if (s === 'destroyed') {
      overlayPanel('SHIP LOST', [
        'The Wayfarer broke apart in the Reach.',
        `Score: ${state.score}   •   Worlds surveyed: ${state.surveyed}/9   •   Best: ${best}`,
        'Press SPACE to fly again.',
      ], PALETTE.red);
    } else if (s === 'adrift') {
      overlayPanel('ADRIFT', [
        'Fuel gone, far from Meridian Station. The Wayfarer drifts in the dark.',
        `Score: ${state.score}   •   Worlds surveyed: ${state.surveyed}/9   •   Best: ${best}`,
        'Press SPACE to fly again.',
      ], PALETTE.red);
    } else {
      overlayPanel('TIME UP', [
        'The mission window closed with worlds still uncharted.',
        `Score: ${state.score}   •   Worlds surveyed: ${state.surveyed}/9   •   Best: ${best}`,
        'Press SPACE to fly again.',
      ], PALETTE.amber);
    }
  }

  function draw(state, screen, best, time) {
    resize();
    const cam = cameraFor(state, screen, time);
    drawBackground(state, cam, time);
    drawStarBody(cam, time);
    drawStation(state, cam, time);
    for (const p of state.planets) drawPlanet(p, cam, time);
    drawAsteroids(state, cam);
    drawShip(state, cam, time);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) {
      overlayPanel('PAUSED', ['Press P or SPACE to keep flying.'], PALETTE.muted);
    } else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  // Convert a screen point (CSS pixels on the canvas) back to world coordinates.
  function screenToWorld(sx, sy, state, screen, time) {
    const cam = cameraFor(state, screen, time);
    return { x: cam.x + (sx - offX) / scale, y: cam.y + (sy - offY) / scale };
  }

  return { draw, screenToWorld, resize };
}
