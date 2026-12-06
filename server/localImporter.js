import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { db, PROJECT_ROOT, sha256 } from './db.js';
import { classifyTrack } from './crawler.js';
import { translateText } from './translator.js';

const execFileAsync = promisify(execFile);
export const WORKSPACE_ROOT = path.resolve(PROJECT_ROOT, '..'); // /home/uyvu/Documents/CTF

const INTERESTING_EXTS = new Set([
  '.pcap', '.pcapng', '.zip', '.tar', '.gz', '.img', '.dd', '.e01', '.raw', '.dmp',
  '.vmem', '.png', '.jpg', '.jpeg', '.wav', '.evtx', '.pdf', '.txt', '.log', '.bin',
]);

export function resolveSafeWorkspacePath(relPath) {
  const cleaned = String(relPath || '').replace(/^\/+/, '');
  const resolved = path.resolve(WORKSPACE_ROOT, cleaned);
  if (resolved === PROJECT_ROOT || resolved.startsWith(PROJECT_ROOT + path.sep)) {
    throw new Error('Không thể import chính thư mục ứng dụng TraceLab');
  }
  if (resolved !== WORKSPACE_ROOT && !resolved.startsWith(WORKSPACE_ROOT + path.sep)) {
    throw new Error('Đường dẫn nằm ngoài thư mục CTF cho phép');
  }
  if (!fs.existsSync(resolved)) {
    throw new Error('Thư mục hoặc tệp không tồn tại');
  }
  return resolved;
}

function parseReadmeMetadata(text, fallbackTitle) {
  const lines = text.split(/\r?\n/);
  let title = fallbackTitle;
  let description = '';
  let difficulty = 'easy';
  let category = 'Forensics';
  let flagFormat = 'CTF{...}';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const descMatch = line.match(/^Description:\s*(.+)$/i);
    if (descMatch) {
      description = descMatch[1].trim();
      continue;
    }
    const diffMatch = line.match(/^Difficulty:\s*(.+)$/i);
    if (diffMatch) {
      const d = diffMatch[1].toLowerCase();
      if (d.includes('hard')) difficulty = 'hard';
      else if (d.includes('med')) difficulty = 'medium';
      else difficulty = 'easy';
      continue;
    }
    const catMatch = line.match(/^Category:\s*(.+)$/i);
    if (catMatch) {
      category = catMatch[1].trim();
      continue;
    }
    const flagMatch = line.match(/^Flag:\s*(.+)$/i);
    if (flagMatch) {
      flagFormat = flagMatch[1].trim();
      continue;
    }
    if (title === fallbackTitle && line.length <= 60 && !line.includes(':')) {
      title = line;
    }
  }

  return { title, description: description || text.slice(0, 500), difficulty, category, flagFormat };
}

export function scanWorkspace() {
  const entries = fs.readdirSync(WORKSPACE_ROOT, { withFileTypes: true });
  const results = [];

  for (const ent of entries) {
    if (ent.name.startsWith('.') || ent.name === path.basename(PROJECT_ROOT)) continue;
    const full = path.join(WORKSPACE_ROOT, ent.name);
    if (ent.isDirectory()) {
      const children = fs.readdirSync(full, { withFileTypes: true }).map((c) => {
        const cf = path.join(full, c.name);
        const st = fs.statSync(cf);
        return {
          name: c.name,
          isFile: c.isFile(),
          size: st.size,
        };
      });
      const readme = children.find((c) => c.isFile && /^readme\.txt$/i.test(c.name));
      let parsed = { title: ent.name, description: '', difficulty: 'easy', category: 'Forensics', flagFormat: 'CTF{...}' };
      if (readme) {
        const raw = fs.readFileSync(path.join(full, readme.name), 'utf8').slice(0, 8192);
        parsed = parseReadmeMetadata(raw, ent.name);
      }
      const alreadyImported = Boolean(
        db.prepare("SELECT id FROM challenges WHERE source_type = 'local' AND local_dir = ?").get(ent.name)
      );
      results.push({
        type: 'directory',
        relPath: ent.name,
        title: parsed.title,
        description: parsed.description,
        difficulty: parsed.difficulty,
        category: parsed.category,
        flagFormat: parsed.flagFormat,
        files: children.filter((c) => c.isFile),
        alreadyImported,
      });
    } else if (ent.isFile() && INTERESTING_EXTS.has(path.extname(ent.name).toLowerCase())) {
      const st = fs.statSync(full);
      const alreadyImported = Boolean(
        db.prepare("SELECT id FROM challenges WHERE source_type = 'local' AND local_dir = ?").get(ent.name)
      );
      results.push({
        type: 'file',
        relPath: ent.name,
        title: ent.name,
        description: `Tệp chứng cứ độc lập (${(st.size / (1024 * 1024)).toFixed(2)} MB)`,
        difficulty: 'medium',
        category: 'Forensics',
        flagFormat: 'CTF{...}',
        files: [{ name: ent.name, isFile: true, size: st.size }],
        alreadyImported,
      });
    }
  }
  return results;
}

async function quickFileInfo(filePath, size) {
  let fileType = 'unknown';
  let sha = '';
  let tsharkSummary = '';

  try {
    const { stdout } = await execFileAsync('file', ['-b', filePath], { timeout: 3000 });
    fileType = stdout.trim();
  } catch {}

  if (size <= 64 * 1024 * 1024) {
    try {
      const hash = crypto.createHash('sha256');
      await new Promise((resolve, reject) => {
        const stream = fs.createReadStream(filePath);
        stream.on('data', (chunk) => hash.update(chunk));
        stream.on('end', resolve);
        stream.on('error', reject);
      });
      sha = hash.digest('hex');
    } catch {}
  }

  const ext = path.extname(filePath).toLowerCase();
  if ((ext === '.pcap' || ext === '.pcapng') && size <= 50 * 1024 * 1024) {
    try {
      const { stdout } = await execFileAsync('tshark', ['-r', filePath, '-q', '-z', 'io,phs'], { timeout: 5000 });
      tsharkSummary = stdout.trim().slice(0, 1800);
    } catch {}
  }

  return { fileType, sha, tsharkSummary };
}

export async function importLocalChallenge(relPath) {
  const target = resolveSafeWorkspacePath(relPath);
  const stat = fs.statSync(target);
  const isDir = stat.isDirectory();

  let title = path.basename(target);
  let description = `Bài CTF Forensics nhập từ thư mục cục bộ \`${relPath}\`.`;
  let difficulty = 'medium';
  let flagFormat = 'CTF{...}';
  const fileEntries = [];
  const triageNotes = [];

  if (isDir) {
    const names = fs.readdirSync(target);
    const readmeName = names.find((n) => /^readme\.txt$/i.test(n));
    if (readmeName) {
      const rawReadme = fs.readFileSync(path.join(target, readmeName), 'utf8').slice(0, 12000);
      const parsed = parseReadmeMetadata(rawReadme, title);
      title = parsed.title;
      description = parsed.description;
      difficulty = parsed.difficulty;
      flagFormat = parsed.flagFormat;
    }

    for (const name of names) {
      const fp = path.join(target, name);
      const st = fs.statSync(fp);
      if (!st.isFile()) continue;
      const info = await quickFileInfo(fp, st.size);
      fileEntries.push({
        name,
        relPath: path.posix.join(relPath, name),
        size: st.size,
        sha256: info.sha,
        fileType: info.fileType,
        source: 'workspace',
      });
      triageNotes.push(`- **${name}** (${st.size.toLocaleString('en-US')} bytes): \`${info.fileType}\``);
      if (info.tsharkSummary) {
        triageNotes.push(`\n**Tóm tắt giao thức tshark (\`${name}\`)**:\n\`\`\`\n${info.tsharkSummary}\n\`\`\``);
      }
    }
  } else {
    const info = await quickFileInfo(target, stat.size);
    fileEntries.push({
      name: path.basename(target),
      relPath,
      size: stat.size,
      sha256: info.sha,
      fileType: info.fileType,
      source: 'workspace',
    });
    triageNotes.push(`- **${path.basename(target)}** (${stat.size.toLocaleString('en-US')} bytes): \`${info.fileType}\``);
    if (info.tsharkSummary) {
      triageNotes.push(`\n**Tóm tắt giao thức tshark**:\n\`\`\`\n${info.tsharkSummary}\n\`\`\``);
    }
  }

  const combinedText = `${title}\n${description}\n${fileEntries.map((f) => f.name + ' ' + f.fileType).join('\n')}`;
  const track = classifyTrack(combinedText);

  // Detect if description is primarily English vs Vietnamese
  const hasVietnamese = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(description);
  let titleEn = title;
  let titleVi = title;
  let descEn = description;
  let descVi = description;

  if (!hasVietnamese && description.length > 10) {
    const tr = await translateText(description, { from: 'en', to: 'vi' });
    descVi = tr.translated || description;
  }

  const writeupVi = [
    '### Kết quả Triage tự động (không spoil Flag)',
    ...triageNotes,
    '',
    '### Gợi ý hướng điều tra tiếp',
    track === 'network'
      ? '- Kiểm tra các giao thức bất thường (`tshark -q -z io,phs`), xuất các object HTTP/SMB/FTP (`tshark --export-objects`) hoặc lọc các gói có kích thước lớn / payload lạ.'
      : '- Chạy `file`, `exiftool`, `strings` và `binwalk` để xác định cấu trúc tệp bên trong.',
  ].join('\n');

  const id = `local-${sha256(relPath).slice(0, 12)}`;
  db.prepare(`
    INSERT INTO challenges (id, track, difficulty, source_type, source_name, local_dir, title_en, title_vi, description_en, description_vi, hints_json, writeup_en, writeup_vi, files_json, flag_format)
    VALUES (?, ?, ?, 'local', 'Local Workspace', ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      track = excluded.track,
      difficulty = excluded.difficulty,
      title_en = excluded.title_en,
      title_vi = excluded.title_vi,
      description_en = excluded.description_en,
      description_vi = excluded.description_vi,
      writeup_en = excluded.writeup_en,
      writeup_vi = excluded.writeup_vi,
      files_json = excluded.files_json,
      flag_format = excluded.flag_format
  `).run(
    id,
    track,
    difficulty,
    relPath,
    titleEn,
    titleVi,
    descEn,
    descVi,
    writeupVi,
    writeupVi,
    JSON.stringify(fileEntries),
    flagFormat
  );

  return db.prepare('SELECT * FROM challenges WHERE id = ?').get(id);
}
