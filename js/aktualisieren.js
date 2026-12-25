'use strict';
// Querschläger: Spielschleife je Bild und Eigenschaften der Geschosse.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Aktualisieren =================
function update(dt) {
  const g = G, st = g.st;
  g.t += dt;
  for (const k in g.boost) if (g.boost[k] > 0) { g.boost[k] -= dt; if (g.boost[k] <= 0) delete g.boost[k]; }
  g.ef = eff(); g.ef2 = g.gun2 ? eff(g.gun2, true) : null;
  const edt = g.boost.slow > 0 ? dt * 0.5 : dt;
  if (g.cardsPending > 0 && !g.dead) { g.cardsPending -= dt; if (g.cardsPending <= 0) { showCards(); return; } }
  // Kapseln
  for (const c of g.caps) {
    c.t += dt; c.y += c.vy * dt; c.x += Math.sin(c.t * 2 + c.ph) * 18 * dt;
    if (c.y > ship.y + 40) c.dead = true;
  }
  g.caps = g.caps.filter(c => !c.dead);
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 40);
  if (g.comboT > 0) { g.comboT -= dt; if (g.comboT <= 0) g.combo = 0; }
  msgUpdate(dt);
  if (g.hitFlash > 0) g.hitFlash -= dt;

  if (g.dead) {
    g.deadT += dt;
    if (Math.random() < 0.3 && g.deadT < 1) explode(ship.x + rnd(-20, 20), ship.y + rnd(-20, 20), 16, Math.random() < 0.5 ? '#ffd23f' : '#ff5d73');
    if (g.deadT > 1.6 && state === 'play') showOver();
  } else {
    if (g.shieldDelay > 0) g.shieldDelay -= dt; else g.shield = Math.min(g.shMax, g.shield + st.regen * dt);
    if (g.spActive <= 0 && g.sp < 100) addCharge(dt * 1.0);
    if (g.hull < g.st.hull * 0.25) { g.hbT = (g.hbT || 0) - dt; if (g.hbT <= 0) { g.hbT = 1.3; buzz('heart'); } }
  }

  // Wellen
  if (g.tut) tutUpdate(dt);
  if (!g.dead && !g.tut) {
    if (g.evQ && g.between <= 0) { g.evQ.t -= dt; if (g.evQ.t <= 0) { startEvent(g.evQ.type); g.evQ = null; } }
    if (g.meteorT > 0) {
      g.meteorT -= dt; g.metT -= dt;
      if (g.metT <= 0) {
        g.metT = rnd(0.2, 0.34);
        const metal = Math.random() < 0.3, r = rnd(11, 19), d = mkDebris(rnd(r + 10, W - r - 10), -r - 10, r, metal, rnd(95, 145), false);
        d.vx = rnd(-40, 40); d.met = !metal; if (!metal) d.hp = 16 * hpMult(); g.deb.push(d);
      }
    }
    // Das Schwarze Loch wartet auf die Belohnungen der Pause, höchstens etwa 8 s
    if (g.krT > 0) { g.between = Math.max(g.between, 1); g.krW = (g.krW || 0) + dt; if ((g.krW > 7 || !(g.msgT > 0) && !g.msgQ.some(m => m.pause)) && (g.krT -= dt) <= 0) { kreideOeffnen(); return; } }
    if (g.between > 0) { g.between -= dt; if (g.between <= 0) startWave(); }
    else if (g.queue.length) {
      g.spawnT -= dt;
      if (g.spawnT <= 0) { const s = g.queue.shift(); spawn(s.type); g.spawnT = g.queue.length ? g.queue[0].d : 0; }
    } else if (!g.en.length) {
      g.evQ = null;
      if (g.genMax && g.gen < g.genMax) { g.gen = g.genMax; floatText(ship.x, ship.y - 40, msg('generator_voll'), '#c45bff'); }
      const bonus = 5 * g.wave; cr('welle', bonus); for (let i = 0; i < 4; i++) setTimeout(coin, 300 + i * 80);
      banner(msg('welle_geschafft', { n: g.wave }), '+' + bonus + msg('credits_bonus'), g.msgQ.length ? 1.2 : 2.2);
      // Wartende Belohnungen verlängern die Kampfpause, im Schnellflug nur um eine
      g.between = (g.fast ? 0.9 : 2.4) + REWARD_T * Math.min(g.msgQ.filter(m => m.pause).length, g.fast ? 1 : 2);
      if (g.wave % 5 === 0 || g.wave === 2) { g.cardsPending = 1.1; g.between = Math.max(g.between, 1.6); }
      snapRun('end');
      if (kreideFaellig()) { g.krT = 1.3; g.between = Math.max(g.between, 1.8); }
    }
    g.debrisT -= dt;
    if (g.debrisT <= 0) {
      const sd = secDef(g.sec);
      g.debrisT = rnd(4, 9) / (1 + g.wave * 0.03) / sd.debF;
      if (g.wave >= 2) { const metal = Math.random() < sd.metal, r = rnd(13, 26); g.deb.push(mkDebris(rnd(r + 10, W - r - 10), -r - 10, r, metal, rnd(22, 40), !metal && !sd.rock)); }
    }
  }

  // Feuern
  if (!g.dead && (g.firing || (save.opt.auto && g.aimed))) {
    g.fireT -= dt;
    let guard = 0;
    while (g.fireT <= 0 && guard++ < 4) { g.fireT += 1 / g.ef.rate; fire(); }
    if (g.ef2) { g.fireT2 -= dt; let g2 = 0; while (g.fireT2 <= 0 && g2++ < 3) { g.fireT2 += 1 / g.ef2.rate; fire2(); } }
  } else { g.fireT = Math.max(0, g.fireT - dt); g.fireT2 = Math.max(0, g.fireT2 - dt); }

  // Zeitgeber der Spezialwaffen
  if (g.spActive > 0) {
    g.spActive -= dt;
    if (g.spId === 'laser' && !g.dead) {
      const pts = rayPath(g.aim, 4, 0);
      for (const e of g.en) {
        if (e.dead) continue;
        for (let i = 1; i < pts.length; i++) if (segDist(e.x, e.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) < e.r + 10) { hurtEnemy(e, g.laserDps * dt, null, true); if (Math.random() < 0.4) particles(e.x, e.y, 1, '#ffffff', 120, 0.3, 2); break; }
      }
      for (const b of g.eb) for (let i = 1; i < pts.length; i++) if (segDist(b.x, b.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) < 12) { b.dead = true; break; }
      for (const d of g.deb) if (!d.metal) for (let i = 1; i < pts.length; i++) if (segDist(d.x, d.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) < d.r + 8) { breakRock(d); break; }
    }
    if (g.spActive <= 0) { g.sats = []; }
  }
  // Nova
  if (g.nova) {
    const nv = g.nova; nv.r += 720 * dt;
    for (const e of g.en) if (!e.dead && !nv.hit.has(e) && Math.hypot(e.x - ship.x, e.y - ship.y) < nv.r + e.r) { nv.hit.add(e); hurtEnemy(e, nv.dmg, null, true); particles(e.x, e.y, 8, '#3ef0ff', 150, 0.5, 2.5); }
    for (const b of g.eb) if (Math.hypot(b.x - ship.x, b.y - ship.y) < nv.r) b.dead = true;
    for (const d of g.deb) if (!d.metal && Math.hypot(d.x - ship.x, d.y - ship.y) < nv.r) breakRock(d);
    if (nv.r > Math.hypot(W, H) * 1.1) g.nova = null;
  }
  // Satelliten
  for (const s of g.sats) {
    s.a += dt * 2.2; s.x = ship.x + Math.cos(s.a) * 48; s.y = ship.y - 4 + Math.sin(s.a) * 30;
    s.cd -= dt;
    if (s.cd <= 0) {
      const e = nearestEnemy(s.x, s.y);
      if (e) { const a = Math.atan2(e.y - s.y, e.x - s.x); g.bullets.push(mkBullet(s.x, s.y, a, { vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, dmg: g.ef.dmg * 0.9 / g.gun.dmg, b: 1, p: 0, eb: 0, sp: 0, ex: 0, life: 2.5, sat: true, kind: 'blaster', cv: 0, wa: 0, bt: 0 })); s.cd = 0.22; }
      else s.cd = 0.1;
    }
  }
  // Raketen
  for (const m of g.missiles) {
    if (m.delay > 0) { m.delay -= dt; m.x = ship.x; m.y = ship.y; continue; }
    m.life -= dt; if (m.life <= 0) { m.dead = true; continue; }
    if (!m.tgt || m.tgt.dead) m.tgt = nearestEnemy(m.x, m.y);
    const sp = 420;
    if (m.tgt) {
      const want = Math.atan2(m.tgt.y - m.y, m.tgt.x - m.x), cur = Math.atan2(m.vy, m.vx);
      const na = cur + clamp(angDiff(want, cur), -7 * dt, 7 * dt);
      m.vx = Math.cos(na) * sp; m.vy = Math.sin(na) * sp;
    }
    m.x += m.vx * dt; m.y += m.vy * dt;
    if (Math.random() < 0.7) g.parts.push({ x: m.x, y: m.y, vx: rnd(-20, 20), vy: rnd(-20, 20), life: 0.35, max: 0.35, col: '#ffb347', s: 2.2 });
    if (m.tgt && Math.hypot(m.tgt.x - m.x, m.tgt.y - m.y) < m.tgt.r + 6) { hurtEnemy(m.tgt, m.dmg, null, false); m.dead = true; explode(m.x, m.y, 8, '#ffb347'); sfx('hit'); }
    if (m.y < -60 || m.y > H + 60 || m.x < -60 || m.x > W + 60) m.dead = true;
  }

  // Geschosse des Schiffs
  for (const b of g.bullets) {
    if (b.mine) { b.stopT -= dt; if (b.stopT <= 0) { b.vx *= Math.pow(0.02, dt); b.vy *= Math.pow(0.02, dt); } }
    if (b.cv) { const q = b.cv * dt, cq = Math.cos(q), sq = Math.sin(q), vx = b.vx; b.vx = vx * cq - b.vy * sq; b.vy = vx * sq + b.vy * cq; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.wa) { b.wt += dt; const sp = Math.hypot(b.vx, b.vy) || 1, off = b.wa * 13 * Math.cos(b.wt * 13) * dt; b.x -= b.vy / sp * off; b.y += b.vx / sp * off; }
    if (b.bt > 0) { b.bt -= dt; if (b.bt <= 0) { b.ret = true; b.last = null; } }
    if (b.ret) {
      // Bumerang: zurück zum Schiff lenken und unterwegs noch einmal treffen
      const cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy), na = cur + clamp(angDiff(Math.atan2(ship.y - b.y, ship.x - b.x), cur), -9 * dt, 9 * dt);
      b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; b.life = Math.max(b.life, 0.3);
      if ((b.x - ship.x) ** 2 + (b.y - ship.y) ** 2 < 22 * 22) { b.dead = true; continue; }
    }
    if (b.x < 3 && b.vx < 0) { if (b.b > 0) { b.vx = -b.vx; b.x = 3; onWall(b); wallHit(0, b.y, b); } else if (b.x < -10) b.dead = true; }
    if (b.x > W - 3 && b.vx > 0) { if (b.b > 0) { b.vx = -b.vx; b.x = W - 3; onWall(b); wallHit(W, b.y, b); } else if (b.x > W + 10) b.dead = true; }
    if (b.y < -40 || b.y > H + 30 || b.life <= 0) b.dead = true;
    if (b.dead) continue;
    if (g.mods.homing && b.bn > 0 && !b.sat) {
      let best = null; const hr = 230 + 90 * (g.mods.homing - 1); let bd = hr * hr;
      for (const e of g.en) { if (e.dead) continue; const d = (e.x - b.x) ** 2 + (e.y - b.y) ** 2; if (d < bd) { bd = d; best = e; } }
      if (best) { const cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy); const na = cur + clamp(angDiff(Math.atan2(best.y - b.y, best.x - b.x), cur), -3 * g.mods.homing * dt, 3 * g.mods.homing * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
    }
    for (const c of g.caps) {
      if (!c.dead && (b.x - c.x) ** 2 + (b.y - c.y) ** 2 < (c.r + 4) ** 2) collect(c);
    }
    for (const o of g.eb) {
      if (o.dead) continue;
      if (!o.orb) { // Kleine Schüsse fängt nur ein Querschläger ab, also ein Geschoss nach einem Abpraller
        if (!BAL.abw || (b.bn < 1 && BAL.abw < 2) || (b.x - o.x) ** 2 + (b.y - o.y) ** 2 >= (o.r + 4) ** 2) continue;
        o.dead = true; particles(o.x, o.y, 5, '#ffd23f', 130, 0.3, 2.2); g.rings.push({ x: o.x, y: o.y, r: 2, max: 16, t: 0, col: '#ffd23f' }); sfx('hit'); track('abwehr');
        if ((g.abwN = (g.abwN | 0) + 1) <= 3) floatText(o.x, o.y - 14, msg('abgefangen'), '#ffd23f');
        continue; // Das Geschoss fliegt weiter
      }
      if ((b.x - o.x) ** 2 + (b.y - o.y) ** 2 < (o.r + 3) ** 2) {
        o.dead = true; particles(o.x, o.y, 12, '#ff8adf', 150, 0.45, 2.6); G.rings.push({ x: o.x, y: o.y, r: 3, max: 26, t: 0, col: '#ff8adf' });
        addCharge(1.5); cr('kugel', 1); sfx('hit'); track('orbs');
        if (b.p > 0) b.p--; else b.dead = true;
        break;
      }
    }
    if (b.dead) continue;
    for (const d of g.deb) {
      if (d.dead) continue;
      const dx = b.x - d.x, dy = b.y - d.y;
      if (dx * dx + dy * dy < (d.r + 3) ** 2) {
        if (d.metal) { reflect(b, d.x, d.y, d.r + 3.5); b.bn++; b.last = null; particles(b.x, b.y, 4, '#cfd8ff', 120, 0.25, 2); sfx('block'); }
        else { d.hp -= b.dmg; d.flash = 0.06; b.dead = true; particles(b.x, b.y, 4, '#c9a27a', 90, 0.35, 2); if (d.hp <= 0) breakRock(d); }
        break;
      }
    }
    if (b.dead) continue;
    for (const e of g.en) {
      if (e.dead || e === b.last) continue;
      const dx = b.x - e.x, dy = b.y - e.y, d2 = dx * dx + dy * dy, sr = e.r + 9;
      if (e.arc && d2 < sr * sr && Math.abs(angDiff(Math.atan2(dy, dx), facing(e))) < e.arc) {
        reflect(b, e.x, e.y, sr + 1); b.bn++; b.last = null;
        particles(b.x, b.y, 5, '#7ff6ff', 140, 0.3, 2); sfx('block');
        break;
      }
      if (d2 < (e.r + 3) ** 2 && e.refl && b.bn === 0 && !b.frag) {
        reflect(b, e.x, e.y, e.r + 4); b.bn++; b.last = e;
        particles(b.x, b.y, 6, '#ffffff', 150, 0.3, 2); sfx('block');
        break;
      }
      if (d2 < (e.r + 3) ** 2) {
        let dm = b.dmg * (1 + 0.25 * Math.min(b.bn, 4));
        if (e.boss && Math.abs(angDiff(Math.atan2(dy, dx), facing(e) + PI)) < 0.75) {
          dm *= 2.5; particles(b.x, b.y, 8, '#ffd23f', 160, 0.35, 2.5);
          if (!e.wpT || g.t - e.wpT > 0.6) { e.wpT = g.t; floatText(b.x, b.y - 10, msg('schwachpunkt'), '#ffd23f'); track('weak'); }
        }
        if (g.mods.crit && Math.random() < 0.1 * g.mods.crit) { dm *= 3; floatText(e.x, e.y - e.r, msg('krit'), '#ff8adf'); }
        particles(b.x, b.y, 3, b.bn ? '#ffd23f' : '#ffffff', 110, 0.25, 2);
        if (g.mods.frost) e.slowT = 1 + 0.6 * g.mods.frost;
        if (b.ex) blast(b.x, b.y, b.ex * (b.gen ? 0.7 : 1), dm * b.exF, e, b);
        if (g.mods.blitz && Math.random() < 0.12 + 0.1 * g.mods.blitz) zap(e, dm * 0.5, b);
        hurtEnemy(e, dm, b, false); sfx('hit');
        if (b.sp > 0 && b.gen < b.sg) splitB(b, e);
        if (e.gummi && !e.dead) { reflect(b, e.x, e.y, e.r + 4); b.bn++; b.last = e; break; }
        if (e.plates && !e.dead) b.p = 0;
        if (b.p > 0) { b.p--; b.last = e; }
        else if (!(b.eb > 0 && ricochet(b, e))) b.dead = true;
        break;
      }
    }
  }

  // Gegner
  for (const e of g.en) {
    if (e.dead) continue;
    if (e.slowT > 0) e.slowT -= dt;
    const ed = e.slowT > 0 ? edt * 0.55 : edt;
    e.t += ed; if (e.flash > 0) e.flash -= ed;
    if (e.bubM) { if (e.bubT > 0) e.bubT -= ed; else e.bub = Math.min(e.bubM, e.bub + e.bubM * 0.2 * ed); }
    switch (e.type) {
      case 'jaeger': e.y += e.spd * ed; if (e.zig) e.x += Math.sin(e.t * 3.5 + e.ph) * 110 * e.amp * ed; break;
      case 'drohne': e.y += e.spd * ed; e.x += Math.sin(e.t * 1.2 + e.ph) * 45 * e.amp * ed; break;
      case 'waechter': e.y += e.spd * ed; e.x += Math.sin(e.t * 0.8 + e.ph) * 35 * e.amp * ed; break;
      case 'boss': eshotSrc = 'boss' + (e.sector !== undefined ? 'S' + e.sector : ''); bossUpdate(e, ed); eshotSrc = ''; break;
      case 'spiegel': e.y += e.spd * ed; e.x += Math.sin(e.t * 0.9 + e.ph) * 40 * e.amp * ed; break;
      case 'kristall': e.y += e.spd * ed; if (e.kx) { e.x += e.kx * ed; e.kx *= 0.97; } e.x += Math.sin(e.t * 1.1 + e.ph) * 25 * ed; break;
      case 'heiler': case 'traeger': case 'minen':
        if (e.y < e.hy) e.y += e.spd * ed;
        else {
          e.x += e.hv * (e.type === 'minen' ? 55 : 28) * ed;
          if (e.x < e.r + 8 || e.x > W - e.r - 8) e.hv = -e.hv;
          e.act -= ed;
          if (e.act <= 0 && !g.dead) {
            if (e.type === 'heiler') {
              e.act = 2.6; let n = 0;
              for (const o of g.en) if (o !== e && !o.dead && !o.ev && o.hp < o.mhp && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 150 * 150) { o.hp = Math.min(o.mhp, o.hp + o.mhp * 0.25); particles(o.x, o.y, 6, '#7dffb0', 80, 0.5, 2.4); n++; }
              g.rings.push({ x: e.x, y: e.y, r: 10, max: 150, t: 0, col: '#7dffb0' });
            } else if (e.type === 'traeger') {
              e.act = 4.5;
              if (g.en.length < 30) for (const s of [-1, 1]) { const m = mkEnemy('drohne', e.x + s * 22, e.y + 18, true); m.shoot = 0; g.en.push(m); }
              particles(e.x, e.y + 18, 10, '#ff8a5c', 100, 0.4, 2.4);
            } else {
              e.act = 2.2; eshot(e.x, e.y + e.r, PI / 2, 34 + g.wave * 0.4, 18 + g.wave * 1.2, true);
            }
          }
        }
        break;
      case 'frachter':
        e.x += e.dir * e.spd * ed; e.y += Math.sin(e.t * 1.7 + e.ph) * 14 * ed;
        if (e.t > 0.5 && (e.dir > 0 ? e.x > W + 50 : e.x < -50)) { e.dead = true; floatText(W / 2, e.y + 20, msg('entkommen'), '#ff9a9a'); }
        if (Math.random() < 0.5) g.parts.push({ x: e.x - e.dir * 22, y: e.y, vx: -e.dir * 60, vy: rnd(-10, 10), life: 0.4, max: 0.4, col: '#ffb347', s: 2.5 });
        continue;
      case 'lauerer':
        e.age += ed;
        if (e.age > 20) { e.leaving = true; e.y -= 130 * ed; if (e.y < -50) { e.dead = true; continue; } }
        else e.y += e.spd * ed;
        break;
      default: e.y += e.spd * ed;
    }
    e.x = clamp(e.x, e.r + 2, W - e.r - 2);
    if (e.shoot && !g.dead && !e.leaving && e.y > 20 && e.y < ship.y - 170) {
      e.fire -= ed;
      if (e.fire <= 0) {
        e.fire = e.shoot * rnd(0.8, 1.3) / (1 + 0.02 * g.wave + (g.wave >= 8 ? 0.015 * (g.wave - 7) : 0));
        const a = Math.atan2(ship.y - e.y, ship.x - e.x);
        if (e.orbs) eshot(e.x, e.y + e.r * 0.6, a, 85 + g.wave * 1.5, 16 + g.wave * 1.4, true);
        else eshot(e.x, e.y + e.r * 0.6, a, 140 + g.wave * 2.5, 7 + g.wave * 0.6);
      }
    }
    if (!e.boss && e.y > ship.y - 14) {
      e.dead = true;
      if (e.ev) { floatText(e.x, e.y - 20, msg('verpasst'), '#ff9a9a'); continue; }
      explode(e.x, e.y, e.r, e.col); damage(14 + g.wave * 1.2, 'ramm:' + e.type + (e.elite ? '*' : ''));
    }
  }
  if (g.boss) $('bossI').style.width = Math.max(0, g.boss.hp / g.boss.mhp * 100) + '%';

  // Geschosse der Gegner
  const aegis = g.spActive > 0 && g.spId === 'aegis';
  for (const b of g.eb) {
    if (b.dead) continue;
    b.x += b.vx * edt; b.y += b.vy * edt; b.t += edt;
    if (b.x < -20 || b.x > W + 20 || b.y < -40 || b.y > H + 20) { b.dead = true; continue; }
    for (const d of g.deb) if (!d.dead && (b.x - d.x) ** 2 + (b.y - d.y) ** 2 < (d.r + 4) ** 2) { b.dead = true; particles(b.x, b.y, 3, '#ff9a9a', 60, 0.25, 2); break; }
    if (!b.dead) for (const m of g.bullets) if (m.mine && !m.dead && (b.x - m.x) ** 2 + (b.y - m.y) ** 2 < (b.r + 9) ** 2) { b.dead = true; m.dead = true; blast(m.x, m.y, m.ex * 0.7, m.dmg * 0.5, null, m); break; }
    if (b.dead) continue;
    const dd = Math.hypot(b.x - ship.x, b.y - ship.y);
    if (aegis && dd < 40) {
      b.dead = true;
      const t = nearestEnemy(b.x, b.y), a = t ? Math.atan2(t.y - b.y, t.x - b.x) : -PI / 2;
      g.bullets.push(mkBullet(b.x, b.y, a, { vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: g.ef.dmg * 2, b: 2, life: 3, cv: 0, wa: 0, bt: 0 }));
      particles(b.x, b.y, 6, '#ffd23f', 120, 0.3, 2.2); sfx('boing');
    } else if (!g.dead && dd < 17) {
      b.dead = true;
      if (g.def && g.def.id === 'spiegelp' && Math.random() < 0.25) {
        const t = nearestEnemy(b.x, b.y), a = t ? Math.atan2(t.y - b.y, t.x - b.x) : -PI / 2;
        g.bullets.push(mkBullet(b.x, b.y, a, { vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: g.ef.dmg * 1.5, b: 1, life: 3, cv: 0, wa: 0, bt: 0 }));
        particles(b.x, b.y, 8, '#e0e6ff', 140, 0.3, 2.2); sfx('block'); floatText(ship.x, ship.y - 34, msg('gespiegelt'), '#e0e6ff');
      } else { particles(b.x, b.y, 8, '#ff9a9a', 120, 0.35, 2.2); damage(b.dmg, b.src || (b.orb ? 'kugel' : 'schuss')); }
    }
  }

  // Trümmer
  for (const d of g.deb) {
    if (d.dead) continue;
    d.y += d.vy * dt; d.rot += d.vr * dt; if (d.flash > 0) d.flash -= dt;
    if (d.vx) { d.x += d.vx * dt; if ((d.x < d.r && d.vx < 0) || (d.x > W - d.r && d.vx > 0)) d.vx = -d.vx; }
    if (d.y > H + 60) d.dead = true;
  }
  // Partikel und Effekte
  for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; p.life -= dt; }
  for (const r of g.rings) r.t += dt;
  for (const f of g.fx) { f.t -= dt; f.y -= 30 * dt; }
  for (const w of g.wallFlash) w.t -= dt;
  for (const z of g.zaps) z.t -= dt;

  // Aufräumen
  g.bullets = g.bullets.filter(b => !b.dead);
  g.eb = g.eb.filter(b => !b.dead);
  g.en = g.en.filter(e => !e.dead);
  g.deb = g.deb.filter(d => !d.dead);
  g.missiles = g.missiles.filter(m => !m.dead);
  g.parts = g.parts.filter(p => p.life > 0);
  for (const p of g.wreck) { p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt; }
  g.wreck = g.wreck.filter(p => p.life > 0);
  g.rings = g.rings.filter(r => r.t < 0.45);
  g.fx = g.fx.filter(f => f.t > 0);
  g.wallFlash = g.wallFlash.filter(w => w.t > 0);
  g.zaps = g.zaps.filter(z => z.t > 0);
}
// ----- Eigenschaften der Geschosse -----
let indirect = 0;
function blast(x, y, R, dm, excl, src) {
  const g = G;
  indirect++;
  for (const o of g.en) if (o !== excl && !o.dead && (o.x - x) ** 2 + (o.y - y) ** 2 < (R + o.r) ** 2) hurtEnemy(o, dm, src, false);
  indirect--;
  for (const d of g.deb) if (!d.dead && !d.metal && (d.x - x) ** 2 + (d.y - y) ** 2 < (R + d.r) ** 2) breakRock(d);
  particles(x, y, Math.min(16, 6 + R / 5), '#ffb347', 90 + R * 2, 0.4, 2.6); g.rings.push({ x, y, r: 4, max: R, t: 0.1, col: '#ffb347' });
  if (R > 40) { sfx('boom'); g.shake = Math.max(g.shake, 3); }
}
function splitB(b, e) {
  const g = G, base = Math.atan2(b.y - e.y, b.x - e.x), n = b.sp;
  for (let i = 0; i < n && g.bullets.length < 320; i++) {
    const a = base + (i - (n - 1) / 2) * 0.75 + rnd(-0.15, 0.15);
    g.bullets.push(Object.assign({}, b, { x: e.x + Math.cos(a) * (e.r + 5), y: e.y + Math.sin(a) * (e.r + 5), vx: Math.cos(a) * 520, vy: Math.sin(a) * 520,
      dmg: b.dmg * 0.5, gen: b.gen + 1, life: 1.3, last: e, kc: 0, tricked: 0, frag: true, p: 0, cv: 0, bt: 0, ret: false }));
  }
  particles(e.x, e.y, 6, '#c45bff', 130, 0.3, 2);
}
function ricochet(b, e) {
  let best = null, bd = 270 * 270;
  for (const o of G.en) { if (o === e || o.dead || o.ev) continue; const d = (o.x - b.x) ** 2 + (o.y - b.y) ** 2; if (d < bd) { bd = d; best = o; } }
  if (!best) return false;
  const a = Math.atan2(best.y - b.y, best.x - b.x), sp = Math.hypot(b.vx, b.vy);
  b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.eb--; b.bn++; b.last = e;
  particles(b.x, b.y, 5, '#ffd23f', 120, 0.3, 2); sfx('boing');
  return true;
}
function zap(e, dm, src) {
  const g = G, near = g.en.filter(o => o !== e && !o.dead && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 160 * 160)
    .sort((a, b) => ((a.x - e.x) ** 2 + (a.y - e.y) ** 2) - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2)).slice(0, 2);
  let from = e;
  indirect++;
  for (const o of near) { g.zaps.push({ x1: from.x, y1: from.y, x2: o.x, y2: o.y, t: 0.2 }); hurtEnemy(o, dm, src, false); from = o; }
  indirect--;
}
function checkSyn() {
  const now = synList(), fresh = now.filter(n => !G.syn.includes(n));
  G.syn = now;
  if (fresh.length) { toast(msg('synergie_2'), fresh[0], '#c45bff', [msg('synergie_2')]); sfx('trick'); buzz('record'); track('syn'); }
}
function onWall(b) {
  b.b--; b.bn++; b.last = null;
  if (b.cv) b.cv = -b.cv;
  if (b.sw && (b.swn = (b.swn | 0) + 1) <= 4) { b.dmg *= 1 + 0.15 * b.sw; b.vx *= 1.06; b.vy *= 1.06; }
}
function wallHit(x, y, b) {
  sfx('boing');
  if (G.wallFlash.length < 30) G.wallFlash.push({ x, y, t: 0.3 });
  particles(x, y, 3, colorOf().a, 90, 0.3, 2);
}
function bossUpdate(e, dt) {
  if (e.y < 160) { e.y += 55 * dt; return; }
  const sb = e.sector !== undefined;
  if (e.inv > 0) e.inv -= dt;
  if (sb && e.pn < 3 && e.hp < e.mhp * (1 - e.pn / 3)) {
    e.pn++; e.inv = 1.3; G.shake = 16; buzz('boss'); sfx('big');
    banner('Phase ' + e.pn, e.pn === 3 ? msg('letzte_phase_er_setzt_alles_ein') : msg('der_boss_wird_wuetend'), 1.8);
    $('bossName').textContent = secDef(G.sec).bn + ' · Phase ' + e.pn + '/3';
    for (const s of [-1, 1]) G.en.push(mkEnemy(e.pn === 3 ? 'waechter' : 'jaeger', e.x + s * 60, e.y + 30, true));
    G.rings.push({ x: e.x, y: e.y, r: 10, max: 160, t: 0, col: e.col });
  }
  if (e.dash > 0) {
    e.dash -= dt; e.x += e.dv * 260 * dt;
    if (e.x < e.r + 10 || e.x > W - e.r - 10) { e.dv = -e.dv; e.x = clamp(e.x, e.r + 10, W - e.r - 10); }
    e.dropT = (e.dropT || 0) - dt; if (e.dropT <= 0) { e.dropT = 0.12; eshot(e.x, e.y + e.r, PI / 2, 170 + G.wave, 8 + G.wave * 0.5); }
    e.bx = e.x;
  } else if (e.bx !== undefined) {
    const tx = W / 2 + Math.sin(e.t * 0.45) * (W / 2 - 72); e.x += (tx - e.x) * Math.min(1, dt * 2); if (Math.abs(tx - e.x) < 2) e.bx = undefined;
  } else e.x = W / 2 + Math.sin(e.t * 0.45) * (W / 2 - 72);
  e.atk -= dt * (e.hp < e.mhp * 0.5 ? 1.4 : 1) * (sb ? 1 + 0.25 * (e.pn - 1) : 1);
  if (e.atk <= 0 && !G.dead && !(e.inv > 0)) {
    e.phase = (e.phase + 1) % (sb ? 4 : Math.min(3, e.no + 1)); e.atk = Math.max(1.2, 2.6 - G.wave * 0.012);
    if (sb && e.phase === 3) { bossSig(e); return; }
    const a0 = Math.atan2(ship.y - e.y, ship.x - e.x), sp = 130 + G.wave * 2, dm = 9 + G.wave * 0.6;
    if (e.phase === 0) { for (let i = -2; i <= 2; i++) eshot(e.x, e.y + 30, a0 + i * 0.16, sp * 1.2, dm); if (e.no > 1) for (let i = -1; i <= 1; i += 2) eshot(e.x + i * 30, e.y + 30, a0 + i * 0.3, sp * 0.55, dm * 2, true); }
    else if (e.phase === 1) { const n = 14; for (let i = 0; i < n; i++) eshot(e.x, e.y, i / n * TAU + e.t, sp * 0.8, dm); }
    else for (let i = -1; i <= 1; i += 2) { const m = mkEnemy('jaeger', e.x + i * 44, e.y + 20); G.en.push(m); }
  }
}
