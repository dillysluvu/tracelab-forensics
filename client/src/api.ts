import {
  getCloudSettingsPublic,
  getCloudSettingsRaw,
  inspectBytesClientSide,
  mergeCloudChallenges,
  removeCloudChallenge,
  saveCloudSettings,
  setCloudNotes,
  setCloudSolved,
  upsertCloudChallenge,
} from './cloudStore';
import type {
  AutoFeedResponse,
  Challenge,
  CrawlPreset,
  CtftimeEvent,
  HexPreview,
  LocalWorkspaceEntry,
  RoadmapModule,
  RuntimeMode,
  SettingsData,
} from './types';

let detectedRuntime: RuntimeMode | null = null;
let serverGeminiEnabled = false;
let cachedCatalog: {
  roadmap: RoadmapModule[];
  challenges: Challenge[];
  presets: CrawlPreset[];
} | null = null;

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data as T;
}

export async function ensureRuntimeMode(): Promise<RuntimeMode> {
  if (detectedRuntime) return detectedRuntime;
  try {
    const h = await request<{ ok: boolean; runtime?: RuntimeMode; server_gemini_enabled?: boolean }>('/api/health');
    detectedRuntime = h.runtime === 'local' ? 'local' : 'vercel-cloud';
    serverGeminiEnabled = Boolean(h.server_gemini_enabled);
  } catch {
    detectedRuntime = 'vercel-cloud';
  }
  return detectedRuntime;
}

export function isServerGeminiEnabled(): boolean {
  return serverGeminiEnabled;
}

async function fetchCloudCatalog() {
  if (cachedCatalog) return cachedCatalog;
  cachedCatalog = await request<{
    roadmap: RoadmapModule[];
    challenges: Challenge[];
    presets: CrawlPreset[];
  }>('/api/catalog');
  return cachedCatalog;
}

export const api = {
  runtimeMode: ensureRuntimeMode,

  roadmap: async (): Promise<RoadmapModule[]> => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<RoadmapModule[]>('/api/roadmap');
    }
    const cat = await fetchCloudCatalog();
    const merged = mergeCloudChallenges(cat.challenges);
    const byTrack: Record<string, { total: number; solved: number }> = {};
    for (const c of merged) {
      byTrack[c.track] = byTrack[c.track] || { total: 0, solved: 0 };
      byTrack[c.track].total += 1;
      if (c.solved) byTrack[c.track].solved += 1;
    }
    return cat.roadmap.map((m) => ({
      ...m,
      stats: byTrack[m.track] || { total: 0, solved: 0 },
    }));
  },

  challenges: async (params: Record<string, string> = {}): Promise<Challenge[]> => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      const qs = new URLSearchParams(params).toString();
      return request<Challenge[]>(`/api/challenges${qs ? `?${qs}` : ''}`);
    }
    const cat = await fetchCloudCatalog();
    return mergeCloudChallenges(cat.challenges);
  },

  submitFlag: async (id: string, flag: string) => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<{ correct: boolean; message: string }>(
        `/api/challenges/${encodeURIComponent(id)}/submit`,
        { method: 'POST', body: JSON.stringify({ flag }) }
      );
    }
    const res = await request<{ correct: boolean; message: string }>('/api/verify-flag', {
      method: 'POST',
      body: JSON.stringify({ challengeId: id, flag }),
    });
    if (res.correct) setCloudSolved(id, true);
    return res;
  },

  saveNotes: async (id: string, payload: { user_notes?: string; solved?: boolean }): Promise<Challenge> => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<Challenge>(`/api/challenges/${encodeURIComponent(id)}/notes`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    if (typeof payload.user_notes === 'string') setCloudNotes(id, payload.user_notes);
    if (typeof payload.solved === 'boolean') setCloudSolved(id, payload.solved);
    const all = await api.challenges();
    const found = all.find((c) => c.id === id);
    if (!found) throw new Error('Không tìm thấy bài tập');
    return found;
  },

  retranslateChallenge: async (challenge: Challenge): Promise<{ challenge: Challenge; provider: string }> => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<{ challenge: Challenge; provider: string }>(
        `/api/challenges/${encodeURIComponent(challenge.id)}/translate`,
        { method: 'POST' }
      );
    }
    const s = getCloudSettingsRaw();
    const opts = { provider: s.translation_provider, apiKey: s.gemini_api_key };
    const [tTitle, tDesc, tWriteup] = await Promise.all([
      request<{ translated: string; provider: string }>('/api/translate', {
        method: 'POST',
        body: JSON.stringify({ text: challenge.title_en, from: 'en', to: 'vi', ...opts }),
      }),
      request<{ translated: string; provider: string }>('/api/translate', {
        method: 'POST',
        body: JSON.stringify({ text: challenge.description_en, from: 'en', to: 'vi', ...opts }),
      }),
      challenge.writeup_en
        ? request<{ translated: string; provider: string }>('/api/translate', {
            method: 'POST',
            body: JSON.stringify({ text: challenge.writeup_en.slice(0, 2800), from: 'en', to: 'vi', ...opts }),
          })
        : Promise.resolve({ translated: '', provider: 'none' }),
    ]);
    const updated = upsertCloudChallenge({
      ...challenge,
      title_vi: tTitle.translated || challenge.title_vi,
      description_vi: tDesc.translated || challenge.description_vi,
      writeup_vi: tWriteup.translated || challenge.writeup_vi,
    });
    return { challenge: updated, provider: tDesc.provider };
  },

  deleteChallenge: async (id: string) => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<{ deleted: boolean }>(`/api/challenges/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    }
    removeCloudChallenge(id);
    return { deleted: true };
  },

  hexPreview: async (id: string, filename: string, fileUrl?: string): Promise<HexPreview> => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<HexPreview>(
        `/api/challenges/${encodeURIComponent(id)}/files/${encodeURIComponent(filename)}?preview=hex`
      );
    }
    const targetUrl = fileUrl || `/artifacts/${encodeURIComponent(filename)}`;
    const res = await fetch(targetUrl);
    if (!res.ok) throw new Error('Không tải được tệp chứng cứ để soi nhanh');
    const buf = new Uint8Array(await res.arrayBuffer());
    return inspectBytesClientSide(buf.subarray(0, 4096), filename, buf.length);
  },

  presets: async (): Promise<CrawlPreset[]> => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') return request<CrawlPreset[]>('/api/crawler/presets');
    const cat = await fetchCloudCatalog();
    return cat.presets;
  },

  runPreset: async (presetId: string) => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<{ preset: string; addedCount: number; items: Challenge[]; errors: string[] }>(
        '/api/crawler/run-preset',
        { method: 'POST', body: JSON.stringify({ presetId }) }
      );
    }
    const s = getCloudSettingsRaw();
    const res = await request<{ preset: string; addedCount: number; items: Challenge[]; errors: string[] }>(
      '/api/crawl',
      {
        method: 'POST',
        body: JSON.stringify({
          mode: 'preset',
          presetId,
          provider: s.translation_provider,
          apiKey: s.gemini_api_key,
        }),
      }
    );
    const saved = res.items.map(upsertCloudChallenge);
    return { ...res, items: saved };
  },

  fetchUrl: async (url: string) => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<{ item: Challenge }>('/api/crawler/fetch-url', {
        method: 'POST',
        body: JSON.stringify({ url }),
      });
    }
    const s = getCloudSettingsRaw();
    const res = await request<{ item: Challenge }>('/api/crawl', {
      method: 'POST',
      body: JSON.stringify({
        mode: 'url',
        url,
        provider: s.translation_provider,
        apiKey: s.gemini_api_key,
      }),
    });
    return { item: upsertCloudChallenge(res.item) };
  },

  ctftime: async () => {
    const mode = await ensureRuntimeMode();
    return request<{ ok: boolean; events: CtftimeEvent[]; error?: string }>(
      mode === 'local' ? '/api/crawler/ctftime' : '/api/ctftime'
    );
  },

  autoFeed: async (force = false): Promise<AutoFeedResponse> => {
    const mode = await ensureRuntimeMode();
    const res = await request<AutoFeedResponse>(
      mode === 'local' ? `/api/auto-feed${force ? '?force=1' : ''}` : '/api/auto-feed'
    );
    if (mode === 'vercel-cloud' && Array.isArray(res.items) && res.items.length > 0) {
      return {
        ...res,
        items: res.items.map(upsertCloudChallenge),
      };
    }
    return res;
  },

  translateText: async (text: string, from: 'en' | 'vi', to: 'en' | 'vi') => {
    const mode = await ensureRuntimeMode();
    const s = mode === 'vercel-cloud' ? getCloudSettingsRaw() : null;
    return request<{ translated: string; provider: string; cached: boolean }>('/api/translate', {
      method: 'POST',
      body: JSON.stringify({
        text,
        from,
        to,
        ...(s ? { provider: s.translation_provider, apiKey: s.gemini_api_key } : {}),
      }),
    });
  },

  localScan: () => request<{ items: LocalWorkspaceEntry[] }>('/api/local/scan'),

  localImport: (relPath: string) =>
    request<{ item: Challenge }>('/api/local/import', {
      method: 'POST',
      body: JSON.stringify({ relPath }),
    }),

  getSettings: async (): Promise<SettingsData> => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') return request<SettingsData>('/api/settings');
    return getCloudSettingsPublic();
  },

  saveSettings: async (payload: Partial<SettingsData> & { gemini_api_key?: string }): Promise<SettingsData> => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<SettingsData>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    return saveCloudSettings(payload);
  },

  testGemini: async (apiKey: string) => {
    const mode = await ensureRuntimeMode();
    if (mode === 'local') {
      return request<{ ok: boolean; sample?: string; error?: string }>('/api/settings/test-gemini', {
        method: 'POST',
        body: JSON.stringify({ apiKey }),
      });
    }
    const effectiveKey = apiKey || getCloudSettingsRaw().gemini_api_key;
    return request<{ ok: boolean; sample?: string; error?: string }>('/api/translate', {
      method: 'POST',
      body: JSON.stringify({ action: 'test-gemini', apiKey: effectiveKey }),
    });
  },
};
