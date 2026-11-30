# Résultats exécutés — cantine synthétique

Graine principale 20261130, 120 jours d'apprentissage, 40 de calibration, 60 jours de test. 10537 présences simulées dans le test. Aucune donnée de terrain.

| Politique | Portions préparées | Surplus non servis | Demandes non couvertes par le stock initial | Jours avec manque | Erreur moyenne (convives) | Coût conventionnel surplus + 4 × manque |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Toutes les réservations | 11979 | 1442 | 0 | 0 | 24.033 | 1442 |
| La moyenne passée | 10863 | 491 | 165 | 25 | 10.934 | 1151 |
| Une règle par jour | 10659 | 151 | 29 | 13 | 2.867 | 267 |
| La régression | 10656 | 146 | 27 | 13 | 2.776 | 254 |
| La régression + une marge | 10776 | 247 | 8 | 4 | 2.776 | 279 |

Marge calibrée : **2 portions**. Le modèle et sa marge sont figés avant le test. L'erreur de la politique prudente est celle de sa prévision de fréquentation, avant ajout de la marge de décision.

## Ce que l'expérience montre

- Préparer toutes les réservations évite les manques dans ce monde ordinaire, au prix de surplus. Le générateur plafonne alors les présences aux réservations : ce zéro n'est pas une performance généralisable. Le scénario de choc peut ajouter des non-inscrits.
- Le taux moyen ignore les sorties annoncées et les différences entre jours. La règle contextuelle récupère déjà l'essentiel du gain.
- La régression est seulement légèrement différente de cette règle sur la graine principale ; cela ne prouve aucune supériorité générale de l'IA. Le générateur est de surcroît favorable à un modèle linéaire.
- La marge réduit les manques et augmente les surplus. Elle ne minimise pas nécessairement le coût conventionnel sur le test : le choix à 80 % a été fait sur la calibration, pas après lecture du test.
- Un événement invisible pour le modèle peut dégrader le service, même avec une bonne prévision habituelle.

## Autres graines prévues

Chaque cellule indique surplus / manques. Aucun réglage n'a été modifié pour ces exécutions.

| Graine | Règle contextuelle | Régression | Régression + marge |
| --- | ---: | ---: | ---: |
| 7 | 188 / 55 | 185 / 49 | 323 / 7 |
| 42 | 178 / 59 | 181 / 58 | 379 / 16 |
| 2026 | 105 / 68 | 100 / 65 | 234 / 19 |
| 20261129 | 108 / 144 | 106 / 142 | 247 / 43 |
| 20261201 | 76 / 108 | 75 / 110 | 232 / 27 |

## Marges supplémentaires

| Portions ajoutées à la marge calibrée | Surplus | Manques | Jours avec manque |
| --- | ---: | ---: | ---: |
| 0 | 247 | 8 | 4 |
| 5 | 539 | 0 | 0 |
| 10 | 839 | 0 | 0 |
| 20 | 1439 | 0 | 0 |

Les surplus ne sont pas des kilos jetés ; les manques ne signifient pas que des enfants restent sans déjeuner. Le modèle décrit seulement la première préparation et ne simule ni secours ni réassort.
