import { fetchAutoFeedCore } from '../shared/crawlCore.js';

export async function GET() {
  try {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    const result = await fetchAutoFeedCore(
      {
        provider: apiKey ? 'gemini' : 'free',
        apiKey,
      },
      6
    );
    return Response.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400',
      },
    });
  } catch (err) {
    console.error('[auto-feed] error:', err);
    return Response.json(
      { ok: false, synced_at: new Date().toISOString(), items: [], ctftime: [], error: err.message },
      { status: 200 }
    );
  }
}
