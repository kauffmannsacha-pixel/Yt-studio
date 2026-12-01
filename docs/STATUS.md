# État des fonctionnalités

Légende : ✅ fonctionnel · 🟡 partiel · ⏳ pas encore développé

## Phase 1 — livrée

| Fonctionnalité | État | Détail |
|---|---|---|
| Application Electron + React + TypeScript + Tailwind | ✅ | Fenêtre sans cadre, boutons système Windows natifs (titleBarOverlay) |
| Base SQLite locale + migrations | ✅ | Schéma complet v1 (toutes les tables du cahier des charges) |
| Sidebar YouTube Studio, réductible (Ctrl+B), pages masquables | ✅ | |
| Navigation sans rechargement | ✅ | HashRouter |
| Thème sombre / clair / système | ✅ | Barre de titre Windows synchronisée |
| Recherche globale (Ctrl+K) | ✅ | Pages, paramètres, chaînes et projets de la base |
| Raccourcis clavier | ✅ | Ctrl+K, Ctrl+B, Ctrl+1…7, Ctrl+, |
| Dashboard : sélecteur de période (semaine, mois, 30 j, 90 j, année, personnalisée) | ✅ | |
| Dashboard : widgets réorganisables (glisser-déposer) et masquables | ✅ | Disposition enregistrée |
| Dashboard : statistiques YouTube | 🟡 | Calculs et graphiques prêts ; affichent un état vide tant qu'aucune chaîne n'est synchronisée (phase 2). Aucune donnée simulée |
| Dashboard : compteurs de production (Shorts en préparation / terminés) | ✅ | Calculés depuis la base locale (0 tant qu'aucun projet n'existe — phase 3) |
| Dashboard : recommandations IA | ⏳ | État vide explicite |
| Paramètres › Général | ✅ | Thème, densité, nom, sidebar, raccourcis |
| Paramètres › IA | 🟡 | Clé Anthropic chiffrée + test réel de la clé, choix du modèle et du mode ; MCP en phase 8 |
| Paramètres › YouTube | 🟡 | Saisie chiffrée des identifiants OAuth + procédure ; connexion en phase 2 |
| Paramètres › Montage | ✅ | Détection réelle de FFmpeg, paramètres d'export |
| Paramètres › Stockage | ✅ | Choix des dossiers, ouverture, taille occupée |
| Paramètres › Sécurité | ✅ | Clés (révocation), sauvegardes (auto / manuelle / restauration / suppression), effacement des données |
| Paramètres › Application | ✅ | Version, diagnostics, visionneuse de logs |
| Vérification des mises à jour | ⏳ | Aucun serveur de mises à jour configuré |
| Pages Chaînes, Scripts, Analyse IA, Studio, Publication, Archives | ⏳ | Affichent explicitement « module en cours de développement » avec la phase prévue |

## Vérifications effectuées (phase 1)

- `npm run typecheck` : OK
- `npm test` : 20 tests OK (migrations, clés étrangères, transactions, persistance, paramètres, dashboard vide et agrégé, secrets, sauvegardes, recherche, masquage des logs)
- Application lancée (Linux, Xvfb) et parcourue automatiquement : dashboard, personnalisation, période, recherche, paramètres, sauvegarde, thème clair — aucune erreur console
- Build empaqueté (asar) lancé : base SQLite créée et migrée
- `electron-builder --win` : l'application Windows (`win-unpacked/ClipStudio OS.exe`) se construit ; l'étape NSIS n'a pas pu être finalisée dans l'environnement Linux de développement (Wine indisponible). L'installateur `.exe` est construit par le workflow GitHub Actions sur Windows.
- **Non testé sur une vraie machine Windows** à ce stade.
