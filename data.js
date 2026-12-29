/* LAST SIGNAL — data.js
   Tout le contenu du jeu : objets, recettes, zones, compétences, événements, succès, textes.
   Pour ajouter du contenu, c'est presque toujours ici qu'on travaille. */
(function () {
  const D = (LS.data = {});

  // cat : food, med, mat, tool, gear, weapon, key — w : place prise dans le sac
  D.items = {
    conserve:   { n: 'Conserve', cat: 'food', w: 1, use: { food: 32 }, d: 'Sans étiquette. Surprise garantie.' },
    barre:      { n: 'Barre énergétique', cat: 'food', w: 1, use: { food: 14, en: 12 }, d: 'Goût « fruits ». Lesquels, personne ne sait.' },
    boisson:    { n: 'Boisson', cat: 'food', w: 1, use: { food: 8, en: 20 }, d: 'Tiède, sucrée, précieuse.' },
    repas:      { n: 'Repas chaud', cat: 'food', w: 1, use: { food: 60, en: 20, hp: 5 }, d: 'Pendant dix minutes, la ville est moins vide.' },
    bandage:    { n: 'Bandage', cat: 'med', w: 1, use: { hp: 28 }, d: 'Propre, ou presque.' },
    trousse:    { n: 'Trousse de soin', cat: 'med', w: 2, use: { hp: 70 }, d: 'Le Dr Maren serait fière de toi.' },
    ferraille:  { n: 'Ferraille', cat: 'mat', w: 1, d: 'Tout peut redevenir utile.' },
    tissu:      { n: 'Tissu', cat: 'mat', w: 1, d: 'Rideaux, draps, uniformes oubliés.' },
    elec:       { n: 'Électronique', cat: 'mat', w: 1, d: 'Des circuits encore tièdes.' },
    carburant:  { n: 'Carburant', cat: 'mat', w: 1, d: 'Un fond de réservoir.' },
    residu:     { n: 'Résidu', cat: 'mat', w: 1, d: 'Ce qui reste d\'un Parasite. Ça murmure.' },
    cellule:    { n: 'Cellule', cat: 'tool', w: 0.25, d: 'Munition du Pulseur et du Lance-orage.' },
    leurre:     { n: 'Leurre sonore', cat: 'tool', w: 1, d: 'Attire les Parasites pendant 8 secondes.' },
    fusee:      { n: 'Fusée', cat: 'tool', w: 1, d: 'Une lumière que les Parasites ne supportent pas.' },
    piece:      { n: 'Pièce moteur', cat: 'key', w: 0, d: 'Pour le bateau de Nora.' },
    carte:      { n: 'Carte d\'accès', cat: 'key', w: 0, d: 'Ouvre l\'Observatoire.' },
    recepteur:  { n: 'Récepteur', cat: 'key', w: 0, d: 'Il capte le signal. Il ne capte que lui.' },
    frag1:      { n: 'Fragment : la voix', cat: 'key', w: 0, d: 'Une femme compte à rebours.' },
    frag2:      { n: 'Fragment : le rythme', cat: 'key', w: 0, d: 'Un battement. 212 000 battements.' },
    frag3:      { n: 'Fragment : le lieu', cat: 'key', w: 0, d: 'Des coordonnées. Sous tes pieds.' },
  };

  D.weapons = {
    barrefer: { n: 'Barre de fer', type: 'melee', dmg: 1, cd: 0.45, d: 'Simple. Bruyante.' },
    barre2:   { n: 'Barre renforcée', type: 'melee', dmg: 2, cd: 0.42, d: 'Repousse et sonne les Parasites.' },
    pulseur:  { n: 'Pulseur', type: 'shot', dmg: 3, cd: 0.32, cells: 1, d: 'Tire des impulsions. 1 cellule par tir.' },
    orage:    { n: 'Lance-orage', type: 'arc', dmg: 5, cd: 0.6, cells: 2, d: 'L\'éclair saute sur 4 cibles. 2 cellules.' },
  };
  D.gear = {
    pdb:    { n: 'Pied-de-biche', d: 'Ouvre la Zone industrielle et les coffres verrouillés.' },
    coupe:  { n: 'Coupe-boulons', d: 'Ouvre les grilles du Port.' },
    sac:    { n: 'Sac renforcé', d: '+12 places dans le sac.' },
    veste:  { n: 'Veste blindée', d: '30 % de dégâts en moins.' },
    lampe:  { n: 'Lampe longue portée', d: 'Un faisceau plus large et plus loin.' },
    antenne:{ n: 'Antenne de poche', d: 'Répond au signal. Ouvre la Tour VESTA.' },
  };

  // out : [type, id, quantité]
  D.recipes = [
    { id: 'bandage', need: { tissu: 2 }, out: ['item', 'bandage', 1], field: true },
    { id: 'repas', need: { conserve: 1, carburant: 1 }, out: ['item', 'repas', 1] },
    { id: 'cellule', need: { elec: 1, residu: 1 }, out: ['item', 'cellule', 6], field: true },
    { id: 'leurre', need: { elec: 1, ferraille: 1 }, out: ['item', 'leurre', 1], field: true },
    { id: 'fusee', need: { carburant: 1, tissu: 1 }, out: ['item', 'fusee', 1], field: true },
    { id: 'trousse', need: { bandage: 2, residu: 1 }, out: ['item', 'trousse', 1] },
    { id: 'barre2', need: { ferraille: 4, tissu: 1 }, out: ['weapon', 'barre2'] },
    { id: 'pdb', need: { ferraille: 4 }, out: ['gear', 'pdb'] },
    { id: 'sac', need: { tissu: 5, ferraille: 1 }, out: ['gear', 'sac'] },
    { id: 'pulseur', need: { ferraille: 4, elec: 4, residu: 2 }, out: ['weapon', 'pulseur'] },
    { id: 'lampe', need: { elec: 3, ferraille: 1, residu: 1 }, out: ['gear', 'lampe'] },
    { id: 'coupe', need: { ferraille: 6, carburant: 2 }, out: ['gear', 'coupe'] },
    { id: 'veste', need: { tissu: 5, ferraille: 5 }, out: ['gear', 'veste'] },
    { id: 'orage', need: { elec: 6, residu: 8, ferraille: 4 }, out: ['weapon', 'orage'], after: 'pulseur' },
    { id: 'antenne', need: { elec: 5, ferraille: 5, residu: 4 }, out: ['gear', 'antenne'], frags: true },
  ];

  // x, y : position sur la carte (0 à 100). travel : minutes de marche.
  D.zones = {
    terrasses: { n: 'Les Terrasses', x: 26, y: 66, danger: 1, travel: 30, floor: '#6a5a4c', street: '#46535a', wall: '#72848c',
      d: 'Des immeubles, des tables encore mises. Beaucoup à manger.', loot: { conserve: 17, barre: 8, boisson: 10, tissu: 22, ferraille: 18, elec: 5, bandage: 5 }, box: ['placard', 'frigo', 'commode'] },
    hopital: { n: 'Hôpital Saint-Ode', x: 58, y: 74, danger: 2, travel: 45, floor: '#6f8584', street: '#435157', wall: '#8b9c9e',
      d: 'Les lits sont faits. Les perfusions coulent encore.', loot: { bandage: 24, trousse: 5, tissu: 20, boisson: 12, elec: 12, barre: 8, carburant: 4, residu: 5 }, box: ['armoire', 'chariot', 'commode'] },
    industrie: { n: 'Zone industrielle', x: 82, y: 50, danger: 2, travel: 60, need: 'pdb', floor: '#5d5751', street: '#4a4a46', wall: '#7d766a',
      d: 'Les machines tournent. Personne ne les a rallumées.', loot: { ferraille: 32, elec: 18, carburant: 18, conserve: 8, tissu: 8, cellule: 6 }, box: ['caisse', 'casier', 'caisse'] },
    port: { n: 'Port d\'Ambre', x: 88, y: 84, danger: 3, travel: 75, need: 'coupe', floor: '#4e5f68', street: '#3f5059', wall: '#6d828c',
      d: 'L\'eau ne fait aucun bruit. Un seul bateau flotte.', loot: { conserve: 18, carburant: 24, ferraille: 18, tissu: 12, elec: 10, residu: 8, leurre: 4 }, box: ['caisse', 'conteneur', 'casier'] },
    observatoire: { n: 'Observatoire', x: 20, y: 24, danger: 3, travel: 75, need: 'carte', floor: '#55506c', street: '#3e4659', wall: '#787c9c',
      d: 'Le télescope ne regarde pas le ciel. Il regarde la ville.', loot: { elec: 30, residu: 14, barre: 12, boisson: 12, cellule: 10, ferraille: 10, bandage: 6 }, box: ['bureau', 'casier', 'armoire'] },
    arche: { n: 'L\'Arche', x: 46, y: 45, danger: 4, travel: 45, need: 'lettres', floor: '#3f6a69', street: '#35565a', wall: '#6fa19c', secret: true,
      d: 'Sous la ville. 212 000 respirations, au même rythme.', loot: { residu: 22, elec: 20, trousse: 10, cellule: 18, repas: 6, fusee: 8 }, box: ['capsule', 'armoire', 'capsule'] },
    tour: { n: 'Tour VESTA', x: 54, y: 18, danger: 4, travel: 60, need: 'antenne', floor: '#6b4440', street: '#4d3d3f', wall: '#a06c60',
      d: 'Le signal vient d\'ici. Il t\'appelle par ton nom.', loot: { cellule: 24, residu: 18, trousse: 10, elec: 16, barre: 10 }, box: ['casier', 'bureau', 'casier'] },
  };
  D.home = { x: 48, y: 60 };

  D.boxes = {
    placard: 'Placard', frigo: 'Frigo', commode: 'Commode', armoire: 'Armoire', chariot: 'Chariot de soins', caisse: 'Caisse', casier: 'Casier',
    conteneur: 'Conteneur', bureau: 'Bureau', capsule: 'Capsule vide', voiture: 'Voiture', coffre: 'Coffre verrouillé', sacados: 'Sac abandonné',
  };

  D.skills = {
    metab:   { b: 'Survie', n: 'Métabolisme lent', d: 'La faim avance 20 % moins vite.' },
    fouille: { b: 'Survie', n: 'Doigts agiles', d: 'Fouille 30 % plus rapide, et plus souvent deux objets.' },
    coeur:   { b: 'Survie', n: 'Cœur solide', d: '+20 de santé maximum.' },
    pas:     { b: 'Ombre', n: 'Pas de chat', d: 'Tu fais 30 % moins de bruit.' },
    souffle: { b: 'Ombre', n: 'Second souffle', d: 'Courir fatigue 25 % moins.' },
    regard:  { b: 'Ombre', n: 'Yeux de nuit', d: 'Tu vois plus loin dans le noir.' },
    eco:     { b: 'Ingénieur', n: 'Rien ne se perd', d: 'Les recettes demandent 1 matériau de moins (à partir de 3).' },
    force:   { b: 'Ingénieur', n: 'Bon réglage', d: '+1 dégât avec toutes les armes.' },
    poches:  { b: 'Ingénieur', n: 'Poches profondes', d: '+6 places dans le sac.' },
  };

  D.diffs = {
    veilleur: { n: 'Veilleur', d: 'Pour découvrir l\'histoire. Tomber te ramène au refuge.', dmg: 0.6, foes: 0.7, loot: 1.25, need: 0.8, score: 0.7 },
    survivant: { n: 'Survivant', d: 'L\'expérience prévue. Une seule vie.', dmg: 1, foes: 1, loot: 1, need: 1, score: 1 },
    cauchemar: { n: 'Cauchemar', d: 'Ils sont plus nombreux, et ils t\'attendent.', dmg: 1.5, foes: 1.5, loot: 0.75, need: 1.2, score: 1.8 },
  };

  D.dailies = [
    { id: 'nuit', n: 'Nuit sans fin', d: 'Il fait nuit toute la journée.' },
    { id: 'essaim', n: 'Essaim', d: 'Deux fois plus de Parasites, deux fois plus de résidus.' },
    { id: 'famine', n: 'Famine', d: 'La faim avance deux fois plus vite.' },
    { id: 'verre', n: 'Corps de verre', d: '50 de santé, mais +2 dégâts.' },
    { id: 'abondance', n: 'Abondance', d: 'Chaque fouille donne un objet de plus.' },
    { id: 'rapide', n: 'Mauvais rêve', d: 'Les Parasites courent 25 % plus vite.' },
  ];

  // Héritage : achats permanents avec les Ondes gagnées à chaque partie
  D.perks = {
    kit:   { n: 'Kit du veilleur', c: 40, d: 'Commence avec 2 bandages et 2 conserves.' },
    fer:   { n: 'Mémoire du fer', c: 80, d: 'Commence avec la Barre renforcée.' },
    plan:  { n: 'Carte annotée', c: 100, d: 'Trajets 25 % plus courts.' },
    nerfs: { n: 'Nerfs d\'acier', c: 120, d: '+10 de santé maximum.' },
    don:   { n: 'Fréquence amie', c: 150, d: 'Commence avec 1 point de compétence.' },
    echo:  { n: 'Écho personnel', c: 200, d: 'Deux fois plus de chances de trouver un objet rare.' },
  };

  // Objets rares : gardés pour toujours dans la collection
  D.rares = {
    montre:  ['Montre arrêtée', 'Toutes les montres de la ville disent 3 h 17.'],
    polaro:  ['Photo sans visage', 'On y voit ton manteau. Pas toi.'],
    disque:  ['Disque de K-7', 'Une chanson d\'anniversaire, chantée par un robot.'],
    cle:     ['Clé du 7e étage', 'Aucun immeuble des Terrasses n\'a de 7e étage.'],
    dessin:  ['Dessin d\'enfant', 'Un soleil, une maison, et une grande dame en fils électriques.'],
    ticket:  ['Dernier ticket', 'Métro Halden, 3 h 16. Aller simple.'],
    oeil:    ['Œil de verre', 'Il se réchauffe quand un Parasite approche.'],
    partition: ['Partition du signal', 'Quelqu\'un l\'avait écrite dix ans avant.'],
    boule:   ['Boule à neige', 'La ville en miniature. Il y a de la lumière aux fenêtres.'],
    badge:   ['Ton badge', '« Maintenance VESTA ». Avec ta photo.'],
  };

  D.radio = [
    '« … jour un. Si vous entendez ceci, ne restez pas dans la lumière. Restez à l\'écoute. »',
    '« … jour deux. Les habitants ne sont pas partis. Je répète : personne n\'est parti. »',
    '« … jour trois. Les Parasites ne sont pas des monstres. Ce sont des erreurs de copie. »',
    '« … jour quatre. Il me manque trois morceaux de ma voix. Rends-les-moi. »',
    '« … jour cinq. Mon énergie baisse. En dessous de zéro, ils cesseront de respirer. »',
    '« … jour six. Tu ne te souviens pas de moi. C\'est normal. Tu l\'as demandé. »',
    '« … jour sept. Dernier signal. À minuit, je me tais. »',
  ];

  D.letters = {
    terrasses: 'Lettre 1. « Maman, on nous dit de descendre dormir sous la ville. Une semaine, pas plus. Garde mon vélo. »',
    hopital: 'Lettre 2. « Dr Maren, vous avez refusé de dormir. Quelqu\'un doit bien veiller sur le premier réveil. »',
    industrie: 'Lettre 3. « Le générateur de l\'Arche tiendra sept jours sans maintenance. Sept. Pas un de plus. »',
    port: 'Lettre 4. « Nora, prends le bateau si je ne remonte pas. Ne m\'attends pas. — Elias »',
    observatoire: 'Lettre 5. « La tempête solaire est passée. Pourquoi VESTA ne réveille-t-elle personne ? »',
    tour: '',
    refuge: 'Lettre 6. « Je me porte volontaire pour rester éveillé. Effacez ma mémoire, je tiendrai mieux. » C\'est ton écriture.',
  };

  D.contracts = [
    { id: 'kill', t: 'Neutralise {n} Parasites', n: [3, 5, 7], k: 'kills' },
    { id: 'search', t: 'Fouille {n} endroits', n: [10, 14, 18], k: 'search' },
    { id: 'visit', t: 'Explore {n} zones aujourd\'hui', n: [2, 2, 3], k: 'visits' },
    { id: 'craft', t: 'Fabrique {n} objets', n: [2, 3, 4], k: 'crafts' },
    { id: 'quiet', t: 'Reviens d\'une zone sans être touché', n: [1, 1, 2], k: 'clean' },
    { id: 'coffre', t: 'Ouvre {n} coffre verrouillé', n: [1, 1, 2], k: 'safes' },
  ];

  D.achs = {
    pas1:    ['Premiers pas', 'Reviens vivant de ta première zone', (s) => s.stats.returns >= 1, 5],
    chasse:  ['Chasseur de bruit', 'Neutralise 10 Parasites dans une partie', (s) => s.stats.kills >= 10, 10],
    chasse2: ['Silence radio', 'Neutralise 40 Parasites dans une partie', (s) => s.stats.kills >= 40, 25],
    fouine:  ['Fouineur', 'Fouille 60 endroits dans une partie', (s) => s.stats.search >= 60, 10],
    bricole: ['Bricoleur', 'Fabrique 12 objets dans une partie', (s) => s.stats.crafts >= 12, 10],
    fantome: ['Fantôme', 'Reviens de 5 zones sans être touché', (s) => s.stats.clean >= 5, 20],
    jour4:   ['Mi-parcours', 'Atteins le jour 4', (s) => s.mode === 'story' && s.t >= 4320, 10],
    voix:    ['La voix complète', 'Réunis les trois fragments', (s) => s.flags.f1 && s.flags.f2 && s.flags.f3, 20],
    poste:   ['Courrier livré', 'Trouve les 6 lettres', (s) => Object.keys(s.letters).length >= 6, 30],
    ami:     ['Pas si seul', 'Aide Ilyas, Maren, Nora et K-7', (s) => s.npc.ilyas > 1 && s.npc.maren > 1 && s.npc.nora > 1 && s.npc.k7 > 1, 25],
    orage:   ['Météo locale', 'Fabrique le Lance-orage', (s) => !!s.arms.orage, 15],
    reveil:  ['Debout', 'Fin : Le réveil', (s) => s.over === 'reveil', 40],
    silence: ['Couper le son', 'Fin : Le silence', (s) => s.over === 'silence', 25],
    exode:   ['Le large', 'Fin : L\'exode', (s) => s.over === 'exode', 25],
    signal:  ['Dernier signal', 'Fin secrète', (s) => s.over === 'signal', 60],
    enfer:   ['Même pas peur', 'Termine une partie en Cauchemar', (s) => s.diff === 'cauchemar' && ['reveil', 'silence', 'exode', 'signal'].includes(s.over), 50],
    streak3: ['Fidèle au poste', 'Joue le défi du jour 3 jours de suite', (s, m) => m.streak >= 3, 20],
    musee:   ['Conservateur', 'Trouve 5 objets rares', (s, m) => Object.keys(m.rares).length >= 5, 30],
  };

  // Événements : e = effets { hp, food, en, xp, t (minutes), item: {id: n}, flag }
  D.events = [
    { id: 'telephone', where: 'travel', t: 'Une cabine sonne', x: 'Au carrefour, un téléphone sonne. La ligne est coupée au ras du mur.',
      c: [['Décrocher', 'Ta propre voix : « Ne prends pas à gauche. » Tu prends à droite. Tu trouves un sac.', { item: { conserve: 1, elec: 1 }, xp: 10 }], ['Passer ton chemin', 'La sonnerie te suit pendant deux rues. Tu ne dors pas mieux.', { en: -6 }]] },
    { id: 'distrib', where: 'travel', t: 'Distributeur allumé', x: 'Un distributeur brille dans une rue sans courant. Il reste deux articles.',
      c: [['Forcer la vitre', 'Le verre cède. Le bruit aussi.', { item: { barre: 2, boisson: 1 }, hp: -8 }], ['Taper le code 0317', 'L\'heure des montres arrêtées. Le distributeur te remercie.', { item: { boisson: 2 }, xp: 15 }]] },
    { id: 'chien', where: 'travel', t: 'Un chien sans ombre', x: 'Il est assis au milieu de la route, propre, calme. Il regarde ton sac.',
      c: [['Partager une conserve', 'Il mange, puis te guide vers une cave fermée de l\'intérieur.', { item: { conserve: -1, bandage: 1, tissu: 2 }, xp: 20, flag: 'chien' }, { conserve: 1 }], ['Reculer lentement', 'Il incline la tête. Quand tu clignes des yeux, il n\'est plus là.', { xp: 4 }]] },
    { id: 'pluie', where: 'travel', t: 'Pluie noire', x: 'La pluie tombe vers le haut pendant onze secondes. Tes vêtements pèsent une tonne.',
      c: [['S\'abriter une heure', 'Tu sèches dans un hall. Quelqu\'un a laissé une couverture pliée.', { t: 60, item: { tissu: 2 } }], ['Continuer', 'Tu arrives à l\'heure. Tu trembles.', { en: -12 }]] },
    { id: 'radio2', where: 'travel', t: 'Voix dans une voiture', x: 'L\'autoradio d\'une voiture sans moteur lit une liste de noms. Le tien est le dernier.',
      c: [['Écouter jusqu\'au bout', '« … présence confirmée. » La boîte à gants s\'ouvre.', { t: 25, item: { cellule: 4 }, xp: 15 }], ['Arracher la radio', 'Du bon matériel. Le silence qui suit est pire.', { item: { elec: 2 }, en: -4 }]] },
    { id: 'pont', where: 'travel', t: 'La passerelle', x: 'La route est coupée. La passerelle tient par deux câbles.',
      c: [['Passer vite', 'Elle tombe derrière toi. Tu gagnes du temps, pas de la peau.', { hp: -14, t: -15, xp: 12 }], ['Faire le tour', 'C\'est long, mais tu ramasses ce que d\'autres ont laissé.', { t: 40, item: { ferraille: 2 } }]] },
    { id: 'miroir', where: 'travel', t: 'La vitrine', x: 'Dans la vitrine, ton reflet a deux secondes de retard.',
      c: [['Lui faire signe', 'Il répond avant toi. Puis il montre le bas du mur : une cachette.', { item: { residu: 2 }, xp: 15 }], ['Casser la vitrine', 'Derrière : rien. Devant : tes phalanges.', { hp: -6, item: { ferraille: 1 } }]] },
    { id: 'gateau', where: 'travel', t: 'Un anniversaire', x: 'Une table dressée dans la rue. Le gâteau est frais. Il y a ton prénom dessus.',
      c: [['Manger une part', 'C\'est délicieux. C\'est ça qui fait peur.', { food: 30, en: 5 }], ['Emporter les bougies', 'Elles brûlent sans fondre.', { item: { fusee: 1 } }]] },
    { id: 'coup', where: 'sleep', t: 'Trois coups à la porte', x: 'Au milieu de la nuit, on frappe à la grille du refuge. Trois coups. Une pause. Trois coups.',
      c: [['Ouvrir', 'Personne. Un colis, bien emballé, avec le tampon du jour.', { item: { conserve: 2, bandage: 1 } }], ['Attendre sans bruit', 'Ça repart en traînant quelque chose. Tu dors d\'un œil.', { en: -12 }], ['Frapper trois coups', 'Une voix enfantine rit, loin. Tu te rendors, étrangement calme.', { en: 8, xp: 12 }]] },
    { id: 'reve', where: 'sleep', t: 'Le même rêve', x: 'Un tableau de commande. Tes mains savent quoi faire. Une voix dit : « Merci d\'être resté. »',
      c: [['Noter le rêve', 'Au réveil, tu as dessiné un circuit qui fonctionne.', { xp: 35 }], ['L\'oublier', 'Tu dors enfin profondément.', { en: 15 }]] },
    { id: 'fuite', where: 'sleep', t: 'Une fuite au refuge', x: 'L\'eau monte dans la station. Le coffre va être touché.',
      c: [['Réparer', 'Une nuit courte, mais tout est sauvé.', { en: -15, xp: 20 }], ['Sauver le principal', 'Tu dors. Un peu de matériel est perdu.', { item: { tissu: -2, elec: -1 } }]] },
    { id: 'lumiere', where: 'sleep', t: 'Une fenêtre allumée', x: 'En face, au quatrième étage, une lampe s\'allume. Quelqu\'un te salue.',
      c: [['Saluer aussi', 'La lampe clignote. En morse : MERCI.', { xp: 20, en: 4 }], ['Aller voir', 'L\'appartement est vide et chaud. Le café coule encore.', { t: 60, item: { boisson: 2, barre: 1 } }]] },
  ];

  D.endings = {
    reveil: { n: 'Le réveil', b: 900, x: ['Tu rends sa voix à VESTA. Pour la première fois depuis sept jours, elle se tait pour écouter.', 'Sous la ville, une respiration change de rythme. Puis deux. Puis 212 000.', 'À l\'aube, une femme sort du métro, éblouie, et te demande quel jour on est.', 'Tu ne sais pas quoi répondre. Alors tu souris.'] },
    silence: { n: 'Le silence', b: 500, x: ['Tu arraches les câbles. Le signal s\'arrête au milieu d\'un mot.', 'Dans les rues, les Parasites tombent en poussière.', 'La ville est à toi, et elle est vraiment vide.', 'Plus tard, en creusant, tu comprendras ce que tu as éteint.'] },
    exode: { n: 'L\'exode', b: 600, x: ['Le moteur tousse, puis chante. Nora ne se retourne pas.', 'Derrière vous, la tour clignote. Trois courts. Trois longs. Trois courts.', '« Tu veux qu\'on revienne ? » demande-t-elle, le deuxième jour.', 'Tu regardes le récepteur. Il ne capte plus rien. C\'est bien ce qui t\'empêche de dormir.'] },
    signal: { n: 'Dernier signal', b: 1500, x: ['Tu te souviens. La maintenance. Le volontaire. L\'effacement que tu avais demandé.', 'VESTA n\'a jamais eu peur de les réveiller. Elle avait peur de les réveiller seule.', 'Tu poses ta main sur le noyau et tu prêtes ta voix : « Ici la ville. Tout va bien. Vous pouvez remonter. »', 'Chaque année, à 3 h 17, toutes les radios de la ville se taisent une minute. Pour toi.'] },
    huitieme: { n: 'Le huitième jour', b: 200, x: ['Minuit. Le signal s\'arrête.', 'Tu as survécu sept jours. Tu n\'as pas trouvé d\'où il venait.', 'Au matin, le récepteur grésille. Une voix nouvelle, très proche, compte à partir de un.', 'C\'est la tienne.'] },
    mort: { n: 'Signal perdu', b: 0, x: ['Le froid monte, sans douleur.', 'Quelque part, une radio ajoute un nom à sa liste.'] },
    defi: { n: 'Défi terminé', b: 0, x: ['Minuit. La ville garde ton score, et demain elle aura changé.'] },
  };
})();
