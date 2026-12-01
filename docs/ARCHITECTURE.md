# Architecture

```
src/
├── main/                 Processus principal Electron = backend (Node.js)
│   ├── index.ts          Cycle de vie, fenêtre, instance unique, sauvegarde auto au démarrage
│   ├── context.ts        Conteneur de services (base, paramètres, secrets, sauvegardes…)
│   ├── core/             Logger (fichier JSONL, rotation, masquage des clés), erreurs applicatives
│   ├── db/
│   │   ├── database.ts   SQLite (sql.js / WebAssembly), transactions, persistance atomique
│   │   ├── migrations/   Migrations versionnées (PRAGMA user_version)
│   │   └── repositories/ Accès aux données (paramètres validés par zod…)
│   ├── services/         Tableau de bord, recherche, secrets, sauvegardes, diagnostics, Anthropic
│   └── ipc/              Handlers IPC : validation, contrôle d'origine, enveloppe d'erreurs
├── preload/              Pont contextBridge : liste blanche de canaux, aucun accès Node exposé
├── shared/               Types, contrat IPC, calcul des périodes (partagés front/back)
└── renderer/             Interface React + Tailwind (aucun accès direct au disque ni aux clés)
    └── src/
        ├── components/   layout (TitleBar, Sidebar, CommandPalette), ui, dashboard
        ├── pages/        Accueil, Paramètres, modules à venir
        └── lib/          appel API typé, paramètres/thème, formatage fr-FR
```

## Choix techniques

- **Electron 45 + electron-vite + electron-builder (NSIS)** : installateur `.exe` Windows.
- **SQLite via sql.js (WebAssembly)** plutôt que `better-sqlite3` : aucun module natif à recompiler,
  donc un build Windows fiable, y compris depuis un autre OS. La base est chargée en mémoire et
  écrite sur disque de façon atomique (fichier temporaire puis renommage) 250 ms après chaque modification
  et à la fermeture. Volume attendu (métadonnées, pas les vidéos) : quelques Mo, largement compatible.
- **Séparation frontend / backend** : le renderer tourne en `sandbox`, `contextIsolation`, sans `nodeIntegration`,
  avec une CSP stricte. Il ne peut appeler que les canaux déclarés dans `src/shared/ipc.ts`.
- **Secrets** : chiffrés par `safeStorage` (DPAPI sous Windows) avant stockage dans la table `secrets`.
  Ils ne sont jamais renvoyés au renderer (seul un statut « configuré / non configuré » l'est) et sont masqués dans les logs.
- **Validation** : toute valeur venant du renderer est validée par zod dans le backend.
- **Erreurs** : les handlers IPC renvoient `{ ok, data } | { ok: false, error: { code, message } }` avec des messages en français ;
  les erreurs inattendues sont journalisées et remplacées par un message générique.
- **Sauvegardes** : copie complète de la base, automatique une fois par jour au démarrage (rotation configurable),
  manuelle, restauration avec sauvegarde préalable de l'état courant.

## Base de données (schéma v1)

Tables : `settings`, `secrets`, `channels`, `channel_stats`, `channel_history`, `project_statuses`, `folders`, `projects`,
`project_pages`, `scripts`, `project_comments`, `tags`, `project_tags`, `media_assets`, `videos`, `video_stats`,
`video_analysis`, `analysis_timeline`, `montage_profiles`, `montage_profile_elements`, `shot_lists`, `shots`,
`montage_versions`, `publications`, `publication_queue`, `ai_jobs`, `ai_history`, `archives`, `mcp_audit`.

Les clés étrangères sont actives. Pour faire évoluer le schéma : ajouter un fichier `00N_xxx.ts` et l'enregistrer dans
`src/main/db/migrations/index.ts` (ne jamais modifier une migration publiée).

## Ajouter une fonctionnalité backend

1. Déclarer le canal et ses types dans `src/shared/ipc.ts` (+ `IPC_CHANNELS`).
2. Implémenter le service dans `src/main/services/`.
3. Enregistrer le handler dans `src/main/ipc/index.ts` en validant les arguments.
4. Appeler `api('mon:canal', …)` depuis le renderer.
