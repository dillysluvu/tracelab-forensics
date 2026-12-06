import {
  BUILTIN_LABS,
  CRAWL_PRESETS,
  getPublicChallenges,
  ROADMAP_MODULES,
} from '../shared/catalog.js';

export async function GET() {
  const challenges = getPublicChallenges();
  const trackCounts = {};
  for (const c of challenges) {
    trackCounts[c.track] = (trackCounts[c.track] || 0) + 1;
  }

  const roadmap = ROADMAP_MODULES.map((m) => ({
    ...m,
    stats: {
      total: trackCounts[m.track] || 0,
      solved: 0,
    },
  }));

  const presets = CRAWL_PRESETS.map(({ id, name, description_vi, description_en, repo }) => ({
    id,
    name,
    description_vi,
    description_en,
    repo,
  }));

  return Response.json(
    {
      roadmap,
      challenges,
      presets,
      labsCount: BUILTIN_LABS.length,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
      },
    }
  );
}
