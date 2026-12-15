# Formica

**[Jouer à Formica dans le navigateur](https://zeynzer.github.io/Formica/public/)**

![Formica en jeu](apercu.jpg)

Jeu 3D en français pour navigateur récent avec WebGL 2. La version prête à héberger est dans `public/`. Servez ce dossier par HTTPS pour l’installation et la mise en cache hors ligne. Conservez le même domaine pour retrouver la progression. La sauvegarde reste dans le stockage local du navigateur.

## Jouer

- Sur téléphone, faites glisser le joystick pour marcher et le décor pour orienter la caméra. Pincez pour zoomer et touchez deux fois le décor pour recentrer la vue. La caméra adapte sa hauteur dans la rampe et les passages étroits.
- Touchez la main pour rejoindre la ressource la plus proche et la récolter. Les feuilles et le nectar réapparaissent au bout de 32 secondes. La récolte au passage est disponible dans les réglages.
- Pour commencer, touchez la pelle ou marchez dans l’entrée. La fourmi descend la pente vers la chambre de la reine. Pour ouvrir une galerie, visez une paroi et touchez **Creuser**. Si la direction est déjà ouverte, la fourmi sélectionne un côté libre de la salle.
- Chaque galerie coûte trois feuilles au début du chantier. La fourmi avance à mesure que la terre se dégage. Utilisez **Pause** ou bougez le joystick pour interrompre le travail. **Reprendre** permet de poursuivre le même chantier sans repayer.
- Dans une galerie vide, touchez **Aménager** pour bâtir une nurserie, une champignonnière ou une réserve de nectar. Dans **Colonie → Équipe**, répartissez vos groupes de cinq ouvrières. Les ressources sont produites toutes les 20 secondes en jeu. Dans **Évolution**, augmentez le rendement de chaque récolte, accélérez le creusement ou choisissez une carapace.
- Touchez une salle sur la carte pour la rejoindre à pied. Le bouton du nid ramène la fourmi à la clairière par les galeries et la pente.
- Au clavier, utilisez les flèches, ZQSD ou WASD, Maj pour courir, E pour récolter ou sortir, Espace pour creuser ou interrompre le chantier, M pour la carte et R pour recentrer la vue. La molette règle le zoom.
- Les réglages permettent de masquer l’interface pour une photo, de figer la lumière du matin et d’ajuster la sensibilité de la caméra. La qualité **Haute** active les effets de profondeur et de lumière. **Auto** adapte la résolution aux performances. **Éco** allège le rendu.

## Développement

Le dossier public inclut le jeu compilé. Pour le tester sans recompilation, lancez `python -m http.server 3000 --directory public` puis ouvrez http://localhost:3000/.

Pour modifier les sources, installez Node 22+ puis exécutez `npm ci` et `npm run build`. Changez la version du cache dans `public/sw.js` lors de la publication d’une mise à jour. Pour lancer le test de progression, démarrez le serveur puis utilisez `npm test` avec Chromium disponible dans /usr/bin/chromium. Le test avance manuellement l’animation et désactive les dessins intermédiaires.

Le décor, les fourmis et leurs animations sont générés en JavaScript. Les scripts Python de génération des textures et icônes utilisent NumPy, SciPy et Pillow. Les images sont déjà incluses. Three.js et la police Nunito Sans sont accompagnés de leurs licences dans le dossier public.

Pour vérifier le premier appui tactile en temps réel, utilisez `node live.cjs` pendant que le serveur fonctionne.
