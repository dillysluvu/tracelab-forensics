import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { ARTIFACTS_DIR, db, getSettingsMap, PROJECT_ROOT, seedDatabase, setSetting, sha256 } from './db.js';
import { CRAWL_PRESETS, crawlCustomUrl, crawlGithubPreset, fetchCtftimeUpcoming, syncAutoFeedLocal } from './crawler.js';
import { importLocalChallenge, resolveSafeWorkspacePath, scanWorkspace } from './localImporter.js';
import { testGeminiKey, translateText } from './translator.js';

seedDatabase();

const app = express();
app.use(express.json({ limit: '2mb' }));

function parseChallengeRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    track: row.track,
    difficulty: row.difficulty,
    source_type: row.source_type,
    source_name: row.source_name,
    source_url: row.source_url,
    local_dir: row.local_dir,
    title_en: row.title_en,
    title_vi: row.title_vi,
    description_en: row.description_en,
    description_vi: row.description_vi,
    hints: safeJsonParse(row.hints_json, []),
    writeup_en: row.writeup_en,
    writeup_vi: row.writeup_vi,
    files: safeJsonParse(row.files_json, []),
    flag_format: row.flag_format,
    has_flag_check: Boolean(row.flag_hash),
    is_starter: row.difficulty === 'easy',
    is_iconic: row.id.startsWith('curated-') || row.id.startsWith('auto-'),
    auto_crawled: row.id.startsWith('auto-'),
    solved: Boolean(row.solved),
    solved_at: row.solved_at,
    user_notes: row.user_notes,
    created_at: row.created_at,
  };
}

function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str || '');
  } catch {
    return fallback;
  }
}

app.get('/api/health', (_req, res) => {
  const counts = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN solved = 1 THEN 1 ELSE 0 END) AS solved,
      SUM(CASE WHEN source_type = 'lab' THEN 1 ELSE 0 END) AS labs,
      SUM(CASE WHEN source_type = 'crawled' THEN 1 ELSE 0 END) AS crawled,
      SUM(CASE WHEN source_type = 'local' THEN 1 ELSE 0 END) AS local_items
    FROM challenges
  `).get();
  res.json({
    ok: true,
    runtime: 'local',
    server_gemini_enabled: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    counts,
  });
});

app.get('/api/auto-feed', async (req, res) => {
  try {
    const force = req.query.force === '1';
    const feed = await syncAutoFeedLocal(force);
    res.json(feed);
  } catch (err) {
    res.json({ ok: false, synced_at: new Date().toISOString(), items: [], ctftime: [], error: err.message });
  }
});

app.get('/api/roadmap', (_req, res) => {
  const modules = db.prepare('SELECT * FROM roadmap_modules ORDER BY order_index ASC').all();
  const trackStats = db.prepare(`
    SELECT track, COUNT(*) AS total, SUM(CASE WHEN solved = 1 THEN 1 ELSE 0 END) AS solved
    FROM challenges
    GROUP BY track
  `).all();
  const statsByTrack = Object.fromEntries(trackStats.map((s) => [s.track, { total: s.total, solved: s.solved || 0 }]));

  res.json(
    modules.map((m) => ({
      id: m.id,
      order_index: m.order_index,
      track: m.track,
      title_en: m.title_en,
      title_vi: m.title_vi,
      summary_en: m.summary_en,
      summary_vi: m.summary_vi,
      theory_en: m.theory_en,
      theory_vi: m.theory_vi,
      commands: safeJsonParse(m.commands_json, []),
      checklist: safeJsonParse(m.checklist_json, []),
      stats: statsByTrack[m.track] || { total: 0, solved: 0 },
    }))
  );
});

app.get('/api/challenges', (req, res) => {
  const { track, difficulty, source_type, q, status } = req.query;
  const clauses = [];
  const params = [];

  if (track && track !== 'all') {
    clauses.push('track = ?');
    params.push(track);
  }
  if (difficulty && difficulty !== 'all') {
    clauses.push('difficulty = ?');
    params.push(difficulty);
  }
  if (source_type && source_type !== 'all') {
    clauses.push('source_type = ?');
    params.push(source_type);
  }
  if (status === 'solved') clauses.push('solved = 1');
  if (status === 'unsolved') clauses.push('solved = 0');
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    clauses.push('(title_en LIKE ? OR title_vi LIKE ? OR description_en LIKE ? OR description_vi LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM challenges ${where} ORDER BY CASE source_type WHEN 'lab' THEN 0 WHEN 'local' THEN 1 ELSE 2 END, created_at ASC, id ASC`)
    .all(...params);
  res.json(rows.map(parseChallengeRow));
});

app.get('/api/challenges/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập' });
  res.json(parseChallengeRow(row));
});

app.post('/api/challenges/:id/submit', (req, res) => {
  const row = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập' });
  if (!row.flag_hash) {
    return res.status(400).json({ error: 'Bài này là tài liệu crawl/local chưa có mã kiểm tra tự động; hãy dùng nút Đánh dấu đã học.' });
  }
  const flag = String(req.body?.flag || '').trim();
  if (!flag) return res.status(400).json({ error: 'Vui lòng nhập Flag' });

  const isCorrect = sha256(flag) === row.flag_hash;
  db.prepare('INSERT INTO submissions (challenge_id, submitted_flag, is_correct) VALUES (?, ?, ?)')
    .run(row.id, flag, isCorrect ? 1 : 0);

  if (isCorrect) {
    db.prepare("UPDATE challenges SET solved = 1, solved_at = COALESCE(solved_at, datetime('now')) WHERE id = ?").run(row.id);
  }
  res.json({
    correct: isCorrect,
    message: isCorrect ? 'Chính xác! Flag hợp lệ, đã ghi nhận tiến độ.' : 'Chưa đúng. Kiểm tra lại định dạng hoặc thử đọc gợi ý.',
  });
});

app.put('/api/challenges/:id/notes', (req, res) => {
  const row = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập' });

  const notes = typeof req.body?.user_notes === 'string' ? req.body.user_notes : row.user_notes;
  let solved = row.solved;
  if (typeof req.body?.solved === 'boolean' && !row.flag_hash) {
    solved = req.body.solved ? 1 : 0;
  }

  db.prepare(`
    UPDATE challenges
    SET user_notes = ?,
        solved = ?,
        solved_at = CASE WHEN ? = 1 THEN COALESCE(solved_at, datetime('now')) ELSE NULL END
    WHERE id = ?
  `).run(notes, solved, solved, row.id);

  const updated = db.prepare('SELECT * FROM challenges WHERE id = ?').get(row.id);
  res.json(parseChallengeRow(updated));
});

app.post('/api/challenges/:id/translate', async (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập' });

    const [tTitle, tDesc, tWriteup] = await Promise.all([
      translateText(row.title_en, { from: 'en', to: 'vi', force: true }),
      translateText(row.description_en, { from: 'en', to: 'vi', force: true }),
      row.writeup_en ? translateText(row.writeup_en.slice(0, 3200), { from: 'en', to: 'vi', force: true }) : Promise.resolve({ translated: '' }),
    ]);

    db.prepare('UPDATE challenges SET title_vi = ?, description_vi = ?, writeup_vi = ? WHERE id = ?')
      .run(tTitle.translated, tDesc.translated, tWriteup.translated || row.writeup_vi, row.id);

    const updated = db.prepare('SELECT * FROM challenges WHERE id = ?').get(row.id);
    res.json({ challenge: parseChallengeRow(updated), provider: tDesc.provider });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/challenges/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập' });
  if (row.source_type === 'lab') return res.status(403).json({ error: 'Không thể xóa Lab mặc định' });
  db.prepare('DELETE FROM challenges WHERE id = ?').run(row.id);
  res.json({ deleted: true });
});

function detectMagicSignature(buf) {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'PNG Image (89 50 4E 47 0D 0A 1A 0A)';
  if (buf.length >= 4 && buf.subarray(0, 4).equals(Buffer.from([0x00, 0x00, 0x00, 0x00])) && buf.subarray(4, 8).equals(Buffer.from([0x0d, 0x0a, 0x1a, 0x0a]))) return 'Corrupted PNG Signature (00 00 00 00 + CRLF SUB LF)';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'JPEG Image (FF D8 FF)';
  if (buf.length >= 4 && buf.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) return 'ZIP / DOCX / JAR (50 4B 03 04)';
  if (buf.length >= 4 && buf.subarray(0, 4).equals(Buffer.from([0x25, 0x50, 0x44, 0x46]))) return 'PDF Document (25 50 44 46)';
  if (buf.length >= 4 && (buf.readUInt32LE(0) === 0xa1b2c3d4 || buf.readUInt32BE(0) === 0xa1b2c3d4)) return 'libpcap Capture (A1 B2 C3 D4)';
  if (buf.length >= 4 && buf.readUInt32LE(0) === 0x0a0d0d0a) return 'PCAPNG Capture (0A 0D 0D 0A)';
  if (buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === 'RIFF') return 'RIFF / WAV Audio';
  if (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) return 'GZIP Archive (1F 8B)';
  return 'Raw Binary / Custom Data';
}

app.get('/api/challenges/:id/files/:filename', (req, res) => {
  const row = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập' });
  const files = safeJsonParse(row.files_json, []);
  const fileMeta = files.find((f) => f.name === req.params.filename);
  if (!fileMeta) return res.status(404).json({ error: 'Tệp không thuộc bài tập này' });

  let fullPath;
  try {
    if (fileMeta.source === 'workspace') {
      fullPath = resolveSafeWorkspacePath(fileMeta.relPath);
    } else {
      fullPath = path.resolve(ARTIFACTS_DIR, path.basename(fileMeta.name));
      if (!fullPath.startsWith(ARTIFACTS_DIR + path.sep) || !fs.existsSync(fullPath)) {
        return res.status(404).json({ error: 'Không tìm thấy tệp artifact' });
      }
    }
  } catch (err) {
    return res.status(403).json({ error: err.message });
  }

  if (req.query.preview === 'hex') {
    const stat = fs.statSync(fullPath);
    const readLen = Math.min(stat.size, 4096);
    const fd = fs.openSync(fullPath, 'r');
    const buf = Buffer.alloc(readLen);
    fs.readSync(fd, buf, 0, readLen, 0);
    fs.closeSync(fd);

    const headBuf = buf.subarray(0, Math.min(readLen, 256));
    const lines = [];
    for (let off = 0; off < headBuf.length; off += 16) {
      const slice = headBuf.subarray(off, off + 16);
      const hex = Array.from(slice, (b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
      const ascii = Array.from(slice, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
      lines.push(`${off.toString(16).padStart(8, '0')}  ${hex}  |${ascii}|`);
    }

    const stringsMatches = buf.toString('latin1').match(/[\x20-\x7e]{6,}/g) || [];
    return res.json({
      filename: fileMeta.name,
      size: stat.size,
      magic: detectMagicSignature(buf),
      hexDump: lines.join('\n'),
      stringsPreview: stringsMatches.slice(0, 40),
    });
  }

  return res.download(fullPath, fileMeta.name);
});

app.get('/api/crawler/presets', (_req, res) => {
  res.json(CRAWL_PRESETS);
});

app.get('/api/crawler/jobs', (_req, res) => {
  res.json(db.prepare('SELECT * FROM crawl_jobs ORDER BY id DESC LIMIT 20').all());
});

app.post('/api/crawler/run-preset', async (req, res) => {
  try {
    const result = await crawlGithubPreset(req.body?.presetId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/crawler/fetch-url', async (req, res) => {
  try {
    const item = await crawlCustomUrl(req.body?.url);
    res.json({ item: parseChallengeRow(item) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/crawler/ctftime', async (_req, res) => {
  try {
    const events = await fetchCtftimeUpcoming();
    res.json({ ok: true, events });
  } catch (err) {
    res.json({ ok: false, events: [], error: err.message });
  }
});

app.post('/api/translate', async (req, res) => {
  try {
    const { text, from = 'en', to = 'vi', force = false } = req.body || {};
    const out = await translateText(text, { from, to, force: Boolean(force) });
    res.json(out);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/local/scan', (_req, res) => {
  try {
    res.json({ items: scanWorkspace() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/local/import', async (req, res) => {
  try {
    const row = await importLocalChallenge(req.body?.relPath);
    res.json({ item: parseChallengeRow(row) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/settings', (_req, res) => {
  const s = getSettingsMap();
  res.json({
    translation_provider: s.translation_provider || 'free',
    has_gemini_key: Boolean(s.gemini_api_key?.trim()),
    gemini_key_masked: s.gemini_api_key ? `${s.gemini_api_key.slice(0, 6)}...${s.gemini_api_key.slice(-4)}` : '',
    default_lang: s.default_lang || 'vi',
  });
});

app.put('/api/settings', (req, res) => {
  const { translation_provider, gemini_api_key, default_lang } = req.body || {};
  if (translation_provider === 'free' || translation_provider === 'gemini') {
    setSetting('translation_provider', translation_provider);
  }
  if (typeof gemini_api_key === 'string' && !gemini_api_key.includes('...')) {
    setSetting('gemini_api_key', gemini_api_key.trim());
  }
  if (default_lang === 'vi' || default_lang === 'en' || default_lang === 'bilingual') {
    setSetting('default_lang', default_lang);
  }
  const s = getSettingsMap();
  res.json({
    translation_provider: s.translation_provider,
    has_gemini_key: Boolean(s.gemini_api_key?.trim()),
    gemini_key_masked: s.gemini_api_key ? `${s.gemini_api_key.slice(0, 6)}...${s.gemini_api_key.slice(-4)}` : '',
    default_lang: s.default_lang,
  });
});

app.post('/api/settings/test-gemini', async (req, res) => {
  try {
    const key = String(req.body?.apiKey || getSettingsMap().gemini_api_key || '').trim();
    if (!key) return res.status(400).json({ error: 'Chưa có Gemini API key' });
    const sample = await testGeminiKey(key);
    res.json({ ok: true, sample });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/export', (_req, res) => {
  const rows = db.prepare('SELECT id, title_vi, source_type, track, solved, solved_at, user_notes FROM challenges').all();
  res.setHeader('Content-Disposition', 'attachment; filename="tracelab-progress-backup.json"');
  res.json({ exported_at: new Date().toISOString(), challenges: rows });
});

app.use('/artifacts', express.static(ARTIFACTS_DIR));

// Serve built client bundle in production
const distDir = path.join(PROJECT_ROOT, 'client', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 4173);
app.listen(PORT, '127.0.0.1', () => {
  console.log(`TraceLab server listening on http://127.0.0.1:${PORT}`);
});
