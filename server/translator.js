import { db, getSettingsMap, sha256 } from './db.js';
import { translateCore, translateViaGemini } from '../shared/translateCore.js';

export async function translateText(text, { from = 'en', to = 'vi', force = false } = {}) {
  const clean = (text ?? '').trim();
  if (!clean) return { translated: '', provider: 'none', cached: true };
  if (from === to) return { translated: clean, provider: 'identity', cached: true };

  const settings = getSettingsMap();
  const provider = settings.translation_provider === 'gemini' && settings.gemini_api_key?.trim() ? 'gemini' : 'free';
  const cacheKey = sha256(`${provider}:${from}:${to}:${clean}`);

  if (!force) {
    const cachedRow = db
      .prepare('SELECT translated_text, provider FROM translations_cache WHERE source_hash = ?')
      .get(cacheKey);
    if (cachedRow) {
      return { translated: cachedRow.translated_text, provider: cachedRow.provider, cached: true };
    }
  }

  const out = await translateCore(clean, {
    from,
    to,
    provider,
    apiKey: settings.gemini_api_key?.trim() || '',
  });

  db.prepare(`
    INSERT INTO translations_cache (source_hash, provider, source_lang, target_lang, source_text, translated_text)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(source_hash) DO UPDATE SET
      provider = excluded.provider,
      translated_text = excluded.translated_text,
      created_at = datetime('now')
  `).run(cacheKey, out.provider, from, to, clean, out.translated);

  return { ...out, cached: false };
}

export async function testGeminiKey(apiKey) {
  return translateViaGemini('Inspect the PCAP file with `tshark -r cap.pcap`.', apiKey, 'en', 'vi');
}
