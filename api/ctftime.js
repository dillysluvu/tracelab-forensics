import { fetchCtftimeCore } from '../shared/crawlCore.js';

export async function GET() {
  try {
    const events = await fetchCtftimeCore();
    return Response.json(
      { ok: true, events },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600',
        },
      }
    );
  } catch (err) {
    console.error('[ctftime] error:', err);
    return Response.json({ ok: false, events: [], error: err.message });
  }
}
