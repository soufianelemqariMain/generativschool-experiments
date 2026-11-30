# Vérifications du 30 novembre 2026

Le dossier a été testé indépendamment du site principal.

- `node --test experiments/cantines/engine.test.mjs` : 9 tests réussis.
- `node experiments/cantines/run.mjs --check` : tous les résultats identiques aux fichiers conservés.
- Installation depuis le verrou avec `npm ci`, puis `npm run build` : réussies avec Node.js 24.21.0 et Vite 5.4.19.
- La version construite de `viewer.html?capture=1` a été ouverte dans Chrome aux largeurs 1440 et 390 pixels. Le décor, les polices, l'illustration de remplacement embarquée et les contrôles ne demandent pas de ressources du site principal. Aucun débordement horizontal n'a été constaté.
- Replay vérifié à 0, 8 et 18 secondes. Pour la première journée et la stratégie « Toutes les réservations » : 207 préparés ; à 8 secondes, 65 arrivés et 142 portions encore disponibles ; à 18 secondes, 152 arrivés, 55 portions restantes et aucun manque.
- Le moteur, le contrôleur et la scène sont des copies des fichiers partagés avec le pilote du site ; leurs chemins relatifs sont conservés.

Ces contrôles portent sur la reproduction et l'interface. Ils ne valident pas les hypothèses synthétiques sur le terrain. Aucun export de film narré n'est inclus.
