# Protocole du pilote cantines

Fixé le 30 novembre 2026 avant l'exécution des résultats ci-joints. Il s'agit d'un protocole de travail interne, pas d'un préenregistrement indépendant.

## Question

Dans une cantine synthétique, comment préparer moins de portions inutilisées sans augmenter excessivement les repas manquant au stock initial ? Une meilleure estimation de la fréquentation suffit-elle à choisir la bonne quantité ?

## Monde et informations

- 220 services consécutifs fictifs ; chaque semaine comporte cinq services.
- Entre 180 et 220 réservations par service. Des sorties annoncées retirent parfois 24 ou 36 convives possibles.
- Le nombre de présences dépend des réservations, des sorties annoncées, du jour et d'une variation aléatoire. Des événements non annoncés peuvent aussi le modifier.
- Ces paramètres sont des hypothèses de démonstration. Ils ne proviennent ni de ma cantine ni d'un établissement réel.
- Les réservations, sorties annoncées et jours sont connus avant préparation. Les présences, variations et événements non annoncés ne le sont pas.

## Découpage et politiques

- Services 1 à 120 : ajustement des règles et d'une régression linéaire.
- Services 121 à 160 : calibration d'une marge, sans réajuster les coefficients.
- Services 161 à 220 : comparaison finale ; aucune présence de cette période ne sert à choisir la politique.
- Politiques : toutes les réservations ; taux moyen de présence ; taux moyen par jour appliqué aux réservations hors sorties ; régression à variables connues ; même régression augmentée du 80e centile des erreurs de calibration (arrondi supérieur, au minimum zéro).
- Le 80e centile traduit un choix illustratif où manquer une portion pèse quatre fois autant qu'une portion en surplus. Ce coût est conventionnel, pas économique ou moralement universel.
- Les quantités sont arrondies au supérieur. Toutes les politiques voient exactement les mêmes services.

## Paramètres gelés

Graine principale : 20261130. Graines complémentaires : 7, 42, 2026, 20261129, 20261201. Aucun changement de générateur ou de modèle ne sera motivé par le classement obtenu sur ces graines. Régression par moindres carrés avec une régularisation diagonale de 1e-8 pour la stabilité numérique. Variables : constante, réservations centrées sur 200, nombre de sorties annoncées, quatre indicatrices de jour (lundi référence).

## Résultats à conserver

Portions préparées, présences, portions servies, portions non servies, demandes non couvertes par le stock initial, jours comportant un manque, erreur moyenne absolue des prévisions. Une portion non servie n'est pas nécessairement jetée. Un manque au stock initial ne prouve pas qu'un convive est resté sans repas : secours et réapprovisionnement ne sont pas modélisés.

## Sensibilités prévues

- Ajouter 0, 5, 10 ou 20 portions à la marge prudente.
- Ajouter 20 convives imprévus au 13e service de test, sans modifier les informations connues du modèle.
- Réexécuter les cinq graines complémentaires.
- Vérifier déterminisme, conservation, égalité des jours comparés, absence de fuite du test, séparation apprentissage/calibration et monotonie de la marge.

## Interprétation

Le générateur comporte des relations proches de celles qu'apprend la régression : il lui est favorable. Le résultat peut montrer un mécanisme et un compromis dans ce monde ; il ne démontre pas la supériorité de l'IA, des économies réelles, une baisse de déchets pesés ou une efficacité opérationnelle. La règle contextuelle est conservée pour ne pas attribuer au modèle ce qu'une règle simple sait déjà faire.
