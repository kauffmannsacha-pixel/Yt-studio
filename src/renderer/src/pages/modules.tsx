import { UpcomingPage } from './Upcoming'

export const ChannelsPage = () => (
  <UpcomingPage
    title="Chaînes"
    subtitle="Gérez toutes vos chaînes YouTube au même endroit."
    phase={2}
    features={[
      'Ajout par connexion Google OAuth', 'Ajout par lien YouTube ou identifiant de chaîne', 'Types : Principale, Clips, Personnalisé',
      'Fiche détaillée (logo, abonnés, vues, revenus, notes…)', 'Synchronisation YouTube Data API v3 + Analytics', 'Liste des vidéos et performances',
      'Filtres par type, performance et période', 'Historique des synchronisations'
    ]}
    prerequisites={['Un projet Google Cloud avec YouTube Data API v3 et YouTube Analytics API activées', 'Un identifiant client OAuth « Application de bureau » (à saisir dans Paramètres › YouTube)']}
  />
)

export const ScriptsPage = () => (
  <UpcomingPage
    title="Scripts"
    subtitle="Organisez vos projets, scripts et idées de vidéos."
    phase={3}
    features={[
      'Projets, dossiers, pages et sous-pages', 'Éditeur riche par blocs (titres, listes, cases, citations, images, tableaux, code)',
      'Vues Kanban, Liste, Calendrier, Galerie et Table', 'Statuts personnalisables', 'Tags, chaîne, date de publication prévue',
      'Commentaires, checklists, références', 'Archivage automatique des projets abandonnés', 'Association au Short final'
    ]}
  />
)

export const AnalysisPage = () => (
  <UpcomingPage
    title="Analyse IA d'un Short"
    subtitle="Analysez le hook, le rythme, la rétention et le montage de vos Shorts."
    phase={4}
    features={[
      'Import MP4 depuis l’ordinateur', 'Détection réelle des changements de plans et silences (FFmpeg)', 'Notes sur 100 : hook, rythme, montage, narration, rétention, conclusion',
      'Timeline à timecodes issus de l’analyse du fichier', 'Comparaison script initial / vidéo finale', 'Comparaison entre plusieurs analyses'
    ]}
    prerequisites={['FFmpeg détecté (Paramètres › Montage)', 'Clé API Anthropic (Paramètres › IA) ou Claude Desktop via MCP']}
  />
)

export const StudioPage = () => (
  <UpcomingPage
    title="Studio de montage"
    subtitle="Créez vos Shorts avec l'aide de l'IA, à partir de vos propres ressources."
    phase={5}
    features={[
      'Profil de montage et mémoire de style structurée', 'Plan de montage (shotlist) détaillé', 'Checklist des ressources et import de fichiers',
      'Montage FFmpeg réel 1080×1920 H.264 (phase 6)', 'Timeline visuelle et prévisualisation (phase 6)', 'Versions et validation du montage'
    ]}
  />
)

export const PublicationPage = () => (
  <UpcomingPage
    title="Publication"
    subtitle="Préparez, programmez et publiez vos Shorts."
    phase={7}
    features={[
      'Titre, description, hashtags, tags, miniature', 'Visibilité, playlist, date et heure', 'Envoi via YouTube Data API (videos.insert) avec OAuth',
      'Programmation via publishAt (vidéo privée publiée à l’heure prévue)', 'Calendrier et listes : brouillons, à publier, programmées, publiées, erreurs',
      'Aucune publication simulée : seules les réponses réelles de YouTube font foi'
    ]}
  />
)

export const ArchivesPage = () => (
  <UpcomingPage
    title="Archives"
    subtitle="Retrouvez vos anciens projets, scripts, versions et vidéos."
    phase={3}
    features={['Projets abandonnés et archivés', 'Anciens scripts et versions', 'Montages et vidéos terminées', 'Filtres, recherche et restauration']}
  />
)
