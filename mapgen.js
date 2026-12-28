/* LAST SIGNAL — mapgen.js
   Fabrique le plan d'une zone à partir d'une graine, puis le dessine une seule fois sur une grande image.
   Cases : 0 rue, 1 mur, 2 sol intérieur, 3 obstacle bas (bloque les pas, pas la lumière). */
(function () {
  const T = (LS.T = 48);

  LS.genMap = (zoneId, seed) => {
    const z = LS.data.zones[zoneId], r = LS.rng(LS.hash(seed + ':' + zoneId)), tower = zoneId === 'tour' || zoneId === 'arche';
    const cols = tower ? 3 : 4, rows = 3, cw = 12, ch = 11, W = cols * cw + 3, H = rows * ch + 4;
    const g = new Uint8Array(W * H), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 1 : g[y * W + x]), set = (x, y, v) => { g[y * W + x] = v; };
    for (let x = 0; x < W; x++) set(x, 0, 1), set(x, H - 1, 1); for (let y = 0; y < H; y++) set(0, y, 1), set(W - 1, y, 1);
    const M = { zone: zoneId, W, H, g, at, conts: [], lamps: [], props: [], rooms: [], spawn: { x: Math.floor(W / 2), y: H - 3 } };

    // immeubles
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const ox = 2 + i * cw, oy = 2 + j * ch;
      if (!tower && r() < 0.13 && !(j === 0)) { M.props.push({ k: 'arbre', x: ox + 5, y: oy + 4 }, { k: 'arbre', x: ox + 8, y: oy + 6 }); set(ox + 5, oy + 4, 3); set(ox + 8, oy + 6, 3); if (r() < 0.7) M.conts.push({ x: ox + 3, y: oy + 6, k: 'sacados' }), set(ox + 3, oy + 6, 3); continue; }
      const bw = r.int(8, 10), bh = r.int(7, 8), bx = ox + r.int(0, 10 - bw), by = oy + r.int(0, 8 - bh);
      for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) set(x, y, x === bx || y === by || x === bx + bw - 1 || y === by + bh - 1 ? 1 : 2);
      const doors = [], sides = r.shuffle([0, 1, 2, 3]).slice(0, r() < 0.75 ? 2 : 3);
      for (const s of sides) {
        const d = s < 2 ? { x: bx + r.int(2, bw - 4), y: s ? by + bh - 1 : by, h: 1 } : { x: s === 2 ? bx : bx + bw - 1, y: by + r.int(2, bh - 4), h: 0 };
        set(d.x, d.y, 2); d.h ? set(d.x + 1, d.y, 2) : set(d.x, d.y + 1, 2); doors.push(d);
      }
      if (bw >= 9 && r() < 0.65) { const wx = bx + Math.floor(bw / 2), gap = by + r.int(2, bh - 4); if (!doors.some((d) => d.h && (d.x === wx || d.x + 1 === wx))) for (let y = by + 1; y < by + bh - 1; y++) if (y !== gap && y !== gap + 1) set(wx, y, 1); }
      M.rooms.push({ x: bx, y: by, w: bw, h: bh });
      const near = (x, y) => doors.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 3 || Math.abs(d.x + d.h - x) + Math.abs(d.y + 1 - d.h - y) < 3);
      const spots = []; for (let y = by + 1; y < by + bh - 1; y++) for (let x = bx + 1; x < bx + bw - 1; x++) if (at(x, y) === 2 && !near(x, y) && [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes(1)) spots.push([x, y]);
      let n = r.int(2, 3); for (const [x, y] of r.shuffle(spots)) { if (!n) break; if ([at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes(3)) continue; n--; set(x, y, 3); M.conts.push({ x, y, k: r.pick(z.box), face: at(x, y - 1) === 1 ? 0 : at(x, y + 1) === 1 ? 2 : at(x - 1, y) === 1 ? 3 : 1 }); }
      if (r() < 0.75) M.lamps.push({ x: (bx + bw / 2) * T, y: (by + bh / 2) * T, r: 150 + r() * 60, c: r() < 0.3 ? 'chaud' : 'froid', f: r() < 0.45, p: r() * 9 });
    }
    // un ou deux coffres verrouillés
    const inside = M.conts.filter((c) => c.k !== 'sacados'); for (const c of r.shuffle(inside).slice(0, z.danger >= 3 ? 2 : 1)) c.k = 'coffre', (c.safe = true);
    // voitures et réverbères
    if (!tower) for (let k = 0; k < 10; k++) {
      const x = r.int(2, W - 4), y = r.int(2, H - 4); if (Math.hypot(x - M.spawn.x, y - M.spawn.y) < 5) continue;
      const free = (a, b) => at(a, b) === 0, ok = free(x, y) && free(x + 1, y) && free(x, y - 1) && free(x + 1, y - 1) && free(x, y + 1) && free(x + 1, y + 1) && free(x - 1, y) && free(x + 2, y); if (!ok) continue;
      set(x, y, 3); set(x + 1, y, 3); M.conts.push({ x, y, k: 'voiture', w: 2, c: r.pick(['#7d3b34', '#3d5a66', '#87805f', '#55565e']) });
    }
    for (let k = 0; k < 9; k++) { const x = r.int(2, W - 3), y = r.int(2, H - 3); if (at(x, y) === 0) M.lamps.push({ x: (x + 0.5) * T, y: (y + 0.5) * T, r: 190, c: 'rue', f: r() < 0.5, p: r() * 9 }); }
    M.lamps.push({ x: (M.spawn.x + 0.5) * T, y: (M.spawn.y + 0.5) * T, r: 230, c: 'sortie', p: 0 });

    // tout doit être atteignable depuis l'entrée
    const flood = () => { const s = new Uint8Array(W * H), q = [M.spawn.y * W + M.spawn.x]; s[q[0]] = 1; while (q.length) { const c = q.pop(); for (const d of [1, -1, W, -W]) { const n = c + d; if (!s[n] && (g[n] === 0 || g[n] === 2)) { s[n] = 1; q.push(n); } } } return s; };
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (at(M.spawn.x + dx, M.spawn.y + dy) !== 0) set(M.spawn.x + dx, M.spawn.y + dy, 0);
    M.reach = flood();
    const ok = (x, y) => x > 0 && y > 0 && x < W && y < H && M.reach[y * W + x];
    M.conts = M.conts.filter((c) => (at(c.x, c.y) === 3) && (ok(c.x - 1, c.y) || ok(c.x + (c.w || 1), c.y) || ok(c.x, c.y - 1) || ok(c.x, c.y + 1)));
    M.conts.forEach((c, i) => (c.i = i));

    // points d'intérêt : un par immeuble, les plus loin de l'entrée d'abord
    const spots = M.rooms.map((b) => { for (let k = 0; k < 60; k++) { const x = r.int(b.x + 1, b.x + b.w - 2), y = r.int(b.y + 1, b.y + b.h - 2); if (at(x, y) === 2 && M.reach[y * W + x]) return { x, y, d: Math.hypot(x - M.spawn.x, y - M.spawn.y) }; } return null; }).filter(Boolean).sort((a, b) => b.d - a.d);
    M.spots = spots;
    return M;
  };

  // ---------- dessin du décor (une fois) ----------
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => LS.clamp(Math.round(v * k), 0, 255); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  LS.paintMap = (M) => {
    const z = LS.data.zones[M.zone], cv = document.createElement('canvas'), c = cv.getContext('2d'), r = LS.rng(LS.hash('paint' + M.zone)); cv.width = M.W * T; cv.height = M.H * T;
    for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
      const v = M.at(x, y), X = x * T, Y = y * T; let inn = v === 2; if (v === 3) inn = M.rooms.some((b) => x > b.x && y > b.y && x < b.x + b.w - 1 && y < b.y + b.h - 1); if (v === 1) continue;
      if (inn) {
        c.fillStyle = shade(z.floor, 0.92 + ((x + y) % 2) * 0.1 + r() * 0.05); c.fillRect(X, Y, T, T);
        c.strokeStyle = 'rgba(0,0,0,.13)'; c.strokeRect(X + 0.5, Y + 0.5, T, T); if (r() < 0.1) { c.fillStyle = 'rgba(20,14,10,.2)'; c.beginPath(); c.ellipse(X + r() * T, Y + r() * T, 6 + r() * 16, 4 + r() * 9, r() * 3, 0, 7); c.fill(); }
      } else {
        const side = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => M.at(x + a, y + b) === 1);
        c.fillStyle = shade(z.street, side ? 1.32 : 0.95 + r() * 0.07); c.fillRect(X, Y, T, T);
        if (side) { c.strokeStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(X + 0.5, Y); c.lineTo(X + 0.5, Y + T); c.moveTo(X, Y + 0.5); c.lineTo(X + T, Y + 0.5); c.stroke(); }
        else { for (let k = 0; k < 7; k++) { c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; c.fillRect(X + r() * T, Y + r() * T, 2, 2); } if (r() < 0.05) { c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1.5; c.beginPath(); let a = X + r() * T, b = Y + r() * T; c.moveTo(a, b); for (let k = 0; k < 4; k++) c.lineTo((a += (r() - 0.5) * 40), (b += (r() - 0.5) * 40)); c.stroke(); c.lineWidth = 1; } if (r() < 0.035) { c.fillStyle = 'rgba(190,215,225,.12)'; c.beginPath(); c.ellipse(X + T / 2, Y + T / 2, 30, 17, r() * 3, 0, 7); c.fill(); } }
      }
      if (r() < 0.06) { c.save(); c.translate(X + r() * T, Y + r() * T); c.rotate(r() * 6); c.fillStyle = r() < 0.5 ? 'rgba(225,215,195,.35)' : 'rgba(150,90,60,.3)'; c.fillRect(-5, -3, 10, 7); c.restore(); }
    }
    // ombres portées puis murs
    c.fillStyle = 'rgba(0,0,0,.34)'; for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) if (M.at(x, y) === 1 && M.at(x, y + 1) !== 1) c.fillRect(x * T + 5, (y + 1) * T, T, 17);
    for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) if (M.at(x, y) === 1) {
      const X = x * T, Y = y * T, open = M.at(x, y + 1) !== 1; c.fillStyle = shade(z.wall, 1.02 + r() * 0.05); c.fillRect(X, Y, T, T);
      c.fillStyle = 'rgba(255,255,255,.16)'; if (M.at(x, y - 1) !== 1) c.fillRect(X, Y, T, 3); if (M.at(x - 1, y) !== 1) c.fillRect(X, Y, 3, T);
      c.fillStyle = 'rgba(0,0,0,.25)'; if (M.at(x + 1, y) !== 1) c.fillRect(X + T - 3, Y, 3, T);
      if (open) { c.fillStyle = shade(z.wall, 0.5); c.fillRect(X, Y + T - 19, T, 19); if (r() < 0.24) { c.fillStyle = 'rgba(255,190,130,.75)'; c.fillRect(X + 15, Y + T - 15, 18, 10); c.fillStyle = shade(z.wall, 0.4); c.fillRect(X + 23, Y + T - 15, 2, 10); } }
    }
    for (const p of M.props) { const X = (p.x + 0.5) * T, Y = (p.y + 0.5) * T; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X + 7, Y + 9, 40, 33, 0, 0, 7); c.fill(); for (const [q, k] of [[38, '#24342f'], [29, '#31473d'], [17, '#41594a']]) { c.fillStyle = k; c.beginPath(); for (let a = 0; a < 6.3; a += 0.5) c.lineTo(X + Math.cos(a) * q * (0.85 + r() * 0.25) - (38 - q) * 0.3, Y + Math.sin(a) * q * (0.85 + r() * 0.25) - (38 - q) * 0.3); c.fill(); } }
    for (const o of M.conts) LS.paintBox(c, o);
    return cv;
  };

  LS.paintBox = (c, o) => {
    const X = o.x * T, Y = o.y * T, B = (x, y, w, h, f, rd = 3) => { c.fillStyle = f; c.beginPath(); c.roundRect(X + x, Y + y, w, h, rd); c.fill(); };
    if (o.k === 'voiture') { B(3, 8, 94, 40, 'rgba(0,0,0,.4)', 12); B(1, 3, 94, 40, o.c, 11); B(1, 3, 94, 13, 'rgba(255,255,255,.12)', 11); B(24, 7, 48, 32, '#17232a', 7); B(33, 8, 29, 30, o.c, 4); B(90, 8, 5, 8, '#e9d9b4', 2); B(90, 30, 5, 8, '#e9d9b4', 2); B(1, 8, 4, 8, '#92352b', 2); B(1, 30, 4, 8, '#92352b', 2); return; }
    B(7, 10, 38, 36, 'rgba(0,0,0,.38)');
    const K = {
      placard: () => { B(4, 4, 40, 38, '#8b6a48'); B(6, 6, 17, 34, '#a17d57'); B(25, 6, 17, 34, '#a17d57'); B(20, 21, 2, 6, '#ddd'); B(26, 21, 2, 6, '#ddd'); }, frigo: () => { B(6, 3, 36, 40, '#c9d3d3', 5); B(8, 5, 32, 12, '#e2e8e6', 3); B(8, 19, 32, 22, '#dbe2e0', 3); B(35, 8, 2, 7, '#77878a'); },
      commode: () => { B(3, 6, 42, 35, '#7a4f3b'); for (const y of [9, 20, 31]) { B(6, y, 36, 8, '#935f47', 2); B(22, y + 3, 5, 2, '#e4c99b'); } }, armoire: () => { B(5, 3, 38, 40, '#9fb4b5'); B(7, 5, 16, 36, '#b9cccb'); B(25, 5, 16, 36, '#b9cccb'); B(30, 11, 6, 2, '#d6584a'); B(32, 9, 2, 6, '#d6584a'); },
      chariot: () => { B(3, 9, 42, 28, '#a9babb', 5); B(6, 12, 36, 22, '#d5dfdd', 3); B(10, 15, 9, 7, '#d6584a', 2); B(23, 16, 13, 5, '#6f9da5', 2); B(12, 26, 18, 4, '#fff', 2); }, caisse: () => { B(4, 5, 40, 37, '#7c6238'); for (const x of [7, 17, 27, 36]) B(x, 7, 7, 33, '#997a48', 1); B(4, 20, 40, 5, '#644d2b', 1); },
      casier: () => { B(4, 3, 40, 40, '#4f6a77'); for (const x of [6, 19, 32]) { B(x, 5, 11, 36, '#62808f', 2); B(x + 3, 9, 5, 1.5, '#28363d'); B(x + 3, 12, 5, 1.5, '#28363d'); } }, conteneur: () => { B(1, 4, 46, 39, '#a2553c', 2); for (let x = 5; x < 45; x += 6) B(x, 6, 3, 35, '#85432e', 0); },
      bureau: () => { B(2, 10, 44, 28, '#6a5a78'); B(4, 12, 40, 24, '#7f6e90'); B(13, 13, 21, 13, '#15202a', 2); B(15, 15, 17, 9, '#3f8f96', 1); B(15, 29, 17, 4, '#cfc7d8', 1); }, capsule: () => { B(4, 3, 40, 41, '#2d5554', 16); B(9, 7, 30, 33, '#8ed3ca', 13); B(14, 10, 8, 24, 'rgba(255,255,255,.4)', 5); },
      coffre: () => { B(3, 5, 42, 37, '#3c4248', 5); B(6, 8, 36, 31, '#5a646c', 4); c.strokeStyle = '#ffb27a'; c.lineWidth = 3; c.beginPath(); c.arc(X + 24, Y + 23, 8, 0, 7); c.stroke(); c.lineWidth = 1; B(23, 13, 2, 20, '#ffb27a'); }, sacados: () => { B(9, 8, 30, 34, '#5d6b3f', 11); B(13, 22, 22, 17, '#78894f', 5); B(18, 4, 12, 6, '#3f4a2b', 3); B(21, 27, 6, 3, '#dcd6b0'); },
    }; (K[o.k] || K.caisse)();
  };
})();
