/* LAST SIGNAL — state.js
   Les règles du jeu. LS.S = la partie en cours, LS.M = ce qui reste entre les parties.
   L'interface et la ville ne modifient jamais l'état directement : elles passent par LS.act(nom, données).
   C'est ce point unique qui permettra un vrai multijoueur plus tard. */
(function () {
  const D = LS.data, C = LS.clamp;
  const G = (LS.game = {});

  // ---------- méta-progression ----------
  const freshMeta = () => ({ v: 1, name: '', ondes: 0, perks: {}, ach: {}, rares: {}, runs: 0, streak: 0, lastDaily: '', daily: {}, set: { vol: 0.7, on: true, shake: true } });
  LS.M = Object.assign(freshMeta(), LS.store.get('meta') || {});
  G.saveMeta = () => LS.store.set('meta', LS.M);
  LS.S = null;

  G.save = () => { if (LS.S && !LS.S.over && LS.S.mode === 'story') LS.store.set('run', LS.S); };
  G.saved = () => { const r = LS.store.get('run'); return r && r.v === LS.VERSION ? r : null; };
  G.resume = () => { LS.S = G.saved(); return LS.S; };

  // code de sauvegarde, pour changer d'appareil
  G.exportCode = () => btoa(unescape(encodeURIComponent(JSON.stringify({ m: LS.M, r: LS.store.get('run') }))));
  G.importCode = (c) => {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(c.trim()))));
      if (!o.m || o.m.v !== 1) return false;
      LS.M = Object.assign(freshMeta(), o.m); G.saveMeta();
      if (o.r && o.r.v === LS.VERSION) LS.store.set('run', o.r);
      return true;
    } catch { return false; }
  };

  // ---------- nouvelle partie ----------
  G.dailyInfo = (date = LS.today()) => { const r = LS.rng(LS.hash('defi' + date)); return { date, seed: LS.hash('ville' + date), mod: D.dailies[Math.floor(r() * D.dailies.length)] }; };

  G.newRun = (mode, diff) => {
    const di = mode === 'daily' ? G.dailyInfo() : null, M = LS.M;
    const S = (LS.S = {
      v: LS.VERSION, mode, diff: di ? 'survivant' : diff, seed: di ? di.seed : Math.floor(LS.rand() * 4294967296), mod: di ? di.mod.id : '', date: di ? di.date : '',
      t: 420, hp: 100, food: 80, en: 90, xp: 0, lvl: 1, pts: 0, skills: {}, bag: { barre: 1, bandage: 1 }, stash: {},
      arms: { barrefer: 1 }, weapon: 'barrefer', gear: {}, flags: {}, letters: {}, npc: { ilyas: 1, maren: 0, nora: 0, k7: 0 },
      looted: {}, zone: null, seen: [], contracts: [], cday: 0, radioDay: 0, journal: [], over: '',
      stats: { kills: 0, search: 0, crafts: 0, visits: 0, returns: 0, clean: 0, safes: 0, contracts: 0, hurt: 0, beacons: 0 }, zoneHurt: 0, zoneSearch: 0,
    });
    if (!di) { // l'héritage ne compte pas dans le défi du jour : tout le monde part à égalité
      if (M.perks.kit) { S.bag.bandage += 2; S.bag.conserve = 2; }
      if (M.perks.fer) { S.arms.barre2 = 1; S.weapon = 'barre2'; }
      if (M.perks.don) S.pts = 1;
    } else {
      S.gear.pdb = S.gear.coupe = 1; S.flags.carte = 1; S.bag.cellule = 12; S.arms.pulseur = 1; S.weapon = 'pulseur'; S.bag.bandage = 2; S.bag.leurre = 1;
    }
    S.hp = G.maxHp();
    M.runs++; G.saveMeta(); G.newContracts(); G.save();
    return S;
  };

  // ---------- valeurs calculées ----------
  const sk = (k) => LS.S.skills[k] || 0;
  G.diff = () => D.diffs[LS.S.diff];
  G.maxHp = () => (LS.S.mod === 'verre' ? 50 : 100) + sk('coeur') * 20 + (LS.S.mode === 'story' && LS.M.perks.nerfs ? 10 : 0);
  G.day = (t = LS.S.t) => Math.floor(t / 1440) + 1;
  G.hour = (t = LS.S.t) => (t % 1440) / 60;
  G.night = () => { // 0 = plein jour, 1 = nuit
    if (LS.S.mod === 'nuit') return 1;
    const h = G.hour(); return h < 5 ? 1 : h < 8 ? 1 - (h - 5) / 3 : h < 17.5 ? 0 : h < 21 ? (h - 17.5) / 3.5 : 1;
  };
  G.clock = (t = LS.S.t) => { const m = Math.floor(t % 1440); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  G.cap = () => 22 + (LS.S.gear.sac ? 12 : 0) + sk('poches') * 6;
  G.load = (b = LS.S.bag) => Math.round(Object.entries(b).reduce((n, [k, v]) => n + D.items[k].w * v, 0) * 100) / 100;
  G.have = (id) => (LS.S.bag[id] || 0) + (LS.S.zone ? 0 : LS.S.stash[id] || 0); // au refuge, le coffre compte aussi
  G.need = (r) => { const o = {}; for (const [k, v] of Object.entries(r.need)) o[k] = v >= 3 ? Math.max(1, v - sk('eco')) : v; return o; };
  G.owned = (r) => (r.out[0] === 'weapon' ? !!LS.S.arms[r.out[1]] : r.out[0] === 'gear' ? !!LS.S.gear[r.out[1]] : false);
  G.canCraft = (r) => !G.owned(r) && (!LS.S.zone || r.field) && (!r.after || LS.S.arms[r.after]) && (!r.frags || G.frags() === 3) && Object.entries(G.need(r)).every(([k, v]) => G.have(k) >= v);
  G.frags = () => ['f1', 'f2', 'f3'].filter((f) => LS.S.flags[f]).length;
  G.nLetters = () => Object.keys(LS.S.letters).length;
  G.xpNext = () => 50 + LS.S.lvl * 40;
  G.unlocked = (z) => { const S = LS.S, n = D.zones[z].need; if (S.mode === 'daily') return z !== 'tour' && z !== 'arche'; return !n || (n === 'carte' ? !!S.flags.carte : n === 'lettres' ? G.nLetters() >= 6 && S.npc.k7 > 1 : !!S.gear[n]); };
  G.travel = (z) => Math.round(D.zones[z].travel * (LS.S.mode === 'story' && LS.M.perks.plan ? 0.75 : 1));
  G.score = () => {
    const S = LS.S, s = S.stats, e = D.endings[S.over];
    const base = (G.day() - 1) * 120 + (S.xpAll || 0) + s.kills * 8 + s.search * 4 + s.safes * 15 + s.beacons * 80 + G.nLetters() * 60 + G.frags() * 150 + s.contracts * 50 + (e ? e.b : 0);
    return Math.max(0, Math.round(base * G.diff().score));
  };

  // ---------- missions ----------
  // ce qu'on possède en tout (sac et coffre), et la liste de ce qu'il faut : « ferraille 1 sur 4 »
  G.own = (id) => (LS.S.bag[id] || 0) + (LS.S.stash[id] || 0);
  G.recipe = (id) => D.recipes.find((r) => r.id === id);
  const count = (need, get = G.own) => Object.entries(need).map(([k, v]) => `${D.items[k].n.toLowerCase()} ${Math.min(get(k), v)} sur ${v}`).join(', ');
  const MAREN = { bandage: 3, residu: 1 };
  G.missions = () => {
    const S = LS.S, f = S.flags, o = [];
    if (S.mode === 'daily') return [{ main: 1, n: 'Défi du jour', d: 'Marque un maximum de points avant minuit : fouille, balises, Parasites.', at: 'ville', done: false }];
    const add = (main, n, d, at, done, s) => o.push({ main, n, d, at, done: !!done, s: s || d }); // s : version courte, affichée en ville
    add(1, 'Une voix dans le bruit', 'Trouve un récepteur radio aux Terrasses.', 'terrasses', f.recepteur);
    if (f.recepteur) {
      add(1, 'Fragment : la voix', 'Stabilise le premier fragment à l\'Hôpital Saint-Ode.', 'hopital', f.f1);
      add(1, 'Fragment : le rythme', S.gear.pdb ? 'Stabilise le deuxième fragment en Zone industrielle.' : `Fabrique un pied-de-biche à l'Atelier : ${count(G.need(G.recipe('pdb')))}. Il ouvre la Zone industrielle.`, S.gear.pdb ? 'industrie' : 'etabli', f.f2, !S.gear.pdb && `Pied-de-biche : ${count(G.need(G.recipe('pdb')))}.`);
      add(1, 'Fragment : le lieu', f.carte ? 'Stabilise le troisième fragment à l\'Observatoire.' : `Apporte 3 bandages et 1 résidu au Dr Maren, à l'hôpital : elle a la carte de l'Observatoire. Dans ton sac : ${count(MAREN, (k) => S.bag[k] || 0)}.`, f.carte ? 'observatoire' : 'hopital', f.f3, !f.carte && `Pour le Dr Maren : ${count(MAREN, (k) => S.bag[k] || 0)}.`);
    }
    if (G.frags() === 3) { add(1, 'Répondre', `Fabrique l'Antenne de poche à l'Atelier : ${count(G.need(G.recipe('antenne')))}.`, 'etabli', S.gear.antenne, `Antenne : ${count(G.need(G.recipe('antenne')))}.`); if (S.gear.antenne) add(1, 'Dernier signal', 'Monte à la Tour VESTA et active les trois relais.', 'tour', f.core); }
    add(0, 'Le vieil opérateur', 'Apporte 3 pièces d\'électronique à Ilyas, au refuge.', 'refuge', S.npc.ilyas > 1);
    if (S.npc.maren) add(0, 'Serment', 'Apporte 3 bandages et 1 résidu au Dr Maren.', 'hopital', S.npc.maren > 1);
    if (S.npc.k7) add(0, 'Retour à l\'expéditeur', 'Répare K-7 : 2 pièces d\'électronique et 2 ferrailles.', 'industrie', S.npc.k7 > 1);
    if (S.npc.nora) add(0, 'Le large', S.npc.nora > 1 ? 'Le bateau est prêt. Nora t\'attend au Port.' : 'Trouve une pièce moteur en Zone industrielle et 4 carburants pour Nora.', S.npc.nora > 1 || f.piece ? 'port' : 'industrie', S.npc.nora > 1);
    if (G.nLetters()) add(0, 'Courrier en retard', G.nLetters() >= 6 ? (S.npc.k7 > 1 ? 'K-7 a ouvert le passage vers l\'Arche.' : 'Répare K-7 : lui seul connaît l\'adresse.') : `Lettres retrouvées : ${G.nLetters()} sur 6. Une par quartier, une au refuge.`, 'arche', f.truth);
    return o;
  };
  G.objective = () => G.missions().find((m) => m.main && !m.done) || G.missions().find((m) => !m.done);

  // ---------- effets internes ----------
  const say = (m, k) => LS.emit('toast', { m, k });
  const xp = (n) => {
    const S = LS.S; S.xp += n; S.xpAll = (S.xpAll || 0) + n;
    while (S.xp >= G.xpNext()) { S.xp -= G.xpNext(); S.lvl++; S.pts++; say('Niveau ' + S.lvl + ' : 1 point de compétence', 'gold'); LS.audio.play('level'); }
  };
  const give = (id, n) => { // renvoie ce qui rentre vraiment
    const S = LS.S; let k = 0; const w = D.items[id].w;
    while (k < n && G.load() + w <= G.cap() + 1e-6) { S.bag[id] = (S.bag[id] || 0) + 1; k++; }
    if (k < n && !S.zone) { S.stash[id] = (S.stash[id] || 0) + (n - k); k = n; }
    return k;
  };
  const take = (id, n) => { const S = LS.S; for (const b of S.zone ? [S.bag] : [S.bag, S.stash]) { const k = Math.min(n, b[id] || 0); if (k) { b[id] -= k; n -= k; if (!b[id]) delete b[id]; } } };
  G.txt = (o) => Object.entries(o).map(([k, v]) => `${v > 0 ? '+' : '−'}${Math.abs(v)} ${D.items[k].n}`).join(', ');
  const effects = (e) => {
    const S = LS.S;
    if (e.t) A.tick({ m: Math.max(0, e.t), calm: true }); if (e.t < 0) S.t += e.t;
    if (e.hp) { S.hp = C(S.hp + e.hp, e.hp < 0 ? 1 : 0, G.maxHp()); } if (e.food) S.food = C(S.food + e.food, 0, 100); if (e.en) S.en = C(S.en + e.en, 0, 100);
    if (e.xp) xp(e.xp); if (e.flag) S.flags[e.flag] = 1;
    for (const [k, v] of Object.entries(e.item || {})) v > 0 ? give(k, v) : take(k, -v);
  };
  G.fx = (e) => [e.hp && (e.hp > 0 ? '+' : '−') + Math.abs(e.hp) + ' santé', e.food && '+' + e.food + ' faim', e.en && (e.en > 0 ? '+' : '−') + Math.abs(e.en) + ' énergie', e.t && (e.t > 0 ? '+' : '−') + Math.abs(e.t) + ' min', e.xp && '+' + e.xp + ' XP', e.item && G.txt(e.item)].filter(Boolean).join(' · ');

  // ---------- contrats du jour ----------
  G.newContracts = () => {
    const S = LS.S, r = LS.rng(LS.hash(S.seed + 'c' + G.day())), tier = Math.min(2, Math.floor((G.day() - 1) / 2));
    S.cday = G.day();
    S.contracts = r.shuffle(D.contracts.filter((c) => c.id !== 'coffre' || S.gear.pdb)).slice(0, 3).map((c) => ({ id: c.id, n: c.n[tier], base: S.stats[c.k], done: false, gift: r.pick([{ cellule: 6 }, { trousse: 1 }, { leurre: 2 }, { conserve: 2 }, { elec: 2 }, { residu: 2 }, { fusee: 2 }]) }));
  };
  G.contractState = (c) => { const d = D.contracts.find((x) => x.id === c.id); return { t: d.t.replace('{n}', c.n).replace('coffre verrouillé', c.n > 1 ? 'coffres verrouillés' : 'coffre verrouillé'), have: Math.min(c.n, LS.S.stats[d.k] - c.base) }; };
  const checkContracts = () => { for (const c of LS.S.contracts) if (!c.done && G.contractState(c).have >= c.n) { c.done = true; LS.S.stats.contracts++; xp(40); give(Object.keys(c.gift)[0], Object.values(c.gift)[0]); say('Contrat rempli : ' + G.txt(c.gift), 'gold'); LS.audio.play('lock'); } };
  const checkAch = () => {
    for (const [k, a] of Object.entries(D.achs)) if (!LS.M.ach[k] && a[2](LS.S, LS.M)) { LS.M.ach[k] = LS.today(); LS.M.ondes += a[3]; G.saveMeta(); say(`Succès : ${a[0]} (+${a[3]} Ondes)`, 'gold'); LS.audio.play('rare'); }
  };

  // ---------- ACTIONS ----------
  const A = {
    // le temps passe : m minutes. calm = au refuge ou en trajet
    tick({ m, sleep }) {
      const S = LS.S, d = G.diff(), h = m / 60; S.t += m;
      S.food = C(S.food - 3.4 * h * (sleep ? 0.45 : 1) * (1 - 0.2 * sk('metab')) * d.need * (S.mod === 'famine' ? 2 : 1), 0, 100);
      if (!sleep) S.en = C(S.en - 3.6 * h * d.need, 0, 100);
      if (S.food <= 0) S.hp -= 9 * h; if (S.en <= 0) S.hp -= 6 * h;
      if (S.food > 45 && S.hp < G.maxHp() && !S.zone) S.hp = Math.min(G.maxHp(), S.hp + 1.5 * h);
      if (G.day() !== S.cday && !(S.mode === 'daily')) G.newContracts();
      if (S.hp <= 0) return A.die({ why: S.food <= 0 ? 'La faim a gagné.' : 'L\'épuisement a gagné.' });
      if (S.t >= (S.mode === 'daily' ? 1440 : 7 * 1440)) A.finish({ end: S.mode === 'daily' ? 'defi' : 'huitieme' });
    },
    use({ id }) {
      const S = LS.S, u = D.items[id].use; if (!u || G.have(id) < 1) return false;
      if (u.hp && !u.food && S.hp >= G.maxHp()) { say('Santé déjà pleine'); return false; }
      take(id, 1); if (u.hp) S.hp = C(S.hp + u.hp, 0, G.maxHp()); if (u.food) S.food = C(S.food + u.food, 0, 100); if (u.en) S.en = C(S.en + u.en, 0, 100);
      LS.audio.play('heal'); return true;
    },
    drop({ id }) { const S = LS.S; if (!S.bag[id] || D.items[id].cat === 'key') return false; if (!--S.bag[id]) delete S.bag[id]; return true; },
    stash({ id, all, back }) {
      const S = LS.S, a = back ? S.stash : S.bag, b = back ? S.bag : S.stash; if (S.zone || !a[id] || D.items[id].cat === 'key') return false;
      let n = all ? a[id] : 1; if (back) n = Math.min(n, Math.floor((G.cap() - G.load() + 1e-6) / D.items[id].w)); if (n < 1) { say('Sac plein'); return false; }
      a[id] -= n; b[id] = (b[id] || 0) + n; if (!a[id]) delete a[id]; return true;
    },
    stashMats() { for (const k of Object.keys(LS.S.bag)) if (D.items[k].cat === 'mat') A.stash({ id: k, all: true }); return true; },
    craft({ id }) {
      const S = LS.S, r = D.recipes.find((x) => x.id === id); if (!r || !G.canCraft(r)) return false;
      for (const [k, v] of Object.entries(G.need(r))) take(k, v);
      if (r.out[0] === 'item') give(r.out[1], r.out[2]); else if (r.out[0] === 'weapon') { S.arms[r.out[1]] = 1; S.weapon = r.out[1]; } else S.gear[r.out[1]] = 1;
      S.stats.crafts++; xp(r.out[0] === 'item' ? 5 : 30); LS.audio.play('craft'); say('Fabriqué : ' + G.outName(r), 'good'); return true;
    },
    learn({ id }) { const S = LS.S; if (S.pts < 1 || sk(id) >= 2 || !D.skills[id]) return false; S.pts--; S.skills[id] = sk(id) + 1; if (id === 'coeur') S.hp += 20; LS.audio.play('level'); return true; },
    weapon({ id }) { const S = LS.S; const l = Object.keys(S.arms); S.weapon = id || l[(l.indexOf(S.weapon) + 1) % l.length]; return true; },
    enter({ zone }) { const S = LS.S; if (!G.unlocked(zone)) return false; S.zone = zone; S.zoneHurt = 0; S.zoneSearch = 0; S.zoneIn = S.t; S.stats.visits++; S.flags['v_' + zone] = 1; return true; },
    leave() { const S = LS.S; if (S.zoneSearch >= 3) { S.stats.returns++; if (!S.zoneHurt) S.stats.clean++; } S.zone = null; return true; },
    // fouille : le contenu dépend de la graine, donc identique pour tous les joueurs du défi
    search({ i, type, safe }) {
      const S = LS.S, z = S.zone, day = G.day(), r = LS.rng(LS.hash([S.seed, z, i, day].join('|'))), zd = D.zones[z], got = {}, d = G.diff();
      (S.looted[z] = S.looted[z] || {})[i] = day; S.stats.search++; S.zoneSearch++; if (safe) S.stats.safes++;
      let n = (r() < 0.12 / d.loot ? 0 : 1) + (r() < 0.4 * d.loot + sk('fouille') * 0.15 ? 1 : 0) + (safe ? 3 : 0) + (S.mod === 'abondance' ? 1 : 0);
      const table = type === 'frigo' ? { conserve: 4, boisson: 4, barre: 2 } : type === 'voiture' ? { carburant: 5, ferraille: 5, elec: 2, boisson: 2 } : zd.loot;
      while (n-- > 0) { const k = r.weighted(table), q = k === 'cellule' ? 3 : ['ferraille', 'tissu'].includes(k) && r() < 0.4 ? 2 : 1; got[k] = (got[k] || 0) + q; }
      const res = { got: {}, lost: {}, rare: null };
      for (const [k, q] of Object.entries(got)) { const g = give(k, q); if (g) res.got[k] = g; if (g < q) res.lost[k] = q - g; }
      const p = (safe ? 0.16 : 0.022) * (LS.M.perks.echo ? 2 : 1), left = Object.keys(D.rares).filter((k) => !LS.M.rares[k]);
      if (S.mode === 'story' && left.length && LS.rand() < p) { res.rare = LS.rand.pick(left); LS.M.rares[res.rare] = LS.today(); LS.M.ondes += 10; G.saveMeta(); }
      xp(safe ? 15 : 3); return res;
    },
    gain({ item, n = 1 }) { return give(item, n); },
    kill({ kind }) { LS.S.stats.kills++; xp({ rodeur: 8, hurleur: 12, colosse: 30 }[kind] || 8); return true; },
    spend({ item, n = 1 }) { if ((LS.S.bag[item] || 0) < n) return false; take(item, n); return true; },
    hurt({ n }) {
      const S = LS.S; n = Math.round(n * G.diff().dmg * (S.gear.veste ? 0.7 : 1)); S.hp -= n; S.stats.hurt += n; S.zoneHurt++;
      if (S.hp <= 0) A.die({ why: 'Un Parasite t\'a recopié.' }); return n;
    },
    key({ id }) { // objets d'histoire
      const S = LS.S, m = { recepteur: ['recepteur', 60], frag1: ['f1', 100], frag2: ['f2', 100], frag3: ['f3', 100], piece: ['piece', 40], carte: ['carte', 40] }[id]; if (!m || S.flags[m[0]]) return false;
      S.flags[m[0]] = 1; S.bag[id] = 1; xp(m[1]); LS.audio.play('rare'); return true;
    },
    letter({ id }) { const S = LS.S; if (S.letters[id]) return false; S.letters[id] = 1; S.journal.push(D.letters[id]); xp(25); LS.audio.play('lock'); return true; },
    beacon() { LS.S.stats.beacons++; xp(20); LS.audio.play('lock'); return true; },
    flag({ id }) { LS.S.flags[id] = 1; return true; },
    npc({ id, need, lvl }) { const S = LS.S; for (const [k, v] of Object.entries(need || {})) if (G.have(k) < v) return false; for (const [k, v] of Object.entries(need || {})) take(k, v); if (lvl) S.npc[id] = Math.max(S.npc[id], lvl); if (need) xp(60); return true; },
    radio() { const S = LS.S, d = Math.min(7, G.day()); if (S.radioDay >= d) return false; S.radioDay = d; S.journal.push(D.radio[d - 1]); xp(25); S.en = C(S.en + 5, 0, 100); return D.radio[d - 1]; },
    nap() { const S = LS.S; if (S.zone) return false; A.tick({ m: 120, sleep: true }); if (!S.over) S.en = C(S.en + 22, 0, 100); return true; },
    sleep() { // jusqu'à 7 h
      const S = LS.S; if (S.zone) return false; const h = G.hour(), m = h < 7 ? Math.max(240, 420 - (S.t % 1440)) : 1440 - (S.t % 1440) + 420;
      if (S.t + m >= 7 * 1440 && S.mode === 'story') { A.tick({ m, sleep: true }); return true; }
      A.tick({ m, sleep: true }); if (S.over) return true;
      S.en = C(S.en + 85, 0, 100); if (S.food > 25) S.hp = Math.min(G.maxHp(), S.hp + 20);
      if (S.npc.k7 > 1) { const r = LS.rng(LS.hash(S.seed + 'k7' + G.day())), o = { [r.pick(['conserve', 'boisson', 'bandage'])]: 1, [r.pick(['elec', 'ferraille', 'residu', 'cellule'])]: 2 }; for (const k in o) give(k, o[k]); say('K-7 a livré : ' + G.txt(o), 'good'); }
      return true;
    },
    pickEvent({ where }) { const S = LS.S; if (S.mode === 'daily' && where === 'sleep') return null; if (LS.rand() > (where === 'sleep' ? 0.65 : 0.34)) return null; const l = D.events.filter((e) => e.where === where && !S.seen.includes(e.id)); if (!l.length) return null; const e = LS.rand.pick(l); S.seen.push(e.id); return e; },
    choose({ e }) { effects(e); return true; },
    die({ why }) {
      const S = LS.S; if (S.over) return; S.why = why;
      if (S.diff === 'veilleur' && S.mode === 'story' && S.t + 360 < 7 * 1440) { // mode doux : on revient au refuge
        S.zone = null; for (const k of Object.keys(S.bag)) if (D.items[k].cat === 'mat') S.bag[k] = Math.floor(S.bag[k] / 2) || (delete S.bag[k], 0); for (const k of Object.keys(S.bag)) if (!S.bag[k]) delete S.bag[k];
        S.t += 360; S.hp = 45; S.food = Math.max(S.food, 30); S.en = Math.max(S.en, 40); LS.emit('rescued', why); return;
      }
      S.hp = 0; A.finish({ end: 'mort' });
    },
    finish({ end }) {
      const S = LS.S; if (S.over) return; S.over = end; S.score = G.score(); const M = LS.M;
      let o = Math.round(S.score / 25); if (S.mode === 'daily') {
        const p = M.daily[S.date]; if (!p) { const y = new Date(); y.setDate(y.getDate() - 1); M.streak = M.lastDaily === LS.today(y) ? M.streak + 1 : 1; M.lastDaily = S.date; o += 30 + Math.min(7, M.streak) * 5; }
        if (!p || S.score > p) M.daily[S.date] = S.score;
      } else LS.store.del('run');
      S.ondes = o; M.ondes += o; G.saveMeta(); checkAch();
      LS.net.submitScore(S.mode === 'daily' ? 'daily.' + S.date : 'story', { name: M.name || 'Survivant', score: S.score, diff: S.diff, end, day: Math.min(7, G.day()), date: LS.today() }).then((r) => { S.rank = r; LS.emit('over', S); });
    },
  };
  G.outName = (r) => (r.out[0] === 'item' ? D.items[r.out[1]].n + (r.out[2] > 1 ? ' ×' + r.out[2] : '') : r.out[0] === 'weapon' ? D.weapons[r.out[1]].n : D.gear[r.out[1]].n);

  // Porte d'entrée unique
  LS.act = (type, data = {}) => {
    if (!LS.S || !A[type]) return false;
    const r = A[type](data);
    if (type !== 'tick') { checkContracts(); checkAch(); LS.emit('action', { type, data }); G.save(); }
    LS.emit('change', type);
    return r;
  };
})();
