# Et si une cantine préparait juste assez ?

Une expérience reproductible et une scène 3D interactive pour comprendre le compromis entre préparer trop de repas et manquer de portions. **Toutes les journées sont synthétiques. Aucun résultat de ce dossier n'est une mesure d'efficacité dans une cantine réelle.**

La même expérience alimente les chiffres de l'article, les commandes du navigateur et le replay visuel. Elle compare cinq stratégies sur les mêmes 60 journées de test, après 120 journées d'apprentissage et 40 de calibration. Les paramètres n'ont pas été choisis pour embellir les résultats du test.

## Recalculer l'expérience, sans installation

Il faut Node.js 22 ou plus. Depuis ce dossier `cantines-simulation` :

```sh
node experiments/cantines/run.mjs
node --test experiments/cantines/engine.test.mjs
node experiments/cantines/run.mjs --check
```

Ces trois commandes fonctionnent **sans `npm install`, sans accès réseau, sans compte et sans clé**. La première recrée les fichiers de résultats ; la deuxième vérifie notamment la conservation des quantités et la séparation des périodes ; la dernière vérifie que les sorties sont identiques aux fichiers conservés.

Le moteur est dans `lab/public/simulations/cantines-engine.mjs`. Il n'utilise aucune bibliothèque externe.

## Ouvrir la simulation 3D

Toujours depuis ce dossier :

```sh
npm ci
npm run dev
```

L'installation télécharge uniquement les bibliothèques du fichier verrouillé `package-lock.json`. Le navigateur s'ouvre sur **http://127.0.0.1:4186/viewer.html**. Si le port est déjà utilisé, Vite indique l'adresse retenue dans le terminal.

Vous pouvez choisir la stratégie et la journée, ajouter une marge de préparation ou un événement imprévu, puis jouer le service ou déplacer le curseur. Les silhouettes racontent la scène ; elles ne constituent pas un décompte des convives. Les compteurs sont les quantités exactes du moteur.

Pour construire une version statique :

```sh
npm run build
npm run preview
```

Le résultat est dans `dist/`. La prévisualisation s'ouvre sur **http://127.0.0.1:4187/viewer.html**. Servez ce dossier avec un serveur HTTP ; ouvrir directement le fichier par `file://` ne permet pas de charger correctement les modules. La version construite ne dépend d'aucun service payant ni d'un CDN.

Si WebGL n'est pas disponible, l'illustration de remplacement reste présente et les commandes et calculs fonctionnent. La réduction des mouvements conserve une vue arrêtée, avec lecture manuelle possible.

## Rejouer une image précise

Ouvrez `viewer.html?capture=1` pour empêcher la lecture automatique. L'API suivante est disponible dans la console du navigateur après chargement :

```js
window.cantineReplay.setConfig({
  strategy: 'prudente',
  dayIndex: 0,
  margin: 0,
  shock: 0,
  seed: 20261130,
});

window.cantineReplay.seek(8);             // état absolu à la seconde 8
window.cantineReplay.renderFrame(240, 30); // même état, image 240 à 30 i/s
window.cantineReplay.getState();          // état calculé et options de lecture
window.cantineReplay.getExperiment();     // calendrier, modèles et résultats
```

La séquence dure 18 secondes : 0–2 s avant le service, 2–16 s pour les arrivées, 16–18 s pour examiner le résultat. Le compteur d'arrivées évolue selon `clamp((temps - 2) / 14, 0, 1)`. Les objets et les nombres se recalent à partir du temps absolu ; aucune nouvelle journée n'est tirée au hasard à chaque image.

L'option `?mode=scene&capture=1` masque l'introduction et le pied de page pour cadrer la scène. Une capture vidéo peut ensuite piloter `renderFrame` image par image. **Ce dossier fournit le replay exécutable ; il ne contient pas de voix off, de MP4 ni de film finalisé.**

La scène isolée peut aussi être importée :

```js
import { createCantineScene } from './lab/simulations/cantine-scene.js';

const scene = createCantineScene(document.querySelector('#scene'));
scene.render({ time: 18, prepared: 160, attendance: 185 });
// 160 servis, 25 demandes non couvertes par le stock initial, aucun reste.
scene.resize();  // après un changement de taille du conteneur
scene.dispose(); // libérer les ressources quand la scène est retirée
```

Le conteneur doit avoir une largeur et une hauteur non nulles. La scène ne crée aucune boucle de lecture autonome : l'hôte choisit quand appeler `render`.

## Lire les résultats et les hypothèses

- [Protocole](experiments/cantines/protocol.md) : règles du monde et hypothèses.
- [Résultats exécutés](experiments/cantines/results-summary.md) : comparaisons et sensibilités.
- [Documentation du moteur](experiments/cantines/README.md) : entrées, sorties et limites.
- [Calendrier synthétique](experiments/cantines/calendar.csv) et [prévisions](experiments/cantines/predictions.csv).
- [Résumé JSON](experiments/cantines/summary.json), [résultat complet](experiments/cantines/results.json) et [empreintes de reproduction](experiments/cantines/manifest.json).
- [Exemple de tutoriel](experiments/cantines/tutorial-example.mjs).

Les données du générateur favorisent une relation approximativement linéaire : ce test n'établit pas une supériorité générale de l'IA. La règle simple qui utilise le jour et les sorties annoncées reste dans la comparaison. Ajouter une réserve réduit certains manques mais augmente les surplus ; les deux conséquences restent visibles.

Les surplus sont des portions initialement préparées et non servies, **pas des kilos de déchets mesurés**. Les manques sont des demandes que le stock initial ne couvre pas, **pas une observation d'enfants privés de déjeuner**. Le modèle ne représente pas encore les préparations complémentaires, réassorts, possibilités de conservation ou retours d'assiette.

## Origine des éléments visuels

La géométrie du décor et des personnages a été construite pour cette expérience avec Three.js. L'illustration de remplacement provient de l'article GenerativSchool ; elle ne constitue pas une photographie de terrain. Les polices locales IBM Plex Sans et Barlow sont accompagnées de leurs licences OFL dans `lab/public/assets/fonts/editorial/`.

Ce dossier n'attribue aucune nouvelle licence au code ou à l'illustration de la publication. Les bibliothèques conservent leurs licences respectives. Aucun secret, compte fournisseur ou référence personnelle n'est requis.
