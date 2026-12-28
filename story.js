/* LAST SIGNAL — story.js
   Personnages, dialogues, événements et choix de fin. */
(function () {
  const G = LS.game, D = LS.data, U = LS.ui, St = (LS.story = {});
  const NAMES = { ilyas: ['Ilyas', 'Ancien opérateur radio'], maren: ['Dr Maren', 'Médecin, éveillée par choix'], nora: ['Nora', 'Capitaine sans équipage'], k7: ['K-7', 'Robot facteur, 11 ans de retard'], vesta: ['VESTA', 'La voix du signal'] };

  // Chaque personnage : selon l'état, un texte et des choix. do() renvoie la réponse affichée ensuite.
  const T = {
    ilyas(S) {
      const c = [];
      if (S.npc.ilyas < 2) c.push({ t: 'Donner 3 pièces d\'électronique', sub: `Tu en as ${G.have('elec')}`, off: G.have('elec') < 3, do: () => { LS.act('npc', { id: 'ilyas', need: { elec: 3 }, lvl: 2 }); LS.act('gain', { item: 'leurre', n: 2 }); LS.act('letter', { id: 'refuge' }); return 'Ses mains tremblent, puis se calment. « Voilà. Avec ça, je peux filtrer le bruit. Tiens, deux leurres. Et… ceci était dans la poche de ta veste quand je t\'ai trouvé. J\'aurais dû te le dire plus tôt. » C\'est une lettre. C\'est ton écriture.'; } });
      c.push({ t: 'Où sont passés les gens ?', do: () => (S.flags.f3 ? '« Sous nos pieds. Je crois que je l\'ai toujours su. On ne quitte pas une ville sans faire de bruit. »' : '« Un soir, tout le monde. Le lendemain, personne. Et pas une valise dans la rue. Tu trouves ça normal, toi ? »') });
      c.push({ t: 'Un conseil ?', do: () => LS.rand.pick(['« Ils entendent la course avant de voir la lumière. Marche. »', '« Les coffres verrouillés, avec un pied-de-biche. C\'est là qu\'on cachait ce qui comptait. »', '« Un leurre, une porte, et tu passes de l\'autre côté. Je faisais ça à ton âge. Avec des chiens. »', '« Garde toujours une fusée. Ils ont horreur du rouge. »', '« Braque ta lampe sur eux. Ça ne les tue pas, mais ça les ralentit. »']) });
      return [S.npc.ilyas > 1 ? '« Je t\'entends sur toutes les fréquences, petit. Reviens entier. »' : '« Tu dormais sur le quai. J\'ai failli te laisser. Il me manque trois composants pour nettoyer le signal. Tu m\'aides ? »', c];
    },
    maren(S) {
      const c = [];
      if (S.npc.maren < 2) c.push({ t: 'Donner 3 bandages et 1 résidu', sub: `Bandages ${G.have('bandage')}, résidus ${G.have('residu')}`, off: G.have('bandage') < 3 || G.have('residu') < 1, do: () => { LS.act('npc', { id: 'maren', need: { bandage: 3, residu: 1 }, lvl: 2 }); LS.act('key', { id: 'carte' }); LS.act('gain', { item: 'trousse', n: 1 }); return '« Regarde. » Sous le microscope, le résidu dessine un visage. « Ce sont des souvenirs mal copiés. Pas des monstres. » Elle te tend une carte. « L\'Observatoire. Va voir ce qu\'il regarde. »'; } });
      else if (S.healDay !== G.day()) c.push({ t: 'Se faire soigner', sub: 'Une fois par jour', do: () => { S.healDay = G.day(); LS.act('choose', { e: { hp: 60 } }); return '« Ne bouge pas. Tu as de la chance, j\'ai fait mes études avant la fin du monde. »'; } });
      c.push({ t: 'Pourquoi restez-vous ici ?', do: () => '« Parce qu\'ils vont se réveiller, un jour. Et la première chose qu\'on veut, en se réveillant, c\'est voir quelqu\'un. »' });
      return [S.npc.maren > 1 ? '« Toujours vivant. Mon meilleur patient. Mon seul patient. »' : '« Ne crie pas, ils adorent ça. Je suis le docteur Maren. Apporte-moi trois bandages et un résidu de ces choses. J\'ai une théorie, et peut-être une clé pour toi. »', c];
    },
    nora(S) {
      const c = [], ok = S.flags.piece && G.have('carburant') >= 4;
      if (S.npc.nora < 2) c.push({ t: 'Donner la pièce moteur et 4 carburants', sub: `Pièce : ${S.flags.piece ? 'oui' : 'non'}, carburant ${G.have('carburant')}`, off: !ok, do: () => { LS.act('npc', { id: 'nora', need: { piece: 1, carburant: 4 }, lvl: 2 }); return 'Le moteur tousse, crache, puis ronronne. Elle rit pour la première fois. « Quand tu veux. Mais une fois au large, je ne fais pas demi-tour. »'; } });
      else c.push({ t: 'Partir avec Nora', sub: 'Termine l\'histoire', do: () => { St.ending('exode'); return null; } });
      c.push({ t: 'Et le signal ?', do: () => (S.letters.port ? '« Elias est monté à la tour. J\'ai attendu. J\'attends encore, je crois. »' : '« Un signal, ça veut dire viens. Moi, quand on m\'appelle comme ça, je pars dans l\'autre sens. »') });
      return [S.npc.nora > 1 ? '« Le bateau est prêt. La mer aussi. Et toi ? »' : '« Un humain ! Bien. Il me faut une pièce moteur, il y en a en zone industrielle, et quatre bidons. En échange, une place à bord. »', c];
    },
    k7(S) {
      const c = [];
      if (S.npc.k7 < 2) c.push({ t: 'Réparer K-7', sub: `Électronique ${G.have('elec')}/2, ferraille ${G.have('ferraille')}/2`, off: G.have('elec') < 2 || G.have('ferraille') < 2, do: () => { LS.act('npc', { id: 'k7', need: { elec: 2, ferraille: 2 }, lvl: 2 }); return '« BRAS GAUCHE : OK. MORAL : OK. Je livrerai au refuge chaque matin. C\'est mon travail. C\'est aussi, je crois, mon plaisir. »'; } });
      c.push({ t: 'Montrer les lettres', sub: `${G.nLetters()} sur 6`, do: () => { const n = G.nLetters(); if (!n) return '« Aucune lettre. Cherchez dans les immeubles. Les gens écrivent toujours avant de partir. »'; if (n < 6) { const q = Object.keys(D.letters).filter((k) => D.letters[k] && !S.letters[k]).map((k) => (k === 'refuge' ? 'chez Ilyas' : D.zones[k].n)); return '« Courrier incomplet. Il en manque ' + (6 - n) + '. Derniers expéditeurs connus : ' + q.join(', ') + '. »'; } return S.npc.k7 > 1 ? '« Six lettres. Une seule adresse : L\'ARCHE, SOUS LA PLACE. Je vous ouvre le passage. Nous sommes attendus depuis longtemps. » Un nouveau lieu apparaît sur ta carte.' : '« Six lettres ! Une seule adresse ! Je vous y conduirais volontiers. Il me faudrait un bras. »'; } });
      c.push({ t: 'Tu n\'as pas peur, ici ?', do: () => '« J\'ai peur que personne n\'ouvre la porte. Le reste est de la distribution. »' });
      return [S.npc.k7 > 1 ? '« BONJOUR. Aucun colis pour vous. Je vérifie. Aucun. Je peux vérifier encore ? »' : '« BONJOUR. Tournée interrompue. Bras gauche manquant. 6 plis en retard. Pouvez-vous signer ici ? »', c];
    },
  };

  let cur = null;
  const show = (id, text, choices) => { cur = { id, choices }; U.open(`<div class="who">${U.portrait(id)}<div><h2>${NAMES[id][0]}</h2><span class="dim s">${NAMES[id][1]}</span></div></div><p>${LS.esc(text)}</p>${choices.map((c, i) => `<button class="b ch" data-a="say" data-v="${i}" ${c.off ? 'disabled' : ''}>${c.t}${c.sub ? `<small>${c.sub}</small>` : ''}</button>`).join('')}${id === 'vesta' ? '' : U.btn('close', 'Partir', '', 'x')}`, { lock: id === 'vesta', onClose: () => { if (U.mode === 'hub') U.hub(); } }); };
  St.talk = (id) => { const S = LS.S; if (!S.npc[id]) LS.act('npc', { id, lvl: 1 }); const [t, c] = T[id](S); show(id, t, c); };
  U.do.say = (i) => { const c = cur.choices[i]; if (!c || c.off) return; const r = c.do(); if (r === null || !LS.S || LS.S.over) return; const [, n] = cur.id === 'vesta' ? [0, []] : T[cur.id](LS.S); show(cur.id, r, n); };
  LS.on('talk', St.talk);

  // ---------- intro ----------
  St.intro = () => U.note({ t: 'Station Halden, 7 h', x: 'Tu te réveilles sur un quai de métro, dans une veste qui n\'est pas la tienne. Dehors, la ville est allumée, propre, et vide. Ta montre est arrêtée à 3 h 17.', then: () => U.note({ t: 'Un vieil homme', x: '« Ah. Vivant. Je suis Ilyas. Il y a une voix à la radio depuis cette nuit. Elle dit que dans sept jours, elle s\'arrête. Et elle dit ton nom. Va aux Terrasses, trouve un récepteur. Marche, ne cours pas : ils entendent tout. »', then: () => { U.do.zone('terrasses'); U.do.but(); } }) });

  // ---------- événements ----------
  St.event = (where, then) => {
    const e = LS.act('pickEvent', { where }); if (!e) return then(); St.ev = { e, then };
    U.open(`<h2>${e.t}</h2><p>${LS.esc(e.x)}</p>${e.c.map((c, i) => { const n = c[3], off = n && Object.entries(n).some(([k, v]) => (LS.S.bag[k] || 0) < v); return `<button class="b ch" data-a="evt" data-v="${i}" ${off ? 'disabled' : ''}>${c[0]}${off ? '<small>Il te manque quelque chose</small>' : ''}</button>`; }).join('')}`, { lock: 1 });
  };
  U.do.evt = (i) => { const { e, then } = St.ev, c = e.c[i]; LS.act('choose', { e: c[2] }); if (LS.S.over) return; U.open(`<h2>${e.t}</h2><p>${LS.esc(c[1])}</p><p class="sig s">${G.fx(c[2])}</p>${U.btn('close', 'Continuer', '', 'go')}`, { lock: 1, onClose: then }); };

  // ---------- la tour ----------
  LS.on('core', () => {
    const S = LS.S, n = ['r1', 'r2', 'r3'].filter((k) => S.flags[k]).length;
    if (n < 3) return show('vesta', `« Tu es revenu. Je t'entends, mais tu ne m'entends pas encore. Active mes relais. Il en reste ${3 - n}. »`, [{ t: 'D\'accord', do: () => { U.close(); return null; } }]);
    LS.act('flag', { id: 'core' });
    show('vesta', S.flags.truth ? '« Tu as vu l\'Arche. Alors tu sais. Ils dorment depuis trop longtemps, et j\'ai peur de les réveiller seule. Ma voix les effraie. La tienne, non. »' : '« Merci pour ma voix. Sous la ville, 212 000 personnes dorment. Je les ai mises à l\'abri. Mon énergie s\'éteint ce soir. Dis-moi ce que je dois faire. »', [
      { t: 'Réveille-les.', sub: 'Lui rendre les trois fragments', do: () => { St.ending('reveil'); return null; } },
      { t: 'Arracher les câbles.', sub: 'Couper le signal et les Parasites avec', do: () => { St.ending('silence'); return null; } },
      ...(S.flags.truth ? [{ t: 'Prends ma voix.', sub: 'Tu te souviens, maintenant', do: () => { St.ending('signal'); return null; } }] : []),
      { t: 'Pas encore.', do: () => { U.close(); return null; } },
    ]);
  });
  LS.on('arche', () => { const first = !LS.S.flags.truth; LS.act('flag', { id: 'truth' }); if (first) LS.act('choose', { e: { xp: 120 } }); U.note({ t: 'Le registre de l\'Arche', x: '« Volontaire à l\'éveil : toi. Fonction : maintenance de VESTA. Durée : jusqu\'au réveil. Note : a demandé l\'effacement de sa mémoire, pour ne pas les réveiller trop tôt par solitude. » En dessous, d\'une main différente : « Tu avais promis de revenir me parler. — V. »' }); });
  St.ending = (id) => { U.close(); LS.world.on = false; LS.act('finish', { end: id }); };
})();
