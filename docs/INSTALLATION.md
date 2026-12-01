# Installation

## Utilisateur (Windows 10 / 11)

1. Téléchargez `ClipStudio-OS-Setup-<version>.exe` (artefact du workflow GitHub Actions « Build Windows », ou build local).
2. Lancez l'installateur. L'application n'étant pas encore signée, Windows SmartScreen peut afficher
   « Windows a protégé votre ordinateur » : cliquez sur **Informations complémentaires › Exécuter quand même**.
3. Choisissez le dossier d'installation. Un raccourci est créé sur le Bureau et dans le menu Démarrer.

### Données locales

| Élément | Emplacement par défaut |
|---|---|
| Base SQLite | `%APPDATA%\ClipStudio OS\clipstudio.sqlite` |
| Logs | `%APPDATA%\ClipStudio OS\logs\` |
| Sauvegardes | `%APPDATA%\ClipStudio OS\backups\` |
| Projets / Exports / Ressources | `Documents\ClipStudio OS\…` (modifiable dans Paramètres › Stockage) |

### FFmpeg

FFmpeg est requis pour l'analyse vidéo et le montage (phases 4 à 6).
Téléchargez une build Windows (par ex. « release essentials » sur gyan.dev), décompressez-la,
puis indiquez le chemin de `ffmpeg.exe` dans **Paramètres › Montage**, ou ajoutez son dossier `bin` au PATH.

### Clé API Anthropic (optionnelle)

L'abonnement Claude (Pro / Max) **ne donne pas** accès à l'API. L'API est facturée séparément à l'usage :
créez une clé sur console.anthropic.com puis collez-la dans **Paramètres › IA**. Le bouton « Tester la clé »
effectue un vrai appel (sans consommer de tokens).

### Google / YouTube

La procédure de création des identifiants OAuth est détaillée dans **Paramètres › YouTube**.
La connexion des chaînes arrive en phase 2.

## Développeur

Prérequis : Node.js 22+, npm.

```bash
npm install
npm run dev
```

Build de l'installateur : `npm run dist:win` (sur Windows ; depuis Linux, electron-builder a besoin de Wine pour l'étape NSIS).
