# Formica

**[Jouer à Formica dans le navigateur](https://zeynzer.github.io/Formica/public/)**

![Formica en jeu](apercu.jpg)

Jeu 3D en français pour navigateur récent avec WebGL 2. La version prête à héberger est dans `public/`. Servez ce dossier par HTTPS pour l’installation et la mise en cache hors ligne. Conservez le même domaine pour retrouver la progression. La sauvegarde reste dans le stockage local du navigateur.

## Creuser

- **Touchez la terre** pour en retirer un petit volume devant vous. Maintenez le doigt pour continuer au même endroit. En glissant, vous orientez la caméra. Pincez pour zoomer et touchez deux fois pour recentrer.
- **Maintenez la pelle** pour creuser en avançant. Glissez le pouce à gauche ou à droite pour tourner la caméra et la fourmi. Poussez vers le haut pour relever la vue et creuser en montée, vers le bas pour descendre. Plus vous écartez le pouce, plus la direction change vite. Revenez au centre pour garder la pente choisie et relâchez pour arrêter.
- **Avec les deux pouces**, choisissez votre direction de déplacement à gauche et orientez la caméra avec la pelle à droite. Vous pouvez relâcher un joystick tout en gardant le contrôle de l’autre.
- **Appuyez brièvement sur la pelle** pour creuser en continu. Touchez **Pause** pour arrêter. Une fois à l'arrêt, marchez dans un ancien tunnel et repartez dans une autre direction pour créer une branche.
- **Réglez la pente** avec le curseur. Vers la gauche, la fourmi descend jusqu’à la verticale. Vers la droite, elle remonte. Touchez **À plat** pour repartir à l’horizontale. Le bouton de largeur alterne entre trois diamètres.
- Le creusement est gratuit. Vous pouvez partir de la clairière ou rejoindre la reine en touchant le repère du nid. Au-delà des limites de la clairière, le jeu maintient une couche de terre au-dessus des galeries.
- En perçant une poche d’air, vous pouvez tomber dans un réseau naturel. Chaque découverte rapporte six unités de nectar. Touchez le bouton du nid pour revenir à la surface, ou choisissez un passage sur la carte.

## Caméra et carte du nid

![Carte du réseau avec les chantiers et la position du joueur](carte.jpg)

- Réglez le recul avec **−** et **+**, la molette ou deux doigts. La cible entre les deux boutons recentre la caméra sans changer le zoom. Les parois entre la caméra et la fourmi sont coupées à l’écran sans creuser le terrain.
- Touchez la carte ou appuyez sur **M**. La flèche bleue indique votre position et la direction de la vue. Les passages orange sont creusés par les ouvrières et les cavités turquoise sont celles que vous avez découvertes. Les passages secrets restent cachés jusqu’à votre arrivée.
- Choisissez **Relief**, **Dessus** ou **Profil**. Glissez pour déplacer la carte, pincez pour agrandir et touchez **Ma position** pour vous retrouver. Touchez une galerie puis **Rejoindre** pour y aller à pied.

## Développer la colonie

- Touchez la main pour récolter la ressource la plus proche. Les feuilles et le nectar réapparaissent au bout de 32 secondes. La récolte au passage est disponible dans les réglages.
- Pour bâtir, arrêtez-vous à plus de 2,4 cm de profondeur, à distance de la reine et des cultures. Touchez **Aménager** pour installer une nurserie, une champignonnière ou une réserve. Le bâtiment se place dans le volume que vous avez creusé.
- Une terrassière part de la chambre de la reine. Dans **Colonie → Équipe**, vous pouvez la mettre en pause ou affecter jusqu’à trois terrassières, à raison d’une par groupe de cinq. Chacune parcourt 24 cm par mission. Touchez **Prolonger les galeries terminées** pour continuer depuis le bout des galeries. Elles creusent pendant que vous jouez et continuent de participer à la récolte.
- Dans **Colonie → Équipe**, répartissez vos groupes de cinq ouvrières. Les ressources sont produites toutes les 20 secondes en jeu. Dans **Évolution**, augmentez le rendement de chaque récolte, accélérez le creusement ou choisissez une carapace.
- Au clavier, utilisez ZQSD ou WASD pour marcher, Maj pour courir, E pour récolter ou sortir, Espace pour creuser ou arrêter, F pour changer la largeur et les flèches haut et bas pour régler la pente pendant le creusement. M ouvre la carte et R recentre la caméra.
- Les réglages permettent de masquer l’interface pour une photo, de figer la lumière du matin et d’ajuster la sensibilité de la caméra. La qualité **Haute** active la profondeur de champ, les ombres dynamiques et les rayons de soleil filtrés par le feuillage. **Auto** adapte la résolution aux performances. **Éco** allège le rendu.

## Développement

Le dossier public inclut le jeu compilé. Pour le tester sans recompilation, lancez `python -m http.server 3000 --directory public` puis ouvrez http://localhost:3000/.

Pour modifier les sources, installez Node 22+ puis exécutez `npm ci` et `npm run build`. Changez la version du cache dans `public/sw.js` lors de la publication d’une mise à jour. Pour lancer le test de progression, démarrez le serveur puis utilisez `npm test` avec Chromium disponible dans /usr/bin/chromium. Le test avance manuellement l’animation et désactive les dessins intermédiaires.

Le décor, les fourmis et leurs animations sont générés en JavaScript. Les scripts Python de génération des textures et icônes utilisent NumPy, SciPy et Pillow. Les images sont déjà incluses. Three.js et la police Nunito Sans sont accompagnés de leurs licences dans le dossier public.

Pour vérifier le premier appui tactile en temps réel, utilisez `node live.cjs` pendant que le serveur fonctionne.

Les tests de géométrie et de migration se lancent avec `node earth.test.js`. Pour tester les interactions tactiles sur le serveur local, utilisez `node touch.cjs` puis `node dual.cjs` pour les gestes simultanés.
