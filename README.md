# Formica

**[Jouer à Formica dans le navigateur](https://zeynzer.github.io/Formica/public/)**

![Formica en jeu](apercu.jpg)

Jeu 3D en français pour navigateur récent avec WebGL 2. La version prête à héberger est dans `public/`. Servez ce dossier par HTTPS pour l’installation et la mise en cache hors ligne. Conservez le même domaine pour retrouver la progression. La sauvegarde reste dans le stockage local du navigateur.

## Jouer

- Sur téléphone, faites glisser le joystick à gauche pour marcher et le décor pour orienter la caméra. Le bouton de course active ou désactive le sprint.
- Touchez la main pour rejoindre la ressource la plus proche et la récolter. Les feuilles et le nectar réapparaissent au bout de 32 secondes.
- Touchez la pelle pour rejoindre le nid et ouvrir la première galerie. Chaque galerie coûte trois feuilles. Sous terre, orientez la caméra vers une paroi et touchez la pelle. Si cette direction est déjà ouverte, la fourmi sélectionne un côté libre de la salle.
- Touchez **Colonie** dans une galerie vide pour bâtir une nurserie, une champignonnière ou une réserve de nectar. Les ouvrières et les bâtiments produisent des ressources toutes les 20 secondes en jeu. Le niveau augmente les récoltes et accélère le creusement.
- Le bouton de carte montre le plan du nid. Sous terre, le bouton en forme de nid permet de retourner à la surface.
- Au clavier, utilisez les flèches, ZQSD ou WASD, Maj pour courir, E pour récolter ou sortir, Espace pour creuser et M pour afficher la carte. Faites glisser la souris pour regarder autour de vous.
- Pour améliorer les performances, sélectionnez la qualité Éco dans les réglages.

## Développement

Le dossier public inclut le jeu compilé. Pour le tester sans recompilation, lancez `python -m http.server 3000 --directory public` puis ouvrez http://localhost:3000/.

Pour modifier les sources, installez Node 22+ puis exécutez `npm ci` et `npm run build`. Changez la version du cache dans `public/sw.js` lors de la publication d’une mise à jour. Pour lancer le test de progression, démarrez le serveur puis utilisez `npm test` avec Chromium disponible dans /usr/bin/chromium. Le test avance manuellement l’animation et désactive les dessins intermédiaires.

Le décor, les fourmis et leurs animations sont générés en JavaScript. Les scripts Python de génération des textures et icônes utilisent NumPy, SciPy et Pillow. Les images sont déjà incluses. Three.js et la police Nunito Sans sont accompagnés de leurs licences dans le dossier public.

Pour vérifier le premier appui tactile en temps réel, utilisez `node live.cjs` pendant que le serveur fonctionne.
