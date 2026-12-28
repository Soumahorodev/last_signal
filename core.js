/* LAST SIGNAL — core.js
   Outils communs : espace de noms LS, hasard reproductible, bus d'événements, stockage. */
(function () {
  const LS = (window.LS = {});
  LS.VERSION = 1;

  // --- hasard reproductible (même graine = même ville) ---
  LS.hash = (s) => {
    let h = 2166136261;
    for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return h >>> 0;
  };
  LS.rng = (seed) => {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
    f.pick = (l) => l[Math.floor(f() * l.length)];
    f.chance = (p) => f() < p;
    f.weighted = (o) => {
      const e = Object.entries(o);
      let r = f() * e.reduce((n, x) => n + x[1], 0);
      for (const [k, w] of e) if ((r -= w) < 0) return k;
      return e[0][0];
    };
    f.shuffle = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    return f;
  };
  LS.rand = LS.rng((Date.now() ^ (Math.random() * 1e9)) >>> 0);

  // --- petites fonctions ---
  LS.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  LS.lerp = (a, b, t) => a + (b - a) * t;
  LS.esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  LS.today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  LS.reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  // --- bus d'événements : les modules se parlent sans se connaître ---
  const subs = {};
  LS.on = (n, f) => { (subs[n] = subs[n] || []).push(f); };
  LS.emit = (n, d) => { for (const f of subs[n] || []) f(d); };

  // --- stockage (le jeu marche aussi si le navigateur le refuse) ---
  const mem = {};
  LS.store = {
    get(k) { try { const v = localStorage.getItem('lastsignal.' + k); return v ? JSON.parse(v) : null; } catch { return mem[k] || null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem('lastsignal.' + k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { delete mem[k]; try { localStorage.removeItem('lastsignal.' + k); } catch {} },
  };
})();
