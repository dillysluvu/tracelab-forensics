export function protectCodeBlocks(text) {
  const tokens = [];
  let protectedText = text.replace(/```[\s\S]*?```/g, (match) => {
    const idx = tokens.length;
    tokens.push(match);
    return `[[[CODE_BLOCK_${idx}]]]`;
  });
  protectedText = protectedText.replace(/`[^`\n]+`/g, (match) => {
    const idx = tokens.length;
    tokens.push(match);
    return `[[[CODE_INLINE_${idx}]]]`;
  });
  return { protectedText, tokens };
}

export function restoreCodeBlocks(text, tokens) {
  return text.replace(/\[\[\[\s*CODE_(?:BLOCK|INLINE)_(\d+)\s*\]\]\]/gi, (full, idxStr) => {
    const idx = Number(idxStr);
    return Number.isInteger(idx) && tokens[idx] !== undefined ? tokens[idx] : full;
  });
}

function splitChunks(text, maxLen = 1400) {
  if (text.length <= maxLen) return [text];
  const paragraphs = text.split(/\n{2,}/);
  const chunks = [];
  let current = '';
  for (const para of paragraphs) {
    if ((current ? current + '\n\n' + para : para).length <= maxLen) {
      current = current ? current + '\n\n' + para : para;
    } else {
      if (current) chunks.push(current);
      if (para.length <= maxLen) {
        current = para;
      } else {
        for (let i = 0; i < para.length; i += maxLen) {
          chunks.push(para.slice(i, i + maxLen));
        }
        current = '';
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function translateViaGoogleFree(chunk, from, to) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(chunk)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TraceLab-Study-App/1.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Google Translate HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Unexpected Google Translate response shape');
  }
  return data[0].map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('');
}

async function translateViaMyMemory(chunk, from, to) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk.slice(0, 480))}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TraceLab-Study-App/1.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
  const data = await res.json();
  if (!data?.responseData?.translatedText) throw new Error('MyMemory empty translation');
  return data.responseData.translatedText;
}

export async function translateViaGemini(text, apiKey, from = 'en', to = 'vi') {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const direction = to === 'vi' ? 'English to natural technical Vietnamese' : 'Vietnamese to natural technical English';
  const prompt = [
    `Translate the following CTF Digital Forensics content from ${direction}.`,
    'Rules:',
    '- Preserve all Markdown formatting, URLs, flags, and placeholder tokens like [[[CODE_BLOCK_0]]] or [[[CODE_INLINE_1]]] EXACTLY without altering them.',
    '- Keep standard cybersecurity terms accurate (e.g., Magic Bytes, PCAP, LSB, Inode, Exfiltration, Writeup).',
    '- Output ONLY the translated text without commentary.',
    '',
    text,
  ].join('\n');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Gemini HTTP ${res.status}: ${errBody.slice(0, 200)}`);
  }
  const json = await res.json();
  const out = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!out) throw new Error('Gemini returned empty candidates');
  return out.trim();
}

async function translateFreeChunks(protectedText, from, to) {
  const chunks = splitChunks(protectedText, 1400);
  const results = [];
  for (const chunk of chunks) {
    try {
      results.push(await translateViaGoogleFree(chunk, from, to));
    } catch {
      try {
        results.push(await translateViaMyMemory(chunk, from, to));
      } catch {
        results.push(chunk);
      }
    }
  }
  return results.join('\n\n');
}

export async function translateCore(text, { from = 'en', to = 'vi', provider = 'free', apiKey = '' } = {}) {
  const clean = (text ?? '').trim();
  if (!clean) return { translated: '', provider: 'none' };
  if (from === to) return { translated: clean, provider: 'identity' };

  const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  const useGemini = (provider === 'gemini' || (!provider && Boolean(effectiveKey))) && Boolean(effectiveKey);

  const { protectedText, tokens } = protectCodeBlocks(clean);
  let translatedProtected = '';
  let usedProvider = useGemini ? 'gemini' : 'free';

  if (useGemini) {
    try {
      translatedProtected = await translateViaGemini(protectedText, effectiveKey, from, to);
    } catch (err) {
      usedProvider = `free-fallback (${err.message.slice(0, 40)})`;
      translatedProtected = await translateFreeChunks(protectedText, from, to);
    }
  } else {
    translatedProtected = await translateFreeChunks(protectedText, from, to);
  }

  return {
    translated: restoreCodeBlocks(translatedProtected, tokens),
    provider: usedProvider,
  };
}
