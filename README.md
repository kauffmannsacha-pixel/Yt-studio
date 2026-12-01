# ClipStudio OS

Application desktop Windows (10 / 11) de gestion et de création de **YouTube Shorts** :
statistiques de chaînes, scripts, analyse IA, studio de montage FFmpeg, publication YouTube et intégration Claude Desktop (MCP).

Interface en français, thème sombre par défaut (clair disponible), codes visuels de YouTube Studio avec une identité propre.

## État d'avancement

| Phase | Contenu | État |
|---|---|---|
| 1 | Architecture Electron + React + TS + Tailwind + SQLite, design, sidebar, dashboard, paramètres, sauvegardes | ✅ Livrée |
| 2 | Chaînes, connexion Google OAuth, synchronisation YouTube Data / Analytics | ⏳ À faire |
| 3 | Scripts, pages, sous-pages, éditeur riche, Kanban, calendrier, archives | ⏳ À faire |
| 4 | Analyse IA des Shorts, timecodes, rapports | ⏳ À faire |
| 5 | Profil de montage, studio, shotlist, ressources | ⏳ À faire |
| 6 | Montage FFmpeg, timeline, prévisualisation, export | ⏳ À faire |
| 7 | Publication YouTube, calendrier, programmation | ⏳ À faire |
| 8 | Serveur MCP pour Claude Desktop, skills, sécurité | ⏳ À faire |
| 9 | Tests, optimisations, installateur final | ⏳ À faire |

Le détail de ce qui fonctionne est dans [docs/STATUS.md](docs/STATUS.md).

## Démarrage rapide (développement)

```bash
npm install
npm run dev        # lance l'application avec rechargement à chaud
npm test           # tests unitaires (Vitest)
npm run typecheck  # vérification TypeScript
```

## Construire l'installateur Windows

Sur Windows :

```bash
npm run dist:win   # produit release/ClipStudio-OS-Setup-<version>.exe
```

Le workflow GitHub Actions `Build Windows` construit aussi l'installateur sur `windows-latest`
à chaque push et le publie comme artefact téléchargeable.

## Documentation

- [Installation](docs/INSTALLATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [État des fonctionnalités](docs/STATUS.md)
