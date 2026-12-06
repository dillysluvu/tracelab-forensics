import { BUILTIN_LABS, CURATED_CRAWLED } from '../shared/catalog.js';

export async function GET() {
  return Response.json({
    ok: true,
    runtime: 'vercel-cloud',
    counts: {
      total: BUILTIN_LABS.length + CURATED_CRAWLED.length,
      solved: 0,
      labs: BUILTIN_LABS.length,
      crawled: CURATED_CRAWLED.length,
      local_items: 0,
    },
  });
}
