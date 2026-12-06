import { CRAWL_PRESETS } from '../shared/catalog.js';
import {
  classifyTrack,
  crawlPresetCore,
  crawlUrlCore,
  fetchCtftimeCore,
} from '../shared/crawlCore.js';
import { db, getSettingsMap } from './db.js';

export { CRAWL_PRESETS, classifyTrack };

function getTranslateOpts() {
  const s = getSettingsMap();
  return {
    provider: s.translation_provider || 'free',
    apiKey: s.gemini_api_key || '',
  };
}

function persistCrawledChallenge(c) {
  db.prepare(`
    INSERT INTO challenges (id, track, difficulty, source_type, source_name, source_url, title_en, title_vi, description_en, description_vi, hints_json, writeup_en, writeup_vi, files_json, flag_format)
    VALUES (?, ?, ?, 'crawled', ?, ?, ?, ?, ?, ?, '[]', ?, ?, '[]', ?)
    ON CONFLICT(id) DO UPDATE SET
      track = excluded.track,
      difficulty = excluded.difficulty,
      title_en = excluded.title_en,
      title_vi = excluded.title_vi,
      description_en = excluded.description_en,
      description_vi = excluded.description_vi,
      writeup_en = excluded.writeup_en,
      writeup_vi = excluded.writeup_vi,
      flag_format = excluded.flag_format
  `).run(
    c.id,
    c.track,
    c.difficulty,
    c.source_name,
    c.source_url,
    c.title_en,
    c.title_vi,
    c.description_en,
    c.description_vi,
    c.writeup_en,
    c.writeup_vi,
    c.flag_format
  );

  return db.prepare('SELECT * FROM challenges WHERE id = ?').get(c.id);
}

export async function crawlCustomUrl(rawUrl) {
  const c = await crawlUrlCore(rawUrl, getTranslateOpts());
  const saved = persistCrawledChallenge(c);
  db.prepare('INSERT INTO crawl_jobs (source, target, status, items_added, message) VALUES (?, ?, ?, ?, ?)')
    .run('custom-url', rawUrl, 'ok', 1, `Imported "${saved.title_vi}"`);
  return saved;
}

export async function crawlGithubPreset(presetId) {
  const result = await crawlPresetCore(presetId, getTranslateOpts());
  const savedItems = result.items.map(persistCrawledChallenge);
  db.prepare('INSERT INTO crawl_jobs (source, target, status, items_added, message) VALUES (?, ?, ?, ?, ?)')
    .run(
      'github-preset',
      presetId,
      savedItems.length > 0 ? 'ok' : 'partial',
      savedItems.length,
      result.errors.join('; ') || 'Completed'
    );
  return { preset: presetId, addedCount: savedItems.length, items: savedItems, errors: result.errors };
}

export async function fetchCtftimeUpcoming() {
  return fetchCtftimeCore();
}
