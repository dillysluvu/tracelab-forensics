import type { Challenge, Difficulty, HexPreview, LangMode, SettingsData, TrackId } from './types';

const STORAGE_KEY = 'tracelab-cloud-v1';

interface CloudState {
  solvedAt: Record<string, string>;
  notesById: Record<string, string>;
  customChallenges: Challenge[];
  settings: {
    translation_provider: 'free' | 'gemini';
    gemini_api_key: string;
    default_lang: LangMode;
  };
}

function defaultState(): CloudState {
  return {
    solvedAt: {},
    notesById: {},
    customChallenges: [],
    settings: {
      translation_provider: 'free',
      gemini_api_key: '',
      default_lang: 'vi',
    },
  };
}

export function loadCloudState(): CloudState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      solvedAt: parsed.solvedAt || {},
      notesById: parsed.notesById || {},
      customChallenges: Array.isArray(parsed.customChallenges) ? parsed.customChallenges : [],
      settings: {
        translation_provider: parsed.settings?.translation_provider === 'gemini' ? 'gemini' : 'free',
        gemini_api_key: String(parsed.settings?.gemini_api_key || ''),
        default_lang:
          parsed.settings?.default_lang === 'en' || parsed.settings?.default_lang === 'bilingual'
            ? parsed.settings.default_lang
            : 'vi',
      },
    };
  } catch {
    return defaultState();
  }
}

function saveCloudState(state: CloudState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function setCloudSolved(id: string, solved: boolean): void {
  const st = loadCloudState();
  if (solved) {
    st.solvedAt[id] = st.solvedAt[id] || new Date().toISOString();
  } else {
    delete st.solvedAt[id];
  }
  const custom = st.customChallenges.find((c) => c.id === id);
  if (custom) {
    custom.solved = solved;
    custom.solved_at = solved ? st.solvedAt[id] : null;
  }
  saveCloudState(st);
}

export function setCloudNotes(id: string, notes: string): void {
  const st = loadCloudState();
  st.notesById[id] = notes;
  const custom = st.customChallenges.find((c) => c.id === id);
  if (custom) custom.user_notes = notes;
  saveCloudState(st);
}

export function upsertCloudChallenge(ch: Challenge): Challenge {
  const st = loadCloudState();
  const idx = st.customChallenges.findIndex((c) => c.id === ch.id);
  const merged: Challenge = {
    ...ch,
    solved: Boolean(st.solvedAt[ch.id] || ch.solved),
    solved_at: st.solvedAt[ch.id] || ch.solved_at || null,
    user_notes: st.notesById[ch.id] ?? ch.user_notes ?? '',
  };
  if (idx >= 0) st.customChallenges[idx] = merged;
  else st.customChallenges.unshift(merged);
  saveCloudState(st);
  return merged;
}

export function removeCloudChallenge(id: string): void {
  const st = loadCloudState();
  st.customChallenges = st.customChallenges.filter((c) => c.id !== id);
  delete st.solvedAt[id];
  delete st.notesById[id];
  saveCloudState(st);
}

export function getCloudSettingsRaw() {
  return loadCloudState().settings;
}

export function getCloudSettingsPublic(): SettingsData {
  const s = loadCloudState().settings;
  const key = s.gemini_api_key.trim();
  return {
    translation_provider: s.translation_provider,
    has_gemini_key: Boolean(key),
    gemini_key_masked: key ? `${key.slice(0, 6)}...${key.slice(-4)}` : '',
    default_lang: s.default_lang,
  };
}

export function saveCloudSettings(payload: Partial<SettingsData> & { gemini_api_key?: string }): SettingsData {
  const st = loadCloudState();
  if (payload.translation_provider === 'free' || payload.translation_provider === 'gemini') {
    st.settings.translation_provider = payload.translation_provider;
  }
  if (typeof payload.gemini_api_key === 'string' && !payload.gemini_api_key.includes('...')) {
    st.settings.gemini_api_key = payload.gemini_api_key.trim();
  }
  if (payload.default_lang === 'vi' || payload.default_lang === 'en' || payload.default_lang === 'bilingual') {
    st.settings.default_lang = payload.default_lang;
  }
  saveCloudState(st);
  return getCloudSettingsPublic();
}

export function mergeCloudChallenges(baseChallenges: Challenge[]): Challenge[] {
  const st = loadCloudState();
  const baseIds = new Set(baseChallenges.map((c) => c.id));
  const mergedBase = baseChallenges.map((c) => ({
    ...c,
    solved: Boolean(st.solvedAt[c.id]),
    solved_at: st.solvedAt[c.id] || null,
    user_notes: st.notesById[c.id] ?? c.user_notes ?? '',
  }));
  const extra = st.customChallenges
    .filter((c) => !baseIds.has(c.id))
    .map((c) => ({
      ...c,
      solved: Boolean(st.solvedAt[c.id] || c.solved),
      solved_at: st.solvedAt[c.id] || c.solved_at || null,
      user_notes: st.notesById[c.id] ?? c.user_notes ?? '',
    }));
  return [...mergedBase, ...extra];
}

export function detectMagicSignatureClient(bytes: Uint8Array): string {
  const startsWith = (sig: number[]) => sig.length <= bytes.length && sig.every((v, i) => bytes[i] === v);
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'PNG Image (89 50 4E 47 0D 0A 1A 0A)';
  if (startsWith([0x00, 0x00, 0x00, 0x00, 0x0d, 0x0a, 0x1a, 0x0a])) return 'Corrupted PNG Signature (00 00 00 00 + CRLF SUB LF)';
  if (startsWith([0xff, 0xd8, 0xff])) return 'JPEG Image (FF D8 FF)';
  if (startsWith([0x50, 0x4b, 0x03, 0x04])) return 'ZIP / DOCX / JAR (50 4B 03 04)';
  if (startsWith([0x25, 0x50, 0x44, 0x46])) return 'PDF Document (25 50 44 46)';
  if (startsWith([0xd4, 0xc3, 0xb2, 0xa1]) || startsWith([0xa1, 0xb2, 0xc3, 0xd4])) return 'libpcap Capture (A1 B2 C3 D4)';
  if (startsWith([0x0a, 0x0d, 0x0d, 0x0a])) return 'PCAPNG Capture (0A 0D 0D 0A)';
  if (startsWith([0x52, 0x49, 0x46, 0x46])) return 'RIFF / WAV Audio';
  if (startsWith([0x1f, 0x8b, 0x08])) return 'GZIP Archive (1F 8B)';
  if (startsWith([0x7f, 0x45, 0x4c, 0x46])) return 'Linux ELF Binary';
  return 'Raw Binary / Custom Data';
}

export function inspectBytesClientSide(bytes: Uint8Array, filename: string, totalSize: number): HexPreview {
  const head = bytes.subarray(0, Math.min(bytes.length, 256));
  const lines: string[] = [];
  for (let off = 0; off < head.length; off += 16) {
    const slice = head.subarray(off, off + 16);
    const hex = Array.from(slice, (b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
    const ascii = Array.from(slice, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
    lines.push(`${off.toString(16).padStart(8, '0')}  ${hex}  |${ascii}|`);
  }
  const textLatin = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  const stringsPreview = (textLatin.match(/[\x20-\x7e]{6,}/g) || []).slice(0, 40);

  return {
    filename,
    size: totalSize,
    magic: detectMagicSignatureClient(bytes),
    hexDump: lines.join('\n'),
    stringsPreview,
  };
}

function classifyTrackBrowser(text: string): TrackId {
  const t = text.toLowerCase();
  if (/(pcap|wireshark|tshark|dns|http|packet|tcp|udp|usb|icmp|network)/.test(t)) return 'network';
  if (/(volatility|memory|ram|evtx|registry|prefetch|syslog|auth\.log|vmem|dmp)/.test(t)) return 'memory-logs';
  if (/(disk|sleuth|mmls|fls|icat|ext4|ntfs|partition|mft|git|carv)/.test(t)) return 'disk';
  if (/(stego|lsb|png|wav|audio|binwalk|polyglot|zsteg|steghide|jpeg)/.test(t)) return 'file-stego';
  return 'triage';
}

function parseReadmeText(text: string, fallbackTitle: string) {
  const lines = text.split(/\r?\n/);
  let title = fallbackTitle;
  let description = '';
  let difficulty: Difficulty = 'medium';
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
      else if (d.includes('easy')) difficulty = 'easy';
      else difficulty = 'medium';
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
  return { title, description: description || text.slice(0, 500), difficulty, flagFormat };
}

export async function importBrowserFiles(fileList: FileList): Promise<Challenge> {
  const files = Array.from(fileList);
  const readmeFile = files.find((f) => /^readme\.txt$/i.test(f.name));
  let title = files[0]?.name || 'Local Case';
  let description = `Phân tích trực tiếp ${files.length} tệp chứng cứ từ máy của bạn trên trình duyệt.`;
  let difficulty: Difficulty = 'medium';
  let flagFormat = 'CTF{...}';

  if (readmeFile) {
    const raw = await readmeFile.slice(0, 12000).text();
    const parsed = parseReadmeText(raw, title);
    title = parsed.title;
    description = parsed.description;
    difficulty = parsed.difficulty;
    flagFormat = parsed.flagFormat;
  }

  const triageSections: string[] = ['### Kết quả Triage trên trình duyệt (4 KB đầu)'];
  const fileEntries: Challenge['files'] = [];

  for (const f of files) {
    const headBytes = new Uint8Array(await f.slice(0, 4096).arrayBuffer());
    const magic = detectMagicSignatureClient(headBytes);
    fileEntries.push({
      name: f.name,
      size: f.size,
      sha256: '',
      fileType: magic,
      source: 'browser',
    });
    triageSections.push(`- **${f.name}** (${f.size.toLocaleString('en-US')} bytes): \`${magic}\``);
  }

  const combined = `${title}\n${description}\n${fileEntries.map((f) => `${f.name} ${f.fileType}`).join('\n')}`;
  const track = classifyTrackBrowser(combined);
  triageSections.push(
    '',
    '### Gợi ý hướng điều tra tiếp',
    track === 'network'
      ? '- Mở file `.pcap`/`.pcapng` bằng Wireshark hoặc `tshark -r <file> -q -z io,phs` trên máy để lọc luồng HTTP/DNS/TCP bất thường.'
      : '- Chạy `file`, `exiftool`, `strings` và `binwalk` trên máy hoặc nạp vào mục Toolbox của TraceLab.'
  );

  const id = `browser-${Date.now().toString(36)}`;
  const challenge: Challenge = {
    id,
    track,
    difficulty,
    source_type: 'local',
    source_name: 'Browser Triage',
    source_url: '',
    local_dir: '',
    title_en: title,
    title_vi: title,
    description_en: description,
    description_vi: description,
    hints: [],
    writeup_en: triageSections.join('\n'),
    writeup_vi: triageSections.join('\n'),
    files: fileEntries,
    flag_format: flagFormat,
    has_flag_check: false,
    solved: false,
    solved_at: null,
    user_notes: '',
    created_at: new Date().toISOString(),
  };

  return upsertCloudChallenge(challenge);
}

export function exportCloudBackup(challenges: Challenge[]): void {
  const payload = {
    exported_at: new Date().toISOString(),
    runtime: 'vercel-cloud',
    challenges: challenges.map((c) => ({
      id: c.id,
      title_vi: c.title_vi,
      source_type: c.source_type,
      track: c.track,
      solved: c.solved,
      solved_at: c.solved_at,
      user_notes: c.user_notes,
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tracelab-progress-backup.json';
  a.click();
  URL.revokeObjectURL(url);
}
