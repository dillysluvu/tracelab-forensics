import { crawlPresetCore, crawlUrlCore } from '../shared/crawlCore.js';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      mode,
      presetId,
      url,
      provider = 'free',
      apiKey = '',
    } = body || {};

    const translateOpts = { provider, apiKey };

    if (mode === 'preset') {
      const result = await crawlPresetCore(String(presetId || ''), translateOpts);
      return Response.json(result);
    }

    if (mode === 'url') {
      const item = await crawlUrlCore(String(url || ''), translateOpts);
      return Response.json({ item });
    }

    return Response.json({ error: 'Thiếu mode (preset hoặc url)' }, { status: 400 });
  } catch (err) {
    console.error('[crawl] error:', err);
    return Response.json({ error: err.message || 'Không thể crawl nguồn này' }, { status: 400 });
  }
}
