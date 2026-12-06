export type LangMode = 'vi' | 'en' | 'bilingual';
export type TrackId = 'triage' | 'file-stego' | 'network' | 'disk' | 'memory-logs';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type SourceType = 'lab' | 'crawled' | 'local';
export type RuntimeMode = 'vercel-cloud' | 'local';

export interface RoadmapCommand {
  label: string;
  cmd: string;
}

export interface RoadmapChecklistItem {
  id: string;
  en: string;
  vi: string;
}

export interface RoadmapModule {
  id: string;
  order_index: number;
  track: TrackId;
  title_en: string;
  title_vi: string;
  summary_en: string;
  summary_vi: string;
  theory_en: string;
  theory_vi: string;
  commands: RoadmapCommand[];
  checklist: RoadmapChecklistItem[];
  stats: { total: number; solved: number };
}

export interface ChallengeFile {
  name: string;
  size: number;
  sha256: string;
  fileType?: string;
  relPath?: string;
  url?: string;
  source?: 'artifact' | 'workspace' | 'browser';
}

export interface ChallengeHint {
  en: string;
  vi: string;
}

export interface Challenge {
  id: string;
  track: TrackId;
  difficulty: Difficulty;
  source_type: SourceType;
  source_name: string;
  source_url: string;
  local_dir: string;
  title_en: string;
  title_vi: string;
  description_en: string;
  description_vi: string;
  hints: ChallengeHint[];
  writeup_en: string;
  writeup_vi: string;
  files: ChallengeFile[];
  flag_format: string;
  has_flag_check: boolean;
  is_starter?: boolean;
  is_iconic?: boolean;
  auto_crawled?: boolean;
  solved: boolean;
  solved_at: string | null;
  user_notes: string;
  created_at: string;
}

export interface AutoFeedResponse {
  ok: boolean;
  synced_at: string;
  provider?: string;
  items: Challenge[];
  ctftime: CtftimeEvent[];
  errors?: string[];
}

export interface SettingsData {
  translation_provider: 'free' | 'gemini';
  has_gemini_key: boolean;
  gemini_key_masked: string;
  default_lang: LangMode;
}

export interface HexPreview {
  filename: string;
  size: number;
  magic: string;
  hexDump: string;
  stringsPreview: string[];
}

export interface CrawlPreset {
  id: string;
  name: string;
  description_vi: string;
  description_en: string;
  repo: string;
}

export interface CtftimeEvent {
  title: string;
  link: string;
  pubDate: string;
  startDate: string;
  finishDate: string;
  format: string;
  description: string;
}

export interface LocalWorkspaceEntry {
  type: 'directory' | 'file';
  relPath: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  category: string;
  flagFormat: string;
  files: Array<{ name: string; isFile: boolean; size: number }>;
  alreadyImported: boolean;
}
