import * as cheerio from 'cheerio';
import net from 'node:net';
import { AUTO_FEED_SOURCES, CRAWL_PRESETS, sha256 } from './catalog.js';
import { translateCore } from './translateCore.js';

export function classifyTrack(text) {
  const t = text.toLowerCase();
  if (/(pcap|wireshark|tshark|dns|http|packet|tcp|udp|usb|icmp|network)/.test(t)) return 'network';
  if (/(volatility|memory|ram|evtx|registry|prefetch|syslog|auth\.log|vmem|dmp)/.test(t)) return 'memory-logs';
  if (/(disk|sleuth|mmls|fls|icat|ext4|ntfs|partition|mft|git|carv|filesystem)/.test(t)) return 'disk';
  if (/(stego|lsb|png|wav|audio|binwalk|polyglot|zsteg|steghide|jpeg|image)/.test(t)) return 'file-stego';
  return 'triage';
}

export function estimateDifficulty(text) {
  const t = text.toLowerCase();
  if (/(hard|insane|volatility|kernel|ransomware|usb hid|custom protocol)/.test(t)) return 'hard';
  if (/(medium|lsb|dns|carv|sleuth|tftp|xor|cipher)/.test(t)) return 'medium';
  return 'easy';
}

function isPrivateOrLocalHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  const ipType = net.isIP(h);
  if (ipType === 4) {
    const parts = h.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  if (ipType === 6 && (h === '::1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd'))) {
    return true;
  }
  return false;
}

export function normalizeUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('URL không hợp lệ');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Chỉ hỗ trợ giao thức http:// hoặc https://');
  }
  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw new Error('Không cho phép crawl địa chỉ nội bộ/localhost');
  }
  if (parsed.hostname === 'github.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 5 && parts[2] === 'blob') {
      const [owner, repo, , branch, ...rest] = parts;
      return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${rest.join('/')}`;
    }
  }
  return parsed.toString();
}

function pathBasename(url) {
  try {
    const p = new URL(url).pathname.split('/').filter(Boolean).pop() || 'Forensics Writeup';
    return decodeURIComponent(p).replace(/\.(md|html?)$/i, '').replace(/[_-]+/g, ' ');
  } catch {
    return 'Forensics Writeup';
  }
}

export function extractMarkdownSummary(mdText, fallbackTitle) {
  const lines = mdText.split(/\r?\n/);
  let title = fallbackTitle;
  for (const line of lines) {
    const m = line.match(/^#\s+(.+)$/);
    if (m) {
      title = m[1].replace(/[*_`]/g, '').trim();
      break;
    }
  }
  const cleanedBody = mdText
    .replace(/^#\s+.+\n+/, '')
    .trim()
    .slice(0, 4500);
  const firstPara =
    cleanedBody
      .split(/\n{2,}/)
      .find((p) => p.trim() && !p.trim().startsWith('```') && !p.trim().startsWith('!['))
      ?.trim()
      .slice(0, 500) || `Forensics CTF study challenge: ${title}`;

  const flagMatch = mdText.match(/([A-Za-z0-9_]{2,16}\{[^}\s]{2,64}\})/);
  const flagFormat = flagMatch ? `${flagMatch[1].split('{')[0]}{...}` : 'CTF{...}';

  return { title, description: firstPara, writeup: cleanedBody, flagFormat };
}

export async function buildTranslatedChallenge(
  { sourceName, sourceUrl, titleEn, descriptionEn, writeupEn, flagFormat },
  translateOpts = {}
) {
  const id = `crawl-${sha256(sourceUrl || titleEn).slice(0, 12)}`;
  const combined = `${titleEn}\n${descriptionEn}\n${writeupEn}`;
  const track = classifyTrack(combined);
  const difficulty = estimateDifficulty(combined);

  const [titleTr, descTr, writeupTr] = await Promise.all([
    translateCore(titleEn, { from: 'en', to: 'vi', ...translateOpts }),
    translateCore(descriptionEn, { from: 'en', to: 'vi', ...translateOpts }),
    translateCore(writeupEn.slice(0, 2800), { from: 'en', to: 'vi', ...translateOpts }),
  ]);

  return {
    id,
    track,
    difficulty,
    source_type: 'crawled',
    source_name: sourceName,
    source_url: sourceUrl,
    local_dir: '',
    title_en: titleEn,
    title_vi: titleTr.translated || titleEn,
    description_en: descriptionEn,
    description_vi: descTr.translated || descriptionEn,
    hints: [],
    writeup_en: writeupEn,
    writeup_vi: writeupTr.translated || writeupEn,
    files: [],
    flag_format: flagFormat || 'CTF{...}',
    has_flag_check: false,
    solved: false,
    solved_at: null,
    user_notes: '',
    created_at: new Date().toISOString(),
  };
}

export async function crawlUrlCore(rawUrl, translateOpts = {}) {
  const targetUrl = normalizeUrl(rawUrl);
  const res = await fetch(targetUrl, {
    headers: { 'User-Agent': 'TraceLab-Study-App/1.0' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Không tải được URL (HTTP ${res.status})`);
  const contentType = res.headers.get('content-type') || '';
  const body = await res.text();

  let titleEn = '';
  let descriptionEn = '';
  let writeupEn = '';
  let flagFormat = 'CTF{...}';

  if (targetUrl.endsWith('.md') || contentType.includes('text/plain') || contentType.includes('markdown')) {
    const parsed = extractMarkdownSummary(body, pathBasename(targetUrl));
    titleEn = parsed.title;
    descriptionEn = parsed.description;
    writeupEn = parsed.writeup;
    flagFormat = parsed.flagFormat;
  } else {
    const $ = cheerio.load(body);
    $('script, style, nav, footer, header, aside').remove();
    titleEn = ($('h1').first().text() || $('title').text() || pathBasename(targetUrl)).trim().slice(0, 140);
    const mainEl = $('article, main, .markdown-body, .post-content, body').first();
    const paragraphs = mainEl
      .find('p, pre, code, h2, h3, li')
      .map((_, el) => $(el).text().trim())
      .get()
      .filter((t) => t.length > 0);
    const joined = paragraphs.join('\n\n').slice(0, 4200);
    descriptionEn = paragraphs.find((p) => p.length > 40)?.slice(0, 480) || titleEn;
    writeupEn = joined || $('body').text().replace(/\s+/g, ' ').trim().slice(0, 3500);
    const flagMatch = writeupEn.match(/([A-Za-z0-9_]{2,16}\{[^}\s]{2,64}\})/);
    if (flagMatch) flagFormat = `${flagMatch[1].split('{')[0]}{...}`;
  }

  return buildTranslatedChallenge(
    {
      sourceName: new URL(targetUrl).hostname,
      sourceUrl: rawUrl,
      titleEn,
      descriptionEn,
      writeupEn,
      flagFormat,
    },
    translateOpts
  );
}

export async function crawlPresetCore(presetId, translateOpts = {}) {
  const preset = CRAWL_PRESETS.find((p) => p.id === presetId);
  if (!preset) throw new Error('Preset không tồn tại');

  const items = [];
  const errors = [];

  if (preset.paths?.length) {
    for (const relPath of preset.paths) {
      const rawUrl = `https://raw.githubusercontent.com/${preset.repo}/master/${relPath}`;
      const blobUrl = `https://github.com/${preset.repo}/blob/master/${relPath}`;
      try {
        const res = await fetch(rawUrl, {
          headers: { 'User-Agent': 'TraceLab-Study-App/1.0' },
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) {
          errors.push(`${relPath}: HTTP ${res.status}`);
          continue;
        }
        const md = await res.text();
        const parsed = extractMarkdownSummary(md, relPath.split('/').pop().replace('.md', '').replace(/_/g, ' '));
        const item = await buildTranslatedChallenge(
          {
            sourceName: preset.name,
            sourceUrl: blobUrl,
            titleEn: parsed.title,
            descriptionEn: parsed.description,
            writeupEn: parsed.writeup,
            flagFormat: parsed.flagFormat,
          },
          translateOpts
        );
        items.push(item);
      } catch (err) {
        errors.push(`${relPath}: ${err.message}`);
      }
    }
  } else {
    const apiUrl = `https://api.github.com/search/code?q=forensics+in:path+repo:${preset.repo}&per_page=5`;
    try {
      const res = await fetch(apiUrl, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'TraceLab-Study-App/1.0',
        },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw new Error(`GitHub API HTTP ${res.status}`);
      const json = await res.json();
      const hits = (json.items || []).filter((i) => i.name.toLowerCase().endsWith('.md')).slice(0, 5);
      for (const it of hits) {
        try {
          const item = await crawlUrlCore(it.html_url, translateOpts);
          items.push(item);
        } catch (err) {
          errors.push(`${it.path}: ${err.message}`);
        }
      }
    } catch (err) {
      errors.push(err.message);
    }
  }

  return { preset: preset.id, addedCount: items.length, items, errors };
}

export async function fetchCtftimeCore() {
  const url = 'https://ctftime.org/event/list/upcoming/rss/';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TraceLab-Study-App/1.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`CTFtime RSS HTTP ${res.status}`);
  const xml = await res.text();
  const $ = cheerio.load(xml, { xmlMode: true });
  const events = [];
  $('item')
    .slice(0, 8)
    .each((_, el) => {
      const title = $(el).find('title').text().trim();
      const link = $(el).find('link').text().trim();
      const pubDate = $(el).find('pubDate').text().trim();
      const startDate = $(el).find('start_date').text().trim();
      const finishDate = $(el).find('finish_date').text().trim();
      const formatText = $(el).find('format_text').text().trim();
      const rawDesc = $(el).find('description').text().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      events.push({
        title,
        link,
        pubDate,
        startDate,
        finishDate,
        format: formatText || 'Jeopardy',
        description: rawDesc.slice(0, 260),
      });
    });
  return events;
}

export async function fetchAutoFeedCore(translateOpts = {}, limit = 6) {
  const selected = AUTO_FEED_SOURCES.slice(0, limit);
  const fetchJobs = selected.map(async (src) => {
    const rawUrl = `https://raw.githubusercontent.com/${src.repo}/${src.branch}/${src.path}`;
    const blobUrl = `https://github.com/${src.repo}/blob/${src.branch}/${src.path}`;
    const res = await fetch(rawUrl, {
      headers: { 'User-Agent': 'TraceLab-AutoFeed/1.0' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`${src.path}: HTTP ${res.status}`);
    const md = await res.text();
    const fallbackTitle = src.path.split('/').pop().replace('.md', '').replace(/_/g, ' ');
    const parsed = extractMarkdownSummary(md, fallbackTitle);
    const built = await buildTranslatedChallenge(
      {
        sourceName: src.sourceName,
        sourceUrl: blobUrl,
        titleEn: parsed.title,
        descriptionEn: parsed.description,
        writeupEn: parsed.writeup,
        flagFormat: parsed.flagFormat,
      },
      translateOpts
    );
    return {
      ...built,
      id: `auto-${sha256(blobUrl).slice(0, 12)}`,
      auto_crawled: true,
      is_starter: built.difficulty === 'easy',
      is_iconic: true,
    };
  });

  const [settledItems, ctftimeRes] = await Promise.all([
    Promise.allSettled(fetchJobs),
    fetchCtftimeCore().catch(() => []),
  ]);

  const items = [];
  const errors = [];
  for (const r of settledItems) {
    if (r.status === 'fulfilled') items.push(r.value);
    else errors.push(r.reason?.message || 'Fetch error');
  }

  return {
    ok: items.length > 0 || ctftimeRes.length > 0,
    synced_at: new Date().toISOString(),
    provider: translateOpts.apiKey ? 'gemini' : translateOpts.provider || 'free',
    items,
    ctftime: ctftimeRes,
    errors,
  };
}
