/* LAST SIGNAL — net.js
   Tout ce qui est « en ligne » passe par LS.net.
   LocalNet  : classement gardé dans le navigateur.
   OnlineNet : classement mondial dans Firestore. S'il ne répond pas, le jeu retombe sur LocalNet. */
(function () {
  class LocalNet {
    constructor() { this.online = false; this.label = 'Classement de cet appareil'; this.hint = 'Passe le téléphone à un ami pour le battre.'; }
    // entry : { name, score, diff, end, day, date }
    async submitScore(board, entry) {
      const l = LS.store.get('board.' + board) || [];
      l.push(entry);
      l.sort((a, b) => b.score - a.score);
      LS.store.set('board.' + board, l.slice(0, 20));
      return l.indexOf(entry) + 1;
    }
    async topScores(board) { return LS.store.get('board.' + board) || []; }
    // Multijoueur : chaque action de jeu et la position passent ici.
    sendAction() {}
    sendPosition() {}
  }

  const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
  const CACHE = 60000; // une minute : économise les lectures gratuites
  const limitTime = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('délai dépassé')), ms); p.then((v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); no(e); }); });

  class OnlineNet extends LocalNet {
    constructor(cfg) { super(); this.online = true; this.cfg = cfg; this.cache = {}; this.ok = {}; this.label = ''; this.hint = ''; }
    // Firebase n'est téléchargé qu'au premier besoin
    sdk() {
      if (!this.ready) {
        this.ready = Promise.all(['app', 'auth', 'firestore-lite'].map((m) => import(SDK + 'firebase-' + m + '.js'))).then(([a, u, f]) => {
          const app = a.initializeApp(this.cfg);
          return { u, f, auth: u.getAuth(app), db: f.getFirestore(app) };
        });
        this.ready.catch(() => { this.ready = null; });
      }
      return this.ready;
    }
    // Répond tout de suite. Le rang mondial arrive ensuite par l'événement « rank ».
    async submitScore(board, entry) {
      const local = await super.submitScore(board, entry);
      const p = LS.store.get('pending') || {};
      if (!p[board] || entry.score > p[board].score) { p[board] = entry; LS.store.set('pending', p); }
      limitTime(this.push(board, entry), 12000).then((r) => LS.emit('rank', r), () => LS.emit('rank', local + ' (appareil)'));
      return null;
    }
    // Une seule ligne par joueur et par classement : son meilleur score
    async push(board, entry) {
      const { u, f, auth, db } = await this.sdk();
      await auth.authStateReady();
      const user = auth.currentUser || (await u.signInAnonymously(auth)).user;
      const col = f.collection(db, 'boards', board, 'scores'), ref = f.doc(col, user.uid);
      const old = await f.getDoc(ref);
      let best = old.exists() ? old.data().score : -1;
      try {
        if (entry.score > best) {
          await f.setDoc(ref, { name: String(entry.name).trim().slice(0, 16) || 'Survivant', score: entry.score, diff: entry.diff, end: entry.end, day: entry.day, date: entry.date, at: f.serverTimestamp() });
          best = entry.score; delete this.cache[board];
        }
      } catch (e) { if (e.code === 'permission-denied') this.sent(board, entry); throw e; }
      this.sent(board, entry);
      const n = await f.getCount(f.query(col, f.where('score', '>', best)));
      return n.data().count + 1;
    }
    sent(board, entry) { const p = LS.store.get('pending') || {}; if (p[board] && p[board].score <= entry.score) { delete p[board]; LS.store.set('pending', p); } }
    // Les scores faits hors ligne repartent à la visite suivante du classement
    async flush() { const p = LS.store.get('pending') || {}; for (const b in p) await this.push(b, p[b]).catch(() => {}); }
    async topScores(board) {
      let list;
      try {
        const c = this.cache[board];
        if (c && Date.now() - c.t < CACHE) list = c.l;
        else list = await limitTime((async () => {
          const { f, db } = await this.sdk();
          await this.flush();
          const s = await f.getDocs(f.query(f.collection(db, 'boards', board, 'scores'), f.orderBy('score', 'desc'), f.limit(10)));
          const l = s.docs.map((d) => d.data()).filter((e) => LS.data.diffs[e.diff] && LS.data.endings[e.end]);
          this.cache[board] = { t: Date.now(), l };
          return l;
        })(), 8000);
        this.ok[board] = true;
      } catch (e) { console.warn('Classement mondial :', e); this.ok[board] = false; list = await super.topScores(board); }
      const all = Object.values(this.ok).every(Boolean);
      this.label = all ? 'Classement mondial' : 'Connexion impossible : classement de cet appareil';
      this.hint = all ? 'Seul ton meilleur score compte.' : 'Réessaie plus tard, ton score sera envoyé.';
      return list;
    }
  }

  const cfg = LS.firebaseConfig;
  LS.net = cfg && cfg.apiKey ? new OnlineNet(cfg) : new LocalNet();
  LS.on('action', (a) => LS.net.sendAction(a));
})();
