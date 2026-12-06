import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILTIN_LABS, CURATED_CRAWLED, ROADMAP_MODULES, sha256 } from '../shared/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(PROJECT_ROOT, 'data');
export const ARTIFACTS_DIR = path.join(DATA_DIR, 'artifacts');
export const DB_PATH = path.join(DATA_DIR, 'tracelab.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS roadmap_modules (
    id TEXT PRIMARY KEY,
    order_index INTEGER NOT NULL,
    track TEXT NOT NULL,
    title_en TEXT NOT NULL,
    title_vi TEXT NOT NULL,
    summary_en TEXT NOT NULL,
    summary_vi TEXT NOT NULL,
    theory_en TEXT NOT NULL,
    theory_vi TEXT NOT NULL,
    commands_json TEXT NOT NULL,
    checklist_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS challenges (
    id TEXT PRIMARY KEY,
    track TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    source_type TEXT NOT NULL,
    source_name TEXT NOT NULL DEFAULT 'TraceLab',
    source_url TEXT DEFAULT '',
    local_dir TEXT DEFAULT '',
    title_en TEXT NOT NULL,
    title_vi TEXT NOT NULL,
    description_en TEXT NOT NULL,
    description_vi TEXT NOT NULL,
    hints_json TEXT NOT NULL DEFAULT '[]',
    writeup_en TEXT NOT NULL DEFAULT '',
    writeup_vi TEXT NOT NULL DEFAULT '',
    files_json TEXT NOT NULL DEFAULT '[]',
    flag_format TEXT NOT NULL DEFAULT 'TRACE{...}',
    flag_hash TEXT DEFAULT '',
    solved INTEGER NOT NULL DEFAULT 0,
    solved_at TEXT DEFAULT NULL,
    user_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id TEXT NOT NULL,
    submitted_flag TEXT NOT NULL,
    is_correct INTEGER NOT NULL,
    submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS translations_cache (
    source_hash TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    source_lang TEXT NOT NULL,
    target_lang TEXT NOT NULL,
    source_text TEXT NOT NULL,
    translated_text TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS crawl_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    target TEXT NOT NULL,
    status TEXT NOT NULL,
    items_added INTEGER NOT NULL DEFAULT 0,
    message TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

export { sha256 };

export function seedDatabase() {
  const upsertModule = db.prepare(`
    INSERT INTO roadmap_modules (id, order_index, track, title_en, title_vi, summary_en, summary_vi, theory_en, theory_vi, commands_json, checklist_json)
    VALUES (@id, @order_index, @track, @title_en, @title_vi, @summary_en, @summary_vi, @theory_en, @theory_vi, @commands_json, @checklist_json)
    ON CONFLICT(id) DO UPDATE SET
      order_index = excluded.order_index,
      track = excluded.track,
      title_en = excluded.title_en,
      title_vi = excluded.title_vi,
      summary_en = excluded.summary_en,
      summary_vi = excluded.summary_vi,
      theory_en = excluded.theory_en,
      theory_vi = excluded.theory_vi,
      commands_json = excluded.commands_json,
      checklist_json = excluded.checklist_json
  `);

  for (const mod of ROADMAP_MODULES) {
    upsertModule.run({
      id: mod.id,
      order_index: mod.order_index,
      track: mod.track,
      title_en: mod.title_en,
      title_vi: mod.title_vi,
      summary_en: mod.summary_en,
      summary_vi: mod.summary_vi,
      theory_en: mod.theory_en,
      theory_vi: mod.theory_vi,
      commands_json: JSON.stringify(mod.commands),
      checklist_json: JSON.stringify(mod.checklist),
    });
  }

  const upsertLab = db.prepare(`
    INSERT INTO challenges (id, track, difficulty, source_type, source_name, title_en, title_vi, description_en, description_vi, hints_json, writeup_en, writeup_vi, files_json, flag_format, flag_hash)
    VALUES (@id, @track, @difficulty, @source_type, @source_name, @title_en, @title_vi, @description_en, @description_vi, @hints_json, @writeup_en, @writeup_vi, @files_json, @flag_format, @flag_hash)
    ON CONFLICT(id) DO UPDATE SET
      track = excluded.track,
      difficulty = excluded.difficulty,
      title_en = excluded.title_en,
      title_vi = excluded.title_vi,
      description_en = excluded.description_en,
      description_vi = excluded.description_vi,
      hints_json = excluded.hints_json,
      writeup_en = excluded.writeup_en,
      writeup_vi = excluded.writeup_vi,
      files_json = excluded.files_json,
      flag_hash = excluded.flag_hash
  `);

  for (const lab of BUILTIN_LABS) {
    upsertLab.run({
      id: lab.id,
      track: lab.track,
      difficulty: lab.difficulty,
      source_type: lab.source_type,
      source_name: lab.source_name,
      title_en: lab.title_en,
      title_vi: lab.title_vi,
      description_en: lab.description_en,
      description_vi: lab.description_vi,
      hints_json: JSON.stringify(lab.hints),
      writeup_en: lab.writeup_en,
      writeup_vi: lab.writeup_vi,
      files_json: JSON.stringify(lab.files),
      flag_format: lab.flag_format,
      flag_hash: lab.flag_hash,
    });
  }

  const insertCurated = db.prepare(`
    INSERT OR IGNORE INTO challenges (id, track, difficulty, source_type, source_name, source_url, title_en, title_vi, description_en, description_vi, hints_json, writeup_en, writeup_vi, files_json, flag_format)
    VALUES (@id, @track, @difficulty, @source_type, @source_name, @source_url, @title_en, @title_vi, @description_en, @description_vi, @hints_json, @writeup_en, @writeup_vi, '[]', @flag_format)
  `);

  for (const item of CURATED_CRAWLED) {
    insertCurated.run({
      id: item.id,
      track: item.track,
      difficulty: item.difficulty,
      source_type: item.source_type,
      source_name: item.source_name,
      source_url: item.source_url,
      title_en: item.title_en,
      title_vi: item.title_vi,
      description_en: item.description_en,
      description_vi: item.description_vi,
      hints_json: JSON.stringify(item.hints),
      writeup_en: item.writeup_en,
      writeup_vi: item.writeup_vi,
      flag_format: item.flag_format,
    });
  }

  const defaultSettings = {
    translation_provider: 'free',
    gemini_api_key: '',
    default_lang: 'vi',
  };
  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }
}

export function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const out = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export function setSetting(key, value) {
  db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, String(value ?? ''));
}
