/* LAST SIGNAL — figure.js
   Dessine un personnage debout et animé : marche, course, coup, peur. Utilisé par le joueur, les habitants et les Parasites.
   o : a (direction), t (phase de marche), w (0 arrêté, 1 marche, 1.5 course), swing (0 à 1), lamp, tool, reach (bras tendus), search */
(function () {
  const limb = (c, x1, y1, x2, y2, x3, y3, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.stroke(); };
  LS.LOOK = {
    joueur: { skin: '#8a5a3e', hair: '#1d1310', top: '#dd6a42', top2: '#b04e31', leg: '#2c3a44', shoe: '#11191d', bag: '#5a4a33' },
    maren: { skin: '#7c4a35', hair: '#1d1310', top: '#eef3f0', top2: '#c3d0cd', leg: '#4d7a80', shoe: '#e6e6e0', coat: 1, bun: 1 },
    nora: { skin: '#c98f66', hair: '#6d2f19', top: '#dba53f', top2: '#ad7c27', leg: '#34465a', shoe: '#3b2a20', long: 1, cap: '#27343a' },
    parasite: { skin: '#cfc4ef', hair: '#6d5fa3', top: '#8576bd', top2: '#5d5090', leg: '#484071', shoe: '#332d55' },
  };
  LS.figure = (c, L, o) => {
    const cx = Math.cos(o.a), sy = Math.sin(o.a), back = sy < -0.45, side = Math.abs(cx) > 0.8, f = cx < 0 ? -1 : 1, w = o.w || 0, ph = o.t || 0, st = Math.sin(ph), ct = Math.cos(ph), run = w > 1.2;
    const bob = w ? -Math.abs(ct) * (run ? 3.6 : 2.2) : Math.sin((o.idle || 0) * 2.2) * 0.7, lean = w ? cx * (run ? 5 : 2) : 0, duck = o.search ? 9 : 0, hipY = -21 + bob + duck * 0.5, shY = -40 + bob + duck, S = Math.min(1.5, w);
    // jambes : elles s'ouvrent dans le sens de la marche, le genou plie
    const leg = (k, s) => { const fx = cx * s * 9.5 * S, fy = sy * s * 5 * S, up = Math.max(0, k * ct) * (run ? 9 : 5.5) * (w ? 1 : 0), hx = (side ? 1.5 : 4.2) * k, kx = hx + fx * 0.5 + cx * up * 0.7; limb(c, hx, hipY, kx, hipY * 0.5 - up * 0.45, hx + fx, fy - up, 6.6, k > 0 ? L.leg : LS.tone(L.leg, 0.78)); c.fillStyle = L.shoe; c.beginPath(); c.ellipse(hx + fx + cx * 3, fy - up + 0.5, 5.4, 3.3, 0, 0, 7); c.fill(); };
    leg(-1, -st); leg(1, st);
    const wide = side ? 8 : 11.5, tx = lean * 0.6;
    const arm = (k, front) => { // k = -1 lampe, 1 arme
      const sx = tx + (side ? 0 : k * wide * 0.9) * (back ? -1 : 1), y = shY + 4; let hx, hy; const dir = side ? 0 : (back ? -1 : 1) * k * 3;
      if (o.reach) { hx = sx + cx * 19 + dir; hy = y + 5 + sy * 7 + Math.sin(ph * 1.3 + k) * 3; } else if (o.search) { hx = sx + cx * 12; hy = y + 13 + Math.sin((o.idle || 0) * 17 + k * 1.6) * 4; }
      else if (k < 0 && o.lamp !== undefined) { hx = sx + cx * 14 + dir; hy = y + 9 + sy * 6; } else if (k > 0 && o.swing > 0) { const q = o.a + LS.lerp(1.5, -1.5, o.swing); hx = sx + Math.cos(q) * 17; hy = y + 3 + Math.sin(q) * 11; } else if (k > 0 && o.gun) { hx = sx + cx * 16; hy = y + 7 + sy * 7; }
      else { const s = -k * st * S; hx = sx + cx * s * 10 + k * (side ? 0 : 3); hy = y + 16 - Math.abs(s) * 4 + sy * s * 4; }
      const ex = (sx + hx) / 2 + (side ? -f * 2.5 : k * 3 * (back ? -1 : 1)), ey = (y + hy) / 2 + 3; limb(c, sx, y, ex, ey, hx, hy, 5.8, front ? L.top : L.top2);
      if (k > 0 && o.tool) { const q = o.swing > 0 ? o.a + LS.lerp(1.7, -1.7, o.swing) : o.gun ? o.a : side ? -1.1 * f - (f < 0 ? Math.PI * 0 : 0) : -1.2, len = o.gun ? 17 : 27, qx = o.swing > 0 || o.gun ? Math.cos(q) : f * 0.55, qy = o.swing > 0 || o.gun ? Math.sin(q) * 0.75 : -0.8; c.strokeStyle = '#121a1e'; c.lineWidth = o.gun ? 8 : 5.5; c.beginPath(); c.moveTo(hx - qx * 4, hy - qy * 4); c.lineTo(hx + qx * len, hy + qy * len); c.stroke(); c.strokeStyle = o.tool; c.lineWidth = o.gun ? 5 : 3.2; c.stroke(); }
      if (k < 0 && o.lamp !== undefined && !o.search) { c.strokeStyle = '#222c31'; c.lineWidth = 6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + cx * 8, hy + sy * 6); c.stroke(); c.fillStyle = o.lamp ? '#fff4d8' : '#6b7678'; c.beginPath(); c.arc(hx + cx * 10, hy + sy * 7.5, 3.4, 0, 7); c.fill(); }
      c.fillStyle = L.skin; c.beginPath(); c.arc(hx, hy, 3.1, 0, 7); c.fill();
    };
    const first = back ? 1 : -1; if (back) { arm(1); arm(-1); } else if (side) arm(-f);
    if (L.long && !back) { c.fillStyle = L.hair; c.beginPath(); c.roundRect(tx - 9 - (side ? f * 2.5 : 0), shY - 14, 18, 21, 7); c.fill(); }
    // buste
    c.fillStyle = L.top2; c.beginPath(); c.roundRect(tx - wide, shY, wide * 2, hipY - shY + (L.coat ? 11 : 4), 6); c.fill(); c.fillStyle = L.top; c.beginPath(); c.roundRect(tx - wide + (cx < -0.3 ? 0 : 1.5), shY, wide * 2 - 3, hipY - shY + (L.coat ? 10 : 2), 6); c.fill();
    if (!back && !side) { c.strokeStyle = L.top2; c.lineWidth = 1.6; c.beginPath(); c.moveTo(tx + cx * 5, shY + 5); c.lineTo(tx + cx * 5, hipY + (L.coat ? 9 : 1)); c.stroke(); }
    if (L.bag) { c.fillStyle = L.bag; if (back) { c.beginPath(); c.roundRect(tx - 8.5, shY + 2, 17, 18, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(tx - 6, shY + 10, 12, 2); } else if (side) { c.beginPath(); c.roundRect(tx - f * 8 - (f > 0 ? 7 : 0), shY + 3, 7, 17, 3); c.fill(); } else { c.fillRect(tx - 8, shY + 1, 2.6, 13); c.fillRect(tx + 5.4, shY + 1, 2.6, 13); } }
    // tête
    const hx = tx + lean * 0.5 + cx * 1.5, hy = shY - 8 + sy * 1.2; c.fillStyle = L.skin; c.fillRect(hx - 2.6, hy + 5, 5.2, 6);
    c.fillStyle = L.skin; c.beginPath(); c.ellipse(hx, hy, 8, 9, 0, 0, 7); c.fill(); c.fillStyle = L.hair;
    if (back) { c.beginPath(); c.ellipse(hx, hy - 0.5, 8.6, 9.3, 0, 0, 7); c.fill(); } else { c.beginPath(); c.ellipse(hx - cx * 1.4, hy - 3.4, 8.7, 6.6, 0, Math.PI, 0); c.fill(); if (side) { c.beginPath(); c.ellipse(hx - f * 4.6, hy - 1.4, 4.6, 7.4, 0, 0, 7); c.fill(); }
      const ey = hy + 1.2 + sy, bl = !o.eye && Math.sin((o.idle || 0) * 1.3) > 0.985 ? 0.4 : 1.7; c.fillStyle = o.eye || '#150c09'; for (const k of side ? [1] : [-1, 1]) { c.beginPath(); c.ellipse(hx + cx * 3.6 + k * (side ? f * 1 : 3.1), ey, 1.5, bl, 0, 0, 7); c.fill(); } if (o.mouth) { c.fillStyle = '#140d26'; c.beginPath(); c.ellipse(hx + cx * 3, hy + 5.5, 3, o.mouth, 0, 0, 7); c.fill(); } }
    if (L.long && back) { c.fillStyle = L.hair; c.beginPath(); c.roundRect(hx - 9, hy - 5, 18, 21, 7); c.fill(); }
    if (L.bun) { c.fillStyle = L.hair; c.beginPath(); c.arc(hx - cx * 3, hy - 10, 4.6, 0, 7); c.fill(); } if (L.cap) { c.fillStyle = L.cap; c.beginPath(); c.ellipse(hx, hy - 4.5, 9, 6, 0, Math.PI, 0); c.fill(); c.fillRect(hx - 9 + (f < 0 ? -4 : 0), hy - 5.5, 22, 2.6); }
    if (!back) { if (side) arm(f, 1); else { arm(-1, 1); arm(1, 1); } }
  };
  LS.tone = (h, k) => { const n = parseInt(h.slice(1), 16); return `rgb(${((n >> 16) * k) | 0},${(((n >> 8) & 255) * k) | 0},${((n & 255) * k) | 0})`; };
})();
