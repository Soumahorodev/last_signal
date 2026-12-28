/* LAST SIGNAL — audio.js
   Tous les sons sont fabriqués par le navigateur (WebAudio) : aucun fichier à télécharger. */
(function () {
  let ac, out, amb, drone, tension, noiseBuf;
  const A = (LS.audio = { vol: 0.7, on: true });
  const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };

  A.start = () => { // doit venir d'un clic
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      amb = ac.createGain(); amb.gain.value = 0.5; amb.connect(out);
      // vent
      const w = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      w.buffer = noiseBuf; w.loop = true; wf.type = 'lowpass'; wf.frequency.value = 320; wg.gain.value = 0.09;
      lfo.frequency.value = 0.09; lg.gain.value = 160; lfo.connect(lg).connect(wf.frequency); w.connect(wf).connect(wg).connect(amb); w.start(); lfo.start();
      // nappe grave
      drone = ac.createGain(); drone.gain.value = 0.05; const df = ac.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 240; drone.connect(df).connect(amb);
      for (const f of [55, 55.4, 82.4, 110.7]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(drone); o.start(); }
      // tension : monte quand un Parasite approche
      tension = ac.createGain(); tension.gain.value = 0; tension.connect(amb);
      for (const f of [233, 246.9]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(tension); o.start(); }
      A.apply();
    } catch { ac = null; }
  };
  A.apply = () => { if (ac) out.gain.setTargetAtTime(A.on ? A.vol : 0, ac.currentTime, 0.05); };
  A.tension = (v) => { if (ac) tension.gain.setTargetAtTime(v * 0.055, ac.currentTime, 0.4); };
  A.pause = (p) => { if (ac) p ? ac.suspend() : ac.resume(); };

  const tone = (f, d, v = 0.15, type = 'sine', slide = 1, dl = 0) => {
    if (!ac || !A.on) return; const t = ac.currentTime + dl, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
    env(g, t, 0.006, d, v); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05);
  };
  const hiss = (d, v, f, q = 1, dl = 0) => {
    if (!ac || !A.on) return; const t = ac.currentTime + dl, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; env(g, t, 0.005, d, v); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + 0.05);
  };
  A.play = (n) => {
    const S = {
      ui: () => tone(640, 0.06, 0.06, 'triangle'), step: () => hiss(0.05, 0.05, 300 + Math.random() * 200, 2),
      search: () => hiss(0.09, 0.07, 1400 + Math.random() * 900, 3), loot: () => { tone(660, 0.1, 0.09, 'triangle'); tone(990, 0.16, 0.09, 'triangle', 1, 0.07); },
      rare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.1, 'sine', 1, i * 0.09)), swing: () => hiss(0.13, 0.16, 900, 0.8),
      hit: () => { hiss(0.1, 0.3, 500, 1); tone(150, 0.12, 0.2, 'square', 0.5); }, shot: () => { tone(880, 0.16, 0.14, 'sawtooth', 0.2); hiss(0.07, 0.14, 3000); },
      arc: () => { for (let i = 0; i < 5; i++) hiss(0.05, 0.25, 2600 + Math.random() * 2500, 4, i * 0.035); tone(120, 0.3, 0.2, 'sawtooth', 0.5); },
      hurt: () => { tone(190, 0.3, 0.3, 'square', 0.4); hiss(0.2, 0.25, 700); }, die: () => { tone(420, 0.4, 0.12, 'sawtooth', 0.12); hiss(0.4, 0.2, 2600, 0.6); },
      scream: () => { tone(900, 0.7, 0.1, 'sawtooth', 1.7); tone(913, 0.7, 0.1, 'sawtooth', 1.6); }, spot: () => tone(310, 0.22, 0.09, 'sawtooth', 1.35),
      heal: () => { tone(440, 0.2, 0.09); tone(554, 0.25, 0.09, 'sine', 1, 0.1); }, craft: () => { hiss(0.06, 0.2, 2400, 5); hiss(0.06, 0.2, 1900, 5, 0.14); tone(740, 0.25, 0.1, 'triangle', 1, 0.28); },
      level: () => [392, 523, 659].forEach((f, i) => tone(f, 0.4, 0.12, 'triangle', 1, i * 0.1)), door: () => { tone(70, 0.5, 0.3, 'sine', 0.7); hiss(0.4, 0.1, 400); },
      lock: () => { tone(1200, 0.08, 0.09); tone(1600, 0.2, 0.09, 'sine', 1, 0.08); }, flare: () => hiss(0.7, 0.2, 1800, 0.5), lure: () => [0, 0.2, 0.4].forEach((x) => tone(1500, 0.1, 0.08, 'square', 1, x)),
      heart: () => { tone(58, 0.14, 0.4); tone(52, 0.16, 0.3, 'sine', 1, 0.2); }, no: () => tone(170, 0.15, 0.1, 'square'),
      signal: () => { [0, 0.18, 0.36].forEach((x) => tone(1046, 0.09, 0.06, 'sine', 1, x)); hiss(0.9, 0.03, 2200, 0.7); }, end: () => [110, 165, 220, 277].forEach((f, i) => tone(f, 3, 0.12, 'triangle', 1, i * 0.25)),
    };
    if (S[n]) S[n]();
  };
})();
