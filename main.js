/* LAST SIGNAL — main.js
   La boucle de jeu, les commandes, et l'enchaînement refuge → trajet → ville → refuge. */
(function () {
  const $ = (q) => document.querySelector(q), G = LS.game, W = LS.world, U = LS.ui, I = W.input, Main = (LS.main = {});
  Object.assign(LS.audio, { vol: LS.M.set.vol, on: LS.M.set.on });

  // ---------- enchaînements ----------
  Main.travel = (z) => { if (!G.unlocked(z)) return; U.toast('Trajet : ' + G.travel(z) + ' min'); LS.audio.play('door'); LS.story.event('travel', () => { LS.act('tick', { m: G.travel(z) }); if (LS.S.over) return; LS.act('enter', { zone: z }); U.fade(() => Main.enter(z, false)); }); };
  Main.enter = (z, resume) => { LS.scene.show(false); U.close(); U.hudInit(); W.enter(z, resume); LS.act('save'); if (!LS.M.set.seen) { LS.M.set.seen = 1; G.saveMeta(); U.do.help(); } };
  LS.on('left', () => { const z = W.M().zone; LS.audio.play('door'); LS.act('tick', { m: G.travel(z) }); if (LS.S.over) return; U.fade(() => U.hub(G.load() > G.cap() * 0.7 ? 'sac' : 'carte')); });
  LS.on('rescued', (why) => { W.on = false; LS.audio.tension(0); U.fade(() => { U.hub('repos'); U.note({ t: 'Ramené au refuge', x: why + ' Tu te réveilles sur le quai. Ilyas t\'a traîné jusqu\'ici. Six heures ont passé, et la moitié de tes matériaux est restée là-bas.' }); }); });
  Main.sleep = (nap) => { const d = G.day(); U.fade(() => { if (nap) { LS.act('nap'); if (!LS.S.over) U.hub('repos'); return; } LS.act('sleep'); if (LS.S.over) return; const e = Math.max(0, 7 - G.day()); U.hub('carte'); LS.audio.play('signal'); LS.story.event('sleep', () => { U.hub('carte'); U.toast(`Jour ${G.day()}. ${e ? 'Il reste ' + e + ' jour' + (e > 1 ? 's' : '') + ' après celui-ci' : 'Le signal s\'arrête à minuit'}`, 'gold'); if (d === G.day()) U.hub('carte'); }); }); };
  LS.on('over', (S) => { W.on = false; LS.audio.tension(0); U.fade(() => U.end(S)); });

  // ---------- clavier et souris ----------
  const K = {}; const DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const upd = () => { I.x = I.y = 0; for (const k in DIR) if (K[k]) { I.x += DIR[k][0]; I.y += DIR[k][1]; } I.sprint = !!(K.ShiftLeft || K.ShiftRight); };
  W.tapHold = true;
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' && /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Escape') { if (U.isOpen()) { if (!$('#modal').dataset.lock) U.close(); } else if (W.on) U.do.set(); return; } if (!W.on || U.isOpen()) { if (e.code === 'KeyI' && U.isOpen() && W.on && !$('#modal').dataset.lock) U.close(); return; }
    if (DIR[e.code] || e.code === 'Space' || e.code === 'Tab') e.preventDefault(); if (e.repeat) return; K[e.code] = 1; upd(); LS.audio.start();
    if (e.code === 'Space') I.fire = true; else if (e.code === 'KeyE') W.interact(true); else if (e.code === 'KeyF') W.lamp(); else if (e.code === 'KeyR') LS.act('weapon'); else if (e.code === 'KeyI' || e.code === 'Tab') U.bag('sac'); else { const q = { Digit1: 'bandage', Digit2: 'conserve', Digit3: 'leurre', Digit4: 'fusee' }[e.code]; if (q) U.quick(q); }
  });
  addEventListener('keyup', (e) => { K[e.code] = 0; upd(); if (e.code === 'Space') I.fire = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = 0; I.fire = false; upd(); });
  const cv = $('#world'); let joy = null, mouse = null;
  const touchOn = () => { if (!W.touch) { W.touch = true; document.body.classList.add('touch'); } };
  if (matchMedia('(hover:none) and (pointer:coarse)').matches) touchOn();
  cv.addEventListener('pointerdown', (e) => {
    LS.audio.start(); if (e.pointerType === 'touch') { touchOn(); if (!joy) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; const j = $('#joy'); j.hidden = false; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.firstChild.style.transform = ''; } } else { W.touch = false; document.body.classList.remove('touch'); mouse = e; if (e.button === 0) I.fire = true; else if (e.button === 2) W.interact(true); }
  });
  addEventListener('pointermove', (e) => { if (joy && e.pointerId === joy.id) { const dx = e.clientX - joy.x, dy = e.clientY - joy.y, l = Math.hypot(dx, dy), k = Math.min(1, l / 50); I.x = l > 8 ? (dx / l) * k : 0; I.y = l > 8 ? (dy / l) * k : 0; I.sprint = l > 78; const j = $('#joy'); if (j) { j.classList.toggle('run', I.sprint); j.firstChild.style.transform = `translate(${(dx / (l || 1)) * Math.min(l, 52)}px,${(dy / (l || 1)) * Math.min(l, 52)}px)`; } } else if (e.pointerType !== 'touch') mouse = e; });
  const end = (e) => { if (joy && e.pointerId === joy.id) { joy = null; I.x = I.y = 0; I.sprint = false; const j = $('#joy'); if (j) j.hidden = true; } else if (e.pointerType !== 'touch') I.fire = false; }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('contextmenu', (e) => { if (e.target === cv) e.preventDefault(); });
  addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false }); for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, (e) => e.preventDefault());
  addEventListener('resize', () => { LS.scene.resize(); W.resize(); });
  document.addEventListener('visibilitychange', () => { LS.audio.pause(document.hidden); if (document.hidden) { G.save(); if (W.on && !U.isOpen()) U.do.set(); } }); addEventListener('pagehide', G.save);

  // ---------- boucle ----------
  let last = performance.now(), sv = 0;
  Main.frame = (now) => { requestAnimationFrame(Main.frame); const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; LS.scene.draw(dt); if (U.mode === 'hub') U.radioStep(dt); if (W.on) { if (!W.paused) { if (!W.touch && mouse) { const P = W.P(), m = W.toWorld(mouse.clientX, mouse.clientY); I.aim = Math.atan2(m.y - P.y, m.x - P.x); } else I.aim = null; W.step(dt); U.hud(dt); if ((sv += dt) > 8) { sv = 0; G.save(); } } if (W.on) W.draw(); } };
  U.title(); requestAnimationFrame(Main.frame);
})();
