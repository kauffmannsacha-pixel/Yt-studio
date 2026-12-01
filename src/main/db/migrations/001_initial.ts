/**
 * Schéma initial complet de ClipStudio OS.
 * Toutes les tables prévues par le cahier des charges sont créées dès maintenant
 * afin que les phases suivantes s'appuient sur un modèle stable.
 * Identifiants : TEXT (UUID) ; dates : TEXT ISO-8601 ; JSON : TEXT.
 */
export const up = `
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Secrets chiffrés (safeStorage / DPAPI sous Windows). Jamais exposés au renderer.
CREATE TABLE secrets (
  key TEXT PRIMARY KEY,
  value BLOB NOT NULL,
  encrypted INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE channels (
  id TEXT PRIMARY KEY,
  youtube_channel_id TEXT UNIQUE,
  name TEXT NOT NULL,
  handle TEXT,
  url TEXT,
  logo_url TEXT,
  description TEXT,
  notes TEXT,
  type TEXT NOT NULL DEFAULT 'main' CHECK (type IN ('main','clips','custom')),
  custom_type_label TEXT,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('oauth','url','id','manual')),
  oauth_account_id TEXT,
  subscriber_count INTEGER,
  view_count INTEGER,
  video_count INTEGER,
  last_synced_at TEXT,
  sync_error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Statistiques journalières par chaîne (YouTube Analytics API).
CREATE TABLE channel_stats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  views INTEGER,
  subscribers_gained INTEGER,
  subscribers_lost INTEGER,
  estimated_revenue REAL,
  watch_time_minutes REAL,
  subscriber_count INTEGER,
  total_views INTEGER,
  fetched_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (channel_id, date)
);
CREATE INDEX idx_channel_stats_date ON channel_stats(date);

CREATE TABLE channel_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  event TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE project_statuses (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  color TEXT NOT NULL,
  position INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('todo','active','done','abandoned')),
  is_system INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE folders (
  id TEXT PRIMARY KEY,
  parent_id TEXT REFERENCES folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  icon TEXT,
  status_id TEXT NOT NULL REFERENCES project_statuses(id),
  channel_id TEXT REFERENCES channels(id) ON DELETE SET NULL,
  planned_publish_at TEXT,
  final_video_id TEXT,
  archived_at TEXT,
  archived_reason TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_projects_status ON projects(status_id);

-- Pages et sous-pages (arbre) d'un projet, contenu en blocs JSON.
CREATE TABLE project_pages (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES project_pages(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  icon TEXT,
  content TEXT NOT NULL DEFAULT '[]',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE scripts (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  title TEXT,
  content TEXT NOT NULL DEFAULT '[]',
  plain_text TEXT NOT NULL DEFAULT '',
  voiceover_asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  is_current INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE project_comments (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  page_id TEXT REFERENCES project_pages(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE tags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#6b7280'
);

CREATE TABLE project_tags (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, tag_id)
);

CREATE TABLE media_assets (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('video','image','audio','music','sfx','voiceover','subtitle','other')),
  file_path TEXT NOT NULL,
  original_name TEXT,
  mime TEXT,
  size_bytes INTEGER,
  duration_ms INTEGER,
  width INTEGER,
  height INTEGER,
  sha256 TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Vidéos : fichiers locaux et/ou vidéos YouTube synchronisées.
CREATE TABLE videos (
  id TEXT PRIMARY KEY,
  channel_id TEXT REFERENCES channels(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  youtube_video_id TEXT UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  local_asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  duration_seconds REAL,
  is_short INTEGER NOT NULL DEFAULT 1,
  published_at TEXT,
  privacy_status TEXT,
  view_count INTEGER,
  like_count INTEGER,
  comment_count INTEGER,
  stats_updated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_videos_published ON videos(published_at);

CREATE TABLE video_stats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  views INTEGER,
  likes INTEGER,
  comments INTEGER,
  shares INTEGER,
  avg_view_duration_s REAL,
  avg_view_percentage REAL,
  UNIQUE (video_id, date)
);

CREATE TABLE video_analysis (
  id TEXT PRIMARY KEY,
  video_id TEXT REFERENCES videos(id) ON DELETE SET NULL,
  asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  script_id TEXT REFERENCES scripts(id) ON DELETE SET NULL,
  ai_job_id TEXT REFERENCES ai_jobs(id) ON DELETE SET NULL,
  model TEXT,
  score_global INTEGER,
  score_hook INTEGER,
  score_rhythm INTEGER,
  score_editing INTEGER,
  score_narrative INTEGER,
  score_retention INTEGER,
  score_ending INTEGER,
  report TEXT,
  technical_data TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE analysis_timeline (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  analysis_id TEXT NOT NULL REFERENCES video_analysis(id) ON DELETE CASCADE,
  time_ms INTEGER NOT NULL,
  end_ms INTEGER,
  category TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('positive','info','warning','critical')),
  message TEXT NOT NULL,
  suggestion TEXT,
  source TEXT NOT NULL DEFAULT 'ai' CHECK (source IN ('ffmpeg','ai','user'))
);

CREATE TABLE montage_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE montage_profile_elements (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES montage_profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  label TEXT NOT NULL,
  value TEXT,
  priority INTEGER NOT NULL DEFAULT 0,
  is_forbidden INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user','ai','validated_montage')),
  reference_asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE shot_lists (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  script_id TEXT REFERENCES scripts(id) ON DELETE SET NULL,
  profile_id TEXT REFERENCES montage_profiles(id) ON DELETE SET NULL,
  target_duration_s REAL,
  format TEXT NOT NULL DEFAULT '1080x1920',
  status TEXT NOT NULL DEFAULT 'draft',
  ai_job_id TEXT REFERENCES ai_jobs(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE shots (
  id TEXT PRIMARY KEY,
  shot_list_id TEXT NOT NULL REFERENCES shot_lists(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  start_ms INTEGER,
  duration_ms INTEGER,
  voiceover_text TEXT,
  visual_description TEXT,
  shot_type TEXT,
  animation TEXT,
  zoom TEXT,
  transition TEXT,
  sound_design TEXT,
  subtitles TEXT,
  resources_needed TEXT,
  asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','asset_missing','ready','done')),
  notes TEXT
);

CREATE TABLE montage_versions (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  shot_list_id TEXT REFERENCES shot_lists(id) ON DELETE SET NULL,
  version INTEGER NOT NULL,
  output_asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  timeline TEXT NOT NULL DEFAULT '{}',
  export_settings TEXT NOT NULL DEFAULT '{}',
  resources_used TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','rendering','rendered','validated','failed')),
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (project_id, version)
);

CREATE TABLE publications (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  montage_version_id TEXT REFERENCES montage_versions(id) ON DELETE SET NULL,
  channel_id TEXT REFERENCES channels(id) ON DELETE SET NULL,
  video_id TEXT REFERENCES videos(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  hashtags TEXT,
  tags TEXT,
  thumbnail_asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','unlisted','public')),
  playlist_id TEXT,
  scheduled_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ready','scheduled','uploading','published','error')),
  youtube_video_id TEXT,
  youtube_url TEXT,
  published_at TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE publication_queue (
  id TEXT PRIMARY KEY,
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE,
  run_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','running','done','failed','cancelled'))
);

CREATE TABLE ai_jobs (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
  progress REAL NOT NULL DEFAULT 0,
  input TEXT,
  output TEXT,
  error TEXT,
  input_tokens INTEGER,
  output_tokens INTEGER,
  cost_usd REAL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  started_at TEXT,
  finished_at TEXT
);

CREATE TABLE ai_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id TEXT REFERENCES ai_jobs(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE archives (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('project','script','montage_version','video','publication')),
  entity_id TEXT NOT NULL,
  reason TEXT,
  snapshot TEXT,
  archived_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  restored_at TEXT
);

CREATE TABLE mcp_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tool TEXT NOT NULL,
  arguments TEXT,
  allowed INTEGER NOT NULL,
  result TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

INSERT INTO project_statuses (id, label, color, position, kind, is_system) VALUES
  ('not_started', 'Pas commencé', '#8a8f98', 0, 'todo', 1),
  ('writing', 'En écriture', '#f5a524', 1, 'active', 1),
  ('editing', 'En montage', '#3ea6ff', 2, 'active', 1),
  ('done', 'Terminé', '#2fbf71', 3, 'done', 1),
  ('abandoned', 'Abandonné', '#ff4e45', 4, 'abandoned', 1);

INSERT INTO montage_profiles (id, name, description, is_default) VALUES
  ('default', 'Mon style', 'Profil de montage principal (à compléter).', 1);
`
