# Et si une cantine préparait juste assez ?

Une expérience complète sur un monde synthétique : même calendrier, cinq politiques, quantités conservées, résultats exécutés. Le moteur est partagé avec la scène du site et peut être rejoué image par image pour une vidéo.

## Reproduire sans compte ni dépendance

Avec Node.js 22 ou plus, depuis la racine du dépôt :

```sh
node experiments/cantines/run.mjs
node --test experiments/cantines/engine.test.mjs
node experiments/cantines/run.mjs --check
```

Le premier programme recrée les résultats, le deuxième vérifie le moteur et le troisième compare chaque sortie aux fichiers conservés. Aucun appel réseau, abonnement, modèle distant ou secret n'est nécessaire. Les imports fonctionnent aussi dans le navigateur.

Fichiers à conserver ensemble pour une archive autonome : ce dossier et `lab/public/simulations/cantines-engine.mjs`, avec la même arborescence.

## Lire l'expérience

1. `protocol.md` définit les règles et choix fixés avant le calcul.
2. `calendar.csv` contient les 220 journées synthétiques, avec leur période.
3. `predictions.csv` contient les cinq politiques sur les mêmes 60 journées de test.
4. `results-summary.md` présente les résultats et les sensibilités.
5. `summary.json` fournit les chiffres compacts à réutiliser dans l'article.
6. `results.json` contient le résultat complet, y compris les étapes d'apprentissage et de calibration.
7. `manifest.json` identifie le moteur et le protocole par leur empreinte SHA-256.

## Le petit monde

Le générateur produit entre 180 et 220 réservations par jour. Il tire aussi des sorties annoncées : aucune, 24 ou 36 personnes. Le jour de la semaine influence les présences. Une variation et quelques événements non annoncés complètent la journée. Ces règles sont inventées pour rendre l'expérience lisible ; aucun nombre ne décrit une cantine française réelle.

Le générateur connaît le futur parce qu'il fabrique le monde. Le modèle n'a pas accès à ces mécanismes cachés : sa fonction `features(day)` ne lit que les réservations, le jour et les sorties annoncées. La présence finale devient disponible après le service.

La première politique prépare autant de repas que de réservations. La deuxième utilise le taux de présence global des 120 jours passés. La troisième applique un taux de présence propre au jour de semaine, après retrait des sorties annoncées. Elle sert de référence simple et contextualisée.

La quatrième ajuste réellement une régression par moindres carrés. Les coefficients sont appris sur 120 services. Le modèle cherche une combinaison des réservations, des sorties et des jours qui approche les présences passées. Le générateur étant lui-même proche d'une relation linéaire, ce test lui est favorable : il ne constitue pas une démonstration de supériorité générale de l'IA.

La cinquième conserve exactement cette prévision et ajoute une marge. On observe les erreurs sur 40 journées suivantes, indépendantes de l'ajustement ; le 80e centile des écarts `présence − prévision` devient une réserve arrondie au supérieur, jamais négative. Le coefficient et la marge restent ensuite fixes pour les 60 dernières journées.

Une réserve de niveau 80 % est ici un choix pédagogique lié à un coût conventionnel : un manque vaut quatre unités, un surplus en vaut une. Ce n'est ni une garantie que 80 % des services seront sans manque, ni une recommandation opérationnelle. Le choix peut même perdre sur ce coût dans la période de test ; les résultats sont conservés tels quels.

## Les quantités racontent quoi ?

```js
const served = Math.min(prepared, attendance);
const leftovers = prepared - served;
const shortages = attendance - served;
```

Une portion préparée est soit servie, soit non servie. Une demande est soit couverte par le stock initial, soit non couverte. Nous ne simulons ni la cuisine de secours, ni les réassorts, ni la conservation, ni les retours d'assiette. **Surplus ne signifie pas déchet pesé ; manque ne signifie pas enfant privé de déjeuner.**

Il n'existe pas de politique « gagnante » pour toutes les préférences : la réserve fait diminuer les manques en augmentant les surplus. L'article doit montrer les deux, et conserver la règle simple contextualisée dans la comparaison.

## API partagée

```js
import {
  runExperiment, settleMeal, serviceState,
} from '/simulations/cantines-engine.mjs';

const experiment = runExperiment({ seed: 20261130, margin: 0, shock: 0 });
const strategy = experiment.strategies.find(s => s.id === 'prudente');
const day = strategy.days[12];
const replay = serviceState(day, 0.5);
```

- `seed` : entier de 0 à 2^32 − 1. Même graine, même monde.
- `margin` : de 0 à 40 portions ajoutées à la réserve calibrée, uniquement pour `prudente`.
- `shock` : de −100 à 100 convives ajoutés au 13e jour de test. Cette information n'entre jamais dans la prévision. Un choc positif peut représenter des convives non inscrits, et dépasser les réservations.
- `strategies` : tableau d'objets `{id,label,days,totals}` ; identifiants `reservations`, `moyenne`, `contexte`, `regression`, `prudente`.
- Chaque journée porte `day` (numéro global, 1–220), `dayIndex` (0–219), `testIndex` (0–59), `reservations`, `announcedOuting`, `attendance`, `prediction`, `reserve`, `prepared`, `served`, `leftovers`, `shortages`.
- `totals` porte les sommes, `daysWithShortage`, `mae` de prévision de fréquentation et `conventionalCost`. Pour la politique prudente, la MAE est celle de la régression avant ajout de la réserve.
- `serviceState(day, progress)` avec `progress` entre 0 et 1 produit `{arrived,served,waitingForBackup,remaining,progress}` sans horloge, effet secondaire ni hasard supplémentaire. En vidéo, passer `frame / durationInFrames` donne le même état qu'au même moment de l'article.
- `models.regression.coefficients` correspond dans l'ordre à `models.regression.featureNames` ; `models.calibratedReserve` donne les portions de base ajoutées par la politique prudente.

## Passer au terrain

Les données ouvertes de ma cantine documentent les établissements et les déclarations de campagne ; elles ne remplacent pas un journal quotidien de réservations, présences, préparation, réassort et déchets de l'établissement étudié. Un essai réel demanderait ce journal, l'heure à laquelle chaque information était connue et des quantités comparables.

Sources de contexte, pas données du générateur :

- [Réutiliser les données ma cantine](https://documentation.ma-cantine.agriculture.gouv.fr/fr/article/reutiliser-les-donnees-ma-cantine-1qndam2/).
- [Évaluation de lutte contre le gaspillage](https://documentation.ma-cantine.agriculture.gouv.fr/fr/article/realiser-son-evaluation-de-lutte-contre-le-gaspillage-1nh362x/).

Les hypothèses numériques et le moteur sont détaillés dans le protocole et le code. Aucune licence nouvelle n'est attribuée par ce dossier.
