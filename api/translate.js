import { translateCore, translateViaGemini } from '../shared/translateCore.js';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      action,
      text = '',
      from = 'en',
      to = 'vi',
      provider = 'free',
      apiKey = '',
    } = body || {};

    if (action === 'test-gemini') {
      const key = String(apiKey || process.env.GEMINI_API_KEY || '').trim();
      if (!key) {
        return Response.json({ ok: false, error: 'Chưa nhập Gemini API key' }, { status: 400 });
      }
      const sample = await translateViaGemini(
        'Inspect the PCAP file with `tshark -r cap.pcap`.',
        key,
        'en',
        'vi'
      );
      return Response.json({ ok: true, sample });
    }

    const result = await translateCore(String(text), { from, to, provider, apiKey });
    return Response.json({ ...result, cached: false });
  } catch (err) {
    console.error('[translate] error:', err);
    return Response.json({ error: err.message || 'Lỗi dịch thuật' }, { status: 500 });
  }
}
