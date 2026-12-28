# LAST SIGNAL

Jeu de survie et d'exploration en temps réel, dans le navigateur. HTML, CSS et JavaScript seulement : aucune installation, rien à payer. Le classement mondial utilise Firebase (offre gratuite Spark).

**Pour jouer tout de suite :** double-clique sur `index.html`.

## Mettre le jeu en ligne gratuitement

Tu mets toujours en ligne le dossier entier (`index.html`, `css`, `js`).

### Option 1 : Netlify Drop (le plus simple)

1. Dézippe le dossier.
2. Ouvre https://app.netlify.com/drop
3. Glisse le dossier `lastsignal` dans la page. Un lien public s'affiche.
4. Crée un compte gratuit quand Netlify le propose, sinon le lien peut expirer.

### Option 2 : GitHub Pages

1. Crée un dépôt **public**, par exemple `last-signal`.
2. « Add file », puis « Upload files » : dépose le **contenu** du dossier et valide.
3. « Settings », puis « Pages » : source « Deploy from a branch », branche `main`, dossier `/ (root)`.
4. Attends quelques minutes : `https://TON-NOM.github.io/last-signal/`

### Option 3 : ton propre site Firebase

1. Copie le dossier dans le dossier publié par ton site, sous le nom `lastsignal`.
2. Lance `firebase deploy --only hosting --project TON-PROJET`
3. Le jeu est sur `https://ton-site.com/lastsignal/`

## Commandes

| Action | Ordinateur | Téléphone |
|---|---|---|
| Bouger | ZQSD, WASD ou flèches | Glisser le pouce |
| Courir (bruyant) | Maj | Glisser plus loin |
| Viser, attaquer | Souris et clic, ou Espace | Bouton Attaque (vise seul) |
| Fouiller, parler, prendre | E ou clic droit | Agir |
| Lampe | F | Lampe |
| Changer d'arme | R | Toucher l'arme |
| Objets rapides | 1, 2, 3, 4 | Toucher l'objet |
| Sac, pause | I, Échap | Sac, Pause |

## Les fichiers

| Fichier | Rôle |
|---|---|
| `js/data.js` | **Tout le contenu** : objets, armes, recettes, zones, événements, succès, fins |
| `js/state.js` | Les règles et la sauvegarde. Tout passe par `LS.act('action', données)` |
| `js/mapgen.js` | Fabrique et dessine le plan des zones |
| `js/figure.js` | Les personnages animés (marche, course, coups) |
| `js/world.js` | Le temps réel : déplacements, lumière, Parasites, combat, fouille |
| `js/ui.js` | Les écrans et les fenêtres |
| `js/story.js` | Personnages, dialogues, choix de fin |
| `js/scene.js` | Le décor animé du titre et des fins |
| `js/audio.js` | Les sons, fabriqués par le navigateur |
| `js/firebase-config.js` | La config du projet Firebase `last-signal` |
| `js/net.js` | Le classement mondial, et la prise pour le multijoueur |
| `js/main.js` | La boucle de jeu et les commandes |

## Ajouter du contenu

Dans `js/data.js` :

- **Un événement** : copie un bloc de `events` et change les textes et les effets.
- **Une recette** : ajoute une ligne à `recipes`.
- **Une zone** : ajoute un bloc à `zones` (position, danger, couleurs, butin). Son plan se fabrique tout seul.
- **La difficulté** : `diffs`.

## Classement et multijoueur

Le classement est mondial (Firestore) : un tableau « Histoire » et un par défi du jour, avec le meilleur score de chaque joueur. Il n'y a pas de faux joueurs. Sans connexion, le jeu montre le classement de l'appareil et envoie le score plus tard.

Côté Firebase, il faut la connexion **anonyme** activée et les règles du fichier `firestore.rules` publiées. Pour revenir au classement de l'appareil, vide `apiKey` dans `js/firebase-config.js`.

Pour le multijoueur, `LS.net` (dans `js/net.js`) a déjà deux fonctions à remplir :

- `sendAction(action)` : reçoit chaque action du joueur.
- `sendPosition(position)` : reçoit la position en ville.

Pour jouer à plusieurs, il restera à écrire le serveur et à dessiner les autres joueurs dans `world.js`. La carte dépend d'une graine (`seed`) : deux joueurs avec la même graine ont la même ville.

Attention : un score calculé dans le navigateur peut être truqué. Les règles bloquent les valeurs impossibles, pas un faux score crédible. Pour un vrai concours, un serveur doit le vérifier.

## Sauvegarde

Automatique, dans le navigateur. Effacer les données du site efface la partie. Dans Réglages, un code permet de passer sur un autre appareil.
