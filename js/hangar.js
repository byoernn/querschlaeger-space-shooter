'use strict';
// Querschläger: Hangar mit Tabs, Käufen und Optionen; Spielstand-Datei.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Hangar =================
let tab = 'missionen';
const gem = '<span class="gem"></span>';
function upRow(u) {
  const l = save.up[u.id] | 0, max = l >= u.max, c = upCost(u, l);
  return `<div class="row"><div class="ri"><div class="rh"><b>${u.name}</b><span class="lv">${msg('stufe_2')} ${l}${u.max < 99 ? ' / ' + u.max : ''}</span></div>
  <p>${u.info}</p><div class="prog"><i style="width:${u.max < 99 ? l / u.max * 100 : l % 10 * 10}%"></i></div>
  <p class="val">${u.fmt(u.val(l))}${max ? '' : ' → <em>' + u.fmt(u.val(l + 1)) + '</em>'}</p></div>
  <button class="buy" data-up="${u.id}" ${max || save.credits < c ? 'disabled' : ''}>${max ? 'Max' : gem + fmtN(c)}</button></div>`;
}
function gunRow(gn) {
  const own = save.guns.includes(gn.id), eq = save.gun === gn.id, open = (save.best | 0) >= gn.req;
  let btn;
  if (eq) btn = '<span class="eq">' + msg('ausgeruestet') + '</span>';
  else if (own) btn = `<button class="buy alt" data-gun="${gn.id}">${msg('ausruesten')}</button>`;
  else if (open) btn = `<button class="buy" data-gun="${gn.id}" ${save.credits < gn.cost ? 'disabled' : ''}>${gem + fmtN(gn.cost)}</button>`;
  else btn = `<button class="buy" disabled>${msg('ab_welle')} ${gn.req}</button>`;
  return `<div class="row${!own && !open ? ' lockrow' : ''}"><div class="ri"><div class="rh"><b>${gn.name}</b></div><p>${gn.info}</p>
  <p class="val"><em>${gn.pro}</em>${gn.con ? ' · <span class="con">' + gn.con + '</span>' : ''}</p></div><div class="btns">${btn}</div></div>`;
}
function gunList() {
  const main = GUNS.filter(gn => !gn.support), shown = main.filter(gn => save.guns.includes(gn.id) || (save.best | 0) >= gn.req);
  const next = main.find(gn => !shown.includes(gn));
  return '<h2>' + msg('geschuetz') + '</h2>' + shown.concat(next ? [next] : []).map(gunRow).join('') + '<h2>' + msg('verbesserungen') + '</h2>';
}
function intelTab() {
  const keys = Object.keys(INTEL), known = keys.filter(k => k in save.intel), next = keys.find(k => !(k in save.intel) && INTEL[k].s > 1);
  let h = '<p class="tip" style="margin-top:6px">' + msg('jede_begegnung_fuellt_die_datei_abschues') + '</p>';
  for (const k of known) {
    const it = INTEL[k], v = save.intel[k] | 0, lv = intelLv(k), fresh = lv > (save.intelSeen[k] | 0);
    const W1 = msg('schwachstelle'), T1 = msg('taktik'), K1 = msg('abschuesse');
    const nxt = lv === 1 ? W1 + ': ' + v + '/3' + K1 : lv === 2 ? T1 + ': ' + v + '/10' + K1 : '';
    h += `<div class="row intel"><canvas data-en="${k}" width="120" height="120"></canvas><div class="ri"><div class="rh"><b>${it.n}${fresh ? ' <span class="eq">' + msg('neu_2') + '</span>' : ''}</b><span class="lv">${fmtN(v)}${K1}</span></div>
    <p>${it.d}</p>${lv >= 2 ? '<p class="val"><em>' + W1 + ':</em> ' + it.w + '</p>' : ''}${lv >= 3 ? '<p class="val"><em>' + T1 + ':</em> ' + it.t + '</p>' : ''}
    ${nxt ? '<div class="prog"><i style="width:' + (lv === 1 ? v / 3 : v / 10) * 100 + '%"></i></div><p class="val">' + nxt + '</p>' : ''}</div></div>`;
  }
  if (next) h += `<div class="row lockrow"><div class="ri"><div class="rh"><b>${msg('unbekannt')}</b></div><p>${msg('gesichtet_in_sektor')} ${INTEL[next].s}: ${SECTORS[INTEL[next].s - 1].n}.</p></div></div>`;
  return h;
}
function cmdTab() {
  const hm = hazMult();
  let h = `<h2>${msg('erschwernisse')} <small class="hsub">${msg('credits_und_ep')} ×${fmtD(hm, 2)}</small></h2><p class="tip">${msg('freiwillig_schwerer_fliegen_fuer_mehr_be')}</p>`;
  h += HAZ.map(x => `<div class="opt"><div><b>${x.name} <span class="hz">+${pct(Math.round(x.k * 100))}</span></b><p>${x.d}</p></div><button class="tog" data-haz="${x.id}" aria-pressed="${hazOn(x.id)}">${hazOn(x.id) ? ON : OFF}</button></div>`).join('');
  const sg = starGain();
  h += `<h2>${msg('sternensprung')} <small class="hsub">${save.prest ? save.prest + msg('gesprungen') : ''}</small></h2>`;
  h += `<p class="tip">${msg('ab_rekord_welle_40_setze_credits_upgrade')}</p>`;
  h += `<div class="row"><div class="ri"><div class="rh"><b>${msg('sternenstaub')}</b><span class="lv">${save.stars} ${msg('verfuegbar')}</span></div><p>${save.best >= 40 ? msg('sprung_bringt', { n: sg }) : msg('wellen_bis_sprung', { n: 40 - save.best })}</p></div>
  <div class="btns"><button class="buy" data-jump="1" ${save.best >= 40 ? '' : 'disabled'}>${msg('springen')}</button></div></div>`;
  if (save.starsTot > 0 || save.stars > 0) h += PERKS.map(pk => {
    const l = perk(pk.id), mx = l >= pk.max, c = pk.cost(l);
    return `<div class="row"><div class="ri"><div class="rh"><b>${pk.name}</b><span class="lv">${msg('stufe_2')} ${l} / ${pk.max}</span></div><p>${pk.d}</p><div class="prog"><i style="width:${l / pk.max * 100}%"></i></div></div>
    <div class="btns"><button class="buy star" data-perk="${pk.id}" ${mx || save.stars < c ? 'disabled' : ''}>${mx ? 'Max' : '★ ' + c}</button></div></div>`;
  }).join('');
  return h;
}
let jumpArm = false, jumpT = 0;
const eqNew = () => save.pilots.length > (save.seen.eqPilots | 1) || save.parts.length > (save.seen.eqParts | 0);
function eqRow(name, info, pro, con, btn, extra) {
  return `<div class="row"><div class="ri"><div class="rh"><b>${name}</b></div><p>${info}</p><p class="val"><em>${pro}</em>${con ? ' · <span class="con">' + con + '</span>' : ''}</p>${extra || ''}</div><div class="btns">${btn}</div></div>`;
}
function eqTab() {
  let h = '<p class="tip" style="margin-top:6px">' + msg('kombiniere_pilot_panzerung_schiffsteile') + '</p>';
  const IN = ' <span class="eq">' + msg('eingebaut') + '</span>', B_IN = msg('einbauen'), B_OUT = msg('ablegen');
  if (save.pilots.length > 1) {
    h += '<h2>' + msg('pilot') + '</h2>' + PILOTS.filter(x => save.pilots.includes(x.id)).map(x => eqRow(x.name, x.info, x.pro, x.con,
      save.pilot === x.id ? '<span class="eq">' + msg('im_cockpit') + '</span>' : `<button class="buy alt" data-pil="${x.id}">${msg('waehlen')}</button>`)).join('');
    const nx = PILOTS.find(x => !save.pilots.includes(x.id));
    if (nx) h += `<div class="row lockrow"><div class="ri"><div class="rh"><b>${msg('unbekannter_pilot')}</b></div><p>${msg('meldet_sich_sobald_du_einem_neuen_gegner')}</p></div></div>`;
  }
  h += '<h2>' + msg('defensivplatz') + '</h2>' + DEF.map(d => {
    const own = save.defs.includes(d.id), eq = save.def === d.id;
    const btn = eq ? `<button class="buy alt" data-def="">${B_OUT}</button>` : own ? `<button class="buy alt" data-def="${d.id}">${B_IN}</button>` : `<button class="buy" data-def="${d.id}" ${save.credits < d.cost ? 'disabled' : ''}>${gem + fmtN(d.cost)}</button>`;
    return eqRow(d.name + (eq ? IN : ''), d.info, d.pro, d.con, btn);
  }).join('');
  const ps = partSlots();
  h += `<h2>${msg('schiffsteile')} <small class="hsub">${save.partsOn.slice(0, ps).length}/${ps} ${msg('plaetze')}</small></h2>`;
  if (!ps) h += '<p class="tip">' + msg('der_erste_teileplatz_wird_mit_rang_4_fre') + '</p>';
  h += save.parts.map(id => {
    const pt = partOf(id), on = save.partsOn.slice(0, ps).includes(id);
    const btn = on ? `<button class="buy alt" data-part="${id}">${msg('ausbauen')}</button>` : `<button class="buy alt" data-part="${id}" ${ps ? '' : 'disabled'}>${B_IN}</button>`;
    return eqRow(pt.name + (on ? IN : ''), msg('festes_modul_in_jedem_flug'), MODS[pt.mod].n + ': ' + MODS[pt.mod].d, pt.con, btn);
  }).join('');
  h += `<p class="tip">${save.parts.length}/${PARTS.length} ${msg('bauplaene_gefunden_bosse_lassen_sie_fall')}</p>`;
  if (save.best >= 30 || g2Open()) {
    h += '<h2>' + msg('zweites_geschuetz') + '</h2>';
    if (!g2Open()) h += '<p class="tip">' + msg('der_zweite_geschuetzplatz_wird_ab_rekord') + '</p>';
    else {
      h += '<p class="tip">' + msg('feuert_mit_halber_rate_und_70_schaden_mi') + '</p>';
      h += GUNS.filter(gn => gn.id !== save.gun && (save.guns.includes(gn.id) || gn.support)).map(gn => {
        const own = save.guns.includes(gn.id), eq = save.gun2 === gn.id;
        const btn = eq ? `<button class="buy alt" data-g2="">${B_OUT}</button>` : own ? `<button class="buy alt" data-g2="${gn.id}">${B_IN}</button>` : `<button class="buy" data-g2="${gn.id}" ${save.credits < gn.cost ? 'disabled' : ''}>${gem + fmtN(gn.cost)}</button>`;
        return eqRow(gn.name + (eq ? IN : ''), gn.info, gn.pro, gn.con, btn);
      }).join('');
    }
  }
  return h;
}
const gunNew = () => GUNS.some(gn => !gn.support && !save.guns.includes(gn.id) && (save.best | 0) >= gn.req && !save.seen['gun_' + gn.id]);
function spRow(s) {
  const l = save.sp[s.id] | 0, eq = save.equip === s.id, c = spCost(s, l), max = l >= SP_MAX;
  const cur = s.desc(Math.max(1, l));
  let btns = '';
  if (!l) btns = `<button class="buy" data-sp="${s.id}" ${save.credits < c ? 'disabled' : ''}>${gem + fmtN(c)}</button>`;
  else {
    if (!eq) btns += `<button class="buy alt" data-eq="${s.id}">${msg('ausruesten')}</button>`;
    btns += `<button class="buy" data-sp="${s.id}" ${max || save.credits < c ? 'disabled' : ''}>${max ? 'Max' : gem + fmtN(c)}</button>`;
  }
  return `<div class="row"><svg class="spi" viewBox="0 0 24 24">${ICO[s.id]}</svg><div class="ri"><div class="rh"><b>${s.name}</b>${eq ? '<span class="eq">' + msg('ausgeruestet') + '</span>' : `<span class="lv">${l ? msg('stufe') + l + ' / ' + SP_MAX : msg('gesperrt')}</span>`}</div>
  <p>${s.info}</p>${l ? `<div class="prog"><i style="width:${l / SP_MAX * 100}%"></i></div>` : ''}
  <p class="val">${l ? cur : msg('freischalten') + cur}${l && !max ? ' → <em>' + s.desc(l + 1) + '</em>' : ''}</p></div><div class="btns">${btns}</div></div>`;
}
function renderHangar() {
  $('hgCred').textContent = fmtN(save.credits);
  $('start').textContent = msg('start_endlos_modus') + (hazMult() > 1 ? msg('gefahr_2') + fmtD(hazMult(), 2) : '');
  $('hgBest').textContent = save.best;
  $('hgSpec').textContent = SPECIALS.find(s => s.id === save.equip).name + ' · ' + gunOf(save.gun).name;
  const bs = secOf(save.best);
  $('smap').innerHTML = SECTORS.map((sd, i) => {
    const from = i * 10 + 1, to = from + 9, got = save.best >= from, cur = save.best > 0 && i === bs % SECTORS.length && bs < SECTORS.length;
    const pr = got ? Math.min(1, (save.best - from + 1) / 10) : 0, [c1, c2] = [sd.neb[0][0], sd.neb[1][0]];
    return `<div class="sec${got ? '' : ' lock'}${cur ? ' cur' : ''}"><div class="orb" style="background:radial-gradient(circle at 35% 35%,${c1},${c2} 60%,${sd.bg})"></div>
    <b>${got || i === 0 ? sd.n : msg('unbekannt')}</b><span>${msg('welle_2')} ${from}–${to}</span><div class="sbar"><i style="width:${pr * 100}%"></i></div>${cur ? '<em>' + msg('dein_rekord') + '</em>' : ''}</div>`;
  }).join('');
  const TAB_REQ = { spezial: 1, aussehen: 2, datei: 2 };
  const tabOk = t => (save.runs | 0) >= (TAB_REQ[t] || 0) && (t !== 'ausruestung' || (save.best | 0) >= 10 || save.prest > 0) && (t !== 'kommando' || (save.best | 0) >= 30 || save.prest > 0) && (t !== 'tafel' || !!save.kreide.gesehen);
  if (!tabOk(tab)) tab = 'missionen';
  if ((tab === 'ausruestung' || tab === 'kommando' || tab === 'tafel') && !save.seen['tab_' + tab]) { save.seen['tab_' + tab] = 1; persist(); }
  if (TAB_REQ[tab] && !save.seen['tab_' + tab]) { save.seen['tab_' + tab] = 1; persist(); }
  for (const b of $('tabs').children) {
    const t = b.dataset.t, req = TAB_REQ[t] || 0;
    b.hidden = !tabOk(t);
    b.setAttribute('aria-selected', t === tab);
    if (req || t === 'ausruestung' || t === 'kommando' || t === 'tafel') b.classList.toggle('dot', !save.seen['tab_' + t] || (t === 'ausruestung' && eqNew() && tab !== t));
  }
  const L = $('list');
  const claimable = save.mis.some(m => m.done) || ACH.some(a => !save.ach[a.id] && achVal(a) >= a.n);
  $('tabs').querySelector('[data-t=missionen]').classList.toggle('dot', claimable);
  const intelNew = Object.keys(INTEL).some(k => intelLv(k) > (save.intelSeen[k] | 0));
  $('tabs').querySelector('[data-t=waffen]').classList.toggle('dot', gunNew() && tab !== 'waffen');
  $('tabs').querySelector('[data-t=datei]').classList.toggle('dot', intelNew && tab !== 'datei');
  if (tab === 'missionen') L.innerHTML = misTab();
  else if (tab === 'tafel') { L.innerHTML = tafelTab(); L.querySelectorAll('[data-bild]').forEach(cn => { const i = +cn.dataset.bild; KB.vorschau(cn, i, !!save.kreide.w[KR.RAEUME[i].id], krOffen(i)); }); }
  else if (tab === 'datei') {
    L.innerHTML = intelTab();
    L.querySelectorAll('canvas[data-en]').forEach(cn => {
      const k = cn.dataset.en, d = ET[k] || ET.drohne, old = ctx, c2 = cn.getContext('2d');
      c2.setTransform(2, 0, 0, 2, 0, 0); ctx = c2;
      try { drawEnemy({ type: k === 'elite' ? 'drohne' : k, x: 30, y: 30, r: Math.min(20, d.r), hp: 1, mhp: 1, col: d.col, t: 1, ph: 0, arc: k === 'waechter' ? 0.75 : 0, elite: k === 'elite' ? 'schnell' : null, plates: !!d.plates, zig: false, amp: 0 }); } catch (e) {}
      ctx = old;
    });
    for (const k in INTEL) save.intelSeen[k] = intelLv(k);
    persist();
  }
  else if (tab === 'kommando') L.innerHTML = cmdTab();
  else if (tab === 'ausruestung') { L.innerHTML = eqTab(); save.seen.eqPilots = save.pilots.length; save.seen.eqParts = save.parts.length; persist(); }
  else if (tab === 'schiff') L.innerHTML = UPS.filter(u => u.tab === tab).map(upRow).join('');
  else if (tab === 'waffen') {
    L.innerHTML = (save.best >= 5 ? gunList() : '') + UPS.filter(u => u.tab === tab).map(upRow).join('');
    let ch = false; for (const gn of GUNS) if (!gn.support && (save.best | 0) >= gn.req && !save.seen['gun_' + gn.id]) { save.seen['gun_' + gn.id] = 1; ch = true; }
    if (ch) persist();
  }
  else if (tab === 'spezial') L.innerHTML = '<p class="tip" style="margin-top:6px">' + msg('eine_spezialwaffe_ist_ausgeruestet_sie_l') + '</p>' + UPS.filter(u => u.tab === 'spezial').map(upRow).join('') + SPECIALS.map(spRow).join('');
  else if (tab === 'aussehen') {
    const ACT = msg('aktiv'), OWN = msg('besitz'), FROMR = msg('ab_rang');
    L.innerHTML = (save.kreide.fertig ? `<div class="opt"><div><b>${msg('kr_begleiter')}</b><p>${msg('kr_begleiter_d')}</p></div><button class="tog" data-opt="stummel" aria-pressed="${save.opt.stummel}">${save.opt.stummel ? ON : OFF}</button></div>` : '') + '<h2>' + msg('rumpfform') + '</h2><div class="grid">' + SHAPES.map(s => {
      const own = save.owned.shape.includes(s.id);
      return `<button class="tile" data-shape="${s.id}" aria-pressed="${save.shape === s.id}"><canvas width="180" height="150"></canvas>${s.name}<small class="${own ? 'own' : ''}">${own ? (save.shape === s.id ? ACT : OWN) : s.kreide ? msg('kr_aus_mission') : s.rank ? FROMR + s.rank : gem + fmtN(s.cost)}</small></button>`;
    }).join('') + '</div><h2>' + msg('lackierung') + '</h2><div class="grid">' + COLORS.map(k => {
      const own = save.owned.color.includes(k.id);
      return `<button class="tile" data-color="${k.id}" aria-pressed="${save.color === k.id}"><div class="sw" style="background:linear-gradient(135deg,${k.a},${k.b})"></div>${k.name}<small class="${own ? 'own' : ''}">${own ? (save.color === k.id ? ACT : OWN) : k.rank ? FROMR + k.rank : gem + fmtN(k.cost)}</small></button>`;
    }).join('') + '</div>';
    L.querySelectorAll('[data-shape] canvas').forEach(cn => {
      const c = cn.getContext('2d'), id = cn.parentElement.dataset.shape;
      drawShip(c, 90, 80, 2.1, id, save.color, -PI / 2, 0.3);
    });
  } else {
    const o = save.opt;
    const tg = (k, on, lbl) => `<button class="tog" data-opt="${k}" aria-pressed="${on}">${lbl === undefined ? (on ? ON : OFF) : lbl}</button>`;
    const row = (b, p, ctl) => `<div class="opt"><div><b>${b}</b><p>${p}</p></div>${ctl || ''}</div>`;
    L.innerHTML =
    row('Sprache · Language', msg('deutsch_tippen_fuer_englisch'), tg('lang', true, EN ? 'English' : 'Deutsch')) +
    row(msg('ton'), msg('musik_und_effekte_insgesamt'), tg('sound', o.sound)) +
    row(msg('musik'), msg('eigenes_thema_je_sektor'), `<input type="range" id="volMus" data-vol="mus" min="0" max="100" value="${Math.round(o.mus * 100)}" aria-label="${msg('musik_lautstaerke')}">`) +
    row(msg('effekte'), msg('schuesse_treffer_muenzen'), `<input type="range" id="volSfx" data-vol="sfx" min="0" max="100" value="${Math.round(o.sfx * 100)}" aria-label="${msg('effekt_lautstaerke')}">`) +
    row(msg('bildschirmwackeln'), msg('bei_explosionen_und_treffern'), tg('shake', o.shake)) +
    row(msg('einfuehrung'), msg('beim_naechsten_flug_noch_einmal_zeigen'), tg('tut', false, save.tut ? msg('wiederholen') : msg('geplant'))) +
    row(msg('spezial_knopf'), msg('auf_die_seite_deines_daumens'), tg('side', true, o.side === 'left' ? msg('links') : msg('rechts'))) +
    row(msg('zielmodus'), o.aim === 'sling' ? msg('steinschleuder_daumen_unter_das_schiff_e') : msg('direkt_finger_aufs_feld_das_schiff_feuer'), tg('aim', true, o.aim === 'sling' ? msg('schleuder') : msg('direkt'))) +
    row('Vibration', msg('haptisches_feedback_bei_treffern_rekord'), tg('vib', o.vib)) +
    (TGD ? row(msg('diagnose'), DIAG_PRIV(), tg('diag', diagOn())) +
    (diagOn() ? row(msg('protokoll'), msg('lauf') + TGD.run + ' · ' + TGD.count + msg('eintraege') + (DIAG_SEND ? (TGD.remote === 'on' ? msg('wird_gesendet') : msg('versand_aus')) : ''),
      `<div class="btns"><button class="tog" data-diag="file">${msg('datei_speichern')}</button><button class="tog" data-diag="share">${msg('teilen')}</button><button class="tog" data-diag="copy">${msg('kopieren')}</button><button class="tog danger" data-diag="stop">${msg('beenden')}</button></div>`) : '') : '') +
    row(msg('dauerfeuer'), msg('feuert_nach_dem_loslassen_weiter_in_die'), tg('auto', o.auto)) +
    row(msg('statistik'), save.runs + msg('fluege_rekord_welle') + save.best + ' · ' + msg('version') + GAME_VERSION) +
    row(msg('spielstand_datei'), msg('spielstand_datei_info'), `<div class="btns"><button class="tog" data-opt="backup">${msg('sichern')}</button><button class="tog" data-opt="restore">${msg('laden')}</button></div>`) +
    row(msg('fortschritt_loeschen'), msg('setzt_credits_upgrades_und_aussehen_zuru'), `<button class="tog danger" data-opt="reset">${msg('loeschen')}</button>`);
  }
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; renderHangar(); });
let resetArm = false, resetT = 0;
const DIAG_PRIV = () => DIAG_SEND
  ? msg('freiwillig_standardmaessig_aus_wenn_du_s')
  : msg('freiwillig_standardmaessig_aus_wenn_d_2');
function diagJson() { return JSON.stringify(TGD.exportRequest(), null, 1); }
function diagAction(k, b) {
  if (!diagOn()) { renderHangar(); return; }
  if (k === 'stop') { TGD.stop(); renderHangar(); return; }
  const done = m => { b.textContent = m; setTimeout(() => renderHangar(), 1800); };
  const name = 'truegames-diag-' + GAME_ID + '-' + TGD.run + '.json';
  if (k === 'file') { const r = TGD.exportFile(); done(r === 'app' ? msg('an_app_uebergeben') : r ? msg('gespeichert') : msg('nicht_moeglich')); return; }
  const txt = diagJson();
  if (k === 'share') {
    try {
      const f = new File([txt], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: msg('querschlaeger_diagnose') }).then(() => done(msg('geteilt')), () => {}); return; }
    } catch (e) {}
    const r = TGD.exportFile(); done(r === 'app' ? msg('an_app_uebergeben') : msg('gespeichert')); return;
  }
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); done(ok ? msg('kopiert') : msg('nicht_moeglich')); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(msg('kopiert')), fallback); else fallback();
}
// Spielstand als Datei sichern und laden (saveFile/openFile aus dem Kern; in der App mit dem Android-Dialog).
// Format: { game, v: 1, savedAt, save }. Laden ersetzt den Spielstand nach Rückfrage und lädt die Seite neu.
const SAVE_FILE_V = 1;
let noteT = 0; // nur ein Zeitgeber, sonst löscht eine alte Meldung die neue
function saveFileNote(b, m) { b = document.querySelector(`[data-opt=${b.dataset.opt}]`) || b; b.textContent = m; /* die Liste kann inzwischen neu gezeichnet sein */ clearTimeout(noteT); noteT = setTimeout(() => { if (tab === 'optionen' && state !== 'play') renderHangar(); }, 1800); }
function backupSave(b) {
  persist();
  const day = new Date().toISOString().slice(0, 10);
  const data = JSON.stringify({ game: GAME_ID, v: SAVE_FILE_V, savedAt: new Date().toISOString(), save }, null, 1);
  if (!window.TGDiag) { saveFileNote(b, msg('nicht_moeglich')); return; }
  window.TGDiag.saveFile({ name: 'querschlaeger-spielstand-' + day + '.json', mime: 'application/json', data })
    .then(r => saveFileNote(b, r === 'saved' || r === 'download' || r === 'sent' ? msg('gespeichert') : r === 'cancelled' ? msg('abgebrochen') : msg('nicht_moeglich')));
}
// Prüft eine Sicherungsdatei; liefert den Spielstand oder null.
function parseBackup(text) {
  let d; try { d = JSON.parse(text); } catch (e) { return null; }
  if (!d || d.game !== GAME_ID || d.v !== SAVE_FILE_V) return null;
  const sv = d.save;
  if (!sv || typeof sv !== 'object' || Array.isArray(sv) || !(sv.credits >= 0) || !(sv.best >= 0) || typeof sv.credits !== 'number' || typeof sv.best !== 'number') return null;
  return cleanSave(sv);
}
function restoreSave(b) {
  if (!window.TGDiag) { saveFileNote(b, msg('nicht_moeglich')); return; }
  window.TGDiag.openFile({ accept: 'application/json,.json' }).then(f => {
    if (!f) return;
    const sv = parseBackup(f.data);
    if (!sv) { saveFileNote(b, msg('datei_ungueltig')); return; }
    if (!confirm(msg('spielstand_ersetzen', { n: sv.best | 0 }))) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(sv)); } catch (e) { saveFileNote(b, msg('nicht_moeglich')); return; }
    abgeloest = true; // bis zum Neuladen nichts mehr schreiben
    location.reload();
  });
}
// Band, solange die Diagnose läuft (Hangar und Menüs; im Flug das kleine Zeichen DIAG)
let bandSt = '';
function diagBand() {
  const el = $('diagBand'); if (!el) return;
  el.hidden = !diagOn() || state === 'play';
  document.body.classList.toggle('diagon', !el.hidden);
  if (diagOn()) $('diagRun').textContent = TGD.run;
}
if (TGD) {
  TGD.on(() => { diagBand(); if (typeof tab !== 'undefined' && tab === 'optionen' && state !== 'play') renderHangar(); });
  $('diagBand').addEventListener('click', e => { const b = e.target.closest('button'); if (b) diagAction(b.dataset.diag, b); });
}
$('list').addEventListener('input', e => {
  const v = e.target.dataset && e.target.dataset.vol; if (!v) return;
  save.opt[v] = e.target.value / 100; initAudio(); applyVol(); persist();
  if (v === 'sfx') coin();
});
$('list').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  initAudio();
  const d = b.dataset, crB = save.credits, starB = save.stars;
  if (d.diag) { diagAction(d.diag, b); return; }
  if (d.claim !== undefined || d.ach) { claim(b); return; }
  if (d.up) {
    const u = UPS.find(x => x.id === d.up), l = save.up[u.id] | 0, c = upCost(u, l);
    if (l < u.max && save.credits >= c) { save.credits -= c; save.up[u.id] = l + 1; sfx('buy'); }
  } else if (d.sp) {
    const s = SPECIALS.find(x => x.id === d.sp), l = save.sp[s.id] | 0, c = spCost(s, l);
    if (l < SP_MAX && save.credits >= c) { save.credits -= c; save.sp[s.id] = l + 1; if (!l) save.equip = s.id; sfx('buy'); }
  } else if (d.eq) { save.equip = d.eq; sfx('buy'); }
  else if (d.haz) { save.haz[d.haz] = !save.haz[d.haz]; sfx('buy'); }
  else if (d.perk) {
    const pk = PERKS.find(x => x.id === d.perk), l = perk(pk.id), c = pk.cost(l);
    if (l < pk.max && save.stars >= c) { save.stars -= c; save.perk[pk.id] = l + 1; sfx('buy'); buzz('record'); }
  } else if (d.jump) {
    if (save.best < 40) return;
    if (!jumpArm) { jumpArm = true; jumpT = performance.now(); b.textContent = msg('wirklich'); setTimeout(() => { jumpArm = false; if (tab === 'kommando') renderHangar(); }, 3000); return; }
    if (performance.now() - jumpT < 1000) return; // ein doppelter Tipp springt nicht
    jumpArm = false;
    const sg = starGain();
    save.stars += sg; save.starsTot += sg; save.prest++;
    save.credits = 0; save.up = {}; save.best = 0; save.maxSec = 0;
    const r = b.getBoundingClientRect(); confetti(r.x + r.width / 2, r.y, 160); sfx('special'); buzz('record');
    toast(msg('sternensprung_2'), '+' + sg + msg('sternenstaub_2'), '#ffd23f', [msg('sternensprung_2')]);
  }
  else if (d.pil !== undefined) { if (save.pilots.includes(d.pil)) { save.pilot = d.pil; sfx('buy'); } }
  else if (d.def !== undefined) {
    const it = defOf(d.def);
    if (!it) save.def = '';
    else if (save.defs.includes(it.id)) save.def = it.id;
    else if (save.credits >= it.cost) { save.credits -= it.cost; save.defs.push(it.id); save.def = it.id; buzz('record'); }
    sfx('buy');
  } else if (d.part) {
    const ps = partSlots(), on = save.partsOn.slice(0, ps);
    if (on.includes(d.part)) save.partsOn = on.filter(x => x !== d.part);
    else if (ps) { on.push(d.part); save.partsOn = on.slice(-ps); }
    sfx('buy');
  } else if (d.g2 !== undefined) {
    const gn = d.g2 ? gunOf(d.g2) : null;
    if (!gn) save.gun2 = '';
    else if (save.guns.includes(gn.id)) save.gun2 = gn.id;
    else if (g2Open() && save.credits >= gn.cost) { save.credits -= gn.cost; save.guns.push(gn.id); save.gun2 = gn.id; buzz('record'); }
    sfx('buy');
  }
  else if (d.gun) {
    const gn = gunOf(d.gun);
    if (save.guns.includes(gn.id)) { save.gun = gn.id; if (save.gun2 === gn.id) save.gun2 = ''; sfx('buy'); }
    else if (save.best >= gn.req && save.credits >= gn.cost) { save.credits -= gn.cost; save.guns.push(gn.id); save.gun = gn.id; sfx('buy'); buzz('record'); const r = b.getBoundingClientRect(); confetti(r.x + r.width / 2, r.y, 40); }
  }
  else if (d.shape) {
    const s = SHAPES.find(x => x.id === d.shape);
    if (save.owned.shape.includes(s.id)) save.shape = s.id;
    else if (!s.rank && !s.kreide && save.credits >= s.cost) { save.credits -= s.cost; save.owned.shape.push(s.id); save.shape = s.id; sfx('buy'); }
  } else if (d.color) {
    const k = COLORS.find(x => x.id === d.color);
    if (save.owned.color.includes(k.id)) save.color = k.id;
    else if (!k.rank && save.credits >= k.cost) { save.credits -= k.cost; save.owned.color.push(k.id); save.color = k.id; sfx('buy'); }
  } else if (d.opt) {
    if (d.opt === 'sound') { save.opt.sound = !save.opt.sound; applyVol(); }
    else if (d.opt === 'stummel') save.opt.stummel = !save.opt.stummel;
    else if (d.opt === 'shake') save.opt.shake = !save.opt.shake;
    else if (d.opt === 'tut') save.tut = 0;
    else if (d.opt === 'side') save.opt.side = save.opt.side === 'left' ? 'right' : 'left';
    else if (d.opt === 'auto') save.opt.auto = !save.opt.auto;
    else if (d.opt === 'aim') save.opt.aim = save.opt.aim === 'sling' ? 'direct' : 'sling';
    else if (d.opt === 'diag') { if (diagOn()) TGD.stop(); else { TGD.start(); dlog('game.start', { v: DIAG_VER, lang: EN ? 'en' : 'de' }); } diagBand(); }
    else if (d.opt === 'vib') { save.opt.vib = !save.opt.vib; if (save.opt.vib) buzz('special'); }
    else if (d.opt === 'lang') { save.opt.lang = EN ? 'de' : 'en'; persist(); location.reload(); return; }
    else if (d.opt === 'backup' || d.opt === 'restore') { (d.opt === 'backup' ? backupSave : restoreSave)(b); return; }
    else if (d.opt === 'reset') {
      if (!resetArm) { resetArm = true; resetT = performance.now(); b.textContent = msg('wirklich'); setTimeout(() => { resetArm = false; if (tab === 'optionen') renderHangar(); }, 3000); return; }
      if (performance.now() - resetT < 1000) return; // ein doppelter Tipp löscht nichts
      resetArm = false; save = defSave(); ensureMissions();
    }
  }
  if (diagOn() && (save.credits !== crB || save.stars !== starB)) { const k = Object.keys(d)[0]; dlog('game.buy', [k + ':' + d[k], crB - save.credits, save.stars !== starB ? starB - save.stars : 0]); }
  persist(); renderHangar();
});

// Vorschau im Hangar
const prev = $('prev'), pctx = prev.getContext('2d');
function drawPreview(t) {
  const r = prev.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 3);
  if (!r.width) return;
  const w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (prev.width !== w || prev.height !== h) { prev.width = w; prev.height = h; }
  pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.55, sc = Math.min(w, h) / 76;
  const co = colorOf();
  const gr = pctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.5);
  gr.addColorStop(0, co.a + '40'); gr.addColorStop(1, co.a + '00');
  pctx.fillStyle = gr; pctx.fillRect(0, 0, w, h);
  pctx.strokeStyle = co.a + '30'; pctx.lineWidth = d;
  for (let i = 1; i <= 3; i++) { pctx.beginPath(); pctx.ellipse(cx, cy + 28 * sc, i * 14 * sc, i * 3.5 * sc, 0, 0, TAU); pctx.stroke(); }
  drawShip(pctx, cx, cy + Math.sin(t * 1.5) * 2 * sc, sc, save.shape, save.color, -PI / 2 + Math.sin(t * 0.9) * 0.9, t, shipTier());
  begleiter(pctx, t, cx + 34 * sc, cy + 14 * sc, sc * 0.8);
}
