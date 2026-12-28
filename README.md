# Tableau de bord KPI (`02-projet`)

Application web statique, sans dépendance externe et sans clé API, conçue pour suivre des indicateurs clés en local avec import/export CSV et sauvegarde dans le navigateur.

## Structure du projet

- `index.html` : structure de l'interface (cartes KPI, filtres, import/export CSV, tableau).
- `styles.css` : mise en page responsive et thème sombre.
- `app.js` : calcul des KPI, filtrage, tri, validation CSV, persistance `localStorage` et export sécurisé.

## Fonctionnalités

- **4 cartes KPI** : volume total, moyenne, taux de complétion et dernière mise à jour.
- **Jeu de données d'exemple** : 14 entrées intégrées au démarrage, avec bouton **Réinitialiser**.
- **Import CSV** : validation des en-têtes (`titre,categorie,valeur,statut,date`), contrôle des formats et rejet propre des lignes invalides sans perte de l'état existant.
- **Export CSV** : téléchargement des lignes filtrées/triées au format `kpi-export-AAAA-MM-JJ.csv`.
- **Persistance locale** : sauvegarde automatique dans `localStorage` (`kpi_dashboard_state_v1`) avec repli sûr en cas de données corrompues.

## Sécurité et limites connues

- **Protection CSV (formules)** : `escapeCsvField` neutralise les préfixes texte à risque (`=`, `+`, `-`, `@`, `\t`, `\r`, `\n`) par une apostrophe `'` avant l'export, sans altérer les valeurs numériques.
- **DOM** : rendu via `textContent` et `replaceChildren()` (aucun `innerHTML` non échappé).
- **Stockage** : `localStorage` est destiné à un usage local/non sensible ; aucune donnée confidentielle ne doit y être déposée.

## Utilisation en local et publication

1. Ouvrir `index.html` via un serveur local (ou l'aperçu de l'éditeur) pour vérifier l'affichage et les tests.
2. Sur GitHub, téléverser `index.html`, `styles.css`, `app.js` et `README.md` à la racine du dépôt.
3. Activer **Settings > Pages** sur la branche `main` (`/ (root)`).
