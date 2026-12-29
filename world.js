/* LAST SIGNAL — world.js
   La ville en temps réel : déplacements, lumière, Parasites, fouille, combat.
   step(dt) fait avancer le monde, draw() le dessine. Les deux sont séparés exprès (serveur possible plus tard). */
(function () {
  const T = LS.T, G = LS.game, D = LS.data, C = LS.clamp, W = (LS.world = { on: false, paused: false });
  let M, base, cv, c, dark, dc, P, foes, shots, fx, floats, lures, flares, pois, flow, flowT, cam, shake, respawn, time, hold, cap, rain, seen, mini, hurtT, beatT, tickAcc, noise, spotted;

  // ---------- entrée dans une zone ----------
  W.enter = (zone, resume) => {
    const S = LS.S; M = LS.genMap(zone, S.seed); base = LS.paintMap(M);
    P = { x: (M.spawn.x + 0.5) * T, y: (M.spawn.y + 0.5) * T, a: -Math.PI / 2, st: 100, cd: 0, inv: 0, lamp: true, sprint: false, swing: 0, step: 0, vx: 0, vy: 0 };
    if (resume && S.pos && S.pos.z === zone && M.reach[Math.floor(S.pos.y / T) * M.W + Math.floor(S.pos.x / T)]) { P.x = S.pos.x; P.y = S.pos.y; }
    foes = []; shots = []; fx = []; floats = []; lures = []; flares = []; flowT = 0; cam = { x: P.x, y: P.y }; shake = 0; respawn = 14; time = 0; hold = null; cap = null; hurtT = 0; beatT = 0; tickAcc = 0; noise = null; spotted = false;
    seen = new Uint8Array(M.W * M.H); mini = document.createElement('canvas'); mini.width = M.W * 3; mini.height = M.H * 3;
    rain = Array.from({ length: LS.reduced() ? 0 : 90 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() }));
    // contenu déjà fouillé : une partie se remplit de nouveau chaque jour
    const lo = S.looted[zone] || {}, day = G.day();
    for (const o of M.conts) { const d = lo[o.i]; o.done = d !== undefined && !(d < day && !o.safe && LS.rng(LS.hash([S.seed, zone, o.i, day, 'r'].join()))() < 0.4); }
    placePois(zone);
    const n = Math.round((3 + D.zones[zone].danger * 2.1) * G.diff().foes * (S.mod === 'essaim' ? 2 : 1) * (1 + G.night() * 0.5)); for (let i = 0; i < n; i++) spawn(9);
    W.on = true; W.paused = false; resize(); LS.emit('zone', zone);
  };
  W.leave = () => { W.on = false; LS.audio.tension(0); LS.S.pos = null; LS.act('leave'); LS.emit('left'); };
  W.P = () => P; W.M = () => M; W.debug = () => ({ foes, pois, cap, conts: M.conts });

  const placePois = (zone) => {
    const S = LS.S, f = S.flags, s = [...M.spots]; pois = [{ k: 'exit', x: P0(M.spawn.x), y: P0(M.spawn.y + 0), n: 'Retour au refuge', always: true }];
    const put = (k, n, extra) => { const p = s.shift(); if (p) pois.push({ k, x: P0(p.x), y: P0(p.y), n, ...extra }); };
    if (S.mode === 'daily') { for (let i = 0; i < 2; i++) put('balise', 'Balise', { id: zone + i, need: 7 }); pois = pois.filter((p) => p.k !== 'balise' || !f['b_' + p.id]); return; }
    const frag = { hopital: 'frag1', industrie: 'frag2', observatoire: 'frag3' }[zone];
    if (zone === 'terrasses') put('recepteur', 'Récepteur radio'); if (frag) put('frag', 'Fragment du signal', { id: frag, need: 11 });
    if (zone === 'tour') { put('core', 'Noyau VESTA'); for (let i = 1; i <= 3; i++) put('relais', 'Relais ' + i, { id: 'r' + i, need: 9 }); }
    if (zone === 'arche') put('arche', 'Registre de l\'Arche');
    if (zone === 'hopital') put('npc', 'Dr Maren', { id: 'maren' }); if (zone === 'port') put('npc', 'Nora', { id: 'nora' }); if (zone === 'industrie') { put('npc', 'K-7', { id: 'k7' }); put('piece', 'Pièce moteur'); }
    if (D.letters[zone]) put('lettre', 'Lettre', { id: zone });
    pois = pois.filter((p) => !(p.k === 'recepteur' && f.recepteur) && !(p.k === 'frag' && f['f' + p.id.slice(-1)]) && !(p.k === 'relais' && f[p.id]) && !(p.k === 'piece' && f.piece) && !(p.k === 'lettre' && S.letters[p.id]));
  };
  const P0 = (v) => (v + 0.5) * T;

  // ---------- géométrie ----------
  const solid = (x, y) => { const v = M.at(Math.floor(x / T), Math.floor(y / T)); return v === 1 || v === 3; };
  const hit = (x, y, r) => solid(x - r, y - r) || solid(x + r, y - r) || solid(x - r, y + r) || solid(x + r, y + r);
  const move = (o, dx, dy, r) => { let ok = false; if (!hit(o.x + dx, o.y, r)) { o.x += dx; ok = ok || !!dx; } if (!hit(o.x, o.y + dy, r)) { o.y += dy; ok = ok || !!dy; } return ok; };
  const ray = (x, y, a, max) => { // distance jusqu'au mur
    const dx = Math.cos(a), dy = Math.sin(a); let ix = Math.floor(x / T), iy = Math.floor(y / T); const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1, tx = Math.abs(T / dx), ty = Math.abs(T / dy);
    let mx = dx < 0 ? ((x - ix * T) / T) * tx : (((ix + 1) * T - x) / T) * tx, my = dy < 0 ? ((y - iy * T) / T) * ty : (((iy + 1) * T - y) / T) * ty, d = 0;
    for (let k = 0; k < 40; k++) { if (mx < my) { ix += sx; d = mx; mx += tx; } else { iy += sy; d = my; my += ty; } if (d > max) return max; if (M.at(ix, iy) === 1) return Math.min(max, d + 20); } return max;
  };
  const los = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y); return ray(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d + 1) >= d; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), angd = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const flowMap = (tx, ty) => { const f = new Int16Array(M.W * M.H).fill(-1), q = [ty * M.W + tx]; f[q[0]] = 0; for (let i = 0; i < q.length; i++) { const n = q[i]; for (const d of [1, -1, M.W, -M.W]) { const m = n + d; if (f[m] < 0 && (M.g[m] === 0 || M.g[m] === 2)) { f[m] = f[n] + 1; q.push(m); } } } return f; };
  const lampR = () => (LS.S.gear.lampe ? 430 : 320), lampA = () => (LS.S.gear.lampe ? 0.62 : 0.5), nearR = () => 92 * (1.12 + (LS.S.skills.regard || 0) * 0.35);
  const lit = (o) => { const d = dist(P, o); if (d < 60) return true; if (P.lamp && d < lampR() && angd(Math.atan2(o.y - P.y, o.x - P.x), P.a) < lampA() && los(P, o)) return true; return false; };

  // ---------- Parasites ----------
  const KIND = { rodeur: { hp: 3, v: 76, dmg: 11, r: 13 }, hurleur: { hp: 2, v: 62, dmg: 6, r: 12 }, colosse: { hp: 11, v: 50, dmg: 24, r: 18 } };
  const spawn = (minT = 11, near) => {
    for (let k = 0; k < 40; k++) {
      const x = LS.rand.int(1, M.W - 2), y = LS.rand.int(1, M.H - 2), d = Math.hypot(x + 0.5 - P.x / T, y + 0.5 - P.y / T); if (!M.reach[y * M.W + x] || d < minT || (near && d > near) || Math.hypot(x - M.spawn.x, y - M.spawn.y) < 6) continue;
      const dg = D.zones[M.zone].danger, q = LS.rand(), kind = q < 0.05 * (dg - 1) ? 'colosse' : q < 0.05 * (dg - 1) + 0.16 ? 'hurleur' : 'rodeur';
      const f = { kind, ...KIND[kind], x: P0(x), y: P0(y), a: LS.rand() * 6.3, st: 'erre', tm: 0, stun: 0, atk: 0, seed: LS.rand() * 99, scr: 0 }; f.max = f.hp; if (LS.S.mod === 'rapide') f.v *= 1.25; foes.push(f); return f;
    }
  };
  const alert = (x, y, r) => { for (const f of foes) if (f.st !== 'chasse' && Math.hypot(f.x - x, f.y - y) < r) { f.st = 'cherche'; f.tx = x; f.ty = y; f.tm = 5; f.path = null; } };
  const makeNoise = (r) => { r *= 1 - (LS.S.skills.pas || 0) * 0.3; alert(P.x, P.y, r); fx.push({ k: 'onde', x: P.x, y: P.y, r, t: 0, d: 0.5 }); };
  const damage = (f, n, a, push = 0) => {
    f.hp -= n; f.st = 'chasse'; f.tm = 6; f.stun = Math.max(f.stun, push ? 0.35 : 0.12); if (push) move(f, Math.cos(a) * push, Math.sin(a) * push, 10); f.flash = 0.12; LS.audio.play('hit');
    for (let i = 0; i < 7; i++) fx.push({ k: 'eclat', x: f.x, y: f.y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, t: 0, d: 0.45 });
    if (f.hp <= 0 && !f.dead) { f.dead = true; LS.audio.play('die'); for (let i = 0; i < 22; i++) fx.push({ k: 'eclat', x: f.x, y: f.y, vx: (Math.random() - 0.5) * 380, vy: (Math.random() - 0.5) * 380 - 40, t: 0, d: 0.5 + Math.random() * 0.6 }); LS.act('kill', { kind: f.kind });
      const n2 = (f.kind === 'colosse' ? 3 : LS.rand() < 0.5 ? 1 : 0) * (LS.S.mod === 'essaim' ? 2 : 1); if (n2) { const g = LS.act('gain', { item: 'residu', n: n2 }); if (g) float(f.x, f.y - 14, '+' + g + ' Résidu'); } }
  };
  const float = (x, y, t, col = '#f3ead9') => floats.push({ x, y: y - floats.filter((f) => f.t < 0.5 && Math.abs(f.x - x) < 60).length * 17, t: 0, s: t, col });
  W.float = (t, col) => float(P.x, P.y - 58, t, col);

  // ---------- actions du joueur ----------
  W.attack = () => {
    if (!W.on || W.paused || P.cd > 0) return; const S = LS.S, w = D.weapons[S.weapon], dmg = w.dmg + (S.skills.force || 0) + (S.mod === 'verre' ? 2 : 0);
    if (W.touch) { const t = foes.filter((f) => dist(f, P) < (w.type === 'melee' ? 95 : 380) && los(P, f)).sort((a, b) => dist(a, P) - dist(b, P))[0]; if (t) P.a = Math.atan2(t.y - P.y, t.x - P.x); }
    if (w.cells && !LS.act('spend', { item: 'cellule', n: w.cells })) { LS.audio.play('no'); float(P.x, P.y - 58, 'Plus de cellules', '#ff8a6b'); P.cd = 0.4; if (S.arms.barre2 || S.arms.barrefer) LS.act('weapon', { id: S.arms.barre2 ? 'barre2' : 'barrefer' }); return; }
    P.cd = w.cd; hold = null;
    if (w.type === 'melee') { if (P.st < 8) { P.cd = 0.25; LS.audio.play('no'); return; } P.st -= 9; P.swing = 0.2; LS.audio.play('swing'); makeNoise(130); for (const f of foes) { const d = dist(f, P); if (d < 66 + f.r && (d < 30 || angd(Math.atan2(f.y - P.y, f.x - P.x), P.a) < 1.05) && los(P, f)) { damage(f, dmg, Math.atan2(f.y - P.y, f.x - P.x), S.weapon === 'barre2' ? 34 : 22); shake = Math.max(shake, 4); } } }
    else if (w.type === 'shot') { LS.audio.play('shot'); makeNoise(270); shake = Math.max(shake, 3); shots.push({ x: P.x + Math.cos(P.a) * 20, y: P.y + Math.sin(P.a) * 20, vx: Math.cos(P.a) * 680, vy: Math.sin(P.a) * 680, t: 0, dmg }); }
    else { LS.audio.play('arc'); makeNoise(340); shake = Math.max(shake, 7); let from = P; const left = foes.filter((f) => dist(f, P) < 330); for (let i = 0; i < 4; i++) { const n = left.filter((f) => !f.arc && dist(f, from) < (i ? 170 : 300) && los(from, f) && (i || angd(Math.atan2(f.y - P.y, f.x - P.x), P.a) < 0.9)).sort((a, b) => dist(a, from) - dist(b, from))[0]; if (!n) break; n.arc = 1; fx.push({ k: 'arc', x: from.x, y: from.y, x2: n.x, y2: n.y, t: 0, d: 0.22 }); damage(n, dmg, P.a, 10); n.stun = 0.8; from = n; } if (from === P) fx.push({ k: 'arc', x: P.x, y: P.y, x2: P.x + Math.cos(P.a) * 170, y2: P.y + Math.sin(P.a) * 170, t: 0, d: 0.2 }); for (const f of foes) f.arc = 0; }
  };
  W.throwItem = (id) => { if (!W.on || W.paused || !LS.act('spend', { item: id })) { LS.audio.play('no'); return; } const d = Math.min(210, ray(P.x, P.y, P.a, 230) - 44), x = P.x + Math.cos(P.a) * Math.max(0, d), y = P.y + Math.sin(P.a) * Math.max(0, d); if (id === 'leurre') { lures.push({ x, y, t: 8, b: 0 }); } else { flares.push({ x, y, t: 9 }); LS.audio.play('flare'); } };
  W.lamp = () => { if (!W.on) return; P.lamp = !P.lamp; LS.audio.play('ui'); };

  const target = () => { // ce qui est à portée de main
    let b = null, bd = 74; for (const o of M.conts) { if (o.done) continue; const x = o.w ? C(P.x, o.x * T + 20, (o.x + 2) * T - 20) : P0(o.x), d = Math.hypot(P.x - x, P.y - P0(o.y)); if (d < bd) { bd = d; b = { box: o, x: o.w ? (o.x + 1) * T : P0(o.x), y: P0(o.y), n: 'Fouiller : ' + D.boxes[o.k] }; } }
    for (const p of pois) { if (p.need) continue; const d = dist(p, P) - 34; if (d < bd) { bd = d; b = { poi: p, x: p.x, y: p.y, n: { npc: 'Parler : ', exit: '', core: 'Accéder : ' }[p.k] === undefined ? 'Prendre : ' + p.n : { npc: 'Parler : ', exit: '', core: 'Accéder : ' }[p.k] + p.n }; } } return b;
  };
  W.interact = (down) => {
    if (!W.on || W.paused) return; if (!down) { if (hold && !W.tapHold) hold = null; return; } const t = target(); if (!t) return;
    if (t.box) { if (t.box.safe && !LS.S.gear.pdb) { float(P.x, P.y - 58, 'Il faut un pied-de-biche', '#ff8a6b'); LS.audio.play('no'); return; } if (!hold || hold.box !== t.box) hold = { box: t.box, x: t.x, y: t.y, t: 0, need: (t.box.safe ? 2.6 : 0.95) * (1 - (LS.S.skills.fouille || 0) * 0.3) }; }
    else poi(t.poi);
  };
  const gone = (p) => { pois = pois.filter((x) => x !== p); };
  const poi = (p) => {
    if (p.k === 'exit') return W.leave(); if (p.k === 'npc') return LS.emit('talk', p.id); if (p.k === 'core') return LS.emit('core'); if (p.k === 'arche') return LS.emit('arche');
    if (p.k === 'lettre') { LS.act('letter', { id: p.id }); gone(p); LS.emit('note', { t: 'Une lettre', x: D.letters[p.id] }); return; }
    if (p.k === 'recepteur' || p.k === 'piece') { LS.act('key', { id: p.k }); gone(p); LS.emit('toast', { m: D.items[p.k].n + ' : ' + D.items[p.k].d, k: 'gold' }); if (p.k === 'recepteur') LS.emit('note', { t: 'Le récepteur', x: 'Un seul bouton. Une seule fréquence. Tu l\'allumes et une femme murmure : « Enfin. Il me manque trois morceaux de ma voix. L\'hôpital. Les usines. L\'observatoire. Fais vite. » Au refuge, tu pourras l\'écouter chaque jour.' }); }
  };

  // ---------- simulation ----------
  W.input = { x: 0, y: 0, aim: null, fire: false, sprint: false };
  W.step = (dt) => {
    const S = LS.S, I = W.input; time += dt;
    // temps : 1 seconde = 2,5 minutes de jeu
    tickAcc += dt; if (tickAcc > 0.4) { LS.act('tick', { m: tickAcc * 2.5 }); tickAcc = 0; S.pos = { z: M.zone, x: P.x, y: P.y }; if (S.over || !S.zone) { W.on = false; LS.audio.tension(0); return; } }
    let mx = I.x, my = I.y; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } const weak = S.en < 20 ? 0.85 : 1, run = I.sprint && l > 0.3 && P.st > 4 && !P.tired; if (P.st < 5) P.tired = true; if (P.st > 30) P.tired = false;
    const v = (run ? 192 : 122) * weak; if (l > 0.1) { move(P, mx * v * dt, my * v * dt, 12); P.step += v * dt; if (P.step > 46) { P.step = 0; LS.audio.play('step'); if (run) makeNoise(215); } if (hold) hold = null; }
    P.st = C(P.st + (run ? -24 * (1 - (S.skills.souffle || 0) * 0.25) : (S.en < 20 ? 9 : 19)) * dt, 0, 100); P.mov = l > 0.1; P.run = run; if (P.mov) P.ph = (P.ph || 0) + dt * (run ? 15 : 10.5);
    if (I.aim !== null) { const d = ((I.aim - P.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; P.a += d * Math.min(1, dt * 16); } else if (l > 0.1 && P.cd <= 0.1) { const d = ((Math.atan2(my, mx) - P.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; P.a += d * Math.min(1, dt * 10); }
    P.cd = Math.max(0, P.cd - dt); P.inv = Math.max(0, P.inv - dt); P.swing = Math.max(0, P.swing - dt); hurtT = Math.max(0, hurtT - dt); shake *= Math.pow(0.002, dt); if (I.fire) W.attack();
    // fouille
    if (hold) { hold.t += dt; if (Math.floor(hold.t * 6) !== Math.floor((hold.t - dt) * 6)) LS.audio.play('search'); if (hold.t >= hold.need) { const o = hold.box; hold = null; o.done = true; const r = LS.act('search', { i: o.i, type: o.k, safe: !!o.safe }), e = Object.entries(r.got), x = o.w ? (o.x + 1) * T : P0(o.x), y = P0(o.y); if (e.length) LS.audio.play('loot'); e.forEach(([k, n]) => float(x, y - 10, '+' + n + ' ' + D.items[k].n)); for (const k in r.lost) float(x, y - 10, 'Sac plein : ' + D.items[k].n, '#ff8a6b'); if (!e.length && !Object.keys(r.lost).length) float(x, y - 10, 'Vide', '#93a3a8'); if (r.rare) { LS.audio.play('rare'); LS.emit('note', { t: 'Objet rare : ' + D.rares[r.rare][0], x: D.rares[r.rare][1] + ' (Gardé pour toujours dans ta collection. +10 Ondes)' }); } } }
    // zones à stabiliser
    cap = null; for (const p of pois) if (p.need) { const inn = dist(p, P) < 125; p.p = C((p.p || 0) + (inn ? dt : -dt * 0.35), 0, p.need); if (inn) { cap = p; p.w = (p.w || 0) - dt; if (p.w <= 0) { p.w = 3.1; const f = spawn(6, 13); if (f) { f.st = 'chasse'; f.tm = 20; } alert(p.x, p.y, 500); LS.audio.play('signal'); } if (p.p >= p.need) { gone(p); cap = null; flares.push({ x: p.x, y: p.y, t: 3 }); shake = 9; if (p.k === 'frag') { LS.act('key', { id: p.id }); LS.emit('note', { t: D.items[p.id].n, x: { frag1: '« Sept jours. Je ne tiendrai que sept jours. Réveille-toi, s\'il te plaît. Réveille-les. »', frag2: 'Ce n\'est pas une musique. Ce sont des cœurs. Des milliers de cœurs qui battent ensemble, très lentement.', frag3: 'Le télescope pointe vers le sol, sous la place centrale. Ils ne sont pas partis. Ils sont en dessous.' }[p.id] }); } else if (p.k === 'relais') { LS.act('flag', { id: p.id }); LS.emit('toast', { m: 'Relais activé', k: 'gold' }); LS.audio.play('lock'); } else { LS.act('flag', { id: 'b_' + p.id }); LS.act('beacon'); float(P.x, P.y - 58, 'Balise activée', '#ffb27a'); } break; } } }
    // Parasites
    flowT -= dt; if (flowT <= 0) { flow = flowMap(Math.floor(P.x / T), Math.floor(P.y / T)); flowT = 0.3; }
    for (const u of lures) { u.t -= dt; u.b -= dt; if (u.b <= 0) { u.b = 1; LS.audio.play('lure'); fx.push({ k: 'onde', x: u.x, y: u.y, r: 420, t: 0, d: 0.9 }); for (const f of foes) if (dist(f, u) < 460) { f.st = 'leurre'; f.tx = u.x; f.ty = u.y; f.tm = 1.6; } } } lures = lures.filter((u) => u.t > 0); for (const u of flares) u.t -= dt; flares = flares.filter((u) => u.t > 0);
    let closest = 999, chase = 0; const night = G.night();
    for (const f of foes) {
      f.flash = Math.max(0, (f.flash || 0) - dt); f.atk = Math.max(0, f.atk - dt); f.tm -= dt; const d = dist(f, P), L = lit(f), see = d < (L ? 340 : P.lamp ? 205 : 118 + (P.run ? 60 : 0)) * (night > 0.5 ? 1.08 : 0.95) && los(f, P); f.lit = L; f.vis = L || (los(P, f) && (d < 100 || night < 0.6)); if (f.vis || f.st === 'chasse') closest = Math.min(closest, d);
      if (see && f.st !== 'leurre') { if (f.st !== 'chasse') { LS.audio.play('spot'); fx.push({ k: 'alerte', f, t: 0, d: 0.7 }); } f.st = 'chasse'; f.tm = 4.5; } if (f.st === 'chasse' && f.tm <= 0) { f.st = 'cherche'; f.tx = P.x; f.ty = P.y; f.tm = 3; } if ((f.st === 'cherche' || f.st === 'leurre') && f.tm <= 0) { f.st = 'erre'; f.tm = 0; }
      if (f.kind === 'hurleur' && f.st === 'chasse' && d < 260 && (f.scr -= dt) <= 0) { f.scr = 7; f.stun = 0.7; LS.audio.play('scream'); alert(f.x, f.y, 620); fx.push({ k: 'onde', x: f.x, y: f.y, r: 420, t: 0, d: 0.8, c: '#c9b6ff' }); }
      const burn = flares.find((u) => dist(u, f) < 185); if (f.stun > 0) { f.stun -= dt; continue; } let a = f.a, sp = f.v * 0.45;
      if (burn) { a = Math.atan2(f.y - burn.y, f.x - burn.x); sp = f.v * 1.3; if ((f.brn = (f.brn || 0) + dt) > 0.7) { f.brn = 0; damage(f, 1, a); } }
      else if (f.st === 'chasse') { chase++; sp = f.v * (1 + night * 0.2) * (L && f.kind !== 'colosse' ? 0.62 : 1); if (d < 90 && los(f, P)) a = Math.atan2(P.y - f.y, P.x - f.x); else { const tx = Math.floor(f.x / T), ty = Math.floor(f.y / T); let b = null, bv = flow[ty * M.W + tx]; if (bv < 0) bv = 9999; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const n = flow[(ty + y) * M.W + tx + x]; if (n >= 0 && n < bv && (!x || !y || (flow[ty * M.W + tx + x] >= 0 && flow[(ty + y) * M.W + tx] >= 0))) { bv = n; b = [tx + x, ty + y]; } } if (b) a = Math.atan2(P0(b[1]) - f.y, P0(b[0]) - f.x); } }
      else if (f.st === 'cherche' || f.st === 'leurre') { sp = f.v * 0.8; const k = Math.floor(f.ty / T) * M.W + Math.floor(f.tx / T); if (!f.path || f.pk !== k) { f.path = flowMap(Math.floor(f.tx / T), Math.floor(f.ty / T)); f.pk = k; } const tx = Math.floor(f.x / T), ty = Math.floor(f.y / T); let b = null, bv = f.path[ty * M.W + tx]; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = f.path[(ty + y) * M.W + tx + x]; if (n >= 0 && n < bv) { bv = n; b = [tx + x, ty + y]; } } if (b) a = Math.atan2(P0(b[1]) - f.y, P0(b[0]) - f.x); else sp = 0; }
      else if (f.tm <= 0) { f.a = LS.rand() * 6.3; f.tm = 1 + LS.rand() * 3; a = f.a; }
      f.a = a; f.ph = (f.ph || f.seed) + dt * (3 + sp * 0.075); for (const o of foes) if (o !== f) { const e = dist(o, f); if (e < 26 && e > 0) move(f, ((f.x - o.x) / e) * 30 * dt, ((f.y - o.y) / e) * 30 * dt, 10); }
      if (sp && !(f.st === 'chasse' && d < f.r + 13) && !move(f, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, 11) && f.st === 'erre') f.tm = 0;
      if (d < f.r + 17 && f.atk <= 0 && P.inv <= 0 && f.st === 'chasse') { f.atk = 1.1; P.inv = 0.75; const n = LS.act('hurt', { n: f.dmg }); if (!n && !S.zone) { W.on = false; return; } hurtT = 0.5; shake = 12; LS.audio.play('hurt'); float(P.x, P.y - 58, '−' + n, '#ff6a55'); const k = Math.atan2(P.y - f.y, P.x - f.x); move(P, Math.cos(k) * 26, Math.sin(k) * 26, 12); hold = null; if (navigator.vibrate) try { navigator.vibrate(60); } catch {} if (S.over || !S.zone) { W.on = false; LS.audio.tension(0); return; } }
    }
    foes = foes.filter((f) => !f.dead); LS.audio.tension(chase ? C(1.3 - closest / 420, 0.25, 1) : 0); W.danger = chase;
    if ((beatT -= dt) <= 0 && (S.hp < 30 || (chase && closest < 200))) { beatT = S.hp < 30 ? 0.85 : 1.05; LS.audio.play('heart'); }
    respawn -= dt; if (respawn <= 0) { respawn = 17 - night * 6; if (foes.length < (4 + D.zones[M.zone].danger * 2.5) * G.diff().foes * (1 + night * 0.6)) spawn(12); }
    for (const s of shots) { s.t += dt; for (let k = 0; k < 2; k++) { s.x += (s.vx * dt) / 2; s.y += (s.vy * dt) / 2; if (M.at(Math.floor(s.x / T), Math.floor(s.y / T)) === 1) s.t = 9; for (const f of foes) if (!f.dead && s.t < 9 && dist(f, s) < f.r + 8) { damage(f, s.dmg, Math.atan2(s.vy, s.vx), 14); s.t = 9; } } } shots = shots.filter((s) => s.t < 1); foes = foes.filter((f) => !f.dead);
    for (const e of fx) { e.t += dt; if (e.vx) { e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.94; e.vy *= 0.94; } } fx = fx.filter((e) => e.t < e.d); for (const e of floats) { e.t += dt; e.y -= 24 * dt; } floats = floats.filter((e) => e.t < 1.7);
    cam.x = LS.lerp(cam.x, P.x + Math.cos(P.a) * 46, Math.min(1, dt * 5)); cam.y = LS.lerp(cam.y, P.y + Math.sin(P.a) * 46, Math.min(1, dt * 5));
    const px = Math.floor(P.x / T), py = Math.floor(P.y / T); for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) { const X = px + x, Y = py + y, i = Y * M.W + X; if (X >= 0 && Y >= 0 && X < M.W && Y < M.H && !seen[i]) { seen[i] = 1; const v = M.at(X, Y), m = mini.getContext('2d'); m.fillStyle = v === 1 ? '#8fa3a8' : v === 2 ? '#3a4a4e' : '#243236'; m.fillRect(X * 3, Y * 3, 3, 3); } }
    if (Math.random() < dt * 0.5) LS.net.sendPosition({ x: P.x, y: P.y, z: M.zone });
  };

  // ---------- rendu ----------
  let vw = 0, vh = 0, dpr = 1, zoom = 1;
  const resize = (W.resize = () => { if (!cv) { cv = document.getElementById('world'); c = cv.getContext('2d'); dark = document.createElement('canvas'); dc = dark.getContext('2d'); } vw = innerWidth; vh = innerHeight; dpr = Math.min(vw < 800 ? 1.75 : 1.5, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = vh * dpr; zoom = C(Math.max(vw / 860, vh / 640), 1.12, 1.9); dark.width = Math.ceil(vw / 2); dark.height = Math.ceil(vh / 2); });
  W.toWorld = (x, y) => ({ x: (x - vw / 2) / zoom + cam.x, y: (y - vh / 2) / zoom + cam.y });
  const poly = (x, a0, a1, n, R) => { x.moveTo(P.x, P.y); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, d = ray(P.x, P.y, a, R); x.lineTo(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d); } };
  const COL = { chaud: '255,196,130', froid: '170,220,225', rue: '255,206,150', sortie: '255,122,86' };
  const flick = (l) => (l.f ? (Math.sin(time * 9 + l.p * 7) + Math.sin(time * 23 + l.p) > 1.05 ? 0.25 : 1) : 1);

  W.draw = () => {
    if (!M) return; const S = LS.S, night = G.night(), sx = LS.M.set.shake && !LS.reduced() ? (Math.random() - 0.5) * shake : 0, sy = LS.M.set.shake && !LS.reduced() ? (Math.random() - 0.5) * shake : 0, vX = vw / zoom, vY = vh / zoom, L = cam.x - vX / 2 + sx, U = cam.y - vY / 2 + sy, inV = (o, m = 80) => o.x > L - m && o.x < L + vX + m && o.y > U - m && o.y < U + vY + m;
    const view = (x, s) => x.setTransform(s, 0, 0, s, -L * s, -U * s);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#05090b'; c.fillRect(0, 0, cv.width, cv.height); view(c, zoom * dpr); c.drawImage(base, 0, 0);
    // conteneurs fouillés et reflets
    for (const o of M.conts) { const x = o.w ? (o.x + 1) * T : P0(o.x), y = P0(o.y); if (!inV({ x, y })) continue; if (o.done) { c.fillStyle = 'rgba(6,12,14,.5)'; c.beginPath(); c.roundRect(o.x * T + 2, o.y * T + 3, (o.w || 1) * T - 6, T - 7, 5); c.fill(); } else if (Math.hypot(x - P.x, y - P.y) < 190) { c.strokeStyle = `rgba(255,214,170,${0.35 + Math.sin(time * 4) * 0.2})`; c.lineWidth = 2; c.beginPath(); c.roundRect(o.x * T + 1, o.y * T + 1, (o.w || 1) * T - 3, T - 4, 6); c.stroke(); } }
    for (const p of pois) if (p.k !== 'npc' && inV(p, 160)) drawPoi(p);
    for (const u of lures) { c.fillStyle = '#ffb27a'; c.beginPath(); c.arc(u.x, u.y, 6 + Math.sin(time * 20) * 2, 0, 7); c.fill(); } for (const u of flares) { c.fillStyle = '#ffd9c0'; c.beginPath(); c.arc(u.x, u.y, 5 + Math.random() * 3, 0, 7); c.fill(); }
    const act = [{ y: P.y, d: drawPlayer }]; for (const p of pois) if (p.k === 'npc' && inV(p, 160)) act.push({ y: p.y, d: () => drawPoi(p) }); for (const f of foes) if (inV(f) && (f.vis || f.lit || flares.some((u) => dist(u, f) < 220))) act.push({ y: f.y, d: () => drawFoe(f) }); act.sort((m, n) => m.y - n.y).forEach((m) => m.d());
    for (const s of shots) { c.strokeStyle = '#ff9a78'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.x, s.y - 18); c.lineTo(s.x - s.vx * 0.028, s.y - 18 - s.vy * 0.028); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    for (const e of fx) { const k = e.t / e.d; if (e.k === 'eclat') { c.fillStyle = `rgba(${Math.random() < 0.5 ? '235,226,255' : '172,150,235'},${1 - k})`; c.fillRect(e.x, e.y, 5 * (1 - k) + 1, 3); } else if (e.k === 'arc') { c.strokeStyle = `rgba(200,240,255,${1 - k})`; c.lineWidth = 4 * (1 - k) + 1; c.beginPath(); c.moveTo(e.x, e.y); for (let i = 1; i < 7; i++) c.lineTo(LS.lerp(e.x, e.x2, i / 7) + (Math.random() - 0.5) * 26, LS.lerp(e.y, e.y2, i / 7) + (Math.random() - 0.5) * 26); c.lineTo(e.x2, e.y2); c.stroke(); } }

    // obscurité percée par la lumière (moitié de résolution)
    const q = zoom / 2; dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, dark.width, dark.height); dc.fillStyle = `rgba(${night > 0.5 ? '3,7,12' : '9,18,24'},${LS.lerp(0.5, 0.965, night)})`; dc.fillRect(0, 0, dark.width, dark.height); view(dc, q); dc.globalCompositeOperation = 'destination-out';
    const rad = (x, y, r, a) => { const g = dc.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.5, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; };
    for (const l of M.lamps) if (inV(l, l.r)) { dc.fillStyle = rad(l.x, l.y, l.r, 0.62 * flick(l)); dc.beginPath(); dc.arc(l.x, l.y, l.r, 0, 7); dc.fill(); }
    for (const u of flares) { dc.fillStyle = rad(u.x, u.y, 270, 0.9 + Math.random() * 0.1); dc.beginPath(); dc.arc(u.x, u.y, 270, 0, 7); dc.fill(); } for (const s of shots) { dc.fillStyle = rad(s.x, s.y, 100, 0.8); dc.beginPath(); dc.arc(s.x, s.y, 100, 0, 7); dc.fill(); } for (const p of pois) if (p.k !== 'lettre') { dc.fillStyle = rad(p.x, p.y, 110, 0.55); dc.beginPath(); dc.arc(p.x, p.y, 110, 0, 7); dc.fill(); }
    const nr = nearR(); dc.fillStyle = rad(P.x, P.y, nr * 1.5, 0.85); dc.beginPath(); poly(dc, 0, Math.PI * 2, 44, nr * 1.5); dc.fill();
    if (P.lamp) { dc.fillStyle = rad(P.x, P.y, lampR() * 1.12, 1); dc.beginPath(); poly(dc, P.a - lampA(), P.a + lampA(), 60, lampR() * 1.12); dc.fill(); dc.globalAlpha = 0.45; dc.beginPath(); poly(dc, P.a - lampA() * 1.35, P.a + lampA() * 1.35, 50, lampR()); dc.fill(); dc.globalAlpha = 1; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(dark, 0, 0, vw, vh);

    // lumières colorées
    view(c, zoom * dpr); c.globalCompositeOperation = 'lighter'; const glow = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    for (const l of M.lamps) if (inV(l, l.r)) glow(l.x, l.y, l.r * 0.8, COL[l.c], (0.1 + night * 0.09) * flick(l)); if (P.lamp) { const g = c.createRadialGradient(P.x, P.y, 8, P.x, P.y, lampR()); g.addColorStop(0, 'rgba(255,232,200,.2)'); g.addColorStop(1, 'rgba(255,232,200,0)'); c.fillStyle = g; c.beginPath(); poly(c, P.a - lampA(), P.a + lampA(), 40, lampR()); c.fill(); }
    for (const u of flares) glow(u.x, u.y, 240, '255,110,80', 0.42 + Math.random() * 0.12); for (const s of shots) glow(s.x, s.y, 80, '255,130,90', 0.5); for (const p of pois) if (p.need) glow(p.x, p.y, 125, '255,106,77', 0.18 + Math.sin(time * 5) * 0.06);
    if (P.lamp && !LS.reduced()) for (let i = 0; i < 16; i++) { const a = P.a + Math.sin(i * 7.7 + time * 0.13) * lampA() * 0.85, d = (i * 41 + time * 9) % lampR(); if (ray(P.x, P.y, a, d + 2) > d) { c.fillStyle = `rgba(255,240,215,${0.24 * (1 - d / lampR())})`; c.fillRect(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, 2, 2); } } c.globalCompositeOperation = 'source-over';
    // ce qui se voit même dans le noir
    for (const f of foes) if (!f.lit && inV(f) && dist(f, P) < 300 && los(P, f)) { c.fillStyle = f.st === 'chasse' ? '#ff6a55' : '#d9ccff'; const k = f.kind === 'colosse' ? 1.5 : 1, X = f.x + Math.cos(f.a) * 5, Y = f.y - 39 * k; c.fillRect(X - 3.5 * k - 1.5, Y, 3, 3); c.fillRect(X + 3.5 * k - 1.5, Y, 3, 3); }
    for (const e of fx) { const k = e.t / e.d; if (e.k === 'onde') { c.strokeStyle = e.c || 'rgba(255,214,170,1)'; c.globalAlpha = (1 - k) * 0.28; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y, e.r * k, 0, 7); c.stroke(); c.globalAlpha = 1; } else if (e.k === 'alerte') { c.fillStyle = '#ff6a55'; c.font = '800 24px "Saira Condensed",sans-serif'; c.textAlign = 'center'; c.fillText('!', e.f.x, e.f.y - 62 - k * 8); } }
    for (const p of pois) if (p.need && inV(p, 160)) { c.strokeStyle = 'rgba(255,140,105,.55)'; c.lineWidth = 2; c.setLineDash([8, 8]); c.lineDashOffset = -time * 18; c.beginPath(); c.arc(p.x, p.y, 125, 0, 7); c.stroke(); c.setLineDash([]); if (p.p > 0) { c.strokeStyle = '#ff6a4d'; c.lineWidth = 6; c.beginPath(); c.arc(p.x, p.y, 34, -Math.PI / 2, -Math.PI / 2 + (p.p / p.need) * Math.PI * 2); c.stroke(); } }
    const t = hold ? null : target(); if (hold) { c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 8; c.beginPath(); c.arc(hold.x, hold.y, 24, 0, 7); c.stroke(); c.strokeStyle = '#ffd6aa'; c.lineWidth = 5; c.beginPath(); c.arc(hold.x, hold.y, 24, -Math.PI / 2, -Math.PI / 2 + (hold.t / hold.need) * Math.PI * 2); c.stroke(); }
    c.textAlign = 'center'; c.font = '700 15px "IBM Plex Sans",sans-serif'; if (t) label(t.x, t.y - (t.poi && t.poi.k === 'npc' ? 84 : 38), (W.touch ? '' : 'E · ') + t.n); for (const e of floats) { c.globalAlpha = Math.min(1, (1.7 - e.t) * 2); c.lineWidth = 4; c.strokeStyle = 'rgba(4,8,10,.85)'; c.strokeText(e.s, e.x, e.y); c.fillStyle = e.col; c.fillText(e.s, e.x, e.y); } c.globalAlpha = 1; W.targetName = t ? t.n : '';

    // écran : pluie, vignette, dégâts, boussole
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.strokeStyle = 'rgba(190,215,225,.17)'; c.lineWidth = 1; c.beginPath(); for (const d of rain) { d.y += 0.021 * d.s; d.x -= 0.002; if (d.y > 1) { d.y = 0; d.x = Math.random() * 1.05; } c.moveTo(d.x * vw, d.y * vh); c.lineTo(d.x * vw - 3, d.y * vh + 15 * d.s); } c.stroke();
    const v = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.35, vw / 2, vh / 2, Math.max(vw, vh) * 0.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, hurtT > 0 || S.hp < 30 ? `rgba(120,16,10,${0.35 + hurtT * 0.8})` : 'rgba(0,0,0,.55)'); c.fillStyle = v; c.fillRect(0, 0, vw, vh);
    for (const p of pois) { const X = (p.x - L) * zoom, Y = (p.y - U) * zoom; if (X > 30 && X < vw - 30 && Y > 30 && Y < vh - 110) continue; if (p.k === 'lettre' || (p.k === 'npc' && !LS.S.npc[p.id] && !(p.id === 'maren' && !LS.S.flags.carte))) continue; const a = Math.atan2(Y - vh / 2, X - vw / 2), kx = Math.min(vw / 2 - 44, 300), ky = Math.min(vh / 2 - 92, vh * 0.27), k = 1 / Math.hypot(Math.cos(a) / kx, Math.sin(a) / ky), ax = vw / 2 + Math.cos(a) * k, ay = vh / 2 + Math.sin(a) * k; c.save(); c.translate(ax, ay); c.rotate(a); c.fillStyle = p.k === 'exit' ? '#fff' : '#ff6a4d'; c.strokeStyle = '#071012'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(17, 0); c.lineTo(-9, -11); c.lineTo(-4, 0); c.lineTo(-9, 11); c.closePath(); c.stroke(); c.fill(); c.restore(); const tx = ({ exit: 'Métro ', recepteur: 'Radio ', frag: 'Fragment ', piece: 'Pièce moteur ', core: 'VESTA ' }[p.k] || (p.k === 'npc' || p.k === 'relais' ? p.n + ' ' : '')) + Math.round(dist(p, P) / T) + ' m', lx = ax, ly = ay - 21; c.fillStyle = '#fff'; c.font = '700 14px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeText(tx, lx, ly); c.fillText(tx, lx, ly); }
    const mp = W.mini; if (mp) { const x = mp.getContext('2d'); if (mp.width !== mini.width) { mp.width = mini.width; mp.height = mini.height; } x.clearRect(0, 0, mp.width, mp.height); x.drawImage(mini, 0, 0); for (const p of pois) if (p.k !== 'lettre' || seen[Math.floor(p.y / T) * M.W + Math.floor(p.x / T)]) { x.fillStyle = p.k === 'exit' ? '#dfe9ea' : p.k === 'lettre' ? '#ffe08a' : '#ff6a4d'; x.fillRect((p.x / T) * 3 - 2, (p.y / T) * 3 - 2, 5, 5); } x.fillStyle = '#7fe3d4'; x.fillRect((P.x / T) * 3 - 2, (P.y / T) * 3 - 2, 5, 5); }
    W.cap = cap;
  };
  const label = (x, y, s) => { const w = c.measureText(s).width + 20; c.fillStyle = 'rgba(5,11,13,.86)'; c.beginPath(); c.roundRect(x - w / 2, y - 18, w, 26, 6); c.fill(); c.fillStyle = '#f3ead9'; c.fillText(s, x, y); };
  const shadow = (x, y, r) => { c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(x, y + 1, r, r * 0.45, 0, 0, 7); c.fill(); };
  const drawPlayer = () => {
    const w = LS.S.weapon, gun = w === 'pulseur' || w === 'orage'; shadow(P.x, P.y + 8, 15); c.save(); c.translate(P.x, P.y + 8); if (P.inv > 0 && Math.floor(time * 18) % 2) c.globalAlpha = 0.45;
    LS.figure(c, LS.LOOK.joueur, { a: hold ? Math.atan2(hold.y - P.y, hold.x - P.x) : P.a, t: P.ph || 0, w: P.mov ? (P.run ? 1.5 : 1) : 0, idle: time, swing: P.swing / 0.2, gun, lamp: P.lamp, search: !!hold, tool: w === 'pulseur' ? '#ff9a78' : w === 'orage' ? '#a8e6f0' : w === 'barre2' ? '#d6dee0' : '#97a6aa' }); c.restore();
    if (P.swing > 0) { c.strokeStyle = `rgba(255,240,220,${P.swing * 3.4})`; c.lineWidth = 4; c.beginPath(); c.ellipse(P.x, P.y - 14, 50, 38, P.a, -0.95, 0.95); c.stroke(); }
  };
  // Un Parasite est une copie ratée d'un humain : le même corps, découpé en tranches qui glissent.
  let fc = null, fx2; const drawFoe = (f) => {
    if (!fc) { fc = document.createElement('canvas'); fc.width = 220; fc.height = 240; fx2 = fc.getContext('2d'); } const k = f.kind === 'colosse' ? 1.5 : f.kind === 'hurleur' ? 0.98 : 1.06, mov = f.stun <= 0 && f.st !== 'erre' ? 1 : 0.6, ch = f.st === 'chasse', X = fx2;
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'source-over'; X.clearRect(0, 0, 220, 240); X.setTransform(2 * k, 0, 0, 2 * k, 110, 218); LS.figure(X, LS.LOOK.parasite, { a: f.a, t: f.ph || 0, w: mov, idle: time + f.seed, reach: ch, eye: ch ? '#ff4d38' : '#120c22', mouth: f.kind === 'hurleur' ? (f.scr > 6 ? 5 : 2.4) : 0 }); if (f.flash) { X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'source-atop'; X.fillStyle = 'rgba(255,255,255,.85)'; X.fillRect(0, 0, 220, 240); }
    shadow(f.x, f.y + 8, 14 * k); const n = 15, h = 240 / n; for (let i = 0; i < n; i++) { const j = Math.sin(time * 15 + i * 2.1 + f.seed) * (ch ? 1.9 : 1) + (Math.random() < 0.07 ? (Math.random() - 0.5) * 20 : 0); c.drawImage(fc, 0, i * h, 220, h - 1.4, f.x - 55 + j, f.y + 8 - 109 + (i * h) / 2, 110, (h - 1.4) / 2); }
    if (f.hp < f.max) { const y = f.y - 58 * k; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(f.x - 15, y, 30, 4); c.fillStyle = '#ff6a55'; c.fillRect(f.x - 15, y, (30 * f.hp) / f.max, 4); }
  };
  const drawPoi = (p) => {
    const b = Math.sin(time * 3) * 3; c.save(); c.translate(p.x, p.y); if (p.k === 'exit') { c.fillStyle = '#152024'; c.beginPath(); c.roundRect(-32, -30, 64, 52, 6); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,122,86,${0.16 + i * 0.13})`; c.fillRect(-25, -24 + i * 9, 50, 6); } c.fillStyle = '#ff7a56'; c.font = '800 17px "Saira Condensed",sans-serif'; c.textAlign = 'center'; c.fillText('MÉTRO', 0, -36); }
    else if (p.k === 'npc') { if (p.id !== 'k7') { shadow(0, 8, 15); c.save(); c.translate(0, 8); const near = dist(p, P) < 230, a = near ? Math.atan2(P.y - p.y, P.x - p.x) : Math.PI / 2 + Math.sin(time * 0.5) * 0.9; LS.figure(c, LS.LOOK[p.id], { a: near && Math.sin(a) < -0.4 ? (Math.cos(a) < 0 ? 2.6 : 0.5) : a, idle: time + 2, t: 0, w: 0 }); c.restore(); }
      else { const r = Math.sin(time * 5) * 2; shadow(0, 9, 19); c.fillStyle = '#3c484c'; for (const q of [-11, 11]) { c.beginPath(); c.arc(q, 5, 6, 0, 7); c.fill(); } c.fillStyle = '#cdb45e'; c.beginPath(); c.roundRect(-17, -27, 34, 30, 6); c.fill(); c.fillStyle = '#e3cd80'; c.fillRect(-14, -24, 28, 5); c.strokeStyle = '#93a5a8'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(18, -20); c.lineTo(25, -12 + r); if (LS.S.npc.k7 > 1) { c.moveTo(-18, -20); c.lineTo(-25, -12 - r); } c.stroke(); c.save(); c.translate(0, -36 + r * 0.4); c.fillStyle = '#d8c06a'; c.beginPath(); c.roundRect(-13, -10, 26, 19, 5); c.fill(); c.fillStyle = '#17242a'; c.beginPath(); c.roundRect(-10, -6, 20, 10, 3); c.fill(); c.fillStyle = '#7fe3d4'; const e = Math.sin(time * 1.1) > 0.97 ? 1 : 5; c.fillRect(-6 + r * 0.6, -1 - e / 2, 4, e); c.fillRect(3 + r * 0.6, -1 - e / 2, 4, e); c.strokeStyle = '#93a5a8'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -18); c.stroke(); c.fillStyle = '#ff6a4d'; c.beginPath(); c.arc(0, -19, 3, 0, 7); c.fill(); c.restore(); }
      c.fillStyle = '#ffb27a'; c.beginPath(); c.arc(0, -68 + b, 4, 0, 7); c.fill(); }
    else if (p.k === 'lettre') { c.rotate(0.2); c.fillStyle = '#efe5cc'; c.fillRect(-11, -8, 22, 15); c.strokeStyle = '#a8553d'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-11, -8); c.lineTo(0, 1); c.lineTo(11, -8); c.stroke(); }
    else if (p.k === 'core') { for (let i = 3; i > 0; i--) { c.strokeStyle = `rgba(255,106,77,${0.9 / i})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 12 * i + b, time * i, time * i + 4.4); c.stroke(); } c.fillStyle = '#ffd9c4'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); }
    else if (p.need) { c.fillStyle = '#2b1c1a'; c.beginPath(); c.arc(0, 4, 20, 0, 7); c.fill(); c.rotate(time * 0.8); c.fillStyle = '#ff8a68'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = i % 2 ? 8 : 17; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill(); }
    else { c.fillStyle = '#25343a'; c.beginPath(); c.roundRect(-16, -12, 32, 24, 5); c.fill(); c.fillStyle = '#ff8a68'; c.fillRect(-11, -7, 13, 9); c.fillStyle = '#cbd7d8'; c.beginPath(); c.arc(9, -2, 4, 0, 7); c.fill(); c.strokeStyle = '#cbd7d8'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, -12); c.lineTo(19, -27 + b * 0.3); c.stroke(); } c.restore();
  };
})();
